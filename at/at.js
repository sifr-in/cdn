// at — attendance app (independent of mi/mr). User shell ported from the
// old cmn/at.js (my1e3) to my1e4; admin shell is at_.js, entered via the
// localStorage view preference through My1Ctr moduLst actions (title click)
// separate at_.html page. Config comes from the core (window.my1DaReady).
const tblsRequired = ["f", "fp", "c", "fn44"];
const moduLst = [
 { a: ",43,", b: "Add Class", c: "fa-plus", d: "atAdminAddClass", e: "#0d6efd" },
 { a: ",44,", b: "Mark Attendance", c: "fa-clipboard-check", d: "atAdminMarking", e: "#198754" },
 { a: ",44,", b: "Attendance Reports", c: "fa-file-pdf", d: "atAdminReports", e: "#dc3545" },
 { a: ",45,", b: "My Attendance", c: "fa-calendar-check", d: "atStudentHome", e: "#0d6efd" }
];
const inTbls = [];
const cust_const = [];
const sho_da_tkLimit = 1;
const cacheStrategy = 1;
let appData = {};
let admCfg = {};

moduLst.hook = "onModuLstAllowed";
window[my1uzr.worknOnPg].moduLst = moduLst;
window[my1uzr.worknOnPg].onModuLstAllowed = function (allowedModules) {
 window[my1uzr.worknOnPg].allowedModulesMenuItems = allowedModules || [];
 delete allowedModules.hook;
 atRouteAfterLogin(allowedModules);
};
// My1Ctr menu dispatch: admin actions open this app in admin mode.
window.openAdminFromMenu = function (action) {
 if (action === "atStudentHome") {
  var cardsBox = document.getElementById("at_class_cards_container");
  if (cardsBox) cardsBox.scrollIntoView({ behavior: "smooth" });
  return;
 }
 atStoreView("admin");
 try { if (action) localStorage.setItem("atViewAction", action); } catch (e) { }
 window.location.reload();
};

// Post-login routing (run once): teacher (fn43/44 permit) -> admin view;
// student -> user init, and directly open the Add-Student modal when no
// local student record exists yet. Called from onModuLstAllowed after
// password login, or directly at boot when already logged in.
let __atRouted = false;
async function atRouteAfterLogin(allowedModules) {
 if (__atRouted) return;
 __atRouted = true;
 if (atAdminMode) {
  var adminIsTeacher = (allowedModules || []).some(function (m) { return m.d === "atAdminMarking" || m.d === "atAdminAddClass"; });
  if (!adminIsTeacher) {
   atStoreView("student");
   window.location.replace(window.location.pathname);
   return;
  }
  if (typeof window.__atAdminInit === "function") await window.__atAdminInit(appData, admCfg);
  if (atAdminAction === "atAdminAddClass") {
   var clsModalAdm = document.getElementById("at_class_modal");
   if (clsModalAdm) atShowModal(clsModalAdm);
  }
  return;
 }
 var isTeacher = (allowedModules || []).some(function (m) { return m.d === "atAdminMarking" || m.d === "atAdminAddClass"; });
 if (isTeacher && atStoredView() !== "student") {
  atStoreView("admin");
  window.location.replace(window.location.pathname);
  return;
 }
 if (typeof shoAppInit === "function") await shoAppInit(appData);
 if (!savedStudents.length) {
  var clsModal = document.getElementById("at_class_modal");
  if (clsModal) atShowModal(clsModal);
 }
}
// PWA: view state lives in localStorage (per logged-in user), never in URL
// params. Ctr admin actions store the preference + pending action, reload.
function atViewKey() {
 var u = window.my1uzr || {};
 return "atView" + (u.mo ? "_" + String(u.mo).replace(/\./g, "_") + "_" + (u.mc || "") : "");
}
function atStoredView() {
 try { return localStorage.getItem(atViewKey()); } catch (e) { return null; }
}
function atStoreView(v) {
 try { localStorage.setItem(atViewKey(), v); } catch (e) { }
}
const atAdminMode = atStoredView() === "admin";
const atAdminAction = (function () {
 try {
  var a = localStorage.getItem("atViewAction");
  localStorage.removeItem("atViewAction");
  return a || "";
 } catch (e) { return ""; }
})();

