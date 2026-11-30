(() => {
    const SW_URL = './sw.js';
    let deferredPrompt = null;
    let isInstalled = false;

    const pwaBar = document.getElementById('pwaBar');
    const installBtn = document.getElementById('installButton');
    const pwaStatus = document.getElementById('pwaStatus');

    function setStatus(msg) {
        if (pwaStatus) {
            pwaStatus.textContent = msg;
        }
    }

    function checkInstalledState() {
        const standaloneMatch =
            window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: fullscreen)').matches ||
            window.matchMedia('(display-mode: minimal-ui)').matches ||
            window.navigator.standalone === true;

        const storedInstalled = localStorage.getItem('rah_pwa_installed') === '1';
        return standaloneMatch || storedInstalled;
    }

    function syncInstallButtonVisibility() {
        isInstalled = checkInstalledState();
        if (!pwaBar) return;
        pwaBar.hidden = false;

        if (isInstalled) {
            if (installBtn) {
                installBtn.style.setProperty('display', 'none', 'important');
                installBtn.hidden = true;
            }
            setStatus(navigator.onLine ? 'অ্যাপটি ইনস্টল করা আছে (অনলাইন)' : 'অ্যাপটি ইনস্টল করা আছে (অফলাইন)');
            return;
        }

        if (installBtn) {
            installBtn.hidden = false;
            installBtn.style.display = 'inline-block';
            installBtn.disabled = false;
        }

        if (deferredPrompt) {
            setStatus('ইনস্টল বাটন চাপুন — সরাসরি ইনস্টল হবে');
        } else if (!navigator.onLine) {
            setStatus('অফলাইন মোড: ক্যাশ করা ডেটা চালু আছে');
        } else {
            setStatus('ইনস্টল বাটন চাপুন বা ব্রাউজারের মেনু (⋮) থেকে ইনস্টল করুন');
        }
    }

    // পেজের শুরুতেই beforeinstallprompt ধরার হুক
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        localStorage.removeItem('rah_pwa_installed');
        syncInstallButtonVisibility();
    });

    if (installBtn) {
        installBtn.addEventListener('click', async (e) => {
            e.preventDefault();

            if (checkInstalledState()) {
                syncInstallButtonVisibility();
                return;
            }

            if (!deferredPrompt) {
                const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
                if (isIos) {
                    setStatus('iPhone/iPad-এ Safari-এর Share বাটন থেকে "Add to Home Screen" দিন');
                } else {
                    setStatus('ব্রাউজার এখনো প্রম্পট দেয়নি—⋮ মেনু থেকে "Install app / Add to Home screen" চাপুন');
                }
                return;
            }

            installBtn.disabled = true;
            setStatus('ইনস্টল প্রম্পট খোলা হচ্ছে...');

            const promptEvent = deferredPrompt;
            deferredPrompt = null;

            try {
                await promptEvent.prompt();
                const choice = await promptEvent.userChoice;

                if (choice && choice.outcome === 'accepted') {
                    localStorage.setItem('rah_pwa_installed', '1');
                    setStatus('অ্যাপটি সফলভাবে ইনস্টল হয়েছে!');
                    syncInstallButtonVisibility();
                } else {
                    setStatus('ইনস্টল বাতিল করা হয়েছে');
                    installBtn.disabled = false;
                }
            } catch (err) {
                setStatus('ইনস্টল প্রম্পট খোলা যায়নি—⋮ মেনু থেকে ইনস্টল করুন');
                installBtn.disabled = false;
            }
        });
    }

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        localStorage.setItem('rah_pwa_installed', '1');
        syncInstallButtonVisibility();
    });

    window.matchMedia('(display-mode: standalone)').addEventListener('change', (e) => {
        if (e.matches) {
            localStorage.setItem('rah_pwa_installed', '1');
        }
        syncInstallButtonVisibility();
    });

    window.addEventListener('online', () => {
        syncInstallButtonVisibility();
        if (typeof syncEditorials === 'function') syncEditorials(false);
        if (typeof fetchOnlineLeaderboard === 'function') fetchOnlineLeaderboard();
    });

    window.addEventListener('offline', syncInstallButtonVisibility);

    async function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) {
            setStatus('এই ব্রাউজারে Service Worker সমর্থিত নয়');
            return;
        }

        try {
            const reg = await navigator.serviceWorker.register(SW_URL, { scope: './' });

            if (reg.waiting) {
                setStatus('নতুন ভার্সন প্রস্তুত — রিফ্রেশ করুন');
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
            syncInstallButtonVisibility();
            registerServiceWorker();
        }, { once: true });
    } else {
        syncInstallButtonVisibility();
        registerServiceWorker();
    }
})();
