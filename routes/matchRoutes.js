const router = require('express').Router();
const c = require('../controllers/matchController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.get('/mine', requireAuth, c.mine);
router.post('/generate', requireAdmin, c.generateAll);
router.post('/generate/:itemId', requireAuth, c.generateForItem);
router.patch('/:id', requireAuth, c.respond);

module.exports = router;
