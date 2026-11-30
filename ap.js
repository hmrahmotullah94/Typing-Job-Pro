(() => {
    const installBtn = document.getElementById('installButton');
    const pwaBar = document.getElementById('pwaBar');
    const pwaStatus = document.getElementById('pwaStatus');

    if (!installBtn) return;

    let deferredPrompt = null;

    function isStandaloneMode() {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: fullscreen)').matches ||
            window.matchMedia('(display-mode: minimal-ui)').matches ||
            window.navigator.standalone === true
        );
    }

    function hideInstallButton(statusMessage = '') {
        installBtn.hidden = true;
        installBtn.disabled = true;
        installBtn.style.setProperty('display', 'none', 'important');
        if (pwaStatus && statusMessage) {
            pwaStatus.textContent = statusMessage;
        }
    }

    function showInstallButton(statusMessage = 'ইনস্টল করতে বাটন চাপুন') {
        if (isStandaloneMode() || !deferredPrompt) {
            hideInstallButton(isStandaloneMode() ? 'অ্যাপটি ইনস্টল করা আছে' : '');
            return;
        }
        if (pwaBar) pwaBar.hidden = false;
        installBtn.hidden = false;
        installBtn.disabled = false;
        installBtn.style.setProperty('display', 'inline-block', 'important');
        if (pwaStatus && statusMessage) {
            pwaStatus.textContent = statusMessage;
        }
    }

    // ১. শুরুতে রিলোড দেওয়ার সাথে সাথে আগে হাইড থাকবে
    hideInstallButton(isStandaloneMode() ? 'অ্যাপটি ইনস্টল করা আছে' : 'ইনস্টল প্রম্পট যাচাই হচ্ছে...');

    // ২. beforeinstallprompt এলে (ইনস্টলযোগ্য হলে) তবেই বাটন দেখাবে
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        if (isStandaloneMode()) {
            deferredPrompt = null;
            hideInstallButton('অ্যাপটি ইনস্টল করা আছে');
            return;
        }
        deferredPrompt = e;
        showInstallButton('ইনস্টল করতে বাটন চাপুন');
    });

    // ৩. বাটনে ক্লিক করলে ইনস্টল ডায়ালগ খুলবে; না থাকলে বা বাতিল/সম্পন্ন হলে হাইড হবে
    installBtn.addEventListener('click', async (e) => {
        e.preventDefault();

        if (!deferredPrompt || isStandaloneMode()) {
            hideInstallButton(isStandaloneMode() ? 'অ্যাপটি ইনস্টল করা আছে' : '');
            return;
        }

        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        installBtn.disabled = true;

        try {
            await promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice && choice.outcome === 'accepted') {
                hideInstallButton('অ্যাপটি ইনস্টল করা আছে');
            } else {
                hideInstallButton('ইনস্টল বাতিল করা হয়েছে');
            }
        } catch (_) {
            hideInstallButton('');
        }
    });

    // ৪. ইনস্টল সম্পন্ন হলে অটোমেটিক হাইড
    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideInstallButton('অ্যাপটি ইনস্টল করা আছে');
    });

    // ৫. standalone মোডে গেলে অটোমেটিক হাইড
    const mq = window.matchMedia('(display-mode: standalone)');
    if (mq && mq.addEventListener) {
        mq.addEventListener('change', (e) => {
            if (e.matches) {
                deferredPrompt = null;
                hideInstallButton('অ্যাপটি ইনস্টল করা আছে');
            }
        });
    }
})();
