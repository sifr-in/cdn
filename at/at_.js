(function () {
const number_of_columns = 5;
function atYearSuffix(date) {
 return String((date || new Date()).getFullYear()).slice(-2);
}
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
 itemTable: document.getElementById(i_d_item_table)
};

// Lecture config (0.da loaded once at boot) and helpers
let a_dm_cfg = {};
let atPrefillStudentCount = 0;
function atMultiLectureMax() {
 const v = parseInt(a_dm_cfg.multiLectureSameDay, 10);
 return (!isNaN(v) && v > 1) ? v : 1;
}
function atClassJ(classInfo) {
 const v = parseInt(classInfo && classInfo.j, 10);
 return (!isNaN(v) && v >= 0) ? v : 0;
}
function atSavedClassStart(classInfo) {
 const v = parseInt(classInfo && classInfo.startRoll, 10);
 return (!isNaN(v) && v >= 0) ? v : 0;
}
function atSavedClassEnd(classInfo) {
 const start = atSavedClassStart(classInfo);
 const end = parseInt(classInfo && classInfo.endRoll, 10);
 if (!isNaN(end) && end >= start) return end;
 const count = parseInt(classInfo && classInfo.studentCount, 10);
 return (!isNaN(count) && count > 0) ? start + count - 1 : start;
}
function atSameClassSubjectGroup(a, b) {
 return String(a.classId) === String(b.classId) &&
  atSameDiv(a.division, b.division) &&
  String(a.subjectId) === String(b.subjectId);
}
function atFindRangeOverlap(startNum, endNum, ranges) {
 for (const range of ranges || []) {
  const from = Math.max(startNum, range.start);
  const to = Math.min(endNum, range.end);
  if (from <= to) return { from: from, to: to, range: range };
 }
 return null;
}
function atOverlapMessage(overlap) {
 if (!overlap) return "";
 return overlap.from === overlap.to
  ? "Roll number " + overlap.from + " is already added in this class."
  : "Roll numbers " + overlap.from + "-" + overlap.to + " are already added in this class.";
}
function atEscHtml(s) {
 return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
  return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
 });
}
function atShowErrorModal(msg) {
 const text = msg || "Unknown error";
 if (window.my1Modal && typeof window.my1Modal.ok === "function") {
  window.my1Modal.ok(text);
 } else if (typeof showToast === "function") {
  showToast(text);
 }
}
// fn43 now returns flat rows for both active-session years, tagged with __yr.
// Tag-strip them and upsert each year's rows into at~YY (bulkPut full rows).
async function atInsertFn43Rows(rows, o1, lectureJ, sessionInfo) {
 const grouped = {};
 (Array.isArray(rows) ? rows : []).forEach(row => {
  if (!row || typeof row !== "object") return;
  const yy = row.__yr != null ? String(row.__yr) : "";
  if (!yy) return;
  if (sessionInfo && Array.isArray(sessionInfo.years) && sessionInfo.years.indexOf(yy) === -1) return;
  const clean = Object.assign({}, row);
  delete clean.__yr;
  clean.f = o1.f;
  clean.g = o1.g;
  clean.h = o1.h;
  if (clean.j == null || clean.j === "") clean.j = lectureJ;
  if (!grouped[yy]) grouped[yy] = [];
  grouped[yy].push(clean);
 });
 const years = Object.keys(grouped);
 for (const yy of years) {
  const res = await dbDexieManager.insertToDexie(dbnm, "at~" + yy, grouped[yy], false, "a");
  if (!res || !res.success) {
   return { success: false, error: (res && res.error) ? res.error : "Unknown error" };
  }
 }
 return { success: true, grouped: grouped, years: years };
}
async function atLoadClassRowsForYear(db, classInfo, yearSuffix) {
 if (!db) return null;
 let table;
 try {
  table = db.table("at" + yearSuffix);
 } catch (e) {
  return null;
 }
 if (!table) return null;
 const startRoll = parseInt(classInfo.startRoll, 10);
 const endRoll = parseInt(classInfo.endRoll, 10);
 const lectureJ = atClassJ(classInfo);
 if (isNaN(startRoll) || isNaN(endRoll)) return null;
 try {
  const rows = await table
   .filter(item => item && item.f != null && item.f.toString() === classInfo.classId.toString())
   .and(item => atSameDiv(item.g, classInfo.division))
   .and(item => item.h != null && item.h.toString() === classInfo.subjectId.toString())
   .and(item => Number(item.i) >= startRoll && Number(item.i) <= endRoll)
   .and(item => Number(item.j || 0) === lectureJ)
   .toArray();
  return rows.sort((a, b) => a.a > b.a ? -1 : a.a < b.a ? 1 : 0);
 } catch (e) {
  return null;
 }
}
function atRowsHaveAllRolls(rows, classInfo, lectureJ) {
 const startRoll = parseInt(classInfo.startRoll, 10);
 const endRoll = parseInt(classInfo.endRoll, 10);
 if (isNaN(startRoll) || isNaN(endRoll) || endRoll < startRoll) return false;
 if (!Array.isArray(rows) || !rows.length) return false;
 for (let roll = startRoll; roll <= endRoll; roll++) {
  const exists = rows.some(s =>
   s && s.f != null && s.h != null && s.i != null &&
   s.f.toString() === classInfo.classId.toString() &&
   atSameDiv(s.g, classInfo.division) &&
   s.h.toString() === classInfo.subjectId.toString() &&
   s.i.toString() === String(roll) &&
   Number(s.j || 0) === lectureJ
  );
  if (!exists) return false;
 }
 return true;
}
// Ensure class/division/subject rows exist for every active-session year on
// the server (idempotent fn43), then mirror them into local at~YY tables.
async function ensureClassRowsForSession(classInfo) {
 const sessionInfo = window.atRequireSession ? window.atRequireSession(new Date()) : null;
 if (!sessionInfo) return null;
 const lectureJ = atClassJ(classInfo);
 const startRollNum = parseInt(classInfo.startRoll, 10);
 const endRollNum = parseInt(classInfo.endRoll, 10);
 let cn = parseInt(classInfo.studentCount, 10);
 if (!(cn > 0) && !isNaN(startRollNum) && !isNaN(endRollNum) && endRollNum >= startRollNum) {
  cn = endRollNum - startRollNum + 1;
 }
 const o1 = {
  f: classInfo.classId,
  g: atUpperDiv(classInfo.division).toLowerCase(),
  h: classInfo.subjectId,
  cn: cn,
  st: isNaN(startRollNum) ? classInfo.startRoll : startRollNum,
  yr: atYearSuffix(new Date()),
  j: lectureJ
 };
 clearPayload0();
 payload0.ul = "2/0a.php";
 payload0.gt = 2;
 payload0.vw = 1;
 payload0.fn = 43;
 payload0.o1 = o1;
 try {
  const response = await fnj4(null, payload0, 1, 1, "loader", 20000, 1, 1);
  if (!response || Number(response.su) !== 1 || !Array.isArray(response.fn43)) {
   const msg = (response && response.ms) ? String(response.ms).trim() : "";
   atShowErrorModal(msg || "Could not prepare attendance rows.");
   return null;
  }
  const inserted = await atInsertFn43Rows(response.fn43, o1, lectureJ, sessionInfo);
  if (!inserted.success) {
   atShowErrorModal("error --- adding roll numbers: " + inserted.error);
   return null;
  }
  if (!inserted.years.length) {
   atShowErrorModal("No attendance rows returned for this class.");
   return null;
  }
  return inserted;
 } catch (error) {
  atShowErrorModal("error --- " + (error && error.message ? error.message : String(error)));
  return null;
 }
}
// Initialize the app
async function shoAppInit(data, cfg) {
 a_dm_cfg = cfg || {};
 // Set initial volume
 if (e_lements.volumeControl) {
  e_lements.volumeControl.value = v_olume * 100;
  e_lements.volumeControl.addEventListener("input", handleVolumeChange);
 }
 e_lements.i_nstall_pwa?.addEventListener("click", () => {
  if (typeof window.f_n_sho_install_modal === "function") {
   window.f_n_sho_install_modal(1);
   atHideAllModals();
  } else
   showToast("install function not found");
 });

 // Set up event listeners
 setupEventListeners();

 // Update notification badges
 updateNotificationBadges();
 await displayClassCards();
 setupClassModal();
 setupRollModalListeners();
}

function setupClassModal() {
 // Class selection
 document.getElementById("at_select_class")?.addEventListener("click", () => {
  playClickSound();
  showClassSelectionModal();
 });

 // Subject selection
 document.getElementById("at_select_subject")?.addEventListener("click", () => {
  playClickSound();
  showSubjectSelectionModal();
 });

 // Division is always uppercase, both while typing and when saved
 atBindDivisionUpper(document.getElementById("at_select_division"));

 // Save button
 document.getElementById("at_save_class_info")?.addEventListener("click", () => {
  playClickSound();
  saveClassInfo()
   .then(() => console.log(''))
   .catch(err => console.error('Error saving:', err));
 });
}

function showClassSelectionModal() {
 const modal = document.getElementById(i_d_class_selection_modal);
 atPopulateSelectionModal(modal, appData.clss, row => {
  const classInput = document.getElementById("at_select_class");
  classInput.value = row.dataset.name;
  classInput.dataset.id = row.dataset.id;
  atHideModal(modal);
 });
}

function showSubjectSelectionModal() {
 const modal = document.getElementById(i_d_subject_selection_modal);
 atPopulateSelectionModal(modal, appData.subs, row => {
  const subjectInput = document.getElementById("at_select_subject");
  subjectInput.value = row.dataset.name;
  subjectInput.dataset.id = row.dataset.id;
  atHideModal(modal);
 });
}

// Variables for roll number tracking
let c_urrent_roll_data = {
 classInfo: null,
 rollStatus: {}
};