function atBindCtrTitle() {
 var openCtr = function () {
  (async () => { await loadExe2Fn(8, ['dv_to_set_open_my1ctr_processed', 0, 1, 2], [1]); })();
 };
 ["at_brand_title", "at_profile_icon"].forEach(function (id) {
  var el = document.getElementById(id);
  if (el) el.addEventListener("click", openCtr);
 });
}
function atBuildDomFromHtml(html) {
 var wrap = document.createElement("div");
 wrap.innerHTML = html;
 while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
 atBindCtrTitle();
}
function atUpperDiv(v) {
 return String(v == null ? "" : v).trim().toUpperCase();
}
function atEscHtml(v) {
 return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
  return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
 });
}
function atSameDiv(a, b) {
 return atUpperDiv(a) === atUpperDiv(b);
}
// Academic-session helpers. The session start rule is stored per owner in the
// app 0.da as "academicYearStart": "DD-MM" (day-month). Never guess when it is
// missing or invalid: block the operation with a clear config error instead.
function atParseAcademicYearStart(raw) {
 if (typeof raw !== "string") return null;
 const m = raw.trim().match(/^(\d{1,2})-(\d{1,2})$/);
 if (!m) return null;
 const day = parseInt(m[1], 10);
 const month = parseInt(m[2], 10);
 if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) return null;
 const probe = new Date(2000, month - 1, day);
 if (probe.getFullYear() !== 2000 || probe.getMonth() !== month - 1 || probe.getDate() !== day) return null;
 const pad = function (n) { return n < 10 ? "0" + n : String(n); };
 return { day: day, month: month, text: pad(day) + "-" + pad(month) };
}
function atDateOnly(d) {
 return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function atAdmConfigFromCore() {
 try {
  const w = window[my1uzr.worknOnPg];
  if (w && w.clientConfigByAdm && typeof w.clientConfigByAdm === "object") return w.clientConfigByAdm;
 } catch (e) { }
 return (typeof admCfg === "object" && admCfg) ? admCfg : {};
}
function atSessionForStartYear(parsed, startYear) {
 const start = new Date(startYear, parsed.month - 1, parsed.day);
 const next = new Date(startYear + 1, parsed.month - 1, parsed.day);
 const end = new Date(next.getTime());
 end.setDate(end.getDate() - 1);
 const years = [];
 for (let y = start.getFullYear(); y <= end.getFullYear(); y++) {
  const yy = String(y).slice(-2);
  if (years.indexOf(yy) === -1) years.push(yy);
 }
 return {
  ok: true,
  startDay: parsed.day,
  startMonth: parsed.month,
  startText: parsed.text,
  startYear: startYear,
  startDate: start,
  endDate: end,
  years: years
 };
}
function atSessionInfoForRef(refDate) {
 const cfg = atAdmConfigFromCore();
 const parsed = atParseAcademicYearStart(cfg.academicYearStart);
 if (!parsed) {
  return {
   ok: false,
   error: 'academicYearStart is missing or invalid in 0.da; configure "academicYearStart": "DD-MM".'
  };
 }
 const ref = refDate ? atDateOnly(new Date(refDate)) : atDateOnly(new Date());
 const y = ref.getFullYear();
 const startThis = new Date(y, parsed.month - 1, parsed.day);
 const startYear = ref.getTime() < startThis.getTime() ? y - 1 : y;
 return atSessionForStartYear(parsed, startYear);
}
window.atSessionInfo = function (refDate) {
 return atSessionInfoForRef(refDate);
};
window.atDateYearSuffix = function (date) {
 return String((date || new Date()).getFullYear()).slice(-2);
};
window.atSessionValidateDate = function (date) {
 const active = atSessionInfoForRef(new Date());
 if (!active.ok) return active;
 const d = date ? atDateOnly(new Date(date)) : atDateOnly(new Date());
 if (isNaN(d.getTime())) return { ok: false, error: "invalid date;" };
 const inSession = d.getTime() >= active.startDate.getTime() && d.getTime() <= active.endDate.getTime();
 return {
  ok: true,
  session: active,
  date: d,
  inSession: inSession,
  yearSuffix: String(d.getFullYear()).slice(-2)
 };
};
window.atSessionRangeText = function (session) {
 if (!session || !session.ok) return "";
 const fmt = function (d) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
 };
 return fmt(session.startDate) + " - " + fmt(session.endDate);
};
window.atShowConfigError = function (msg) {
 const text = msg || 'academicYearStart is missing or invalid in 0.da; configure "academicYearStart": "DD-MM".';
 try {
  if (window.my1Modal && typeof window.my1Modal.ok === "function") {
   window.my1Modal.ok(text, { title: "Configuration error", tone: "error" });
  } else if (typeof showOKmodal === "function") {
   showOKmodal(text);
  }
 } catch (e) { console.error(text); }
 return null;
};
window.atRequireSession = function (refDate) {
 const info = atSessionInfoForRef(refDate || new Date());
 if (!info || !info.ok) return window.atShowConfigError(info && info.error);
 return info;
};
function atLectureColor(j) {
 const n = parseInt(j, 10);
 const colors = ["primary", "success", "warning", "info", "secondary"];
 return colors[((!isNaN(n) && n >= 0) ? n : 0) % colors.length];
}
function atLectureBootstrapColor(j) {
 return atLectureColor(j);
}
function atAttendanceSummaryHtml(classInfo, lectures) {
 const info = classInfo || {};
 const list = (lectures && lectures.length ? lectures : [info.j]).map(function (j) {
  const n = parseInt(j, 10);
  return (!isNaN(n) && n >= 0) ? n : 0;
 }).sort(function (a, b) { return a - b; });
 const seen = {};
 const unique = list.filter(function (j) {
  if (seen[j]) return false;
  seen[j] = 1;
  return true;
 });
 const esc = typeof atEscHtml === "function" ? atEscHtml : function (v) { return String(v == null ? "" : v); };
 const classNm = esc(info.className);
 const divNm = esc(atUpperDiv(info.division));
 const subjectNm = esc(info.subjectName);
 const chips = unique.map(function (j) {
  return '<span class="badge rounded-pill text-bg-' + atLectureBootstrapColor(j) + '">(' + (j + 1) + ')</span>';
 }).join(' ');
 return '<div class="d-flex flex-column gap-1">' +
  '<div class="d-flex flex-wrap align-items-center gap-2">' +
   '<span class="fw-semibold">' + classNm + '</span>' +
   '<span class="badge rounded-pill text-bg-secondary">[' + divNm + ']</span>' +
  '</div>' +
  '<div class="d-flex flex-wrap align-items-center gap-2 small">' +
   '<span class="text-truncate" title="' + subjectNm + '">' + subjectNm + '</span>' +
   '<span class="d-inline-flex flex-wrap gap-1">' + chips + '</span>' +
  '</div>' +
 '</div>';
}
function atHideAllModals() {
 document.querySelectorAll(".modal.show").forEach(function (el) {
  if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
   const inst = bootstrap.Modal.getInstance(el);
   if (inst) { inst.hide(); return; }
  }
  el.classList.remove("show");
 });
}
function atRollStatusButtonClass(status) {
 const s = String(status);
 return s === "1" ? "btn-success" : s === "2" ? "btn-danger" : "btn-secondary";
}
function atSetRollCircleStatus(rollCircle, status) {
 if (!rollCircle) return;
 rollCircle.dataset.status = String(status);
 rollCircle.className = "btn at_roll_circle rounded-circle p-0 d-flex align-items-center justify-content-center fw-bold " + atRollStatusButtonClass(status);
}
function atModalElement(modalOrId) {
 return typeof modalOrId === "string" ? document.getElementById(modalOrId) : modalOrId;
}
function atShowModal(modalOrId) {
 const el = atModalElement(modalOrId);
 if (!el) return null;
 if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
  const inst = bootstrap.Modal.getOrCreateInstance(el);
  inst.show();
  return inst;
 }
 el.classList.add("show");
 return null;
}
function atHideModal(modalOrId) {
 const el = atModalElement(modalOrId);
 if (!el) return;
 if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
  const inst = bootstrap.Modal.getInstance(el);
  if (inst) {
   inst.hide();
   return;
  }
 }
 el.classList.remove("show");
}
function atRemoveModal(el) {
 if (!el) return;
 if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
  const inst = bootstrap.Modal.getInstance(el);
  if (inst) {
   el.addEventListener("hidden.bs.modal", function () { el.remove(); }, { once: true });
   inst.hide();
   return;
  }
 }
 el.remove();
}
function atBindDivisionUpper(input) {
 if (!input || input.dataset.atDivUpperBound === "1") return;
 input.dataset.atDivUpperBound = "1";
 input.classList.add("text-uppercase");
 const toUpper = function () {
  const upper = String(input.value || "").toUpperCase();
  if (input.value !== upper) input.value = upper;
 };
 input.addEventListener("input", toUpper);
 input.addEventListener("blur", toUpper);
 toUpper();
}
function atEnsureSelectionModalUI(modal, placeholder, emptyText) {
 if (!modal) return null;
 const body = modal.querySelector(".modal-body");
 if (!body) return null;
 const tableWrap = body.querySelector(".table-responsive");
 if (tableWrap) tableWrap.classList.add("border", "rounded-3");
 const table = body.querySelector("table");
 if (table) table.classList.add("table", "table-hover", "table-sm", "align-middle", "mb-0");
 let searchWrap = modal.querySelector(".at_list_search");
 if (!searchWrap) {
  searchWrap = document.createElement("div");
  searchWrap.className = "at_list_search input-group mb-2";
  searchWrap.innerHTML = '<span class="input-group-text"><i class="fa-solid fa-magnifying-glass"></i></span><input type="search" class="form-control at_list_search_input" autocomplete="off"><button type="button" class="btn btn-outline-secondary at_list_search_clear d-none" aria-label="Clear search"><i class="fa-solid fa-xmark"></i></button>';
  if (tableWrap) tableWrap.parentNode.insertBefore(searchWrap, tableWrap);
  else body.appendChild(searchWrap);
 }
 const input = searchWrap.querySelector(".at_list_search_input");
 input.placeholder = placeholder;
 input.setAttribute("aria-label", placeholder);
 let emptyEl = modal.querySelector(".at_list_empty");
 if (!emptyEl) {
  emptyEl = document.createElement("div");
  emptyEl.className = "at_list_empty alert alert-light border text-center small mb-0";
  body.appendChild(emptyEl);
 }
 emptyEl.textContent = emptyText;
 return { input: input, emptyEl: emptyEl, tableWrap: tableWrap };
}
function atPopulateSelectionModal(modal, items, onSelect) {
 if (!modal) return;
 const tbody = modal.querySelector("tbody");
 if (!tbody) return;
 const isSubject = modal.id === "at_subject_selection_modal";
 const ui = atEnsureSelectionModalUI(
  modal,
  isSubject ? "Search subject..." : "Search class...",
  isSubject ? "No matching subjects found." : "No matching classes found."
 );
 const searchInput = ui && ui.input;
 const emptyEl = ui && ui.emptyEl;
 const clearBtn = modal.querySelector(".at_list_search_clear");
 tbody.innerHTML = "";
 (items || []).forEach(function (item) {
  const row = document.createElement("tr");
  row.className = "at_clickable";
  row.innerHTML = `<td>${item.n}</td>`;
  row.dataset.id = item.a;
  row.dataset.name = item.n;
  row.addEventListener("click", function () { onSelect(row); });
  tbody.appendChild(row);
 });
 if (searchInput) {
  searchInput.value = "";
  const applyFilter = function () {
   const q = String(searchInput.value || "").trim().toLowerCase();
   let visible = 0;
   tbody.querySelectorAll("tr").forEach(function (row) {
    const match = !q || (row.textContent || "").toLowerCase().includes(q);
    row.classList.toggle("d-none", !match);
    if (match) visible++;
   });
   if (emptyEl) emptyEl.classList.toggle("d-none", visible > 0);
   if (ui && ui.tableWrap) ui.tableWrap.classList.toggle("d-none", visible === 0);
   if (clearBtn) clearBtn.classList.toggle("d-none", q === "");
  };
  searchInput.oninput = applyFilter;
  searchInput.onsearch = applyFilter;
  if (clearBtn) clearBtn.onclick = function () { searchInput.value = ""; applyFilter(); searchInput.focus(); };
  applyFilter();
 } else if (emptyEl) {
  emptyEl.classList.add("d-none");
 }
 atShowModal(modal);
}
if (atAdminMode) {
 atBuildDomFromHtml("<div id=\"loader\" class=\"at_loader position-fixed top-0 start-0 w-100 h-100 align-items-center justify-content-center bg-body bg-opacity-75\">\n  <div class=\"spinner-border text-primary\" role=\"status\"><span class=\"visually-hidden\">Loading...</span></div>\n</div>\n\n<div id=\"at_config_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_config_modal_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_config_modal_title\">Configuration</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <div class=\"at_form_group mb-3\">\n          <label class=\"form-label\" for=\"at_volume_control\">Volume Control</label>\n          <input type=\"range\" class=\"form-range\" id=\"at_volume_control\" min=\"0\" max=\"100\" value=\"50\">\n        </div>\n        <div class=\"d-grid gap-2\">\n          <button type=\"button\" class=\"btn btn-primary\" id=\"at_add_class_btn\"><i class=\"fa-solid fa-plus me-2\"></i>Add Class</button>\n          <button type=\"button\" class=\"btn btn-outline-secondary\" id=\"at_admin_back_btn\"><i class=\"fa-solid fa-arrow-left me-2\"></i>Back to Students</button>\n          <button type=\"button\" class=\"btn btn-outline-primary\" id=\"at_install_PWA\"><i class=\"fa-solid fa-download me-2\"></i>Install as App</button>\n        </div>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_class_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_class_modal_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_class_modal_title\">Add Class Information</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <form id=\"at_class_form\">\n          <div class=\"at_form_group mb-3\">\n            <label class=\"form-label\" for=\"at_select_class\">Class:</label>\n            <input type=\"text\" id=\"at_select_class\" class=\"form-control\" readonly placeholder=\"Select class\" aria-label=\"Class\">\n          </div>\n          <div class=\"at_form_group mb-3 row g-2\">\n            <div class=\"col-4\">\n              <label class=\"form-label\" for=\"at_select_division\">Division:</label>\n              <input type=\"text\" id=\"at_select_division\" class=\"form-control text-uppercase\" placeholder=\"Division\" maxlength=\"1\" aria-label=\"Division\" autocomplete=\"off\">\n            </div>\n            <div class=\"col-8\">\n              <label class=\"form-label\" for=\"at_start_roll\">Start Roll No.:</label>\n              <input type=\"text\" id=\"at_start_roll\" class=\"form-control\" inputmode=\"numeric\" placeholder=\"Start roll no.\" aria-label=\"Start roll number\" autocomplete=\"off\">\n            </div>\n          </div>\n          <div class=\"at_form_group mb-3\">\n            <label class=\"form-label\" for=\"at_select_subject\">Subject:</label>\n            <input type=\"text\" id=\"at_select_subject\" class=\"form-control\" readonly placeholder=\"Select subject\" aria-label=\"Subject\">\n          </div>\n          <div class=\"d-flex justify-content-end\">\n            <button type=\"button\" class=\"btn btn-primary\" id=\"at_save_class_info\">Save</button>\n          </div>\n        </form>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_class_selection_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_class_selection_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_class_selection_title\">Select Class</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <div class=\"table-responsive\">\n          <table id=\"at_class_table\" class=\"table table-hover table-sm align-middle mb-0\">\n            <tbody>\n              <!-- Classes will be loaded here -->\n            </tbody>\n          </table>\n        </div>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_subject_selection_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_subject_selection_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_subject_selection_title\">Select Subject</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <div class=\"table-responsive\">\n          <table id=\"at_subject_table\" class=\"table table-hover table-sm align-middle mb-0\">\n            <tbody>\n              <!-- Subjects will be loaded here -->\n            </tbody>\n          </table>\n        </div>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_roll_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_roll_modal_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_roll_modal_title\">Mark Attendance</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <div class=\"at_bulk_status_selector d-flex flex-nowrap gap-3 mb-2 overflow-auto pb-1\">\n          <label class=\"form-check form-check-inline d-inline-flex align-items-center gap-1 mb-0 text-nowrap\">\n            <input class=\"form-check-input mt-0\" type=\"radio\" name=\"bulk_status\" value=\"0\">\n            <span class=\"d-inline-block rounded-circle p-2 bg-secondary\"></span>\n            <span>None</span>\n          </label>\n          <label class=\"form-check form-check-inline d-inline-flex align-items-center gap-1 mb-0 text-nowrap\">\n            <input class=\"form-check-input mt-0\" type=\"radio\" name=\"bulk_status\" value=\"1\">\n            <span class=\"d-inline-block rounded-circle p-2 bg-success\"></span>\n            <span>Present</span>\n          </label>\n          <label class=\"form-check form-check-inline d-inline-flex align-items-center gap-1 mb-0 text-nowrap\">\n            <input class=\"form-check-input mt-0\" type=\"radio\" name=\"bulk_status\" value=\"2\">\n            <span class=\"d-inline-block rounded-circle p-2 bg-danger\"></span>\n            <span>Absent</span>\n          </label>\n        </div>\n        <div id=\"at_roll_details_container\" class=\"at_roll_details_container mb-2\"></div>\n        <div id=\"at_roll_grid_container\" class=\"at_roll_grid_container d-flex flex-wrap gap-2\">\n          <!-- Roll circles will be inserted here by JavaScript -->\n        </div>\n      </div>\n      <div class=\"modal-footer\">\n        <button type=\"button\" id=\"at_roll_cancel\" class=\"btn btn-secondary\">Cancel</button>\n        <button type=\"button\" id=\"at_roll_save\" class=\"btn btn-primary\">Save</button>\n      </div>\n    </div>\n  </div>\n</div>\n\n<header class=\"navbar navbar-dark bg-primary sticky-top px-3 py-2\">\n  <div class=\"d-flex justify-content-center\">\n    <button type=\"button\" class=\"btn btn-light rounded-circle d-flex align-items-center justify-content-center p-2 position-relative\" id=\"at_profile_icon\" aria-label=\"Profile\">\n      <i class=\"fa-solid fa-user\"></i>\n      <span class=\"position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger\" id=\"at_notification_badge_1\">0</span>\n    </button>\n  </div>\n  <div class=\"fw-bold text-center flex-grow-1 user-select-none at_clickable\" id=\"at_brand_title\" role=\"button\">attendance</div>\n  <div class=\"d-flex justify-content-center\">\n    <button type=\"button\" class=\"btn btn-light rounded-circle d-flex align-items-center justify-content-center p-2 position-relative\" id=\"at_settings_icon\" aria-label=\"Settings\">\n      <i class=\"fa-solid fa-gear\"></i>\n      <span class=\"position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger\" id=\"at_notification_badge_3\">0</span>\n    </button>\n  </div>\n</header>\n\n<main class=\"container-fluid py-2\">\n  <div id=\"at_class_cards_container\" class=\"row g-2\">\n    <!-- Cards will be loaded here -->\n  </div>\n</main>");
} else {
 atBuildDomFromHtml("<div id=\"loader\" class=\"at_loader position-fixed top-0 start-0 w-100 h-100 align-items-center justify-content-center bg-body bg-opacity-75\">\n  <div class=\"spinner-border text-primary\" role=\"status\"><span class=\"visually-hidden\">Loading...</span></div>\n</div>\n\n<div id=\"at_config_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_config_modal_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_config_modal_title\">Configuration</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <div class=\"at_form_group mb-3\">\n          <label class=\"form-label\" for=\"at_volume_control\">Volume Control</label>\n          <input type=\"range\" class=\"form-range\" id=\"at_volume_control\" min=\"0\" max=\"100\" value=\"50\">\n        </div>\n        <div class=\"d-grid gap-2\">\n          <button type=\"button\" class=\"btn btn-primary\" id=\"at_add_student_btn\"><i class=\"fa-solid fa-plus me-2\"></i>Add Student</button>\n          <button type=\"button\" class=\"btn btn-outline-primary\" id=\"at_install_PWA\"><i class=\"fa-solid fa-download me-2\"></i>Install as App</button>\n          <button type=\"button\" class=\"btn btn-outline-secondary\" id=\"pull_attendance\"><i class=\"fa-solid fa-cloud-arrow-down me-2\"></i>Get All Attendance</button>\n        </div>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_class_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_class_modal_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_class_modal_title\">Add Student Information</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <form id=\"at_class_form\">\n          <div class=\"at_form_group mb-3 row g-2\">\n            <div class=\"col-12 col-sm-5\">\n              <label class=\"form-label\" for=\"at_select_class\">Class:</label>\n              <input type=\"text\" id=\"at_select_class\" class=\"form-control\" readonly placeholder=\"Select class\">\n            </div>\n            <div class=\"col-4 col-sm-3\">\n              <label class=\"form-label\" for=\"at_select_division\">Division:</label>\n              <input type=\"text\" id=\"at_select_division\" class=\"form-control text-uppercase\" placeholder=\"Division\" maxlength=\"1\" autocomplete=\"off\">\n            </div>\n            <div class=\"col-8 col-sm-4\">\n              <label class=\"form-label\" for=\"at_roll_number\">Roll No:</label>\n              <input type=\"text\" id=\"at_roll_number\" class=\"form-control\" inputmode=\"numeric\" placeholder=\"Roll number\">\n            </div>\n          </div>\n          <div class=\"at_form_group mb-3 row g-2\">\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_first_name\">First Name (English):</label>\n              <input type=\"text\" id=\"at_first_name\" class=\"form-control at_name_english\" placeholder=\"First name in English\">\n            </div>\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_first_name_local\">First Name (Local):</label>\n              <input type=\"text\" id=\"at_first_name_local\" class=\"form-control\" placeholder=\"First name in local language\">\n            </div>\n          </div>\n          <div class=\"at_form_group mb-3 row g-2\">\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_last_name\">Last Name (English):</label>\n              <input type=\"text\" id=\"at_last_name\" class=\"form-control at_name_english\" placeholder=\"Last name in English\">\n            </div>\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_last_name_local\">Last Name (Local):</label>\n              <input type=\"text\" id=\"at_last_name_local\" class=\"form-control\" placeholder=\"Last name in local language\">\n            </div>\n          </div>\n          <div class=\"at_form_group mb-3 row g-2\">\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_fathers_name\">Father's Name (English):</label>\n              <input type=\"text\" id=\"at_fathers_name\" class=\"form-control at_name_english\" placeholder=\"Father's name in English\">\n            </div>\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_fathers_name_local\">Father's Name (Local):</label>\n              <input type=\"text\" id=\"at_fathers_name_local\" class=\"form-control\" placeholder=\"Father's name in local language\">\n            </div>\n          </div>\n          <div class=\"at_form_group mb-3 row g-2\">\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_mothers_name\">Mother's Name (English):</label>\n              <input type=\"text\" id=\"at_mothers_name\" class=\"form-control at_name_english\" placeholder=\"Mother's name in English\">\n            </div>\n            <div class=\"col\">\n              <label class=\"form-label\" for=\"at_mothers_name_local\">Mother's Name (Local):</label>\n              <input type=\"text\" id=\"at_mothers_name_local\" class=\"form-control\" placeholder=\"Mother's name in local language\">\n            </div>\n          </div>\n          <div class=\"d-flex justify-content-end\">\n            <button type=\"button\" class=\"btn btn-primary\" id=\"at_save_class_info\">Save</button>\n          </div>\n        </form>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_class_selection_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_class_selection_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_class_selection_title\">Select Class</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\">\n        <div class=\"table-responsive\">\n          <table id=\"at_class_table\" class=\"table table-hover table-sm align-middle mb-0\">\n            <tbody>\n              <!-- Classes will be loaded here -->\n            </tbody>\n          </table>\n        </div>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div id=\"at_student_details_modal\" class=\"modal fade\" tabindex=\"-1\" aria-labelledby=\"at_student_details_title\" aria-hidden=\"true\">\n  <div class=\"modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg\">\n    <div class=\"modal-content\">\n      <div class=\"modal-header\">\n        <h2 class=\"modal-title fs-5\" id=\"at_student_details_title\">Student Attendance</h2>\n        <button type=\"button\" class=\"btn-close at_modal_close\" data-bs-dismiss=\"modal\" aria-label=\"Close\"></button>\n      </div>\n      <div class=\"modal-body\" id=\"at_student_details_content\"></div>\n    </div>\n  </div>\n</div>\n\n<header class=\"navbar navbar-dark bg-primary sticky-top px-3 py-2\">\n  <div class=\"d-flex justify-content-center\">\n    <button type=\"button\" class=\"btn btn-light rounded-circle d-flex align-items-center justify-content-center p-2 position-relative\" id=\"at_profile_icon\" aria-label=\"Profile\">\n      <i class=\"fa-solid fa-user\"></i>\n      <span class=\"position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger\" id=\"at_notification_badge_1\">0</span>\n    </button>\n  </div>\n  <div class=\"fw-bold text-center flex-grow-1 user-select-none at_clickable\" id=\"at_brand_title\" role=\"button\">attendance</div>\n  <div class=\"d-flex justify-content-center\">\n    <button type=\"button\" class=\"btn btn-light rounded-circle d-flex align-items-center justify-content-center p-2 position-relative\" id=\"at_settings_icon\" aria-label=\"Settings\">\n      <i class=\"fa-solid fa-gear\"></i>\n      <span class=\"position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger\" id=\"at_notification_badge_3\">0</span>\n    </button>\n  </div>\n</header>\n\n<main class=\"container-fluid py-2\">\n  <div id=\"at_class_cards_container\" class=\"row g-2\">\n    <!-- Cards will be loaded here -->\n  </div>\n</main>");
}

