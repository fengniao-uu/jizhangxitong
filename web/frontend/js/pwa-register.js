// iOS Safari PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        console.log('[PWA] Service Worker registered:', reg.scope);
        // Check for updates every 30s
        setInterval(() => {
          reg.updateDetection && reg.updateDetection();
          navigator.serviceWorker.ready.then((swReg) => {
            swReg.installing || swReg.waiting 
              ? console.log('[PWA] New version available')
              : null;
          });
        }, 30000);
      })
      .catch((err) => {
        console.warn('[PWA] Service Worker registration failed:', err);
      });
  });
}
// Auto-detect SW updates and prompt reload
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then((reg) => {
    reg.addEventListener('updatefound', () => {
      const newSW = reg.installing;
      if (!newSW) return;
      newSW.addEventListener('statechange', () => {
        if (newSW.state === 'activated' && navigator.serviceWorker.controller) {
          if (confirm('系统已更新，是否立即刷新？')) location.reload();
        }
      });
    });
  });
}
