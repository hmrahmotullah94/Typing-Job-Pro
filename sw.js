const CACHE_NAME = 'type-rahmot-offline-v3';
const ASSETS = [
    './',
    './index.html',
    './app.js',
    './manifest.json',
    './icon-512-maskable.png',
    './icon-192.png',
    './icon-512.png',
    './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            for (const url of ASSETS) {
                try {
                    const res = await fetch(url, { cache: 'reload' });
                    if (res && res.ok) {
                        await cache.put(url, res.clone());
                    }
                } catch (_) {}
            }
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    const isPageRequest =
        req.mode === 'navigate' ||
        (req.headers.get('accept') || '').includes('text/html');

    if (isPageRequest) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(CACHE_NAME);
                const cachedPage =
                    (await cache.match(req, { ignoreSearch: true })) ||
                    (await cache.match('./index.html')) ||
                    (await cache.match('./'));

                // অফলাইন অবস্থায় বা নেটওয়ার্ক না পেলে সাথে সাথে ক্যাশ করা পেজ দিন
                if (!self.navigator.onLine && cachedPage) {
                    return cachedPage;
                }

                try {
                    const netRes = await fetch(req);
                    if (netRes && netRes.ok) {
                        await cache.put('./index.html', netRes.clone());
                        return netRes;
                    }
                    return cachedPage || netRes;
                } catch (_) {
                    return cachedPage || new Response('Offline', { status: 503 });
                }
            })()
        );
        return;
    }

    // অন্যান্য ফাইল (JS, JSON, ছবি, SVG): Cache-First
    event.respondWith(
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            const cached = await cache.match(req, { ignoreSearch: true });
            if (cached) return cached;

            try {
                const netRes = await fetch(req);
                if (netRes && netRes.ok) {
                    await cache.put(req, netRes.clone());
                }
                return netRes;
            } catch (_) {
                return cached || new Response('', { status: 504 });
            }
        })()
    );
});