async function showRollNumberModal(classInfo) {
 const modal = document.getElementById("at_roll_modal");
 const gridContainer = document.getElementById("at_roll_grid_container");
 const detailsContainer = document.getElementById("at_roll_details_container");

 // Store current class info
 c_urrent_roll_data.classInfo = classInfo;
 c_urrent_roll_data.rollStatus = {};
 const lectureJ = atClassJ(classInfo);


 try {
  let db = dbDexieManager.dbCache.get(dbnm);
  if (!db || (typeof db.isOpen === 'function' && !db.isOpen())) {
   db = await dbDexieManager.ensureDbOpen(dbnm);
  }
  if (!db) {
   showToast("Database not initialized");
   return;
  }

  const startRoll = parseInt(classInfo.startRoll);
  const endRoll = parseInt(classInfo.endRoll);
  if (isNaN(startRoll) || isNaN(endRoll) || endRoll < startRoll) {
   showToast("Invalid class roll range");
   return;
  }

  // Idempotently prepare class rows for every active-session year (fn43),
  // then mirror them into the matching local at~YY tables.
  const ensured = await ensureClassRowsForSession(classInfo);
  if (!ensured) return;

  const initialDate = new Date();
  const initialYear = atYearSuffix(initialDate);
  const stuLst = await atLoadClassRowsForYear(db, classInfo, initialYear);
  if (!atRowsHaveAllRolls(stuLst, classInfo, lectureJ)) {
   showCustomAlert(`Attendance rows for ${classInfo.className} - [${atUpperDiv(classInfo.division)}] are not available for ${initialYear}.`, false);
   return;
  }

  // Store the student list for later use
  c_urrent_roll_data.year = initialYear;
  c_urrent_roll_data.stuLst = stuLst;

  detailsContainer.innerHTML = `<div class="alert alert-light border mb-2 py-2 px-3">${atAttendanceSummaryHtml(classInfo, [lectureJ])}</div>`;

  // Date navigation controls
  const dateNavContainer = document.createElement('div');
  dateNavContainer.className = 'd-flex align-items-center justify-content-between gap-2 mb-2';
  dateNavContainer.innerHTML = `
<button type="button" class="btn btn-sm btn-outline-secondary" id="at_prev_date" aria-label="Previous day">&lt;</button>
<div class="fw-bold small text-center flex-grow-1" id="at_current_date">${formatDate(new Date())}</div>
<button type="button" class="btn btn-sm btn-outline-secondary" id="at_next_date" aria-label="Next day">&gt;</button>
`;
  detailsContainer.appendChild(dateNavContainer);

  // Store current date in our data object
  c_urrent_roll_data.currentDate = initialDate;

  // Get current day of year and update display
  const dayOfYear = getDayOfYear(c_urrent_roll_data.currentDate);
  updateRollStatusForDay(dayOfYear);

  // Add event listeners for date navigation
  document.getElementById('at_prev_date').addEventListener('click', () => {
   playClickSound();
   navigateDate(-1); // Previous day
   document.querySelectorAll('input[name="bulk_status"]').forEach(radio => {
    radio.checked = false;
   });
  });

  document.getElementById('at_next_date').addEventListener('click', () => {
   playClickSound();
   navigateDate(1); // Next day
   document.querySelectorAll('input[name="bulk_status"]').forEach(radio => {
    radio.checked = false;
   });
  });

  // Add this helper function to format dates
  function formatDate(date) {
   return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
   });
  }

  let dateNavBusy = false;
  // Date navigation is allowed for any date within the active academic session,
  // including previous calendar years, and always uses that date's atYY table.
  async function navigateDate(days) {
   if (dateNavBusy) return;
   const newDate = new Date(c_urrent_roll_data.currentDate);
   newDate.setDate(newDate.getDate() + days);
   const check = window.atSessionValidateDate(newDate);
   if (!check.ok) {
    atShowErrorModal(check.error);
    return;
   }
   if (!check.inSession) {
    const active = window.atSessionInfo(new Date());
    const rangeText = window.atSessionRangeText(active);
    showCustomAlert(`Attendance can only be marked for dates within the active academic session${rangeText ? " (" + rangeText + ")" : ""}.`, false);
    return;
   }
   dateNavBusy = true;
   try {
    const newYear = check.yearSuffix;
    if (newYear !== c_urrent_roll_data.year || !atRowsHaveAllRolls(c_urrent_roll_data.stuLst, classInfo, lectureJ)) {
     let yearRows = await atLoadClassRowsForYear(db, classInfo, newYear);
     if (!atRowsHaveAllRolls(yearRows, classInfo, lectureJ)) {
      const ensured = await ensureClassRowsForSession(classInfo);
      if (!ensured) return;
      yearRows = await atLoadClassRowsForYear(db, classInfo, newYear);
     }
     if (!atRowsHaveAllRolls(yearRows, classInfo, lectureJ)) {
      showCustomAlert(`Attendance rows for ${classInfo.className} - [${atUpperDiv(classInfo.division)}] are not available for ${newDate.getFullYear()}.`, false);
      return;
     }
     c_urrent_roll_data.year = newYear;
     c_urrent_roll_data.stuLst = yearRows;
    }

    c_urrent_roll_data.currentDate = newDate;

    // Update the displayed date
    document.getElementById('at_current_date').textContent = formatDate(newDate);

    // Get the day of year (1-366)
    const dayOfYear = getDayOfYear(newDate);

    // Update the roll status display for this day
    updateRollStatusForDay(dayOfYear);
   } finally {
    dateNavBusy = false;
   }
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
    const rollCircle = document.querySelector(`.at_roll_circle[data-roll="${roll}"]`);
    if (!rollCircle) continue;

    // Find the student record for this roll number
    const studentRecord = stuLst.find(s =>
     s.f == classInfo.classId &&
     atSameDiv(s.g, classInfo.division) &&
     s.h == classInfo.subjectId &&
     s.i == roll &&
     Number(s.j || 0) === lectureJ
    );

    let status = '0'; // Default to grey (no data)

    if (studentRecord) {
     // Get the status for this specific day
     const dayStatus = studentRecord[`d${dayOfYear}`];

     if (dayStatus !== undefined && dayStatus !== null && dayStatus !== "") {
      status = dayStatus.toString();
     }
    }

    // Update UI
    atSetRollCircleStatus(rollCircle, status);

    // Update our data object
    c_urrent_roll_data.rollStatus[roll] = {
     status: parseInt(status),
     id: studentRecord ? studentRecord.a : null,
     dayOfYear: dayOfYear // Store which day we're viewing
    };
   }
  }

  // Clear previous grid
  gridContainer.innerHTML = '';

  for (let roll = startRoll; roll <= endRoll; roll++) {
   const rollCircle = document.createElement('button');
   rollCircle.type = 'button';
   rollCircle.textContent = roll;
   rollCircle.dataset.roll = roll;
   atSetRollCircleStatus(rollCircle, '0');

   // Find matching student record
   const studentRecord = stuLst.find(s =>
    s.f == classInfo.classId &&
    atSameDiv(s.g, classInfo.division) &&
    s.h == classInfo.subjectId &&
    s.i == roll &&
    Number(s.j || 0) === lectureJ
   );

   // If student record found, set initial status
   if (studentRecord) {
    let status = '0'; // Default
    if (studentRecord.oflDtt) {
     status = '1'; // Present (green)
    } else if (studentRecord.fcmDtt) {
     status = '2'; // Absent (orange)
    }

    atSetRollCircleStatus(rollCircle, status);

    // Store in our data object
    c_urrent_roll_data.rollStatus[roll] = parseInt(status);
   }

   rollCircle.addEventListener('click', () => toggleRollStatus(rollCircle));

   gridContainer.appendChild(rollCircle);
  }

  // Load saved status if available (this will override any DB-loaded status)
  loadRollStatus(classInfo);

  // Initialize with current day's data
  updateRollStatusForDay(dayOfYear);

  // Show modal
  atShowModal(modal);
 } catch (error) {
  console.error("Database error:", error);
  showToast("Database error occurred");
 }

 document.querySelectorAll('input[name="bulk_status"]').forEach(radio => {
  radio.checked = false;
 });
}

function prefillClassModal(classInfo) {
 // Set class selection
 const classInput = document.getElementById("at_select_class");
 classInput.value = classInfo.className;
 classInput.dataset.id = classInfo.classId;

 // Set division (always uppercase)
 const divisionInput = document.getElementById("at_select_division");
 divisionInput.value = atUpperDiv(classInfo.division);

 // Set subject
 const subjectInput = document.getElementById("at_select_subject");
 subjectInput.value = classInfo.subjectName;
 subjectInput.dataset.id = classInfo.subjectId;

 // Set start roll
 const startRollInput = document.getElementById("at_start_roll");
 startRollInput.value = classInfo.startRoll;

 // Prefill student count in the confirmation box when this flow is reopened
 atPrefillStudentCount = parseInt(classInfo.studentCount, 10) || 0;
}

// Toggle roll number status
function toggleRollStatus(rollCircle) {
 playClickSound();
 const currentStatus = parseInt(rollCircle.dataset.status);
 let newStatus = (currentStatus + 1) % 3; // Cycle through 0,1,2
 const rollNumber = parseInt(rollCircle.dataset.roll);

 // Get the student record for this roll number
 const stuLst = c_urrent_roll_data.stuLst || [];
 const studentRecord = stuLst.find(s => s.i != null && String(s.i) === String(rollNumber));

 // Update UI
 atSetRollCircleStatus(rollCircle, newStatus);

 // Get current day of year
 const dayOfYear = getDayOfYear(c_urrent_roll_data.currentDate);

 // Update our data object
 c_urrent_roll_data.rollStatus[rollNumber] = {
  status: newStatus,
  id: studentRecord ? studentRecord.a : null,
  dayOfYear: dayOfYear,
  changed: true // Mark that this status was changed
 };
}

// Load saved roll status
function loadRollStatus(classInfo) {
 const savedData = localStorage.getItem(`rollStatus_${classInfo.classId}_${classInfo.division}_${atClassJ(classInfo)}`);
 if (!savedData) return;

 try {
  const parsedData = JSON.parse(savedData);
  Object.entries(parsedData).forEach(([roll, data]) => {
   const rollCircle = document.querySelector(`.at_roll_circle[data-roll="${roll}"]`);
   if (rollCircle) {
    const status = typeof data === 'object' ? data.status : data;
    atSetRollCircleStatus(rollCircle, status);

    // Update our data object with the full structure
    c_urrent_roll_data.rollStatus[roll] = {
     status: parseInt(status),
     id: typeof data === 'object' ? data.id : null,
     d1: parseInt(status)
    };
   }
  });
 } catch (e) {
  console.error("Error loading roll status:", e);
 }
}

