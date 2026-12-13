// Registers the service worker and shows a banner when a new version is waiting.
(function () {
  if (!('serviceWorker' in navigator)) return;
  // A service worker needs a secure context: HTTPS or localhost.
  if (!window.isSecureContext) {
    console.warn('Service Worker недоступен: страница открыта не по HTTPS');
    return;
  }

  const banner = document.getElementById('update-banner');
  const button = document.getElementById('update-btn');

  function showUpdate(worker) {
    banner.hidden = false;
    button.onclick = () => worker.postMessage({ type: 'SKIP_WAITING' });
  }

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      console.log('Service Worker зарегистрирован, scope:', reg.scope);

      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker);
        });
      });
      // Check for a new sw.js every time the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update();
      });
    } catch (err) {
      console.error('Ошибка регистрации Service Worker:', err);
    }
  });

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
})();
