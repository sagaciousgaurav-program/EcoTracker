const router = require('express').Router();
const carbonController = require('../controllers/carbonController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { calculateRules } = require('../validators/activityValidators');

router.get('/factors', carbonController.factors);
router.post('/calculate', protect, validate(calculateRules), carbonController.calculate);
router.get('/summary', protect, carbonController.summary);
router.get('/dashboard', protect, carbonController.dashboard);

module.exports = router;
