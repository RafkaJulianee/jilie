import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3001),
  laravelApiUrl: (process.env.LARAVEL_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/+$/, ''),
  internalApiSecret: process.env.INTERNAL_API_SECRET || '',
  corsOrigins: (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  matchTimeoutMs: Number(process.env.MATCH_TIMEOUT_MS || 45000),
  reconnectGraceMs: Number(process.env.RECONNECT_GRACE_MS || 6000),
  skipCooldownMs: Number(process.env.SKIP_COOLDOWN_MS || 15000),
  repeatFallbackWaitMs: Number(process.env.REPEAT_FALLBACK_WAIT_MS || 5000),
  recentPartnerWindowMs: Number(process.env.RECENT_PARTNER_WINDOW_MS || 600000),
};
