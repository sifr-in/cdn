const tblsRequired = ["fn44"];//"f", "fp", "c" are created in my1e4.js; inTbls will be created if function allowed;
const moduLst = [
 { a: ",89,", b: "Dashboard", c: "fa-chart-line", d: "window.toggleAdminPanel()", e: "#0d6efd" },
 { a: ",23,", b: "Milk Payment Form", c: "fa-money-bill-wave", d: "window.toggleAdminPanel(7)", e: "#0d6efd" },
 { a: ",72,73,", b: "Milk Collection Form", c: "fa-cow", d: "window.toggleAdminPanel(1)", e: "#198754" },
 { a: ",74,71,", b: "Milk Pricing", c: "fa-tags", d: "window.toggleAdminPanel(6)", e: "#ffc107" },
 { a: ",  71,", b: "Import Pricing", c: "fa-file-import", d: "window.toggleAdminPanel(6)", e: "#fd7e14" },
 { a: ",75,87,", b: "History", c: "fa-clock-rotate-left", d: "window.toggleAdminPanel(3)", e: "#6c757d" },
 { a: ",-11,-12,", b: "Milk Sangha Form", c: "fa-users", d: "window.toggleAdminPanel(9)", e: "#6f42c1" }
];
const inTbls = ["dontCret:", "public:76", "2/0b-23~r", "2/0h-71~mb", "2/0h-72~", "2/0h-73~mi", "2/0h-74~mb", "2/0j-75~mi", "3/0a-76~mi,mb,c,r", "2/0j-79~c", "2/0j-80~c", "2/0l-87~r", "2/0m-89~mb"];
const cust_const = [
 {
  "76": [{ "a": "milkReportModule", "b": 0, "c": "more customiztaion", "d": "if 0 then show suppiler records as normal source and if 1 then show suppiler records as clinet provided source c.c1", "u": "url-explaining-video" },
  { "a": "showClntReckonInTbl", "b": 1, "c": "more customiztaion", "d": "if 1 then show milk records to milker in table view on reports and if 0 then only print", "u": "url-explaining-video" },
  { "a": "milkDeci", "b": 2, "c": "more custom", "d": "show milk collection in given digits", "u": "url" },
  { "a": "fatDeci", "b": 1, "c": "", "d": "show fat in given digits", "u": "url" },
  { "a": "snfDeci", "b": 1, "c": "", "d": "show snf in given digits", "u": "url" },
  { "a": "rfrshAfternoonTT", "b": 15, "c": "", "d": "restriction to refresh collection afternoon-data after given time", "u": "url" },
  { "a": "rfrshNightTT", "b": 21, "c": "", "d": "restriction to refresh collection night-data after given time", "u": "url" },
  { "a": "reptsDrpdnOrFT", "b": 1, "c": "", "d": "at reports(bill table) modal date range show dropdown_1 or From-To_0 in fillter", "u": "url" },
  { "a": "reptsTB", "b": 31, "c": "", "d": "at reports(bill table) dropdown condition for by tb", "u": "url" }]
 },
 { "73": [{ "a": "seprateIdCowBuffelo", "b": 1, "c": "", "d": "when adding a party if his cow & bufellow code is separate, this is used; 2 unique ids can be created", "u": "url" }] }
];

moduLst.hook = "onModuLstAllowed";
window[my1uzr.worknOnPg].moduLst = moduLst;
window[my1uzr.worknOnPg].onModuLstAllowed = function (allowedModules) {
 window[my1uzr.worknOnPg].allowedModulesMenuItems = allowedModules || [];
 delete allowedModules.hook;
 if (allowedModules?.length > 0) {
  var mc = document.getElementById("milkContent");
  if (mc) mc.style.display = "block";
  var dash = document.getElementById("supplierDashboard");
  if (dash) dash.style.display = "block";
  if (
   typeof window.checkAndLoadSupplierData === "function" &&
   !window[my1uzr.worknOnPg]._supPortalDataLoaded
  ) {
   window[my1uzr.worknOnPg]._supPortalDataLoaded = 1;
   window.checkAndLoadSupplierData();
  }
  if (typeof window.initAutoRefresh === "function") {
   window.initAutoRefresh();
  }
 }
};

let appData = {};


(async function () {

 const CSH_PUSH = [
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@12258e0/mi/mi_hr.min.js" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@efd30b6/mr/andro.min.js" },
  { u: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@efd30b6/mr/noti.min.js", c: "showNotifications", r: "showNotifications" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@894dbdf/mi/admn_hst.min.js", c: "showCollectionHistory,editCollectionRecord,editPaymentRecord", r: "admnHistoryReady" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@12258e0/mi/mlkPrsnLst.min.js", c: "showPersonList,initPersonList,filterPersonsByCategory,showSupplierPaymentModal,submitSupplierPayment", r: "initPersonList" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@894dbdf/mi/mlkCltFrm.min.js", c: "showMilkCollectionForm,initMilkCollectionForm,calculateTotal", r: "initMilkCollectionForm" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@894dbdf/mi/mlkPricg.min.js", c: "showMilkPricing,initMilkPricing,submitMilkPricing", r: "initMilkPricing" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@894dbdf/mi/imptPricg.min.js", c: "showImportPricing,initImportPricing", r: "initImportPricing" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@894dbdf/mi/mlkPaymtFrm.min.js", c: "showMilkPaymentForm,initMilkPaymentForm,loadPaymentFormFields,addTempPayment,submitAllPayments", r: "initMilkPaymentForm" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@12258e0/mi/daryRgstr.min.js", c: "showDairyRegister,applyDairyRegisterFilter,printDairyRegister,initDairyRegister", r: "initDairyRegister" },
  { u: "https://cdn.jsdelivr.net/gh/sifr-in/cdn@12258e0/mi/mlkShgFrm.min.js", c: "showSangh,initSangh,submitSanghEntry,updateSanghEntry,viewSanghHistory", r: "initSangh" }
 ];

 const cshIds = {};
 if (typeof pushCsh === 'function') {
  for (let i = 0; i < CSH_PUSH.length; i++) {
   const it = CSH_PUSH[i];
   cshIds[it.r || it.c || it.u] = pushCsh(it.u, it.c, it.r);
  }
 } else {
  if (typeof showToast === "function") {
   showToast("refresh app", {
    type: "fail",
    duration: 5000,
   });
  }
 }
})();

window.hndlRspo76 = async function (response) {
 await pageLoader(true);

 // Wait until the downloaded records are actually committed to the local
 // DB so every read (dashboard, history, reports) sees the fresh data.
 if (typeof handl_mi_rspons === "function") {
  await handl_mi_rspons(response, 1);
 }

 if (typeof window.checkAndLoadSupplierData === "function") {
  var ok = await window.checkAndLoadSupplierData();
  if (ok === false) {
   await pageLoader(false);
   return;
  }
 }

 if (typeof showToast === "function") {
  showToast(response && response.ms ? response.ms : "✅ Data updated successfully!", {
   type: "success",
   duration: 3000,
  });
 }

 await pageLoader(false);
}
