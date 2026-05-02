require('dotenv').config();
const express = require('express');
const { httpLogger, Log } = require('../../logging_middleware/src/middleware/logger');
const schedulerRoutes = require('./routes/schedulerRoutes');

const app = express();
app.use(express.json());
app.use(httpLogger);
app.use('/api', schedulerRoutes);

app.listen(3001, () => {
  Log('backend', 'info', 'service', 'Vehicle scheduler running on port 3001');
});