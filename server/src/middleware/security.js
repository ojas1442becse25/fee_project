import { env, isAllowedOrigin } from '../config/env.js';
import { HttpError } from '../utils/http.js';

// Small in-memory limiters for authentication and AI endpoints. Suitable for a
// single-instance university demo; a shared store would be used in production.
function createRateLimiter({ windowMs, max, message, keyBuilder }) {
  const attempts = new Map();
  return function rateLimit(req, res, next) {
    const key = keyBuilder(req);
    const now = Date.now();
    const entry = attempts.get(key);
    if (!entry || now - entry.startedAt > windowMs) {
      attempts.set(key, { startedAt: now, count: 1 });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - entry.startedAt)) / 1000));
      res.set('Retry-After', String(retryAfter));
      return next(new HttpError(429, message, { retryAfter }));
    }
    return next();
  };
}

export const rateLimitAuth = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please try again later.',
  keyBuilder: (req) => `${req.ip}:${req.path}`,
});

export const rateLimitAI = createRateLimiter({
  windowMs: env.gemini.rateLimitWindowMs,
  max: env.gemini.rateLimitMax,
  message: 'AI rate limit reached. Please wait a moment before sending another AI request.',
  keyBuilder: (req) => (req.user?.id ? `user:${req.user.id}` : `ip:${req.ip}`),
});

export function securityHeaders(_req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('Cross-Origin-Resource-Policy', 'same-site');
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

export function originGuard(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  // Non-browser clients (curl, tests) have no Origin header.
  if (isAllowedOrigin(origin)) return next();
  next(new HttpError(403, 'Request origin is not allowed.'));
}
