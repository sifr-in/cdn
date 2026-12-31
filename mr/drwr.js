// Global variables to track drawer state
let currentDrawer = null;
let drawerInstance = null;

function getDrawerUser() {
 try {
  const my1uzr1 = JSON.parse(localStorage.getItem("my1uzr"));
  if (my1uzr1 && typeof my1uzr1 === 'object') return my1uzr1;
 } catch (e) { }
 return {};
}

function fmtDrawerMobile(mo) {
 const s = String(mo == null ? '' : mo).trim();
 if (!s) return '';
 if (s.charAt(0) === '+') return s;
 const d = s.replace(/\D/g, '');
 if (d.length === 12 && d.slice(0, 2) === '91') return '+91 ' + d.slice(2);
 if (d.length === 10) return '+91 ' + d;
 return s;
}

function getSelfProfile() {
 try {
  if (typeof myEinMR !== 'undefined' && myEinMR && myEinMR.a) return myEinMR;
  const tn = window.appOwner && window.appOwner.tn;
  const s = tn ? localStorage.getItem(tn + "_myEinMR") : null;
  if (s && s !== "undefined" && s !== "null") {
   const o = JSON.parse(s);
   if (o && o.a) return o;
  }
 } catch (e) { }
 return null;
}

function getDrawerImageUrl() {
 try {
  const u = getSelfProfile()?.u ?? null;
  if (!u) return null;
  if (typeof window.mrResolveProfileImages === 'function') {
   const imgs = window.mrResolveProfileImages(u);
   return imgs.thumbnail || null;
  }
  const parsed = typeof u === 'string' ? JSON.parse(u) : u;
  return parsed?.a || null;
 } catch { return null; }
}

