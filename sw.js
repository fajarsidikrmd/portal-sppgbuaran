const CACHE_VERSION = "sppg-portal-wrapper-v2026.12.13";
const STATIC_CACHE_NAME = CACHE_VERSION + "-static";

const PRECACHE_URLS = [
  "/portal-sppgbuaran/",
  "/portal-sppgbuaran/index.html",
  "/portal-sppgbuaran/manifest.json",
  "/portal-sppgbuaran/sw.js"
];

self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME)
      .then(function(cache) {
        return cache.addAll(PRECACHE_URLS).catch(function() {});
      })
      .then(function() {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys()
      .then(function(keys) {
        return Promise.all(
          keys
            .filter(function(key) {
              return key.indexOf("sppg-portal-wrapper-") === 0 && key !== STATIC_CACHE_NAME;
            })
            .map(function(key) {
              return caches.delete(key);
            })
        );
      })
      .then(function() {
        return self.clients.claim();
      })
  );
});

self.addEventListener("message", function(event) {
  if (event && event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", function(event) {
  var req = event.request;
  if (!req || req.method !== "GET") return;

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Only manage requests within this GitHub Pages scope; let GAS iframe & external CDNs flow normally
  if (url.origin !== self.location.origin || url.pathname.indexOf("/portal-sppgbuaran") !== 0) {
    return;
  }

  // Network-first for HTML navigation & manifest.json so wrapper updates propagate cleanly
  if (req.mode === "navigate" || url.pathname.endsWith("/manifest.json") || url.pathname.endsWith("/sw.js")) {
    event.respondWith(
      fetch(req)
        .then(function(networkRes) {
          if (networkRes && networkRes.status === 200) {
            var copyRes = networkRes.clone();
            caches.open(STATIC_CACHE_NAME).then(function(cache) {
              cache.put(req, copyRes);
            });
          }
          return networkRes;
        })
        .catch(function() {
          return caches.match(req).then(function(cached) {
            return cached || caches.match("/portal-sppgbuaran/");
          });
        })
    );
    return;
  }

  // Cache-first with network fallback for same-origin static files
  event.respondWith(
    caches.match(req).then(function(cachedRes) {
      if (cachedRes) return cachedRes;
      return fetch(req).then(function(networkRes) {
        if (networkRes && networkRes.status === 200) {
          var copyRes = networkRes.clone();
          caches.open(STATIC_CACHE_NAME).then(function(cache) {
            cache.put(req, copyRes);
          });
        }
        return networkRes;
      });
    })
  );
});
