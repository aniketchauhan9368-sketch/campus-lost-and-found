const mongoose = require('mongoose');
const Match = require('../models/Match');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');
const { serialize } = require('./itemController');
const { runMatchingForItem, generateAllMatches, refreshItemStatus } = require('../utils/matchService');
const { changeStatus } = require('../utils/itemService');

function shape(match, viewer) {
  return {
    id: match._id,
    score: match.score,
    reasons: match.reasons,
    status: match.status,
    createdAt: match.createdAt,
    lostItem: match.lostItem ? serialize(match.lostItem, viewer) : null,
    foundItem: match.foundItem ? serialize(match.foundItem, viewer) : null
  };
}

// Matches that involve at least one of my reports.
exports.mine = asyncHandler(async (req, res) => {
  const mine = await Item.find({ user: req.user._id }).select('_id');
  const ids = mine.map((i) => i._id);
  const matches = await Match.find({
    status: { $in: ['Suggested', 'Confirmed'] },
    $or: [{ lostItem: { $in: ids } }, { foundItem: { $in: ids } }]
  })
    .populate('lostItem')
    .populate('foundItem')
    .sort({ score: -1 });
  res.json({ matches: matches.filter((m) => m.lostItem && m.foundItem).map((m) => shape(m, req.user)) });
});

// Confirm ("this is my item") or reject ("not a match") a suggestion.
exports.respond = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, 'Invalid match ID.');
  const status = req.body.status;
  if (!['Confirmed', 'Rejected'].includes(status)) throw new AppError(400, 'Status must be Confirmed or Rejected.');

  const match = await Match.findById(req.params.id).populate('lostItem').populate('foundItem');
  if (!match || !match.lostItem || !match.foundItem) throw new AppError(404, 'Match not found.');
  const isParticipant =
    String(match.lostItem.user) === String(req.user._id) || String(match.foundItem.user) === String(req.user._id);
  if (!isParticipant && req.user.role !== 'admin') throw new AppError(403, 'This match does not belong to you.');
  if (match.status !== 'Suggested') throw new AppError(400, 'This match was already ' + match.status.toLowerCase() + '.');

  const lost = match.lostItem;
  const found = match.foundItem;
  const meIsLostOwner = String(lost.user) === String(req.user._id);

  if (status === 'Rejected') {
    match.status = 'Rejected';
    await match.save();
    await refreshItemStatus(lost._id);
    await refreshItemStatus(found._id);
    return res.json({ message: 'Marked as not a match.' });
  }

  match.status = 'Confirmed';
  await match.save();
  await changeStatus(lost, 'Claimed', { silent: true });
  await changeStatus(found, 'Claimed', { silent: true });
  const otherUser = meIsLostOwner ? found.user : lost.user;
  await notify(
    otherUser,
    'Match confirmed: "' + lost.itemName + '" (lost) and "' + found.itemName +
      '" (found) were confirmed as a match. Please meet at the college office and mark the report as resolved.',
    'match'
  );
  await notify(
    req.user._id,
    'You confirmed a match for "' + (meIsLostOwner ? lost.itemName : found.itemName) +
      '". Contact the other student and mark the report as resolved after the item is handed over.',
    'status'
  );
  res.json({ message: 'Match confirmed. Both reports are now marked as Claimed.' });
});

// A student re-checks matches for one of their own reports.
exports.generateForItem = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.itemId)) throw new AppError(400, 'Invalid item ID.');
  const item = await Item.findById(req.params.itemId);
  if (!item) throw new AppError(404, 'Item not found.');
  if (String(item.user) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError(403, 'Not allowed.');
  const created = await runMatchingForItem(item);
  res.json({ message: created.length ? created.length + ' new possible match(es) found.' : 'No new possible matches found right now.', created: created.length });
});

// Admin: re-check everything.
exports.generateAll = asyncHandler(async (req, res) => {
  const created = await generateAllMatches();
  res.json({ message: created ? created + ' new possible match(es) generated.' : 'No new possible matches found.', created });
});

exports.shape = shape;
