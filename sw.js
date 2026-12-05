/* ==========================================
   ADHYAYAN CLASSES — sw.js  (Service Worker)
   v10 — Fixed clone errors, PDF offline cache
   ========================================== */

const CACHE_NAME = 'adhyayan-v14';
const PDF_CACHE  = 'adhyayan-pdfs-v4';

const PRECACHE = [
  './',
  './index.html',
  './login.html',
  './signup.html',
  './style.css',
  './script.js',
  './firebase.js',
  './manifest.json',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(
        PRECACHE.map(url => cache.add(url).catch(e => console.warn('Precache miss:', url, e)))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME && k !== PDF_CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;

  // Never intercept Firebase Auth / Firestore API
  if (
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com') ||
    url.hostname.includes('firestore.googleapis.com') ||
    (url.hostname.includes('googleapis.com') && url.pathname.includes('firestore'))
  ) return;

  // Firebase Storage — cache-first, strip token from cache key
  if (
    url.hostname.includes('firebasestorage.googleapis.com') ||
    url.hostname.includes('firebasestorage.app')
  ) {
    const cacheKey = url.origin + url.pathname;
    event.respondWith(
      caches.open(PDF_CACHE).then(async cache => {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        try {
          const res = await fetch(event.request);
          if (res.ok && res.status === 200) cache.put(cacheKey, res.clone());
          return res;
        } catch(e) {
          return new Response(
            `<html><body style="font-family:sans-serif;text-align:center;padding:3rem;background:#1a1810;color:#f0ebe2"><div style="font-size:3rem;margin-bottom:1rem">📄</div><h2 style="color:#e8611a">PDF Offline नहीं है</h2><p style="color:#a89e90">यह PDF cache नहीं हुई।<br>Online होने पर एक बार खोलें।</p></body></html>`,
            { headers: { 'Content-Type': 'text/html' } }
          );
        }
      })
    );
    return;
  }

  // App shell — stale-while-revalidate
  if (
    url.pathname.endsWith('.html') || url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js')   || url.pathname.endsWith('.json') ||
    url.pathname === '/'           || url.pathname.endsWith('/')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(event.request).then(cached => {
          const networkFetch = fetch(event.request).then(res => {
            if (res && res.status === 200 && res.type !== 'opaque') cache.put(event.request, res.clone());
            return res;
          }).catch(() => null);
          return cached || networkFetch || caches.match('./index.html');
        })
      )
    );
    return;
  }

  // CDN / Firebase SDK / Fonts — cache-first
  if (
    url.hostname.includes('gstatic.com')         ||
    url.hostname.includes('cdnjs.cloudflare.com') ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const res = await fetch(event.request);
        if (res && res.status === 200) cache.put(event.request, res.clone());
        return res;
      })
    );
    return;
  }

  // Default — network with cache fallback
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res && res.status === 200 && res.type !== 'opaque')
          caches.open(CACHE_NAME).then(c => c.put(event.request, res.clone()));
        return res;
      })
      .catch(() => caches.match(event.request).then(c => c || caches.match('./index.html')))
  );
});

// Message from page: cache a specific PDF URL
self.addEventListener('message', event => {
  if (event.data?.type === 'CACHE_PDF' && event.data.url) {
    const rawUrl = event.data.url;
    const cacheKey = new URL(rawUrl).origin + new URL(rawUrl).pathname;
    caches.open(PDF_CACHE).then(async cache => {
      if (await cache.match(cacheKey)) return;
      try {
        const res = await fetch(rawUrl);
        if (res.ok) cache.put(cacheKey, res.clone());
      } catch(e) {}
    });
  }
});
