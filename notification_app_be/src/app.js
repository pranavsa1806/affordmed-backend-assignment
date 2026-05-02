require('dotenv').config();
const express = require('express');
const { httpLogger, Log } = require('../../logging_middleware/src/middleware/logger');
const notificationRoutes = require('./routes/notificationRoutes');

require('./worker/notificationWorker'); // Start worker

const app = express();
app.use(express.json());
app.use(httpLogger);
app.use('/api', notificationRoutes);

app.listen(3002, () => {
  Log('backend', 'info', 'service', 'Notification backend running on port 3002');
});