// Constants for element IDs and classes
const number_of_columns = 5;
const curYr = new Date().getFullYear().toString().slice(-2);
const c_lass_active = "active";
const c_lass_glow_effect = "at_glow_effect";
const i_d_header = "at_header";
const i_d_config_modal = "at_config_modal";
const i_d_item_modal = "at_item_modal";
const i_d_crud_modal = "at_crud_modal";
const i_d_toast = "at_toast";
const i_d_custom_alert = "at_custom_alert";
const i_d_volume_control = "at_volume_control";
const a_t_install_PWA = "at_install_PWA";
const i_d_crud_form = "at_crud_form";
const i_d_item_table = "at_item_table";

const i_d_class_modal = "at_class_modal";
const i_d_class_selection_modal = "at_class_selection_modal";
const i_d_subject_selection_modal = "at_subject_selection_modal";

// Variables
let v_olume = 0.5;
// One reusable Audio element per click-sound URL so it is fetched once and replayed from memory.
const a_t_click_audio_cache = Object.create(null);
window.atGetClickAudio = function (src) {
 if (!src) return null;
 let audio = a_t_click_audio_cache[src];
 if (!audio) {
  audio = new Audio(src);
  audio.preload = "auto";
  a_t_click_audio_cache[src] = audio;
  try { audio.load(); } catch (e) { }
 }
 return audio;
};
let c_urrent_tab = "allItms";
let c_urrent_item_id = null;
let c_urrent_crud_action = "create";
let c_urrent_input_element = null;
let d_ragged_item = null;

