const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  lostItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  foundItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  score: { type: Number, required: true },       // 0 - 100
  reasons: [{ type: String }],                   // why the system thinks they match
  status: { type: String, enum: ['Suggested', 'Confirmed', 'Rejected', 'Expired'], default: 'Suggested' },
  createdAt: { type: Date, default: Date.now }
});

matchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });

module.exports = mongoose.model('Match', matchSchema);
