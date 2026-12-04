const CACHE = 'zad-v11';
const SHELL = [
    './',
    'index.html',
    'style.css',
    'app.js',
    'views-main.js',
    'views-worship.js',
    'views-more.js',
    'data.js',
    'adhan.js',
    'salawat.js',
    'surahs.js',
    'manifest.webmanifest',
    'icons/icon.svg',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/hero.svg',
];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET') return;

    // Code and pages: network first, cache fallback (so updates land fast).
    // Images: cache first (they never change).
    if (url.origin === location.origin) {
        const isImage = /\.(jpg|jpeg|png|webp)$/.test(url.pathname);
        if (isImage) {
            e.respondWith(
                caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
                    const copy = res.clone();
                    caches.open(CACHE).then((c) => c.put(e.request, copy));
                    return res;
                }))
            );
        } else {
            e.respondWith(
                fetch(e.request).then((res) => {
                    if (res.ok) {
                        const copy = res.clone();
                        caches.open(CACHE).then((c) => c.put(e.request, copy));
                    }
                    return res;
                }).catch(() => caches.match(e.request).then((hit) => hit || Response.error()))
            );
        }
        return;
    }

    // Quran text/tafsir APIs and audio: network first, fall back to cache; cache successes.
    const allowed = ['api.alquran.cloud', 'everyayah.com', 'ia600103.us.archive.org', 'api.aladhan.com'];
    if (allowed.includes(url.hostname)) {
        e.respondWith(
            fetch(e.request).then((res) => {
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then((c) => c.put(e.request, copy));
                }
                return res;
            }).catch(() => caches.match(e.request).then((hit) => hit || Response.error()))
        );
    }
});

