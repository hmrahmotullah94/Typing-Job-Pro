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


(() => {
    const installBtn = document.getElementById('installButton');
    const pwaBar = document.getElementById('pwaBar');
    const pwaStatus = document.getElementById('pwaStatus');

    if (!installBtn) return;

    let deferredPrompt = null;

    function isInstalledApp() {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: fullscreen)').matches ||
            window.matchMedia('(display-mode: minimal-ui)').matches ||
            window.navigator.standalone === true
        );
    }

    function autoHideInstallButton() {
        installBtn.hidden = true;
        installBtn.style.setProperty('display', 'none', 'important');
        if (pwaStatus) {
            pwaStatus.textContent = 'অ্যাপটি ইনস্টল করা আছে';
        }
    }

    function showInstallButton() {
        if (isInstalledApp()) {
            autoHideInstallButton();
            return;
        }
        if (pwaBar) pwaBar.hidden = false;
        installBtn.hidden = false;
        installBtn.style.setProperty('display', 'inline-block', 'important');
        installBtn.disabled = false;
    }

    // ইনস্টল করা অ্যাপ খোলা থাকলে বা ডিসপ্লে মোড standalone হলেই হাইড
    if (isInstalledApp()) {
        autoHideInstallButton();
    } else {
        showInstallButton();
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        if (isInstalledApp()) {
            autoHideInstallButton();
            return;
        }
        e.preventDefault();
        deferredPrompt = e;
        showInstallButton();
    });

    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;

        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        installBtn.disabled = true;

        try {
            await promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice && choice.outcome === 'accepted') {
                autoHideInstallButton();
            } else {
                installBtn.disabled = false;
            }
        } catch (_) {
            installBtn.disabled = false;
        }
    });

// শুরুতে বাটন লুকিয়ে রাখুন (যতক্ষণ না ব্রাউজার নিশ্চিত করে যে অ্যাপটি ইনস্টল করা সম্ভব)
if (pwaBar) {
    pwaBar.hidden = true;
}
   
  // Show the installation option when the browser allows installation.
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    showInstallBar();

    console.log('PWA installation is available.');
  });

    
    // ব্রাউজার থেকে ইনস্টল শেষ হওয়া মাত্র অটোমেটিক হাইড
    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        autoHideInstallButton();
    });

    // standalone মোডে পরিবর্তিত হলে অটোমেটিক হাইড
    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    if (standaloneMq && standaloneMq.addEventListener) {
        standaloneMq.addEventListener('change', (e) => {
            if (e.matches) {
                autoHideInstallButton();
            }
        });
    }
})();

    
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
