//mr.da wajiw lookup for the filter flow sounds (a = fltr / fltrappl)
function fltrSoundRaw(key) {
 try {
  var P = (window.my1uzr && window.my1uzr.worknOnPg) ? window[window.my1uzr.worknOnPg] : null;
  var C = window.da_mr || (P && P.clientConfig) || {};
  var wj = C.wajiw;
  if (!Array.isArray(wj)) return "";
  for (var i = 0; i < wj.length; i++) {
   if (wj[i] && String(wj[i].a) === String(key)) return wj[i].e || "";
  }
 } catch (e) { }
 return "";
}

//reveal the shared sound button and play (auto path: honors the global pause
//counter). A sound that is already playing is kept as-is, so pressing Apply
//twice never restarts it.
function fltrPlaySound(key) {
 var raw = fltrSoundRaw(key);
 if (!raw) return;
 try {
  if (window.mrSoundBtn && typeof window.mrSoundBtn.show === "function") window.mrSoundBtn.show(raw);
  if (typeof window.mrSoundIsPlaying === "function" && window.mrSoundIsPlaying(raw)) return;
  if (typeof window.mrPlaySound === "function") window.mrPlaySound(raw);
  else if (window.mrSoundBtn && typeof window.mrSoundBtn.play === "function") window.mrSoundBtn.play(raw);
 } catch (e) { }
}

