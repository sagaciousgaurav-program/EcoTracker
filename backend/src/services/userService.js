const { User, Activity, PointsTransaction, UserChallenge, UserAchievement } = require('../models');
const ApiError = require('../utils/ApiError');
const { getLevelInfo } = require('./levelService');
const { startOfWeek } = require('../utils/dates');
const { round } = require('./carbonService');
const achievementService = require('./achievementService');

const EDITABLE = ['name', 'avatar', 'bio', 'dailyGoalKg'];

async function getProfile(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw ApiError.notFound('User not found');
  delete user.passwordHash;
  delete user.__v;

  const [agg, challengesCompleted, achievementsUnlocked, stats] = await Promise.all([
    Activity.aggregate([
      { $match: { userId: user._id } },
      { $group: { _id: null, count: { $sum: 1 }, co2: { $sum: '$co2Emission' }, avoided: { $sum: '$avoidedCo2' }, eco: { $sum: { $cond: ['$isLowCarbon', 1, 0] } } } },
    ]),
    UserChallenge.countDocuments({ userId, status: 'claimed' }),
    UserAchievement.countDocuments({ userId }),
    achievementService.getUserStats(user._id),
  ]);
  const a = agg[0] || { count: 0, co2: 0, avoided: 0, eco: 0 };
  return {
    user,
    levelInfo: getLevelInfo(user.totalPoints),
    stats: {
      activityCount: a.count,
      ecoActivityCount: a.eco,
      totalCo2: round(a.co2),
      totalAvoided: round(a.avoided),
      challengesCompleted,
      achievementsUnlocked,
      currentStreak: stats.currentStreak,
      longestStreak: stats.longestStreak,
    },
  };
}

async function updateProfile(userId, body) {
  const update = {};
  for (const k of EDITABLE) if (body[k] !== undefined) update[k] = body[k];
  if (!Object.keys(update).length) throw ApiError.badRequest('No editable fields provided');
  const user = await User.findByIdAndUpdate(userId, { $set: update }, { returnDocument: 'after', runValidators: true });
  if (!user) throw ApiError.notFound('User not found');
  return user.toJSON();
}

async function gamificationProfile(userId) {
  const user = await User.findById(userId).select('name avatar totalPoints level').lean();
  if (!user) throw ApiError.notFound('User not found');
  const [weekAgg, achievementsUnlocked] = await Promise.all([
    PointsTransaction.aggregate([
      { $match: { userId: user._id, createdAt: { $gte: startOfWeek() } } },
      { $group: { _id: null, points: { $sum: '$points' } } },
    ]),
    UserAchievement.countDocuments({ userId }),
  ]);
  return {
    totalPoints: user.totalPoints,
    weeklyPoints: weekAgg[0] ? weekAgg[0].points : 0,
    levelInfo: getLevelInfo(user.totalPoints),
    achievementsUnlocked,
  };
}

async function pointsHistory(userId, { page = 1, limit = 20 }) {
  const [items, total] = await Promise.all([
    PointsTransaction.find({ userId }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    PointsTransaction.countDocuments({ userId }),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
}

module.exports = { getProfile, updateProfile, gamificationProfile, pointsHistory };
