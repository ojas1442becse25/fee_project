import 'dotenv/config';

const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const isLoopbackHost = (host) => ['127.0.0.1', 'localhost', '::1'].includes(String(host ?? '').trim().toLowerCase());

function resolveDbSsl(host) {
  const raw = String(process.env.DB_SSL ?? '').trim().toLowerCase();
  if (raw === 'false' || raw === '0') return undefined;
  if (raw === 'true' || raw === '1') return { rejectUnauthorized: true };
  // Use MySQL 8 TLS on loopback hosts so caching_sha2_password works cleanly on cold restarts
  return isLoopbackHost(host) ? { rejectUnauthorized: false } : undefined;
}

const configuredClientOrigins = (process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const LOOPBACK_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const LAN_ORIGIN_RE = /^https?:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i;

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME,
    connectionLimit: Number(process.env.DB_POOL_SIZE ?? 10),
    ssl: resolveDbSsl(process.env.DB_HOST),
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  },
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  cookieName: process.env.AUTH_COOKIE_NAME ?? 'avenza_token',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  clientOrigins: configuredClientOrigins,
  gemini: {
    apiKey: String(process.env.GEMINI_API_KEY ?? '').trim(),
    model: String(process.env.GEMINI_MODEL ?? '').trim() || 'gemini-3.5-flash-lite',
    timeoutMs: Math.max(5000, Math.min(60000, Number(process.env.AI_TIMEOUT_MS ?? 25000) || 25000)),
    rateLimitMax: Math.max(1, Number(process.env.AI_RATE_LIMIT_MAX ?? 20) || 20),
    rateLimitWindowMs: Math.max(60000, Number(process.env.AI_RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000) || 15 * 60 * 1000),
  },
  isProduction: process.env.NODE_ENV === 'production',
};

export function isAllowedOrigin(origin) {
  if (!origin) return true;
  const normalized = String(origin).trim().replace(/\/+$/, '');
  if (configuredClientOrigins.includes(normalized)) return true;
  if (!env.isProduction && (LOOPBACK_ORIGIN_RE.test(normalized) || LAN_ORIGIN_RE.test(normalized))) {
    return true;
  }
  return false;
}
