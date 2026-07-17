/* رهیار — سرویس‌ورکر: کارکرد کامل آفلاین */
const CACHE = 'rahyar-v4';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './icon.svg',
  './icon-192.png', './icon-512.png',
  './css/tokens.css', './css/app.css',
  './js/jalali.js', './js/store.js', './js/ui.js', './js/app.js',
  './js/views/home.js', './js/views/calendar.js', './js/views/tasks.js',
  './js/views/goals.js', './js/views/finance.js', './js/views/journal.js',
  './js/views/focus.js', './js/views/stats.js', './js/views/habits.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // فونت‌ها: اول کش، بعد شبکه (و ذخیره برای آفلاین)
  if (url.origin.includes('fonts.g')) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      }).catch(() => new Response('', { status: 204 }))));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('./index.html'))));
});
