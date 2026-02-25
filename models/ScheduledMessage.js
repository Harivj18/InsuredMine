const mongoose = require('mongoose');

const scheduledMessageSchema = new mongoose.Schema({
  message: { type: String, required: true },
  day: { type: Date, required: true },  // date part (day)
  time: { type: String, required: true }, // e.g. "14:30" or "2:30 PM"
  inserted: { type: Boolean, default: false },
  insertedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('ScheduledMessage', scheduledMessageSchema);
