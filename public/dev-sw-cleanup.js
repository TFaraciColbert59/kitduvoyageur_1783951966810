(function () {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .getRegistrations()
    .then(function (regs) {
      var appRegs = regs.filter(function (r) {
        var url =
          (r.active && r.active.scriptURL) ||
          (r.waiting && r.waiting.scriptURL) ||
          (r.installing && r.installing.scriptURL) ||
          '';
        return url.indexOf('/sw.js') !== -1;
      });
      return Promise.all(appRegs.map(function (r) { return r.unregister(); }));
    })
    .then(function (results) {
      var didUnregister = results.some(Boolean);
      var reloadOnce = function () {
        if (!didUnregister) return;
        try {
          if (window.sessionStorage.getItem('lkdv.devSwCleanupReload') === '1') return;
          window.sessionStorage.setItem('lkdv.devSwCleanupReload', '1');
        } catch (e) {}
        window.location.reload();
      };
      if (window.caches && caches.keys) {
        return caches
          .keys()
          .then(function (keys) {
            return Promise.all(
              keys
                .filter(function (k) { return k.indexOf('lkdv-static-') === 0; })
                .map(function (k) { return caches.delete(k); })
            );
          })
          .then(reloadOnce);
      }
      reloadOnce();
    })
    .catch(function () {});
})();
