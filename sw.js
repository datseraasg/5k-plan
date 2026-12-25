// Keeps the whole app on the phone, so it opens without internet. VERSION is written by tools/stamp.mjs: a new one makes phones fetch the new files.
const VERSION = '6ac99d9ef6';
const FILES = ['./', 'index.html', 'style.css', 'main.js', 'screens.js', 'dialogs.js', 'plan.js', 'store.js', 'timer.js', 'sound.js', 'plan.csv', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open('5k-' + VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('5k-') && n !== '5k-' + VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.open('5k-' + VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
