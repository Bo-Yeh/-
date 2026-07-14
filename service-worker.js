const CACHE_NAME = 'liang-liang-hao-v2';
const APP_SHELL = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest', './robots.txt', './404.html', './icons/icon-192.svg', './icons/icon-512.svg'];
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const requestUrl = new URL(event.request.url);
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (requestUrl.mode === 'navigate') {
      const cachedNavigation = await caches.match('./index.html');
      if (cachedNavigation) return cachedNavigation;
    }
    const response = await fetch(event.request);
    if (requestUrl.origin === self.location.origin) {
      const copy = response.clone();
      const cache = await caches.open(CACHE_NAME);
      cache.put(event.request, copy);
    }
    return response;
  })());
});
// 正式版由後端以 Web Push 呼叫。即使 App 未開啟，系統仍可顯示此通知。
self.addEventListener('push', (event) => {
  const data = event.data?.json() || { title: '晾晾好提醒', body: '請查看你的洗衣行程。' };
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: './icons/icon-192.svg', badge: './icons/icon-192.svg', data: { url: data.url || './' } }));
});
self.addEventListener('notificationclick', (event) => { event.notification.close(); event.waitUntil(clients.openWindow(event.notification.data.url)); });
