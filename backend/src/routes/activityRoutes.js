const router = require('express').Router();
const activityController = require('../controllers/activityController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createActivityRules, updateActivityRules, listActivityRules, idParam } = require('../validators/activityValidators');

router.use(protect);
router.post('/', validate(createActivityRules), activityController.create);
router.get('/', validate(listActivityRules), activityController.list);
router.get('/:id', validate(idParam), activityController.getOne);
router.put('/:id', validate(updateActivityRules), activityController.update);
router.delete('/:id', validate(idParam), activityController.remove);

module.exports = router;
