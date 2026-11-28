const mongoose = require('mongoose');
const { CATEGORIES, STATUSES } = require('../config/constants');

// One collection stores both lost and found reports. The "type" field tells them apart.
const itemSchema = new mongoose.Schema({
  type: { type: String, enum: ['Lost', 'Found'], required: true, index: true },
  itemName: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  image: { type: String, default: '' },          // file name inside public/uploads
  location: { type: String, required: true, trim: true, maxlength: 150 },
  date: { type: Date, required: true },          // date lost / date found
  contactInfo: { type: String, required: true, trim: true, maxlength: 150 },
  finderName: { type: String, trim: true, maxlength: 80, default: '' }, // only for found items
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: STATUSES, default: 'Lost', index: true },
  recovered: { type: Boolean, default: false },  // recovery status
  recoveredAt: { type: Date },
  createdAt: { type: Date, default: Date.now, index: true }
});

module.exports = mongoose.model('Item', itemSchema);
