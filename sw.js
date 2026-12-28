self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass-through network handler so Chrome recognizes sahai_cloud as an installable PWA
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
