/* Zuhause. Service Worker — App Shell Cache + Network-First API */
var CACHE_NAME = "zuhause-shell-v15";
var SHELL_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/static/css/app.css",
  "/static/icons/icon.svg",
  "/static/js/api.js",
  "/static/js/spacedesk.js",
  "/static/js/briefing.js",
  "/static/js/climate.js",
  "/static/js/routines.js",
  "/static/js/memory.js",
  "/static/js/ambient.js",
  "/static/js/restinfo.js",
  "/static/js/allah-names.js",
  "/static/js/restnames.js",
  "/static/js/timewindows.js",
  "/static/js/residents.js",
  "/static/js/resilience.js",
  "/static/js/resilience-ui.js",
  "/static/js/finish.js",
  "/static/js/finish-ui.js",
  "/static/js/waste.js",
  "/static/js/waste-setup.js",
  "/static/pdfjs/pdf.min.mjs",
  "/static/pdfjs/pdf.worker.min.mjs",
  "/static/js/waste-ui.js",
  "/static/js/app.js"
];

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_ASSETS).catch(function () {});
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || url.searchParams.has("key")) return;

  // Never cache SSE streams or API mutations/snapshots in SW (handled by app localStorage cache)
  if (url.pathname.indexOf("/api/") === 0 || url.pathname.indexOf("/media/") === 0) {
    return;
  }

  // Network-first for HTML & static assets so new deployments appear immediately
  event.respondWith(
    fetch(req).then(function (resp) {
      if (resp && resp.status === 200) {
        var copy = resp.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
      }
      return resp;
    }).catch(function () {
      return caches.match(req);
    })
  );
});
