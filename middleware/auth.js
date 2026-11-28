const User = require('../models/User');

// Loads the logged-in user (if any) into req.user on every request.
async function loadUser(req, res, next) {
  try {
    req.user = null;
    if (req.session && req.session.userId) {
      const user = await User.findById(req.session.userId);
      if (user) req.user = user;
      else req.session.userId = null; // user was deleted
    }
    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Please log in to continue.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Please log in to continue.' });
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
  next();
}

module.exports = { loadUser, requireAuth, requireAdmin };
