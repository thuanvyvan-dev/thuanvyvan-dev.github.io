'use strict';
var C = 'pv-2026-12-22.2050';
var FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './data.enc.json', './audio.enc.json'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(C).then(function (c) {
      return Promise.all(FILES.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf('pv-') === 0 && k !== C; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Network-first: bản mới hiện ngay lần mở sau; mất mạng thì dùng bản đã lưu.
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u;
  try { u = new URL(r.url); } catch (x) { return; }
  if (u.origin !== self.location.origin) return;
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok && res.status === 200) {
        var cp = res.clone();
        caches.open(C).then(function (c) { return c.put(r, cp); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (m) {
        return m || (r.mode === 'navigate' ? caches.match('./index.html') : undefined);
      });
    })
  );
});
