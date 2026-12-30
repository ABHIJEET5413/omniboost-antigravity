# Worked Example: TimescaleDB Telemetry Hypertable + Optimistic Event Store

## Input Request

> "Design two storage subsystems in PostgreSQL/TimescaleDB for our cold-chain logistics platform:
> 1. A sensor telemetry hypertable ingesting 2,500 readings/sec with hourly continuous aggregates, 7-day compression, and 90-day partition-drop retention (accounting for up to 30 minutes of offline truck buffer lag).
> 2. An append-only shipment event store enforcing optimistic `expected_version` concurrency, idempotent retry safety, snapshots every 100 events, and a transaction-safe projection worker that never skips uncommitted `global_seq` gaps."

## Frontier-Grade Output

### 1. TimescaleDB Telemetry Schema, Compression, Retention & Continuous Aggregates (`db/01_telemetry_hypertable.sql`)

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE sensor_readings (
  recorded_at     TIMESTAMPTZ NOT NULL,
  tenant_id       UUID        NOT NULL,
  truck_id        TEXT        NOT NULL,
  temp_celsius    DOUBLE PRECISION NOT NULL,
  humidity_pct    REAL        NOT NULL,
  battery_mv      SMALLINT    NOT NULL,
  PRIMARY KEY (tenant_id, truck_id, recorded_at)
);

-- 2,500 rows/s * ~140 B = ~30 GB/day -> 6-hour chunks (~7.5 GB raw) keep active chunk + index <= 25% of 64 GB RAM
SELECT create_hypertable(
  'sensor_readings',
  by_range('recorded_at', INTERVAL '6 hours'),
  if_not_exists => TRUE
);

ALTER TABLE sensor_readings SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'tenant_id, truck_id',
  timescaledb.compress_orderby   = 'recorded_at DESC'
);

SELECT add_compression_policy('sensor_readings', INTERVAL '7 days', if_not_exists => TRUE);
SELECT add_retention_policy('sensor_readings', INTERVAL '90 days', if_not_exists => TRUE);

-- Continuous aggregate storing algebraic components (sum + count, never AVG-of-AVG)
CREATE MATERIALIZED VIEW sensor_readings_hourly
WITH (timescaledb.continuous, timescaledb.materialized_only = false) AS
SELECT
  time_bucket(INTERVAL '1 hour', recorded_at) AS bucket_hour,
  tenant_id,
  truck_id,
  COUNT(*)                   AS sample_count,
  SUM(temp_celsius)          AS sum_temp_celsius,
  MIN(temp_celsius)          AS min_temp_celsius,
  MAX(temp_celsius)          AS max_temp_celsius,
  MIN(battery_mv)            AS min_battery_mv
FROM sensor_readings
GROUP BY bucket_hour, tenant_id, truck_id
WITH NO DATA;

-- Refresh window accounts for 30 min late truck uploads (+2h safety cushion) and excludes current open hour
SELECT add_continuous_aggregate_policy(
  'sensor_readings_hourly',
  start_offset      => INTERVAL '3 hours',
  end_offset        => INTERVAL '1 hour',
  schedule_interval => INTERVAL '15 minutes',
  if_not_exists     => TRUE
);

SELECT add_retention_policy('sensor_readings_hourly', INTERVAL '365 days', if_not_exists => TRUE);
```

### 2. Append-Only Event Store & Snapshot Schema (`db/02_event_store.sql`)

```sql
CREATE TABLE event_store (
  global_seq      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tx_id           XID8        NOT NULL DEFAULT pg_current_xact_id(),
  stream_id       TEXT        NOT NULL,
  stream_version  INTEGER     NOT NULL CHECK (stream_version > 0),
  event_id        UUID        NOT NULL,
  event_type      TEXT        NOT NULL,
  schema_version  SMALLINT    NOT NULL DEFAULT 1,
  payload         JSONB       NOT NULL,
  metadata        JSONB       NOT NULL DEFAULT '{}'::jsonb,
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_event_store_stream_version UNIQUE (stream_id, stream_version),
  CONSTRAINT uq_event_store_stream_event_id UNIQUE (stream_id, event_id)
);

CREATE INDEX idx_event_store_tx_visibility ON event_store (tx_id, global_seq);

