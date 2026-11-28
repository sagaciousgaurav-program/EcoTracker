const router = require('express').Router();
const challengeController = require('../controllers/challengeController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParam } = require('../validators/activityValidators');
const { challengeListRules } = require('../validators/commonValidators');

router.use(protect);
router.get('/', validate(challengeListRules), challengeController.list);
router.get('/history', challengeController.history);
router.get('/:id', validate(idParam), challengeController.getOne);
router.post('/:id/join', validate(idParam), challengeController.join);
router.post('/:id/claim', validate(idParam), challengeController.claim);

module.exports = router;
