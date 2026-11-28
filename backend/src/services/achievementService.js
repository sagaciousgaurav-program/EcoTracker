/**
 * Achievement (badge) evaluation. Badges are derived from the user's real
 * Activity / UserChallenge / points data; the unique index on
 * {userId, achievementId} guarantees a badge is unlocked only once.
 */
const { Achievement, UserAchievement, Activity, UserChallenge, User } = require('../models');
const { env } = require('../config/env');

/** Longest run of consecutive calendar days (in APP_TIMEZONE) with >=1 activity. */
function computeStreaks(dayKeys) {
  if (!dayKeys.length) return { longest: 0, current: 0 };
  const days = [...new Set(dayKeys)].sort().map((k) => Date.parse(`${k}T00:00:00Z`) / 86400000);
  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i += 1) {
    run = days[i] - days[i - 1] === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  // current streak: run ending today or yesterday
  const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: env.timezone }).format(new Date());
  const today = Date.parse(`${todayKey}T00:00:00Z`) / 86400000;
  let current = 0;
  const last = days[days.length - 1];
  if (today - last <= 1) {
    current = 1;
    for (let i = days.length - 1; i > 0 && days[i] - days[i - 1] === 1; i -= 1) current += 1;
  }
  return { longest, current };
}

/** Gather every statistic needed by achievement criteria in a few queries. */
async function getUserStats(userId) {
  const [facet] = await Activity.aggregate([
    { $match: { userId } },
    {
      $facet: {
        totals: [{ $group: { _id: null, count: { $sum: 1 }, eco: { $sum: { $cond: ['$isLowCarbon', 1, 0] } } } }],
        byType: [{ $group: { _id: '$activityType', count: { $sum: 1 }, quantity: { $sum: '$quantity' } } }],
        days: [{ $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$occurredAt', timezone: env.timezone } } } }],
      },
    },
  ]);
  const [claimed, user] = await Promise.all([
    UserChallenge.countDocuments({ userId, status: 'claimed' }),
    User.findById(userId).select('totalPoints').lean(),
  ]);
  const totals = facet.totals[0] || { count: 0, eco: 0 };
  const byType = {};
  for (const t of facet.byType) byType[t._id] = { count: t.count, quantity: t.quantity };
  const streaks = computeStreaks(facet.days.map((d) => d._id));
  return {
    activityCount: totals.count,
    ecoActivityCount: totals.eco,
    byType,
    challengesClaimed: claimed,
    totalPoints: user ? user.totalPoints : 0,
    longestStreak: streaks.longest,
    currentStreak: streaks.current,
  };
}

function currentValue(criteria, stats) {
  const types = criteria.activityTypes || [];
  switch (criteria.kind) {
    case 'activity_count': return stats.activityCount;
    case 'eco_activity_count': return stats.ecoActivityCount;
    case 'distance_total': return types.reduce((s, t) => s + ((stats.byType[t] || {}).quantity || 0), 0);
    case 'type_count': return types.reduce((s, t) => s + ((stats.byType[t] || {}).count || 0), 0);
    case 'points_total': return stats.totalPoints;
    case 'challenges_claimed': return stats.challengesClaimed;
    case 'streak_days': return stats.longestStreak;
    default: return 0;
  }
}

/** Check all locked achievements and unlock any that are now satisfied. */
async function evaluate(userId) {
  const [all, owned, stats] = await Promise.all([
    Achievement.find().lean(),
    UserAchievement.find({ userId }).select('achievementId').lean(),
    getUserStats(userId),
  ]);
  const ownedIds = new Set(owned.map((o) => o.achievementId.toString()));
  const newlyUnlocked = [];
  for (const a of all) {
    if (ownedIds.has(a._id.toString())) continue;
    if (currentValue(a.criteria, stats) >= a.criteria.value) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await UserAchievement.create({ userId, achievementId: a._id });
        newlyUnlocked.push({ _id: a._id, key: a.key, title: a.title, description: a.description, icon: a.icon });
      } catch (err) {
        if (err.code !== 11000) throw err; // already unlocked by a parallel request
      }
    }
  }
  return newlyUnlocked;
}

/** All achievements with unlock state and progress for the given user. */
async function listForUser(userId) {
  const [all, owned, stats] = await Promise.all([
    Achievement.find().sort({ sortOrder: 1 }).lean(),
    UserAchievement.find({ userId }).lean(),
    getUserStats(userId),
  ]);
  const ownedMap = new Map(owned.map((o) => [o.achievementId.toString(), o.unlockedAt]));
  const items = all.map((a) => {
    const value = currentValue(a.criteria, stats);
    const unlockedAt = ownedMap.get(a._id.toString()) || null;
    return {
      _id: a._id,
      key: a.key,
      title: a.title,
      description: a.description,
      icon: a.icon,
      pointsRequired: a.pointsRequired,
      target: a.criteria.value,
      current: Math.round(Math.min(value, a.criteria.value) * 100) / 100,
      progress: Math.min(1, value / a.criteria.value),
      unlocked: Boolean(unlockedAt),
      unlockedAt,
    };
  });
  return { items, unlockedCount: owned.length, total: all.length, stats };
}

module.exports = { evaluate, listForUser, getUserStats, computeStreaks };