// DOM Elements
const e_lements = {
  header: document.getElementById(i_d_header),
  configModal: document.getElementById(i_d_config_modal),
  itemModal: document.getElementById(i_d_item_modal),
  crudModal: document.getElementById(i_d_crud_modal),
  toast: document.getElementById(i_d_toast),
  customAlert: document.getElementById(i_d_custom_alert),
  volumeControl: document.getElementById(i_d_volume_control),
 i_nstall_pwa: document.getElementById(a_t_install_PWA),
  crudForm: document.getElementById(i_d_crud_form),
  itemTable: document.getElementById(i_d_item_table),
};



  // Get saved students from localStorage
  const savedStudents = JSON.parse(localStorage.getItem("studentInfo")) || [];
async function shoAppInit(data) {
  // Set initial volume
  if (e_lements.volumeControl) {
    e_lements.volumeControl.value = v_olume * 100;
    e_lements.volumeControl.addEventListener("input", handleVolumeChange);
  }

  e_lements.i_nstall_pwa?.addEventListener("click", () => {
if (typeof window.f_n_sho_install_modal === "function"){
window.f_n_sho_install_modal(1);
atHideAllModals();
}else
showToast("install function not found");
  });

  // Set up event listeners
  setupEventListeners();

  // Update notification badges
  updateNotificationBadges();
  setupClassModal();

  // Load and display saved students
  await displayClassCards();
}

