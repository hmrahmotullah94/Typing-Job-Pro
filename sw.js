const CACHE_NAME = 'type-rahmot-v1.2.0';
const CORE_ASSETS = [
    './',
    './index.html',
    './app.js',
    './manifest.json',
    './logo.svg',
    './icon-192.png',
    './icon-512.png',
    './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return Promise.allSettled(
                CORE_ASSETS.map((url) =>
                    cache.add(url).catch((err) => {
                        console.warn('Cache skipped for:', url, err);
                    })
                )
            );
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

function isBypassRequest(requestUrl) {
    const url = new URL(requestUrl);
    return (
        url.hostname.includes('firebasedatabase.app') ||
        url.hostname.includes('rss2json.com') ||
        url.hostname.includes('allorigins.win') ||
        url.hostname.includes('prothomalo.com') ||
        url.hostname.includes('thedailystar.net')
    );
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    if (isBypassRequest(req.url)) {
        event.respondWith(fetch(req));
        return;
    }

    // HTML নেভিগেশনের জন্য Network-First, ব্যর্থ হলে ক্যাশ করা index.html
    if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
        event.respondWith(
            fetch(req)
                .then((networkRes) => {
                    if (networkRes && networkRes.ok) {
                        const copy = networkRes.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
                    }
                    return networkRes;
                })
                .catch(async () => {
                    const cachedIndex = await caches.match('./index.html');
                    return cachedIndex || caches.match('./');
                })
        );
        return;
    }

    // স্ট্যাটিক অ্যাসেটের জন্য Cache-First + ব্যাকগ্রাউন্ড আপডেট
    event.respondWith(
        caches.match(req).then((cachedRes) => {
            const networkFetch = fetch(req)
                .then((networkRes) => {
                    if (networkRes && networkRes.ok && new URL(req.url).origin === self.location.origin) {
                        const copy = networkRes.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                    }
                    return networkRes;
                })
                .catch(() => null);

            return cachedRes || networkFetch;
        })
    );
});
