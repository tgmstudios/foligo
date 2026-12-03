const http = require('http');
const express = require('express');

function makeApp(limiters, userFor) {
  const app = express();
  app.use((req, _res, next) => { req.user = { id: userFor(req) }; next(); });
  app.use('/api/ai', limiters.aiRateLimiter);
  app.post('/api/ai/generate', (_req, res) => res.json({ ok: true }));
  app.get('/api/ai/sessions', (_req, res) => res.json({ ok: true }));
  app.post('/api/ai/personal/save', (_req, res) => res.json({ ok: true }));
  return app;
}

async function call(server, method, path, user) {
  const { port } = server.address();
  return new Promise((resolve, reject) => {
    const req = http.request({ port, method, path, headers: { 'x-user': user } }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: body ? JSON.parse(body) : null }));
    });
    req.on('error', reject);
    req.end();
  });
}

describe('ai rate limiter', () => {
  let server;
  beforeAll(async () => {
    process.env.AI_RATE_LIMIT_MAX = '3';
    process.env.AI_RATE_LIMIT_WINDOW_MS = '60000';
    jest.resetModules();
    const limiters = require('./ai-rate-limit');
    server = makeApp(limiters, (req) => req.headers['x-user']).listen(0);
    await new Promise((r) => server.on('listening', r));
  });
  afterAll(() => new Promise((r) => server.close(r)));

  test('blocks the user after the limit with 429 and Retry-After', async () => {
    for (let i = 0; i < 3; i++) expect((await call(server, 'POST', '/api/ai/generate', 'u1')).status).toBe(200);
    const blocked = await call(server, 'POST', '/api/ai/generate', 'u1');
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('AI_RATE_LIMITED');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  test('limits are per user', async () => {
    expect((await call(server, 'POST', '/api/ai/generate', 'u2')).status).toBe(200);
  });

  test('reads and /personal settings are not counted', async () => {
    for (let i = 0; i < 6; i++) {
      expect((await call(server, 'GET', '/api/ai/sessions', 'u1')).status).toBe(200);
      expect((await call(server, 'POST', '/api/ai/personal/save', 'u1')).status).toBe(200);
    }
  });
});
