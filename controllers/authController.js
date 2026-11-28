const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateRegistration, EMAIL_RE } = require('../utils/validators');

// Creates a fresh session (prevents session fixation) and stores the user id in it.
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = String(user._id);
      req.session.save((err2) => (err2 ? reject(err2) : resolve()));
    });
  });
}

exports.register = asyncHandler(async (req, res) => {
  const { errors, data } = validateRegistration(req.body);
  if (errors.length) throw new AppError(400, errors.join(' '));

  if (await User.findOne({ email: data.email })) throw new AppError(409, 'An account with this email already exists. Please log in.');
  if (await User.findOne({ studentId: data.studentId })) throw new AppError(409, 'An account with this student ID already exists.');

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await User.create({ name: data.name, email: data.email, studentId: data.studentId, passwordHash });
  await startSession(req, user);
  res.status(201).json({ message: 'Registration successful. Welcome, ' + user.name + '!', user });
});

async function checkCredentials(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!EMAIL_RE.test(email) || !password) throw new AppError(400, 'Please enter your email and password.');
  const user = await User.findOne({ email });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new AppError(401, 'Incorrect email or password.');
  return user;
}

exports.login = asyncHandler(async (req, res) => {
  const user = await checkCredentials(req.body);
  await startSession(req, user);
  res.json({ message: 'Welcome back, ' + user.name + '!', user });
});

exports.adminLogin = asyncHandler(async (req, res) => {
  const user = await checkCredentials(req.body);
  if (user.role !== 'admin') throw new AppError(403, 'This account does not have administrator access.');
  await startSession(req, user);
  res.json({ message: 'Administrator login successful.', user });
});

exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('clf.sid');
    res.json({ message: 'You have been logged out.' });
  });
};

// Always answers 200 so the website can simply check whether "user" is null.
exports.me = (req, res) => {
  res.json({ user: req.user || null });
};