function setupClassModal() {
  atBindDivisionUpper(document.getElementById("at_select_division"));
  // Class selection
  document.getElementById("at_select_class")?.addEventListener("click", () => {
    playClickSound();
    showClassSelectionModal();
  });

  // Subject selection
  document
    .getElementById("at_select_subject")
    ?.addEventListener("click", () => {
      playClickSound();
      showSubjectSelectionModal();
    });

  document
    .getElementById("at_save_class_info")
    ?.addEventListener("click", async (e) => {
      e.preventDefault();
      playClickSound();

      // Get all input values
      const classInput = document.getElementById("at_select_class");
      const divisionInput = document.getElementById("at_select_division");
      const rollNumberInput = document.getElementById("at_roll_number");
      const firstNameInput = document.getElementById("at_first_name");
      const lastNameInput = document.getElementById("at_last_name");
      const fathersNameInput = document.getElementById("at_fathers_name");
      const mothersNameInput = document.getElementById("at_mothers_name");
      const firstNameLocalInput = document.getElementById(
        "at_first_name_local"
      );
      const lastNameLocalInput = document.getElementById("at_last_name_local");
      const fathersNameLocalInput = document.getElementById(
        "at_fathers_name_local"
      );
      const mothersNameLocalInput = document.getElementById(
        "at_mothers_name_local"
      );

      // Clear all previous errors
      document
        .querySelectorAll(".is-invalid")
        .forEach((el) => el.classList.remove("is-invalid"));
      document
        .querySelectorAll(".at_validation_error")
        .forEach((el) => el.remove());

      // Validation checks
      let firstErrorElement = null;

      // 1. Check compulsory fields (class, division, roll number)
      if (!classInput.value || !classInput.dataset.id) {
        showValidationError(classInput, "Please select a class");
        firstErrorElement = firstErrorElement || classInput;
      }

      if (!divisionInput.value) {
        showValidationError(divisionInput, "Please enter division");
        firstErrorElement = firstErrorElement || divisionInput;
      }

    if (!rollNumberInput.value) {
      showValidationError(rollNumberInput, "Please enter roll number");
      firstErrorElement = firstErrorElement || rollNumberInput;
    } else if (!/^\d+$/.test(rollNumberInput.value)) {
      showValidationError(rollNumberInput, "Roll number must be a number");
      firstErrorElement = firstErrorElement || rollNumberInput;
    } else if (parseInt(rollNumberInput.value) <= 0) {
      showValidationError(rollNumberInput, "Roll number must be positive");
      firstErrorElement = firstErrorElement || rollNumberInput;
    }

      // 2. Check compulsory English name fields
      const requiredEnglishFields = [
        { input: firstNameInput, name: "First Name (English)" },
        { input: lastNameInput, name: "Last Name (English)" },
        { input: fathersNameInput, name: "Father's Name (English)" },
        { input: mothersNameInput, name: "Mother's Name (English)" },
      ];

      for (const field of requiredEnglishFields) {
        if (!field.input.value.trim()) {
          showValidationError(field.input, `${field.name} is required`);
          firstErrorElement = firstErrorElement || field.input;
          break;
        }

        // Check for non-English characters in English fields
        if (/[^\x00-\x7F]/.test(field.input.value)) {
          showValidationError(
            field.input,
            `${field.name} should contain only English characters`
          );
          firstErrorElement = firstErrorElement || field.input;
          break;
        }
      }

      // 3. Check local fields don't contain English characters
      const localFields = [
        { input: firstNameLocalInput, name: "First Name (Local)" },
        { input: lastNameLocalInput, name: "Last Name (Local)" },
        { input: fathersNameLocalInput, name: "Father's Name (Local)" },
        { input: mothersNameLocalInput, name: "Mother's Name (Local)" },
      ];

      for (const field of localFields) {
        if (field.input.value && /[a-zA-Z]/.test(field.input.value)) {
          showValidationError(
            field.input,
            `${field.name} should not contain English characters`
          );
          firstErrorElement = firstErrorElement || field.input;
          break;
        }
      }

      // If there are errors, focus on the first one and prevent submission
      if (firstErrorElement) {
        firstErrorElement.focus();
        return;
      }

      // If all validations pass, save the data (moved from saveClassInfo)
      const studentInfo = {
        classId: classInput.dataset.id,
        className: classInput.value,
        division: atUpperDiv(divisionInput.value),
        rollNumber: rollNumberInput.value,
        firstName: firstNameInput.value,
        firstNameLocal: firstNameLocalInput.value,
        lastName: lastNameInput.value,
        lastNameLocal: lastNameLocalInput.value,
        fathersName: fathersNameInput.value,
        fathersNameLocal: fathersNameLocalInput.value,
        mothersName: mothersNameInput.value,
        mothersNameLocal: mothersNameLocalInput.value,
        timestamp: new Date().toISOString(),
      };

      const o2 = {
        n: studentInfo.firstName,
        nl: studentInfo.firstNameLocal,
        l: studentInfo.lastName,
        ll: studentInfo.lastNameLocal,
        f: studentInfo.fathersName,
        fl: studentInfo.fathersNameLocal,
        m: studentInfo.mothersName,
        ml: studentInfo.mothersNameLocal
      };

      // Create payload for database
      const o1 = {
        f: classInput.dataset.id,
        g: atUpperDiv(divisionInput.value).toLowerCase(),
        i: rollNumberInput.value,
        j: o2
      };

      if (!window.atRequireSession(new Date())) return;
      clearPayload0();
      payload0.ul = "3/0h.php";
      payload0.gt = 3;
      payload0.noFuChk = 1;
      payload0.vw = 1;
      payload0.fn = 45;
      payload0.o1 = o1;
      payload0.x0 = window.atDateYearSuffix(new Date());

      try {
        const response = await fnj4(null, payload0, 1, 1, "loader", 20000, 1, 1);

        if (response) {
          if (response.su && response.su == 1) {

              showToast("Student information added successfully");

              // Get existing saved students or initialize empty array
              const savedStudents =
                JSON.parse(localStorage.getItem("studentInfo")) || [];

              // Check if this student already exists
              const existingIndex = savedStudents.findIndex(
                (s) =>
                  s.classId === studentInfo.classId &&
                  atSameDiv(s.division, studentInfo.division) &&
                  s.rollNumber === studentInfo.rollNumber
              );

              if (existingIndex >= 0) {
                // Update existing entry
                savedStudents[existingIndex] = studentInfo;
              } else {
                // Add new entry
                savedStudents.push(studentInfo);
              }

              // Save back to localStorage
              localStorage.setItem(
                "studentInfo",
                JSON.stringify(savedStudents)
              );

              // document.getElementById(i_d_class_modal).style.display = "none";
              // await displayClassCards();
            location.reload();
          } else {
              my1Modal.ok(response.ms);
          }
        }
      } catch (error) {
        if (error.message.includes("timed out")) {
          my1Modal.ok("Error: timed out - " + error.message);
        } else {
          my1Modal.ok("Error: " + error.message);
        }
      }
    });

  document
    .getElementById("pull_attendance")
    ?.addEventListener("click", async (e) => {
      e.preventDefault();
      playClickSound();

      if (!window.atRequireSession(new Date())) return;
      clearPayload0();
      payload0.ul = "3/0h.php";
      payload0.gt = 3;
      payload0.noFuChk = 1;
      payload0.vw = 1;
      payload0.fn = 49;
      payload0.x0 = window.atDateYearSuffix(new Date());

      try {
        const response = await fnj4(null, payload0, 1, 1, "loader", 20000, 1, 1);

        if (response) {
          if (response.su && response.su == 1) {
              if(response.fn49 && response.fn49.l && response.fn49.l.length>0 ){
                let t378mp = convertData(response.fn49.l);
                const t379mp = await dbDexieManager.insertToDexie(dbnm, "fn44", t378mp, true, ["e","f","g","h","i","j","lec"]);
                if (!t379mp || !t379mp.success) {
                  my1Modal.ok("error --- adding attendance records: " + (t379mp && t379mp.error ? t379mp.error : "Unknown error"));
                  return;
                }
                atHideModal(e_lements.configModal);
                my1Modal.ok("check your attendance");
              }else{
                my1Modal.ok("you got empty result;");
              }
          } else {
              my1Modal.ok(response.ms);
          }
        }
      } catch (error) {
        if (error.message.includes("timed out")) {
          my1Modal.ok("Error: timed out - " + error.message);
        } else {
          my1Modal.ok("Error: " + error.message);
        }
      }
    });

  // Helper function to show validation errors
  function showValidationError(inputElement, message) {
    const formGroup = inputElement.closest(".at_form_group");
    if (!formGroup) return;

    // Add error message if not already present
    if (!formGroup.querySelector(".at_validation_error")) {
      const errorElement = document.createElement("div");
      errorElement.className = "at_validation_error text-danger small mt-1";
      errorElement.textContent = message;
      formGroup.appendChild(errorElement);
    }

    // Highlight the input
    inputElement.classList.add("is-invalid");
    inputElement.addEventListener(
      "input",
      () => {
        inputElement.classList.remove("is-invalid");
        formGroup.querySelector(".at_validation_error")?.remove();
      },
      { once: true }
    );
  }
}

function showClassSelectionModal() {
  const modal = document.getElementById(i_d_class_selection_modal);
  atPopulateSelectionModal(modal, appData.clss, function (row) {
    const classInput = document.getElementById("at_select_class");
    classInput.value = row.dataset.name;
    classInput.dataset.id = row.dataset.id;
    atHideModal(modal);
  });
}

function showSubjectSelectionModal() {
  const modal = document.getElementById(i_d_subject_selection_modal);
  atPopulateSelectionModal(modal, appData.subs, function (row) {
    const subjectInput = document.getElementById("at_select_subject");
    subjectInput.value = row.dataset.name;
    subjectInput.dataset.id = row.dataset.id;
    atHideModal(modal);
  });
}

// Variables for roll number tracking
let c_urrent_roll_data = {
  classInfo: null,
  rollStatus: {},
};

