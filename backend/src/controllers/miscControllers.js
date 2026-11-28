const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const userService = require('../services/userService');
const achievementService = require('../services/achievementService');
const leaderboardService = require('../services/leaderboardService');
const analyticsService = require('../services/analyticsService');
const authService = require('../services/authService');

// ---------- Gamification ----------
exports.gamificationProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, await userService.gamificationProfile(req.user._id));
});

exports.achievements = asyncHandler(async (req, res) => {
  sendSuccess(res, await achievementService.listForUser(req.user._id));
});

exports.pointsHistory = asyncHandler(async (req, res) => {
  const { items, meta } = await userService.pointsHistory(req.user._id, req.validatedQuery);
  sendSuccess(res, items, 'OK', 200, meta);
});

// ---------- Leaderboard ----------
exports.globalLeaderboard = asyncHandler(async (req, res) => {
  sendSuccess(res, await leaderboardService.global(req.user._id));
});

exports.weeklyLeaderboard = asyncHandler(async (req, res) => {
  sendSuccess(res, await leaderboardService.weekly(req.user._id));
});

// ---------- Analytics ----------
exports.daily = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.daily(req.user._id, req.validatedQuery.days || 7));
});
exports.weekly = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.weekly(req.user._id, req.validatedQuery.weeks || 8));
});
exports.monthly = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.monthly(req.user._id, req.validatedQuery.months || 6));
});
exports.categories = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.categories(req.user._id, req.validatedQuery.period || 'month'));
});

// ---------- User profile ----------
exports.getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, await userService.getProfile(req.user._id));
});

exports.updateProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: await userService.updateProfile(req.user._id, req.validatedBody) }, 'Profile updated');
});

exports.changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user._id, req.validatedBody);
  sendSuccess(res, null, 'Password changed');
});
