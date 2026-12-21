// rm_da.js - RM Settings (direct save)
// Fetches rm.da directly, POSTs to 3/c.php (fn 104)
// Entry point: showPrintSettings() called from openAdminFromMenu("settings")

const SETTINGS_SAVE_URL = "https://my1.in/2/t.php";
const SETTINGS_SAVE_FN = 104;
const SETTINGS_DRML = "sambodhisarang.in";

(function () {
  "use strict";

  async function loadSettings() {
    try {
      var resp = await fetch("rm.da");
      if (resp.ok) {
        var da = await resp.json();
        return da;
      } else {
        console.warn("rm.da not found (" + resp.status + ")");
      }
    } catch (e) {
      console.warn("Could not load rm.da:", e);
    }
    return null;
  }

  function showMsgAbove(title, message, isError) {
   if (typeof window.my1Modal !== 'object' || typeof window.my1Modal.ok !== 'function') return;
   window.my1Modal.ok(message, { title: title, tone: isError ? 'error' : 'info' });
  }

  function confirmYesNo(message) {
   if (typeof window.my1Modal !== 'object' || typeof window.my1Modal.confirm !== 'function') {
    return Promise.resolve(false);
   }
   return window.my1Modal.confirm(message, { title: 'Confirm Save' });
  }

  async function showPrintSettings() {
    var cfg = await loadSettings();
    if (!cfg || typeof cfg !== "object") {
      showMsgAbove("Info", "No config data loaded.", false);
      return;
    }

    window[my1uzr.worknOnPg].clientConfig = cfg;

    try {
      var rmRecs = (await dbDexieManager.getAllRecords(dbnm, "rm")) || [];
      cfg.rm = rmRecs;
    } catch (e) {
      console.warn("Failed to load rm records:", e);
    }

    payload0.vw = 1;
    payload0.fn = SETTINGS_SAVE_FN;
    payload0.drml = SETTINGS_DRML;
    payload0.appNm = "rm";
    payload0.prt_stng = cfg;

    var ok = await confirmYesNo(
      "Are you sure you want to save these settings?",
    );
    if (!ok) return;

    const rm_allRec = await dbDexieManager.getAllRecords(dbnm, 'rm');
    if(rm_allRec && rm_allRec.length == 0){
      showMessageModal("Error","No Recordes found: " + rm_allRec.length, true);
      return;
    }

    showMsgAbove("Info", "Saving settings...", false);

    try {
      //var result = await fnj3(
      // SETTINGS_SAVE_URL,
      // payload0,
      // 1,
      // true,
      // null,
      // 20000,
      // 0,
      // 2,
      // 1,
      //);
      payload0.ul = '2/0t.php';
      payload0.gt = 2;
      var result = await fnj4(null, payload0, 1, 1, null, 20000, 2, 1);
      if (result && result.su == 1) {
        if (typeof showsuccessmodal === "function")
          showsuccessmodal(result.ms || "Settings saved successfully!");
        else
          showMsgAbove(
            "Success",
            result.ms || "Settings saved successfully!",
            false,
          );
      } else {
        if (typeof showelsemodal === "function")
          showelsemodal(
            (result && result.ms) || "Failed to save settings.",
          );
        else
          showMsgAbove(
            "Error",
            (result && result.ms) || "Failed to save settings",
            true,
          );
      }
    } catch (error) {
      if (typeof showcatchmodal === "function")
        showcatchmodal(error || "Network Error");
      else showMsgAbove("Info", "Error: " + (error.message || error), false);
    }
  }

  window.showPrintSettings = showPrintSettings;
})();