async function showRollNumberModal(classInfo) {
  const modal = document.getElementById("at_roll_modal");
  const gridContainer = document.getElementById("at_roll_grid_container");
  const detailsContainer = document.getElementById("at_roll_details_container");

  // Store current class info
  c_urrent_roll_data.classInfo = classInfo;
  c_urrent_roll_data.rollStatus = {};

  try {
    let db = dbDexieManager.dbCache.get(dbnm);
    if (!db || (typeof db.isOpen === "function" && !db.isOpen())) {
      db = await dbDexieManager.ensureDbOpen(dbnm);
    }
    if (!db) {
      showToast("Database not initialized");
      return;
    }

    // Verify the table exists using Dexie's API
    const tableName = `at${curYr}`;
    const table = db.table(tableName); // This is the correct way to access a table

    if (!table) {
      showToast("Attendance table not found");
      return;
    }

    const startRoll = parseInt(classInfo.startRoll);
    const endRoll = parseInt(classInfo.endRoll);

    let stuLst;
    try {
      stuLst = await table
        .filter((item) => item && item.f != null && item.f.toString() === classInfo.classId.toString())
        .and((item) => atSameDiv(item.g, classInfo.division))
        .and((item) => item.h != null && item.h.toString() === classInfo.subjectId.toString())
        .and((item) => Number(item.i) >= startRoll && Number(item.i) <= endRoll)
        .toArray();

      stuLst = stuLst.sort((a, b) => (a.a > b.a ? -1 : a.a < b.a ? 1 : 0));
    } catch (queryError) {
      console.error("Query error:", queryError);
      showToast("Error querying attendance data");
      return;
    }

    // Check if all roll numbers exist in stuLst
    let allRollsExist = true;

    for (let roll = startRoll; roll <= endRoll; roll++) {
      const exists = stuLst.some(
        (s) =>
          s.f.toString() == classInfo.classId.toString() &&
          atSameDiv(s.g, classInfo.division) &&
          s.h.toString() == classInfo.subjectId.toString() &&
          s.i.toString() == roll.toString()
      );

      if (!exists) {
        allRollsExist = false;
        break;
      }
    }

    if (!allRollsExist) {
      showCustomAlert(
        "Some roll numbers are missing. Please re-create the class.",
        false
      ).then(() => {
        // Close the modal if open
        atHideModal(modal);
        // Optionally open the class creation modal
        prefillClassModal(classInfo);
        atShowModal(document.getElementById(i_d_class_modal));
      });
      return; // Exit the function early
    }

    // Store the student list for later use
    c_urrent_roll_data.stuLst = stuLst;

    const lectureJ = (function () {
      const v = parseInt(classInfo && classInfo.j, 10);
      return (!isNaN(v) && v >= 0) ? v : 0;
    })();
    detailsContainer.innerHTML = `<div class="alert alert-light border mb-2 py-2 px-3">${atAttendanceSummaryHtml(classInfo, [lectureJ])}</div>`;

    // Add date navigation controls
    const dateNavContainer = document.createElement("div");
    dateNavContainer.className = "d-flex align-items-center justify-content-between gap-2 mb-2";
    dateNavContainer.innerHTML = `
    <button type="button" class="btn btn-sm btn-outline-secondary" id="at_prev_date" aria-label="Previous day">&lt;</button>
    <div class="fw-bold small text-center flex-grow-1" id="at_current_date">${formatDate(new Date())}</div>
    <button type="button" class="btn btn-sm btn-outline-secondary" id="at_next_date" aria-label="Next day">&gt;</button>
`;
    detailsContainer.appendChild(dateNavContainer);

    // Store current date in our data object
    c_urrent_roll_data.currentDate = new Date();

    // Get current day of year and update display
    const dayOfYear = getDayOfYear(c_urrent_roll_data.currentDate);
    updateRollStatusForDay(dayOfYear);

    // Add event listeners for date navigation
    document.getElementById("at_prev_date").addEventListener("click", () => {
      playClickSound();
      navigateDate(-1); // Previous day
    });

    document.getElementById("at_next_date").addEventListener("click", () => {
      playClickSound();
      navigateDate(1); // Next day
    });

    // Add this helper function to format dates
    function formatDate(date) {
      return date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }

    // Add this function to handle date navigation
    function navigateDate(days) {
      const newDate = new Date(c_urrent_roll_data.currentDate);
      newDate.setDate(newDate.getDate() + days);
      c_urrent_roll_data.currentDate = newDate;

      // Update the displayed date
      document.getElementById('at_current_date').textContent =
        formatDate(newDate);

      // Get the day of year (1-366)
      const dayOfYear = getDayOfYear(newDate);

      // Update the roll status display for this day
      updateRollStatusForDay(dayOfYear);
    }

    function updateRollStatusForDay(dayOfYear) {
      const stuLst = c_urrent_roll_data.stuLst || [];
      const classInfo = c_urrent_roll_data.classInfo;

      if (!classInfo || !stuLst.length) return;

      // Clear current status
      c_urrent_roll_data.rollStatus = {};

      // Update each roll number's status
      const startRoll = parseInt(classInfo.startRoll);
      const endRoll = parseInt(classInfo.endRoll);

      for (let roll = startRoll; roll <= endRoll; roll++) {
        const rollCircle = document.querySelector(
          `.at_roll_circle[data-roll="${roll}"]`
        );
        if (!rollCircle) continue;

        // Find the student record for this roll number
        const studentRecord = stuLst.find(
          (s) =>
            s.f == classInfo.classId &&
            atSameDiv(s.g, classInfo.division) &&
            s.h == classInfo.subjectId &&
            s.i == roll
        );

        let status = "0"; // Default to grey (no data)

        if (studentRecord) {
          // Get the status for this specific day
          const dayStatus = studentRecord[`d${dayOfYear}`];

          if (dayStatus !== undefined) {
            status = dayStatus.toString();
          }
        }

        // Update UI
        atSetRollCircleStatus(rollCircle, status);

        // Update our data object
        c_urrent_roll_data.rollStatus[roll] = {
          status: parseInt(status),
          id: studentRecord ? studentRecord.a : null,
          dayOfYear: dayOfYear, // Store which day we're viewing
        };
      }
    }

    // Clear previous grid
    gridContainer.innerHTML = "";

    for (let roll = startRoll; roll <= endRoll; roll++) {
      const rollCircle = document.createElement("button");
      rollCircle.type = "button";
      rollCircle.textContent = roll;
      rollCircle.dataset.roll = roll;
      atSetRollCircleStatus(rollCircle, "0");

      // Find matching student record
      const studentRecord = stuLst.find(
        (s) =>
          s.f == classInfo.classId &&
          atSameDiv(s.g, classInfo.division) &&
          s.h == classInfo.subjectId &&
          s.i == roll
      );

      // If student record found, set initial status
      if (studentRecord) {
        let status = "0"; // Default
        if (studentRecord.oflDtt) {
          status = "1"; // Present (green)
        } else if (studentRecord.fcmDtt) {
          status = "2"; // Absent (orange)
        }

        atSetRollCircleStatus(rollCircle, status);

        // Store in our data object
        c_urrent_roll_data.rollStatus[roll] = parseInt(status);
      }

      rollCircle.addEventListener("click", () => toggleRollStatus(rollCircle));

      gridContainer.appendChild(rollCircle);
    }

    // Load saved status if available (this will override any DB-loaded status)
    loadRollStatus(classInfo);

    // Set initial date to today
    c_urrent_roll_data.currentDate = new Date();
    document.getElementById('at_current_date').textContent = formatDate(
      c_urrent_roll_data.currentDate
    );

    // Initialize with current day's data
    updateRollStatusForDay(dayOfYear);

    // Show modal
    atShowModal(modal);
  } catch (error) {
    console.error("Database error:", error);
    showToast("Database error occurred");
  }
}

function prefillClassModal(classInfo) {
  // Set class selection
  const classInput = document.getElementById("at_select_class");
  classInput.value = classInfo.className;
  classInput.dataset.id = classInfo.classId;

  // Set division
  const divisionInput = document.getElementById("at_select_division");
  divisionInput.value = atUpperDiv(classInfo.division);

  // Set subject
  const subjectInput = document.getElementById("at_select_subject");
  subjectInput.value = classInfo.subjectName;
  subjectInput.dataset.id = classInfo.subjectId;

  const studentCountInput = document.getElementById("at_student_count");
  if (studentCountInput) {
    studentCountInput.value = classInfo.studentCount;
    studentCountInput.dispatchEvent(new Event("input"));
  }

  const startRollInput = document.getElementById("at_start_roll");
  if (startRollInput) {
    startRollInput.value = classInfo.startRoll;
    startRollInput.dispatchEvent(new Event("input"));
  }
}

// Toggle roll number status
function toggleRollStatus(rollCircle) {
  playClickSound();
  const currentStatus = parseInt(rollCircle.dataset.status);
  let newStatus = (currentStatus + 1) % 3; // Cycle through 0,1,2
  const rollNumber = parseInt(rollCircle.dataset.roll);

  // Get the student record for this roll number
  const stuLst = c_urrent_roll_data.stuLst || [];
  const studentRecord = stuLst.find((s) => s.i === rollNumber);

  // Update UI
  atSetRollCircleStatus(rollCircle, newStatus);

  // Get current day of year
  const dayOfYear = getDayOfYear(c_urrent_roll_data.currentDate);

  // Update our data object
  c_urrent_roll_data.rollStatus[rollNumber] = {
    status: newStatus,
    id: studentRecord ? studentRecord.a : null,
    dayOfYear: dayOfYear,
    changed: true, // Mark that this status was changed
  };
}

// Load saved roll status
function loadRollStatus(classInfo) {
  const savedData = localStorage.getItem(
    `rollStatus_${classInfo.classId}_${classInfo.division}`
  );
  if (!savedData) return;

  try {
    const parsedData = JSON.parse(savedData);
    Object.entries(parsedData).forEach(([roll, data]) => {
      const rollCircle = document.querySelector(
        `.at_roll_circle[data-roll="${roll}"]`
      );
      if (rollCircle) {
        const status = typeof data === "object" ? data.status : data;
        atSetRollCircleStatus(rollCircle, status);

        // Update our data object with the full structure
        c_urrent_roll_data.rollStatus[roll] = {
          status: parseInt(status),
          id: typeof data === "object" ? data.id : null,
          d1: parseInt(status),
        };
      }
    });
  } catch (e) {
    console.error("Error loading roll status:", e);
  }
}

