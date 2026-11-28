/**
 * Leaderboards. Only public fields (name, avatar, points, level) are
 * returned – never email or other private data.
 */
const { User, PointsTransaction } = require('../models');
const { startOfWeek } = require('../utils/dates');
const { levelName } = require('./levelService');

const publicUser = (u) => ({ userId: u._id, name: u.name, avatar: u.avatar, level: u.level, levelName: levelName(u.level) });

/** All-time ranking by totalPoints (ties broken by who joined first). */
async function global(userId, limit = 50) {
  const users = await User.find({})
    .sort({ totalPoints: -1, createdAt: 1 })
    .limit(limit)
    .select('name avatar totalPoints level createdAt')
    .lean();
  const entries = users.map((u, i) => ({ rank: i + 1, ...publicUser(u), points: u.totalPoints, isCurrentUser: u._id.equals(userId) }));

  const me = await User.findById(userId).select('name avatar totalPoints level createdAt').lean();
  let currentUser = null;
  if (me) {
    const ahead = await User.countDocuments({
      $or: [{ totalPoints: { $gt: me.totalPoints } }, { totalPoints: me.totalPoints, createdAt: { $lt: me.createdAt } }],
    });
    currentUser = { rank: ahead + 1, ...publicUser(me), points: me.totalPoints, isCurrentUser: true };
  }
  const totalUsers = await User.estimatedDocumentCount();
  return { period: 'all-time', entries, currentUser, totalUsers };
}

/** This week's ranking (Monday 00:00 local time → now) from the points ledger. */
async function weekly(userId, limit = 50) {
  const from = startOfWeek();
  const ranked = await PointsTransaction.aggregate([
    { $match: { createdAt: { $gte: from } } },
    { $group: { _id: '$userId', points: { $sum: '$points' }, firstAt: { $min: '$createdAt' } } },
    { $match: { points: { $gt: 0 } } },
    { $sort: { points: -1, firstAt: 1 } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user', pipeline: [{ $project: { name: 1, avatar: 1, level: 1 } }] } },
    { $unwind: '$user' },
  ]);
  const all = ranked.map((r, i) => ({ rank: i + 1, ...publicUser(r.user), points: r.points, isCurrentUser: r._id.equals(userId) }));
  let currentUser = all.find((e) => e.isCurrentUser) || null;
  if (!currentUser) {
    const me = await User.findById(userId).select('name avatar level').lean();
    if (me) currentUser = { rank: null, ...publicUser(me), points: 0, isCurrentUser: true };
  }
  return { period: 'weekly', weekStart: from, entries: all.slice(0, limit), currentUser, totalUsers: all.length };
}

module.exports = { global, weekly };
