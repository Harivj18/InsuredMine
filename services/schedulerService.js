const ScheduledMessage = require('../models/ScheduledMessage');
const Message = require('../models/Message');

function parseTime(timeStr) {
  const t = String(timeStr).trim();
  const [h, m] = t.split(/[:\s]/).map(Number);
  if (Number.isNaN(h)) return null;
  return { hours: h % 24, minutes: (m || 0) % 60 };
}

function isScheduledTimeReached(day, timeStr) {
  const t = parseTime(timeStr);
  if (!t) return false;
  const now = new Date();
  const d = new Date(day);
  if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth() || d.getDate() !== now.getDate()) {
    return false;
  }
  return now.getHours() >= t.hours && now.getMinutes() >= t.minutes;
}

async function processScheduledMessages() {
  try {
    const candidates = await ScheduledMessage.find({ inserted: false }).lean();
    for (const sm of candidates) {
      const scheduledDate = new Date(sm.day);
      const now = new Date();
      const sameDay = scheduledDate.getFullYear() === now.getFullYear() &&
        scheduledDate.getMonth() === now.getMonth() &&
        scheduledDate.getDate() === now.getDate();
      if (!sameDay) continue;
      const { hours, minutes } = parseTime(sm.time) || {};
      if (hours === undefined) continue;
      const scheduledAt = new Date(scheduledDate);
      scheduledAt.setHours(hours, minutes, 0, 0);
      if (now.getTime() >= scheduledAt.getTime()) {
        await Message.create({
          message: sm.message,
          scheduledFor: scheduledAt,
          insertedAt: new Date()
        });
        await ScheduledMessage.findByIdAndUpdate(sm._id, { inserted: true, insertedAt: new Date() });
      }
    }
  } catch (err) {
    console.error('Scheduler error:', err.message);
  }
}

let intervalId = null;

function startScheduler() {
  if (intervalId) return;
  processScheduledMessages();
  intervalId = setInterval(processScheduledMessages, 60 * 1000);
  console.log('Scheduled message processor started (every 60s).');
}

function stopScheduler() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = { startScheduler, stopScheduler, processScheduledMessages };
