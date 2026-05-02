const { addToQueue } = require('../queue/notificationQueue');
const { Log } = require('../../../logging_middleware/src/middleware/logger');

function sendNotification(req, res) {
  const { type, message } = req.body;
  Log('backend', 'info', 'controller', `Notification queued: type=${type}`);
  addToQueue({ type, message, timestamp: new Date() });
  res.status(200).json({ status: 'queued', message: 'Notification added to queue' });
}

module.exports = { sendNotification };