async function showFilterBox() {
 //sweep backdrops left behind by a replaced/interrupted modal; this keeps any
 //backdrop that still belongs to an open modal
 if (typeof window.__mrSyncModalBackdrops === 'function') { try { window.__mrSyncModalBackdrops(); } catch (e) { } }
 // Create modal dynamically
 const modal = create_modal_dynamically('filterModal');
 const filterDialog = modal.modalElement.querySelector('.modal-dialog');
 if (filterDialog) {
  filterDialog.style.setProperty('--ad-filter-max-h', window.mrStyleValue('filterDialogMaxHeight'));
  filterDialog.style.setProperty('--ad-filter-margin', window.mrStyleValue('filterDialogMargin'));
  filterDialog.classList.add('ad-filter-dialog');
 }
 const modalContent = modal.contentElement; // .modal-body
 modalContent.style.setProperty('--ad-filter-body-h', window.mrStyleValue('filterBodyHeight'));
 modalContent.classList.add('ad-filter-body');
 const modalContentEl = modal.modalElement.querySelector('.modal-content'); // flex column container
 const modalInstance = modal.modalInstance;

 // Set modal title with violet theme
 modalContentEl.insertAdjacentHTML('afterbegin', `
        <div class="modal-header" style="background: linear-gradient(135deg, var(--primary-color), var(--primary-dark)); border-bottom: 1px solid rgba(255,255,255,0.2); padding: 11px 16px;">
            <h5 class="modal-title" style="color: var(--text-on-primary); font-size: 1.1rem; margin: 0;">
                <i class="fa-solid fa-sliders me-2"></i>Filter Profiles
            </h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
    `);

// Generate Marital Status HTML dynamically
const maritalStatusOptions = window.marital_status || [];
let maritalStatusHtml = '';
maritalStatusOptions.forEach(status => {
 if (status.a === 0) return;
 maritalStatusHtml += `
        <li class="dropdown-item p-0 filter-item">
            <div class="form-check m-0">
                <input class="form-check-input" type="checkbox" value="${status.a}" id="ms${status.a}">
                <label class="form-check-label w-100 d-flex align-items-center" for="ms${status.a}">${status.e}</label>
            </div>
        </li>
    `;
});

// Load saved filters from localStorage
const storageKey = (window.my1uzr && my1uzr.worknOnPg ? my1uzr.worknOnPg : 'app') + "_marriage_filter";
let savedFilters = {};
try {
 const saved = localStorage.getItem(storageKey);
 if (saved) {
  savedFilters = JSON.parse(saved);
 }
} catch (e) {
 console.error('Error parsing saved filters:', e);
}

// A full reload wipes window[page].activeFilters, but the form is restored from
// localStorage above. Seed the in-memory filters too, so the nav's active-filter
// badge (git/mr.js reads P.activeFilters) still shows for the restored filters.
try {
 var _wk = (typeof my1uzr !== 'undefined' && my1uzr && my1uzr.worknOnPg) ? window[my1uzr.worknOnPg] : null;
 if (_wk && savedFilters && Object.keys(savedFilters).length) {
  if (!_wk.activeFilters || !Object.keys(_wk.activeFilters).length) _wk.activeFilters = savedFilters;
  if (typeof window.__mrUpdateFilterBadge === 'function') { try { window.__mrUpdateFilterBadge(); } catch (e) { } }
 }
} catch (e) { }

// Helper function to get saved value or empty
function getSavedValue(key, subKey = null) {
 if (subKey) {
  return savedFilters[key] && savedFilters[key][subKey] !== undefined ? savedFilters[key][subKey] : '';
 }
 return savedFilters[key] !== undefined ? savedFilters[key] : '';
}

// Generate checked attribute for checkboxes
function getCheckedStatus(category, value) {
 if (savedFilters[category] && Array.isArray(savedFilters[category])) {
  return savedFilters[category].includes(String(value)) ? 'checked' : '';
 }
 return '';
}

// Generate Marital Status with saved values
let maritalStatusHtmlWithSaved = '';
maritalStatusOptions.forEach(status => {
 if (status.a === 0) return;
 const isChecked = getCheckedStatus('marital_status', status.a);
 maritalStatusHtmlWithSaved += `
        <li class="dropdown-item p-0 filter-item">
            <div class="form-check m-0">
                <input class="form-check-input" type="checkbox" value="${status.a}" id="ms${status.a}" ${isChecked}>
                <label class="form-check-label w-100 d-flex align-items-center" for="ms${status.a}">${status.e}</label>
            </div>
        </li>
    `;
});

// ---- config-driven filter fields ----
// Defaults live here (ours). 0.da (super-admin config) may extend/override.
const FLTR_DEFAULT_COLS = 'j,s,b2,c3,a2,age,h,i,a';
const FLTR_DEFAULT_FIELDS = {
 j: { label:'Marital Status', icon:'fas fa-ring', type:'multi', arr:'marital_status', param:'marital_status', column:'j', op:'in', dropdownId:'maritalStatusDropdown', textId:'maritalStatusText' },
 s: { label:'Education', icon:'fas fa-graduation-cap', type:'multi', arr:'var_degres', param:'degree', column:'s', op:'like', search:1, dropdownId:'degreeDropdown', textId:'degreeText', hiddenId:'selectedDegrees', listId:'degreeList', searchId:'degreeSearch' },
 b2: { label:'Native place', icon:'fas fa-map-marker-alt', type:'place', param:'native_city', countryCfg:'fltrNativeCntry' },
 c3: { label:'Living place', icon:'fas fa-map-pin', type:'place', param:'living_city', countryCfg:'fltrLivingCntry' },
 a2: { label:'Working place', icon:'fas fa-briefcase', type:'place', param:'working_city', countryCfg:'fltrWorkingCntry' },
 age: { label:'Age (years)', icon:'fas fa-birthday-cake', type:'agerange', paramMin:'min_age', paramMax:'max_age', min:18, max:99 },
 h: { label:'Height (ft.in)', icon:'fas fa-ruler-vertical', type:'range', paramMin:'min_height', paramMax:'max_height', column:'h', min:4.9, max:7.11, phMin:'5.10', phMax:'6.00' },
 i: { label:'Yearly Income (Lakhs)', icon:'fas fa-rupee-sign', type:'range', paramMin:'min_income', paramMax:'max_income', column:'i', phMin:'Min e.g. 2.4', phMax:'Max e.g. 6' },
 a: { label:'Specific Profile ID', icon:'fas fa-id-card', type:'text', param:'specific_profile_id', column:'w', pattern:'^[0-9a-z]{6,8}$', maxlength:8 },
 x2: { label:'Inter-caste', icon:'fas fa-users', type:'multi', arr:'var_inter_caste', param:'inter_caste', column:'x2', op:'in' },
 x3: { label:'Inter-religion', icon:'fas fa-dharmachakra', type:'multi', arr:'var_inter_religion', param:'inter_religion', column:'x3', op:'in' }
};
function fltrDefs() {
 var pg = (window.my1uzr && window.my1uzr.worknOnPg) ? window[window.my1uzr.worknOnPg] : {};
 var adm = pg.clientConfigByAdm || {};
 var cols = (FLTR_DEFAULT_COLS + ',' + (adm.colsToShowOnFilter || '')).split(',')
  .map(function (x) { return String(x).trim(); })
  .filter(function (x, i, a) { return !!x && a.indexOf(x) === i; });
 var fields = {};
 Object.keys(FLTR_DEFAULT_FIELDS).forEach(function (k) { fields[k] = FLTR_DEFAULT_FIELDS[k]; });
 var app = window.da_mr || (pg && pg.clientConfig) || {};
 if (app.filterFields && typeof app.filterFields === 'object') {
  Object.keys(app.filterFields).forEach(function (k) { fields[k] = app.filterFields[k]; });
 }
 if (adm.filterFields && typeof adm.filterFields === 'object') {
  Object.keys(adm.filterFields).forEach(function (k) { fields[k] = adm.filterFields[k]; });
 }
 return { cols: cols, fields: fields };
}
function fltrHiddenVal(id) { var el = document.getElementById(id); return el ? el.value : ''; }
function fltrSaved(name) { return (savedFilters && savedFilters[name] != null) ? savedFilters[name] : ''; }
function fltrChecked(name, v) {
 var s = fltrSaved(name);
 return Array.isArray(s) && s.map(String).indexOf(String(v)) >= 0 ? 'checked' : '';
}
function fltrToneCfg() { return window.MR_TONE_CONFIG || null; }
function fltrToneOn(arr) { var c = fltrToneCfg(); return !!(c && Array.isArray(c.arrays) && c.arrays.indexOf(arr) >= 0); }
function fltrToneLabel(v) { var n = Number(v) || 0; return (n > 0 ? '+' : '') + n; }
function fltrToneItem(o, f) {
 var ck = fltrChecked(f.param, o.a);
 return '<li class="dropdown-item p-0 filter-item ad-tone-item" data-ad-tone="' + o.a + '">' +
  '<div class="form-check m-0"><input class="form-check-input" type="checkbox" value="' + o.a + '" ' + ck + '>' +
  '<label class="form-check-label w-100 d-flex align-items-center"><span class="ad-tone-num">' + fltrToneLabel(o.a) + '</span>' + o.e + '</label></div></li>';
}
function fltrToneGrid(list, f, fieldKey) {
 var out = '<div class="ad-tone-grid">';
 var max = ((fltrToneCfg() || {}).max || 9);
 var allowed = (typeof window.mrAllowedVals === 'function' && fieldKey) ? window.mrAllowedVals(fieldKey) : null;
 if (allowed && allowed.length) list = list.filter(function (x) { return allowed.map(String).indexOf(String(x.a)) >= 0; });
 for (var n = max; n >= 1; n--) {
  var pos = list.find(function (x) { return Number(x.a) === n; });
  var neg = list.find(function (x) { return Number(x.a) === -n; });
  out += '<div class="ad-tone-row">' + (pos ? fltrToneItem(pos, f) : '<div></div>') + (neg ? fltrToneItem(neg, f) : '<div></div>') + '</div>';
 }
 return out + '</div>';
}

function fltrFieldHtml(k, f) {
 var icon = f.icon || 'fas fa-filter';
 var label = f.label || k;
 if (f.type === 'place') {
  return '<div class="filter-group mb-2" data-place="' + k + '">' +
   '<input type="hidden" id="flt-' + k + '" name="flt-' + k + '" value="' + fltrSaved(f.param) + '">' +
   '<div class="flt-place-box filter-input" id="fltbox-' + k + '"></div></div>';
 }
 if (f.type === 'multi') {
  var did = f.dropdownId || ('flt-drop-' + k);
  var tid = f.textId || ('flt-text-' + k);
  var hid = f.hiddenId || ('flt-sel-' + k);
  var list = window[f.arr] || [];
  var items = fltrToneOn(f.arr) ? fltrToneGrid(list, f, k) : list.map(function (o) {
   if (f.skipZero && String(o.a) === '0') return '';
   return '<li class="dropdown-item p-0 filter-item"><div class="form-check m-0">' +
    '<input class="form-check-input" type="checkbox" value="' + o.a + '" ' + fltrChecked(f.param, o.a) + '>' +
    '<label class="form-check-label w-100 d-flex align-items-center">' + o.e + '</label></div></li>';
  }).join('');
  var extra = f.search ? '<li class="dropdown-item p-1 filter-search-li"><input type="text" class="form-control form-control-sm" id="' + (f.searchId || 'degreeSearch') + '" placeholder="Search ' + label + '..."></li><div id="' + (f.listId || 'degreeList') + '"></div>' : '';
  return '<div class="dropdown mb-2"><button class="btn btn-outline-primary w-100 text-start dropdown-toggle d-flex justify-content-between align-items-center filter-dropdown" type="button" id="' + did + '" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false">' +
   '<span id="' + tid + '"><i class="' + icon + ' me-2" style="color:var(--primary-color);"></i>' + label + '</span><i class="fas fa-chevron-down ms-auto text-muted"></i></button>' +
   '<ul class="dropdown-menu w-100 p-2 filter-dropdown-menu"' + (f.search ? ' style="max-height:220px;overflow-y:auto;"' : '') + '>' + extra + items +
   '<input type="hidden" id="' + hid + '" value="' + fltrSaved(f.param) + '"></ul></div>';
 }
 if (f.type === 'agerange' || f.type === 'range') {
  var mn = fltrSaved(f.paramMin), mx = fltrSaved(f.paramMax);
  var num = f.type === 'agerange';
  return '<div class="filter-group filter-range mt-2 mb-0 flex-column align-items-start">' +
   '<label class="form-label filter-label w-100 mb-1"><i class="' + icon + ' me-1"></i>' + label + '</label>' +
   '<div class="d-flex w-100 gap-1">' +
   '<input type="' + (num ? 'number' : 'text') + '" class="form-control form-control-sm filter-input" name="' + f.paramMin + '" placeholder="' + (f.phMin || 'Min') + '" value="' + mn + '">' +
   '<span class="text-muted align-self-center">-</span>' +
   '<input type="' + (num ? 'number' : 'text') + '" class="form-control form-control-sm filter-input" name="' + f.paramMax + '" placeholder="' + (f.phMax || 'Max') + '" value="' + mx + '">' +
   '</div></div>';
 }
 return '<div class="filter-group mb-0"><label class="form-label filter-label" for="flt-' + k + '"><i class="' + icon + ' me-1"></i>' + label + '</label>' +
  '<input type="text" class="form-control form-control-sm filter-input" id="flt-' + k + '" name="' + f.param + '" value="' + fltrSaved(f.param) + '"' +
  (f.pattern ? ' pattern="' + f.pattern + '"' : '') + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') + '></div>';
}
function fltrFieldsHtml(defs) {
 var out = defs.cols.map(function (k) {
  var f = defs.fields[k];
  return f ? '<div class="filter-section mb-1">' + fltrFieldHtml(k, f) + '</div>' : '';
 }).join('');
 return '<div class="container-fluid p-2"><form id="filterForm" novalidate onsubmit="event.preventDefault();">' + out + '</form></div>';
}
modalContent.innerHTML = fltrFieldsHtml(fltrDefs());

// Append footer as a direct sibling of .modal-body (inside .modal-content)
modalContentEl.insertAdjacentHTML('beforeend', `
<div class="modal-footer d-flex justify-content-between gap-2" style="padding: 10px 16px; background: #fafafa; border-top: 1px solid var(--border-color);">
  <button type="button" class="btn btn-outline-secondary btn-sm flex-fill border-secondary" id="resetFilters"><i class="fas fa-undo me-1"></i>Reset</button>
  <button type="button" class="btn btn-primary btn-sm flex-fill" id="applyFilters" style="background: linear-gradient(135deg, var(--primary-color), var(--primary-dark)); border: none;" disabled><i class="fas fa-search me-1"></i>Apply</button>
</div>
`);

 // Paint the three place pickers
 initPlacePickers();

 // Load degree checkboxes from window.var_degres
 loadDegrees();

 // Ensure dropdown menus float above the scrollable modal body
 initFilterDropdowns();

 // Show the modal
 modalInstance.show();

 //filter page sound (mr.da wajiw "fltr"), through the shared sound button
 fltrPlaySound("fltr");

 // Initialize dropdown text updates
 initializeDropdownTexts();

 // Setup search input focus
 setupCitySearchFocus();

 // Add event listeners
 setupFilterEventListeners();
 
 // Add validation listeners for Apply button
 setupValidationListeners();
}

