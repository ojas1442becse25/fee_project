import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { forbidden, unauthorized } from '../utils/http.js';

const USER_SQL = `
  SELECT u.user_id, u.full_name, u.email, u.role_id, r.role_name, u.is_active
    FROM users u
    JOIN roles r ON r.role_id = u.role_id
   WHERE u.user_id = ?`;

export function mapUser(row) {
  if (!row) return null;
  return {
    id: row.user_id,
    name: row.full_name,
    email: row.email,
    role: row.role_name,
    isActive: Boolean(row.is_active),
  };
}

export function issueToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, issuer: 'avenza-api' }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(env.cookieName, { httpOnly: true, sameSite: 'lax', secure: env.cookieSecure, path: '/' });
}

function readToken(req) {
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return req.cookies?.[env.cookieName] ?? null;
}

export async function attachUser(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret, { issuer: 'avenza-api' });
    const rows = await query(USER_SQL, [Number(payload.sub)]);
    const row = rows[0];
    if (row?.is_active) req.user = mapUser(row);
  } catch {
    req.user = null;
  }
  next();
}

export function requireAuth(req, _res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== 'admin') return next(forbidden('Administrator access is required.'));
  next();
}

export async function loadUserById(id) {
  const rows = await query(USER_SQL, [id]);
  return mapUser(rows[0]);
}
