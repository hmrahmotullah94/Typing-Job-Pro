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

    function isAppInstalled() {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: fullscreen)').matches ||
            window.navigator.standalone === true ||
            localStorage.getItem('rah_pwa_installed') === 'true'
        );
    }

    function hideInstallButton() {
        localStorage.setItem('rah_pwa_installed', 'true');
        if (installBtn) {
            installBtn.style.setProperty('display', 'none', 'important');
            installBtn.hidden = true;
        }
        setStatus('অ্যাপটি ইনস্টল করা আছে');
    }

    function showInstallButton() {
        if (isAppInstalled()) {
            hideInstallButton();
            return;
        }
        if (pwaBar) pwaBar.hidden = false;
        if (installBtn) {
            installBtn.hidden = false;
            installBtn.style.setProperty('display', 'inline-block', 'important');
            installBtn.disabled = false;
        }
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        localStorage.removeItem('rah_pwa_installed');
        showInstallButton();
        setStatus('ইনস্টল বাটন চাপুন');
    });

    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (isAppInstalled() && window.matchMedia('(display-mode: standalone)').matches) {
                hideInstallButton();
                return;
            }

            if (deferredPrompt) {
                const promptEvent = deferredPrompt;
                deferredPrompt = null;
                installBtn.disabled = true;
                setStatus('ইনস্টল প্রম্পট আসছে...');

                try {
                    await promptEvent.prompt();
                    const choice = await promptEvent.userChoice;
                    if (choice && choice.outcome === 'accepted') {
                        hideInstallButton();
                    } else {
                        installBtn.disabled = false;
                        setStatus('ইনস্টল বাতিল করা হয়েছে');
                    }
                } catch (_) {
                    installBtn.disabled = false;
                    setStatus('ব্রাউজারের ⋮ মেনু থেকে "Install app" চাপুন');
                }
                return;
            }

            const ua = navigator.userAgent.toLowerCase();
            if (/iphone|ipad|ipod/.test(ua)) {
                setStatus('Safari-এর Share বাটন থেকে "Add to Home Screen" দিন');
            } else {
                setStatus('ব্রাউজারের ⋮ মেনু থেকে "Install app / Add to Home screen" চাপুন');
            }
        });
    }

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideInstallButton();
    });

    window.addEventListener('focus', () => {
        if (window.matchMedia('(display-mode: standalone)').matches) {
            hideInstallButton();
        }
    });

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register(SW_URL, { scope: './' }).catch(() => {});
    }

    showInstallButton();
    if (!isAppInstalled()) {
        setStatus('অ্যাপ ইনস্টল করতে বাটন চাপুন বা ⋮ মেনু দেখুন');
    }
})();
