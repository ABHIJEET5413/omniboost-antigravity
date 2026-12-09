const DEFAULT_TABLES = [
  'users',
  'sessions',
  'teams',
  'team_members',
  'credit_redemptions',
  'invoices',
  'invoice_items',
];

const DEFAULT_UNIQUE_CONSTRAINTS = {
  users: [['id'], ['email']],
  sessions: [['token']],
  teams: [['id']],
  team_members: [['team_id', 'user_id']],
  credit_redemptions: [['id'], ['team_id', 'idempotency_key']],
  invoices: [['id'], ['team_id', 'invoice_number']],
  invoice_items: [['id']],
};

function yieldIo(delayMs) {
  if (delayMs <= 0) {
    return new Promise((resolve) => setImmediate(resolve));
  }
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function assertTableExists(tables, table) {
  if (!Object.prototype.hasOwnProperty.call(tables, table)) {
    throw new Error(`Unknown table: ${table}`);
  }
}

function checkUniqueConstraints(rows, newRow, constraintList, ignoreIndex = -1) {
  for (const keyColumns of constraintList) {
    const hasNullish = keyColumns.some((col) => newRow[col] === null || newRow[col] === undefined);
    if (hasNullish) continue;

    for (let i = 0; i < rows.length; i += 1) {
      if (i === ignoreIndex) continue;
      const candidate = rows[i];
      const matchesAll = keyColumns.every((col) => candidate[col] === newRow[col]);
      if (matchesAll) {
        const err = new Error(`Unique constraint violation on (${keyColumns.join(', ')})`);
        err.code = 'UNIQUE_VIOLATION';
        err.columns = keyColumns;
        throw err;
      }
    }
  }
}

export function createStore({ ioDelayMs = 2 } = {}) {
  let tables = Object.fromEntries(DEFAULT_TABLES.map((name) => [name, []]));
  const queryLog = [];
  let txQueue = Promise.resolve();

  function recordQuery(sql, params = []) {
    queryLog.push({
      sql,
      params: structuredClone(params),
      timestamp: Date.now(),
    });
  }

  function makeExecutor() {
    return {
      async findOne(table, predicate, sql = `SELECT * FROM ${table} LIMIT 1`, params = []) {
        assertTableExists(tables, table);
        recordQuery(sql, params);
        await yieldIo(ioDelayMs);
        const found = tables[table].find(predicate);
        return found ? structuredClone(found) : null;
      },

      async findMany(
        table,
        predicate = () => true,
        options = {},
        sql = `SELECT * FROM ${table}`,
        params = [],
      ) {
        assertTableExists(tables, table);
        recordQuery(sql, params);
        await yieldIo(ioDelayMs);

        let matched = tables[table].filter(predicate);
        if (typeof options.sort === 'function') {
          matched = [...matched].sort(options.sort);
        }
        const offset = options.offset ?? 0;
        const limit = options.limit ?? matched.length;
        return matched.slice(offset, offset + limit).map((row) => structuredClone(row));
      },

      async count(table, predicate = () => true, sql = `SELECT COUNT(*) FROM ${table}`, params = []) {
        assertTableExists(tables, table);
        recordQuery(sql, params);
        await yieldIo(ioDelayMs);
        return tables[table].filter(predicate).length;
      },

      async insert(table, row, options = {}) {
        assertTableExists(tables, table);
        const sql = options.sqlLabel || `INSERT INTO ${table} VALUES (...)`;
        recordQuery(sql, options.params || []);
        await yieldIo(ioDelayMs);

        const copy = structuredClone(row);
        const constraints = [
          ...(DEFAULT_UNIQUE_CONSTRAINTS[table] || []),
          ...(options.uniqueKeys || []),
        ];
        checkUniqueConstraints(tables[table], copy, constraints);
        tables[table].push(copy);
        return structuredClone(copy);
      },

      async update(table, predicate, updater, sql = `UPDATE ${table}`, params = []) {
        assertTableExists(tables, table);
        recordQuery(sql, params);
        await yieldIo(ioDelayMs);

        const rows = tables[table];
        const constraints = DEFAULT_UNIQUE_CONSTRAINTS[table] || [];
        const updatedRows = [];

        for (let i = 0; i < rows.length; i += 1) {
          if (!predicate(rows[i])) continue;
          const nextRow = updater(structuredClone(rows[i]));
          checkUniqueConstraints(rows, nextRow, constraints, i);
          rows[i] = structuredClone(nextRow);
          updatedRows.push(structuredClone(nextRow));
        }

        return updatedRows;
      },

      async delete(table, predicate, sql = `DELETE FROM ${table}`, params = []) {
        assertTableExists(tables, table);
        recordQuery(sql, params);
        await yieldIo(ioDelayMs);

        const kept = [];
        const removed = [];
        for (const row of tables[table]) {
          if (predicate(row)) removed.push(structuredClone(row));
          else kept.push(row);
        }
        tables[table] = kept;
        return removed;
      },
    };
  }

  const base = makeExecutor();

  return {
    ...base,

    seedTable(table, rows) {
      assertTableExists(tables, table);
      tables[table] = rows.map((row) => structuredClone(row));
    },

    appendSeed(table, rows) {
      assertTableExists(tables, table);
      const constraints = DEFAULT_UNIQUE_CONSTRAINTS[table] || [];
      for (const row of rows) {
        const copy = structuredClone(row);
        checkUniqueConstraints(tables[table], copy, constraints);
        tables[table].push(copy);
      }
    },

    async transaction(workFn) {
      const runTx = async () => {
        const snapshot = structuredClone(tables);
        const tx = makeExecutor();
        try {
          return await workFn(tx);
        } catch (err) {
          tables = snapshot;
          throw err;
        }
      };

      const next = txQueue.then(runTx, runTx);
      txQueue = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    },

    getQueryStats() {
      return {
        count: queryLog.length,
        log: structuredClone(queryLog),
      };
    },

    resetQueryStats() {
      queryLog.length = 0;
    },
  };
}
