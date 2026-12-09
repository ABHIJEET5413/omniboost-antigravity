import { createStore } from './store.js';

export const SEED_IDS = {
  teams: {
    alpha: '11111111-1111-4111-8111-111111111111',
    beta: '22222222-2222-4222-8222-222222222222',
  },
  users: {
    aliceOwner: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    bobAdmin: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    charlieMember: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    dianaBetaOwner: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  },
  tokens: {
    aliceOwner: 'session-alice-owner-alpha',
    bobAdmin: 'session-bob-admin-alpha',
    charlieMember: 'session-charlie-member-alpha',
    dianaBetaOwner: 'session-diana-owner-beta',
  },
};

export function seedBulkInvoices(db, teamId, count, startIndex = 100) {
  const newInvoices = [];
  const newItems = [];

  for (let i = 0; i < count; i += 1) {
    const seq = startIndex + i;
    const invoiceId = `90000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
    const issuedAt = new Date(Date.UTC(2026, 0, 1) + seq * 3600_000).toISOString();

    const itemA = {
      id: `91000000-0000-4000-8000-${String(seq * 2).padStart(12, '0')}`,
      invoice_id: invoiceId,
      description: `Compute tier usage #${seq}`,
      quantity: 2,
      unit_price_cents: 1500,
      line_total_cents: 3000,
    };
    const itemB = {
      id: `91000000-0000-4000-8000-${String(seq * 2 + 1).padStart(12, '0')}`,
      invoice_id: invoiceId,
      description: `Storage add-on #${seq}`,
      quantity: 1,
      unit_price_cents: 500,
      line_total_cents: 500,
    };

    newInvoices.push({
      id: invoiceId,
      team_id: teamId,
      invoice_number: `INV-${String(seq).padStart(5, '0')}`,
      status: seq % 3 === 0 ? 'OPEN' : 'PAID',
      currency: 'USD',
      total_cents: itemA.line_total_cents + itemB.line_total_cents,
      issued_at: issuedAt,
    });
    newItems.push(itemA, itemB);
  }

  db.appendSeed('invoices', newInvoices);
  db.appendSeed('invoice_items', newItems);
  return newInvoices;
}

export function createSeededStore(options = {}) {
  const db = createStore(options);

  db.seedTable('users', [
    { id: SEED_IDS.users.aliceOwner, email: 'alice@alpha.example', name: 'Alice Owner' },
    { id: SEED_IDS.users.bobAdmin, email: 'bob@alpha.example', name: 'Bob Admin' },
    { id: SEED_IDS.users.charlieMember, email: 'charlie@alpha.example', name: 'Charlie Member' },
    { id: SEED_IDS.users.dianaBetaOwner, email: 'diana@beta.example', name: 'Diana Beta' },
  ]);

  db.seedTable('sessions', [
    { token: SEED_IDS.tokens.aliceOwner, user_id: SEED_IDS.users.aliceOwner },
    { token: SEED_IDS.tokens.bobAdmin, user_id: SEED_IDS.users.bobAdmin },
    { token: SEED_IDS.tokens.charlieMember, user_id: SEED_IDS.users.charlieMember },
    { token: SEED_IDS.tokens.dianaBetaOwner, user_id: SEED_IDS.users.dianaBetaOwner },
  ]);

  db.seedTable('teams', [
    {
      id: SEED_IDS.teams.alpha,
      name: 'Alpha Labs',
      plan: 'pro',
      credit_balance: 100,
      created_at: '2026-01-01T00:00:00.000Z',
    },
    {
      id: SEED_IDS.teams.beta,
      name: 'Beta Corp',
      plan: 'enterprise',
      credit_balance: 500,
      created_at: '2026-01-02T00:00:00.000Z',
    },
  ]);

  db.seedTable('team_members', [
    {
      team_id: SEED_IDS.teams.alpha,
      user_id: SEED_IDS.users.aliceOwner,
      role: 'OWNER',
      created_at: '2026-01-01T00:00:00.000Z',
    },
    {
      team_id: SEED_IDS.teams.alpha,
      user_id: SEED_IDS.users.bobAdmin,
      role: 'ADMIN',
      created_at: '2026-01-01T01:00:00.000Z',
    },
    {
      team_id: SEED_IDS.teams.alpha,
      user_id: SEED_IDS.users.charlieMember,
      role: 'MEMBER',
      created_at: '2026-01-01T02:00:00.000Z',
    },
    {
      team_id: SEED_IDS.teams.beta,
      user_id: SEED_IDS.users.dianaBetaOwner,
      role: 'OWNER',
      created_at: '2026-01-02T00:00:00.000Z',
    },
  ]);

  seedBulkInvoices(db, SEED_IDS.teams.alpha, 3, 1);
  seedBulkInvoices(db, SEED_IDS.teams.beta, 1, 50);

  db.resetQueryStats();
  return db;
}
