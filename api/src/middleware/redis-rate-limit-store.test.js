const { RedisRateLimitStore } = require('./redis-rate-limit-store');

// Minimal in-memory stand-in for the node-redis calls the store uses.
function fakeRedis() {
  const data = new Map();
  return {
    isReady: true,
    data,
    async eval(_script, { keys, arguments: [ttl] }) {
      const k = keys[0];
      const e = data.get(k) || { c: 0, exp: Date.now() + Number(ttl) };
      e.c += 1; data.set(k, e);
      return [e.c, e.exp - Date.now()];
    },
    async decr(k) { const e = data.get(k); if (e) e.c -= 1; },
    async del(k) { data.delete(k); },
  };
}

test('two stores (workers) sharing one Redis share the counter', async () => {
  const redis = fakeRedis();
  const a = new RedisRateLimitStore({ prefix: 'rl:t:', getClient: () => redis });
  const b = new RedisRateLimitStore({ prefix: 'rl:t:', getClient: () => redis });
  a.init({ windowMs: 60000 }); b.init({ windowMs: 60000 });
  expect((await a.increment('u1')).totalHits).toBe(1);
  expect((await b.increment('u1')).totalHits).toBe(2);
  expect((await a.increment('u2')).totalHits).toBe(1);
  await b.decrement('u1');
  expect((await a.increment('u1')).totalHits).toBe(2);
  await a.resetKey('u1');
  expect((await b.increment('u1')).totalHits).toBe(1);
  expect(redis.data.has('rl:t:u2')).toBe(true);
});

test('falls back to local counting when Redis is down or erroring', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const down = new RedisRateLimitStore({ getClient: () => null });
  down.init({ windowMs: 60000 });
  expect((await down.increment('u')).totalHits).toBe(1);
  expect((await down.increment('u')).totalHits).toBe(2);

  const broken = { isReady: true, eval: async () => { throw new Error('boom'); } };
  const s = new RedisRateLimitStore({ getClient: () => broken });
  s.init({ windowMs: 60000 });
  expect((await s.increment('u')).totalHits).toBe(1);
  spy.mockRestore();
});
