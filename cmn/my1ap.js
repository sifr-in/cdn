let messaging = null;
let deferredPrompt = null;
const SW_STATE_KEY = `my1.in_sw_state`;

loadScript('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js', function () {
 loadScript('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js', function () {
  const firebaseConfig = {
   apiKey: "AIzaSyDWms1JTFHIjoC6ojArrfYdkrU8f77C8g8",
   authDomain: "my-erp-d177d.firebaseapp.com",
   projectId: "my-erp-d177d",
   messagingSenderId: "741533059847",
   appId: "1:741533059847:web:b8731dd01193d6035793a2"
  };
  firebase.initializeApp(firebaseConfig);
  if (typeof firebase !== 'undefined' && firebase.messaging && !!navigator.serviceWorker) {
   messaging = firebase.messaging();
  }
  initializePWAAfterFirebase();
 });
});

function initializePWAAfterFirebase() {
 const n_ame_of_install_modal = 'pwa_install_modal';
 const n_ame_of_progress_modal = 'pwa_progress_modal';

 function isNativeApp() {
  if (typeof window.my1IsNativeApp === 'function') {
   try { return !!window.my1IsNativeApp(); } catch (e) { }
  }
  var ua = navigator.userAgent || '';
  var bridge = !!(window.My1App || (typeof Android !== 'undefined' && Android) ||
   (window.webkit && window.webkit.messageHandlers));
  return bridge || /; wv/i.test(ua) ||
   (/iPad|iPhone|iPod/i.test(ua) && !/Safari\//i.test(ua) && !window.navigator.standalone) ||
   /^android-app:\/\//i.test(document.referrer || '');
 }

 function initPWA() {
  window.addEventListener('beforeinstallprompt', (e) => {
   e.preventDefault();
    if (isNativeApp()) return;
   deferredPrompt = e;
   if (shouldShowInstallPrompt()) {
    setTimeout(() => { createInstallPWAButton(); }, 3000);
   }
   if (typeof appData !== 'undefined' && appData != null && appData.shoInstallAppModal) {
    if (appData.shoInstallAppModal === 1) {
     if (typeof window.f_n_sho_install_modal === 'function') window.f_n_sho_install_modal();
    }
   }
  });

  window.addEventListener('appinstalled', () => {
   removeInstallPWAButton();
   const currentPermission = getNotificationPermissionStatus();
   if (currentPermission === 'granted') {
    registerServiceWorker();
   } else if (currentPermission === 'default') {
    setTimeout(() => { createNotificationPermissionButton(); }, 2000);
   } else {
    registerServiceWorker();
   }
  });

  const isPWAInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone || document.referrer.includes('android-app://');

  if (isPWAInstalled) {
   registerServiceWorker();
   const currentPermission = getNotificationPermissionStatus();
   if (currentPermission !== 'granted') {
    setTimeout(() => { createNotificationPermissionButton(); }, 2000);
   }
  } else {
   if (shouldShowInstallPrompt()) {
    setTimeout(() => { createInstallPWAButton(); }, 3000);
   }
   setTimeout(() => { createNotificationPermissionButton(); }, 2000);
  }
 }

 function createInstallPWAButton() {
  if (!shouldShowInstallPrompt()) return;
  const isPWAInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  if (isPWAInstalled) return;
  if (document.getElementById('install-pwa-btn-container')) return;

  const btnContainer = document.createElement('div');
  btnContainer.className = 'd-flex align-items-center shadow';
  btnContainer.style.position = 'fixed';
  btnContainer.style.bottom = '80px';
  btnContainer.style.right = '20px';
  btnContainer.style.zIndex = '10000';
  btnContainer.style.backgroundColor = 'white';
  btnContainer.style.padding = '8px 12px';
  btnContainer.style.borderRadius = '20px';
  btnContainer.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
  btnContainer.style.cursor = 'grab';
  btnContainer.style.userSelect = 'none';
  btnContainer.style.touchAction = 'none';
  btnContainer.id = 'install-pwa-btn-container';

  if (typeof makeDraggable === 'function') makeDraggable(btnContainer);

  const installBtn = document.createElement('button');
  installBtn.className = 'btn btn-outline-success btn-sm';
  installBtn.innerHTML = '<i class="fas fa-download me-1"></i> Install App';
  installBtn.style.fontSize = '12px';
  installBtn.style.marginRight = '8px';
  installBtn.style.cursor = 'pointer';
  installBtn.style.pointerEvents = 'auto';

  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn-close btn-close-sm';
  closeBtn.style.fontSize = '10px';
  closeBtn.title = 'Dismiss for 7 days';
  closeBtn.style.pointerEvents = 'auto';

  btnContainer.appendChild(installBtn);
  btnContainer.appendChild(closeBtn);

  installBtn.addEventListener('click', (e) => {
   e.stopPropagation();
   if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
     if (choiceResult.outcome === 'accepted') {
      showToast('App installation started!', { type: 'success' });
      removeInstallPWAButton();
     }
     deferredPrompt = null;
    });
   } else {
    if (typeof window.f_n_sho_install_modal === 'function') window.f_n_sho_install_modal(1);
   }
  });

  closeBtn.addEventListener('click', (e) => {
   e.stopPropagation();
   setInstallPromptDismissed();
   removeInstallPWAButton();
  });

  document.body.appendChild(btnContainer);
  setTimeout(() => { removeInstallPWAButton(); }, 30000);
 }

 function removeInstallPWAButton() {
  const btnContainer = document.getElementById('install-pwa-btn-container');
  if (btnContainer) btnContainer.remove();
 }

 function shouldShowInstallPrompt() {
  if (isNativeApp()) return false;
  const dontAskPermanent = localStorage.getItem(`${my1uzr.worknOnPg}_dont_ask_install`);
  if (dontAskPermanent === 'true') return false;
  const dismissedUntil = localStorage.getItem(`${my1uzr.worknOnPg}_install_dismissed_until`);
  if (dismissedUntil) {
   const now = new Date().getTime();
   if (now < parseInt(dismissedUntil)) return false;
   localStorage.removeItem(`${my1uzr.worknOnPg}_install_dismissed_until`);
  }
  return true;
 }

 function setInstallPromptDismissed() {
  const sevenDaysFromNow = new Date().getTime() + (7 * 24 * 60 * 60 * 1000);
  localStorage.setItem(`${my1uzr.worknOnPg}_install_dismissed_until`, sevenDaysFromNow.toString());
 }

 function setInstallDontAskAgain() {
  localStorage.setItem(`${my1uzr.worknOnPg}_dont_ask_install`, 'true');
  removeInstallPWAButton();
 }

 window.f_n_sho_install_modal = function (showBoxForcefully = 0) {
  if (isNativeApp()) return;
  if (showBoxForcefully === 0) {
   const dontShowAgain = localStorage.getItem(`${my1uzr.worknOnPg}_dont_ask_install`);
   if (dontShowAgain === 'true' && appData != null && appData.shoDontShoInstallPWAAgain !== 0) return;
  }
  const modalId = n_ame_of_install_modal;
  if (document.getElementById(modalId)) return;
  const { contentElement, modalInstance } = create_modal_dynamically(modalId);
  contentElement.innerHTML = `
    <div class="modal-header">
      <h5 class="modal-title">${(appData && appData.msgToShoOnTtlInstallApp) || 'Install this app for better experience'}</h5>
      <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
    </div>
    <div class="modal-body text-center">
      <i class="fas fa-mobile-alt fa-3x text-primary mb-3"></i>
      <p class="mb-3">Install our app for a faster, more reliable experience with offline access.</p>
      <div class="dismiss-options">
        <div class="form-check text-start mb-2">
          <input class="form-check-input" type="checkbox" id="${modalId}_dont_show_week">
          <label class="form-check-label" for="${modalId}_dont_show_week">Don't ask for a week</label>
        </div>
        <div class="form-check text-start">
          <input class="form-check-input" type="checkbox" id="${modalId}_dont_show_ever">
          <label class="form-check-label" for="${modalId}_dont_show_ever">Don't ask again</label>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Not Now</button>
      <button type="button" class="btn btn-primary" id="install-pwa-btn">Install</button>
    </div>
  `;
  document.getElementById('install-pwa-btn').addEventListener('click', () => {
   if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
     if (choiceResult.outcome === 'accepted') {
      showToast('App installation started!', { type: 'success' });
     }
     deferredPrompt = null;
    });
   }
   modalInstance.hide();
  });
  const dontShowWeekCheckbox = document.getElementById(`${modalId}_dont_show_week`);
  const dontShowEverCheckbox = document.getElementById(`${modalId}_dont_show_ever`);
  dontShowWeekCheckbox.addEventListener('change', (e) => {
   if (e.target.checked) { setInstallPromptDismissed(); dontShowEverCheckbox.checked = false; }
  });
  dontShowEverCheckbox.addEventListener('change', (e) => {
   if (e.target.checked) { setInstallDontAskAgain(); dontShowWeekCheckbox.checked = false; }
  });
  const installModalEl = document.getElementById(modalId);
  if (installModalEl) {
   installModalEl.addEventListener('hidden.bs.modal', () => {
    if (dontShowWeekCheckbox.checked) setInstallPromptDismissed();
    if (dontShowEverCheckbox.checked) setInstallDontAskAgain();
   });
  }
  modalInstance.show();
 };

 function createNotificationPermissionButton() {
  if (!shouldShowNotificationPrompt()) return;
  const currentPermission = getNotificationPermissionStatus();
  if (currentPermission === 'default' || currentPermission === 'denied') {
   const btnContainer = document.createElement('div');
   btnContainer.className = 'd-flex align-items-center shadow';
   btnContainer.style.position = 'fixed';
   btnContainer.style.bottom = '20px';
   btnContainer.style.right = '20px';
   btnContainer.style.zIndex = '10000';
   btnContainer.style.backgroundColor = 'white';
   btnContainer.style.padding = '8px 12px';
   btnContainer.style.borderRadius = '20px';
   btnContainer.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
   btnContainer.style.cursor = 'grab';
   btnContainer.style.userSelect = 'none';
   btnContainer.style.touchAction = 'none';
   btnContainer.id = 'notification-permission-btn-container';

   if (typeof makeDraggable === 'function') makeDraggable(btnContainer);

   const permissionBtn = document.createElement('button');
   permissionBtn.className = currentPermission === 'denied' ? 'btn btn-outline-danger btn-sm' : 'btn btn-outline-primary btn-sm';
   permissionBtn.innerHTML = currentPermission === 'denied'
    ? '<i class="fas fa-bell-slash me-1"></i> Notifications Blocked'
    : '<i class="fas fa-bell me-1"></i> Enable Notifications';
   permissionBtn.style.fontSize = '12px';
   permissionBtn.style.marginRight = '8px';
   permissionBtn.style.cursor = 'pointer';
   permissionBtn.style.pointerEvents = 'auto';

   const closeBtn = document.createElement('button');
   closeBtn.className = 'btn-close btn-close-sm';
   closeBtn.style.fontSize = '10px';
   closeBtn.title = 'Dismiss for 7 days';
   closeBtn.style.pointerEvents = 'auto';

   btnContainer.appendChild(permissionBtn);
   btnContainer.appendChild(closeBtn);

   permissionBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentPermission === 'denied') {
     showBrowserPermissionGuide();
    } else {
     askNotificationPermission().then(result => {
      if (result === 'granted') btnContainer.remove();
     });
    }
   });

   closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setNotificationPromptDismissed();
    btnContainer.remove();
   });

   document.body.appendChild(btnContainer);
   setTimeout(() => { if (document.body.contains(btnContainer)) btnContainer.remove(); }, 30000);
  }
 }

 function shouldShowNotificationPrompt() {
  if (isNativeApp()) return false;
  const dismissedUntil = localStorage.getItem(`${my1uzr.worknOnPg}_notification_dismissed_until`);
  if (dismissedUntil) {
   const now = new Date().getTime();
   if (now < parseInt(dismissedUntil)) return false;
   localStorage.removeItem(`${my1uzr.worknOnPg}_notification_dismissed_until`);
  }
  const dontAskPermanent = localStorage.getItem(`${my1uzr.worknOnPg}_dont_ask_notifications`);
  if (dontAskPermanent === 'true') return false;
  return true;
 }

 function setNotificationPromptDismissed() {
  const sevenDaysFromNow = new Date().getTime() + (7 * 24 * 60 * 60 * 1000);
  localStorage.setItem(`${my1uzr.worknOnPg}_notification_dismissed_until`, sevenDaysFromNow.toString());
 }

 function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
   const swUrl = 'https://my1.in/my1sw.js';
   const scope = `${window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1)}`;
   const loader = createDynamicLoader('Wait Restarting', 5);
   let registrationCompleted = false;
   let loaderTimeout = null;

   loaderTimeout = setTimeout(() => {
    if (!registrationCompleted) {
     loader.updateCountdown(0);
     const messageElement = loader.querySelector('.my1_loader_message');
     if (messageElement) messageElement.textContent = 'Still working, please wait...';
    }
   }, 5000);

   navigator.serviceWorker.register(swUrl, { scope })
    .then(registration => {
     registrationCompleted = true;
     if (loaderTimeout) clearTimeout(loaderTimeout);
     const isNewInstall = !localStorage.getItem(SW_STATE_KEY);
     if (isNewInstall) localStorage.setItem(SW_STATE_KEY, 'installed');

     navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (window.__my1CtrlReloading) return;
      window.__my1CtrlReloading = true;
      const safeReload = () => window.location.reload();
      if (document.visibilityState === 'visible') {
       safeReload();
      } else {
       document.addEventListener('visibilitychange', function onVisible() {
        if (document.visibilityState === 'visible') {
         document.removeEventListener('visibilitychange', onVisible);
         safeReload();
        }
       });
      }
     });

     if (!navigator.serviceWorker.controller) {
      return new Promise(resolve => {
       if (registration.installing) {
        registration.installing.addEventListener('statechange', () => {
         if (registration.installing && registration.installing.state === 'activated') resolve(registration);
        });
       } else if (registration.waiting) {
        registration.waiting.addEventListener('statechange', () => {
         if (registration.waiting && registration.waiting.state === 'activated') resolve(registration);
        });
       } else {
        resolve(registration);
       }
      });
     }
     return registration;
    })
    .then(registration => {
     setTimeout(() => {
      loader.removeLoader();
      if ('serviceWorker' in navigator) {
       navigator.serviceWorker.ready.then((registration) => { checkAndSubscribe(registration); });
      }
      const currentPermission = getNotificationPermissionStatus();
      const isPWAInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
      if (isPWAInstalled) {
       if (currentPermission !== 'granted') {
        setTimeout(() => { createNotificationPermissionButton(); }, 2000);
       }
      } else {
       if (!chkWhetherNotiAllowed(0)) {
        showToast("Enable notifications for better experience", { type: 'info', duration: 2000 });
       }
      }
      if (!navigator.serviceWorker.controller && !sessionStorage.getItem('my1_sw_first_install_reload')) {
       sessionStorage.setItem('my1_sw_first_install_reload', '1');
       setTimeout(() => {
        const safeReload = () => window.location.reload();
        if (document.visibilityState === 'visible') {
         safeReload();
        } else {
         document.addEventListener('visibilitychange', function onVisible() {
          if (document.visibilityState === 'visible') {
           document.removeEventListener('visibilitychange', onVisible);
           safeReload();
          }
         });
        }
       }, 1000);
      }
     }, 1000);
    })
    .catch(error => {
     registrationCompleted = true;
     if (loaderTimeout) clearTimeout(loaderTimeout);
     const messageElement = loader.querySelector('.my1_loader_message');
     if (messageElement) {
      messageElement.innerHTML = 'Configuring<br>App';
      messageElement.style.color = '#ff6b6b';
     }
     setTimeout(() => { loader.removeLoader(); }, 3000);
    });
  }
 }

 function checkCacheVersion() {
  if (!my1uzr.worknOnPg || typeof cacheVersion === 'undefined') return;
  const cacheLocalVersion = localStorage.getItem(`${my1uzr.worknOnPg}_version`) || 0;
  if (cacheVersion > cacheLocalVersion) {
   if (cacheStrategy === 1) {
    sendCacheUpgradeMessage();
   } else {
    showToast('New data available. Please update the app.', { type: 'info' });
   }
  }
 }

 function sendCacheUpgradeMessage() {
  let cacheUrls = [];
  if (appData != null && appData.cach) cacheUrls = cacheUrls.concat(appData.cach);
  if (typeof my1uzr !== 'undefined' && my1uzr && my1uzr.worknOnPg && window[my1uzr.worknOnPg] && window[my1uzr.worknOnPg].csh && Array.isArray(window[my1uzr.worknOnPg].csh)) {
   const cshUrls = window[my1uzr.worknOnPg].csh.map(item => item.u).filter(url => url);
   cacheUrls = cacheUrls.concat(cshUrls);
  }
  cacheUrls = [...new Set(cacheUrls)];
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller && cacheUrls.length > 0) {
   const cshPathNm = my1uzr && my1uzr.worknOnPg ? my1uzr.worknOnPg : '';
   navigator.serviceWorker.controller.postMessage({
    type: 'upgrade', cacheStrategy: cacheStrategy, cshPathNm: cshPathNm, cacheUrls: cacheUrls
   });
   if (appData != null && appData.shoCachInProgressModal === 1 && cacheUrls.length > 0) {
    const listener = (event) => {
     if (event.data.type === 'cacheComplete' && event.data.allAlreadyCached) {
      navigator.serviceWorker.removeEventListener('message', listener);
     } else if (event.data.type === 'progress') {
      navigator.serviceWorker.removeEventListener('message', listener);
      f_n_sho_progress_modal(cacheUrls.length);
     }
    };
    navigator.serviceWorker.addEventListener('message', listener);
   }
  } else if (cacheUrls.length === 0) {
   showToast("Cache list not found.", { type: 'warning' });
  }
 }

 function f_n_sho_progress_modal(totalFiles, maxTries = 3) {
  const modalId = n_ame_of_progress_modal;
  if (document.getElementById(modalId)) return;
  const { contentElement, modalInstance } = create_modal_dynamically(modalId);
  contentElement.innerHTML = `
    <div class="modal-header">
      <h5 class="modal-title">${appData.ttlCachInProgressModal || 'Caching Required Files'}</h5>
      <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
    </div>
    <div class="modal-body">
      <div class="text-center mb-3">
        <div class="spinner-border text-primary mb-2" role="status"><span class="visually-hidden">Loading...</span></div>
        <p id="${modalId}_text" class="mb-3">Total files to cache: ${totalFiles}</p>
      </div>
      <div class="progress mb-3" style="height: 20px;">
        <div id="${modalId}_fill" class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar" style="width: 0%" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
      </div>
      <div class="cache-details">
        <h6 class="mb-2">Cache Progress:</h6>
        <div id="${modalId}_details" class="border rounded p-2" style="max-height: 200px; overflow-y: auto; background-color: #f8f9fa;"></div>
      </div>
    </div>
    <div class="modal-footer" id="${modalId}_buttons" style="display: none;">
      <button type="button" class="btn btn-success" style="display: none;">OK</button>
      <button type="button" class="btn btn-warning" style="display: none;">Try Again</button>
    </div>
  `;
  const progressText = document.getElementById(`${modalId}_text`);
  const progressFill = document.getElementById(`${modalId}_fill`);
  const progressDetails = document.getElementById(`${modalId}_details`);
  const buttonsContainer = document.getElementById(`${modalId}_buttons`);
  const okButton = buttonsContainer.querySelector('.btn-success');
  const tryAgainButton = buttonsContainer.querySelector('.btn-warning');
  okButton.addEventListener('click', () => modalInstance.hide());
  tryAgainButton.addEventListener('click', () => { tryAgainButton.style.display = 'none'; sendCacheUpgradeMessage(); });
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
   const messageHandler = (event) => {
    if (event.data.type === 'progress') {
     updateProgressModal(event.data, maxTries);
    } else if (event.data.type === 'cacheComplete') {
     if (!event.data.allAlreadyCached) showCompletion(event.data);
     navigator.serviceWorker.removeEventListener('message', messageHandler);
    } else if (event.data.type === 'playSound') {
     playNotificationSound(event.data.url);
    }
   };
   navigator.serviceWorker.addEventListener('message', messageHandler);
  }
  function updateProgressModal(data, maxTries) {
   if (progressText && progressFill && progressDetails) {
    const percent = Math.round((data.current / data.total) * 100);
    progressText.textContent = `Caching files: ${data.current}/${data.total} (${percent}%)`;
    progressFill.style.width = `${percent}%`;
    progressFill.setAttribute('aria-valuenow', percent);
    progressFill.textContent = `${percent}%`;
    const existingEntry = document.querySelector(`[data-url="${data.url}"]`);
    const urlProgress = existingEntry || document.createElement('div');
    if (!existingEntry) {
     urlProgress.dataset.url = data.url;
     urlProgress.className = `url-progress alert ${data.success ? 'alert-success' : data.attempt < maxTries ? 'alert-warning' : 'alert-danger'} py-1 px-2 mb-1 small`;
     progressDetails.appendChild(urlProgress);
    }
    let statusIcon = data.success ? '✅' : data.attempt < maxTries ? '🔄' : '❌';
    let statusText = data.success ? 'Cached successfully' : data.attempt < maxTries ? `Attempt ${data.attempt}/${maxTries}` : `Failed after ${maxTries} attempts${data.error ? ': ' + data.error : ''}`;
    urlProgress.innerHTML = `<strong>${data.url}:</strong> ${statusIcon} ${statusText}`;
    urlProgress.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
   }
  }
  function showCompletion(data) {
   if (buttonsContainer) {
    buttonsContainer.style.display = 'block';
    if (data.success) {
     okButton.style.display = 'inline-block';
     tryAgainButton.style.display = 'none';
     progressText.innerHTML = `<span class="text-success">✅ All ${data.successfulCount} files cached successfully!</span>`;
     progressFill.className = 'progress-bar bg-success';
    } else {
     okButton.style.display = 'inline-block';
     tryAgainButton.style.display = 'inline-block';
     progressText.innerHTML = `<span class="text-warning">⚠️ ${data.successfulCount}/${data.totalCount} files cached successfully.</span>`;
     progressFill.className = 'progress-bar bg-warning';
    }
   }
  }
  modalInstance.show();
 }

 function askNotificationPermission() {
  return new Promise((resolve) => {
   if (!("Notification" in window)) { resolve('unsupported'); return; }
   const currentPermission = Notification.permission;
   if (currentPermission === "granted") { resolve('granted'); return; }
   if (currentPermission === "denied") { showBrowserPermissionGuide(); resolve('denied'); return; }
   Notification.requestPermission().then(permission => {
    if (permission === "granted") {
     showToast('Notifications enabled successfully!', { type: 'success', duration: 3000 });
     if (typeof firebase !== 'undefined' && firebase.messaging) initFirebaseMessaging();
     resolve('granted');
    } else {
     showToast('Notifications not enabled', { type: 'info', duration: 3000 });
     resolve('denied');
    }
   }).catch(error => {
    showToast('Error enabling notifications', { type: 'error', duration: 3000 });
    resolve('denied');
   });
  });
 }

 function askNotificationPermissionDirect() {
  return new Promise((resolve) => {
   if (!("Notification" in window)) { resolve('unsupported'); return; }
   Notification.requestPermission().then(permission => { resolve(permission); });
  });
 }

 function showBrowserPermissionGuide() {
  const { contentElement, modalInstance } = create_modal_dynamically('browser-permission-guide');
  contentElement.innerHTML = `
        <div class="modal-header">
            <h5 class="modal-title">Enable Notifications in Browser</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">
            <div class="alert alert-info"><i class="fas fa-info-circle me-2"></i>Notifications are currently blocked by your browser.</div>
            <p>To enable notifications:</p>
            <ol>
                <li>Click the lock icon (🔒) in your browser's address bar</li>
                <li>Find "Notifications" in the site settings</li>
                <li>Change the setting to "Allow"</li>
                <li>Refresh this page</li>
            </ol>
            <p class="text-muted small"><i class="fas fa-lightbulb"></i>Notifications work best when the app is installed.</p>
        </div>
        <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Later</button>
            <button type="button" class="btn btn-primary" id="refresh-after-enable">Check Again</button>
        </div>
    `;
  document.getElementById('refresh-after-enable').addEventListener('click', () => {
   modalInstance.hide();
   const status = getNotificationPermissionStatus();
   if (status === 'granted') {
    showToast('Notifications enabled successfully!', { type: 'success', duration: 3000 });
    if (typeof firebase !== 'undefined' && firebase.messaging) initFirebaseMessaging();
   } else if (status === 'denied') {
    showToast('Notifications are still blocked. Change the browser site setting to "Allow".', { type: 'warning', duration: 4000 });
   } else {
    showToast('Notifications are not enabled yet.', { type: 'info', duration: 3000 });
   }
  });
  modalInstance.show();
 }

 function chkWhetherNotiAllowed(showAlert = 0) {
  if (!("Notification" in window)) {
   if (showAlert === 1) showToast('This browser does not support notifications', { type: 'error' });
   return false;
  }
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") {
   if (showAlert === 1) {
    const dontAskKey = `${my1uzr.worknOnPg}_dont_ask_notifications`;
    const dontAsk = localStorage.getItem(dontAskKey);
    if (dontAsk !== 'true') showBrowserPermissionGuide();
   }
   return false;
  }
  return false;
 }

 function getNotificationPermissionStatus() {
  if (!("Notification" in window)) return 'unsupported';
  return Notification.permission;
 }

 function showNotificationStatus() {
  const status = getNotificationPermissionStatus();
  const statusMessages = {
   'granted': { message: 'Notifications are enabled', type: 'success' },
   'denied': { message: 'Notifications are blocked', type: 'warning' },
   'default': { message: 'Notification permission not decided', type: 'info' },
   'unsupported': { message: 'Browser does not support notifications', type: 'warning' }
  };
  const statusInfo = statusMessages[status] || { message: 'Unknown status', type: 'info' };
  showToast(statusInfo.message, { type: statusInfo.type });
  return status;
 }

 let fcmForegroundBound = false;
 let swRegistrationRef = null;
 let latestFcmToken = '';
 let subCheckInFlight = false;
 let subCheckQueued = false;
 let subRetryTimer = null;
 let subRetryDelay = 15000;

 function getSubscriptionIdentity() {
  try {
   if (typeof my1uzr === 'undefined' || !my1uzr) return '';
   if (my1uzr.mo == null || my1uzr.mo === '' || my1uzr.mc == null || my1uzr.mc === '') return '';
   return String(my1uzr.mo).replace(/\./g, '_') + '_' + String(my1uzr.mc);
  } catch (e) {
   return '';
  }
 }

 function resetSubRetry() {
  subRetryDelay = 15000;
  if (subRetryTimer) {
   clearTimeout(subRetryTimer);
   subRetryTimer = null;
  }
 }

 function scheduleSubRetry() {
  if (subRetryTimer) return;
  const delay = subRetryDelay;
  subRetryDelay = Math.min(subRetryDelay * 2, 300000);
  subRetryTimer = setTimeout(() => {
   subRetryTimer = null;
   requestSubscribeCheck(true);
  }, delay);
 }

 async function subscribeToken(token) {
  const identity = getSubscriptionIdentity();
  if (!identity) return false;
  if (typeof payload0 === 'undefined' || !payload0 || !payload0.mk || payload0.mk.length <= 10) return false;

  const cacheKey = `my1uzr_fc_sub_${identity}`;
  const confirmed = localStorage.getItem(cacheKey);
  if (confirmed === token) {
   resetSubRetry();
   return true;
  }

  try {
   const subPayload = Object.assign({}, payload0, { vw: 0, fn: 24, x1: token });
   const response = await fetch("https://my1.in/2/9.php", {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subPayload)
   });
   let r67esponse = null;
   try { r67esponse = await response.json(); } catch (e) { r67esponse = null; }
   if (r67esponse && r67esponse.su === 1 && (r67esponse.sub === 1 || r67esponse.sub === true)) {
    localStorage.setItem(cacheKey, token);
    try { localStorage.removeItem('my1uzr_fc_tk'); } catch (e) { }
    let objTk = { "old": confirmed, "nw": token };
    if (typeof handleFCMtokenChange === 'function') handleFCMtokenChange(objTk);
    resetSubRetry();
    return true;
   }
   if (appData != null && appData.shoAlertIfFCMSubscribeTopicFails === 1) {
    showToast(JSON.stringify(r67esponse), { type: 'error' });
   }
   scheduleSubRetry();
   return false;
  } catch (error) {
   scheduleSubRetry();
   return false;
  }
 }

 async function requestSubscribeCheck(silent) {
  if (getNotificationPermissionStatus() !== 'granted') return;
  if (!messaging) return;
  if (subCheckInFlight) {
   subCheckQueued = true;
   return;
  }
  subCheckInFlight = true;
  try {
   if (!swRegistrationRef && 'serviceWorker' in navigator) {
    try { swRegistrationRef = await navigator.serviceWorker.ready; } catch (e) { swRegistrationRef = null; }
   }
   if (!swRegistrationRef) {
    scheduleSubRetry();
    return;
   }
   let token = '';
   try {
    token = await messaging.getToken({
     vapidKey: 'BPBypkaldaC5YUIKvT39jV6GQteK_0erL9OeW7cygdR_vRYT5aXgxpfR1JcMkYFISYdgYEPcQDNHM4vwP9ln_Cc',
     serviceWorkerRegistration: swRegistrationRef
    });
   } catch (err) {
    if (!silent) showToast('Failed to setup notifications', { type: 'error' });
    if (latestFcmToken) token = latestFcmToken;
    else { scheduleSubRetry(); return; }
   }
   if (!token) {
    scheduleSubRetry();
    return;
   }
   latestFcmToken = token;
   await subscribeToken(token);
  } finally {
   subCheckInFlight = false;
   if (subCheckQueued) {
    subCheckQueued = false;
    setTimeout(() => { requestSubscribeCheck(true); }, 0);
   }
  }
 }

 function initFirebaseMessaging() {
  if (!messaging && typeof firebase !== 'undefined' && firebase.messaging && !!navigator.serviceWorker) {
   messaging = firebase.messaging();
  }
  if (messaging) {
   if (!fcmForegroundBound) {
    fcmForegroundBound = true;
    messaging.onMessage((payload) => {
     if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'foregroundMessage', payload: payload });
      return;
     }
     // No active SW controller yet: process the foreground payload in-page so
     // local IndexedDB still receives the row.
     if (typeof dbDexieManager !== 'undefined' && typeof dbDexieManager.processNotificationPayload === 'function') {
      dbDexieManager.processNotificationPayload(payload).then(function (result) {
       if (typeof handleFCMpayloadByfn === 'function') handleFCMpayloadByfn(payload);
       return result;
      }).catch(function (error) {
       console.error('Error processing foreground notification:', error);
      });
     }
    });
   }
   if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then((registration) => {
     swRegistrationRef = registration;
     requestSubscribeCheck(true);
    }).catch(() => {});
   } else {
    requestSubscribeCheck(true);
   }
  }
 }

 function checkAndSubscribe(registration) {
  if (registration) swRegistrationRef = registration;
  const currentPermission = getNotificationPermissionStatus();
  if (currentPermission !== 'granted') {
   if (currentPermission === 'denied') showToast("Notifications are blocked. Enable them for app functionality.", { type: 'error' });
   return;
  }
  requestSubscribeCheck(false);
 }

 async function init() {
  try {
   registerServiceWorker();
   initPWA();
   initFirebaseMessaging();
   window.my1TriggerFcmSubscribe = function () {
    resetSubRetry();
    requestSubscribeCheck(true);
   };
   if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
     if (document.visibilityState === 'visible') requestSubscribeCheck(true);
    });
   }
   if (typeof window !== 'undefined') {
    window.addEventListener('focus', function () { requestSubscribeCheck(true); });
    window.addEventListener('online', function () { requestSubscribeCheck(true); });
   }
  } catch (error) {
   showToast(`Initialization error: ${error.message}`, { type: 'error' });
  }
 }

 init();
}