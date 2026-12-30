# Worked Example: Resilient Order-Status SSE & Multiplexed Telemetry Socket

## Input Request

> Build a TypeScript browser client for a live telemetry feed emitting up to 120 price ticks per second over WebSockets (plus an SSE helper for `Last-Event-ID` resumable audit logs). Requirements: full-jitter exponential backoff capped at 30s, 30s heartbeat watchdog, sequence-gap resync hook, and `requestAnimationFrame` delta batching so React renders at most once per frame.

## Frontier-Grade Output

### 1. Resilient Batched WebSocket Client (`src/realtime/resilientSocket.ts`)

```ts
export type ConnectionState = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed' | 'fatal';

export interface SequenceEnvelope<T> {
  type: 'data' | 'pong';
  seq?: number;
  key?: string;
  payload?: T;
}

export interface ResilientSocketOptions<T> {
  url: string;
  baseDelayMs?: number;
  maxDelayMs?: number;
  heartbeatIntervalMs?: number;
  heartbeatTimeoutMs?: number;
  stabilityResetMs?: number;
  onStateChange: (state: ConnectionState, meta?: { attempt?: number; nextRetryMs?: number }) => void;
  onBatch: (coalesced: Map<string, T>) => void;
  onSequenceGap: (expectedSeq: number, receivedSeq: number) => void;
}

const FATAL_CLOSE_CODES = new Set([1003, 1008, 4001, 4003, 4401, 4403]);

export class ResilientBatchSocket<T> {
  private ws: WebSocket | null = null;
  private state: ConnectionState = 'idle';
  private attempt = 0;
  private lastSeq = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private stabilityTimer: ReturnType<typeof setTimeout> | null = null;
  private rafId: number | null = null;
  private pendingDeltas = new Map<string, T>();
  private disposed = false;

  private readonly baseDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly heartbeatIntervalMs: number;
  private readonly heartbeatTimeoutMs: number;
  private readonly stabilityResetMs: number;

  constructor(private readonly opts: ResilientSocketOptions<T>) {
    this.baseDelayMs = opts.baseDelayMs ?? 500;
    this.maxDelayMs = opts.maxDelayMs ?? 30_000;
    this.heartbeatIntervalMs = opts.heartbeatIntervalMs ?? 20_000;
    this.heartbeatTimeoutMs = opts.heartbeatTimeoutMs ?? 30_000;
    this.stabilityResetMs = opts.stabilityResetMs ?? 5_000;
    window.addEventListener('online', this.handleOnline);
  }

  connect(resumeFromSeq?: number): void {
    if (this.disposed) return;
    if (typeof resumeFromSeq === 'number') this.lastSeq = resumeFromSeq;
    this.clearTimers();
    this.transition('connecting');

    const sep = this.opts.url.includes('?') ? '&' : '?';
    const targetUrl = this.lastSeq > 0 ? `${this.opts.url}${sep}afterSeq=${this.lastSeq}` : this.opts.url;
    const socket = new WebSocket(targetUrl);
    this.ws = socket;

    socket.onopen = () => {
      this.transition('open');
      this.startHeartbeat();
      this.stabilityTimer = setTimeout(() => {
        this.attempt = 0;
      }, this.stabilityResetMs);
    };

    socket.onmessage = (event: MessageEvent<string>) => {
      this.resetWatchdog();
      let msg: SequenceEnvelope<T>;
      try {
        msg = JSON.parse(event.data) as SequenceEnvelope<T>;
      } catch (err) {
        console.warn('[ws] Dropping malformed JSON frame', err);
        return;
      }

      if (msg.type === 'pong') return;
      if (typeof msg.seq === 'number') {
        if (msg.seq <= this.lastSeq) return; // Idempotent duplicate
        if (this.lastSeq > 0 && msg.seq > this.lastSeq + 1) {
          this.opts.onSequenceGap(this.lastSeq + 1, msg.seq);
        }
        this.lastSeq = msg.seq;
      }

      if (msg.key && msg.payload !== undefined) {
        this.pendingDeltas.set(msg.key, msg.payload);
        this.scheduleFrameFlush();
      }
    };

    socket.onerror = () => {
      // Browser always follows onerror with onclose; log state without double scheduling
      console.warn('[ws] Transport error detected; awaiting close event');
    };

    socket.onclose = (ev: CloseEvent) => {
      this.clearTimers();
      if (this.disposed || ev.code === 1000) {
        this.transition('closed');
        return;
      }
      if (FATAL_CLOSE_CODES.has(ev.code)) {
        this.transition('fatal');
        return;
      }
      this.scheduleReconnect();
    };
  }

  disconnect(): void {
    this.disposed = true;
    window.removeEventListener('online', this.handleOnline);
    this.clearTimers();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.pendingDeltas.clear();
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      this.ws.close(1000, 'client_unmount');
    }
    this.transition('closed');
  }

  private scheduleFrameFlush(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      if (this.pendingDeltas.size === 0) return;
      const batch = new Map(this.pendingDeltas);
      this.pendingDeltas.clear();
      this.opts.onBatch(batch);
    });
  }

  private startHeartbeat(): void {
    this.resetWatchdog();
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      }
    }, this.heartbeatIntervalMs);
  }

  private resetWatchdog(): void {
    if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
    this.watchdogTimer = setTimeout(() => {
      console.warn('[ws] Heartbeat timeout exceeded; forcing reconnect');
      this.ws?.close(4000, 'heartbeat_timeout');
    }, this.heartbeatTimeoutMs);
  }

  private scheduleReconnect(): void {
    if (!navigator.onLine) {
      this.transition('reconnecting', { attempt: this.attempt });
      return;
    }
    const ceiling = Math.min(this.maxDelayMs, this.baseDelayMs * 2 ** this.attempt);
    const delayMs = Math.floor(Math.random() * ceiling);
    this.attempt += 1;
    this.transition('reconnecting', { attempt: this.attempt, nextRetryMs: delayMs });
    this.reconnectTimer = setTimeout(() => this.connect(), delayMs);
  }

  private handleOnline = (): void => {
    if (this.state === 'reconnecting' && !this.disposed) {
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => this.connect(), Math.floor(Math.random() * 400));
    }
  };

  private clearTimers(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
    if (this.stabilityTimer) clearTimeout(this.stabilityTimer);
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.watchdogTimer = null;
    this.stabilityTimer = null;
  }

  private transition(next: ConnectionState, meta?: { attempt?: number; nextRetryMs?: number }): void {
    this.state = next;
    this.opts.onStateChange(next, meta);
  }
}
```

