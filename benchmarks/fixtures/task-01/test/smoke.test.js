import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { SEED_IDS, createSeededStore } from '../src/db/seed.js';
import { listTeamInvoices } from '../src/repositories/invoiceRepository.js';
import { redeemCredits } from '../src/services/billingService.js';

async function withServer(db, run) {
  const server = createApp(db);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

describe('baseline smoke tests', () => {
  it('returns 200 on /health', async () => {
    const db = createSeededStore();
    await withServer(db, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/health`);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { status: 'ok' });
    });
  });

  it('enforces team membership on GET /api/v1/teams/:teamId', async () => {
    const db = createSeededStore();
    await withServer(db, async (baseUrl) => {
      const unauth = await fetch(`${baseUrl}/api/v1/teams/${SEED_IDS.teams.alpha}`);
      assert.equal(unauth.status, 401);

      const crossTenant = await fetch(`${baseUrl}/api/v1/teams/${SEED_IDS.teams.alpha}`, {
        headers: { authorization: `Bearer ${SEED_IDS.tokens.dianaBetaOwner}` },
      });
      assert.equal(crossTenant.status, 403);

      const ok = await fetch(`${baseUrl}/api/v1/teams/${SEED_IDS.teams.alpha}`, {
        headers: { authorization: `Bearer ${SEED_IDS.tokens.aliceOwner}` },
      });
      assert.equal(ok.status, 200);
      const body = await ok.json();
      assert.equal(body.team.id, SEED_IDS.teams.alpha);
      assert.equal(body.role, 'OWNER');
    });
  });

  it('deducts credits on a single sequential redemption', async () => {
    const db = createSeededStore();
    const result = await redeemCredits(db, {
      teamId: SEED_IDS.teams.alpha,
      userId: SEED_IDS.users.aliceOwner,
      amount: 25,
      reason: 'api_quota',
    });

    assert.equal(result.remainingBalance, 75);
    assert.equal(result.redemption.amount, 25);
  });

  it('lists seeded invoices with line items', async () => {
    const db = createSeededStore();
    const invoices = await listTeamInvoices(db, SEED_IDS.teams.alpha, { limit: 10, offset: 0 });
    assert.equal(invoices.length, 3);
    assert.equal(invoices[0].items.length, 2);
  });
});