function showDrawer(menuItems = [], title = 'Menu', position = 'left') {
 // Check if drawer already exists
 const existingDrawer = document.getElementById('mobileDrawer');
 const existingBackdrop = document.getElementById('drawerBackdrop');

 // If drawer exists, just show it
 if (existingDrawer && drawerInstance) {
  // Update profile data if needed
  updateProfileData(existingDrawer);

  // Open drawer
  drawerInstance.open();
  return drawerInstance;
 }

 // Get profile data from window object
 const defaultUrl = 'https://cdn-icons-png.freepik.com/512/13470/13470397.png?ga=GA1.1.943033089.1762783218';
 const profileImageUrl = getDrawerImageUrl();
 const u1 = getDrawerUser();
 const userName = u1.mn || 'User Number';
 const mobileNumber = fmtDrawerMobile(u1.mo) || 'Not provided';

 // Create drawer backdrop
 const backdrop = document.createElement('div');
 backdrop.id = 'drawerBackdrop';
 backdrop.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.5);
        opacity: 0;
        transition: opacity 0.3s ease;
        display: none;
    `;

 // Create drawer container
 const drawer = document.createElement('div');
 drawer.id = 'mobileDrawer';
 drawer.style.cssText = `
        position: fixed;
        top: var(--mr-drawer-top, 0px);
        ${position === 'left' ? 'left: -100%;' : 'right: -100%;'}
        width: 85%;
        max-width: 320px;
        height: var(--mr-drawer-height, 100%);
        background: linear-gradient(135deg, var(--surface) 0%, var(--gold-pale) 100%);
        overflow-y: auto;
        overscroll-behavior: contain;
        transition: ${position === 'left' ? 'left' : 'right'} 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
        box-shadow: 4px 0 25px rgba(78, 12, 35, 0.2);
        display: flex;
        flex-direction: column;
        display: none;
    `;

 // Keep the drawer's top edge below the fixed title bar while it is visible,
 // and let it use the full viewport when the title bar is hidden on scroll.
 function syncDrawerTop() {
  const nav = document.getElementById('mr-navbar');
  let offset = 0;
  if (nav && !nav.classList.contains('nav-hidden')) {
   const h = nav.getBoundingClientRect().height;
   if (h > 0) offset = Math.round(h);
  }
  drawer.style.setProperty('--mr-drawer-top', offset + 'px');
  drawer.style.setProperty('--mr-drawer-height', offset > 0 ? 'calc(100% - ' + offset + 'px)' : '100%');
 }
 const navEl = document.getElementById('mr-navbar');
 let navClassObserver = null;
 if (navEl && typeof MutationObserver === 'function') {
  navClassObserver = new MutationObserver(syncDrawerTop);
  navClassObserver.observe(navEl, { attributes: true, attributeFilter: ['class', 'style'] });
 }
 window.addEventListener('resize', syncDrawerTop);
 window.addEventListener('orientationchange', syncDrawerTop);

 // Ask core for the next layer so the drawer stacks above current overlays.
 if (typeof window.my1NextLayer === "function") {
  const z = window.my1NextLayer();
  backdrop.style.zIndex = String(z);
  drawer.style.zIndex = String(z + 1);
 }

 // Create drawer header with gradient
 const drawerHeader = document.createElement('div');
 drawerHeader.style.cssText = `
        padding: 25px 20px 20px;
        background: linear-gradient(135deg, var(--primary-color), var(--primary-dark));
        color: var(--text-on-primary);
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
    `;

 // Create header content with profile
 const headerContent = document.createElement('div');
 headerContent.style.cssText = `
        display: flex;
        align-items: flex-start;
        position: relative;
    `;

 // Create profile image container
 const profileImageContainer = document.createElement('div');
 profileImageContainer.style.cssText = `
        position: relative;
        margin-right: 15px;
        flex-shrink: 0;
    `;

 // Create profile image
 const profileImage = document.createElement('img');
 profileImage.id = 'drawerProfileImage';
 profileImage.style.cssText = `
        width: 70px;
        height: 70px;
        border-radius: 50%;
        border: 3px solid rgba(255, 255, 255, 0.3);
        object-fit: cover;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        background: linear-gradient(135deg, var(--accent-light), var(--accent-dark));
    `;
 profileImage.alt = 'Profile Picture';
 profileImage.loading = 'lazy';
 profileImage.decoding = 'async';
 if (window.mrImg) { window.mrImg.load(profileImageUrl).then(function (u) { profileImage.src = u; }); }
 else { profileImage.src = profileImageUrl; }

 // Add loading error handler
 profileImage.onerror = function () {
  var logo = (typeof window.mrLogoFallbackUrl === 'function') ? window.mrLogoFallbackUrl() : '';
  this.src = logo || ('https://ui-avatars.com/api/?name=' + encodeURIComponent(userName) + '&background=8B1E3F&color=fff&size=100');
  this.style.background = 'linear-gradient(135deg, var(--primary-color), var(--primary-dark))';
 };

 // Create profile info container
 const profileInfo = document.createElement('div');
 profileInfo.style.cssText = `
        flex: 1;
        min-width: 0;
    `;

 // Create user name element
 const userNameElement = document.createElement('div');
 userNameElement.id = 'drawerUserName';
 userNameElement.style.cssText = `
        font-weight: 600;
        font-size: 1.2rem;
        margin-bottom: 5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--text-on-primary);
    `;
 userNameElement.textContent = userName;

 // Create mobile number element
 const mobileElement = document.createElement('div');
 mobileElement.id = 'drawerMobileNumber';
 mobileElement.style.cssText = `
        font-size: 0.9rem;
        opacity: 0.9;
        display: flex;
        align-items: center;
        gap: 5px;
        color: var(--text-on-primary);
    `;
 mobileElement.innerHTML = `
        <i class="fas fa-phone fa-xs"></i>
        <span id="drawerMobileText" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${mobileNumber}</span>
    `;

 // Create close button
 const closeButton = document.createElement('button');
 closeButton.setAttribute('data-close', '');
 closeButton.innerHTML = '<i class="fas fa-times"></i>';
 closeButton.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(255, 255, 255, 0.2) !important;
        border: none;
        border-radius: 50%;
        width: 32px;
        height: 32px;
        color: var(--text-on-primary);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.3s ease;
        padding: 0 !important;
        z-index: 2;
    `;

 // Hover effect for close button
 closeButton.addEventListener('mouseenter', () => {
  closeButton.style.background = 'rgba(255, 255, 255, 0.3) !important';
  closeButton.style.transform = 'scale(1.1)';
 });

 closeButton.addEventListener('mouseleave', () => {
  closeButton.style.background = 'rgba(255, 255, 255, 0.2) !important';
  closeButton.style.transform = 'scale(1)';
 });

 // Create menu container
 const menuContainer = document.createElement('div');
 menuContainer.id = 'drawerMenuContainer';
 menuContainer.style.cssText = `
        flex: 1;
        padding: 20px 0;
        overflow-y: auto;
    `;

 // Create drawer footer
 const drawerFooter = document.createElement('div');
 drawerFooter.style.cssText = `
        padding: 15px 20px;
        border-top: 1px solid var(--border-color);
        background: var(--card-bg-color);
    `;

 const footerText = document.createElement('div');
 footerText.style.cssText = `
        font-size: 0.8rem;
        color: var(--text-secondary);
        text-align: center;
    `;
 footerText.textContent = 'Powered by sifr';

 // Build header
 profileImageContainer.appendChild(profileImage);
 profileInfo.appendChild(userNameElement);
 profileInfo.appendChild(mobileElement);
 headerContent.appendChild(profileImageContainer);
 headerContent.appendChild(profileInfo);
 drawerHeader.appendChild(headerContent);
 drawerHeader.appendChild(closeButton);

 const defaultMenuItems = [
  {
   title: getSelfProfile() ? 'Update Profile' : 'Register Profile',
   icon: 'fas fa-user-cog',
   color: '#6c757d',
   onClick: () => {
    const self = getSelfProfile();

    if (!self) {
     const poseTill = window[my1uzr.worknOnPg]?.clientConfig?.registrationPoseTill;

     // ❌ If registrationPoseTill has content (not empty) → BLOCK
     if (poseTill !== undefined && poseTill !== null && String(poseTill).trim().length > 0) {
      // Show the message (e.g., "Coming soon")
      window.showConfirmModal(String(poseTill));
      return; // 🚫 Stop — do NOT proceed
     }

     // ✅ Empty or missing → proceed with registration
     (async () => {
      await loadExe2Fn("regis.js", [0], [1]);
     })();
     return;
    }

    // ✅ Profile exists → "Update Profile" always proceeds as-is
    const recordId = self.a;
    (async () => {
     await loadExe2Fn("regis.js", [recordId], [1]);
    })();
   }
  },
  ...((!((window.my1uzr && window.my1uzr.jk) || (window.payload0 && window.payload0.jk))) ? [{
   title: 'Already Registered - Login',
   icon: 'fas fa-user-cog',
   color: '#6c757d',
   onClick: async () => {
    const poseTill = window[my1uzr.worknOnPg]?.clientConfig?.registrationPoseTill;
    if (poseTill !== undefined && poseTill !== null && String(poseTill).trim().length > 0) {
     window.showConfirmModal(String(poseTill));
     return;
    }
    // Refresh the stored profile only: run fn 70 (chkMyCount) -> hndlRspo70,
    // without opening or reopening the registration modal.
    if (typeof window.handleAlreadyRegistered === 'function') {
     await window.handleAlreadyRegistered({ reopen: false });
     return;
    }
    // Fallback: call the refresh endpoint directly.
    try {
     if (typeof clearPayload0 === 'function') clearPayload0();
     const p0 = window.payload0 || (window.payload0 = {});
     p0.fn = 70;
     p0.ul = '3/0d.php';
     p0.gt = 3;
     const resp = await fnj4(null, p0, 1, 1, null, 20000, 2, 1);
     const responseHandler = window.hndlRspo70;
     if (resp && resp.su == 1 && typeof responseHandler === 'function') {
      await responseHandler(resp);
     }
    } catch (err) {
     console.warn('Profile refresh failed:', err);
    } finally {
     try {
      const p0 = window.payload0;
      if (p0) { delete p0.x1; delete p0.x2; delete p0.la; delete p0.drml; }
     } catch (e) { }
    }
   }
  }] : []),
  {
   title: 'Membership Plans',
   icon: 'fas fa-gem',
   color: '#6c757d', // Grey color
   onClick: () => {
    (async () => {
     await loadExe2Fn("plans.js", [], [1]);
    })();
   }
  },
  /* Privacy / Terms / Refund removed: they live in the footer only */
  {
   title: 'Help Line Number',
   icon: 'fas fa-phone-volume',
   color: '#6c757d',
   onClick: () => {
    const P = window[my1uzr.worknOnPg] || {};
    const cfg = P.clientConfig || P.appInfo || {};
    const phone = String(cfg.hlpLinMobNum || cfg.mob || '').replace(/\D/g, '');
    const msg = cfg.hlpLinMsg || 'Hello, I need help';
    if (!phone) { console.warn('Help line number missing in mr.da'); return; }
    const url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg);
    const w = window.open(url, '_blank');
    if (!w) window.location.href = url;
   }
  },
  {
   title: 'Share App',
   icon: 'fas fa-share-alt',
   color: '#6c757d', // Grey color
   onClick: () => {
    if (typeof window.my1ShareApp === 'function') window.my1ShareApp({ text: 'Check out this profile!' });
   }
  },
  {
   title: 'After unlock',
   icon: 'fas fa-unlock',
   color: '#43bb33ea',
   onClick: () => {
    (async () => {
     await loadExe2Fn("unlkInf.js", [window[my1uzr.worknOnPg].clientConfig?.unlockWitchKey, window[my1uzr.worknOnPg].clientConfig?.unlockMsg], [1]);
    })();
   }
  },
  {
   title: 'More',
   icon: 'fas fa-ellipsis-h',
   color: '#6c757d',
   closeOnClick: false,
   children: [
    {
     title: 'About Us',
     icon: 'fas fa-info-circle',
     color: '#6c757d',
     onClick: () => {
      (async () => {
       await loadExe2Fn("abot.js", [window[my1uzr.worknOnPg].appInfo], [1]);
      })();
     }
    },
    {
     title: 'Child Safety Policy',
     icon: 'fas fa-child',
     color: '#6c757d',
     onClick: () => {
      (async () => {
       await loadExe2Fn("chldpol.js", [window[my1uzr.worknOnPg].appInfo], [1]);
      })();
     }
    },
    {
     title: 'Contact us',
     icon: 'fas fa-envelope-open-text',
     color: '#6c757d',
     onClick: () => {
      if (typeof showContactModal === 'function') showContactModal();
     }
    },
    {
     title: 'Clear Cache',
     icon: 'fas fa-trash',
     color: '#e63119',
     onClick: () => {
      (async () => {
       await showClearCacheModal();
      })();
     }
    }
   ]
  }
 ];

 // Use provided menu items or default ones
 const itemsToShow = menuItems.length > 0 ? menuItems : defaultMenuItems;

 // Build menu items
 itemsToShow.forEach((item) => {
  const menuItem = createMenuItem(item);
  menuContainer.appendChild(menuItem);
 });

 // Helper function to create menu items
 function createMenuItem(item) {
  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
  const menuItem = document.createElement('div');
  menuItem.className = 'drawer-menu-item' +
   (item.isSub ? ' drawer-menu-item--sub' : '') +
   (hasChildren ? ' drawer-menu-item--toggle' : '');
  menuItem.style.cssText = `
            display: flex;
            align-items: center;
            padding: 15px 20px;
            cursor: pointer;
            transition: all 0.3s ease;
            border-bottom: 1px solid var(--border-color);
            background: transparent;
        `;

  menuItem.innerHTML = `
            <div style="margin-right: 15px; color: ${item.color || '#6c757d'};">
                <i class="${item.icon || 'fas fa-circle'} fa-fw"></i>
            </div>
            <div style="flex: 1;">
                <div style="font-weight: 500; color: var(--text-primary);">${item.title}</div>
                ${item.subtitle ? `<div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 2px;">${item.subtitle}</div>` : ''}
            </div>
            ${item.badge ? `<span style="background: ${item.badgeColor || 'var(--accent-color)'}; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem;">${item.badge}</span>` : ''}
            <i class="fas fa-chevron-right drawer-menu-chevron" style="margin-left: 10px; color: var(--text-secondary); font-size: 0.9rem;"></i>
        `;

  // Hover effect
  menuItem.addEventListener('mouseenter', () => {
   menuItem.style.background = 'var(--mr-primary-050)';
   menuItem.style.transform = 'translateX(4px)';
  });

  menuItem.addEventListener('mouseleave', () => {
   menuItem.style.background = 'transparent';
   menuItem.style.transform = 'translateX(0)';
  });

  // Parent item with a collapsible submenu ("More").
  if (hasChildren) {
   menuItem.setAttribute('role', 'button');
   menuItem.setAttribute('aria-expanded', 'false');

   const submenu = document.createElement('div');
   submenu.className = 'drawer-submenu';
   item.children.forEach(child => {
    submenu.appendChild(createMenuItem(Object.assign({}, child, { isSub: true })));
   });

   menuItem.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menuItem.classList.toggle('is-open');
    submenu.classList.toggle('is-open', open);
    menuItem.setAttribute('aria-expanded', open ? 'true' : 'false');
   });

   const group = document.createElement('div');
   group.className = 'drawer-menu-group';
   group.appendChild(menuItem);
   group.appendChild(submenu);
   return group;
  }

  // Add click handler
  menuItem.addEventListener('click', () => {
   if (item.onClick) {
    item.onClick();
   }
   if (item.href) {
    window.location.href = item.href;
   }
   if (item.closeOnClick !== false) {
    closeDrawer();
   }
  });

  return menuItem;
 }

 // Build footer
 drawerFooter.appendChild(footerText);

 // Assemble drawer
 drawer.appendChild(drawerHeader);
 drawer.appendChild(menuContainer);
 drawer.appendChild(drawerFooter);

 // Add to document
 document.body.appendChild(backdrop);
 document.body.appendChild(drawer);

 // Function to close drawer
 function closeDrawer() {
  drawer.style[position === 'left' ? 'left' : 'right'] = position === 'left' ? '-100%' : '-100%';
  backdrop.style.opacity = '0';

  setTimeout(() => {
   backdrop.style.display = 'none';
   drawer.style.display = 'none';
  }, 300);
 }

 // Function to open drawer
 function openDrawer() {
  // Keep the drawer below the visible title bar.
  syncDrawerTop();

  // Update profile data before showing
  updateProfileData(drawer);

  backdrop.style.display = 'block';
  drawer.style.display = 'flex';

  setTimeout(() => {
   drawer.style[position === 'left' ? 'left' : 'right'] = '0';
   backdrop.style.opacity = '1';
  }, 10);
 }

 // Function to update profile data in drawer
 function updateProfileData(drawerElement) {
  const profileImage = drawerElement.querySelector('#drawerProfileImage');
  const userNameElement = drawerElement.querySelector('#drawerUserName');
  const mobileText = drawerElement.querySelector('#drawerMobileText');

  if (profileImage) {
   const currentImageUrl = getDrawerImageUrl() || window[my1uzr.worknOnPg]?.t46mp;
   if (currentImageUrl && profileImage.src !== currentImageUrl) {
    profileImage.src = currentImageUrl;
   }
  }

  if (userNameElement) {
   const u1 = getDrawerUser();
   userNameElement.textContent = u1.mn || '';
  }

  if (mobileText) {
   const u1 = getDrawerUser();
   mobileText.textContent = fmtDrawerMobile(u1.mo) || 'Not provided';
  }
 }

 // Add close functionality
 closeButton.addEventListener('click', closeDrawer);
 backdrop.addEventListener('click', closeDrawer);

 // Add keyboard support
 drawer.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
   closeDrawer();
  }
 });

 // Add touch swipe to close (for mobile)
 let touchStartX = 0;
 let touchStartY = 0;

 drawer.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
 });

 drawer.addEventListener('touchmove', (e) => {
  if (!touchStartX) return;

  const touchX = e.touches[0].clientX;
  const touchY = e.touches[0].clientY;
  const diffX = touchX - touchStartX;
  const diffY = touchY - touchStartY;

  if (Math.abs(diffX) > Math.abs(diffY)) {
   if (position === 'left' && diffX < -50) {
    closeDrawer();
   } else if (position === 'right' && diffX > 50) {
    closeDrawer();
   }
  }
 });

 // Store drawer instance globally
 drawerInstance = {
  close: closeDrawer,
  open: openDrawer,
  drawerElement: drawer,
  backdropElement: backdrop,
  updateProfile: function (newData) {
   const profileImage = drawer.querySelector('#drawerProfileImage');
   const userNameElement = drawer.querySelector('#drawerUserName');
   const mobileText = drawer.querySelector('#drawerMobileText');

   if (newData.imageUrl && profileImage) {
    profileImage.src = newData.imageUrl;
   }
   if (newData.name && userNameElement) {
    userNameElement.textContent = newData.name;
   }
   if (newData.mobile && mobileText) {
    mobileText.textContent = newData.mobile;
   }
  },
  // Method to completely remove drawer
  destroy: function () {
   if (navClassObserver) {
    try { navClassObserver.disconnect(); } catch (e) { }
    navClassObserver = null;
   }
   window.removeEventListener('resize', syncDrawerTop);
   window.removeEventListener('orientationchange', syncDrawerTop);
   if (document.body.contains(drawer)) {
    drawer.remove();
   }
   if (document.body.contains(backdrop)) {
    backdrop.remove();
   }
   drawerInstance = null;
   window.mrDrawerInstance = null;
  }
 };

 window.mrDrawerInstance = drawerInstance;

 // Open drawer initially
 openDrawer();

 return drawerInstance;
}

// Helper function to close drawer (can be called globally)
function closeDrawer() {
 if (drawerInstance) {
  drawerInstance.close();
 }
}

// Helper function to toggle drawer
function toggleDrawer(menuItems = [], title = 'Menu', position = 'left') {
 const existingDrawer = document.getElementById('mobileDrawer');

 if (existingDrawer && drawerInstance) {
  // Check if drawer is currently visible
  const isVisible = existingDrawer.style.display !== 'none' &&
   existingDrawer.style[position === 'left' ? 'left' : 'right'] !== (position === 'left' ? '-100%' : '-100%');

  if (isVisible) {
   drawerInstance.close();
  } else {
   drawerInstance.open();
  }
 } else {
  // Create new drawer
  showDrawer(menuItems, title, position);
 }
}

// Sharing lives in the shared core: window.my1ShareApp (my1e4.js) — native
// Android/iOS sharing box first, then navigator.share, copy-link last. It
// must not depend on this lazy file being loaded first (see playbook).

// Updated toggle button function with profile
function createDrawerToggleButton(menuItems = [], title = 'Menu', position = 'left') {
 const toggleButton = document.createElement('button');

 // Try to use profile image as button icon if available
 const profileImageUrl = window[my1uzr.worknOnPg]?.t46mp;

 if (profileImageUrl) {
  toggleButton.style.cssText = `
            background: none !important;
            border: 2px solid var(--white-color) !important;
            border-radius: 50% !important;
            width: 44px !important;
            height: 44px !important;
            cursor: pointer !important;
            box-shadow: 0 4px 12px rgba(78, 12, 35, 0.3) !important;
            padding: 0 !important;
            margin: 5px !important;
            overflow: hidden !important;
        `;

  toggleButton.innerHTML = `
            <img data-lazy="${profileImageUrl}"
                 style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;"
                 alt="Profile"
                 loading="lazy" decoding="async"
                 onerror="this.onerror=null; this.style.display='none'; this.parentElement.innerHTML='<i class=\\'fas fa-user\\' style=\\'color: white; font-size: 1.2rem;\\'></i>';">
        `;
  if (window.mrImg) window.mrImg.hydrate(toggleButton);
 } else {
  toggleButton.innerHTML = '<i class="fas fa-bars"></i>';
  toggleButton.style.cssText = `
            background: linear-gradient(135deg, var(--primary-color), var(--primary-dark)) !important;
            border: none !important;
            border-radius: 50% !important;
            width: 44px !important;
            height: 44px !important;
            color: var(--text-on-primary) !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            cursor: pointer !important;
            box-shadow: 0 4px 12px rgba(78, 12, 35, 0.3) !important;
            padding: 0 !important;
            margin: 5px !important;
        `;
 }

 toggleButton.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleDrawer(menuItems, title, position);
 });

 return toggleButton;
}
