const Notification = require('../models/Notification');

async function notify(userId, message, type = 'info') {
  if (!userId) return null;
  return Notification.create({ user: userId, message, type });
}

module.exports = notify;