function setupValidationListeners() {
 const applyBtn = document.getElementById('applyFilters');
 if (!applyBtn) return;

 try {
  document.querySelectorAll('input[name="min_age"],input[name="max_age"],input[name="min_height"],input[name="max_height"]').forEach(function (el) {
   if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
    new bootstrap.Tooltip(el, { trigger: 'manual', customClass: 'filter-tooltip' });
    el.addEventListener('keydown', function (e) {
     if (e.key !== 'Enter') return;
     try { validateForm(); } catch (err) { }
     const t = bootstrap.Tooltip.getInstance(el);
     if (!t) return;
     if (el.classList.contains('is-invalid')) t.show(); else t.hide();
    });
    el.addEventListener('input', function () { try { bootstrap.Tooltip.getInstance(el)?.hide(); } catch (err) { } });
    el.addEventListener('blur', function () { try { bootstrap.Tooltip.getInstance(el)?.hide(); } catch (err) { } });
   }
  });
 } catch (e) { }
 
 function validateForm() {
  let isValid = true;
  const specificProfileId = document.querySelector('input[name="specific_profile_id"]');
  
  // If specific profile ID is being used, skip other validations
  if (specificProfileId && specificProfileId.value.trim() !== '') {
   const profileIdPattern = /^[0-9a-z]{6,8}$/;
   if (!profileIdPattern.test(specificProfileId.value.trim())) {
    isValid = false;
    specificProfileId.classList.add('is-invalid');
   } else {
    specificProfileId.classList.remove('is-invalid');
    applyBtn.disabled = false;
    return;
   }
  } else if (specificProfileId) {
   specificProfileId.classList.remove('is-invalid');
  }
  
  // Validate Height inputs
  const minHeight = document.querySelector('input[name="min_height"]');
  const maxHeight = document.querySelector('input[name="max_height"]');
  const heightPattern = /^\d(\.\d{1,2})?$/;
  if (minHeight && minHeight.value.trim() !== '') { if (!heightPattern.test(minHeight.value.trim())) { isValid = false;minHeight.classList.add('is-invalid'); minHeight.title='Height must be like 5.10 (1 digit . 2 decimals)'; } else { minHeight.classList.remove('is-invalid'); minHeight.title='Height: 1 digit . up to 2 decimals (e.g. 5.10)'; } }
  if (maxHeight && maxHeight.value.trim() !== '') { if (!heightPattern.test(maxHeight.value.trim())) { isValid = false;maxHeight.classList.add('is-invalid'); maxHeight.title='Height must be like 5.10 (1 digit . 2 decimals)'; } else { maxHeight.classList.remove('is-invalid'); maxHeight.title='Height: 1 digit . up to 2 decimals (e.g. 5.10)'; } }
  
  // Validate Income inputs
  const minIncome = document.querySelector('input[name="min_income"]');
  const maxIncome = document.querySelector('input[name="max_income"]');
  const incomePattern = /^(\d{1,4})(\.\d{1,2})?$/;
  if (minIncome && minIncome.value.trim() !== '') { if (!incomePattern.test(minIncome.value.trim())) { isValid = false;minIncome.classList.add('is-invalid'); } else { minIncome.classList.remove('is-invalid'); } }
  if (maxIncome && maxIncome.value.trim() !== '') { if (!incomePattern.test(maxIncome.value.trim())) { isValid = false;maxIncome.classList.add('is-invalid'); } else { maxIncome.classList.remove('is-invalid'); } }
  
  // Validate Age inputs
  const minAge = document.querySelector('input[name="min_age"]');
  const maxAge = document.querySelector('input[name="max_age"]');
  if (minAge && minAge.value) { const age = parseInt(minAge.value); if (age < 18 || age > 99) { isValid = false;minAge.classList.add('is-invalid'); minAge.title='Age must be between 18 and 99'; } else { minAge.classList.remove('is-invalid'); minAge.title='Age must be between 18 and 99'; } }
  if (maxAge && maxAge.value) { const age = parseInt(maxAge.value); if (age < 18 || age > 99) { isValid = false;maxAge.classList.add('is-invalid'); maxAge.title='Age must be between 18 and 99'; } else { maxAge.classList.remove('is-invalid'); maxAge.title='Age must be between 18 and 99'; } }
  
  applyBtn.disabled = !isValid;
 }
 
 const inputs = document.querySelectorAll('#filterForm input');
 inputs.forEach(input => { input.addEventListener('input', validateForm); input.addEventListener('change', validateForm); input.addEventListener('blur', validateForm); });
 validateForm();
}

