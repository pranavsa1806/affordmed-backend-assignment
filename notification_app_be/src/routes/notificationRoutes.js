const express = require('express');
const router = express.Router();
const { sendNotification } = require('../controllers/notificationController');
const { getTopNotifications } = require('../services/notificationService');
const { Log } = require('../../../logging_middleware/src/middleware/logger');

router.post('/notify', sendNotification);

router.get('/notifications/top', async (req, res) => {
  try {
    Log('backend', 'info', 'route', 'Top notifications endpoint called');
    const top = await getTopNotifications(10);
    res.json({ count: top.length, notifications: top });
  } catch (e) {
    Log('backend', 'error', 'route', `Error: ${e.message}`);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;