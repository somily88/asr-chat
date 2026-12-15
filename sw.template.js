/* أسر شات — Service worker (PWA)
   - الصفحة الرئيسية (التنقل): الشبكة أولاً ثم الذاكرة المؤقتة (تعمل بلا اتصال).
   - ملفات التطبيق الثابتة (الأيقونات، المانيفست، الصوت): الذاكرة أولاً.
   - طلبات Supabase (REST/Auth/Realtime/Storage/Functions) وأي نطاق آخر: لا تُخزّن إطلاقاً،
     إلا ملف supabase-js المثبّت الإصدار من jsDelivr (يُخزّن ليعمل التطبيق بلا اتصال).
   - الإصدار __SW_VERSION__ يتغيّر مع كل بناء فيه تغيير، فتُحذف الذاكرات القديمة. */
const SW_VERSION = '__SW_VERSION__';
const CACHE = 'asr-shell-' + SW_VERSION;
const CDN_CACHE = 'asr-cdn-' + SW_VERSION;
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './images/splash-bowl.png',
  './images/splash-sticks.png',
  './images/splash-bubble.png',
  './images/splash-steam.png',
  './sounds/notify.mp3',
  './fonts/cairo.woff2',
  './fonts/changa.woff2'
];
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
const CDN_OK = [SUPABASE_JS, 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async (u) => {
      try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) await cache.put(u, r); } catch (e) { /* بلا اتصال أثناء التثبيت */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('asr-') && k !== CACHE && k !== CDN_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirstNav(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res && res.ok && new URL(request.url).pathname.replace(/\/+$/, '/').endsWith('/')) {
      cache.put('./index.html', res.clone());
    }
    return res;
  } catch (e) {
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/.netlify/')) return;               // سكربت شارة Netlify: كما هو
    if (req.mode === 'navigate') { event.respondWith(networkFirstNav(req)); return; }
    if (/\/sw\.js$/.test(url.pathname)) return;                       // ملف الـ SW نفسه لا يُخزّن
    event.respondWith(cacheFirst(req, CACHE));
    return;
  }
  // نطاقات أخرى: فقط مكتبة supabase-js المثبّتة. لا شيء من *.supabase.co (API/Realtime/Auth/Storage)
  // ومكتبة Leaflet المثبّتة الإصدار (الخريطة). بلاطات الخريطة لا تُخزّن.
  if (CDN_OK.includes(req.url.split('?')[0])) { event.respondWith(cacheFirst(req, CDN_CACHE)); return; }
});
