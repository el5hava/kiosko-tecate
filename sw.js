/* Service worker: la app funciona sin conexión (menos los mosaicos del mapa nuevos) */
var VERSION = 'tecate-kiosko-v13';
var SHELL = ['./', 'index.html', 'styles.css', 'icons.js', 'data.js', 'map.js', 'app.js', 'community.js', 'admin.js', 'qrcode.min.js', 'viajero.js', 'iconos.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
var TILES = 'tecate-tiles-v1';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== TILES; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname === 'tile.openstreetmap.org') {            // mosaicos: se guardan los ya vistos (máx. ~400)
    e.respondWith(caches.open(TILES).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { if (res && res.ok) { c.put(req, res.clone()); c.keys().then(function (k) { if (k.length > 400) c.delete(k[0]); }); } return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (/\.(mp4|webm)$/.test(url.pathname)) return;               // los videos se piden directo (Range)
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) { if (res && res.ok) caches.open(VERSION).then(function (c) { c.put(req, res.clone()); }); return res; }).catch(function () { return hit; });
    return hit || net;
  }));
});
