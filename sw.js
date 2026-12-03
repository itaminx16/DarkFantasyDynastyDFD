/* Service Worker для офлайн-режиму PWA «Кров і Залізо — Хроніки Династії» */
'use strict';

var CACHE_NAME = 'dynasty-rpg-release-v2';

var CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './js/utils.js',
  './js/data.js',
  './js/events.js',
  './js/heraldry.js',
  './js/portrait.js',
  './js/icons.js',
  './js/avatar.js',
  './js/assets.js',
  './js/audio.js',
  './js/dynasty.js',
  './js/council.js',
  './js/world.js',
  './js/world_sim.js',
  './js/roster.js',
  './js/stronghold.js',
  './js/combat.js',
  './js/renderer.js',
  './js/storage.js',
  './js/meta.js',
  './js/ui.js',
  './js/main.js'
];

var PRECACHE_ASSETS = /* __ASSET_MANIFEST__ */ [];

function cacheInBatches(cache, urls, batchSize) {
  var idx = 0;
  function next() {
    if (idx >= urls.length) return Promise.resolve();
    var slice = urls.slice(idx, idx + batchSize);
    idx += batchSize;
    return Promise.all(
      slice.map(function (url) {
        return fetch(url).then(function (resp) {
          if (resp && resp.ok) return cache.put(url, resp);
        }).catch(function () {});
      })
    ).then(next);
  }
  return next();
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS).then(function () {
        if (Array.isArray(PRECACHE_ASSETS) && PRECACHE_ASSETS.length) {
          return cacheInBatches(cache, PRECACHE_ASSETS, 24);
        }
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname === '/') {
    event.respondWith(
      fetch(req).then(function (netResp) {
        if (netResp && netResp.ok) {
          var clone = netResp.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
        }
        return netResp;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (netResp) {
        if (netResp && netResp.ok) {
          var clone = netResp.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
        }
        return netResp;
      });
    })
  );
});
