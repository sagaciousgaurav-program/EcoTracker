/**
 * The ONLY place where points are created or removed.
 *
 * How duplicate awards are prevented (no replica-set transactions needed):
 *  1. Every award is first inserted into PointsTransaction, which has a UNIQUE
 *     index on {userId, source, sourceId}. If the same reward is attempted twice
 *     (double-tap, retry, or two parallel requests), MongoDB rejects the second
 *     insert with a duplicate-key error (E11000) and we award nothing.
 *  2. Only after a successful insert do we atomically $inc the user's cached
 *     totalPoints. The ledger is the source of truth; recalculateUserPoints()
 *     can rebuild the cache at any time.
 */
const { PointsTransaction, User } = require('../models');
const { ACTIVITY_REWARDS } = require('../config/gamification');
const { getLevelInfo } = require('./levelService');
const { dateKey } = require('../utils/dates');

const isDuplicateKey = (err) => err && err.code === 11000;

/** Apply a points delta to the user's cached total and recompute the level. */
async function applyToUser(userId, delta) {
  const before = await User.findByIdAndUpdate(
    userId,
    { $inc: { totalPoints: delta } },
    { returnDocument: 'before', projection: { totalPoints: 1, level: 1 } }
  );
  if (!before) return null;
  const totalPoints = Math.max(0, before.totalPoints + delta);
  const info = getLevelInfo(totalPoints);
  if (info.level !== before.level || before.totalPoints + delta < 0) {
    await User.updateOne({ _id: userId }, { $set: { level: info.level }, $max: { totalPoints: 0 } });
  }
  return {
    totalPoints,
    level: info.level,
    levelName: info.name,
    levelUp: info.level > before.level,
    previousLevel: before.level,
  };
}

/**
 * Award (or deduct) points exactly once for a given {source, sourceId}.
 * @returns {Promise<null | {transaction, totalPoints, level, levelName, levelUp}>}
 *          null if this reward was already granted.
 */
async function award({ userId, points, source, sourceId, refId = null, description }) {
  let transaction;
  try {
    transaction = await PointsTransaction.create({ userId, points, source, sourceId: String(sourceId), refId, description });
  } catch (err) {
    if (isDuplicateKey(err)) return null;
    throw err;
  }
  const userState = await applyToUser(userId, points);
  return { transaction, points, ...userState };
}

/**
 * Award the activity reward (if any) for a newly logged activity.
 * Daily caps are enforced atomically: each reward has `dailyCap` numbered
 * slots per day (e.g. "walk:2026-10-30:1", "walk:2026-10-30:2"). Each slot can
 * only be inserted once thanks to the unique index, so the cap can never be
 * exceeded even under concurrent requests. Slots use the SERVER date of
 * logging, so back-dated activities cannot farm points for past days.
 */
async function awardActivityReward(userId, activity) {
  const rule = ACTIVITY_REWARDS[activity.activityType];
  if (!rule) return { awarded: false, reason: 'NO_REWARD' };
  if (activity.quantity < rule.minQuantity) return { awarded: false, reason: 'BELOW_MINIMUM' };

  const day = dateKey(new Date());
  for (let slot = 1; slot <= rule.dailyCap; slot += 1) {
    // eslint-disable-next-line no-await-in-loop
    const result = await award({
      userId,
      points: rule.points,
      source: 'activity',
      sourceId: `${rule.key}:${day}:${slot}`,
      refId: activity._id,
      description: rule.description,
    });
    if (result) return { awarded: true, ...result };
  }
  return { awarded: false, reason: 'DAILY_CAP_REACHED' };
}

/** Reverse all still-active rewards linked to an activity (on delete / disqualifying edit). */
async function reverseActivityRewards(userId, activityId) {
  const rewards = await PointsTransaction.find({ userId, source: 'activity', refId: activityId, points: { $gt: 0 } });
  let total = 0;
  let last = null;
  for (const tx of rewards) {
    // eslint-disable-next-line no-await-in-loop
    const res = await award({
      userId,
      points: -tx.points,
      source: 'reversal',
      sourceId: tx._id.toString(),
      refId: activityId,
      description: `Reversed: ${tx.description}`,
    });
    if (res) { total += tx.points; last = res; }
  }
  return { reversedPoints: total, userState: last };
}

/** Does this activity currently hold an un-reversed reward? */
async function activityRewardState(userId, activityId) {
  const rewards = await PointsTransaction.find({ userId, refId: activityId }).lean();
  const positive = rewards.filter((r) => r.source === 'activity');
  const reversedIds = new Set(rewards.filter((r) => r.source === 'reversal').map((r) => r.sourceId));
  const active = positive.filter((r) => !reversedIds.has(r._id.toString()));
  return { everRewarded: positive.length > 0, hasActiveReward: active.length > 0 };
}

/** Rebuild a user's cached total from the ledger (maintenance / tests). */
async function recalculateUserPoints(userId) {
  const [agg] = await PointsTransaction.aggregate([
    { $match: { userId } },
    { $group: { _id: null, total: { $sum: '$points' } } },
  ]);
  const totalPoints = Math.max(0, agg ? agg.total : 0);
  const info = getLevelInfo(totalPoints);
  await User.updateOne({ _id: userId }, { $set: { totalPoints, level: info.level } });
  return totalPoints;
}

module.exports = {
  award, awardActivityReward, reverseActivityRewards, activityRewardState, recalculateUserPoints,
};