async function displayClassCards() {
  const container = document.getElementById("at_class_cards_container");
  container.innerHTML = "";

  const students = JSON.parse(localStorage.getItem("studentInfo")) || [];
  if (students.length === 0) return;

  const sorted = students.slice().sort((a, b) => {
    const classCmp = String(a.className || "").localeCompare(String(b.className || ""));
    if (classCmp !== 0) return classCmp;
    const divCmp = String(a.division || "").localeCompare(String(b.division || ""));
    if (divCmp !== 0) return divCmp;
    return (parseInt(a.rollNumber, 10) || 0) - (parseInt(b.rollNumber, 10) || 0);
  });

  sorted.forEach((student) => {
    const col = document.createElement("div");
    col.className = "col-12 col-sm-6 col-lg-4";

    const card = document.createElement("div");
    card.className = "card h-100 border-0 rounded-4 at_class_card at_clickable";
    card.dataset.student = JSON.stringify(student);

    const className = atEscHtml(student.className);
    const div = atEscHtml(atUpperDiv(student.division));
    const roll = atEscHtml(student.rollNumber);
    const englishName = atEscHtml(
      [student.firstName, student.lastName].filter(Boolean).join(" ")
    );
    const localName = atEscHtml(
      [student.firstNameLocal, student.lastNameLocal].filter(Boolean).join(" ")
    );

    card.innerHTML = `
      <div class="card-body p-3">
        <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div class="fw-semibold text-truncate">
            ${className} -
            <span class="badge rounded-pill text-bg-primary">[${div}]</span>
            <span class="badge rounded-pill text-bg-warning">[${roll}]</span>
          </div>
          <button type="button" class="btn btn-sm btn-link text-danger p-0 at_class_card_delete flex-shrink-0" aria-label="Delete student" title="Delete"><i class="fas fa-trash"></i></button>
        </div>
        <div class="fw-medium text-truncate">${englishName}</div>
        <div class="small text-secondary text-truncate">${localName}</div>
      </div>`;

    const deleteBtn = card.querySelector(".at_class_card_delete");
    deleteBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const confirmed = await showCustomAlert(`Delete student ${student.rollNumber}?`, true);
      if (!confirmed) return;
      const current = JSON.parse(localStorage.getItem("studentInfo")) || [];
      const updatedStudents = current.filter(
        (s) =>
          !(
            String(s.classId) === String(student.classId) &&
            atSameDiv(s.division, student.division) &&
            String(s.rollNumber) === String(student.rollNumber)
          )
      );
      localStorage.setItem("studentInfo", JSON.stringify(updatedStudents));
      savedStudents.length = 0;
      savedStudents.push(...updatedStudents);
      await displayClassCards();
      showToast("Student deleted successfully");
    });

    card.addEventListener("click", async (e) => {
      if (e.target.closest(".at_class_card_delete")) return;
      await showStudentDetailsModal(student);
    });

    col.appendChild(card);
    container.appendChild(col);
  });
}

let atOpenStudentDetails = null;

function atRefreshOpenStudentDetails() {
  const modal = document.getElementById('at_student_details_modal');
  if (!modal || !atOpenStudentDetails) return;
  if (!modal.classList.contains('show')) return;
  showStudentDetailsModal(atOpenStudentDetails, { refresh: true });
}

async function showStudentDetailsModal(student, options) {
  const modal = document.getElementById('at_student_details_modal');
  const content = document.getElementById('at_student_details_content');
  atOpenStudentDetails = student || null;

  let db = dbDexieManager.dbCache.get(dbnm);
  if (!db || (typeof db.isOpen === "function" && !db.isOpen())) {
    db = await dbDexieManager.ensureDbOpen(dbnm);
  }
  if (!db) {
    showToast("Database not initialized");
    return;
  }

  const table = db.table(`fn44`);
  if (!table) {
    showToast("Attendance table not found");
    return;
  }

  let a_ttendance_lst;
try {
  a_ttendance_lst = await table
    .filter(item =>
      item.e != null &&
      item.f.toString() === student.classId.toString() &&
      item.g.toLowerCase() === student.division.toLowerCase() &&
      item.i.toString() == student.rollNumber.toString()
    )
    .toArray();

// Show records across active session years; each record's own `e` year decides
// its date. Order within each calendar year from the configured session start
// month-day so prior-year dates stay in chronological session order.
const atSortSession = window.atSessionInfo ? window.atSessionInfo(new Date()) : null;
const atSortStartMonth = (atSortSession && atSortSession.ok) ? atSortSession.startMonth : 8;
const atSortStartDay = (atSortSession && atSortSession.ok) ? atSortSession.startDay : 1;
const atSortStartDoy = function (yy) {
  const y = 2000 + (parseInt(yy, 10) || 0);
  return getDayOfYear(new Date(y, atSortStartMonth - 1, atSortStartDay));
};
const atSortDaysInYear = function (yy) {
  const y = 2000 + (parseInt(yy, 10) || 0);
  return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365;
};
a_ttendance_lst = a_ttendance_lst.sort((a, b) => {
    const yearA = parseInt(a.e, 10) || 0;
    const yearB = parseInt(b.e, 10) || 0;
    if (yearA !== yearB) return yearA - yearB;
    const startA = atSortStartDoy(yearA);
    const startB = atSortStartDoy(yearB);
    const ja = parseInt(a.j, 10) || 0;
    const jb = parseInt(b.j, 10) || 0;
    const adjustedA = ja >= startA ? ja - startA : ja + (atSortDaysInYear(yearA) - startA);
    const adjustedB = jb >= startB ? jb - startB : jb + (atSortDaysInYear(yearB) - startB);

    // Sort in ascending order based on the adjusted j values, then by lecture
    if (adjustedA !== adjustedB) return adjustedA - adjustedB;
    return (parseInt(a.lec, 10) || 0) - (parseInt(b.lec, 10) || 0);
});
} catch (queryError) {
  console.error("Query error:", queryError);
  showToast("Error querying attendance data");
  return;
}

  // Get subject names from appData
  const subjectNames = {};
  appData.subs.forEach(sub => {
    subjectNames[sub.a] = sub.n;
  });

  const showLecture = a_ttendance_lst.some(
    (record) => (parseInt(record.lec, 10) || 0) > 0
  );
  const studentName = atEscHtml(
    [student.firstName, student.lastName].filter(Boolean).join(" ")
  );
  const studentClass = atEscHtml(student.className);
  const studentDiv = atEscHtml(atUpperDiv(student.division));
  const studentRoll = atEscHtml(student.rollNumber);

  let rowsHtml = "";
  a_ttendance_lst.forEach((record) => {
    const recYrNum = parseInt(record.e, 10);
    const recYear = !isNaN(recYrNum) ? (recYrNum < 100 ? 2000 + recYrNum : recYrNum) : new Date().getFullYear();
    const date = new Date(recYear, 0);
    date.setDate(parseInt(record.j));

    let statusText = "un-Marked";
    let statusClass = "text-bg-secondary";
    if (record.k.toString() === "1") {
      statusText = "Present";
      statusClass = "text-bg-success";
    } else if (record.k.toString() === "2") {
      statusText = "Absent";
      statusClass = "text-bg-danger";
    }

    const subjectName = atEscHtml(subjectNames[record.h] || `Subject ${record.h}`);
    const lectureCell = showLecture
      ? `<td>${(parseInt(record.lec, 10) || 0) + 1}</td>`
      : "";

    rowsHtml += `
      <tr>
        <td>${convertDateForAttendance(date)}-${String(recYear).slice(-2)}</td>
        <td>${subjectName}</td>
        ${lectureCell}
        <td><span class="badge rounded-pill ${statusClass}">${statusText}</span></td>
      </tr>`;
  });

  if (!rowsHtml) {
    rowsHtml = `<tr><td colspan="${showLecture ? 4 : 3}" class="text-center text-secondary py-3">No attendance records found.</td></tr>`;
  }

  const attendanceHTML = `
    <div class="d-flex flex-column gap-3">
      <div>
        <h5 class="mb-1 text-break">${studentName}
          <span class="badge rounded-pill text-bg-warning">[${studentRoll}]</span>
        </h5>
        <div class="small text-secondary">${studentClass} -
          <span class="badge rounded-pill text-bg-primary">[${studentDiv}]</span>
        </div>
      </div>
      <div class="table-responsive border rounded-3">
        <table class="table table-striped table-hover table-sm align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Date</th>
              <th>Subject</th>
              ${showLecture ? "<th>Lecture</th>" : ""}
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>`;

  content.innerHTML = attendanceHTML;
  if (!(options && options.refresh)) {
    atShowModal(modal);
    playClickSound();
  }

}

function handleFCMtokenChange(objTk) {
  if (!objTk || !objTk.nw) {
    console.error("Invalid token change object");
    return;
  }
  // Initialize tkLst if it doesn't exist
  if (!appData.tkLst) {
    appData.tkLst = [];
  }
  const { old: oldToken, nw: newToken } = objTk;
  // Check if old token exists in the list and remove it
  if (oldToken) {
    appData.tkLst = appData.tkLst.filter((token) => token !== oldToken);
  }
  // Check if new token already exists
  if (appData.tkLst.includes(newToken)) {
    console.log("New token already exists in the list");
    return;
  }
  // Check if we've reached the token limit
//   if (appData.tkLst.length >= at_da_tkLimit) {
//     // Remove the oldest token (first in array)
//     appData.tkLst.shift();
//   }
  // Add the new token
  appData.tkLst.push(newToken);
  console.log("Token list updated:", appData.tkLst);
}
function handleFCMpayloadByfn(payload) {
  if (!payload || !payload.data) {
    console.error("Invalid payload format");
    return;
  }
  const { fn } = payload.data;
  switch (fn) {
    case "38": // Handle favorite/like notification
      incrementLikesBadge();
      break;
    case "42": // Handle app opened
      updateNotificationBadges();
      break;
    case "44": // Attendance marked/updated
      atRefreshOpenStudentDetails();
      break;
    default:
      console.log(`Unhandled FCM function type: ${fn}`);
  }
}
// Set up event listeners
function setupEventListeners() {
  document.getElementById("at_add_student_btn")?.addEventListener("click", () => {
    playClickSound();
    atHideModal(e_lements.configModal);
    atShowModal(document.getElementById(i_d_class_modal));
  });

  document.getElementById("at_settings_icon").addEventListener("click", () => {
    playClickSound();
    atShowModal(e_lements.configModal);
    addGlowEffect(e_lements.configModal);
  });

  document.querySelectorAll(".at_modal_close").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClickSound();
    });
  });
}

