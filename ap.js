(() => {
    // অফলাইনে unhandled promise বা নেটওয়ার্ক এররে অ্যাপ আটকে যাওয়া রোধ করা
    window.addEventListener('unhandledrejection', (event) => {
        if (!navigator.onLine) {
            event.preventDefault();
        }
    });

    // নিরাপদ fetch হেল্পার: অফলাইনে থাকলে নেটওয়ার্ক না খুঁজে সাথে সাথে সাড়া দেয়
    window.rahSafeFetch = async function (input, init = {}) {
        if (!navigator.onLine) {
            return new Response(JSON.stringify({ offline: true }), {
                status: 503,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        try {
            return await fetch(input, init);
        } catch (_) {
            return new Response(JSON.stringify({ offline: true }), {
                status: 503,
                headers: { 'Content-Type': 'application/json' }
            });
        }
    };
})();


(() => {
    const pwaBar = document.getElementById('pwaBar');
    const installBtn = document.getElementById('installButton');
    const pwaStatus = document.getElementById('pwaStatus');

    if (!pwaBar || !installBtn) return;

    window.__rahDeferredPrompt = window.__rahDeferredPrompt || null;

    function isStandalone() {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: fullscreen)').matches ||
            window.matchMedia('(display-mode: minimal-ui)').matches ||
            window.navigator.standalone === true ||
            document.referrer.startsWith('android-app://')
        );
    }

    function removeInstallButtonOnly() {
        localStorage.setItem('rah_pwa_installed_v2', '1');
        if (installBtn && installBtn.parentNode) {
            installBtn.parentNode.removeChild(installBtn);
        }
        if (pwaStatus) {
            pwaStatus.textContent = 'অ্যাপটি ইনস্টল করা আছে';
        }
    }

    function syncUi() {
        pwaBar.hidden = false;
        pwaBar.style.removeProperty('display');

        if (isStandalone() || localStorage.getItem('rah_pwa_installed_v2') === '1') {
            removeInstallButtonOnly();
            return;
        }

        if (installBtn && installBtn.isConnected) {
            installBtn.hidden = false;
            installBtn.disabled = false;
            installBtn.style.setProperty('display', 'inline-block', 'important');
        }

        if (pwaStatus) {
            pwaStatus.textContent = window.__rahDeferredPrompt
                ? 'ইনস্টল করতে বাটন চাপুন'
                : 'ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন';
        }
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        window.__rahDeferredPrompt = e;
        localStorage.removeItem('rah_pwa_installed_v2');
        syncUi();
    });

    window.addEventListener('rah:prompt-ready', () => {
        localStorage.removeItem('rah_pwa_installed_v2');
        syncUi();
    });

    window.addEventListener('appinstalled', () => {
        window.__rahDeferredPrompt = null;
        removeInstallButtonOnly();
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (isStandalone() || localStorage.getItem('rah_pwa_installed_v2') === '1')) {
            removeInstallButtonOnly();
        }
    });

    window.addEventListener('focus', () => {
        if (isStandalone() || localStorage.getItem('rah_pwa_installed_v2') === '1') {
            removeInstallButtonOnly();
        }
    });

    if (installBtn) {
        installBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            if (isStandalone()) {
                removeInstallButtonOnly();
                return;
            }

            const promptEvent = window.__rahDeferredPrompt;
            if (promptEvent) {
                window.__rahDeferredPrompt = null;
                installBtn.disabled = true;
                if (pwaStatus) pwaStatus.textContent = 'ইনস্টল ডায়ালগ খোলা হচ্ছে...';

                try {
                    await promptEvent.prompt();
                    const result = await promptEvent.userChoice;
                    if (result && result.outcome === 'accepted') {
                        removeInstallButtonOnly();
                    } else {
                        installBtn.disabled = false;
                        if (pwaStatus) pwaStatus.textContent = 'ইনস্টল বাতিল করা হয়েছে';
                    }
                } catch (_) {
                    installBtn.disabled = false;
                    if (pwaStatus) pwaStatus.textContent = 'ব্রাউজারের ⋮ মেনু থেকে "Install app" চাপুন';
                }
                return;
            }

            const ua = navigator.userAgent.toLowerCase();
            if (/iphone|ipad|ipod/.test(ua)) {
                if (pwaStatus) pwaStatus.textContent = 'Safari-এর Share বাটন চেপে "Add to Home Screen" দিন';
            } else {
                if (pwaStatus) pwaStatus.textContent = 'ব্রাউজারের ⋮ মেনু থেকে "Install app / Add to Home screen" চাপুন';
            }
        });
    }

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js', { scope: './' })
            .then((reg) => {
                if (reg.waiting) {
                    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
            })
            .catch(() => {});

        navigator.serviceWorker.addEventListener('controllerchange', () => {
            syncUi();
        });
    }

    syncUi();
})();
