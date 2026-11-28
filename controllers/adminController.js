const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Match = require('../models/Match');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');
const { STATUSES } = require('../config/constants');
const { buildFilter, paginated, serialize } = require('./itemController');
const { shape } = require('./matchController');
const { changeStatus, deleteItemCascade } = require('../utils/itemService');

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid ID.');
}

exports.stats = asyncHandler(async (req, res) => {
  const [totalUsers, totalLost, totalFound, resolved, active, openMatches, byCategory] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments({ type: 'Lost' }),
    Item.countDocuments({ type: 'Found' }),
    Item.countDocuments({ status: 'Resolved' }),
    Item.countDocuments({ status: { $ne: 'Resolved' } }),
    Match.countDocuments({ status: 'Suggested' }),
    Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }])
  ]);
  res.json({
    totalUsers, totalLost, totalFound, totalResolved: resolved, activeReports: active, openMatches,
    byCategory: byCategory.map((c) => ({ category: c._id, count: c.count }))
  });
});

// ---------- Users ----------
exports.users = asyncHandler(async (req, res) => {
  const filter = {};
  const q = String(req.query.q || '').trim().slice(0, 40);
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { studentId: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  const counts = await Item.aggregate([{ $group: { _id: '$user', count: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({ users: users.map((u) => ({ ...u.toJSON(), reports: map.get(String(u._id)) || 0 })) });
});

exports.setRole = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  if (!['user', 'admin'].includes(req.body.role)) throw new AppError(400, 'Role must be user or admin.');
  if (String(req.params.id) === String(req.user._id)) throw new AppError(400, 'You cannot change your own role.');
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true });
  if (!user) throw new AppError(404, 'User not found.');
  res.json({ message: user.name + ' is now ' + (user.role === 'admin' ? 'an administrator' : 'a student') + '.', user });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  if (String(req.params.id) === String(req.user._id)) throw new AppError(400, 'You cannot delete your own account.');
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError(404, 'User not found.');
  const items = await Item.find({ user: user._id });
  for (const it of items) await deleteItemCascade(it);
  await Notification.deleteMany({ user: user._id });
  await User.deleteOne({ _id: user._id });
  res.json({ message: 'User "' + user.name + '" and ' + items.length + ' report(s) were deleted.' });
});

// ---------- Reports ----------
exports.items = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, { includeResolvedByDefault: true });
  res.json(await paginated(filter, { ...req.query, limit: req.query.limit || 10 }, req.user, true));
});

exports.setItemStatus = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  if (!STATUSES.includes(req.body.status)) throw new AppError(400, 'Invalid status.');
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError(404, 'Item not found.');
  await changeStatus(item, req.body.status, { by: 'the administrator' });
  const fresh = await Item.findById(item._id);
  res.json({ message: 'Status updated to "' + fresh.status + '".', item: serialize(fresh, req.user) });
});

exports.deleteItem = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError(404, 'Item not found.');
  await notify(item.user, 'Your report "' + item.itemName + '" was removed by the administrator (duplicate or inappropriate).', 'admin');
  await deleteItemCascade(item);
  res.json({ message: 'Report deleted.' });
});

// ---------- Matches ----------
exports.matches = asyncHandler(async (req, res) => {
  const matches = await Match.find().populate('lostItem').populate('foundItem').sort({ createdAt: -1 }).limit(100);
  res.json({ matches: matches.filter((m) => m.lostItem && m.foundItem).map((m) => shape(m, req.user)) });
});

// ---------- Updates to students ----------
exports.sendNotification = asyncHandler(async (req, res) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (message.length < 5 || message.length > 400) throw new AppError(400, 'Message must be 5 to 400 characters.');
  const text = 'Administrator update: ' + message;

  if (req.body.userId === 'all') {
    const users = await User.find({ role: 'user' }).select('_id');
    await Notification.insertMany(users.map((u) => ({ user: u._id, message: text, type: 'admin' })));
    return res.json({ message: 'Update sent to ' + users.length + ' student(s).' });
  }
  checkId(req.body.userId);
  const user = await User.findById(req.body.userId);
  if (!user) throw new AppError(404, 'User not found.');
  await notify(user._id, text, 'admin');
  res.json({ message: 'Update sent to ' + user.name + '.' });
});
