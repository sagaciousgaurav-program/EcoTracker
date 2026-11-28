/**
 * Carbon calculation engine.
 *   co2Emission (kg CO2e) = quantity × factor
 *   avoidedCo2  (kg CO2e) = max(0, quantity × baselineFactor − co2Emission)   [only if a baseline is defined]
 * Factors are read from the EmissionFactor collection (seeded from JSON),
 * never from the client.
 */
const { EmissionFactor, Activity, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { startOfDay, startOfWeek, startOfMonth } = require('../utils/dates');

const round = (n, dp = 3) => Math.round(n * 10 ** dp) / 10 ** dp;

async function listFactors({ category } = {}) {
  const filter = { isActive: true };
  if (category) filter.category = category;
  return EmissionFactor.find(filter).sort({ category: 1, sortOrder: 1 }).lean();
}

async function getFactor(category, activityType) {
  const factor = await EmissionFactor.findOne({ category, activityType, isActive: true }).lean();
  if (!factor) {
    throw ApiError.badRequest(`Unsupported activity type "${activityType}" for category "${category}"`);
  }
  return factor;
}

/** Pure calculation using a server-side factor. */
async function calculate({ category, activityType, quantity }) {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw ApiError.badRequest('Quantity must be a positive number');

  const factor = await getFactor(category, activityType);
  if (qty > factor.maxPerEntry) {
    throw ApiError.badRequest(
      `Quantity too large: maximum ${factor.maxPerEntry} ${factor.unit} per entry for ${factor.label}`
    );
  }

  const co2Emission = round(qty * factor.factor);
  let avoidedCo2 = 0;
  let baseline = null;
  if (factor.baselineKey) {
    const base = await EmissionFactor.findOne({ key: factor.baselineKey }).lean();
    if (base) {
      avoidedCo2 = round(Math.max(0, qty * base.factor - co2Emission));
      baseline = { key: base.key, label: base.label, factor: base.factor, description: factor.baselineDescription };
    }
  }

  return {
    category,
    activityType,
    label: factor.label,
    quantity: qty,
    unit: factor.unit,
    emissionFactor: factor.factor,
    factorKey: factor.key,
    factorVersion: factor.version,
    scope: factor.scope,
    isLowCarbon: factor.isLowCarbon,
    co2Emission,
    avoidedCo2,
    baseline,
    source: factor.source,
    assumptions: factor.assumptions,
  };
}

async function sumBetween(userId, from) {
  const [agg] = await Activity.aggregate([
    { $match: { userId, occurredAt: { $gte: from } } },
    { $group: { _id: null, co2: { $sum: '$co2Emission' }, avoided: { $sum: '$avoidedCo2' }, count: { $sum: 1 } } },
  ]);
  return { co2: round(agg ? agg.co2 : 0), avoided: round(agg ? agg.avoided : 0), count: agg ? agg.count : 0 };
}

/** Dashboard summary: today / this week / this month. */
async function summary(userId) {
  const now = new Date();
  const [today, week, month, user] = await Promise.all([
    sumBetween(userId, startOfDay(now)),
    sumBetween(userId, startOfWeek(now)),
    sumBetween(userId, startOfMonth(now)),
    User.findById(userId).select('dailyGoalKg').lean(),
  ]);
  const goal = user ? user.dailyGoalKg : 5;
  return {
    today,
    week,
    month,
    dailyGoal: {
      limitKg: goal,
      usedKg: today.co2,
      remainingKg: round(Math.max(0, goal - today.co2)),
      progress: round(Math.min(1, today.co2 / goal)),
      exceeded: today.co2 > goal,
    },
  };
}

module.exports = { listFactors, getFactor, calculate, summary, round };
