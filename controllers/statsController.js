const User = require('../models/User');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');

// Public numbers shown on the home page.
exports.publicStats = asyncHandler(async (req, res) => {
  const [users, lost, found, resolved] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Item.countDocuments({ type: 'Lost', status: { $ne: 'Resolved' } }),
    Item.countDocuments({ type: 'Found', status: { $ne: 'Resolved' } }),
    Item.countDocuments({ status: 'Resolved' })
  ]);
  res.json({ users, lost, found, resolved });
});
