const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const carbonService = require('../services/carbonService');
const userService = require('../services/userService');
const analyticsService = require('../services/analyticsService');
const { tipOfTheDay } = require('../services/tipService');
const { Activity } = require('../models');

/** Preview a calculation without saving (used by the Carbon Calculator screen). */
exports.calculate = asyncHandler(async (req, res) => {
  const result = await carbonService.calculate(req.validatedBody);
  sendSuccess(res, result, 'Calculated');
});

exports.summary = asyncHandler(async (req, res) => {
  sendSuccess(res, await carbonService.summary(req.user._id));
});

/** Public list of active emission factors with sources & assumptions. */
exports.factors = asyncHandler(async (req, res) => {
  const factors = await carbonService.listFactors({ category: req.query.category });
  sendSuccess(res, factors);
});

/** Everything the Home dashboard needs in one round-trip. */
exports.dashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [summary, gamification, recentActivities, week] = await Promise.all([
    carbonService.summary(userId),
    userService.gamificationProfile(userId),
    Activity.find({ userId }).sort({ occurredAt: -1, _id: -1 }).limit(5).lean(),
    analyticsService.daily(userId, 7),
  ]);
  sendSuccess(res, { summary, gamification, recentActivities, weekSeries: week.series, tip: tipOfTheDay().tip });
});
