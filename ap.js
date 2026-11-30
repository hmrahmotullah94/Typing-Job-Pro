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

    function hidePwaInstallButton() {
        localStorage.setItem('rah_pwa_installed_v2', '1');
        installBtn.remove();
        pwaBar.hidden = true;
        pwaBar.style.setProperty('display', 'none', 'important');
        if (pwaStatus) {
            pwaStatus.textContent = '';
        }
    }

    function syncUi() {
        if (isStandalone() || localStorage.getItem('rah_pwa_installed_v2') === '1') {
            hidePwaInstallButton();
            return;
        }
        pwaBar.hidden = false;
        pwaBar.style.removeProperty('display');
        installBtn.hidden = false;
        installBtn.disabled = false;
        installBtn.style.display = 'inline-block';
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        window.__rahDeferredPrompt = e;
        localStorage.removeItem('rah_pwa_installed_v2');
        syncUi();
        if (pwaStatus) pwaStatus.textContent = 'ইনস্টল করতে বাটন চাপুন';
    });

    window.addEventListener('appinstalled', () => {
        window.__rahDeferredPrompt = null;
        hidePwaInstallButton();
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && isStandalone()) {
            hidePwaInstallButton();
        }
    });

    window.addEventListener('focus', () => {
        if (isStandalone()) {
            hidePwaInstallButton();
        }
    });

    installBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (isStandalone()) {
            hidePwaInstallButton();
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
                    hidePwaInstallButton();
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

        // ব্রাউজার beforeinstallprompt না দিলে সরাসরি ব্যবহারকারীর করণীয় দেখানো
        const ua = navigator.userAgent.toLowerCase();
        if (/iphone|ipad|ipod/.test(ua)) {
            if (pwaStatus) pwaStatus.textContent = 'Safari-এর Share বাটন চেপে "Add to Home Screen" দিন';
        } else {
            if (pwaStatus) pwaStatus.textContent = 'ব্রাউজারের ⋮ মেনু থেকে "Install app / Add to Home screen" চাপুন';
        }
    });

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
