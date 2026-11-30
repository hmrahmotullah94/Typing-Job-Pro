const CACHE_NAME = 'type-rahmot-v4';

// আপনার প্রজেক্টের সঠিক ফাইলগুলোর লিস্ট (logo.svg বাদ দেওয়া হয়েছে)
const CORE_ASSETS = [
    './',
    './index.html',
    './app.js',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './icon-512-maskable.png',
    './apple-touch-icon.png'
];

// ইনস্টল ধাপে ফাইলগুলো ক্যাশ করা
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            for (const asset of CORE_ASSETS) {
                try {
                    const res = await fetch(asset, { cache: 'no-store' });
                    if (res && res.ok) {
                        await cache.put(asset, res.clone());
                    }
                } catch (e) {
                    // কোনো একটি ঐচ্ছিক আইকন অনুপস্থিত থাকলেও মূল ইনস্টল প্রক্রিয়া থামবে না
                }
            }
        }).then(() => self.skipWaiting())
    );
});

// এক্টিভেট ধাপে পুরোনো ক্যাশ মুছে ফেলা
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

// অফলাইন হ্যান্ডলিং - অফলাইনে অবশ্যই ক্যাশ করা index.html লোড হবে
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // HTML পেজ রিকোয়েস্ট (Navigation): অফলাইনে সব সময় index.html ফেরত দেবে
    if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
        event.respondWith(
            fetch(req)
                .then((netRes) => {
                    if (netRes && netRes.ok) {
                        const copy = netRes.clone();
                        caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
                    }
                    return netRes;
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

    // JS, CSS, PNG আইকন ইত্যাদি ক্যাশ-ফার্স্ট (Cache-First) স্ট্র্যাটেজি
    event.respondWith(
        caches.match(req, { ignoreSearch: true }).then((cached) => {
            if (cached) return cached;
            return fetch(req).then((netRes) => {
                if (netRes && netRes.ok) {
                    const copy = netRes.clone();
                    caches.open(CACHE_NAME).then((c) => c.put(req, copy));
                }
                return netRes;
            }).catch(() => {
                // অফলাইনে না পাওয়া গেলে খালি উত্তর
                return new Response('', { status: 404 });
            });
        })
    );
});
