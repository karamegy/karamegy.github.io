const CACHE_NAME = 'giti-tech-cache-v6.1';
const STATIC_CACHE_NAME = 'giti-static-assets-v6.1';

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
  './giti-ai-assistant.js',
  './logo.png',
  './manifest.json'
];

// توحيد مفتاح التخزين للملفات المحلية بإزالة معاملات الإصدار (?v=...) لمنع تضارب النسخ
function getNormalizedCacheKey(requestUrl) {
  try {
    const urlObj = new URL(requestUrl);
    if (urlObj.origin === self.location.origin) {
      urlObj.search = '';
      return urlObj.href;
    }
  } catch (e) {}
  return requestUrl;
}

// تثبيت الـ Service Worker وتخزين الملفات الأساسية بمرونة
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        const results = await Promise.allSettled(
          assetsToCache.map((url) =>
            cache.add(new Request(url, { cache: 'reload' }))
          )
        );
        const failed = results.filter((r) => r.status === 'rejected');
        if (failed.length > 0) {
          console.warn('⚠️ تعذر تخزين بعض الملفات الفرعية مؤقتاً:', failed.length);
        } else {
          console.log('✅ تم تخزين كافة ملفات منظومة GITI بنجاح:', CACHE_NAME);
        }
      })
      .then(() => self.skipWaiting())
  );
});

// تفعيل وتطهير التخزين المؤقت القديم فوراً والسيطرة على الصفحات المفتوحة
self.addEventListener('activate', (event) => {
  const allowedCaches = [CACHE_NAME, STATIC_CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cacheName) => {
            if (!allowedCaches.includes(cacheName)) {
              console.log('🧹 حذف التخزين المؤقت القديم:', cacheName);
              return caches.delete(cacheName);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// استقبال أمر التحديث الفوري من الواجهة عند الحاجة
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// إدارة طلبات الشبكة: عزل APIs الحية + تخزين المكتبات والخطوط + تحديث فوري + دعم Offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.headers.has('range')) return;
  if (event.request.cache === 'only-if-cached' && event.request.mode !== 'same-origin') return;

  const url = event.request.url;
  if (!url.startsWith('http')) return;

  // 1. تمرير طلبات APIs الحية (Firestore, Auth, AI, الإعلانات, وملف sw.js) مباشرة دون اعتراض
  if (
    url.includes('/sw.js') ||
    url.includes('googlesyndication.com') ||
    url.includes('doubleclick.net') ||
    url.includes('googleadservices.com') ||
    url.includes('adtrafficquality.google') ||
    url.includes('firestore.googleapis.com') ||
    url.includes('firebaseio.com') ||
    url.includes('firebasestorage.googleapis.com') ||
    url.includes('identitytoolkit.googleapis.com') ||
    url.includes('securetoken.googleapis.com') ||
    url.includes('generativelanguage.googleapis.com') ||
    url.includes('workers.dev') ||
    url.includes('apis.google.com') ||
    url.includes('accounts.google.com') ||
    url.includes('googleusercontent.com') ||
    url.includes('.well-known')
  ) {
    return;
  }

  // 2. تخزين الخطوط والأيقونات وحزم Firebase SDK الخارجية (Stale-While-Revalidate) للعمل بدون إنترنت
  if (
    url.includes('fonts.googleapis.com') ||
    url.includes('fonts.gstatic.com') ||
    url.includes('cdnjs.cloudflare.com') ||
    url.includes('gstatic.com/firebasejs')
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkFetch = fetch(event.request)
          .then((response) => {
            if (response && response.status === 200) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  // 3. استراتيجية Network-First مع مهلة حماية ضد بطء الشبكة وتوحيد مفتاح التخزين
  const isNavigate = event.request.mode === 'navigate';

  event.respondWith(
    (async () => {
      const cachedResponse = await caches.match(event.request, {
        ignoreSearch: true
      });

      const networkPromise = fetch(event.request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === 'basic'
          ) {
            const responseToCache = networkResponse.clone();
            const normalizedKey = getNormalizedCacheKey(event.request.url);
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(normalizedKey, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => null);

      let response = null;

      if (cachedResponse) {
        const timeoutPromise = new Promise((resolve) =>
          setTimeout(() => resolve(cachedResponse), 3500)
        );
        response = await Promise.race([networkPromise, timeoutPromise]);
      } else {
        response = await networkPromise;
      }

      if (response) {
        return response;
      }

      if (cachedResponse) {
        return cachedResponse;
      }

      if (isNavigate) {
        return (
          (await caches.match('./404.html', { ignoreSearch: true })) ||
          (await caches.match('./index.html', { ignoreSearch: true })) ||
          new Response(
            '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>غير متصل بالإنترنت | GITI</title></head><body style="font-family:sans-serif;text-align:center;padding:40px;background:#0b2238;color:#fff"><h2>📡 أنت غير متصل بالإنترنت حالياً</h2><p>تحقق من اتصال الشبكة ثم أعد المحاولة.</p></body></html>',
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' }
            }
          )
        );
      }

      return new Response('', { status: 503, statusText: 'Offline' });
    })()
  );
});
