const ScheduledMessage = require('../models/ScheduledMessage');
const Message = require('../models/Message');

exports.createScheduled = async (req, res) => {
  try {
    const { message, day, time } = req.body;
    if (!message || !day || !time) {
      return res.status(400).json({
        success: false,
        message: 'Body must include: message, day, and time (e.g. day: "2025-02-25", time: "14:30")'
      });
    }
    const dayDate = new Date(day);
    if (isNaN(dayDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid day format. Use ISO date (e.g. 2025-02-25)' });
    }
    const doc = await ScheduledMessage.create({
      message: String(message),
      day: dayDate,
      time: String(time).trim(),
      inserted: false
    });
    res.status(201).json({
      success: true,
      message: 'Scheduled message created. It will be inserted into the messages collection at the specified day and time.',
      data: { id: doc._id, message: doc.message, day: doc.day, time: doc.time }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.listScheduled = async (req, res) => {
  try {
    const list = await ScheduledMessage.find({ inserted: false }).sort({ day: 1, time: 1 }).lean();
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.listInsertedMessages = async (req, res) => {
  try {
    const list = await Message.find().sort({ insertedAt: -1 }).lean();
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