// Save properties
function saveProperties() {
  appData.slideTime =
    parseInt(document.getElementById("at_slide_time").value) || 3;
  appData.offerLine = document.getElementById("at_offer_line").value;
  appData.retToday = document.getElementById("at_ret_today").value;
  appData.shoInDemand = document.getElementById("at_in_demand_toggle").checked
    ? 1
    : 0;

  // Notification settings
  // appData.notification.icon = document.getElementById("at_notification_icon").value;
  // appData.notification.sound = document.getElementById("at_notification_sound").value;
  // appData.notification.badge = document.getElementById("at_notification_badge").value;

  // App settings
  // appData.clickSound = document.getElementById("at_click_sound").value;
  // appData.pwaIco = document.getElementById("at_pwa_ico").value;
  // appData.cacheStrategy = parseInt(document.getElementById("at_cache_strategy").value);

  showToast("Properties saved successfully");
}

// Show loader
function s_howLoader() {
  document.getElementById("loader").style.display = "flex";
}

// Hide loader
function h_ideLoader() {
  document.getElementById("loader").style.display = "none";
}

// Show custom alert via the shared Bootstrap modal helper
function showCustomAlert(message, showCancel = false) {
  if (showCancel) {
    return window.my1Modal.confirm(message, { danger: true });
  }
  return new Promise((resolve) => {
    window.my1Modal.ok(message, { onClose: () => resolve(true) });
  });
}

// Play click sound (reuses the cached Audio element; no network request per click)
function playClickSound() {
  const src = appData.clickSound;
  if (!src) return;
  const audio = (typeof window.atGetClickAudio === "function")
    ? window.atGetClickAudio(src)
    : new Audio(src);
  if (!audio) return;
  audio.volume = v_olume;
  try { audio.currentTime = 0; } catch (e) { }
  const played = audio.play();
  if (played && typeof played.catch === "function") {
    played.catch((e) => {
      if (e && e.name === "AbortError") return;
      console.error("Error playing click sound:", e);
    });
  }
}

// Handle volume change
function handleVolumeChange(event) {
  v_olume = event.target.value / 100;
}

// Add glow effect to element
function addGlowEffect(element) {
  const target = element && element.querySelector ? (element.querySelector('.modal-content') || element) : element;
  if (!target) return;
  target.classList.add(c_lass_glow_effect);
  setTimeout(() => {
    target.classList.remove(c_lass_glow_effect);
  }, 1000);
}

function convertData(input) {
  const result = [];

  input.forEach(item => {
    // Extract common properties that remain the same for all days
    // const { e: curYr, f, g, h, i } = input;
    // const commonProps = { e: curYr, f, g, h, i };
    const { f, g, h, i } = item;
    const recYear = (item.e != null && String(item.e) !== '') ? String(item.e) : curYr;
    const commonProps = { e: recYear, f, g, h, i };
    const lec = String(item.j == null ? 0 : item.j);

    // Find all d* properties (d1 to d366)
    const dayProperties = Object.keys(item)
      .filter(key => key.startsWith('d') && !isNaN(parseInt(key.substring(1))))
      .sort((a, b) => parseInt(a.substring(1)) - parseInt(b.substring(1)));

    // Create an entry for each day
    dayProperties.forEach(dayProp => {
      const dayNumber = parseInt(dayProp.substring(1));
      result.push({
        ...commonProps,
        j: dayNumber,
        k: item[dayProp],
        lec: lec
      });
    });
  });

  return result;
}

// Update notification badges
function updateNotificationBadges() {
  document.getElementById("at_notification_badge_1").textContent = "3";
  document.getElementById("at_notification_badge_3").textContent = "1";
}

function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}

function convertDateForAttendance(date) {
 return [
  padTo2Digits(date.getDate()),monthShortNms[date.getMonth()]
 ].join('-');
}

// Existing rows saved before multi-lecture support may lack lec; default them
// to lecture 0. Tables themselves are primary-key only (no secondary indexes).
async function atEnsureFn44LectureSchema() {
 try {
  let db = dbDexieManager.dbCache.get(dbnm);
  if (!db || (typeof db.isOpen === "function" && !db.isOpen())) {
   db = await dbDexieManager.ensureDbOpen(dbnm);
  }
  if (!db) return;
  const table = db.table("fn44");
  if (!table) return;
  const rows = await table.toArray();
  for (const row of rows) {
   if (row.lec == null || row.lec === "") {
    await table.put({ ...row, lec: "0" });
   }
  }
 } catch (e) {
  console.error("at local fn44 normalization failed:", e);
 }
}

// Refresh an open student-details modal after the service worker writes a
// notification payload into local fn44.
function atRegisterNotificationSyncListener() {
 if (typeof navigator === "undefined" || !navigator.serviceWorker || typeof navigator.serviceWorker.addEventListener !== "function") return;
 if (window.__atNotificationSyncListenerBound) return;
 window.__atNotificationSyncListenerBound = true;
 navigator.serviceWorker.addEventListener("message", function (event) {
  const data = event && event.data ? event.data : null;
  if (!data || data.type !== "notificationProcessed") return;
  const result = data.result || {};
  const ok = Array.isArray(result.success) && result.success.some(function (entry) {
   return entry && entry.table === "fn44";
  });
  if (ok) atRefreshOpenStudentDetails();
 });
}

// Initialize when scripts are loaded
if (typeof initApp === "function") {
  initApp();
}


(async function () {
 try {
  if (window.my1DaReady) await window.my1DaReady;
  atRegisterNotificationSyncListener();
  appData = window[my1uzr.worknOnPg].clientConfig || {};
  admCfg = window[my1uzr.worknOnPg].clientConfigByAdm || {};
  if (typeof window.atGetClickAudio === "function") window.atGetClickAudio(appData.clickSound);
  if (atAdminMode) {
   pushCsh("/local-cdn/at/at.css");
   pushCsh("/local-cdn/at/at_.css");
   pushCsh("/local-cdn/at/at_.js");
   const baseCss = await loadCshScriptsSequentially("at.css");
   if (!baseCss.success) throw new Error("Failed to load required scripts: " + baseCss.error);
   const admCss = await loadCshScriptsSequentially("at_.css");
   if (!admCss.success) throw new Error("Failed to load required scripts: " + admCss.error);
   const admJs = await loadCshScriptsSequentially("at_.js");
   if (!admJs.success) throw new Error("Failed to load required scripts: " + admJs.error);
   pushCsh("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
   pushCsh("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
   const admPdf = await loadCshScriptsSequentially("jspdf.umd.min.js", "html2canvas.min.js");
   if (!admPdf.success) console.warn("at: report export libs failed to load", admPdf.error);
   const sessInfo = window.atRequireSession(new Date());
   if (!sessInfo) {
    const ld = document.getElementById("loader");
    if (ld) ld.style.display = "none";
    return;
   }
   const atTables = sessInfo.years.map(function (yy) { return "at~" + yy; });
   const admTables = await dbDexieManager.handleNwTables("loader", dbnm, ["f", "fp", "c", "fn44"].concat(atTables));
   if (admTables && admTables.failureCount > 0) showToast(admTables.failureCount + " Table Creation Failure - contact admin", { type: "fail", duration: 5000 });
   await atEnsureFn44LectureSchema();
   const tAdm = await chkIfLoggedIn();
   if (tAdm && tAdm.su == 0) { await loadExe2Fn(10, [], [1]); return; }
   const allowedAdmin = await chkModuLstAgainstFNF(moduLst);
    await atRouteAfterLogin(allowedAdmin);
   return;
  }
  pushCsh("/local-cdn/at/at.css");
  const cssResult = await loadCshScriptsSequentially("at.css");
  if (!cssResult.success) throw new Error("Failed to load required scripts: " + cssResult.error);
  const createResult = await dbDexieManager.handleNwTables("loader", dbnm, tblsRequired);
  if (createResult && createResult.failureCount > 0) showToast(createResult.failureCount + " Table Creation Failure - contact admin", { type: "fail", duration: 5000 });
  await atEnsureFn44LectureSchema();
  const tForm = await chkIfLoggedIn();
  if (tForm && tForm.su == 0) { await loadExe2Fn(10, [], [1]); return; }
  const allowedNow = await chkModuLstAgainstFNF(moduLst);
  await atRouteAfterLogin(allowedNow);
 } catch (e) {
  console.error("at boot failed:", e);
 }
})();
