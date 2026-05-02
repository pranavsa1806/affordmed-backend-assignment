const axios = require('axios');
const { knapsack } = require('../utils/knapsack');
const { Log } = require('../../../logging_middleware/src/middleware/logger');

const BASE = 'http://20.207.122.201';
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJwczQxNzRAc3JtaXN0LmVkdS5pbiIsImV4cCI6MTc3NzcwNDU0NiwiaWF0IjoxNzc3NzAzNjQ2LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiNjkxMDFjOWItZGNiMy00NTZjLWEwMTItMjAzZTNlZDEyYzI4IiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoicyBhIHByYW5hdiIsInN1YiI6Ijg5OWI0ZTI2LTE4MTQtNDM2YS1hODY0LWUyZmI4YTQ0MjFiNiJ9LCJlbWFpbCI6InBzNDE3NEBzcm1pc3QuZWR1LmluIiwibmFtZSI6InMgYSBwcmFuYXYiLCJyb2xsTm8iOiJyYTIzMTEwMDMwMjAwMTEiLCJhY2Nlc3NDb2RlIjoiUWticHhIIiwiY2xpZW50SUQiOiI4OTliNGUyNi0xODE0LTQzNmEtYTg2NC1lMmZiOGE0NDIxYjYiLCJjbGllbnRTZWNyZXQiOiJZVXpXZ015RU1OcWRGeFhRIn0.ELYMv8OkwEDkNp-oPhSEdZbnYOAkBu6_EkjldqqGw3E';
const headers = () => ({ Authorization: `Bearer ${TOKEN}` });

async function runScheduler() {
  Log('backend', 'info', 'service', 'Fetching depot data');
  const depotRes = await axios.get(`${BASE}/evaluation-service/depots`, { headers: headers() });
  const depots = depotRes.data.depots;

  Log('backend', 'info', 'service', 'Fetching vehicle/task data');
  const vehicleRes = await axios.get(`${BASE}/evaluation-service/vehicles`, { headers: headers() });
  const tasks = vehicleRes.data.vehicles;

  const maxHours = depots[0].MechanicHours;
  Log('backend', 'info', 'service', `Running knapsack with maxHours=${maxHours}, tasks=${tasks.length}`);

  const result = knapsack(tasks, maxHours);
  Log('backend', 'info', 'service', `Knapsack done. Selected ${result.selectedTasks.length} tasks`);
  return { depotUsed: depots[0], ...result };
}

module.exports = { runScheduler };