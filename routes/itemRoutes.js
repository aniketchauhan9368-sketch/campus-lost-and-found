const router = require('express').Router();
const c = require('../controllers/itemController');
const { requireAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.get('/', c.list);                                    // list + search + filters (also used for lost/found pages)
router.get('/mine', requireAuth, c.listMine);
router.post('/lost', requireAuth, uploadImage, c.createLost);
router.post('/found', requireAuth, uploadImage, c.createFound);
router.get('/:id', c.getOne);
router.put('/:id', requireAuth, uploadImage, c.update);
router.patch('/:id/status', requireAuth, c.updateStatus);
router.delete('/:id', requireAuth, c.remove);

module.exports = router;