// Confirmation modal for specific profile ID
function showSpecificProfileConfirmModal(profileId, callback) {
 const modalId = 'specificProfileConfirmModal';
 const existingModal = document.getElementById(modalId);
 if (existingModal) { const bsModal = bootstrap.Modal.getInstance(existingModal); if (bsModal) bsModal.hide(); existingModal.remove(); }
 
 const modalObj = create_modal_dynamically(modalId);
 const modalInstance = modalObj.modalInstance;
 const modalElement = modalObj.modalElement;
 const modalContent = modalElement.querySelector('.modal-content');
 modalContent.innerHTML = '';
 
 modalElement.querySelector('.modal-dialog').classList.add('modal-sm');
 
 const header = document.createElement('div');
 header.className = 'modal-header';
 header.style.cssText = 'background: linear-gradient(135deg, var(--primary-color), var(--primary-dark)); color: white; border-bottom: none;';
 header.innerHTML = `<h5 class="modal-title" style="color: white;"><i class="fas fa-id-card me-2"></i>Search Specific Profile</h5><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>`;
 
 const body = document.createElement('div');
 body.className = 'modal-body text-center';
 body.style.cssText = 'padding: 2rem;';
 body.innerHTML = `<div style="font-size: 48px; margin-bottom: 15px;"><i class="fas fa-search" style="color: var(--primary-color);"></i></div><h4 style="margin-bottom: 15px;">Search Profile ID: ${profileId}</h4><p style="color: #6c757d; margin-bottom: 5px;">Other filters will not be applied.</p><p style="color: #6c757d; font-size: 14px;">Proceed with this specific profile search?</p>`;
 
 const footer = document.createElement('div');
 footer.className = 'modal-footer d-flex justify-content-center gap-3 border-top-0';
 footer.style.cssText = 'border-top: none; padding-bottom: 1.5rem;';
 footer.innerHTML = `<button type="button" class="btn btn-secondary" id="cancelSpecificProfileBtn" style="border-radius: 50px; padding: 8px 24px;"><i class="fas fa-times me-2"></i>Cancel</button><button type="button" class="btn btn-primary" id="confirmSpecificProfileBtn" style="border-radius: 50px; padding: 8px 24px; background: linear-gradient(135deg, var(--primary-color), var(--primary-dark)); border: none;"><i class="fas fa-check me-2"></i>Search</button>`;
 
 modalContent.appendChild(header);
 modalContent.appendChild(body);
 modalContent.appendChild(footer);
 
 setTimeout(() => {
  const confirmBtn = document.getElementById('confirmSpecificProfileBtn');
  const cancelBtn = document.getElementById('cancelSpecificProfileBtn');
  if (confirmBtn) { confirmBtn.onclick = () => { modalInstance.hide(); callback(true); }; }
  if (cancelBtn) { cancelBtn.onclick = () => { modalInstance.hide(); callback(false); }; }
 }, 100);
 
 modalElement.addEventListener('hidden.bs.modal', function () { callback(false); });
 modalInstance.show();
}

async function applyFilters() {
 const specificProfileId = getInputValue('specific_profile_id');
 const storageKey = (window.my1uzr && my1uzr.worknOnPg ? my1uzr.worknOnPg : 'app') + "_marriage_filter";
 
 // If specific profile ID is provided and valid
 if (specificProfileId && /^[0-9a-z]{6,8}$/.test(specificProfileId)) {
  showSpecificProfileConfirmModal(specificProfileId, async (confirmed) => {
   if (confirmed) {
    fltrPlaySound("fltrappl");
    const filters = {specific_profile_id: specificProfileId};
    try { localStorage.setItem(storageKey, JSON.stringify(filters)); } catch (e) { console.error('Error saving filters:', e); }
    if (typeof window[my1uzr.worknOnPg] === 'undefined') { window[my1uzr.worknOnPg] = {}; }
    window[my1uzr.worknOnPg].activeFilters = filters;
    
    const container = document.getElementById('profiles-container');
    if (container) { container.innerHTML = `<div class="col-12 text-center p-5"><div class="spinner-border text-primary" role="status" style="width: 3rem; height: 3rem;"><span class="visually-hidden">Loading...</span></div><p class="mt-3 text-muted">Searching profile...</p></div>`; }
    
    const modalElement = document.getElementById('filterModal');
    if (modalElement) { const modal = bootstrap.Modal.getInstance(modalElement); if (modal) { modal.hide(); } }
    
    try { await fetchFilteredRecords(filters); showToast('Profile search completed', { type: 'success', duration: 2000 }); }
    catch (error) { console.error('Error searching profile:', error); showToast('Error searching profile: ' + error.message, { type: 'error' }); }
   }
  });
  return;
 }
 
 // Original filter logic for non-specific ID searches
 const defs = fltrDefs();
 const filters = {};
 defs.cols.forEach(function (k) {
  var f = defs.fields[k];
  if (!f) return;
  if (f.type === 'multi') {
   var hid = f.hiddenId || ('flt-sel-' + k);
   var v = fltrHiddenVal(hid);
   filters[f.param] = v ? v.split(',').filter(Boolean) : getSelectedValuesFromDropdown(f.dropdownId || ('flt-drop-' + k));
  } else if (f.type === 'place') {
   filters[f.param] = getInputValue('flt-' + k);
  } else if (f.type === 'agerange' || f.type === 'range') {
   filters[f.paramMin] = getInputValue(f.paramMin);
   filters[f.paramMax] = getInputValue(f.paramMax);
  } else if (f.type === 'text') {
   filters[f.param] = getInputValue(f.param);
  }
 });
 
 if (filters.min_age && filters.max_age) { const minAge = parseInt(filters.min_age);const maxAge = parseInt(filters.max_age);if (minAge > maxAge) { showToast('Minimum age cannot be greater than maximum age', { type: 'error' });return; } }
 if (filters.min_height && filters.max_height) { const minHeight = parseFloat(filters.min_height);const maxHeight = parseFloat(filters.max_height);if (minHeight > maxHeight) { showToast('Minimum height cannot be greater than maximum height', { type: 'error' });return; } }
 if (filters.min_income && filters.max_income) { const minIncome = parseFloat(filters.min_income);const maxIncome = parseFloat(filters.max_income);if (minIncome > maxIncome) { showToast('Minimum income cannot be greater than maximum income', { type: 'error' });return; } }

 //filter apply sound (mr.da wajiw "fltrappl"), only after the ranges are valid
 fltrPlaySound("fltrappl");

 try { localStorage.setItem(storageKey, JSON.stringify(filters)); } catch (e) { console.error('Error saving filters:', e); }
 if (typeof window[my1uzr.worknOnPg] === 'undefined') { window[my1uzr.worknOnPg] = {}; }
 window[my1uzr.worknOnPg].activeFilters = filters;
 
 const container = document.getElementById('profiles-container');
 if (container) { container.innerHTML = `<div class="col-12 text-center p-5"><div class="spinner-border text-primary" role="status" style="width: 3rem; height: 3rem;"><span class="visually-hidden">Loading...</span></div><p class="mt-3 text-muted">Applying filters...</p></div>`; }
 
 const modalElement = document.getElementById('filterModal');
 if (modalElement) { const modal = bootstrap.Modal.getInstance(modalElement); if (modal) { modal.hide(); } }
 
 try {
  await fetchFilteredRecords(filters);
  showToast('Filters applied successfully', { type: 'success', duration: 2000 });
 } catch (error) {
  console.error('Error applying filters:', error);
  showToast('Error applying filters: ' + error.message, { type: 'error' });
  if (container) { container.innerHTML = `<div class="col-12"><div class="alert alert-danger text-center"><i class="fas fa-exclamation-triangle me-2"></i>Error applying filters: ${error.message}</div></div>`; }
 }
}



 const modalElement = document.getElementById('filterModal');
 if (modalElement) {
  modalElement.classList.add('filter-modal');
 }

function setupCitySearchFocus() {
 [['degreeDropdown', 'degreeSearch']].forEach(([dropdownId, searchId]) => {
  const dropdown = document.getElementById(dropdownId);
  if (!dropdown) return;
  dropdown.addEventListener('shown.bs.dropdown', function () {
   const searchInput = document.getElementById(searchId);
   if (searchInput) {
    setTimeout(() => {
     searchInput.focus();
    }, 100);
   }
  });
 });
}

function initFilterDropdowns() {
 if (typeof bootstrap === 'undefined' || !bootstrap.Dropdown) return;
 ['maritalStatusDropdown', 'degreeDropdown'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  const existing = bootstrap.Dropdown.getInstance(el);
  if (existing) existing.dispose();
  //plain init: the HTML data-bs-auto-close="outside" already supplies autoClose,
  //and popper's 'fixed' strategy made the menu jump / break its open-close
  //animation on click (it pinned the menu to the viewport instead of the button)
  new bootstrap.Dropdown(el);
 });
}

