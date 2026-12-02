const mockDb = { userSubscription: { findUnique: jest.fn() }, media: { count: jest.fn() } };
jest.mock('../core/database', () => ({ prisma: mockDb }));
const plans = require('./plans');
const { getUserPlan, requireFeature, enforceMediaLimit } = require('./entitlements');

const res = () => { const r = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r); return r; };
const run = async (mw, user = { id: 'u1' }) => { const r = res(); const next = jest.fn(); await mw({ user }, r, next); return { r, next }; };
const subscribe = (planKey, status = 'active') => mockDb.userSubscription.findUnique.mockResolvedValue({ planKey, status });

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of ['BILLING_PLANS', 'STRIPE_PRICE_IDLE', 'STRIPE_PRICE_STUDENT']) delete process.env[key];
  process.env.STRIPE_SECRET_KEY = 'sk_test';
  mockDb.userSubscription.findUnique.mockResolvedValue(null);
});

test('catalog matches the approved pricing', () => {
  const byKey = Object.fromEntries(plans.getPlans().map(p => [p.key, p]));
  expect(Object.keys(byKey)).toEqual(['free', 'idle', 'student']);
  expect([byKey.free.priceUsd, byKey.idle.priceUsd, byKey.student.priceUsd]).toEqual([0, 1.5, 14]);
  expect(byKey.idle.monthlyRequests).toBe(0);
  expect(byKey.idle.features).toMatchObject({ portfolio: true, aiCapture: false, goApply: false });
  expect(Object.values(byKey.student.features).every(Boolean)).toBe(true);
});

test('price IDs come from the environment and only then are plans purchasable', () => {
  expect(plans.getPlans().filter(p => p.priceId)).toEqual([]);
  process.env.STRIPE_PRICE_IDLE = 'price_idle'; process.env.STRIPE_PRICE_STUDENT = 'price_student';
  expect(plans.getPlans().filter(p => p.priceId).map(p => p.key)).toEqual(['idle', 'student']);
});

test('no subscription, or an ended one, means Free', async () => {
  expect((await getUserPlan('u1')).key).toBe('free');
  subscribe('student', 'canceled');
  expect((await getUserPlan('u1')).key).toBe('free');
});

test('Free and Idle are blocked from Student-only features; Student is allowed', async () => {
  for (const feature of ['resumes', 'jobMatching', 'coverLetters', 'goApply']) {
    let { r, next } = await run(requireFeature(feature));
    expect(next).not.toHaveBeenCalled(); expect(r.status).toHaveBeenCalledWith(402);
    subscribe('idle');
    ({ r, next } = await run(requireFeature(feature)));
    expect(r.status).toHaveBeenCalledWith(402);
    subscribe('student');
    ({ next } = await run(requireFeature(feature)));
    expect(next).toHaveBeenCalledWith();
    mockDb.userSubscription.findUnique.mockResolvedValue(null);
  }
});

test('billing disabled or admin users are never restricted', async () => {
  expect((await run(requireFeature('goApply'), { id: 'a', isAdmin: true })).next).toHaveBeenCalled();
  delete process.env.STRIPE_SECRET_KEY;
  expect((await run(requireFeature('goApply'))).next).toHaveBeenCalled();
  expect(mockDb.userSubscription.findUnique).not.toHaveBeenCalled();
});

test('media uploads are capped on Free/Idle but not Student', async () => {
  mockDb.media.count.mockResolvedValue(25);
  expect((await run(enforceMediaLimit)).r.status).toHaveBeenCalledWith(402);
  mockDb.media.count.mockResolvedValue(24);
  expect((await run(enforceMediaLimit)).next).toHaveBeenCalled();
  subscribe('student'); mockDb.media.count.mockResolvedValue(10000);
  expect((await run(enforceMediaLimit)).next).toHaveBeenCalled();
});
