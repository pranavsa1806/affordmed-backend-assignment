const { getQueue } = require('../queue/notificationQueue');
const { Log } = require('../../../logging_middleware/src/middleware/logger');
async function processNotification(job) {
  Log('backend', 'info', 'worker', `Processing notification: type=${job.type}`);
  // Simulate sending
  await new Promise(r => setTimeout(r, 500));
  Log('backend', 'info', 'worker', `Notification sent: ${JSON.stringify(job)}`);
}

// Poll queue every second
setInterval(async () => {
  const queue = getQueue();
  if (queue.length > 0) {
    const job = queue.shift();
    await processNotification(job);
  }
}, 1000);