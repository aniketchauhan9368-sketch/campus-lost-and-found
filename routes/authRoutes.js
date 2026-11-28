const router = require('express').Router();
const c = require('../controllers/authController');
const { rateLimit } = require('../middleware/security');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many attempts. Please wait a few minutes and try again.' });

router.post('/register', limiter, c.register);
router.post('/login', limiter, c.login);
router.post('/admin-login', limiter, c.adminLogin);
router.post('/logout', c.logout);
router.get('/me', c.me);

module.exports = router;
