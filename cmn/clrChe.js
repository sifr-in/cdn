// clrChe.js - Clear this app's cached files with confirmation modal
// Scoped to the current project only: cached files are the URLs in the
// current csh list, the database is the exact current dbnm, and storage
// keys are the current tenant's. Other apps sharing this origin (their
// cache entries, service worker, IndexedDBs and storage) are untouched.
// Reloads with a plain window.location.reload() so no ?_cb=<timestamp>
// is appended to the page URL (cache handled manually).
(function () {
 'use strict';

 async function clearCurrentProjectCache(logMeOut) {
  var errors = [];
  var filesRemoved = 0;
  var dbName = (typeof window.dbnm !== 'undefined' && window.dbnm) ? window.dbnm : '';

  // 1. Cache API: delete only entries matching the current csh URLs.
  //    The shared "my1_in" bucket and the service worker stay in place.
  if ('caches' in window) {
   try {
    var wanted = {};
    var pg = window.my1uzr && window[window.my1uzr.worknOnPg];
    var csh = (pg && Array.isArray(pg.csh)) ? pg.csh : [];
    csh.forEach(function (it) {
     if (!it || !it.u) return;
     var abs = new URL(it.u, window.location.href).href;
     wanted[abs] = true;
     if (/\.min\.(js|css)$/i.test(abs)) wanted[abs.replace(/\.min\.(js|css)$/i, '.$1')] = true;
     else if (/\.(js|css)$/i.test(abs)) wanted[abs.replace(/\.(js|css)$/i, '.min.$1')] = true;
    });
    var cacheNames = await caches.keys();
    for (var ci = 0; ci < cacheNames.length; ci++) {
     var cache = await caches.open(cacheNames[ci]);
     var reqs = await cache.keys();
     for (var ri = 0; ri < reqs.length; ri++) {
      if (wanted[reqs[ri].url] && await cache.delete(reqs[ri])) filesRemoved++;
     }
    }
   } catch (e) { errors.push('Cache API: ' + e.message); }
  }

  // 2. IndexedDB: delete only the exact database this project is using.
  //    The shared table-schema registry (my1_in_indexedDBs) must stay - it
  //    is how the core recreates this DB on next boot; only this DB's
  //    persisted version entry is dropped.
  if (dbName && 'indexedDB' in window) {
   try {
    await new Promise(function (resolve) {
     var req = indexedDB.deleteDatabase(dbName);
     req.onsuccess = function () { resolve(); };
     req.onerror = function () { errors.push('IndexedDB: ' + req.error); resolve(); };
     req.onblocked = function () { errors.push('IndexedDB blocked (close other tabs of this app)'); resolve(); };
    });
    try {
     var verStore = JSON.parse(localStorage.getItem('my1_in_indexedDBs_ver') || '{}');
     if (verStore && Object.prototype.hasOwnProperty.call(verStore, dbName)) {
      delete verStore[dbName];
      localStorage.setItem('my1_in_indexedDBs_ver', JSON.stringify(verStore));
     }
    } catch (e) { errors.push('IndexedDB version: ' + e.message); }
   } catch (e) { errors.push('IndexedDB: ' + e.message); }
  }

  // 3. Storage: only keys of the current tenant (<tn>_...). Never clear()
  //    everything - other apps on this origin keep their data and login.
  var tn = (window.appOwner && window.appOwner.tn) ? window.appOwner.tn : '';
  var clearScoped = function (store) {
   if (!tn || !store) return;
   Object.keys(store).forEach(function (k) {
    if (k.indexOf(tn + '_') === 0) store.removeItem(k);
   });
  };
  try { clearScoped(localStorage); } catch (e) { errors.push('localStorage: ' + e.message); }
  try { clearScoped(sessionStorage); } catch (e) { errors.push('sessionStorage: ' + e.message); }

  // 4. Logout only when explicitly requested (checkbox, default off).
  if (logMeOut) {
   try { localStorage.removeItem('my1uzr'); } catch (e) { errors.push('Logout: ' + e.message); }
   window.my1uzr = null;
  }

  return { errors: errors, filesRemoved: filesRemoved, dbName: dbName, loggedOut: !!logMeOut };
 }

 window.showClearCacheModal = function () {
  if (typeof create_modal_dynamically !== 'function') {
   if (typeof showToast === 'function') showToast('Modal system not available', { type: 'error', duration: 2000 });
   return;
  }

  var modalId = 'clearCacheModal_' + Date.now();
  var modalResult = create_modal_dynamically(modalId);
  if (!modalResult) {
   if (typeof showToast === 'function') showToast('Failed to create modal', { type: 'error', duration: 2000 });
   return;
  }

  var contentElement = modalResult.contentElement;
  var modalInstance = modalResult.modalInstance;
  var modalElement = modalResult.modalElement;

  var md = modalElement ? modalElement.querySelector('.modal-dialog') : null;
  if (md) {
   md.classList.remove('modal-dialog-centered');
   md.style.marginTop = '16.5vh';
   md.style.maxWidth = '420px';
  }

  contentElement.innerHTML =
   '<div class="p-4 text-center">' +
   '<div class="mb-3"><i class="fas fa-broom text-warning fs-1"></i></div>' +
   '<h5 class="text-dark mb-2">Clear Cache Memory</h5>' +
   '<p class="text-muted mb-3">This clears only the cached files of the current app (its csh list), its current database, and its own storage keys. Other apps on this site are not affected. Your login stays active unless you tick below.</p>' +
   '<div class="form-check text-start d-inline-block mb-3">' +
   '<input class="form-check-input" type="checkbox" id="logMeOut_' + modalId + '">' +
   '<label class="form-check-label" for="logMeOut_' + modalId + '">Log me out</label>' +
   '</div>' +
   '<div class="d-flex justify-content-center gap-2">' +
   '<button class="btn btn-secondary btn-sm" id="cancelClearCacheBtn_' + modalId + '">Cancel</button>' +
   '<button class="btn btn-danger btn-sm" id="confirmClearCacheBtn_' + modalId + '"><i class="fas fa-trash me-1"></i>Clear Cache</button>' +
   '</div></div>';

  contentElement.querySelector('#cancelClearCacheBtn_' + modalId).addEventListener('click', function () {
   modalInstance.hide();
  });

  contentElement.querySelector('#confirmClearCacheBtn_' + modalId).addEventListener('click', async function () {
   var btn = this;
   btn.disabled = true;
   btn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Clearing...';

   var logOutEl = contentElement.querySelector('#logMeOut_' + modalId);
   var logMeOut = !!(logOutEl && logOutEl.checked);
   var result = await clearCurrentProjectCache(logMeOut);

   modalInstance.hide();

   if (result.errors.length > 0) {
    if (typeof showToast === 'function') showToast('Cleared with some errors: ' + result.errors.join(', '), { type: 'warning', duration: 4000 });
   } else if (typeof showToast === 'function') {
    showToast('Cleared ' + result.filesRemoved + ' cached file(s)' + (result.dbName ? ' and the current database.' : '.') + (result.loggedOut ? ' You will need to log in again.' : ' Your login stays active.'), { type: 'success', duration: 3000 });
   }

   // Plain reload - keeps the current URL unchanged, no ?_cb=<timestamp>.
   setTimeout(function () {
    window.location.reload();
   }, 1000);
  });

  modalInstance.show();
 };

})();
