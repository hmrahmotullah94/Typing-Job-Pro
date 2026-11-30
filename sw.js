const CACHE_NAME = 'type-rahmot-v5';
const ASSETS = [
    './',
    './index.html',
    './app.js',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './icon-512-maskable.png',
    './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            for (const asset of ASSETS) {
                try {
                    const absUrl = new URL(asset, self.location.href).href;
                    const res = await fetch(absUrl, { cache: 'reload' });
                    if (res && res.ok) {
                        await cache.put(absUrl, res.clone());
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

async function getCachedHtml(cache, req) {
    const scopeRoot = new URL('./', self.location.href).href;
    const indexUrl = new URL('./index.html', self.location.href).href;

    return (
        (await cache.match(req, { ignoreSearch: true })) ||
        (await cache.match(indexUrl, { ignoreSearch: true })) ||
        (await cache.match(scopeRoot, { ignoreSearch: true })) ||
        (await cache.match('./index.html')) ||
        (await cache.match('./'))
    );
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    const isHtml =
        req.mode === 'navigate' ||
        (req.headers.get('accept') || '').includes('text/html');

    if (isHtml) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(CACHE_NAME);
                const cachedHtml = await getCachedHtml(cache, req);

                if (!self.navigator.onLine && cachedHtml) {
                    return cachedHtml;
                }

                try {
                    const netRes = await fetch(req);
                    if (netRes && netRes.ok) {
                        const indexUrl = new URL('./index.html', self.location.href).href;
                        await cache.put(indexUrl, netRes.clone());
                        await cache.put(req.url, netRes.clone());
                        return netRes;
                    }
                    return cachedHtml || netRes;
                } catch (_) {
                    return cachedHtml || new Response('<h1>Offline</h1>', {
                        status: 503,
                        headers: { 'Content-Type': 'text/html; charset=utf-8' }
                    });
                }
            })()
        );
        return;
    }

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
                return cached || new Response('', { status: 404 });
            }
        })()
    );
});
