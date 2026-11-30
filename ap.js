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

    function refreshInstallUi() {
        if (!pwaBar) return;
        pwaBar.hidden = false;

        if (isStandaloneMode()) {
            setStatus(navigator.onLine ? 'PWA মোডে চালু আছে (অনলাইন)' : 'PWA মোডে অফলাইনে চালু আছে');
            if (installBtn) installBtn.style.display = 'none';
            return;
        }

        if (installBtn) {
            installBtn.style.display = 'inline-block';
            installBtn.disabled = false;
        }

        if (deferredPrompt) {
            setStatus('অ্যাপটি ইনস্টল করার জন্য প্রস্তুত');
        } else if (!navigator.onLine) {
            setStatus('অফলাইন মোড: ক্যাশ করা লেসন ও সম্পাদকীয় চালু আছে');
        } else {
            setStatus('ইনস্টল বাটন চাপুন বা ব্রাউজারের মেনু (⋮) থেকে ইনস্টল করুন');
        }
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        refreshInstallUi();
    });

    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (isStandaloneMode()) {
                setStatus('অ্যাপটি ইতিমধ্যে PWA মোডে চলছে');
                return;
            }

            if (!deferredPrompt) {
                const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
                if (isIos) {
                    setStatus('iPhone/iPad-এ Safari-এর Share বাটন থেকে "Add to Home Screen" দিন');
                } else {
                    setStatus('সরাসরি প্রম্পট আসেনি—ব্রাউজারের ⋮ মেনু থেকে "Install app / Add to Home screen" চাপুন');
                }
                return;
            }

            installBtn.disabled = true;
            setStatus('ইনস্টল ডায়ালগ খোলা হচ্ছে...');

            try {
                deferredPrompt.prompt();
                const choiceResult = await deferredPrompt.userChoice;
                if (choiceResult && choiceResult.outcome === 'accepted') {
                    setStatus('অ্যাপটি সফলভাবে ইনস্টল হয়েছে!');
                    installBtn.style.display = 'none';
                } else {
                    setStatus('ইনস্টল বাতিল করা হয়েছে');
                    installBtn.disabled = false;
                }
            } catch (err) {
                setStatus('প্রম্পট খোলা যায়নি—⋮ মেনু থেকে ইনস্টল করুন');
                installBtn.disabled = false;
            } finally {
                deferredPrompt = null;
            }
        });
    }

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        if (installBtn) installBtn.style.display = 'none';
        setStatus('Type Rahmot অ্যাপ ইনস্টল সম্পন্ন হয়েছে');
    });

    window.addEventListener('online', () => {
        refreshInstallUi();
        if (typeof syncEditorials === 'function') syncEditorials(false);
        if (typeof fetchOnlineLeaderboard === 'function') fetchOnlineLeaderboard();
    });

    window.addEventListener('offline', refreshInstallUi);

    async function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) {
            setStatus('এই ব্রাউজারে Service Worker সমর্থিত নয়');
            return;
        }

        try {
            const reg = await navigator.serviceWorker.register(SW_URL, { scope: './' });

            if (reg.waiting) {
                setStatus('নতুন ভার্সন প্রস্তুত — পেজ রিফ্রেশ করুন');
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
            refreshInstallUi();
            registerServiceWorker();
        }, { once: true });
    } else {
        refreshInstallUi();
        registerServiceWorker();
    }
})();
