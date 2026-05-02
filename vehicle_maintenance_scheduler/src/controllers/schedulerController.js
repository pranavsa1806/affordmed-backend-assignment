const { runScheduler } = require('../services/schedulerService');
const { Log } = require('../../../logging_middleware/src/middleware/logger');

async function schedule(req, res) {
  try {
    Log('backend', 'info', 'controller', 'Schedule endpoint called');
    const result = await runScheduler();
    res.json(result);
  } catch (e) {
    Log('backend', 'error', 'controller', `Scheduler error: ${e.message}`);
    res.status(500).json({ error: e.message });
  }
}
module.exports = { schedule };