const Item = require('../models/Item');
const Match = require('../models/Match');
const notify = require('./notify');
const { scorePair } = require('./matcher');
const { MATCH_THRESHOLD } = require('../config/constants');

const ACTIVE = ['Lost', 'Found', 'Potential Match'];

// If an item is marked "Potential Match" but has no suggestions left, put it back to Lost/Found.
async function refreshItemStatus(itemId) {
  const item = await Item.findById(itemId);
  if (!item || item.status !== 'Potential Match') return;
  const open = await Match.countDocuments({
    status: 'Suggested',
    $or: [{ lostItem: itemId }, { foundItem: itemId }]
  });
  if (open === 0) {
    item.status = item.type;
    await item.save();
  }
}

async function markPotential(itemId) {
  await Item.updateOne({ _id: itemId, status: { $in: ['Lost', 'Found'] } }, { status: 'Potential Match' });
}

// Compare one item with every active item of the opposite type and save good matches.
async function runMatchingForItem(item) {
  if (!ACTIVE.includes(item.status)) return [];
  const oppositeType = item.type === 'Lost' ? 'Found' : 'Lost';
  const candidates = await Item.find({
    type: oppositeType,
    status: { $in: ACTIVE },
    user: { $ne: item.user }
  });

  const created = [];
  const keep = [];

  for (const other of candidates) {
    const lost = item.type === 'Lost' ? item : other;
    const found = item.type === 'Lost' ? other : item;
    const { score, reasons } = scorePair(lost, found);
    if (score < MATCH_THRESHOLD) continue;

    let match = await Match.findOne({ lostItem: lost._id, foundItem: found._id });
    if (match) {
      if (match.status === 'Suggested') {
        match.score = score;
        match.reasons = reasons;
        await match.save();
        keep.push(match._id);
      }
      continue;
    }

    match = await Match.create({ lostItem: lost._id, foundItem: found._id, score, reasons });
    keep.push(match._id);
    created.push(match);

    await notify(
      lost.user,
      'Potential Match Found: your lost item "' + lost.itemName + '" may match the found item "' +
        found.itemName + '" (' + score + '% similar). Please check and verify it.',
      'match'
    );
    await notify(
      found.user,
      'Potential Match Found: the item you reported found, "' + found.itemName + '", may belong to the lost item "' +
        lost.itemName + '" (' + score + '% similar). Please check and verify it.',
      'match'
    );
    await markPotential(lost._id);
    await markPotential(found._id);
  }

  // Remove old suggestions that no longer look like a match (for example after editing the report).
  const field = item.type === 'Lost' ? 'lostItem' : 'foundItem';
  const stale = await Match.find({ [field]: item._id, status: 'Suggested', _id: { $nin: keep } });
  for (const s of stale) {
    await Match.deleteOne({ _id: s._id });
    await refreshItemStatus(item.type === 'Lost' ? s.foundItem : s.lostItem);
  }
  await refreshItemStatus(item._id);

  return created;
}

// Used by the admin: re-check every active lost item.
async function generateAllMatches() {
  const lostItems = await Item.find({ type: 'Lost', status: { $in: ACTIVE } });
  let created = 0;
  for (const it of lostItems) {
    const fresh = await Item.findById(it._id);
    if (!fresh) continue;
    const made = await runMatchingForItem(fresh);
    created += made.length;
  }
  return created;
}

module.exports = { runMatchingForItem, generateAllMatches, refreshItemStatus };
