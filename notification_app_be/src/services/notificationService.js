const axios = require('axios');
const { Log } = require('../../../logging_middleware/src/middleware/logger');

const BASE = 'http://20.207.122.201';
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJwczQxNzRAc3JtaXN0LmVkdS5pbiIsImV4cCI6MTc3NzcwNjczMiwiaWF0IjoxNzc3NzA1ODMyLCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiMzA2MTE5YjItZjA5ZS00NDU5LThhZGEtZmFkZTBiYTllODg5IiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoicyBhIHByYW5hdiIsInN1YiI6Ijg5OWI0ZTI2LTE4MTQtNDM2YS1hODY0LWUyZmI4YTQ0MjFiNiJ9LCJlbWFpbCI6InBzNDE3NEBzcm1pc3QuZWR1LmluIiwibmFtZSI6InMgYSBwcmFuYXYiLCJyb2xsTm8iOiJyYTIzMTEwMDMwMjAwMTEiLCJhY2Nlc3NDb2RlIjoiUWticHhIIiwiY2xpZW50SUQiOiI4OTliNGUyNi0xODE0LTQzNmEtYTg2NC1lMmZiOGE0NDIxYjYiLCJjbGllbnRTZWNyZXQiOiJZVXpXZ015RU1OcWRGeFhRIn0.n3pMif_w8avRtuigCfVlJeuhG_gXZno_D4k0Fe_tk9I';

function calculateScore(notification) {
  const typeWeight = { 'Placement': 3, 'Result': 2, 'Event': 1 };
  const hoursOld = (Date.now() - new Date(notification.Timestamp)) / 3600000;
  const recencyFactor = 1 / (hoursOld + 1);
  return (typeWeight[notification.Type] || 1) + recencyFactor;
}

async function getTopNotifications(n = 10) {
  Log('backend', 'info', 'service', 'Fetching notifications from API');
  const res = await axios.get(`${BASE}/evaluation-service/notifications`, {
    headers: { Authorization: `Bearer ${TOKEN}` }
  });

  const notifications = res.data.notifications;
  Log('backend', 'info', 'service', `Fetched ${notifications.length} notifications`);

  const scored = notifications
    .map(n => ({ ...n, score: calculateScore(n) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n);

  return scored;
}

module.exports = { getTopNotifications };