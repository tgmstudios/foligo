// Foligo plan catalog (ENGR 411 Assignment 5.1 — Revenue Model).
//
//   free     $0        try the capture-to-portfolio workflow (limited AI + uploads)
//   idle     $1.50/mo  keep a finished portfolio live; no new AI conversations
//   student  $14/mo    full access: capture, resumes, job matching, cover letters, GoApply
//
// Display prices and entitlements live here. Stripe price IDs and (optionally)
// AI limits come from the environment so that sandbox and live accounts differ:
//   STRIPE_PRICE_IDLE, STRIPE_PRICE_STUDENT
//   BILLING_FREE_MONTHLY_REQUESTS / BILLING_FREE_MONTHLY_COST_USD / BILLING_FREE_MEDIA_LIMIT
//   BILLING_STUDENT_MONTHLY_REQUESTS / BILLING_STUDENT_MONTHLY_COST_USD
// BILLING_PLANS (JSON array) can still override any field of a plan by `key`,
// or add extra plans.
//
// This module must not import ./stripe or the AI usage service (usage.js imports it).

const FEATURES = ['portfolio', 'aiCapture', 'resumes', 'jobMatching', 'coverLetters', 'goApply'];
const num = (value, fallback) => (value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : fallback);
const env = process.env;

function catalog() {
  return [
    {
      key: 'free', name: 'Free', priceUsd: 0, interval: null,
      description: 'Try the capture-to-portfolio workflow before paying.',
      highlights: ['Basic voice capture', 'Live portfolio website', 'Limited AI conversations each month', 'Limited media uploads'],
      monthlyRequests: num(env.BILLING_FREE_MONTHLY_REQUESTS, 10), monthlyTokens: null, monthlyCostUsd: num(env.BILLING_FREE_MONTHLY_COST_USD, 0.10),
      mediaUploadLimit: num(env.BILLING_FREE_MEDIA_LIMIT, 25),
      features: { portfolio: true, aiCapture: true, resumes: false, jobMatching: false, coverLetters: false, goApply: false },
    },
    {
      key: 'idle', name: 'Idle Hosting', priceUsd: 1.5, interval: 'month', priceId: env.STRIPE_PRICE_IDLE || undefined,
      description: 'Keep a finished portfolio live and indexed while you pause your job search.',
      highlights: ['Portfolio stays live and indexed', 'No new AI conversations', 'Cancel any time'],
      // Zero requests / zero spend: hosting only, never any server AI usage.
      monthlyRequests: 0, monthlyTokens: null, monthlyCostUsd: 0,
      mediaUploadLimit: num(env.BILLING_FREE_MEDIA_LIMIT, 25),
      features: { portfolio: true, aiCapture: false, resumes: false, jobMatching: false, coverLetters: false, goApply: false },
    },
    {
      key: 'student', name: 'Student Plan', priceUsd: 14, interval: 'month', priceId: env.STRIPE_PRICE_STUDENT || undefined,
      description: 'Everything you need to build a portfolio and run your job search.',
      highlights: ['Ongoing voice capture', 'Resume generation', 'Job matching', 'Cover letters', 'GoApply application autofill', 'Unlimited media uploads'],
      monthlyRequests: num(env.BILLING_STUDENT_MONTHLY_REQUESTS, 1000), monthlyTokens: null, monthlyCostUsd: num(env.BILLING_STUDENT_MONTHLY_COST_USD, 8),
      mediaUploadLimit: null,
      features: { portfolio: true, aiCapture: true, resumes: true, jobMatching: true, coverLetters: true, goApply: true },
    },
  ];
}

function overrides() {
  try {
    const plans = JSON.parse(env.BILLING_PLANS || '[]');
    return Array.isArray(plans) ? plans.filter(plan => plan && typeof plan.key === 'string') : [];
  } catch { return []; }
}

function getPlans() {
  const extra = overrides();
  const merged = catalog().map(plan => {
    const override = extra.find(candidate => candidate.key === plan.key);
    return override ? { ...plan, ...override, features: { ...plan.features, ...override.features } } : plan;
  });
  return [...merged, ...extra.filter(plan => !merged.some(known => known.key === plan.key))];
}

const findPlan = key => getPlans().find(plan => plan.key === key) || null;
const freePlan = () => findPlan('free');
const billingEnabled = () => !!env.STRIPE_SECRET_KEY;

// AI usage-policy limits for a plan (null plan = free).
const policyLimits = plan => {
  const source = plan || freePlan();
  return { unlimited: false, monthlyRequests: source.monthlyRequests ?? null, monthlyTokens: source.monthlyTokens ?? null, monthlyCostUsd: source.monthlyCostUsd ?? null };
};

const publicPlan = plan => ({
  key: plan.key, name: plan.name || plan.key,
  priceUsd: plan.priceUsd ?? null, interval: plan.interval ?? null,
  description: plan.description || '', highlights: plan.highlights || [],
  monthlyRequests: plan.monthlyRequests ?? null, monthlyTokens: plan.monthlyTokens ?? null, monthlyCostUsd: plan.monthlyCostUsd ?? null,
  mediaUploadLimit: plan.mediaUploadLimit ?? null,
  features: plan.features || {},
  purchasable: !!plan.priceId,
});

module.exports = { FEATURES, getPlans, findPlan, freePlan, billingEnabled, policyLimits, publicPlan };