function initializeOccupationSelection() {
 const occupationBtn = document.getElementById('occupationSelectBtn');
 const occupationText = document.getElementById('occupationText');

 if (occupationBtn) {
  occupationBtn.addEventListener('click', async function () {
   const prepOccupationData = 1;
   const shoOccupationModal = 1;
   const current_Occupations = document.getElementById('selectedOccupations')?.value || '';

   window.OccupationButtonRef = occupationBtn;
   window.OccupationTextRef = occupationText;

   await loadExe2Fn("occu.da", [prepOccupationData, shoOccupationModal, "callBackfn_set_Occupations", current_Occupations, "selectedOccupations", "occupationText", 32], [1]);
  });
 }
}

function initializeDegreeSelection() {
 const degreeBtn = document.getElementById('degreeSelectBtn');
 const degreeText = document.getElementById('degreeText');

 if (degreeBtn) {
  degreeBtn.addEventListener('click', async function () {
   const prepDegData = 1;
   const shoDegModal = 1;
   const current_degrees = document.getElementById('selectedDegrees')?.value || '';

   window.degreeButtonRef = degreeBtn;
   window.degreeTextRef = degreeText;

   await loadExe2Fn("degs.da", [prepDegData, shoDegModal, "callBackfn_set_degrees", current_degrees, "selectedDegrees", "degreeText"], [1]);
  });
 }
}

function callBackfn_set_Occupations(selectedOccupations) {
 const occupationText = document.getElementById('occupationText');
 const hiddenInput = document.getElementById('selectedOccupations');

 if (!occupationText) return;

 if (selectedOccupations && selectedOccupations.length > 0) {
  if (selectedOccupations.length === 1) {
   occupationText.innerHTML = `<i class="fas fa-check me-2 text-success"></i>${selectedOccupations[0]}`;
  } else {
   occupationText.innerHTML = `<i class="fas fa-check-circle me-2 text-success"></i>${selectedOccupations.length} occupations selected`;
  }

  if (hiddenInput) {
   hiddenInput.value = selectedOccupations.join(',');
  }
 } else {
  occupationText.innerHTML = '<i class="fas fa-briefcase me-2"></i>Select Occupation';
  if (hiddenInput) {
   hiddenInput.value = '';
  }
 }
}

function getOccupationValues() {
 const hiddenInput = document.getElementById('selectedOccupations');
 if (hiddenInput && hiddenInput.value) {
  return hiddenInput.value.split(',').filter(v => v.trim() !== '');
 }
 return [];
}

function callBackfn_set_degrees(selectedDegrees) {
 const degreeText = document.getElementById('degreeText');
 const hiddenInput = document.getElementById('selectedDegrees');

 if (!degreeText) return;

 if (selectedDegrees && selectedDegrees.length > 0) {
  if (selectedDegrees.length === 1) {
   degreeText.innerHTML = `<i class="fas fa-check me-2 text-success"></i>${selectedDegrees[0]}`;
  } else {
   degreeText.innerHTML = `<i class="fas fa-check-circle me-2 text-success"></i>${selectedDegrees.length} degrees selected`;
  }

  if (hiddenInput) {
   hiddenInput.value = selectedDegrees.join(',');
  }
 } else {
  degreeText.innerHTML = '<i class="fas fa-graduation-cap me-2"></i>Select Education';
  if (hiddenInput) {
   hiddenInput.value = '';
  }
 }
}

function initializeDropdownTexts() {
 updateDropdownText('maritalStatusDropdown', 'maritalStatusText');
 updateDropdownText('religionDropdown', 'religionText');
 updateDropdownText('degreeDropdown', 'degreeText');
 updateDropdownText('occupationDropdown', 'occupationText');

 document.querySelectorAll('.filter-dropdown-menu input[type="checkbox"]').forEach(checkbox => {
  checkbox.addEventListener('change', function () {
   const dropdownId = this.closest('.filter-dropdown-menu').previousElementSibling.id;
   const textId = dropdownId.replace('Dropdown', 'Text');
   updateDropdownText(dropdownId, textId);
  });
 });
}

