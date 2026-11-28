const router = require('express').Router();
const misc = require('../controllers/miscControllers');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProfileRules, changePasswordRules, paginationRules, analyticsRules } = require('../validators/commonValidators');

const gamificationRouter = require('express').Router();
gamificationRouter.use(protect);
gamificationRouter.get('/profile', misc.gamificationProfile);
gamificationRouter.get('/achievements', misc.achievements);
gamificationRouter.get('/points-history', validate(paginationRules), misc.pointsHistory);

const leaderboardRouter = require('express').Router();
leaderboardRouter.use(protect);
leaderboardRouter.get('/global', misc.globalLeaderboard);
leaderboardRouter.get('/weekly', misc.weeklyLeaderboard);

const analyticsRouter = require('express').Router();
analyticsRouter.use(protect);
analyticsRouter.get('/daily', validate(analyticsRules), misc.daily);
analyticsRouter.get('/weekly', validate(analyticsRules), misc.weekly);
analyticsRouter.get('/monthly', validate(analyticsRules), misc.monthly);
analyticsRouter.get('/categories', validate(analyticsRules), misc.categories);

const userRouter = require('express').Router();
userRouter.use(protect);
userRouter.get('/profile', misc.getProfile);
userRouter.put('/profile', validate(updateProfileRules), misc.updateProfile);
userRouter.put('/password', validate(changePasswordRules), misc.changePassword);

router.use('/auth', require('./authRoutes'));
router.use('/activities', require('./activityRoutes'));
router.use('/carbon', require('./carbonRoutes'));
router.use('/challenges', require('./challengeRoutes'));
router.use('/gamification', gamificationRouter);
router.use('/leaderboard', leaderboardRouter);
router.use('/analytics', analyticsRouter);
router.use('/users', userRouter);

module.exports = router;
