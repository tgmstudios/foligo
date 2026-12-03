const rateLimit = require('express-rate-limit');
const { RedisRateLimitStore } = require('./redis-rate-limit-store');

/**
 * Per-user rate limits for AI / agent routes (including the global Codex
 * provider). Keyed by authenticated user id so one user cannot exhaust the
 * shared provider for everyone; must be mounted AFTER authenticateToken.
 * Counters are shared across API workers through Redis (falling back to a
 * per-worker in-memory counter if Redis is unavailable). Monthly token/spend
 * quotas in the AI ledger still apply.
 */
const intEnv = (name, fallback) => {
  const n = parseInt(process.env[name], 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const WINDOW_MS = () => intEnv('AI_RATE_LIMIT_WINDOW_MS', 60 * 1000);

function createAiRateLimiter({ name, envMax, defaultMax, skip }) {
  return rateLimit({
    windowMs: WINDOW_MS(),
    limit: intEnv(envMax, defaultMax),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // Authenticated user id only. If it is somehow missing, fail closed into one
    // shared bucket rather than letting requests through unkeyed.
    keyGenerator: (req) => `${name}:${req.user?.id ?? 'anonymous'}`,
    store: new RedisRateLimitStore({ prefix: `rl:ai:${name}:` }),
    skip,
    handler: (req, res, _next, options) => {
      const resetMs = req.rateLimit?.resetTime ? req.rateLimit.resetTime.getTime() - Date.now() : options.windowMs;
      const retryAfter = Math.max(1, Math.ceil(resetMs / 1000));
      res.set('Retry-After', String(retryAfter));
      res.status(429).json({
        error: 'Too many AI requests. Please slow down and try again shortly.',
        code: 'AI_RATE_LIMITED',
        retryAfter,
      });
    },
  });
}

// Paths under /api/ai that are settings/management, not generation, or that
// have their own (agent) limiter.
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const GENERAL_SKIP = (req) => READ_METHODS.has(req.method) || req.path.startsWith('/agent') || req.path.startsWith('/personal');

/** General AI generation routes (/api/ai/*, content chat, GoApply). Default 30/min/user. */
const aiRateLimiter = createAiRateLimiter({ name: 'ai', envMax: 'AI_RATE_LIMIT_MAX', defaultMax: 30, skip: GENERAL_SKIP });
/** Streaming extension agent: each turn is a tool-loop request. Default 60/min/user. */
const aiAgentRateLimiter = createAiRateLimiter({ name: 'agent', envMax: 'AI_AGENT_RATE_LIMIT_MAX', defaultMax: 60 });

module.exports = { aiRateLimiter, aiAgentRateLimiter, createAiRateLimiter };
