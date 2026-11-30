const CACHE_NAME = 'giti-tech-cache-v2033';
const assetsToCache = [
  './',
  './index.html',
  './apps.html',
  './montda.html',
  './tork.html',
  './about.html',
  './contact.html',
  './privacy.html',
  './admin.html',
  './404.html',
  './style.css',
  './app.js',
  './logo.png',
  './manifest.json'
];

// تثبيت الـ Service Worker وتخزين الملفات الأساسية
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('✅ تم فتح التخزين المؤقت بنجاح:', CACHE_NAME);
        return cache.addAll(assetsToCache);
      })
      .catch((err) => {
        console.error('❌ خطأ في التخزين المؤقت:', err);
      })
  );
  self.skipWaiting();
});

// تفعيل وتطهير التخزين المؤقت القديم
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('🧹 حذف التخزين المؤقت القديم:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// التعامل مع طلبات الشبكة وعزل الإعلانات و Firebase
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;

  // استثناء طلبات الإعلانات، خدمات Google و Firebase، وملفات التحقق .well-known
  if (
    url.includes('googlesyndication.com') ||
    url.includes('googleads.g.doubleclick.net') ||
    url.includes('pagead2.googlesyndication.com') ||
    url.includes('firestore.googleapis.com') ||
    url.includes('firebase') ||
    url.includes('googleapis.com') ||
    url.includes('.well-known')
  ) {
    event.respondWith(fetch(event.request));
    return;
  }

  // استراتيجية Network-First لضمان وصول أحدث التعديلات فوراً مع العمل بدون إنترنت
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }
        if (event.request.mode === 'navigate') {
          return caches.match('./404.html');
        }
      })
  );
});
