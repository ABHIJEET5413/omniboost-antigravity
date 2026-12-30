# Worked Example: Idempotent, Dry-Run-Safe Issue-to-Digest Automation Script

## Input Request
> "Write a zero-dependency Node.js 20+ scheduled automation script that polls high-priority GitHub issues labeled `customer-bug` created/updated since the last checkpoint, posts clean alerts to a Slack webhook with strict deduplication, supports `--dry-run`, enforces a blast-radius cap (`<= 15` alerts/run), handles `429/5xx` backoff, and writes failed items to a dead-letter log."

## Frontier-Grade Output (`scripts/sync_urgent_issues.mjs`)

```js
import fs from 'node:fs';
import path from 'node:path';

const DRY_RUN = process.argv.includes('--dry-run');
const ALLOW_LARGE = process.argv.includes('--allow-large-batch');
const MAX_ALERTS_PER_RUN = 15;
const STATE_PATH = path.resolve(process.env.SYNC_STATE_FILE || '.sync-state.json');
const DLQ_PATH = path.resolve(process.env.SYNC_DLQ_FILE || '.sync-dlq.jsonl');

const GITHUB_REPO = process.env.GITHUB_REPO; // e.g. "acme/core-api"
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

if (!GITHUB_REPO || !GITHUB_TOKEN || (!DRY_RUN && !SLACK_WEBHOOK_URL)) {
  console.error('Missing required env vars: GITHUB_REPO, GITHUB_TOKEN, SLACK_WEBHOOK_URL');
  process.exit(2);
}

function loadState() {
  if (!fs.existsSync(STATE_PATH)) {
    return { lastCursorIso: new Date(Date.now() - 24 * 3600_000).toISOString(), sentKeys: {} };
  }
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
}

function saveStateAtomic(state) {
  const tmp = `${STATE_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_PATH);
}

async function fetchWithBackoff(url, options = {}, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const res = await fetch(url, { ...options, signal: AbortSignal.timeout(12_000) });
    if (res.ok) return res;
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt === maxAttempts) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    const retryAfterSec = Number(res.headers.get('retry-after') || 0);
    const waitMs = retryAfterSec > 0 ? retryAfterSec * 1000 : (2 ** attempt) * 500 + Math.floor(Math.random() * 250);
    await new Promise((r) => setTimeout(r, waitMs));
  }
  throw new Error('Exhausted retry loop unexpectedly');
}

async function run() {
  const startedAt = Date.now();
  const state = loadState();
  // Subtract 5-minute overlap safety buffer; dedup ledger prevents duplicate alerts
  const sinceIso = new Date(Date.parse(state.lastCursorIso) - 5 * 60_000).toISOString();
  const url = `https://api.github.com/repos/${GITHUB_REPO}/issues?labels=customer-bug&state=open&since=${encodeURIComponent(sinceIso)}&per_page=50`;

  const res = await fetchWithBackoff(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      'User-Agent': 'acme-urgent-sync/1.0',
    },
  });
  const items = (await res.json()).filter((i) => !i.pull_request);
  const pending = items.filter((issue) => !state.sentKeys[`gh:${issue.id}:${issue.updated_at}`]);

  // Blast-radius circuit breaker
  if (pending.length > MAX_ALERTS_PER_RUN && !ALLOW_LARGE) {
    console.error(`ABORT: ${pending.length} pending alerts exceed MAX_ALERTS_PER_RUN (${MAX_ALERTS_PER_RUN}). Re-run with --allow-large-batch if expected.`);
    process.exit(1);
  }

  let sent = 0;
  let failed = 0;
  for (const issue of pending) {
    const dedupKey = `gh:${issue.id}:${issue.updated_at}`;
    const payload = { text: `[customer-bug] #${issue.number}: ${issue.title} (${issue.html_url})` };
    if (DRY_RUN) {
      console.log(`[DRY-RUN] Would post ${dedupKey}: ${payload.text}`);
      sent += 1;
      continue;
    }
    try {
      await fetchWithBackoff(SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      state.sentKeys[dedupKey] = new Date().toISOString();
      sent += 1;
    } catch (err) {
      failed += 1;
      fs.appendFileSync(DLQ_PATH, `${JSON.stringify({ ts: new Date().toISOString(), issue: issue.number, error: err.message })}\n`);
    }
  }

  if (!DRY_RUN && failed === 0) {
    state.lastCursorIso = new Date().toISOString();
    saveStateAtomic(state);
  }

  const summary = { dryRun: DRY_RUN, scanned: items.length, skippedDup: items.length - pending.length, sent, failed, durationMs: Date.now() - startedAt };
  console.log(JSON.stringify(summary));
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal sync error:', err.message);
  process.exit(1);
});
```
