const path = require('path');
const axios = require('axios');

const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJwczQxNzRAc3JtaXN0LmVkdS5pbiIsImV4cCI6MTc3NzcwNDU0NiwiaWF0IjoxNzc3NzAzNjQ2LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiNjkxMDFjOWItZGNiMy00NTZjLWEwMTItMjAzZTNlZDEyYzI4IiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoicyBhIHByYW5hdiIsInN1YiI6Ijg5OWI0ZTI2LTE4MTQtNDM2YS1hODY0LWUyZmI4YTQ0MjFiNiJ9LCJlbWFpbCI6InBzNDE3NEBzcm1pc3QuZWR1LmluIiwibmFtZSI6InMgYSBwcmFuYXYiLCJyb2xsTm8iOiJyYTIzMTEwMDMwMjAwMTEiLCJhY2Nlc3NDb2RlIjoiUWticHhIIiwiY2xpZW50SUQiOiI4OTliNGUyNi0xODE0LTQzNmEtYTg2NC1lMmZiOGE0NDIxYjYiLCJjbGllbnRTZWNyZXQiOiJZVXpXZ015RU1OcWRGeFhRIn0.ELYMv8OkwEDkNp-oPhSEdZbnYOAkBu6_EkjldqqGw3E';
const BASE_URL = 'http://20.207.122.201';

async function sendLog(stack, level, package_, message) {
  try {
    await axios.post(`${BASE_URL}/evaluation-service/logs`, {
      stack, level, package: package_, message
    }, {
      headers: { Authorization: `Bearer ${TOKEN}` }
    });
  } catch (e) {
    console.error('Log failed:', e.message);
  }
}

function httpLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const msg = `${req.method} ${req.path} ${res.statusCode} ${duration}ms`;
    console.log(`[${new Date().toISOString()}] ${msg}`);
    sendLog('backend', 'info', 'middleware', msg);
  });
  next();
}

function Log(stack, level, package_, message) {
  console.log(`[${level.toUpperCase()}] [${package_}] ${message}`);
  sendLog(stack, level, package_, message);
}

module.exports = { httpLogger, Log };