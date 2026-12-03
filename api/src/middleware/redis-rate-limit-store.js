const { MemoryStore } = require('express-rate-limit');
const { getRedisClient } = require('../services/core/redis');

// Atomic fixed-window counter: INCR, set the TTL on first hit (or repair a
// missing TTL), and return [count, ms-until-reset].
const INCREMENT_SCRIPT = `
local c = redis.call('INCR', KEYS[1])
local t = redis.call('PTTL', KEYS[1])
if c == 1 or t < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  t = tonumber(ARGV[1])
end
return {c, t}
`;

/**
 * express-rate-limit store shared across API workers via Redis. If Redis is
 * unavailable or errors, it degrades to a per-worker in-memory counter instead
 * of failing the request, so an outage never takes AI routes down.
 */
class RedisRateLimitStore {
  constructor({ prefix = 'rl:', getClient = getRedisClient } = {}) {
    this.prefix = prefix;
    this.getClient = getClient;
    this.fallback = new MemoryStore();
    this.localKeys = true; // express-rate-limit: false means store is shared; set in init
  }

  init(options) {
    this.windowMs = options.windowMs;
    this.fallback.init(options);
  }

  client() {
    const c = this.getClient();
    return c && c.isReady ? c : null;
  }

  async increment(key) {
    const client = this.client();
    if (client) {
      try {
        const [totalHits, ttl] = await client.eval(INCREMENT_SCRIPT, {
          keys: [this.prefix + key],
          arguments: [String(this.windowMs)],
        });
        return { totalHits: Number(totalHits), resetTime: new Date(Date.now() + Number(ttl)) };
      } catch (err) {
        console.error('Redis rate-limit increment failed, using local counter:', err.message);
      }
    }
    return this.fallback.increment(key);
  }

  async decrement(key) {
    const client = this.client();
    if (client) {
      try { await client.decr(this.prefix + key); } catch (err) { console.error('Redis rate-limit decrement failed:', err.message); }
    }
    return this.fallback.decrement(key);
  }

  async resetKey(key) {
    const client = this.client();
    if (client) {
      try { await client.del(this.prefix + key); } catch (err) { console.error('Redis rate-limit reset failed:', err.message); }
    }
    return this.fallback.resetKey(key);
  }
}

module.exports = { RedisRateLimitStore, INCREMENT_SCRIPT };
