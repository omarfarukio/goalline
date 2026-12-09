/* GoalLine service worker: lets the app install on phones/desktops and open offline.
 * - App files and ESPN data: network first, fall back to the last saved copy when offline.
 * - Team/league logos and photos: saved copy first (they rarely change). */

const VERSION = 'goalline-v12';
const SHELL = [
  './', './index.html', './styles.css', './i18n.js', './favs.js', './photo.js', './app.js', './match.js', './player.js', './team.js', './leagues.js', './pwa.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  const sameOrigin = new URL(request.url).origin === self.location.origin;
  try {
    // App files: always re-check with the server (GitHub Pages lets browsers keep
    // files 10 minutes, which could mix old and new files right after an update).
    const res = await fetch(request, sameOrigin ? { cache: 'no-cache' } : undefined);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: sameOrigin });
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname.endsWith('espncdn.com') || request.destination === 'image') {
    event.respondWith(cacheFirst(request));
  } else if (url.origin === self.location.origin || url.hostname.endsWith('api.espn.com')) {
    event.respondWith(networkFirst(request));
  }
});

// Tapping a goal alert opens GoalLine (or focuses it if already open).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || './#/scores';
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (win) { await win.focus(); return; }
    await self.clients.openWindow(url);
  })());
});
