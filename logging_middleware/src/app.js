const express = require('express');
const { httpLogger, Log } = require('./middleware/logger');
const app = express();
app.use(express.json());
app.use(httpLogger); // Apply before all routes

app.get('/', (req, res) => {
  Log('backend', 'info', 'route', 'Health check hit');
  res.json({ status: 'Logging middleware running' });
});

app.listen(3000, () => {
  Log('backend', 'info', 'service', 'Logging middleware service started on port 3000');
});