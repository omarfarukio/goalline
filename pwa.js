'use strict';

/* GoalLine — make the site installable as an app on phones and desktops. */

(() => {
  const btn = document.getElementById('installBtn');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferredPrompt = null;

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  if (standalone) return; // already running as an installed app

  // Chrome, Edge, Android: the browser hands us a prompt we can show from our own button.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btn.hidden = false;
  });

  // iPhone / iPad Safari has no install prompt; explain the manual steps instead.
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS) btn.hidden = false;

  btn.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      btn.hidden = true;
    } else if (isIOS) {
      toast('To install: tap <b>Share</b> then <b>Add to Home Screen</b>.');
    }
  });

  window.addEventListener('appinstalled', () => { btn.hidden = true; });
})();