function updateDropdownText(dropdownId, textId) {
 const dropdown = document.getElementById(dropdownId);
 const textElement = document.getElementById(textId);

 if (!dropdown || !textElement) return;

 const menu = dropdown.nextElementSibling;

 let values = Array.from(menu.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
 if (dropdownId === 'degreeDropdown') {
  const hidden = document.getElementById('selectedDegrees');
  values = hidden && hidden.value ? hidden.value.split(',').filter(v => v.trim() !== '') : [];
 }

 if (values.length === 0) {
  textElement.innerHTML = dropdownId.includes('marital') ? '<i class="fas fa-ring me-2"></i>Marital Status' :
   dropdownId.includes('religion') ? '<i class="fas fa-pray me-2"></i>Religion' :
    dropdownId.includes('city') ? '<i class="fas fa-city me-2"></i>Country' :
     dropdownId.includes('degree') ? '<i class="fas fa-graduation-cap me-2"></i>Education' :
      '<i class="fas fa-briefcase me-2"></i>Occupation';
 } else if (values.length === 1) {
  let label;
  if (dropdownId === 'degreeDropdown') {
   const picked = (window.var_degres || []).find(d => String(d.a) === String(values[0]));
   label = picked ? picked.e : values[0];
  } else {
   const cb = menu.querySelector('input[type="checkbox"]:checked');
   label = cb ? cb.nextElementSibling.textContent : values[0];
  }
  textElement.innerHTML = `<i class="fas fa-check me-2 text-success"></i>${label}`;
 } else {
  textElement.innerHTML = `<i class="fas fa-check-circle me-2 text-success"></i>${values.length} selected`;
 }
}

var PLACE_FIELDS = ['b2', 'c3', 'a2'];
var PLACE_GROUPS = {
 a2: ['a2', 'a3', 'a4', 'a5', 'a6'],
 b2: ['b2', 'b3', 'b4', 'b5', 'b6'],
 c3: ['c3', 'c4', 'c5', 'c6', 'c7']
};
var PLACE_META = {
 b2: { label: 'Native city', countryCfg: 'defaultNativeCountry', cntryCfg: 'fltrNativeCntry' },
 c3: { label: 'Living city', countryCfg: 'defaultLivingCountry', cntryCfg: 'fltrLivingCntry' },
 a2: { label: 'Working city', countryCfg: 'defaultWorkingCountry', cntryCfg: 'fltrWorkingCntry' }
};
var PLACE_FILTER_KEYS = { b2: 'native_city', c3: 'living_city', a2: 'working_city' };

function placeSqlCondition(root, path) {
 var grp = PLACE_GROUPS[root];
 if (!grp || !path) return '';
 function q(v) { return String(v).replace(/'/g, "''"); }
 var ids = String(path).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
 //a flat country's city sits in the last slot (a6/b6/c7), not in the state slot
 var slots = (typeof window.__mrPlaceSlots === 'function')
  ? window.__mrPlaceSlots(root, path)
  : ids.slice(0, grp.length);
 var parts = [];
 for (var i = 0; i < grp.length; i++) {
  if (slots[i]) parts.push(grp[i] + " = '" + q(slots[i]) + "'");
 }
 if (!parts.length) return '';
 var next = '(' + parts.join(' AND ') + ')';
 //rows saved before the flat-country fix kept the city in the state slot:
 //match that legacy shape too until those rows are saved again
 var legacy = [];
 for (var j = 0; j < ids.length && j < grp.length; j++) {
  legacy.push(grp[j] + " = '" + q(ids[j]) + "'");
 }
 if (legacy.join('|') !== parts.join('|')) {
  next = '(' + next + ' OR (' + legacy.join(' AND ') + '))';
 }
 return next;
}

function fltClientCfg() {
 try {
  var pg = (typeof my1uzr !== 'undefined' && my1uzr.worknOnPg) ? window[my1uzr.worknOnPg] : null;
  if (!pg) return {};
  return pg.clientConfig || pg.config || pg.appInfo || {};
 } catch (e) { return {}; }
}

function placeSelCfg(k) {
 var cfgs = fltClientCfg().selectFields || {};
 return cfgs[k] || {};
}

function placeArr(k) {
 return placeSelCfg(k).arr || 'var_ctco,@ctry,x,x,x';
}

function placeDepth(k) {
 var d = Number(placeSelCfg(k).depth);
 return d > 0 ? d : String(placeArr(k)).split(',').length;
}

function placeLabel(k) {
 return (PLACE_META[k] && PLACE_META[k].label) || k;
}

function placeCountryInfo(k) {
 var meta = PLACE_META[k];
 if (!meta) return null;
 var cfgAll = fltClientCfg();
 var cfg = (meta.cntryCfg && cfgAll[meta.cntryCfg]) || cfgAll[meta.countryCfg] || {};
 var raw = cfg.a;
 if (raw === undefined || raw === null || String(raw).trim() === '') return null;
 var want = String(raw).trim();
 var list = Array.isArray(window.var_ctco) ? window.var_ctco : [];
 var id = '';
 if (/^\d+$/.test(want)) {
  id = want;
 } else {
  var wantLc = want.toLowerCase();
  for (var i = 0; i < list.length; i++) {
   var it = list[i] || {};
   if ((it.iso2 && String(it.iso2).toLowerCase() === wantLc) || String(it.a) === want) { id = String(it.a); break; }
  }
 }
 if (!id) return null;
 var row = null;
 for (var j = 0; j < list.length; j++) { if (String((list[j] || {}).a) === id) { row = list[j]; break; } }
 var code = (row && row.iso2) ? String(row.iso2).toUpperCase() : id;
 var canChange = (cfg.canChngeCountry === undefined || cfg.canChngeCountry === null || cfg.canChngeCountry === '')
  ? true
  : Number(cfg.canChngeCountry) === 1;
 return {
  id: id,
  name: (row && (row.e || row.n)) || '',
  code: code,
  canChange: canChange,
  partially: Number(cfg.Partially) === 1,
  mustSelectTillLast: (cfg.mustSelectTillLast === undefined || cfg.mustSelectTillLast === null || cfg.mustSelectTillLast === '')
   ? 1
   : (Number(cfg.mustSelectTillLast) === 0 ? 0 : 1),
  countryField: ''
 };
}

function ensurePlaceLib() {
 if (typeof window.setValByPrprtyDepthToElm === 'function' && typeof window.openDepthSelectionModal === 'function') {
  return Promise.resolve(true);
 }
 if (typeof loadExe2Fn !== 'function') return Promise.resolve(false);
 return Promise.resolve(loadExe2Fn("slCoTal.js", [null, null, null, null, null], [1]))
  .then(function () { return typeof window.setValByPrprtyDepthToElm === 'function'; })
  .catch(function () { return false; });
}

function placeFallbackText(k) {
 return '<span class="text-muted"><i class="fas fa-map-marker-alt me-1"></i>Search By ' + placeLabel(k).toLowerCase() + '</span>';
}

function paintPlace(k) {
 var box = document.getElementById('fltbox-' + k);
 var inp = document.getElementById('flt-' + k);
 if (!box || !inp) return;
 if (typeof window.setValByPrprtyDepthToElm !== 'function' || !inp.value) { box.innerHTML = placeFallbackText(k); return; }
 try {
  //forward the picker config so a later edit / chip click re-opens with the
  //same mustSelectTillLast (0 keeps the mid-level OK button available)
  var pci = placeCountryInfo(k);
  window.setValByPrprtyDepthToElm(inp.id, inp.value, box.id, k, {
   c: placeArr(k),
   canAdd: 0,
   depthForNative: placeDepth(k),
   mustSelectTillLast: pci ? pci.mustSelectTillLast : 1,
   partially: pci ? (pci.partially || pci.mustSelectTillLast === 0) : false
  });
 } catch (e) {
  box.innerHTML = placeFallbackText(k);
 }
}

function liftPlaceModal() {
 //Lift only the backdrop Bootstrap made for the depth picker (it is appended
 //after the filter modal's). Lifting the filter modal's own backdrop leaves it
 //pinned above the filter modal once the picker closes, so the whole page looks
 //frozen. Retry briefly: the picker's backdrop can appear a tick after
 //openDepthSelectionModal() returns.
 var tries = 0;
 (function tick() {
  tries++;
  try {
   var depth = document.querySelector('.modal[id^="depth_select_modal_"]');
   if (!depth) { if (tries < 12) setTimeout(tick, 30); return; }
   var z = typeof window.my1NextLayer === 'function' ? window.my1NextLayer() : 100000;
   depth.style.zIndex = String(z + 1);
   var dlg = depth.querySelector('.modal-dialog');
   if (dlg) dlg.style.zIndex = String(z + 2);
   var bds = document.querySelectorAll('.modal-backdrop');
   if (bds.length > 1) {
    var bd = bds[bds.length - 1];
    bd.style.zIndex = String(z);
    bd.setAttribute('data-mr-lifted', '1');
    return;
   }
  } catch (e) { }
  if (tries < 12) setTimeout(tick, 30);
 })();
}

async function openPlace(k) {
 var box = document.getElementById('fltbox-' + k);
 var inp = document.getElementById('flt-' + k);
 if (!box || !inp) return;
 var ok = await ensurePlaceLib();
 if (!ok || typeof window.openDepthSelectionModal !== 'function') {
  if (typeof showToast === 'function') showToast('Location picker is unavailable', { type: 'error' });
  return;
 }
 var fo = null;
 if (typeof window.mrDepthPickerObject === 'function') {
  try { fo = window.mrDepthPickerObject(k); } catch (e) { fo = null; }
 }
 if (!fo) fo = { e: placeArr(k), f: placeDepth(k) };
 var ci = placeCountryInfo(k);
 if (ci) {
  fo.ctry = ci;
  fo.mustSelectTillLast = ci.mustSelectTillLast;
  //mustSelectTillLast 0 also means a partial path is allowed (mid-level OK)
  fo.partially = ci.partially || ci.mustSelectTillLast === 0;
  //stamp the config on the box so a later bare re-open (chip / pencil edit)
  //still knows whether mid-level OK is allowed
  try {
   box.setAttribute('data-mstl', String(ci.mustSelectTillLast));
   box.setAttribute('data-partial', (ci.partially || ci.mustSelectTillLast === 0) ? '1' : '0');
  } catch (e) { }
 }
 try {
  window.openDepthSelectionModal(inp.id, inp.value, box.id, k, fo);
  liftPlaceModal();
 } catch (e) {
  if (typeof showToast === 'function') showToast('Could not open the location picker', { type: 'error' });
 }
}

async function initPlacePickers() {
 var saved = {};
 try { saved = JSON.parse(localStorage.getItem((window.my1uzr && my1uzr.worknOnPg ? my1uzr.worknOnPg : 'app') + '_marriage_filter') || '{}') || {}; } catch (e) { saved = {}; }
 PLACE_FIELDS.forEach(function (k) {
  var box = document.getElementById('fltbox-' + k);
  var inp = document.getElementById('flt-' + k);
  if (box && box.getAttribute('data-bound') !== '1') {
   box.setAttribute('data-bound', '1');
   box.setAttribute('tabindex', '0');
   box.setAttribute('role', 'button');
   box.style.cursor = 'pointer';
   box.addEventListener('click', function () { openPlace(k); });
   box.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openPlace(k); }
   });
  }
  if (inp && saved[PLACE_FILTER_KEYS[k]]) inp.value = saved[PLACE_FILTER_KEYS[k]];
  if (box) box.innerHTML = placeFallbackText(k);
 });
 await ensurePlaceLib();
 PLACE_FIELDS.forEach(paintPlace);
}

