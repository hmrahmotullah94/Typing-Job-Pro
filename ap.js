(function () {
  const pwaBar = document.getElementById("pwaBar");
  const installButton = document.getElementById("installButton");
  const pwaStatus = document.getElementById("pwaStatus");

  let deferredPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  function hideInstallUI() {
    deferredPrompt = null;
    if (installButton) {
      installButton.style.display = "none";
      installButton.disabled = true;
    }
    if (pwaBar) {
      pwaBar.setAttribute("hidden", "");
      pwaBar.style.display = "none";
    }
  }

  function showInstallUI(message) {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }
    if (!pwaBar || !installButton) return;
    pwaBar.removeAttribute("hidden");
    pwaBar.style.display = "flex";
    installButton.style.display = "inline-block";
    installButton.disabled = false;
    if (pwaStatus && message) {
      pwaStatus.textContent = message;
    }
  }

  // অ্যাপ ইতিমধ্যে ইনস্টল হয়ে থাকলে শুরুতেই ইনস্টল বার লুকান
  if (isStandaloneMode()) {
    hideInstallUI();
  } else {
    showInstallUI("ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন");
  }

  // ডিসপ্লে মোড পরিবর্তন হলে (যেমন ব্রাউজার থেকে ইনস্টলড উইন্ডোতে গেলে) অটো হাইড করুন
  const displayModeQuery = window.matchMedia("(display-mode: standalone)");
  if (displayModeQuery.addEventListener) {
    displayModeQuery.addEventListener("change", (e) => {
      if (e.matches) hideInstallUI();
    });
  }

  // Android / Chrome / Edge / Desktop PWA install prompt
  window.addEventListener("beforeinstallprompt", (e) => {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }
    e.preventDefault();
    deferredPrompt = e;
    showInstallUI("এক ক্লিকে অ্যাপটি ইনস্টল করুন");
  });

  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (isStandaloneMode()) {
        hideInstallUI();
        return;
      }

      if (!deferredPrompt) {
        const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
        if (pwaStatus) {
          pwaStatus.textContent = isIOS
            ? "Safari-এর Share বাটনে ট্যাপ করে 'Add to Home Screen' দিন।"
            : "ব্রাউজার মেনু (⋮) থেকে 'Install app' বা 'Add to Home screen' দিন।";
        }
        return;
      }

      installButton.disabled = true;
      deferredPrompt.prompt();

      try {
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult.outcome === "accepted") {
          hideInstallUI();
        } else {
          installButton.disabled = false;
          if (pwaStatus) {
            pwaStatus.textContent = "ইনস্টল বাতিল হয়েছে। চাইলে আবার চেষ্টা করতে পারেন।";
          }
        }
      } catch (err) {
        installButton.disabled = false;
      } finally {
        deferredPrompt = null;
      }
    });
  }

  // ইনস্টল সম্পন্ন হলে অটোমেটিক ইনস্টল বাটন ও বার চলে যাবে
  window.addEventListener("appinstalled", () => {
    hideInstallUI();
    if (typeof showToast === "function") {
      showToast("অ্যাপটি সফলভাবে ইনস্টল হয়েছে!");
    }
  });

  // Service Worker Registration
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        const reg = await navigator.serviceWorker.register("./sw.js", {
          scope: "./"
        });

        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (!newWorker) return;

          newWorker.addEventListener("statechange", () => {
            if (
              newWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              newWorker.postMessage({ type: "SKIP_WAITING" });
              if (!isStandaloneMode() && pwaStatus) {
                pwaStatus.textContent = "নতুন আপডেট ডাউনলোড হয়েছে; পেজ রিফ্রেশ করলে চালু হবে।";
              }
            }
          });
        });

        let refreshing = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
      } catch (err) {
        console.warn("Service Worker registration failed:", err);
      }
    });
  }
})();
