import crypto from 'node:crypto';
import { HttpError } from '../middleware/auth.js';

export async function redeemCredits(db, { teamId, userId, amount, reason = 'credit_usage' }) {
  const team = await db.findOne(
    'teams',
    (row) => row.id === teamId,
    'SELECT id, name, credit_balance FROM teams WHERE id = $1',
    [teamId],
  );

  if (!team) {
    throw new HttpError(404, 'Team not found', 'TEAM_NOT_FOUND');
  }

  if (team.credit_balance < amount) {
    throw new HttpError(409, 'Insufficient credit balance', 'INSUFFICIENT_CREDITS');
  }

  const updatedTeams = await db.update(
    'teams',
    (row) => row.id === teamId,
    (row) => ({
      ...row,
      credit_balance: row.credit_balance - amount,
    }),
    'UPDATE teams SET credit_balance = credit_balance - $1 WHERE id = $2',
    [amount, teamId],
  );

  const updatedTeam = updatedTeams[0];
  const redemption = await db.insert(
    'credit_redemptions',
    {
      id: crypto.randomUUID(),
      team_id: teamId,
      user_id: userId,
      amount,
      reason,
      idempotency_key: null,
      balance_after: updatedTeam.credit_balance,
      created_at: new Date().toISOString(),
    },
    {
      sqlLabel: 'INSERT INTO credit_redemptions (id, team_id, user_id, amount, reason, balance_after) VALUES ($1, $2, $3, $4, $5, $6)',
      params: [teamId, userId, amount, reason, updatedTeam.credit_balance],
    },
  );

  return {
    redemption,
    remainingBalance: updatedTeam.credit_balance,
  };
}
