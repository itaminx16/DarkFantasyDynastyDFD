'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function getLanIpv4Addresses() {
  const nets = os.networkInterfaces();
  const list = [];
  Object.keys(nets).forEach(function (ifName) {
    (nets[ifName] || []).forEach(function (info) {
      if (info && info.family === 'IPv4' && !info.internal) {
        list.push({ name: ifName, address: info.address });
      }
    });
  });
  return list;
}

function resolveSafeFilePath(urlPath) {
  let cleanPath = String(urlPath || '/').split('?')[0].split('#')[0];
  try {
    cleanPath = decodeURIComponent(cleanPath);
  } catch (_e) {
    return null;
  }
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html';
  }
  const rel = cleanPath.replace(/^\/+/, '');
  const full = path.resolve(ROOT_DIR, rel);
  if (full !== ROOT_DIR && full.indexOf(ROOT_DIR + path.sep) !== 0) {
    return null;
  }
  return full;
}

function createServerHandler(req, res) {
  const filePath = resolveSafeFilePath(req.url);
  if (!filePath) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, function (err, stat) {
    if (err || !stat || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function parsePort() {
  const arg = process.argv.slice(2).find(function (a) { return a.indexOf('--port=') === 0; });
  if (arg) {
    const n = Number(arg.slice(7));
    if (Number.isInteger(n) && n > 0 && n <= 65535) return n;
  }
  if (process.env.PORT) {
    const envPort = Number(process.env.PORT);
    if (Number.isInteger(envPort) && envPort > 0 && envPort <= 65535) return envPort;
  }
  return 8080;
}

function startServer(port, allowFallback) {
  const server = http.createServer(createServerHandler);
  server.on('error', function (err) {
    if (err && err.code === 'EADDRINUSE' && allowFallback && port === 8080) {
      console.log('Порт 8080 зайнятий, пробую порт 8081...');
      startServer(8081, false);
      return;
    }
    console.error('Помилка запуску сервера:', err && err.message ? err.message : err);
    process.exit(1);
  });

  server.listen(port, '0.0.0.0', function () {
    const addrs = getLanIpv4Addresses();
    console.log('');
    console.log('======================================================');
    console.log('  DynastyRPG — локальний сервер для гри на телефоні');
    console.log('======================================================');
    console.log('На цьому ПК:      http://localhost:' + port);
    if (addrs.length) {
      addrs.forEach(function (a) {
        console.log('На телефоні (Wi-Fi, ' + a.name + '): http://' + a.address + ':' + port);
      });
    } else {
      console.log('Не знайдено локальної Wi-Fi IPv4 адреси — перевірте підключення ПК до роутера.');
    }
    console.log('');
    console.log('1) Переконайтесь, що ПК і телефон в ОДНІЙ Wi-Fi мережі.');
    console.log('2) Якщо Windows запитає про брандмауер — натисніть "Дозволити доступ".');
    console.log('3) Щоб вимкнути сервер — закрийте це вікно або натисніть Ctrl+C.');
    console.log('======================================================');
  });
}

if (require.main === module) {
  const initialPort = parsePort();
  startServer(initialPort, initialPort === 8080 && !process.env.PORT);
}

module.exports = {
  ROOT_DIR: ROOT_DIR,
  resolveSafeFilePath: resolveSafeFilePath,
  createServerHandler: createServerHandler,
  getLanIpv4Addresses: getLanIpv4Addresses
};
