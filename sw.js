const CACHE_NAME = '3wees-fight-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './css/style.css',
  './js/characters.js',
  './js/dialogue.js',
  './js/audio.js',
  './js/stages.js',
  './js/fighter.js',
  './js/ai.js',
  './js/network.js',
  './js/game.js',
  './audio/owais/babi.mp4',
  './audio/owais/bedan.mp4',
  './audio/owais/enaho.mp4',
  './audio/owais/hafarga3lak.mp4',
  './audio/owais/khalas.mp4'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Never cache PeerJS signaling or external dynamic requests
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
