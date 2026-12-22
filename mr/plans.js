(function () {
 "use strict";

 var MODAL_ID = "mrPlansModal";
 var checkingLogin = false;
 var paymentStartCount = 0;

 function P() {
  try { return window[window.my1uzr.worknOnPg] || {}; } catch (e) { return {}; }
 }
 function esc(v) {
  if (v === null || v === undefined) return "";
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
 }
 function el(html) {
  var d = document.createElement("div");
  d.innerHTML = String(html).trim();
  return d.firstChild;
 }
 function toast(msg, type) {
  if (typeof window.showToast === "function") {
   window.showToast(msg, { type: type || "info", duration: 5000, position: "top", dismissible: true });
  } else { console.log(msg); }
 }

 /* full mr.da config (clientConfig is the live copy; appInfo is the same object) */
 function cfg() {
  var p = P();
  return p.clientConfig || p.appInfo || {};
 }
 function plans() {
  var c = cfg().marriagePlans;
  return Array.isArray(c) ? c : [];
 }
 function currency(v) {
  if (v === null || v === undefined || v === "") return "";
  var n = Number(v);
  return "\u20b9" + (isNaN(n) ? v : n);
 }
 function gatewayOn() {
  var cc = (window[my1uzr.worknOnPg]?.clientConfigByAdm?.cust_da_const) || (cfg().cust_da_const || {});
  return Number(cc.paymentGatewayIntegrated) === 1;
 }
 function isLoggedIn() {
  try {
   if (typeof window.my1HasLoginToken === "function") return window.my1HasLoginToken();
   if (window.my1uzr && typeof window.my1uzr.jk === "string" && window.my1uzr.jk.trim()) return true;
   return !!(window.payload0 && typeof window.payload0.jk === "string" && window.payload0.jk.trim());
  } catch (e) { return false; }
 }
 //handleAlreadyRegistered is created by showRegistrationModal, not by merely
 //evaluating regis.js: use the project's named loader so the modal (and its
 //handler) is actually initialised, like the other mr modules do
 async function ensureAlreadyHandler() {
  if (typeof window.handleAlreadyRegistered === "function") return true;
  try {
   if (typeof window.showRegistrationModal === "function") {
    await window.showRegistrationModal();
   } else if (typeof window.loadExe2Fn === "function") {
    await window.loadExe2Fn("regis.js", [], [1]);
   }
  } catch (e) { console.warn("plans: regis init failed", e); }
  return typeof window.handleAlreadyRegistered === "function";
 }

 /* ---- styles (self-contained: matches the rg- modal look, own tokens) --------------- */

 /* ---- modal plumbing --------------------------------------------------------------- */
 function close() {
  //stop any sound the shared button is playing when this modal closes
  if (window.mrSoundBtn) window.mrSoundBtn.hide();
  var ov = document.getElementById(MODAL_ID);
  if (!ov) return;
  ov.classList.remove("open");
  setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 260);
 }

 document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if (!document.getElementById(MODAL_ID)) return;
  e.stopPropagation();
  e.preventDefault();
  close();
 }, true);

 //free plan button: "All free count Used" for any registered member (own profile row present)
 function ownMyEinMR() {
  try {
   var live = (typeof window.myEinMR !== "undefined" && window.myEinMR) || {};
   if (live && Object.keys(live).length) return live;
  } catch (e) { }
  try {
   var tn = (window.appOwner && window.appOwner.tn) || null;
   var s = tn ? localStorage.getItem(tn + "_myEinMR") : null;
   if (s && s !== "undefined" && s !== "null") return JSON.parse(s) || {};
  } catch (e) { }
  return {};
 }

 //free plan button: any registered member (own profile row present) => "All free count Used"
 function freeAlreadyAdded() {
  try {
   var me = ownMyEinMR();
   return !!(me && me.a != null && me.a !== "");
  } catch (e) { return false; }
 }

 //mr.da.wajiw lookup by key ('pgf' = Get Free, 'pga' = All free count Used)
 function soundRawOf(key) {
  var wj = cfg().wajiw;
  if (!Array.isArray(wj)) return "";
  for (var i = 0; i < wj.length; i++) {
   if (wj[i] && String(wj[i].a) === String(key)) return wj[i].e || "";
  }
  return "";
 }
 //which info sound the plans modal offers: free plan not added vs already added
 function freePlanSoundRaw() {
  var freeCnt = Number((window[my1uzr.worknOnPg]?.clientConfigByAdm?.cust_da_const || cfg().cust_da_const || {}).freeCnt) || 0;
  if (freeAlreadyAdded()) return soundRawOf(freeCnt > 0 ? "pga" : "pgaNoFree");
  return soundRawOf(freeCnt > 0 ? "pgf" : "pgfNoFree");
 }

 function planHtml(plan, recommended) {
  var id = esc(plan.a);
  var name = esc(plan.d || "Plan");
  var count = Number(plan.f) || 0;
  var isFree = Number(plan.e) === 0;
  var freeAdded = isFree && freeAlreadyAdded();
  var price = isFree ? "Free" : currency(plan.e);
  var priceWorth = currency(plan.g);
  var perk = '<span class="mrp-perk"><i class="fas fa-unlock"></i>' +
   (count > 0 ? "+" + count + " profile unlock" + (count === 1 ? "" : "s") : "profile access") +
   '</span>';
  return '<div class="mrp-plan' + (recommended ? ' mrp-plan--rec' : '') +
   (isFree ? ' mrp-plan--free' : '') +
   (freeAdded ? ' mrp-plan--added' : '') + '" data-plan="' + id + '">' +
   (recommended ? '<span class="mrp-rec">Best match</span>' : '') +
   '<div class="mrp-plan-top">' +
   '<div>' +
   '<h4 class="mrp-plan-name">' + name + '</h4>' +
   '<div class="mrp-plan-perks">' + perk + '</div>' +
   '</div>' +
   '<div class="mrp-plan-price">' + price + ' <span class="fs-4 text-danger text-decoration-line-through">' + priceWorth + '</span></div>' +
   '</div>' +
   '<button type="button" class="mrp-buy' + (isFree ? ' mrp-buy--free' : '') + (freeAdded ? ' mrp-buy--added' : '') + '" data-buy="' + id + '" ' + (isFree && freeAdded ? 'disabled' : '') + '>' +
   '<i class="fas fa-' + (isFree ? (freeAdded ? 'check' : 'gift') : 'bolt') + '"></i>' +
   (isFree ? (freeAdded ? 'All free count Used' : 'Get Free') : 'Buy') + '</button>' +
   '</div>';
 }

 async function showMarriagePlans(needed, boughtInfo) {
  var counts = null;
  if (isLoggedIn()) {
   try {
    if (typeof window.mrGetUnlockCounts === "function") counts = await window.mrGetUnlockCounts();
   } catch (eC) { }
   if (!counts) {
    var pd = Number(window.profileUnlockCount);
    var fd = Number(window.freeProfileCount);
    var rem = Number(window.remainingProflCnt);
    counts = {
     paidTotal: isFinite(pd) ? pd : 0,
     freeTotal: isFinite(fd) ? fd : 0,
     used: 0,
     remaining: isFinite(rem) ? rem : 0,
     unlimited: pd < 0 || fd < 0,
     canUnlock: pd < 0 || fd < 0 || rem > 0
    };
   }
  }
  var boughtHtml = "";
  if (counts && isLoggedIn() && (counts.paidTotal || counts.freeTotal || counts.unlimited || boughtInfo)) {
   var fmtCnt = function (v) { return v < 0 ? "Unlimited" : String(v); };
   var boughtLine = "";
   if (boughtInfo && boughtInfo.oid) boughtLine += "Order: " + esc(boughtInfo.oid);
   if (boughtInfo && boughtInfo.ms) boughtLine += (boughtLine ? " — " : "") + esc(boughtInfo.ms);
   boughtHtml = '<div class="mrp-bought">' +
    '<div><b>Paid bought:</b> ' + fmtCnt(counts.paidTotal || 0) + '</div>' +
    '<div><b>Free:</b> ' + fmtCnt(counts.freeTotal || 0) + '</div>' +
    '<div><b>Used:</b> ' + (counts.used || 0) + '</div>' +
    '<div><b>Remaining:</b> ' + (counts.unlimited ? "Unlimited" : (counts.remaining || 0)) + '</div>' +
    (boughtLine ? '<div class="mrp-bought-info">' + boughtLine + '</div>' : '') +
    '</div>';
  }
  close();

  var list = plans();
  needed = Number(needed) || 0;

  var note = needed > 0
   ? '<div class="mrp-note"><i class="fas fa-circle-info"></i><div>You need <b>' + needed +
   '</b> more profile unlock' + (needed === 1 ? "" : "s") +
   '. Choose a plan below to continue viewing full profiles.</div></div>'
   : '';
  //logged-out visitors may already own a profile: same flow as rgAlrdyRegMem
  var alreadyBtn = isLoggedIn() ? '' :
   '<button type="button" class="mrp-already" id="mrpAlreadyCount">' +
   '<i class="fas fa-user-check"></i><span>I already have count</span></button>';

  var body;
  if (!list.length) {
   body = '<div class="mrp-empty"><i class="fas fa-gem" style="font-size:26px;opacity:.5;"></i>' +
    '<div style="margin-top:8px;">No plans are available right now.</div></div>';
  } else {
   //mark the cheapest plan that still covers the needed count
   var recId = null;
   var recCount = Infinity;
   list.forEach(function (p) {
    if (Number(p.e) === 0) return; //free plans are never the "Best match" pick
    var f = Number(p.f);
    if (needed > 0 && f >= needed && f < recCount) { recCount = f; recId = String(p.a); }
   });
   //free plan card is only shown when mr.da freeCnt > 0
   var freeCnt = Number((cfg().cust_da_const || {}).freeCnt) || 0;
   var visibleList = list.filter(function (p) {
    if (Number(p.e) === 0 && !(freeCnt > 0)) return false;
    return true;
   });
   body = '<div class="mrp-list">' + visibleList.map(function (p) {
    return planHtml(p, recId != null && String(p.a) === recId);
   }).join("") + '</div>';
  }

  var ov = el('<div class="mrp-overlay" id="' + MODAL_ID + '"></div>');
  var box = el(
   '<div class="mrp-box">' +
   '<div class="mrp-head">' +
   '<div class="mrp-ic"><i class="fas fa-gem"></i></div>' +
   '<div class="mrp-titles"><h3>Membership Plans</h3>' +
   '<p>Buy a plan to unlock more full profiles</p></div>' +
   '<button type="button" class="mrp-x" data-close aria-label="Close"><i class="fas fa-xmark"></i></button>' +
   '</div>' +
   '<div class="mrp-body">' + boughtHtml + alreadyBtn + note + body + '</div>' +
   '</div>'
  );
  ov.appendChild(box);
  document.body.appendChild(ov);
  //shared single sound button: free-plan state decides which wajiw sound is armed
  if (window.mrSoundBtn) {
   var planSnd = freePlanSoundRaw();
   if (!planSnd) console.warn("plans: no wajiw sound for", freeAlreadyAdded() ? "pga" : "pgf");
   window.mrSoundBtn.show(planSnd);
   if (planSnd) {
    if (typeof window.mrPlaySound === "function") window.mrPlaySound(planSnd); //auto-play via the shared pipeline
    else window.mrSoundBtn.play(planSnd);
   }
  }
  requestAnimationFrame(function () { ov.classList.add("open"); });

  ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
  box.querySelector("[data-close]").addEventListener("click", close);

  var alreadyEl = box.querySelector("#mrpAlreadyCount");
  if (alreadyEl) {
   alreadyEl.addEventListener("click", async function () {
     if ((typeof window.my1HasLoginToken === "function" && window.my1HasLoginToken()) || isLoggedIn()) { alreadyEl.hidden = true; return; }
    close();
    if (!(await ensureAlreadyHandler())) {
     toast("Profile refresh is unavailable.", "error");
     return;
    }
    try { await window.handleAlreadyRegistered(); }
    catch (e) { console.warn("plans: already-count failed", e); }
   });
  }

  Array.prototype.forEach.call(box.querySelectorAll("[data-buy]"), function (btn) {
   btn.addEventListener("click", async function () {
    var id = btn.getAttribute("data-buy");
    var plan = list.find(function (p) { return String(p.a) === id; });
    if (!plan) return;
    //free plans (price 0) always go through the backend handler
    if (Number(plan.e) === 0) { window.beCheckPlan_fn(plan); return; }
    //paid plan: mrPayForPlan decides between direct request.php and the
    //fn-70 login/data fetch for guests
    window.mrPayForPlan(plan);
   });
  });
 }

 async function startPhonePePayment(snapArg, orderIdArg) {
  var orderId = orderIdArg != null ? String(orderIdArg) : "";
  var snap = snapArg;
  if (!snap) return;
  if (!orderId) return;
  if (typeof window.my1PageLoader === "function") window.my1PageLoader(true);
  try {
   var amount = Number(snap.paymentPhonePayGT != null ? snap.paymentPhonePayGT : snap.grandTotal) || 0;
   var paymentBookingId = orderId;   // <mr.a>_<Date.now()> passed in by mrPayForPlan
   console.info("[plans] payment.request", {
    flow: paymentBookingId,
    amountRupees: amount,
    mp: (snap.plan && snap.plan.e != null) ? Number(snap.plan.e) : 0,
    planId: (snap.plan && snap.plan.a != null) ? Number(snap.plan.a) : 0,
    eo: (window.appOwner && window.appOwner.eo) || "",
    ec: (window.appOwner && window.appOwner.ec) || "",
   });
   var resp = await fetch("phonepe/request.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
     amountRupees: amount,
     bookingId: paymentBookingId,
     // planIDs in fp 104 are keyed by the amount (50/200/350), not the UI id (1/2/3)
     mp: (snap.plan && snap.plan.e != null) ? Number(snap.plan.e) : 0,
     planId: (snap.plan && snap.plan.a != null) ? Number(snap.plan.a) : 0,
     jk: (window.my1uzr && window.my1uzr.jk) || '',
     eo: (window.appOwner && window.appOwner.eo) || '',
     ec: (window.appOwner && window.appOwner.ec) || '',
    }),
   });
   var data = await resp.json();
   if (typeof window.my1PageLoader === "function") window.my1PageLoader(false);
   console.info("[plans] payment.response", {
    flow: paymentBookingId,
    http: resp.status,
    orderId: data.orderId || "",
    error: data.error || "",
   });

   if (!data.orderId || !data.redirectUrl) {
    window.showelsemodal(data.error || "Payment could not be started. Please try again.");
    return;
   }

   window.location.href = data.redirectUrl;

  } catch (e) {
   if (typeof window.my1PageLoader === "function") window.my1PageLoader(false);
   window.showelsemodal("Payment service unavailable. Please try again.");
  }
 }

 /* Return leg: PhonePe redirects back with ?pp=OK|ERR. The mp ledger row is
  * credited server-side in phonepe/redirect.php before the browser lands here;
  * planResult=OK|FAIL says whether that call succeeded. On OK we refresh the
  * member row with fn 70 so the paid unlock count reaches the UI. The 0.da
  * unlock function must never be called by the buy/payment flow. */
 //Post-payment refresh: fn 70 returns the member's records (paid count included).
 //Must NOT use the 0.da unlock function - buying a plan is not an unlock.
 async function refreshMemberAfterPayment() {
  if (typeof clearPayload0 === "function") clearPayload0();
  payload0.fn = 70;
  payload0.ul = "3/0d.php";
  payload0.cd = 2;
  payload0.pid = 0;
  payload0.gt = 3;
  var resp = await fnj4(null, payload0, 1, 1, null, 20000, 2, 1);
  if (resp && resp.su == 1 && typeof window.hndlRspo70 === "function") {
   await window.hndlRspo70(resp);
  }
  return resp;
 }
 window.refreshMemberAfterPayment = refreshMemberAfterPayment;

 var handledPhonePeReturn = false;
 async function handlePhonePeReturn() {
  if (handledPhonePeReturn) return;
  var params = new URLSearchParams(window.location.search);
  var pp = params.get("pp");
  if (!pp) return;
  handledPhonePeReturn = true;

  var planResult = params.get("planResult") || "";
  var planMsg = params.get("planMsg") || "";
  var oid = params.get("oid") || "";
  console.info("[plans] payment.return", { pp: pp, oid: oid, planResult: planResult, planMsg: planMsg });

  try {
   history.replaceState({}, "", window.location.pathname + window.location.hash);
  } catch (eH) { }

  if (pp === "OK") {
   if (planResult !== "OK") {
    window.showelsemodal(
     "Payment verified but plan update failed. " +
     (planMsg ? "Reason: " + planMsg : "Please contact support.")
    );
    return;
   }

   // Wait for mr.js to finish booting so hndlRspo70 / mrRenderList are ready.
   try {
    if (window.__mrInitPromise && typeof window.__mrInitPromise.then === "function") {
     await window.__mrInitPromise;
    }
   } catch (eInit) {
    console.warn("[plans] mr init wait failed", eInit);
   }

   try {
    console.info("[plans] refresh.call", { fn: 70, pid: 0, flow: oid });
    await refreshMemberAfterPayment();
    console.info("[plans] refresh.done", { fn: 70, pid: 0, flow: oid });
   } catch (eRefresh) {
    console.warn("[plans] refresh.failed", eRefresh);
   }

   var countsAfterPay = null;
   try {
    if (typeof window.mrGetUnlockCounts === "function") countsAfterPay = await window.mrGetUnlockCounts();
   } catch (eC) { }
   if (countsAfterPay && countsAfterPay.canUnlock) {
    window.showsuccessmodal("Payment done! Now you can unlock profile/s.");
   } else {
    var boughtInfo = {
     oid: oid,
     ms: planMsg || (countsAfterPay ? "" : "Could not refresh your count. Please try again or contact support.")
    };
    if (typeof window.showMarriagePlans === "function") {
     await window.showMarriagePlans(1, boughtInfo);
    } else if (typeof window.loadExe2Fn === "function") {
     try { await window.loadExe2Fn("plans.js", [1, boughtInfo], []); } catch (eL) { }
    }
   }
  } else {
   window.showelsemodal(
    "Payment Pending: " +
    (pp === "ERR"
     ? "We could not verify your payment. Please check your status later or contact the Matrimony."
     : "Payment was not completed. Please try again.")
   );
  }
 }
 window.handlePhonePeReturn = handlePhonePeReturn;

 async function beCheckPlan_fn(plan) {
  try {
   var info = typeof window.mrUnlockFnInfo === "function" ? window.mrUnlockFnInfo() : null;
   if (!info) {
    window.showelsemodal("Profile unlock function is not configured.");
    return;
   }
   var checkPid = (plan && plan.a != null) ? plan.a : 0;
   console.info("[plans] profile-check.start", { fn: info.fn, ul: info.ul, cd: 2, pid: checkPid });
   if (typeof clearPayload0 === "function") clearPayload0();
   payload0.fn = info.fn;
   payload0.cd = 2;
   payload0.pid = checkPid;
   payload0.ul = info.ul;
   payload0.gt = 3;
   var resp = await fnj4(null, payload0, 1, 1, null, 20000, 2, 1);
   console.info("[plans] profile-check.response", { fn: info.fn, pid: checkPid, su: resp && resp.su, ms: (resp && (resp.ms || resp.m)) || "" });
   if (!resp || resp.su != 1) {
    window.showelsemodal((resp && (resp.ms || resp.m)) || "Profile check failed. Please try again.");
    return;
   }
   //var resp = await fnj4("https://my1.in/3/d.php", payload0, 1, true, null, 20000, 0, 2, 1, 1);
   //hndlRspo70 (git/mr.js) normalises both response shapes, stores the row and returns it.
   var myRow = null;
   var responseHandler = window.hndlRspo70;
   if (typeof responseHandler === "function") {
    myRow = await responseHandler(resp);
   }
   //  else if (resp && resp.su == 1) {
   //   myRow = (resp.mr && resp.mr.l && resp.mr.l[0]) || (Array.isArray(resp.l) && resp.l[0]) || null;
   //  }
   //yza can be absent: do NOT guess from mr.l[0] (it may be an unlocked other). Use the
   //member's own persisted row only, so the success/plan flow is not aborted silently.
   if (!myRow && resp && resp.su == 1 && window.myEinMR && window.myEinMR.a != null) {
    myRow = window.myEinMR;
   }
   if (!myRow) {
    //no own row came back (or the handler already showed the error)
    return;
   }
   //success: dismiss the plans modal before the success message / payment redirect
   close();
   //hndlRspo70 (git/mr.js) already looked the plan up from resp.pid and continued to mrPayForPlan.
   //free plan: hndlRspo70 already stored it
   if (Number(plan.e) === 0 && !(resp?.mr?.l?.m || resp?.mr?.m) && typeof window.showsuccessmodal === "function") {
    window.showsuccessmodal("Free plan added!");
   }
  } catch (err) {
   window.showelsemodal((err && err.message) || err);
  }
  //my1Modal.ok("Free plan selected" + (plan && plan.d ? ": " + plan.d : ""));
 }
 window.beCheckPlan_fn = beCheckPlan_fn;

 //guest flow: fn 70 is the "login extra" that returns the member's records.
 //Free/unlock actions use fn2unlockProfile instead (beCheckPlan_fn).
 async function checkLoginAndPay(plan) {
  checkingLogin = true;
  try {
   if (typeof clearPayload0 === "function") clearPayload0();
   payload0.fn = 70;
   payload0.cd = 2;
   payload0.pid = (plan && plan.a != null) ? plan.a : 0;
   payload0.ul = "3/0d.php";
   payload0.gt = 3;
   var resp = await fnj4(null, payload0, 1, 1, null, 20000, 2, 1);
   if (!resp || resp.su != 1) {
    window.showelsemodal((resp && (resp.ms || resp.m)) || "Login could not be verified. Please try again.");
    return;
   }
   //hndlRspo70 stores the returned records and may continue into mrPayForPlan.
   //Count starts so we don't fire request.php twice.
   var before = paymentStartCount;
   if (typeof window.hndlRspo70 === "function") await window.hndlRspo70(resp);
   if (paymentStartCount === before) window.mrPayForPlan(plan);
  } catch (err) {
   window.showelsemodal((err && err.message) || err);
  } finally {
   checkingLogin = false;
  }
 }
 window.checkLoginAndPay = checkLoginAndPay;

 window.mrPayForPlan = async function (plan) {
  if (!plan) return;

  if (!gatewayOn()) {
   var msg = "Notice: " + (cfg().noPaymentGatewayMsg || "Online payment is not available right now.");
   if (typeof window.showConfirmModal === "function") { await window.showConfirmModal(msg); }
   else { toast(msg, "info"); }
   return;
  }

  //logged out: fetch the member's records via fn 70, then continue to request.php
  if (!isLoggedIn() && !checkingLogin) { await checkLoginAndPay(plan); return; }

  var me = (typeof window.myEinMR !== "undefined" && window.myEinMR) || {};
  var mrA = (me && me.a != null && me.a !== "") ? String(me.a) : "0";
  var needsProfile = Number((window[my1uzr.worknOnPg]?.clientConfigByAdm?.cust_da_const || cfg().cust_da_const || {}).paymentRequiresProfile) === 1;
  if (!mrA && needsProfile) {
   var ask = "Please log in or register your profile before buying a plan.";
   if (typeof window.showConfirmModal === "function") { await window.showConfirmModal(ask); }
   else { toast(ask, "info"); }
   return;
  }
  var orderId = mrA + "_" + Date.now();
  paymentStartCount++;
  startPhonePePayment({ paymentPhonePayGT: Number(plan.e) || 0, grandTotal: Number(plan.e) || 0, plan: plan }, orderId);
 };

 //close hook for the shared fn-70 success handler (git/mr.js hndlRspo70): the plans
 //modal can be the origin of a login/"Get Free" flow and is stale once it succeeds
 window.mrCloseMarriagePlans = close;
 window.showMarriagePlans = showMarriagePlans;

 /* PhonePe returns the browser here with ?pp=OK&planResult=... .
  * The mp ledger row is credited server-side by phonepe/redirect.php; this
  * only shows the right message once the page/UI scripts are ready. */
 if (document.readyState === 'complete') {
  setTimeout(handlePhonePeReturn, 0);
 } else {
  window.addEventListener('load', function () { setTimeout(handlePhonePeReturn, 0); });
 }
})();
