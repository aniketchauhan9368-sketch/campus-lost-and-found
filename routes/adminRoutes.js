const router = require('express').Router();
const c = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin); // every admin route is protected

router.get('/stats', c.stats);
router.get('/users', c.users);
router.patch('/users/:id/role', c.setRole);
router.delete('/users/:id', c.deleteUser);
router.get('/items', c.items);
router.patch('/items/:id/status', c.setItemStatus);
router.delete('/items/:id', c.deleteItem);
router.get('/matches', c.matches);
router.post('/notify', c.sendNotification);

module.exports = router;
