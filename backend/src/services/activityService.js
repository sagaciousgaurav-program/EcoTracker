/**
 * Activity CRUD. CO2 values and points are always computed here on the
 * server; any co2Emission / points fields sent by the client are ignored.
 * Every query is scoped by userId so users can only touch their own records.
 */
const mongoose = require('mongoose');
const { Activity } = require('../models');
const ApiError = require('../utils/ApiError');
const { MAX_BACKDATE_DAYS } = require('../config/gamification');
const { DAY_MS, startOfDay } = require('../utils/dates');
const carbonService = require('./carbonService');
const pointsService = require('./pointsService');
const achievementService = require('./achievementService');
const { ACTIVITY_REWARDS } = require('../config/gamification');

const FUTURE_SKEW_MS = 5 * 60 * 1000;

function resolveOccurredAt(input) {
  if (!input) return new Date();
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) throw ApiError.badRequest('Invalid activity date');
  const now = Date.now();
  if (d.getTime() > now + FUTURE_SKEW_MS) throw ApiError.badRequest('Activity date cannot be in the future');
  const earliest = startOfDay(new Date(now - MAX_BACKDATE_DAYS * DAY_MS));
  if (d < earliest) throw ApiError.badRequest(`Activities can only be logged up to ${MAX_BACKDATE_DAYS} days in the past`);
  return d;
}

function assertObjectId(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Activity not found');
}

function rewardSummary(r) {
  if (!r || !r.awarded) return { points: 0, reason: r ? r.reason : null };
  return { points: r.points, totalPoints: r.totalPoints, level: r.level, levelName: r.levelName, levelUp: r.levelUp };
}

async function create(userId, body) {
  const calc = await carbonService.calculate(body);
  const activity = await Activity.create({
    userId,
    category: calc.category,
    activityType: calc.activityType,
    quantity: calc.quantity,
    unit: calc.unit,
    emissionFactor: calc.emissionFactor,
    factorKey: calc.factorKey,
    factorVersion: calc.factorVersion,
    scope: calc.scope,
    co2Emission: calc.co2Emission,
    avoidedCo2: calc.avoidedCo2,
    isLowCarbon: calc.isLowCarbon,
    note: body.note || '',
    occurredAt: resolveOccurredAt(body.occurredAt),
  });

  const reward = await pointsService.awardActivityReward(userId, activity);
  const newAchievements = await achievementService.evaluate(userId);
  return { activity, calculation: calc, reward: rewardSummary(reward), newAchievements };
}

async function list(userId, { category, activityType, from, to, date, page = 1, limit = 20 }) {
  const filter = { userId };
  if (category) filter.category = category;
  if (activityType) filter.activityType = activityType;
  if (date) {
    const start = startOfDay(new Date(`${date}T12:00:00Z`));
    filter.occurredAt = { $gte: start, $lt: new Date(start.getTime() + DAY_MS) };
  } else if (from || to) {
    filter.occurredAt = {};
    if (from) filter.occurredAt.$gte = startOfDay(new Date(`${from}T12:00:00Z`));
    if (to) filter.occurredAt.$lt = new Date(startOfDay(new Date(`${to}T12:00:00Z`)).getTime() + DAY_MS);
  }
  const skip = (page - 1) * limit;
  const [items, total, agg] = await Promise.all([
    Activity.find(filter).sort({ occurredAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    Activity.countDocuments(filter),
    Activity.aggregate([{ $match: filter }, { $group: { _id: null, co2: { $sum: '$co2Emission' } } }]),
  ]);
  return {
    items,
    meta: {
      page, limit, total, totalPages: Math.ceil(total / limit) || 1,
      totalCo2: carbonService.round(agg[0] ? agg[0].co2 : 0),
    },
  };
}

async function getOwned(userId, id) {
  assertObjectId(id);
  const activity = await Activity.findOne({ _id: id, userId });
  if (!activity) {
    // Same 404 whether it doesn't exist or belongs to someone else (no information leak)
    throw ApiError.notFound('Activity not found');
  }
  return activity;
}

async function update(userId, id, body) {
  const activity = await getOwned(userId, id);
  const calc = await carbonService.calculate({
    category: body.category || activity.category,
    activityType: body.activityType || activity.activityType,
    quantity: body.quantity !== undefined ? body.quantity : activity.quantity,
  });

  Object.assign(activity, {
    category: calc.category,
    activityType: calc.activityType,
    quantity: calc.quantity,
    unit: calc.unit,
    emissionFactor: calc.emissionFactor,
    factorKey: calc.factorKey,
    factorVersion: calc.factorVersion,
    scope: calc.scope,
    co2Emission: calc.co2Emission,
    avoidedCo2: calc.avoidedCo2,
    isLowCarbon: calc.isLowCarbon,
  });
  if (body.note !== undefined) activity.note = body.note;
  if (body.occurredAt !== undefined) activity.occurredAt = resolveOccurredAt(body.occurredAt);
  await activity.save();

  // Keep rewards consistent with the edited activity
  const rule = ACTIVITY_REWARDS[activity.activityType];
  const qualifies = Boolean(rule) && activity.quantity >= rule.minQuantity;
  const state = await pointsService.activityRewardState(userId, activity._id);
  let reward = { points: 0 };
  if (state.hasActiveReward && !qualifies) {
    const rev = await pointsService.reverseActivityRewards(userId, activity._id);
    reward = { points: -rev.reversedPoints };
  } else if (!state.everRewarded && qualifies) {
    reward = rewardSummary(await pointsService.awardActivityReward(userId, activity));
  }
  const newAchievements = await achievementService.evaluate(userId);
  return { activity, calculation: calc, reward, newAchievements };
}

async function remove(userId, id) {
  const activity = await getOwned(userId, id);
  await activity.deleteOne();
  // Remove any points earned for this activity (prevents log-delete-relog farming;
  // the daily reward slot stays used).
  const rev = await pointsService.reverseActivityRewards(userId, activity._id);
  return { deletedId: activity._id, pointsReversed: rev.reversedPoints };
}

module.exports = { create, list, getOwned, update, remove };
