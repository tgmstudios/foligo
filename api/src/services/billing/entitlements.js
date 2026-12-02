const { prisma } = require('../core/database');
const plans = require('./plans');

const ACTIVE = new Set(['active', 'trialing', 'past_due']);

// The plan a user is currently entitled to: their active subscription's plan, else Free.
async function getUserPlan(userId, db = prisma) {
  const subscription = await db.userSubscription.findUnique({ where: { userId } });
  const plan = subscription && ACTIVE.has(subscription.status) && subscription.planKey ? plans.findPlan(subscription.planKey) : null;
  return plan || plans.freePlan();
}

const upgradeRequired = (res, plan, message, extra = {}) =>
  res.status(402).json({ error: message, code: 'PLAN_UPGRADE_REQUIRED', plan: plan.key, ...extra });

// Gate a route on a plan feature (see FEATURES in plans.js). Billing is opt-in:
// deployments without Stripe configured, and admins, are never restricted.
const requireFeature = feature => async (req, res, next) => {
  try {
    if (!plans.billingEnabled() || req.user?.isAdmin) return next();
    const plan = await getUserPlan(req.user.id);
    if (plan.features?.[feature]) return next();
    return upgradeRequired(res, plan, `Your ${plan.name} plan does not include this feature. Upgrade to the Student Plan to use it.`, { feature });
  } catch (error) { next(error); }
};

// Cap the number of media files per user on plans with a mediaUploadLimit.
async function enforceMediaLimit(req, res, next) {
  try {
    if (!plans.billingEnabled() || req.user?.isAdmin) return next();
    const plan = await getUserPlan(req.user.id);
    if (plan.mediaUploadLimit == null) return next();
    const used = await prisma.media.count({ where: { userId: req.user.id } });
    if (used >= plan.mediaUploadLimit) {
      return upgradeRequired(res, plan, `Your ${plan.name} plan allows up to ${plan.mediaUploadLimit} media files. Delete some or upgrade to the Student Plan.`, { limit: plan.mediaUploadLimit });
    }
    next();
  } catch (error) { next(error); }
}

module.exports = { getUserPlan, requireFeature, enforceMediaLimit };
