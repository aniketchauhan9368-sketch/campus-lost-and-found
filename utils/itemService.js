const fs = require('fs');
const path = require('path');
const Item = require('../models/Item');
const Match = require('../models/Match');
const notify = require('./notify');
const AppError = require('./AppError');
const { STATUSES } = require('../config/constants');
const { runMatchingForItem, refreshItemStatus } = require('./matchService');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');

function deleteImageFile(fileName) {
  if (!fileName) return;
  const full = path.join(UPLOAD_DIR, path.basename(fileName));
  fs.unlink(full, () => {}); // ignore errors if the file is already gone
}

// Expire open suggestions for an item and tidy the other side.
async function expireSuggestions(itemId) {
  const open = await Match.find({ status: 'Suggested', $or: [{ lostItem: itemId }, { foundItem: itemId }] });
  for (const m of open) {
    m.status = 'Expired';
    await m.save();
    const otherId = String(m.lostItem) === String(itemId) ? m.foundItem : m.lostItem;
    await refreshItemStatus(otherId);
  }
}

// Central place for every status change (owner, admin or match confirmation).
async function changeStatus(item, newStatus, { silent = false, by = 'the system' } = {}) {
  if (!STATUSES.includes(newStatus)) throw new AppError(400, 'Invalid status.');
  if (item.status === newStatus) return item;

  item.status = newStatus;
  item.recovered = newStatus === 'Resolved';
  item.recoveredAt = item.recovered ? new Date() : undefined;
  await item.save();

  if (!silent) {
    await notify(
      item.user,
      'Status update: your ' + item.type.toLowerCase() + ' report "' + item.itemName + '" is now "' + newStatus + '" (updated by ' + by + ').',
      'status'
    );
  }

  if (newStatus === 'Claimed' || newStatus === 'Resolved') {
    // the other open suggestions are no longer needed
    const confirmed = await Match.findOne({
      status: 'Confirmed',
      $or: [{ lostItem: item._id }, { foundItem: item._id }]
    });
    await expireSuggestions(item._id);

    // When one side is resolved, the confirmed partner report is resolved too.
    if (newStatus === 'Resolved' && confirmed) {
      const partnerId = String(confirmed.lostItem) === String(item._id) ? confirmed.foundItem : confirmed.lostItem;
      const partner = await Item.findById(partnerId);
      if (partner && partner.status !== 'Resolved') {
        partner.status = 'Resolved';
        partner.recovered = true;
        partner.recoveredAt = new Date();
        await partner.save();
        await notify(
          partner.user,
          'Good news: the matching report "' + item.itemName + '" was marked as recovered, so your report "' +
            partner.itemName + '" is now resolved. Thank you for helping!',
          'status'
        );
      }
    }
  } else if (newStatus === 'Lost' || newStatus === 'Found') {
    await runMatchingForItem(item); // look for matches again
  }
  return item;
}

// Delete an item together with its image and its matches.
async function deleteItemCascade(item) {
  const matches = await Match.find({ $or: [{ lostItem: item._id }, { foundItem: item._id }] });
  await Match.deleteMany({ _id: { $in: matches.map((m) => m._id) } });
  for (const m of matches) {
    const otherId = String(m.lostItem) === String(item._id) ? m.foundItem : m.lostItem;
    await refreshItemStatus(otherId);
  }
  deleteImageFile(item.image);
  await Item.deleteOne({ _id: item._id });
}

module.exports = { changeStatus, deleteItemCascade, deleteImageFile };
