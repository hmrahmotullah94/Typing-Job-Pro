(() => {
    const SW_URL = './sw.js';
    let deferredPrompt = null;

    const pwaBar = document.getElementById('pwaBar');
    const installBtn = document.getElementById('installButton');
    const pwaStatus = document.getElementById('pwaStatus');

    function setStatus(msg) {
        if (pwaStatus) {
            pwaStatus.textContent = msg;
        }
    }

    function isStandaloneMode() {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true
        );
    }

    function updateInstallUiOnStart() {
        if (!pwaBar) return;

        if (isStandaloneMode()) {
            setStatus(navigator.onLine ? 'PWA মোডে চালু আছে (অনলাইন)' : 'PWA মোডে অফলাইনে চালু আছে');
            if (installBtn) {
                installBtn.style.display = 'none';
            }
            pwaBar.hidden = false;
            return;
        }

        if (!navigator.onLine) {
            setStatus('অফলাইন মোড: ক্যাশ করা লেসন ও সম্পাদকীয় চালু আছে');
        } else {
            setStatus('ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন');
        }
        pwaBar.hidden = false;
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;

        if (pwaBar) pwaBar.hidden = false;
        if (installBtn) {
            installBtn.style.display = 'inline-block';
            installBtn.disabled = false;
        }
        setStatus('অ্যাপটি ইনস্টল করার জন্য প্রস্তুত');
    });

    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) {
                setStatus('ব্রাউজার মেনু (⋮ বা Share) থেকে "Add to Home Screen / Install App" চাপুন');
                return;
            }

            installBtn.disabled = true;
            setStatus('ইনস্টল প্রম্পট খোলা হচ্ছে...');

            deferredPrompt.prompt();
            const choiceResult = await deferredPrompt.userChoice;

            if (choiceResult && choiceResult.outcome === 'accepted') {
                setStatus('অ্যাপটি সফলভাবে ইনস্টল হয়েছে!');
                installBtn.style.display = 'none';
            } else {
                setStatus('ইনস্টল বাতিল করা হয়েছে। পরে আবার চেষ্টা করতে পারেন।');
                installBtn.disabled = false;
            }

            deferredPrompt = null;
        });
    }

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        if (installBtn) installBtn.style.display = 'none';
        setStatus('Type Rahmot অ্যাপ ইনস্টল সম্পন্ন হয়েছে');
    });

    window.addEventListener('online', () => {
        if (isStandaloneMode()) {
            setStatus('অনলাইন সংযোগ ফিরে এসেছে');
        } else if (!deferredPrompt) {
            setStatus('অনলাইন সংযোগ সক্রিয়');
        }
        if (typeof syncEditorials === 'function') {
            syncEditorials(false);
        }
        if (typeof fetchOnlineLeaderboard === 'function') {
            fetchOnlineLeaderboard();
        }
    });

    window.addEventListener('offline', () => {
        setStatus('অফলাইন মোড: লোকাল ডেটা ও ক্যাশ সক্রিয়');
    });

    async function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) {
            setStatus('এই ব্রাউজারে Service Worker সমর্থিত নয়');
            return;
        }

        try {
            const reg = await navigator.serviceWorker.register(SW_URL, { scope: './' });

            if (reg.waiting) {
                setStatus('নতুন ভার্সন প্রস্তুত! রিফ্রেশ করলে আপডেট হবে।');
            }

            reg.addEventListener('updatefound', () => {
                const newWorker = reg.installing;
                if (!newWorker) return;

                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        setStatus('নতুন আপডেট ডাউনলোড হয়েছে — রিফ্রেশ করুন');
                    }
                });
            });
        } catch (err) {
            console.warn('Service Worker registration failed:', err);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            updateInstallUiOnStart();
            registerServiceWorker();
        }, { once: true });
    } else {
        updateInstallUiOnStart();
        registerServiceWorker();
    }
})();
