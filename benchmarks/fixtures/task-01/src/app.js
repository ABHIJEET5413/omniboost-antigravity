import http from 'node:http';
import { HttpError, authenticateRequest, requireTeamRole } from './middleware/auth.js';

export function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

export async function readJsonBody(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let total = 0;

  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new HttpError(413, 'Request body too large', 'PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new HttpError(400, `Invalid JSON request body: ${err.message}`, 'INVALID_JSON');
  }
}

export function createApp(db) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const pathname = url.pathname;
      const method = req.method || 'GET';

      if (method === 'GET' && pathname === '/health') {
        sendJson(res, 200, { status: 'ok' });
        return;
      }

      const teamDetailMatch = pathname.match(/^\/api\/v1\/teams\/([^/]+)$/);
      if (method === 'GET' && teamDetailMatch) {
        const teamId = decodeURIComponent(teamDetailMatch[1]);
        const user = await authenticateRequest(req, db);
        const membership = await requireTeamRole(db, user, teamId, ['OWNER', 'ADMIN', 'MEMBER']);
        const team = await db.findOne(
          'teams',
          (row) => row.id === teamId,
          'SELECT id, name, plan, credit_balance, created_at FROM teams WHERE id = $1',
          [teamId],
        );
        if (!team) {
          throw new HttpError(404, 'Team not found', 'TEAM_NOT_FOUND');
        }
        sendJson(res, 200, { team, role: membership.role });
        return;
      }

      const teamMembersMatch = pathname.match(/^\/api\/v1\/teams\/([^/]+)\/members$/);
      if (method === 'GET' && teamMembersMatch) {
        const teamId = decodeURIComponent(teamMembersMatch[1]);
        const user = await authenticateRequest(req, db);
        await requireTeamRole(db, user, teamId, ['OWNER', 'ADMIN', 'MEMBER']);
        const members = await db.findMany(
          'team_members',
          (row) => row.team_id === teamId,
          { sort: (a, b) => a.created_at.localeCompare(b.created_at) },
          'SELECT team_id, user_id, role, created_at FROM team_members WHERE team_id = $1',
          [teamId],
        );
        sendJson(res, 200, { members });
        return;
      }

      sendJson(res, 404, { error: 'Route not found', code: 'NOT_FOUND' });
    } catch (err) {
      const statusCode = err instanceof HttpError ? err.statusCode : 500;
      const code = err instanceof HttpError ? err.code : 'INTERNAL_ERROR';
      const message = statusCode === 500 ? 'Internal server error' : err.message;
      sendJson(res, statusCode, { error: message, code });
    }
  });

  return server;
}
