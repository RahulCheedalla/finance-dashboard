'use strict';

const http = require('http');
const { router } = require('./router');
const { initDB } = require('./db');
const { seedDB } = require('./seed');

const PORT = process.env.PORT || 3000;

initDB();
seedDB();

const server = http.createServer((req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Parse body
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    try {
      req.body = body ? JSON.parse(body) : {};
    } catch {
      req.body = {};
    }
    req.query = parseQuery(req.url);
    req.path = req.url.split('?')[0].replace(/\/$/, '') || '/';

    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    router(req, res);
  });
});

function parseQuery(url) {
  const q = {};
  const idx = url.indexOf('?');
  if (idx === -1) return q;
  url.slice(idx + 1).split('&').forEach(p => {
    const [k, v] = p.split('=');
    if (k) q[decodeURIComponent(k)] = decodeURIComponent(v || '');
  });
  return q;
}

server.listen(PORT, () => {
  console.log(`Finance Dashboard API running on http://localhost:${PORT}`);
  console.log(`API Docs: http://localhost:${PORT}/api/docs`);
});

module.exports = { server };
