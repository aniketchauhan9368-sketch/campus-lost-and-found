const mongoose = require('mongoose');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateItem } = require('../utils/validators');
const { CATEGORIES, STATUSES } = require('../config/constants');
const { runMatchingForItem } = require('../utils/matchService');
const { changeStatus, deleteItemCascade, deleteImageFile } = require('../utils/itemService');

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Turns an Item into the safe JSON that the website receives.
function serialize(item, viewer) {
  const o = item.toObject ? item.toObject() : item;
  const owner = o.user && o.user._id ? o.user : null;
  const ownerId = owner ? owner._id : o.user;
  return {
    id: o._id,
    type: o.type,
    itemName: o.itemName,
    category: o.category,
    description: o.description,
    image: o.image ? '/uploads/' + o.image : '',
    location: o.location,
    date: o.date,
    finderName: o.finderName,
    status: o.status,
    recovered: o.recovered,
    recoveredAt: o.recoveredAt,
    createdAt: o.createdAt,
    // contact details are shown to logged-in students only
    contactInfo: viewer ? o.contactInfo : null,
    reporter: owner ? owner.name : undefined,
    isOwner: !!viewer && String(ownerId) === String(viewer._id)
  };
}

// Builds the MongoDB filter from the query string (?q=&type=&category=&location=&status=)
function buildFilter(query, { includeResolvedByDefault = false } = {}) {
  const filter = {};
  const type = String(query.type || '').toLowerCase();
  if (type === 'lost') filter.type = 'Lost';
  if (type === 'found') filter.type = 'Found';
  if (CATEGORIES.includes(query.category)) filter.category = query.category;
  if (query.location) filter.location = new RegExp(escapeRegex(String(query.location).slice(0, 60)), 'i');

  if (query.status && STATUSES.includes(query.status)) filter.status = query.status;
  else if (!includeResolvedByDefault && query.includeResolved !== 'true') filter.status = { $ne: 'Resolved' };

  const words = String(query.q || '').trim().split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length) {
    filter.$and = words.map((w) => {
      const rx = new RegExp(escapeRegex(w.slice(0, 40)), 'i');
      return { $or: [{ itemName: rx }, { category: rx }, { description: rx }, { location: rx }] };
    });
  }
  return filter;
}

function paging(query, defaultLimit = 9) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

async function paginated(filter, query, viewer, populate) {
  const { page, limit, skip } = paging(query);
  let q = Item.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
  if (populate) q = q.populate('user', 'name email studentId');
  const [items, total] = await Promise.all([q, Item.countDocuments(filter)]);
  return {
    items: items.map((i) => serialize(i, viewer)),
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total
  };
}

exports.serialize = serialize;
exports.buildFilter = buildFilter;
exports.paginated = paginated;

// ---------- Create ----------
function makeCreate(type) {
  return asyncHandler(async (req, res) => {
    const { errors, data } = validateItem(req.body, type);
    if (errors.length) throw new AppError(400, errors.join(' '));

    const item = await Item.create({
      ...data,
      type,
      status: type,
      image: req.file ? req.file.filename : '',
      user: req.user._id
    });
    await runMatchingForItem(item);
    const fresh = await Item.findById(item._id);
    res.status(201).json({
      message: type === 'Lost'
        ? 'Your lost item report was submitted successfully.'
        : 'Thank you! Your found item report was submitted successfully.',
      item: serialize(fresh, req.user),
      hasPotentialMatch: fresh.status === 'Potential Match'
    });
  });
}
exports.createLost = makeCreate('Lost');
exports.createFound = makeCreate('Found');

// ---------- Read ----------
exports.list = asyncHandler(async (req, res) => {
  res.json(await paginated(buildFilter(req.query), req.query, req.user));
});

exports.listMine = asyncHandler(async (req, res) => {
  const items = await Item.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ items: items.map((i) => serialize(i, req.user)) });
});

exports.getOne = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, 'Invalid item ID.');
  const item = await Item.findById(req.params.id).populate('user', 'name');
  if (!item) throw new AppError(404, 'Item not found.');
  res.json({ item: serialize(item, req.user) });
});

// ---------- Update / Delete ----------
async function loadOwnedItem(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, 'Invalid item ID.');
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError(404, 'Item not found.');
  const isOwner = String(item.user) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') throw new AppError(403, 'You can only change your own reports.');
  return item;
}

exports.update = asyncHandler(async (req, res) => {
  const item = await loadOwnedItem(req);
  if (item.status === 'Resolved' && req.user.role !== 'admin') {
    throw new AppError(400, 'A resolved report can no longer be edited.');
  }
  const { errors, data } = validateItem(req.body, item.type);
  if (errors.length) throw new AppError(400, errors.join(' '));

  const oldImage = item.image;
  Object.assign(item, data);
  if (req.file) item.image = req.file.filename;
  await item.save();
  if (req.file) deleteImageFile(oldImage);

  await runMatchingForItem(item);
  const fresh = await Item.findById(item._id);
  res.json({ message: 'Report updated successfully.', item: serialize(fresh, req.user) });
});

exports.remove = asyncHandler(async (req, res) => {
  const item = await loadOwnedItem(req);
  await deleteItemCascade(item);
  res.json({ message: 'Report deleted.' });
});

// Owner changes the status of their own report: Claimed, Resolved or back to Lost/Found.
exports.updateStatus = asyncHandler(async (req, res) => {
  const item = await loadOwnedItem(req);
  const next = req.body.status;
  const allowed = ['Claimed', 'Resolved', item.type];
  if (!allowed.includes(next)) throw new AppError(400, 'You can set the status to ' + allowed.join(', ') + '.');
  if (item.status === 'Resolved' && req.user.role !== 'admin') throw new AppError(400, 'This report is already resolved.');
  await changeStatus(item, next, { by: req.user.role === 'admin' ? 'an administrator' : 'you' });
  const fresh = await Item.findById(item._id);
  res.json({ message: 'Status updated to "' + fresh.status + '".', item: serialize(fresh, req.user) });
});