function loadDegrees() {
 const degreeList = document.getElementById('degreeList');
 if (!degreeList) return;

 const degrees = window.var_degres;
 if (!Array.isArray(degrees) || degrees.length === 0) {
  degreeList.innerHTML = '<div class="text-center text-muted p-3">Education list unavailable</div>';
  return;
 }

 let saved = {};
 try { saved = JSON.parse(localStorage.getItem((window.my1uzr && my1uzr.worknOnPg ? my1uzr.worknOnPg : 'app') + "_marriage_filter")) || {}; } catch (e) { saved = {}; }
 const savedDegrees = Array.isArray(saved.degree) ? saved.degree.map(String) : [];

 const allDegrees = degrees.filter(degree => degree.a !== 0 && degree.e);
 const prevChecked = new Set(savedDegrees);

 const writeSelected = () => {
  const hiddenInput = document.getElementById('selectedDegrees');
  if (hiddenInput) hiddenInput.value = Array.from(prevChecked).join(',');
 };

 const render = (searchTerm) => {
  const list = searchTerm ?
   allDegrees.filter(degree => String(degree.e).toLowerCase().includes(searchTerm)) :
   allDegrees;

  if (list.length === 0) {
   degreeList.innerHTML = '<div class="text-center text-muted p-3">No education found</div>';
   return;
  }

  degreeList.innerHTML = list.map(degree => `
        <li class="dropdown-item p-0 filter-item">
            <div class="form-check m-0">
                <input class="form-check-input" type="checkbox" value="${degree.a}" id="deg${degree.a}" ${prevChecked.has(String(degree.a)) ? 'checked' : ''}>
                <label class="form-check-label w-100 d-flex align-items-center" for="deg${degree.a}">${degree.e}</label>
            </div>
        </li>
    `).join('');

  degreeList.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.addEventListener('change', () => {
   if (cb.checked) prevChecked.add(cb.value); else prevChecked.delete(cb.value);
   writeSelected();
   updateDropdownText('degreeDropdown', 'degreeText');
  }));
 };

 render('');
 writeSelected();

 const search = document.getElementById('degreeSearch');
 if (search) {
  let searchTimeout;
  search.addEventListener('input', function () {
   clearTimeout(searchTimeout);
   const term = this.value.trim().toLowerCase();
   searchTimeout = setTimeout(() => render(term), 250);
  });
 }
}

function setupFilterEventListeners() {
 const applyBtn = document.getElementById('applyFilters');
 if (applyBtn) {
  applyBtn.addEventListener('click', applyFilters);
 }

 const resetBtn = document.getElementById('resetFilters');
 if (resetBtn) {
  resetBtn.addEventListener('click', resetFilters);
 }

 const minAge = document.querySelector('input[name="min_age"]');
 const maxAge = document.querySelector('input[name="max_age"]');

 if (minAge && maxAge) {
  minAge.addEventListener('change', function () {
   const min = parseInt(this.value) || 18;
   const max = parseInt(maxAge.value) || 99;
   if (min > max) { maxAge.value = min; }
  });

  maxAge.addEventListener('change', function () {
   const min = parseInt(minAge.value) || 18;
   const max = parseInt(this.value) || 99;
   if (max < min) { minAge.value = max; }
  });
 }

 const minHeight = document.querySelector('input[name="min_height"]');
 const maxHeight = document.querySelector('input[name="max_height"]');

 if (minHeight && maxHeight) {
  minHeight.addEventListener('blur', validateHeight);
  maxHeight.addEventListener('blur', validateHeight);
 }

 document.querySelectorAll('.filter-dropdown-menu input[type="checkbox"]').forEach(checkbox => {
  checkbox.addEventListener('change', function () {
   const dropdownId = this.closest('.filter-dropdown-menu').previousElementSibling.id;
   const textId = dropdownId.replace('Dropdown', 'Text');
   updateDropdownText(dropdownId, textId);
  });
 });
 
 initializeDegreeSelection();
 initializeOccupationSelection();
}

function validateHeight() {
 const input = this;
 const value = input.value.trim();
 if (!value) return;

 const pattern = /^(\d{1,2})(\.(\d{1,2}))?$/;
 if (!pattern.test(value)) {
  showToast('Invalid height format. Use feet (e.g., 5) or feet.inch (e.g., 5.6)', { type: 'error', duration: 3000 });
  input.value = '';
  return;
 }

 if (value.includes('.')) {
  const [feet, inches] = value.split('.');
  if (parseInt(inches) > 11) {
   showToast('Inches must be between 0-11', { type: 'error', duration: 3000 });
   input.value = '';
  }
 }
}

function resetFilters() {
 document.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
 document.querySelectorAll('input[type="text"], input[type="number"]').forEach(input => { input.value = ''; });
 document.querySelectorAll('input[type="hidden"][id^="flt-sel-"], input[type="hidden"][id="selectedDegrees"]').forEach(input => { input.value = ''; });

 const degreeText = document.getElementById('degreeText');
 const hiddenDegree = document.getElementById('selectedDegrees');
 if (degreeText) degreeText.innerHTML = '<i class="fas fa-graduation-cap me-2"></i>Select Education';
 if (hiddenDegree) hiddenDegree.value = '';

 const occupationText = document.getElementById('occupationText');
 const hiddenOccupation = document.getElementById('selectedOccupations');
 if (occupationText) occupationText.innerHTML = '<i class="fas fa-briefcase me-2"></i>Select Occupation';
 if (hiddenOccupation) hiddenOccupation.value = '';
 
 const specificProfileId = document.querySelector('input[name="specific_profile_id"]');
 if (specificProfileId) { specificProfileId.value = ''; specificProfileId.classList.remove('is-invalid'); }

 initializeDropdownTexts();

 PLACE_FIELDS.forEach(function (k) { var inp = document.getElementById('flt-' + k); if (inp) inp.value = ''; });
 PLACE_FIELDS.forEach(paintPlace);

 const storageKey = (window.my1uzr && my1uzr.worknOnPg ? my1uzr.worknOnPg : 'app') + "_marriage_filter";
 try { localStorage.removeItem(storageKey); } catch (e) { console.error('Error clearing filters:', e); }

 loadDegrees();

 const container = document.getElementById('profiles-container');
 if (container) {
  container.innerHTML = `
   <div class="col-12 text-center p-5">
    <div class="spinner-border text-primary" role="status" style="width: 3rem; height: 3rem;">
     <span class="visually-hidden">Loading...</span>
    </div>
    <p class="mt-3 text-muted">Resetting filters...</p>
   </div>
  `;
 }

 const modalElement = document.getElementById('filterModal');
 if (modalElement) {
  const modal = bootstrap.Modal.getInstance(modalElement);
  if (modal) {
   modalElement.addEventListener('hidden.bs.modal', function once() {
    modalElement.removeEventListener('hidden.bs.modal', once);
    if (typeof window.__mrSyncModalBackdrops === 'function') {
     window.__mrSyncModalBackdrops();
    } else {
     document.querySelectorAll('.modal-backdrop').forEach(function (b) { b.remove(); });
     document.body.classList.remove('modal-open');
     document.body.style.removeProperty('overflow');
     document.body.style.removeProperty('padding-right');
    }
   }, { once: true });
   modal.hide();
  }
 }

 profilesData = [];
 hasMore = true;
 currentPage = 0;

 //reset also clears the active-filter badge on the nav's filter button:
 //no active filters means no badge (git/mr.js reads P.activeFilters)
 try {
  var wk = (typeof my1uzr !== 'undefined' && my1uzr && my1uzr.worknOnPg) ? window[my1uzr.worknOnPg] : null;
  if (wk) wk.activeFilters = {};
 } catch (e) { }
 if (typeof window.__mrUpdateFilterBadge === 'function') { try { window.__mrUpdateFilterBadge(); } catch (e) { } }

 pullNwProfiles(null, true).then(result => {
  if (result && result.profiles) {
   profilesData = result.profiles;
   hasMore = result.hasMore;
   
   if (container) {
     container.innerHTML = '';
     if (typeof createEmptyProfileCard === 'function') container.appendChild(createEmptyProfileCard());
     profilesData.forEach(profile => {
      const profileCard = window.createProfileCard(profile);
      container.appendChild(profileCard);
     });
     if (window.mrImg) window.mrImg.hydrate(container);
    }
   
   const loaderContainer = document.getElementById('loader-container');
   if (loaderContainer) {
    if (hasMore) {
     loaderContainer.innerHTML = '<div class="text-center text-muted p-3">Scroll down for more profiles...</div>';
    } else {
     loaderContainer.innerHTML = '';
    }
   }
   
   showToast('All filters reset', { type: 'info', duration: 2000 });
  } else {
   throw new Error('Failed to load profiles');
  }
 }).catch(error => {
  console.error('Error resetting filters:', error);
  if (container) {
   container.innerHTML = `
    <div class="col-12">
     <div class="alert alert-danger text-center">
      <i class="fas fa-exclamation-triangle me-2"></i>
      Error loading profiles. Please refresh the page.
     </div>
    </div>
   `;
  }
 });
}