async function saveRollStatus() {
 if (!c_urrent_roll_data.classInfo) return;
 const lectureJ = atClassJ(c_urrent_roll_data.classInfo);

 // Get current day of year
 const dayOfYear = getDayOfYear(c_urrent_roll_data.currentDate);
 const stuLst = c_urrent_roll_data.stuLst || [];
 const formattedChangedStatuses = [];

 const dayProperty = `d${dayOfYear}`;
 Object.entries(c_urrent_roll_data.rollStatus).forEach(([roll, data]) => {
  const rollNumber = parseInt(roll);

  // Only process changed statuses for the current day
  if (data.changed && data.dayOfYear === dayOfYear) {
   const studentRecord = stuLst.find(s =>
    s.f != null && s.h != null && s.i != null &&
    s.f.toString() === c_urrent_roll_data.classInfo.classId.toString() &&
    atSameDiv(s.g, c_urrent_roll_data.classInfo.division) &&
    s.h.toString() === c_urrent_roll_data.classInfo.subjectId.toString() &&
    String(s.i) === String(rollNumber) &&
    Number(s.j || 0) === lectureJ
   );

   if (studentRecord) {
    const prevVal = studentRecord[`d${dayOfYear}`];
    const prevNum = (prevVal === null || prevVal === undefined || prevVal === "") ? 0 : Number(prevVal);
    if (prevNum !== Number(data.status)) {
     formattedChangedStatuses.push({
      a: studentRecord.a,
      i: studentRecord.i,
      xx: data.status
     });
    }
   }
  }
 });

 if (formattedChangedStatuses.length === 0) {
  showToast("No changes to save");
  return;
 }

 if (!window.atRequireSession(new Date())) return;
 const dateCheck = window.atSessionValidateDate(c_urrent_roll_data.currentDate);
 if (!dateCheck.ok) {
  atShowErrorModal(dateCheck.error);
  return;
 }
 if (!dateCheck.inSession) {
  const rangeText = window.atSessionRangeText(dateCheck.session);
  showCustomAlert(`Attendance can only be saved for dates within the active academic session${rangeText ? " (" + rangeText + ")" : ""}.`, false);
  return;
 }
 const saveYear = dateCheck.yearSuffix;

 clearPayload0();
 payload0.ul = "2/0a.php";
 payload0.gt = 2;
 payload0.vw = 1;
 payload0.fn = 44;
 payload0.x0 = saveYear;
 payload0.x1 = dayOfYear; // Send the day of year we're updating
 payload0.x2 = c_urrent_roll_data.classInfo.classId;
 payload0.x3 = atUpperDiv(c_urrent_roll_data.classInfo.division).toLowerCase();
 payload0.x4 = c_urrent_roll_data.classInfo.subjectId;
 payload0.x5 = lectureJ;
 payload0.l1 = formattedChangedStatuses;

 try {
  const response = await fnj4(null, payload0, 1, 1, "loader", 20000, 1, 1);

  if (response) {
   if (response.su === 1) {
    let t579mp = "d" + dayOfYear;
    const updatedData = formattedChangedStatuses.map(obj => {
     const { xx, ...rest } = obj;
     return { ...rest, [t579mp]: xx };
    });
    let dbug = "dbug";

    const t635mp = await dbDexieManager.insertToDexie(dbnm, "at~" + saveYear, updatedData, true, "a");
    if (t635mp && t635mp.success) {
     showToast("roll numbers added successfully");
     atHideModal(document.getElementById("at_roll_modal"));
     await displayClassCards();
    } else {
     showToast("error --- adding roll numbers");
     console.error('Failed to add records:', t635mp ? t635mp.error : 'Unknown error');
    }


    /*const result = await dbManager.procssRslt2(dbnm, "at~"+curYr, response.fn44, ["a","f","g","h","i",`d${dayOfYear}`]);
    if (result.success) {
    // Clear the changed flags for saved statuses
    Object.values(c_urrent_roll_data.rollStatus).forEach(data => {
    if (data.dayOfYear === dayOfYear) {
    data.changed = false;
    }
    });

    showToast("Attendance saved successfully");
    } else {
    showToast("Error saving attendance");
    console.error('Failed to add records:', result.error);
    }*/
   } else {
    showOKmodal(response.ms);
   }
  }
 } catch (error) {
  showToast("Error: " + error.message);
  console.error("Error saving roll status:", error);
 }
}

// Setup event listeners for roll modal
function setupRollModalListeners() {
 document.getElementById("at_roll_save")?.addEventListener('click', () => {
  playClickSound();
  saveRollStatus();
 });

 document.getElementById("at_roll_cancel")?.addEventListener('click', () => {
  playClickSound();
  atHideModal(document.getElementById("at_roll_modal"));
 });

 // Add bulk status change functionality
 // document.getElementById("at_apply_bulk_status")?.addEventListener('click', () => {
 //     playClickSound();
 //     const selectedStatus = document.querySelector('input[name="bulk_status"]:checked').value;
 //     applyBulkStatus(parseInt(selectedStatus));
 // });
 document.querySelectorAll('input[name="bulk_status"]').forEach(radio => {
  radio.addEventListener('change', (e) => {
   playClickSound();
   applyBulkStatus(parseInt(e.target.value));
  });
 });
}

function applyBulkStatus(status) {
 const classInfo = c_urrent_roll_data.classInfo;
 if (!classInfo) return;

 const startRoll = parseInt(classInfo.startRoll);
 const endRoll = parseInt(classInfo.endRoll);
 const dayOfYear = getDayOfYear(c_urrent_roll_data.currentDate);

 for (let roll = startRoll; roll <= endRoll; roll++) {
  const rollCircle = document.querySelector(`.at_roll_circle[data-roll="${roll}"]`);
  if (!rollCircle) continue;

  // Update UI
  atSetRollCircleStatus(rollCircle, status);

  // Find the student record for this roll number
  const studentRecord = c_urrent_roll_data.stuLst?.find(s =>
   s.f == classInfo.classId &&
   atSameDiv(s.g, classInfo.division) &&
   s.h == classInfo.subjectId &&
   s.i == roll
  );

  // Update our data object
  c_urrent_roll_data.rollStatus[roll] = {
   status: status,
   id: studentRecord ? studentRecord.a : null,
   dayOfYear: dayOfYear,
   changed: true // Mark that this status was changed
  };
 }
}

function getStatusName(status) {
 switch (status) {
  case 0: return "None";
  case 1: return "Present";
  case 2: return "Absent";
  default: return "Unknown";
 }
}

// Compact teacher cards (2 per row) with ellipsis actions
async function displayClassCards() {
 const container = document.getElementById('at_class_cards_container');
 if (!container) return;

 const savedClasses = JSON.parse(localStorage.getItem('classInfo')) || [];
 container.innerHTML = '';

 if (savedClasses.length === 0) {
  container.innerHTML = '<div class="col-12 text-center text-secondary py-4">No class information saved yet.</div>';
  return;
 }

 const multiLecture = atMultiLectureMax() > 1;

 savedClasses.forEach((classInfo, index) => {
  const j = atClassJ(classInfo);
  const lectureNo = j + 1;
  const color = atLectureBootstrapColor(j);
  const col = document.createElement('div');
  col.className = 'col-6 col-md-4 col-lg-3';

  const card = document.createElement('div');
  card.className = 'card h-100 rounded-4 at_class_card at_clickable border-0' +
   (multiLecture ? ' border border-2 border-' + color : '');
  card.dataset.index = index;

  const clsNm = atEscHtml(classInfo.className);
  const divNm = atEscHtml(atUpperDiv(classInfo.division));
  const subjNm = atEscHtml(classInfo.subjectName);

  card.innerHTML = `
   <div class="card-body p-2 d-flex flex-column gap-1">
    <div class="d-flex align-items-center gap-1">
     <div class="fw-semibold text-truncate flex-grow-1" title="${clsNm}">${clsNm}</div>
     <span class="badge rounded-pill text-bg-${color}" title="Lecture ${lectureNo}">${lectureNo}</span>
     <div class="dropdown">
      <button type="button" class="btn btn-sm btn-link text-secondary p-0 lh-1 at_class_card_menu_btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Actions" title="Actions"><i class="fa-solid fa-ellipsis-vertical"></i></button>
      <ul class="dropdown-menu dropdown-menu-end">
       <li><button type="button" class="dropdown-item at_report_button"><i class="fa-solid fa-file-pdf me-2"></i>Generate Report</button></li>
       <li><button type="button" class="dropdown-item text-danger at_class_card_delete"><i class="fa-solid fa-trash me-2"></i>Delete</button></li>
      </ul>
     </div>
    </div>
    <div class="d-flex align-items-center gap-1 small">
     <span class="badge rounded-pill text-bg-primary">[${divNm}]</span>
     <span class="text-truncate text-secondary" title="${subjNm}">${subjNm}</span>
    </div>
   </div>`;

  const menuBtn = card.querySelector('.at_class_card_menu_btn');
  menuBtn.addEventListener('click', (e) => {
   e.stopPropagation();
  });

  const reportBtn = card.querySelector('.at_report_button');
  reportBtn.addEventListener('click', (e) => {
   e.stopPropagation();
   if (typeof bootstrap !== 'undefined' && bootstrap.Dropdown) {
    const dd = bootstrap.Dropdown.getInstance(menuBtn);
    if (dd) dd.hide();
   }
   generateAttendanceReport(classInfo);
  });

  const deleteBtn = card.querySelector('.at_class_card_delete');
  deleteBtn.addEventListener('click', (e) => {
   e.stopPropagation();
   if (typeof bootstrap !== 'undefined' && bootstrap.Dropdown) {
    const dd = bootstrap.Dropdown.getInstance(menuBtn);
    if (dd) dd.hide();
   }
   deleteClassCard(index);
  });

  // Tap card to mark attendance
  card.addEventListener('click', async (e) => {
   if (e.target.closest('.dropdown')) return;
   playClickSound();
   await showRollNumberModal(classInfo);
  });

  col.appendChild(card);
  container.appendChild(col);
 });
}