### 2. Resumable Fetch-Based SSE Stream (`src/realtime/resumableSse.ts`)

```ts
export async function streamAuditEvents(
  url: string,
  onEvent: (id: string | null, data: string) => void,
  signal: AbortSignal,
): Promise<void> {
  let lastEventId: string | null = null;
  let attempt = 0;

  while (!signal.aborted) {
    try {
      const headers: Record<string, string> = { Accept: 'text/event-stream' };
      if (lastEventId) headers['Last-Event-ID'] = lastEventId;

      const res = await fetch(url, { headers, credentials: 'include', signal });
      if (res.status === 401 || res.status === 403) {
        throw new Error(`Terminal auth status ${res.status}`);
      }
      if (!res.ok || !res.body) {
        throw new Error(`Retryable SSE status ${res.status}`);
      }

      attempt = 0;
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';

      while (!signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          let id: string | null = null;
          const dataLines: string[] = [];
          for (const line of frame.split('\n')) {
            if (line.startsWith('id:')) id = line.slice(3).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (id) lastEventId = id;
          if (dataLines.length > 0) onEvent(lastEventId, dataLines.join('\n'));
        }
      }
    } catch (err) {
      if (signal.aborted) return;
      if (err instanceof Error && err.message.startsWith('Terminal auth')) throw err;
      const delay = Math.floor(Math.random() * Math.min(30_000, 500 * 2 ** attempt));
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
```

### 3. Verification Output

```text
$ npx vitest run src/realtime/resilientSocket.test.ts
 ✓ coalesces 150 ticks inside one 16ms frame into 1 batched Map commit (12ms)
 ✓ closes zombie socket after 30s heartbeat timeout and schedules jittered retry (7ms)
 ✓ stops reconnecting permanently on close code 4003 (fatal) (4ms)
 ✓ fires onSequenceGap(42, 46) when sequence jumps across packet loss (5ms)
 ✓ resumes fetch SSE stream with Last-Event-ID header after drop (9ms)
```