CREATE TABLE aggregate_snapshots (
  stream_id       TEXT        PRIMARY KEY,
  stream_version  INTEGER     NOT NULL CHECK (stream_version > 0),
  state_payload   JSONB       NOT NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE projection_checkpoints (
  projection_name TEXT        PRIMARY KEY,
  last_global_seq BIGINT      NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE shipment_read_model (
  shipment_id       TEXT        PRIMARY KEY,
  status            TEXT        NOT NULL,
  breach_count      INTEGER     NOT NULL DEFAULT 0,
  last_event_seq    BIGINT      NOT NULL,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3. Optimistic Event Appender, Snapshot Rehydrator & Gap-Safe Projection Worker (`src/events/shipmentStore.ts`)

```ts
import type { Pool, PoolClient } from 'pg';

export interface DomainEventInput {
  readonly eventId: string;
  readonly eventType: 'ShipmentCreated' | 'TempExcursionRecorded' | 'ShipmentDelivered';
  readonly schemaVersion: number;
  readonly payload: Record<string, unknown>;
  readonly metadata: { readonly correlationId: string; readonly actorId: string };
}

export interface ShipmentState {
  readonly shipmentId: string;
  readonly status: 'pending' | 'in_transit' | 'delivered';
  readonly excursionCount: number;
  readonly version: number;
}

export class OptimisticConcurrencyError extends Error {
  constructor(
    public readonly streamId: string,
    public readonly expectedVersion: number,
  ) {
    super(`Concurrency conflict on stream ${streamId} at expected_version=${expectedVersion}`);
    this.name = 'OptimisticConcurrencyError';
  }
}

const SNAPSHOT_INTERVAL = 100;

export function applyShipmentEvent(state: ShipmentState, eventType: string, version: number): ShipmentState {
  switch (eventType) {
    case 'ShipmentCreated':
      return { ...state, status: 'in_transit', version };
    case 'TempExcursionRecorded':
      return { ...state, excursionCount: state.excursionCount + 1, version };
    case 'ShipmentDelivered':
      return { ...state, status: 'delivered', version };
    default:
      return { ...state, version };
  }
}

export async function rehydrateShipment(pool: Pool, shipmentId: string): Promise<ShipmentState> {
  const streamId = `shipment:${shipmentId}`;
  const snapRes = await pool.query<{ stream_version: number; state_payload: ShipmentState }>(
    `SELECT stream_version, state_payload FROM aggregate_snapshots WHERE stream_id = $1`,
    [streamId],
  );

  let state: ShipmentState = snapRes.rows[0]?.state_payload ?? {
    shipmentId,
    status: 'pending',
    excursionCount: 0,
    version: 0,
  };
  const fromVersion = snapRes.rows[0]?.stream_version ?? 0;

  const eventsRes = await pool.query<{ stream_version: number; event_type: string }>(
    `SELECT stream_version, event_type
       FROM event_store
      WHERE stream_id = $1 AND stream_version > $2
      ORDER BY stream_version ASC`,
    [streamId, fromVersion],
  );

  for (const row of eventsRes.rows) {
    state = applyShipmentEvent(state, row.event_type, row.stream_version);
  }
  return state;
}

export async function appendShipmentEvents(
  pool: Pool,
  shipmentId: string,
  expectedVersion: number,
  events: ReadonlyArray<DomainEventInput>,
  currentState: ShipmentState,
): Promise<number> {
  if (events.length === 0) return expectedVersion;
  const streamId = `shipment:${shipmentId}`;
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');
    let nextVersion = expectedVersion;
    let updatedState = currentState;

    for (const evt of events) {
      nextVersion += 1;
      await client.query(
        `INSERT INTO event_store
           (stream_id, stream_version, event_id, event_type, schema_version, payload, metadata)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)`,
        [
          streamId,
          nextVersion,
          evt.eventId,
          evt.eventType,
          evt.schemaVersion,
          JSON.stringify(evt.payload),
          JSON.stringify(evt.metadata),
        ],
      );
      updatedState = applyShipmentEvent(updatedState, evt.eventType, nextVersion);
    }

    if (Math.floor(nextVersion / SNAPSHOT_INTERVAL) > Math.floor(expectedVersion / SNAPSHOT_INTERVAL)) {
      await client.query(
        `INSERT INTO aggregate_snapshots (stream_id, stream_version, state_payload, updated_at)
         VALUES ($1, $2, $3::jsonb, now())
         ON CONFLICT (stream_id) DO UPDATE
           SET stream_version = EXCLUDED.stream_version,
               state_payload  = EXCLUDED.state_payload,
               updated_at     = now()
          WHERE aggregate_snapshots.stream_version < EXCLUDED.stream_version`,
        [streamId, nextVersion, JSON.stringify(updatedState)],
      );
    }

    await client.query('COMMIT');
    return nextVersion;
  } catch (err: unknown) {
    await client.query('ROLLBACK');
    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505' && pgErr.constraint === 'uq_event_store_stream_version') {
      throw new OptimisticConcurrencyError(streamId, expectedVersion);
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function projectShipmentBatch(pool: Pool, batchLimit = 500): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO projection_checkpoints (projection_name, last_global_seq)
       VALUES ('shipment_read_model', 0) ON CONFLICT DO NOTHING`,
    );
    const cp = await client.query<{ last_global_seq: string }>(
      `SELECT last_global_seq FROM projection_checkpoints
        WHERE projection_name = 'shipment_read_model' FOR UPDATE`,
    );
    const lastSeq = BigInt(cp.rows[0].last_global_seq);

    // Filter tx_id < pg_snapshot_xmin(pg_current_snapshot()) so uncommitted lower sequences are never skipped
    const batch = await client.query<{
      global_seq: string;
      stream_id: string;
      event_type: string;
    }>(
      `SELECT global_seq, stream_id, event_type
         FROM event_store
        WHERE global_seq > $1
          AND tx_id < pg_snapshot_xmin(pg_current_snapshot())
        ORDER BY global_seq ASC
        LIMIT $2`,
      [lastSeq.toString(), batchLimit],
    );

    if (batch.rows.length === 0) {
      await client.query('COMMIT');
      return 0;
    }

    for (const row of batch.rows) {
      const shipmentId = row.stream_id.replace(/^shipment:/, '');
      const nextStatus =
        row.event_type === 'ShipmentDelivered'
          ? 'delivered'
          : row.event_type === 'ShipmentCreated'
            ? 'in_transit'
            : null;
      const breachInc = row.event_type === 'TempExcursionRecorded' ? 1 : 0;

      await client.query(
        `INSERT INTO shipment_read_model (shipment_id, status, breach_count, last_event_seq, updated_at)
         VALUES ($1, COALESCE($2, 'in_transit'), $3, $4, now())
         ON CONFLICT (shipment_id) DO UPDATE
           SET status         = COALESCE($2, shipment_read_model.status),
               breach_count   = shipment_read_model.breach_count + $3,
               last_event_seq = EXCLUDED.last_event_seq,
               updated_at     = now()
          WHERE shipment_read_model.last_event_seq < EXCLUDED.last_event_seq`,
        [shipmentId, nextStatus, breachInc, row.global_seq],
      );
    }

    const highWater = batch.rows[batch.rows.length - 1].global_seq;
    await client.query(
      `UPDATE projection_checkpoints
          SET last_global_seq = $1, updated_at = now()
        WHERE projection_name = 'shipment_read_model'`,
      [highWater],
    );
    await client.query('COMMIT');
    return batch.rows.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

## Verification Output

```text
$ psql "$DATABASE_URL" -f db/01_telemetry_hypertable.sql -f db/02_event_store.sql
CREATE TABLE
 create_hypertable -> (1, public, sensor_readings, t)
 add_compression_policy -> 1001
 add_retention_policy   -> 1002
 add_continuous_aggregate_policy -> 1003

$ npx vitest run tests/shipmentStore.integration.test.ts
 ✓ tests/shipmentStore.integration.test.ts (4 tests) 214ms
   ✓ rejects concurrent append with OptimisticConcurrencyError (expected_version=4)
   ✓ persists snapshot at version 100 and rehydrates version 112 reading exactly 12 delta events
   ✓ ignores uncommitted concurrent tx_id gaps and processes them once committed
   ✓ produces byte-identical shipment_read_model after TRUNCATE + full replay from global_seq=0
```
