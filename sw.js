const CACHE_NAME = 'type-rahmot-offline-v6';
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
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            for (const asset of ASSETS) {
                try {
                    const url = new URL(asset, self.location.href).href;
                    const res = await fetch(url, { cache: 'reload' });
                    if (res && res.ok) {
                        await cache.put(url, res.clone());
                    }
                } catch (_) {}
            }
            await self.skipWaiting();
        })()
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
            await self.clients.claim();
        })()
    );
});

async function findFallbackHtml(cache, req) {
    const scopeUrl = new URL('./', self.location.href).href;
    const indexUrl = new URL('./index.html', self.location.href).href;

    return (
        (await cache.match(req, { ignoreSearch: true })) ||
        (await cache.match(indexUrl, { ignoreSearch: true })) ||
        (await cache.match(scopeUrl, { ignoreSearch: true })) ||
        (await cache.match('./index.html')) ||
        (await cache.match('./'))
    );
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    const isNavigation =
        req.mode === 'navigate' ||
        (req.headers.get('accept') || '').includes('text/html');

    if (isNavigation) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(CACHE_NAME);
                const cachedHtml = await findFallbackHtml(cache, req);

                try {
                    const netRes = await fetch(req);
                    if (netRes && netRes.ok) {
                        const indexUrl = new URL('./index.html', self.location.href).href;
                        await cache.put(indexUrl, netRes.clone());
                        await cache.put(req.url, netRes.clone());
                        return netRes;
                    }
                    if (cachedHtml) return cachedHtml;
                    return netRes;
                } catch (_) {
                    if (cachedHtml) return cachedHtml;
                    return new Response('Offline', { status: 503 });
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
