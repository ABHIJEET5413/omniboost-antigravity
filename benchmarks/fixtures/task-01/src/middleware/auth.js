export class HttpError extends Error {
  constructor(statusCode, message, code = 'HTTP_ERROR') {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export async function authenticateRequest(req, db) {
  const header = req.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    throw new HttpError(401, 'Missing or malformed Authorization header', 'UNAUTHORIZED');
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new HttpError(401, 'Missing bearer token', 'UNAUTHORIZED');
  }

  const session = await db.findOne(
    'sessions',
    (row) => row.token === token,
    'SELECT token, user_id FROM sessions WHERE token = $1',
    [token],
  );
  if (!session) {
    throw new HttpError(401, 'Invalid session token', 'UNAUTHORIZED');
  }

  const user = await db.findOne(
    'users',
    (row) => row.id === session.user_id,
    'SELECT id, email, name FROM users WHERE id = $1',
    [session.user_id],
  );
  if (!user) {
    throw new HttpError(401, 'Session user not found', 'UNAUTHORIZED');
  }

  return user;
}

export async function requireTeamRole(db, user, teamId, allowedRoles = ['OWNER', 'ADMIN', 'MEMBER']) {
  const membership = await db.findOne(
    'team_members',
    (row) => row.team_id === teamId && row.user_id === user.id,
    'SELECT team_id, user_id, role FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, user.id],
  );

  if (!membership) {
    throw new HttpError(403, 'User does not belong to this workspace', 'FORBIDDEN');
  }

  if (!allowedRoles.includes(membership.role)) {
    throw new HttpError(403, 'Insufficient workspace role for this action', 'FORBIDDEN');
  }

  return membership;
}