function atConfirmClassNameInfo(info, defaultCount) {
 return new Promise(resolve => {
  const modal = document.createElement('div');
  modal.className = 'modal fade';
  modal.id = 'at_confirm_class_modal';
  modal.tabIndex = -1;
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
   <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
     <div class="modal-header">
      <h2 class="modal-title fs-5">Confirm Class Details</h2>
      <button type="button" class="btn-close at_modal_close" data-bs-dismiss="modal" aria-label="Close"></button>
     </div>
     <div class="modal-body">
      <div class="d-flex flex-column gap-2 mb-3">
       <div class="d-flex justify-content-between align-items-center border-bottom pb-2"><span class="text-secondary small">Class</span><span class="fw-semibold text-end" id="at_confirm_class"></span></div>
       <div class="d-flex justify-content-between align-items-center border-bottom pb-2"><span class="text-secondary small">Division</span><span class="fw-semibold" id="at_confirm_division"></span></div>
       <div class="d-flex justify-content-between align-items-center border-bottom pb-2"><span class="text-secondary small">Subject</span><span class="fw-semibold text-end" id="at_confirm_subject"></span></div>
       <div class="d-flex justify-content-between align-items-center border-bottom pb-2"><span class="text-secondary small">Start Roll No.</span><span class="fw-semibold" id="at_confirm_start_roll"></span></div>
       <div class="d-flex justify-content-between align-items-center border-bottom pb-2 d-none" id="at_confirm_lecture_row"><span class="text-secondary small">Lecture</span><span class="badge rounded-pill text-bg-warning" id="at_confirm_lecture"></span></div>
      </div>
      <div class="mb-3">
       <label class="form-label" for="at_confirm_student_count">Number of Students:</label>
       <input type="number" id="at_confirm_student_count" class="form-control" min="1" step="1" inputmode="numeric" placeholder="Enter number of students" autocomplete="off">
       <div id="at_confirm_count_error" class="text-danger small mt-1 d-none">Please enter a valid number of students.</div>
      </div>
      <div class="d-flex justify-content-between align-items-center border rounded-3 bg-body-tertiary px-3 py-2 mb-3">
       <span class="text-secondary small">End Roll No.</span>
       <span class="fw-bold" id="at_confirm_end_roll">?</span>
      </div>
      <div class="d-flex justify-content-end gap-2">
       <button type="button" class="btn btn-outline-secondary" id="at_confirm_cancel">Cancel</button>
       <button type="button" class="btn btn-primary" id="at_confirm_ok">Confirm &amp; Save</button>
      </div>
     </div>
    </div>
   </div>`;
  modal.querySelector('#at_confirm_class').textContent = info.className;
  modal.querySelector('#at_confirm_division').textContent = atUpperDiv(info.division);
  modal.querySelector('#at_confirm_subject').textContent = info.subjectName;
  modal.querySelector('#at_confirm_start_roll').textContent = info.startRoll;
  const lectureRow = modal.querySelector('#at_confirm_lecture_row');
  if (info.lectureJ > 0) {
   modal.querySelector('#at_confirm_lecture').textContent = 'Lecture ' + (info.lectureJ + 1);
   lectureRow.classList.remove('d-none');
   lectureRow.classList.add('at_class_confirm_lecture_pulse');
  } else {
   lectureRow.classList.add('d-none');
  }

  const countInput = modal.querySelector('#at_confirm_student_count');
  const endRollEl = modal.querySelector('#at_confirm_end_roll');
  const errorEl = modal.querySelector('#at_confirm_count_error');
  const startNum = Number(info.startRoll);
  const blockedRanges = Array.isArray(info.blockedRanges) ? info.blockedRanges : [];
  const requiredEndRoll = info.requiredEndRoll == null ? null : Number(info.requiredEndRoll);
  if (defaultCount > 0) countInput.value = String(defaultCount);

  const validateCount = () => {
   const raw = String(countInput.value || '').trim();
   if (!/^\d+$/.test(raw) || Number(raw) < 1) {
    return { ok: false, message: 'Please enter a valid number of students.' };
   }
   const count = Number(raw);
   const endRoll = startNum + count - 1;
   if (requiredEndRoll != null && endRoll !== requiredEndRoll) {
    return { ok: false, message: 'End roll must be ' + requiredEndRoll + ' to match the existing lecture.' };
   }
   const overlap = atFindRangeOverlap(startNum, endRoll, blockedRanges);
   if (overlap) {
    return { ok: false, message: atOverlapMessage(overlap) };
   }
   return { ok: true, count: count, endRoll: endRoll };
  };
  const showError = message => {
   errorEl.textContent = message;
   errorEl.classList.remove('d-none');
   countInput.classList.add('is-invalid');
  };
  const clearError = () => {
   errorEl.classList.add('d-none');
   countInput.classList.remove('is-invalid');
  };
  const refreshValidation = showEmptyError => {
   const raw = String(countInput.value || '').trim();
   if (!raw && !showEmptyError) {
    clearError();
    return null;
   }
   const result = validateCount();
   if (result.ok) clearError();
   else showError(result.message);
   return result;
  };
  const recalc = () => {
   const raw = String(countInput.value || '').trim();
   if (/^\d+$/.test(raw) && Number(raw) >= 1) {
    endRollEl.textContent = String(startNum + Number(raw) - 1);
   } else {
    endRollEl.textContent = '?';
   }
  };
  recalc();
  refreshValidation(false);

  let settled = false;
  const finish = result => {
   if (settled) return;
   settled = true;
   resolve(result);
   if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    const inst = bootstrap.Modal.getInstance(modal);
    if (inst) {
     modal.addEventListener('hidden.bs.modal', () => modal.remove(), { once: true });
     inst.hide();
     return;
    }
   }
   modal.remove();
  };
  const submit = () => {
   const result = refreshValidation(true);
   if (!result || !result.ok) {
    countInput.focus();
    return;
   }
   finish({ studentCount: result.count, endRoll: String(result.endRoll) });
  };

  countInput.addEventListener('input', () => {
   recalc();
   refreshValidation(false);
  });
  countInput.addEventListener('keydown', e => {
   if (e.key === 'Enter') {
    e.preventDefault();
    submit();
   }
  });
  modal.querySelector('#at_confirm_cancel').addEventListener('click', () => finish(null));
  modal.querySelector('#at_confirm_ok').addEventListener('click', submit);
  modal.addEventListener('hidden.bs.modal', () => {
   modal.remove();
   if (!settled) {
    settled = true;
    resolve(null);
   }
  }, { once: true });
  modal.addEventListener('click', e => {
   if (e.target === modal) finish(null);
  });
  modal.addEventListener('shown.bs.modal', () => {
   countInput.focus();
   if (countInput.value) countInput.select();
  }, { once: true });

  document.body.appendChild(modal);
  atShowModal(modal);
 });
}

async function saveClassInfo() {
 const classInput = document.getElementById("at_select_class");
 const divisionInput = document.getElementById("at_select_division");
 const startRollInput = document.getElementById("at_start_roll");
 const subjectInput = document.getElementById("at_select_subject");

 // Validate inputs
 if (!classInput.value || !classInput.dataset.id) {
  showToast("Please select a class");
  return;
 }

 const division = atUpperDiv(divisionInput.value);
 if (!division) {
  showToast("Please enter division");
  return;
 }

 if (!subjectInput.value || !subjectInput.dataset.id) {
  showToast("Please select a subject");
  return;
 }

 const startRollRaw = String(startRollInput.value || "").trim();
 if (!/^\d+$/.test(startRollRaw) || Number(startRollRaw) < 1) {
  showToast("Please enter a valid starting roll number");
  return;
 }
 const startNum = Number(startRollRaw);

 // Separate confirmation when start roll > 1 does not end in 1
 // (typo guard: 10, 12, 100, 200, 203, 22...)
 if (startNum > 1 && startNum % 10 !== 1) {
  const startRollOk = await my1Modal.confirm(
   `Starting roll number is ${startNum}, which does not end in 1. Please confirm this is correct.`,
   { title: "Confirm Start Roll Number" }
  );
  if (!startRollOk) return;
 }

 const maxLectures = atMultiLectureMax();

 // Existing cards for same class + division + subject
 const savedBefore = JSON.parse(localStorage.getItem('classInfo')) || [];
 const groupInfo = {
  classId: classInput.dataset.id,
  division: division,
  subjectId: subjectInput.dataset.id
 };
 const sameClassSubjectCards = savedBefore.filter(c => atSameClassSubjectGroup(c, groupInfo));
 const sameStartCards = sameClassSubjectCards.filter(c => atSavedClassStart(c) === startNum);

 let lectureJ = 0;
 let blockedRanges = [];
 let requiredEndRoll = null;

 if (sameStartCards.length > 0) {
  let maxExistingJ = -1;
  let lastLectureCard = null;
  sameStartCards.forEach(c => {
   const cj = atClassJ(c);
   if (cj > maxExistingJ) {
    maxExistingJ = cj;
    lastLectureCard = c;
   }
  });

  if (maxLectures <= 1) {
   my1Modal.ok("This class card already exists.");
   return;
  }
  const nextJ = maxExistingJ + 1;
  if (nextJ >= maxLectures) {
   my1Modal.ok("Maximum " + maxLectures + " lectures per day reached for this class, division and subject.");
   return;
  }
  const nextLectureNo = nextJ + 1;
  const takeMultiple = await my1Modal.confirm(
   `Add Lecture ${nextLectureNo} for this class, division, subject and starting roll?`,
   { title: `Add Lecture ${nextLectureNo}` }
  );
  if (!takeMultiple) {
   const clsModal = document.getElementById(i_d_class_modal);
   if (clsModal) atHideModal(clsModal);
   return;
  }
  lectureJ = nextJ;
  requiredEndRoll = atSavedClassEnd(lastLectureCard);
  // Same-start cards intentionally share rolls; still guard other roll groups.
  blockedRanges = sameClassSubjectCards
   .filter(c => atSavedClassStart(c) !== startNum)
   .map(c => ({ start: atSavedClassStart(c), end: atSavedClassEnd(c) }));
 } else {
  blockedRanges = sameClassSubjectCards.map(c => ({
   start: atSavedClassStart(c),
   end: atSavedClassEnd(c)
  }));
  const startConflict = atFindRangeOverlap(startNum, startNum, blockedRanges);
  if (startConflict) {
   my1Modal.ok(atOverlapMessage(startConflict));
   return;
  }
 }

 // Final confirmation: show filled info, ask student count, preview end roll
 const confirmed = await atConfirmClassNameInfo({
  className: classInput.value,
  division: division,
  subjectName: subjectInput.value,
  startRoll: String(startNum),
  lectureJ: lectureJ,
  blockedRanges: blockedRanges,
  requiredEndRoll: requiredEndRoll
 }, atPrefillStudentCount);
 if (!confirmed) return;

 const studentCount = confirmed.studentCount;
 const endRoll = confirmed.endRoll;
 const startRoll = String(startNum);
 if (!window.atRequireSession(new Date())) return;

 // Safety re-check after confirmation
 if (requiredEndRoll != null && Number(endRoll) !== requiredEndRoll) {
  my1Modal.ok("End roll must be " + requiredEndRoll + " to match the existing lecture.");
  return;
 }
 const finalOverlap = atFindRangeOverlap(startNum, Number(endRoll), blockedRanges);
 if (finalOverlap) {
  my1Modal.ok(atOverlapMessage(finalOverlap));
  return;
 }

 // Create class info object
 const classInfo = {
  classId: classInput.dataset.id,
  className: classInput.value,
  division: division,
  studentCount: studentCount,
  startRoll: startRoll,
  endRoll: endRoll,
  subjectId: subjectInput.dataset.id,
  subjectName: subjectInput.value,
  j: lectureJ,
  timestamp: new Date().toISOString()
 };

 // fn43 prepares class rows in every active-session year (server) and the
 // helper mirrors the tagged rows into each matching local at~YY table.
 const inserted = await ensureClassRowsForSession(classInfo);
 if (!inserted) return;
 showToast("roll numbers added successfully");

 // Get existing saved classes or initialize empty array
 const savedClasses = JSON.parse(localStorage.getItem('classInfo')) || [];

 // Check if this class+division+sub+rollStrt+rollEnd+lecture combination already exists
 const existingIndex = savedClasses.findIndex(c =>
  c.classId.toString() === classInfo.classId.toString() &&
  atSameDiv(c.division, classInfo.division) &&
  c.subjectId.toString() === classInfo.subjectId.toString() &&
  c.startRoll.toString() === classInfo.startRoll.toString() &&
  c.endRoll.toString() === classInfo.endRoll.toString() &&
  atClassJ(c) === lectureJ
 );

 if (existingIndex >= 0) {
  // Update existing entry
  savedClasses[existingIndex] = classInfo;
 } else {
  // Add new entry
  savedClasses.push(classInfo);
 }

 // Save back to localStorage
 localStorage.setItem('classInfo', JSON.stringify(savedClasses));
 atPrefillStudentCount = 0;

 atHideModal(document.getElementById(i_d_class_modal));
 await displayClassCards();
}

async function deleteClassCard(index) {
 const savedClasses = JSON.parse(localStorage.getItem('classInfo')) || [];

 if (index >= 0 && index < savedClasses.length) {
  showCustomAlert(`Are you sure you want to delete ${savedClasses[index].className} - ${atUpperDiv(savedClasses[index].division)}?`, true)
   .then(confirmed => {
    if (confirmed) {
     savedClasses.splice(index, 1);
     localStorage.setItem('classInfo', JSON.stringify(savedClasses));
     //await displayClassCards();
     location.reload();
     showToast('Class information deleted successfully');
    }
   });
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
  appData.tkLst = appData.tkLst.filter(token => token !== oldToken);
 }
 // Check if new token already exists
 if (appData.tkLst.includes(newToken)) {
  console.log("New token already exists in the list");
  return;
 }
 // Check if we've reached the token limit
 let tokenLimit = 1;
 if (sho_da_tkLimit !== undefined)
  tokenLimit = sho_da_tkLimit;
 if (appData.tkLst.length >= sho_da_tkLimit) {
  // Remove the oldest token (first in array)
  appData.tkLst.shift();
 }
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
   if (typeof displayClassCards === "function") displayClassCards();
   break;
  default:
   console.log(`Unhandled FCM function type: ${fn}`);
 }
}
// Set up event listeners
function setupEventListeners() {
 document.getElementById("at_add_class_btn")?.addEventListener("click", () => {
  playClickSound();
  atPrefillStudentCount = 0;
  atHideModal(e_lements.configModal);
  atShowModal(document.getElementById(i_d_class_modal));
 });

 document.getElementById("at_admin_back_btn")?.addEventListener("click", () => {
  playClickSound();
  if (typeof window.atStoreView === "function") window.atStoreView("student");
  try { localStorage.removeItem("atViewAction"); } catch (e) { }
  window.location.href = window.location.pathname;
 });

 document.getElementById("at_settings_icon").addEventListener("click", () => {
  playClickSound();
  atShowModal(e_lements.configModal);
  addGlowEffect(e_lements.configModal);
 });

 document.querySelectorAll(".at_modal_close").forEach(btn => {
  btn.addEventListener("click", () => {
   playClickSound();
  });
 });
}

// Save properties
function saveProperties() {
 appData.slideTime = parseInt(document.getElementById("at_slide_time").value) || 3;
 appData.offerLine = document.getElementById("at_offer_line").value;
 appData.retToday = document.getElementById("at_ret_today").value;
 appData.shoInDemand = document.getElementById("at_in_demand_toggle").checked ? 1 : 0;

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
  played.catch(e => {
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

function atReportLectureLabel(lectures) {
 const nums = (lectures || []).map(j => parseInt(j, 10)).filter(n => !isNaN(n) && n >= 0).map(j => j + 1);
 if (nums.length === 0) return 'Lecture 1';
 if (nums.length === 1) return `Lecture ${nums[0]}`;
 const contiguous = nums.every((n, idx) => idx === 0 || n === nums[idx - 1] + 1);
 if (contiguous) return `Lectures ${nums[0]}-${nums[nums.length - 1]}`;
 return `Lectures ${nums.join(', ')}`;
}

function atReportLectureTag(lectures) {
 const nums = (lectures || []).map(j => parseInt(j, 10)).filter(n => !isNaN(n) && n >= 0).map(j => j + 1);
 if (nums.length === 0) return 'L1';
 if (nums.length === 1) return `L${nums[0]}`;
 const contiguous = nums.every((n, idx) => idx === 0 || n === nums[idx - 1] + 1);
 if (contiguous) return `L${nums[0]}-${nums[nums.length - 1]}`;
 return 'L' + nums.join('_');
}

function getSavedLecturesForClass(classInfo) {
 try {
  const saved = JSON.parse(localStorage.getItem('classInfo')) || [];
  const set = new Set();
  saved.forEach(c => {
   if (String(c.classId) === String(classInfo.classId) &&
    String(c.division).toLowerCase() === String(classInfo.division).toLowerCase() &&
    String(c.subjectId) === String(classInfo.subjectId)) {
    set.add(atClassJ(c));
   }
  });
  return Array.from(set).sort((a, b) => a - b);
 } catch (e) {
  return [];
 }
}

function atReportNormalizeStatus(value) {
 const n = Number(value);
 return (n === 1 || n === 2) ? n : 0;
}

function atReportParseCount(value) {
 const n = parseInt(String(value == null ? '' : value).trim(), 10);
 return (!isNaN(n) && n > 0) ? n : 0;
}

function atReportLectureColorClass(j) {
 return atLectureBootstrapColor(j);
}

function atReportSummaryHeaderHtml(classInfo, lectures) {
 const list = (lectures || []).slice().sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
 return atAttendanceSummaryHtml(classInfo, list.length ? list : [atClassJ(classInfo)]);
}

function atParseLocalDateInput(value) {
 const raw = String(value || '').trim();
 const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
 if (m) {
  const localDate = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(localDate.getTime()) ? null : localDate;
 }
 if (!raw) return null;
 const parsed = new Date(raw);
 return isNaN(parsed.getTime()) ? null : parsed;
}

function atReportGetStatus(student, dayOfYear, lectureJ, multiLecture) {
 if (multiLecture) {
  const map = student.lectureStatus && student.lectureStatus[lectureJ];
  return map ? atReportNormalizeStatus(map[dayOfYear]) : 0;
 }
 return student.dailyStatus ? atReportNormalizeStatus(student.dailyStatus[dayOfYear]) : 0;
}

function atReportCounts(student, dates, ignoredDays, lectures, multiLecture) {
 let present = 0;
 let absent = 0;
 dates.forEach(date => {
  const dayOfYear = getDayOfYear(date);
  if (ignoredDays.has(dayOfYear)) return;
  if (multiLecture) {
   (lectures || []).forEach(j => {
    const status = atReportGetStatus(student, dayOfYear, j, true);
    if (status === 1) present++;
    else if (status === 2) absent++;
   });
  } else {
   const status = atReportGetStatus(student, dayOfYear, null, false);
   if (status === 1) present++;
   else if (status === 2) absent++;
  }
 });
 return { present, absent };
}

async function generateAttendanceReport(classInfo) {
 playClickSound();
 const sessionInfo = window.atRequireSession(new Date());
 if (!sessionInfo) return;
 const savedLectures = getSavedLecturesForClass(classInfo);
 const initialLectures = savedLectures.length ? savedLectures : [atClassJ(classInfo)];

 // Retrieve switch states from localStorage
 const showDetailedColumns = localStorage.getItem('attendanceReport_showDetailedColumns') === 'true';
 const showPercentageSign = localStorage.getItem('attendanceReport_showPercentageSign') !== 'false'; // Default to true

 // Create a modal for date selection
 const modal = document.createElement('div');
 modal.className = 'modal fade';
 modal.id = 'at_report_date_modal';
 modal.tabIndex = -1;
 modal.setAttribute('aria-hidden', 'true');

 // Create date selection content
 modal.innerHTML = `
<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl">
 <div class="modal-content">
  <div class="modal-header align-items-start">
   <div class="modal-title at_report_modal_title w-100" id="at_report_modal_title">${atReportSummaryHeaderHtml(classInfo, initialLectures)}</div>
   <button type="button" class="btn-close at_modal_close" data-bs-dismiss="modal" aria-label="Close"></button>
  </div>
  <div class="modal-body at_report_body">
   <div class="at_date_selection row g-3 mb-3">
    <div class="col-12 col-sm-6">
     <label class="form-label" for="at_report_from_date"><i class="fa-solid fa-calendar-alt me-1"></i>From Date:</label>
     <input type="date" id="at_report_from_date" class="form-control">
    </div>
    <div class="col-12 col-sm-6">
     <label class="form-label" for="at_report_to_date"><i class="fa-solid fa-calendar-alt me-1"></i>To Date:</label>
     <input type="date" id="at_report_to_date" class="form-control">
    </div>
   </div>

   <div class="at_report_options mb-2">
    <div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" id="at_detailed_columns" ${showDetailedColumns ? 'checked' : ''}><label class="form-check-label" for="at_detailed_columns"><i class="fa-solid fa-calendar-day me-1"></i>Show daily status columns</label></div>
    <div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" id="at_show_percentage_sign" ${showPercentageSign ? 'checked' : ''}><label class="form-check-label" for="at_show_percentage_sign"><i class="fa-solid fa-percent me-1"></i>Show percentage sign</label></div>
   </div>
   <div class="at_report_actions small text-secondary mb-2">settings are saved if generate button is clicked.</div>
   <div class="at_report_actions d-flex gap-2 justify-content-end mb-3">
    <button id="at_generate_report" type="button" class="btn btn-primary">
     <i class="fa-solid fa-chart-bar me-1"></i>Generate Report
    </button>
   </div>

   <div id="at_report_results_container" class="at_report_results_container d-none">
    <div class="at_report_summary mb-3"></div>
    <div class="at_report_table_container table-responsive border rounded-3">
     <table class="at_report_table table table-striped table-bordered table-sm align-middle mb-0">
      <thead></thead>
      <tbody></tbody>
      <tfoot></tfoot>
     </table>
    </div>
   </div>
  </div>
 </div>
</div>
`;

 // Add to document
 document.body.appendChild(modal);

 const today = new Date();
 const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
 const formatDateForInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
 };
 const sessionStart = sessionInfo.startDate ? new Date(sessionInfo.startDate) : null;
 const defaultFrom = (sessionStart && sessionStart > firstDayOfMonth) ? sessionStart : firstDayOfMonth;
 modal.querySelector('#at_report_from_date').value = formatDateForInput(defaultFrom);
 modal.querySelector('#at_report_to_date').value = formatDateForInput(today);

 // Set up event listeners
 modal.querySelector('.at_modal_close').addEventListener('click', () => {
  playClickSound();
 });
 modal.addEventListener('hidden.bs.modal', () => {
  modal.remove();
 }, { once: true });

 modal.querySelector('#at_generate_report').addEventListener('click', async () => {
  playClickSound();
  const fromDate = atParseLocalDateInput(modal.querySelector('#at_report_from_date').value);
  const toDate = atParseLocalDateInput(modal.querySelector('#at_report_to_date').value);
  const showDetailedColumns = modal.querySelector('#at_detailed_columns').checked;
  const showPercentageSign = modal.querySelector('#at_show_percentage_sign').checked;

  // Save switch states to localStorage
  localStorage.setItem('attendanceReport_showDetailedColumns', showDetailedColumns);
  localStorage.setItem('attendanceReport_showPercentageSign', showPercentageSign);

  if (!fromDate || !toDate) {
   showToast("Please select both dates");
   return;
  }

  if (fromDate > toDate) {
   showToast("From date cannot be after To date");
   return;
  }

  if (fromDate.getFullYear() !== toDate.getFullYear()) {
   showCustomAlert("Attendance reports support one calendar year at a time. Please select a From and To date within the same year.", false);
   return;
  }

  const activeSession = window.atRequireSession(new Date());
  if (!activeSession) return;
  const fromCheck = window.atSessionValidateDate(fromDate);
  const toCheck = window.atSessionValidateDate(toDate);
  if (!fromCheck.ok || !toCheck.ok) {
   atShowErrorModal((fromCheck.ok ? toCheck.error : fromCheck.error) || "invalid report date;");
   return;
  }
  if (!fromCheck.inSession || !toCheck.inSession) {
   const rangeText = window.atSessionRangeText(activeSession);
   showCustomAlert(`Attendance reports can only include dates within the active academic session${rangeText ? " (" + rangeText + ")" : ""}.`, false);
   return;
  }

  try {
   let db = dbDexieManager.dbCache.get(dbnm);
   if (!db || (typeof db.isOpen === 'function' && !db.isOpen())) {
    db = await dbDexieManager.ensureDbOpen(dbnm);
   }
   if (!db) {
    showToast("Database not initialized");
    return;
   }

   const startRoll = parseInt(classInfo.startRoll);
   const endRoll = parseInt(classInfo.endRoll);

   // Report ranges are single-calendar-year, so read only the table for the
   // selected date's actual calendar year.
   const attendanceRecords = [];
   const reportYearSuffix = atYearSuffix(fromDate);
   let reportTable = null;
   try {
    reportTable = db.table(`at${reportYearSuffix}`);
   } catch (e) {
    reportTable = null;
   }
   if (reportTable) {
    let allRecords = [];
    try {
     allRecords = await reportTable.toArray();
    } catch (e) {
     allRecords = [];
    }
    allRecords.forEach(item => {
     if (
      String(item.f) === String(classInfo.classId) &&
      atSameDiv(item.g, classInfo.division) &&
      String(item.h) === String(classInfo.subjectId) &&
      Number(item.i) >= startRoll &&
      Number(item.i) <= endRoll
     ) {
      attendanceRecords.push({ ...item, __attYr: reportYearSuffix });
     }
    });
   }

   if (attendanceRecords.length === 0) {
    showToast("No attendance records found for this class in selected year");
    return;
   }

   // Combine saved card lectures and lectures present in attendance rows
   const lectureSet = new Set(savedLectures.map(j => atClassJ({ j: j })));
   attendanceRecords.forEach(record => {
    const rj = parseInt(record.j, 10);
    lectureSet.add(!isNaN(rj) && rj >= 0 ? rj : 0);
   });
   const lectures = Array.from(lectureSet).sort((a, b) => a - b);

   // Process the data to create a report
   const reportData = processAttendanceData(attendanceRecords, classInfo, fromDate, toDate, lectures);

   const titleEl = modal.querySelector('#at_report_modal_title') || modal.querySelector('.modal-title');
   if (titleEl) {
    titleEl.innerHTML = atReportSummaryHeaderHtml(classInfo, reportData.lectures);
   }

   // Display the report
   displayReportResults(reportData, classInfo, modal, showDetailedColumns, showPercentageSign);

  } catch (error) {
   console.error("Error generating report:", error);
   showToast("Error generating report");
  }
 });

 atShowModal(modal);
}

function processAttendanceData(records, classInfo, fromDate, toDate, lectures) {
 const lectureList = (lectures && lectures.length) ? lectures.slice().sort((a, b) => a - b) : [atClassJ(classInfo)];
 const multiLecture = lectureList.length > 1;
 const report = {
  className: classInfo.className,
  division: atUpperDiv(classInfo.division),
  subjectName: classInfo.subjectName,
  fromDate: fromDate,
  toDate: toDate,
  lectures: lectureList,
  multiLecture: multiLecture,
  students: [],
  datesWithAttendance: new Set(),
  summary: {
   totalDays: 0,
   actualDays: 0, // Days excluding Sundays
   presentDays: 0,
   absentDays: 0,
   allDates: [] // Store all dates including Sundays
  }
 };

 // Calculate total days in date range and actual days (excluding Sundays)
 const currentDate = new Date(fromDate);
 const endDate = new Date(toDate);

 while (currentDate <= endDate) {
  report.summary.allDates.push(new Date(currentDate));
  report.summary.totalDays++;

  // Check if it's not Sunday (day 0)
  if (currentDate.getDay() !== 0) {
   report.summary.actualDays++;
  }

  currentDate.setDate(currentDate.getDate() + 1);
 }

 // Group rows by roll number and keep a status map per lecture/day
 const studentMap = new Map();
 records.forEach(record => {
  const rollNumber = record.i;
  const lectureJ = (function () {
   const v = parseInt(record.j, 10);
   return (!isNaN(v) && v >= 0) ? v : 0;
  })();

  let student = studentMap.get(rollNumber);
  if (!student) {
   student = {
    rollNumber: rollNumber,
    presentCount: 0,
    absentCount: 0,
    dailyStatus: {}, // Single-lecture statuses by day
    lectureStatus: {} // Multi-lecture statuses: lectureJ -> day -> status
   };
   studentMap.set(rollNumber, student);
  }
  if (!student.lectureStatus[lectureJ]) student.lectureStatus[lectureJ] = {};

  report.summary.allDates.forEach(date => {
   if (record.__attYr && String(date.getFullYear()).slice(-2) !== record.__attYr) return;
   const dayOfYear = getDayOfYear(date);
   const status = atReportNormalizeStatus(record[`d${dayOfYear}`]);
   student.lectureStatus[lectureJ][dayOfYear] = status;
   if (!multiLecture) student.dailyStatus[dayOfYear] = status;

   if (status === 1) {
    student.presentCount++;
    report.summary.presentDays++;
    report.datesWithAttendance.add(dayOfYear);
   } else if (status === 2) {
    student.absentCount++;
    report.summary.absentDays++;
    report.datesWithAttendance.add(dayOfYear);
   }
  });
 });

 report.students = Array.from(studentMap.values()).sort((a, b) => {
  const an = parseInt(a.rollNumber, 10);
  const bn = parseInt(b.rollNumber, 10);
  if (!isNaN(an) && !isNaN(bn)) return an - bn;
  return String(a.rollNumber).localeCompare(String(b.rollNumber));
 });

 return report;
}

function displayReportResults(reportData, classInfo, modal, showDetailedColumns, showPercentageSign) {
 const resultsContainer = modal.querySelector('#at_report_results_container');
 const summaryContainer = modal.querySelector('.at_report_summary');
 const tableHead = modal.querySelector('.at_report_table thead');
 const tableBody = modal.querySelector('.at_report_table tbody');
 const tableFoot = modal.querySelector('.at_report_table tfoot');
 const lectures = reportData.lectures || [atClassJ(classInfo)];
 const multiLecture = !!reportData.multiLecture;
 const lectureCount = multiLecture ? lectures.length : 1;
 const datesWithAttendance = reportData.datesWithAttendance instanceof Set
  ? reportData.datesWithAttendance
  : new Set();

 const titleEl = modal.querySelector('#at_report_modal_title') || modal.querySelector('.modal-title');
 if (titleEl) titleEl.innerHTML = atReportSummaryHeaderHtml(classInfo, lectures);

 // Store ignored days in a Set. Sundays are auto-ignored only when no
 // attendance (present/absent) was recorded on that date.
 let ignoredDays = new Set();
 reportData.summary.allDates.forEach(date => {
  const dayOfYear = getDayOfYear(date);
  if (date.getDay() === 0 && !datesWithAttendance.has(dayOfYear)) {
   ignoredDays.add(dayOfYear);
  }
 });

 // Show results container
 resultsContainer.classList.remove('d-none');

 const getActualDays = () => reportData.summary.allDates.filter(date =>
  !ignoredDays.has(getDayOfYear(date))
 ).length;
 const initialActualDays = getActualDays();
 const initialSessions = initialActualDays * lectureCount;

 summaryContainer.innerHTML = `
  <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
   <label class="form-label mb-0" for="at_report_total_days"><i class="fa-solid fa-clock me-1"></i><strong>Total Days:</strong></label>
   <input type="number" id="at_report_total_days" class="form-control form-control-sm at_report_count_input" min="0" step="1" inputmode="numeric" value="${initialActualDays}">
   <div class="form-check mb-0 at_report_calc_option">
    <input class="form-check-input" type="radio" name="at_report_calc_mode" id="at_report_calc_days" value="days">
    <label class="form-check-label small" for="at_report_calc_days">calc by days</label>
   </div>
  </div>
  <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
   <label class="form-label mb-0" for="at_report_total_sessions"><i class="fa-solid fa-list-ol me-1"></i><strong>Total Sessions:</strong></label>
   <input type="number" id="at_report_total_sessions" class="form-control form-control-sm at_report_count_input" min="0" step="1" inputmode="numeric" value="${initialSessions}">
   <div class="form-check mb-0 at_report_calc_option">
    <input class="form-check-input" type="radio" name="at_report_calc_mode" id="at_report_calc_sessions" value="sessions" checked>
    <label class="form-check-label small" for="at_report_calc_sessions">calc by sesn</label>
   </div>
  </div>
  <div class="small mb-1"><i class="fa-solid fa-calendar-check me-1"></i><strong>Active Days (excl. ignored):</strong> <span id="at_report_active_days">${initialActualDays}</span></div>
  <div class="small text-secondary mb-2"><i class="fa-solid fa-ban me-1"></i><strong>Ignored Days:</strong> <span id="at_report_ignored_count">${ignoredDays.size}</span> (Sundays auto-ignored)</div>
  <div class="at_report_summary_actions d-flex flex-wrap gap-2 mb-2">
   <button type="button" class="btn btn-sm btn-outline-secondary" id="at_toggle_sundays"><i class="fa-solid fa-calendar-xmark me-1"></i>Toggle All Sundays</button>
   <button type="button" class="btn btn-sm btn-outline-secondary" id="at_include_all_days"><i class="fa-solid fa-check me-1"></i>Include All Days</button>
  </div>
  <div class="small text-secondary mb-2" id="at_ignored_summary"></div>
  <div class="at_report_export_actions d-flex gap-2 sticky-bottom bg-body border-top pt-2 pb-1">
   <button id="at_export_pdf" type="button" class="btn btn-sm btn-outline-secondary" title="Export PDF">
    <i class="fa-solid fa-file-pdf"></i>
   </button>
   <button id="at_export_csv" type="button" class="btn btn-sm btn-outline-secondary" title="Export CSV">
    <i class="fa-solid fa-file-csv"></i>
   </button>
   <button id="at_print_report" type="button" class="btn btn-sm btn-outline-secondary" title="Print">
    <i class="fa-solid fa-print"></i>
   </button>
  </div>
 `;

 const daysInput = summaryContainer.querySelector('#at_report_total_days');
 const sessionsInput = summaryContainer.querySelector('#at_report_total_sessions');
 const activeDaysEl = summaryContainer.querySelector('#at_report_active_days');
 const ignoredCountEl = summaryContainer.querySelector('#at_report_ignored_count');
 const ignoredSummaryEl = summaryContainer.querySelector('#at_ignored_summary');
 const calcRadios = summaryContainer.querySelectorAll('input[name="at_report_calc_mode"]');
 let calcMode = 'sessions';

 const getDenominator = () => {
  if (calcMode === 'days') return atReportParseCount(daysInput.value) * lectureCount;
  return atReportParseCount(sessionsInput.value);
 };

 function refreshSummaryText() {
  if (activeDaysEl) activeDaysEl.textContent = String(getActualDays());
  if (ignoredCountEl) ignoredCountEl.textContent = String(ignoredDays.size);
  if (ignoredSummaryEl) {
   const ignoredDates = Array.from(ignoredDays).map(dayKey => {
    const date = reportData.summary.allDates.find(d => getDayOfYear(d) === dayKey);
    return date ? date.toLocaleDateString() : String(dayKey);
   }).join(', ');
   ignoredSummaryEl.innerHTML = `<i class="fa-solid fa-ban me-1"></i><strong>Ignored days:</strong> ${atEscHtml(ignoredDates || 'None')}`;
  }
 }

 function updatePercentages() {
  const denominator = getDenominator();
  Array.from(tableBody.querySelectorAll('tr')).forEach(row => {
   const rollText = row.dataset.roll != null ? row.dataset.roll : (row.cells[0] ? row.cells[0].textContent.trim() : '');
   const student = reportData.students.find(s => String(s.rollNumber) === String(rollText));
   if (!student) return;
   const counts = atReportCounts(student, reportData.summary.allDates, ignoredDays, lectures, multiLecture);
   const cells = row.cells;
   if (cells.length < 3) return;
   cells[cells.length - 3].textContent = String(counts.present);
   cells[cells.length - 2].textContent = String(counts.absent);
   const percentage = denominator > 0 ? Math.round((counts.present / denominator) * 100) : 0;
   cells[cells.length - 1].textContent = `${percentage}${showPercentageSign ? '%' : ''}`;
  });
 }

 function applyIgnoreChange() {
  const actualDays = getActualDays();
  daysInput.value = String(actualDays);
  sessionsInput.value = String(actualDays * lectureCount);
  refreshSummaryText();
  updatePercentages();
 }

 daysInput.addEventListener('input', updatePercentages);
 sessionsInput.addEventListener('input', updatePercentages);
 calcRadios.forEach(radio => {
  radio.addEventListener('change', () => {
   if (!radio.checked) return;
   calcMode = radio.value === 'days' ? 'days' : 'sessions';
   updatePercentages();
  });
 });

 // Clear previous results
 tableHead.innerHTML = '';
 tableBody.innerHTML = '';
 tableFoot.innerHTML = '';

 // Create table header
 const showLectureColumns = multiLecture && showDetailedColumns;
 const headerRowCount = showDetailedColumns ? (showLectureColumns ? 4 : 3) : 1;
 const headerRow1 = document.createElement('tr'); // Checkbox row
 headerRow1.className = 'at_report_checkbox_row';
 const headerRow2 = document.createElement('tr'); // Weekday letter row
 headerRow2.className = 'at_report_weekday_row';
 const headerRow3 = document.createElement('tr'); // Date row
 headerRow3.className = 'at_report_day_row';
 const headerRow4 = showLectureColumns ? document.createElement('tr') : null; // Lecture labels row (multi-lecture only)
 if (headerRow4) headerRow4.className = 'at_report_lecture_row';

 // Always show basic columns
 headerRow1.innerHTML = `
    <th rowspan="${headerRowCount}" class="at_report_th at_report_roll_header text-center">
        <i class="fa-solid fa-hashtag"></i>Ro.
    </th>
    `;

 if (showDetailedColumns) {
  // Add date columns for all dates
  reportData.summary.allDates.forEach(date => {
   const dayOfYear = getDayOfYear(date);
   const isSunday = date.getDay() === 0;
   const hasAttendanceOnDate = datesWithAttendance.has(dayOfYear);

   // Checkbox cell (top row)
   const checkboxCell = document.createElement('th');
   if (multiLecture) checkboxCell.colSpan = lectureCount;
   checkboxCell.className = 'at_report_check_cell text-center' + (isSunday ? ' at_report_sunday' : '');

   const checkbox = document.createElement('input');
   checkbox.type = 'checkbox';
   checkbox.className = 'at_report_ignore_checkbox';
   checkbox.checked = ignoredDays.has(dayOfYear);
   checkbox.dataset.dayOfYear = dayOfYear;
   checkbox.dataset.date = date.toISOString();
   checkbox.title = hasAttendanceOnDate
    ? `Ignore ${date.toLocaleDateString()} (attendance recorded)`
    : (isSunday ? 'Sunday - auto-ignored' : `Ignore ${date.toLocaleDateString()}`);

   // Add event listener to update ignored days
   checkbox.addEventListener('change', function () {
    const dayKey = parseInt(this.dataset.dayOfYear, 10);
    const dateStr = new Date(this.dataset.date).toLocaleDateString();

    if (this.checked) {
     ignoredDays.add(dayKey);
     showToast(`Ignoring ${dateStr}`);
    } else {
     ignoredDays.delete(dayKey);
     showToast(`Including ${dateStr}`);
    }

    applyIgnoreChange();
   });

   checkboxCell.appendChild(checkbox);
   headerRow1.appendChild(checkboxCell);

   // Weekday initial cell (middle row)
   const weekdayCell = document.createElement('th');
   if (multiLecture) weekdayCell.colSpan = lectureCount;
   weekdayCell.className = 'at_report_weekday_cell text-center' + (isSunday ? ' at_report_sunday' : '');
   weekdayCell.textContent = date.toLocaleDateString('en-US', { weekday: 'short' })[0];
   headerRow2.appendChild(weekdayCell);

   // Day number cell (bottom row)
   const dayNumCell = document.createElement('th');
   if (multiLecture) dayNumCell.colSpan = lectureCount;
   dayNumCell.className = 'at_report_day_cell text-center' + (isSunday ? ' at_report_sunday' : '');
   dayNumCell.textContent = date.getDate();
   headerRow3.appendChild(dayNumCell);

   // Lecture sub-columns under each date for multi-lecture reports
   if (showLectureColumns) {
    lectures.forEach(lectureJ => {
     const lectureCell = document.createElement('th');
     lectureCell.className = 'at_report_lec_th text-center' + (isSunday ? ' at_report_sunday' : '');
     lectureCell.textContent = `L${lectureJ + 1}`;
     lectureCell.title = `Lecture ${lectureJ + 1}`;
     headerRow4.appendChild(lectureCell);
    });
   }
  });
 }

 // Add summary columns headers
 const presentHeader = document.createElement('th');
 presentHeader.rowSpan = headerRowCount;
 presentHeader.className = 'at_report_th at_report_summary_header text-center';
 presentHeader.textContent = 'P';
 headerRow1.appendChild(presentHeader);

 const absentHeader = document.createElement('th');
 absentHeader.rowSpan = headerRowCount;
 absentHeader.className = 'at_report_th at_report_summary_header text-center';
 absentHeader.textContent = 'A';
 headerRow1.appendChild(absentHeader);

 const percentHeader = document.createElement('th');
 percentHeader.rowSpan = headerRowCount;
 percentHeader.className = 'at_report_th at_report_summary_header text-center';
 percentHeader.textContent = '%';
 headerRow1.appendChild(percentHeader);

 tableHead.appendChild(headerRow1);
 if (showDetailedColumns) {
  tableHead.appendChild(headerRow2);
  tableHead.appendChild(headerRow3);
 }
 if (headerRow4) tableHead.appendChild(headerRow4);

 // Add student rows
 reportData.students.forEach(student => {
  const row = document.createElement('tr');
  row.dataset.roll = String(student.rollNumber);

  // Roll number column
  const rollCell = document.createElement('td');
  rollCell.className = 'at_report_roll_cell text-center fw-semibold';
  rollCell.textContent = student.rollNumber;
  row.appendChild(rollCell);

  const statusText = (date, dayOfYear, status) => {
   if (status === 1) return 'P';
   if (status === 2) return 'A';
   const isSunday = date.getDay() === 0;
   if (isSunday && !datesWithAttendance.has(dayOfYear) && ignoredDays.has(dayOfYear)) return '';
   return '-';
  };

  if (showDetailedColumns) {
   // Add daily status cells for all dates
   reportData.summary.allDates.forEach(date => {
    const dayOfYear = getDayOfYear(date);
    const isSunday = date.getDay() === 0;

    if (multiLecture) {
     lectures.forEach(lectureJ => {
      const status = atReportGetStatus(student, dayOfYear, lectureJ, true);
      const statusCell = document.createElement('td');
      statusCell.className = 'at_report_lecture_cell text-center' + (isSunday ? ' at_report_sunday' : '');
      statusCell.textContent = statusText(date, dayOfYear, status);
      row.appendChild(statusCell);
     });
    } else {
     const status = atReportGetStatus(student, dayOfYear, null, false);
     const statusCell = document.createElement('td');
     statusCell.className = 'at_report_status_cell text-center' + (isSunday ? ' at_report_sunday' : '');
     statusCell.textContent = statusText(date, dayOfYear, status);
     row.appendChild(statusCell);
    }
   });
  }

  // Present / Absent / Percentage summary cells
  const presentCell = document.createElement('td');
  presentCell.className = 'at_report_summary_cell at_report_present_cell text-center fw-semibold text-success';
  row.appendChild(presentCell);

  const absentCell = document.createElement('td');
  absentCell.className = 'at_report_summary_cell at_report_absent_cell text-center fw-semibold text-danger';
  row.appendChild(absentCell);

  const percentCell = document.createElement('td');
  percentCell.className = 'at_report_summary_cell at_report_percent_cell text-center fw-semibold';
  row.appendChild(percentCell);

  tableBody.appendChild(row);
 });

 // Initial summary/totals update
 refreshSummaryText();
 updatePercentages();

 const syncIgnoreCheckboxes = () => {
  modal.querySelectorAll('.at_report_table thead input.at_report_ignore_checkbox').forEach(checkbox => {
   const dayKey = parseInt(checkbox.dataset.dayOfYear, 10);
   checkbox.checked = ignoredDays.has(dayKey);
  });
 };

 // Toggle all Sundays
 summaryContainer.querySelector('#at_toggle_sundays')?.addEventListener('click', function () {
  const sundayKeys = reportData.summary.allDates
   .filter(date => date.getDay() === 0)
   .map(date => getDayOfYear(date));
  if (!sundayKeys.length) return;
  const allIgnored = sundayKeys.every(dayKey => ignoredDays.has(dayKey));
  sundayKeys.forEach(dayKey => {
   if (allIgnored) ignoredDays.delete(dayKey);
   else ignoredDays.add(dayKey);
  });
  syncIgnoreCheckboxes();
  applyIgnoreChange();
 });

 // Include all days
 summaryContainer.querySelector('#at_include_all_days')?.addEventListener('click', function () {
  ignoredDays.clear();
  syncIgnoreCheckboxes();
  applyIgnoreChange();
  showToast('All days included');
 });

 const getCalcContext = () => ({
  denominator: getDenominator(),
  datesWithAttendance: datesWithAttendance
 });

 // Set up export buttons
 modal.querySelector('#at_export_pdf').addEventListener('click', () => {
  playClickSound();
  exportToPDF(reportData, classInfo, showDetailedColumns, showPercentageSign, getCalcContext());
 });

 modal.querySelector('#at_export_csv').addEventListener('click', () => {
  playClickSound();
  exportToCSV(reportData, classInfo, showDetailedColumns, showPercentageSign, ignoredDays, getCalcContext());
 });

 modal.querySelector('#at_print_report').addEventListener('click', () => {
  playClickSound();
  printReport(reportData, classInfo, showDetailedColumns, showPercentageSign, ignoredDays, getCalcContext());
 });
}

function exportToPDF(reportData, classInfo, showDetailedColumns, showPercentageSign, calcContext) {
 // Get the table element from the modal
 const table = document.querySelector('#at_report_date_modal .at_report_table');
 if (!table || typeof html2canvas === 'undefined') {
  showToast('PDF export is not available');
  return;
 }

 // Use html2canvas to capture the table as an image
 html2canvas(table).then(canvas => {
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p', 'mm', 'a4');
  const imgWidth = 210; // A4 width in mm
  const pageHeight = 295; // A4 height in mm
  const imgHeight = canvas.height * imgWidth / canvas.width;
  let heightLeft = imgHeight;
  let position = 0;

  // Add title and class info
  const lectureLabel = atReportLectureLabel(reportData.lectures);
  const lectureTag = atReportLectureTag(reportData.lectures);
  pdf.setFontSize(16);
  pdf.text(`Attendance Report - ${classInfo.className} ${atUpperDiv(classInfo.division)} - ${lectureLabel}`, 105, 15, { align: 'center' });
  pdf.setFontSize(12);
  pdf.text(`Subject: ${classInfo.subjectName} | Date Range: ${reportData.fromDate.toLocaleDateString()} to ${reportData.toDate.toLocaleDateString()}`, 105, 22, { align: 'center' });

  // Add the table image
  pdf.addImage(imgData, 'PNG', 0, 30, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  // Add new pages if the table is longer than one page
  while (heightLeft >= 0) {
   position = heightLeft - imgHeight;
   pdf.addPage();
   pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
   heightLeft -= pageHeight;
  }

  // Save the PDF
  pdf.save(`Attendance_${classInfo.className}_${atUpperDiv(classInfo.division)}_${lectureTag}_${new Date().toISOString().slice(0, 10)}.pdf`);
 });
}

function exportToCSV(reportData, classInfo, showDetailedColumns, showPercentageSign, ignoredDays, calcContext) {
 let csv = [];
 const lectures = reportData.lectures || [atClassJ(classInfo)];
 const multiLecture = !!reportData.multiLecture;
 const lectureCount = multiLecture ? lectures.length : 1;
 const datesWithAttendance = (calcContext && calcContext.datesWithAttendance instanceof Set)
  ? calcContext.datesWithAttendance
  : (reportData.datesWithAttendance instanceof Set ? reportData.datesWithAttendance : new Set());

 // Header row 1: Checkbox row (just labels)
 let headerRow1 = ['Roll No.'];

 // Add date columns headers
 reportData.summary.allDates.forEach(date => {
  for (let k = 0; k < lectureCount; k++) headerRow1.push(''); // Empty for checkbox row
 });

 // Add summary column headers
 headerRow1.push('Present', 'Absent', 'Percentage');
 csv.push(headerRow1.join(','));

 // Header row 2: Weekday letters
 let headerRow2 = [''];
 reportData.summary.allDates.forEach(date => {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' })[0];
  for (let k = 0; k < lectureCount; k++) headerRow2.push(weekday);
 });
 headerRow2.push('', '', '');
 csv.push(headerRow2.join(','));

 // Header row 3: Dates
 let headerRow3 = [''];
 reportData.summary.allDates.forEach(date => {
  for (let k = 0; k < lectureCount; k++) headerRow3.push(date.getDate());
 });
 headerRow3.push('', '', '');
 csv.push(headerRow3.join(','));

 // Header row 4: Lecture labels (multi-lecture only)
 if (multiLecture) {
  let headerRow4 = [''];
  reportData.summary.allDates.forEach(date => {
   lectures.forEach(lectureJ => headerRow4.push(`L${lectureJ + 1}`));
  });
  headerRow4.push('', '', '');
  csv.push(headerRow4.join(','));
 }

 // Calculate actual days based on ignored days
 const actualDays = reportData.summary.allDates.filter(date =>
  !ignoredDays.has(getDayOfYear(date))
 ).length;
 const totalSessions = (calcContext && typeof calcContext.denominator === 'number' && calcContext.denominator >= 0)
  ? calcContext.denominator
  : actualDays * lectureCount;

 // Data rows
 reportData.students.forEach(student => {
  let row = [student.rollNumber];

  // Add daily status
  reportData.summary.allDates.forEach(date => {
   const dayOfYear = getDayOfYear(date);
   const isSunday = date.getDay() === 0;
   const hasAttendanceOnDate = datesWithAttendance.has(dayOfYear);
   const statusText = status => {
    if (status === 1) return 'P';
    if (status === 2) return 'A';
    if (isSunday && !hasAttendanceOnDate && ignoredDays.has(dayOfYear)) return '';
    return '-';
   };

   if (multiLecture) {
    lectures.forEach(lectureJ => {
     row.push(statusText(atReportGetStatus(student, dayOfYear, lectureJ, true)));
    });
   } else {
    row.push(statusText(atReportGetStatus(student, dayOfYear, null, false)));
   }
  });

  // Calculate totals EXCLUDING ignored days
  const counts = atReportCounts(student, reportData.summary.allDates, ignoredDays, lectures, multiLecture);
  const presentDays = counts.present;
  const absentDays = counts.absent;

  const percentage = totalSessions > 0 ? Math.round((presentDays / totalSessions) * 100) : 0;

  row.push(presentDays);
  row.push(absentDays);
  row.push(`${percentage}${showPercentageSign ? '%' : ''}`);

  csv.push(row.join(','));
 });

 // Download CSV file
 const csvContent = 'data:text/csv;charset=utf-8,' + csv.join('\n');
 const encodedUri = encodeURI(csvContent);
 const link = document.createElement('a');
 link.setAttribute('href', encodedUri);
 link.setAttribute('download', `Attendance_${classInfo.className}_${atUpperDiv(classInfo.division)}_${classInfo.subjectName}_${atReportLectureTag(reportData.lectures)}_${new Date().toISOString().slice(0, 10)}.csv`);
 document.body.appendChild(link);
 link.click();
 document.body.removeChild(link);
}

function printReport(reportData, classInfo, showDetailedColumns, showPercentageSign, ignoredDays, calcContext) {
 // Get the modal content - this will already reflect the current UI state
 const modalContentEl = document.querySelector('#at_report_date_modal .modal-content');
 if (!modalContentEl) return;
 const modalContent = modalContentEl.cloneNode(true);

 // Remove interactive controls we don't want to print
 modalContent.querySelectorAll('.at_report_actions, .at_report_export_actions, .at_report_summary_actions, .at_report_calc_option, .at_report_calc_option input, .btn-close').forEach(element => {
  element.remove();
 });
 modalContent.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach(input => input.remove());
 modalContent.querySelectorAll('.at_report_count_input').forEach(input => {
  const valueSpan = document.createElement('span');
  valueSpan.className = 'at_report_count_value';
  valueSpan.textContent = input.value;
  input.replaceWith(valueSpan);
 });

 // Create a print window
 const printWindow = window.open('', '_blank');
 if (!printWindow) {
  showToast('Unable to open print window');
  return;
 }
 const bootstrapCss = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css';
 const faCss = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
 const atCss = new URL('/local-cdn/at/at.css', window.location.href).href;
 const atAdminCss = new URL('/local-cdn/at/at_.css', window.location.href).href;
 printWindow.document.write(`
<html>
<head>
<title>Attendance Report</title>
<link rel="stylesheet" href="${bootstrapCss}">
<link rel="stylesheet" href="${faCss}">
<link rel="stylesheet" href="${atCss}">
<link rel="stylesheet" href="${atAdminCss}">
</head>
<body class="bg-body p-3">
<div class="container-fluid">
${modalContent.innerHTML}
</div>
<script>
setTimeout(() => {
window.print();
window.close();
}, 500);
</script>
</body>
</html>
`);
 printWindow.document.close();
}

// Initialize when scripts are loaded
if (typeof initApp === 'function') {
 initApp();
}

window.__atAdminInit = shoAppInit;
})();