function getDegreeValues() {
 const hiddenInput = document.getElementById('selectedDegrees');
 if (hiddenInput && hiddenInput.value) {
  return hiddenInput.value.split(',').filter(v => v.trim() !== '');
 }
 return [];
}

function getSelectedValuesFromDropdown(dropdownId) {
 const dropdown = document.getElementById(dropdownId);
 if (!dropdown) return [];
 const menu = dropdown.nextElementSibling;
 const checkboxes = menu.querySelectorAll('input[type="checkbox"]:checked');
 return Array.from(checkboxes).map(cb => cb.value);
}

function getInputValue(name) {
 const input = document.querySelector(`input[name="${name}"]`);
 return input ? input.value.trim() : '';
}

window.filterResultsUpdated = function(filteredProfiles) {
 console.log('filterResultsUpdated called with', filteredProfiles?.length || 0, 'profiles');
 
 try {
  const container = document.getElementById('profiles-container');
  if (!container) { return; }
  
  container.innerHTML = '';
  if (typeof createEmptyProfileCard === 'function') container.appendChild(createEmptyProfileCard());
  
  if (filteredProfiles && filteredProfiles.length > 0) {
   filteredProfiles.forEach(profile => {
    const profileCard = createProfileCard(profile);
    container.appendChild(profileCard);
   });
   if (window.mrImg) window.mrImg.hydrate(container);
   
   const loaderContainer = document.getElementById('loader-container');
   if (loaderContainer) { loaderContainer.innerHTML = ''; }
   
   hasMore = false;
   currentPage = 0;
   
  } else {
   container.innerHTML = `
    <div class="col-12">
     <div class="alert alert-info text-center">
      <i class="fas fa-info-circle me-2"></i>
      No profiles found matching your filters. Try adjusting your criteria.
     </div>
    </div>
   `;
  }
 } catch (error) {
  console.error('Error in filterResultsUpdated:', error);
 }
};

async function fetchFilteredRecords(filters) {
 try {
  const whereConditions = [];
  
  if (filters.specific_profile_id) {
   whereConditions.push(`w = '${filters.specific_profile_id}'`);
  }
  
  if (!filters.specific_profile_id) {
   var d2 = fltrDefs();
   d2.cols.forEach(function (k) {
    var f = d2.fields[k];
    if (!f) return;
    if (f.type === 'multi') {
     var vals = filters[f.param] || [];
     if (vals.length) {
      if (f.op === 'like') whereConditions.push('(' + vals.map(function (v) { return f.column + " LIKE '%" + v + "%'"; }).join(' OR ') + ')');
      else whereConditions.push(f.column + ' IN (' + vals.join(',') + ')');
     }
    } else if (f.type === 'place') {
     var pc = placeSqlCondition(k, filters[f.param]);
     if (pc) whereConditions.push(pc);
    } else if (f.type === 'agerange') {
     var cd = new Date();
     if (filters[f.paramMin]) { var dMin = new Date(); dMin.setFullYear(cd.getFullYear() - parseInt(filters[f.paramMin])); whereConditions.push("g <= '" + convertDateFormatToComputer(dMin) + "'"); }
     if (filters[f.paramMax]) { var dMax = new Date(); dMax.setFullYear(cd.getFullYear() - parseInt(filters[f.paramMax])); whereConditions.push("g >= '" + convertDateFormatToComputer(dMax) + "'"); }
    } else if (f.type === 'range') {
     var lo = filters[f.paramMin], hi = filters[f.paramMax], col = f.column;
     if (lo && hi) whereConditions.push(col + ' BETWEEN ' + parseFloat(lo) + ' AND ' + parseFloat(hi));
     else if (lo) whereConditions.push(col + ' >= ' + parseFloat(lo));
     else if (hi) whereConditions.push(col + ' <= ' + parseFloat(hi));
    } else if (f.type === 'text') {
     if (filters[f.param]) whereConditions.push(f.column + " = '" + filters[f.param] + "'");
    }
   });
  }
  
  const whereClause = whereConditions.length > 0 ? whereConditions.join(' AND ') : '';
  profilesData = [];
  const result = await pullNwProfiles(whereClause, true);
  
  if (result && result.profiles) {
   window[my1uzr.worknOnPg].filteredProfiles = result.profiles;
   profilesData = result.profiles;
   hasMore = result.hasMore;
   
   const container = document.getElementById('profiles-container');
   if (container) { 
     container.innerHTML = ''; 
     if (typeof createEmptyProfileCard === 'function') container.appendChild(createEmptyProfileCard()); 
     if (result.profiles.length > 0) { 
       result.profiles.forEach(profile => { 
         const profileCard = createProfileCard(profile); 
         container.appendChild(profileCard); 
       }); 
       if (window.mrImg) window.mrImg.hydrate(container); 
     } else { 
       container.innerHTML = `<div class="col-12"><div class="alert alert-info text-center"><i class="fas fa-info-circle me-2"></i>No profiles found matching your filters. Try adjusting your criteria.</div></div>`; 
     } 
   }
   
   const loaderContainer = document.getElementById('loader-container');
   if (loaderContainer) { loaderContainer.innerHTML = ''; }
   hasMore = false;
   currentPage = 0;
   
   const count = result.profiles.length;
   showToast(`Found ${count} matching profiles`, {type: 'success',duration: 3000});
   return result.profiles;
  } else { throw new Error(result?.ms || 'Failed to fetch records'); }
 } catch (error) { console.error('Error fetching filtered records:', error); throw error; }
}

// Make functions globally available
window.showFilterBox = showFilterBox;
window.applyFilters = applyFilters;
window.resetFilters = resetFilters;
window.fetchFilteredRecords = fetchFilteredRecords;