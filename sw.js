const CACHE_NAME = 'typing.jobs.v2';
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
        caches.open(CACHE_NAME).then(async (cache) => {
            for (const asset of CORE_ASSETS) {
                try {
                    const res = await fetch(asset, { cache: 'no-store' });
                    if (res && res.ok) {
                        await cache.put(asset, res.clone());
                    }
                } catch (_) {
                    // কোনো একটি ঐচ্ছিক ফাইল না থাকলেও বাকিগুলো ক্যাশ হবে
                }
            }
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    const isSameOrigin = url.origin === self.location.origin;

    // নেভিগেশন বা HTML পেজ রিকোয়েস্ট: আগে নেটওয়ার্ক, অফলাইনে ক্যাশ করা index.html
    if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok && isSameOrigin) {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
                    }
                    return res;
                })
                .catch(async () => {
                    const cache = await caches.open(CACHE_NAME);
                    return (
                        (await cache.match(req)) ||
                        (await cache.match('./index.html')) ||
                        (await cache.match('./'))
                    );
                })
        );
        return;
    }

    // একই ডোমেইনের ফাইল (js, json, svg, png ইত্যাদি): Cache-First, না থাকলে নেটওয়ার্ক
    if (isSameOrigin) {
        event.respondWith(
            caches.match(req).then((cached) => {
                if (cached) return cached;
                return fetch(req)
                    .then((res) => {
                        if (res && res.ok) {
                            const copy = res.clone();
                            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                        }
                        return res;
                    })
                    .catch(() => caches.match('./index.html'));
            })
        );
    }
});
