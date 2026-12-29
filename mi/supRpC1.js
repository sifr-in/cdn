(function () {
  if (typeof window.closeModal !== "function") {
   window.closeModal = function (modalId) {
    var modal = document.getElementById(modalId);
    if (modal) {
     if (modal._escHandler) document.removeEventListener("keydown", modal._escHandler);
     modal.remove();
    }
   };
  }
  var T = {
    en: {
      billTitle: "Milk Bill",
      branch: "Branch",
      producer: "Producer",
      center: "Collection Center",
      milkType: "Milk Type",
      billNo: "Bill No.",
      from: "From",
      to: "To",
      period: "Period",
      date: "Date",
      morning: "Morning",
      evening: "Evening",
      qty: "Qty (L)",
      fat: "Fat",
      snf: "SNF",
      rate: "Rate",
      amount: "Amount",
      deductTitle: "Deductions",
      deductName: "Name",
      openBal: "Old Bal.",
      current: "Current",
      totalBal: "Total Bal.",
      deducted: "Deducted",
      earned: "Earnings",
      remaining: "Remaining",
      totMilk: "Total Milk",
      totAmount: "Total Amount",
      totDeduct: "Total Deduction",
      totEarn: "Total Earnings",
      netPayable: "Net Payable",
      print: "Print Bill",
      close: "Close",
      language: "मराठी",
      buffalo: "Buffalo",
      cow: "Cow",
    },
    mr: {
      billTitle: "दूध बिल",
      branch: "शाखा",
      producer: "उत्पादक",
      center: "दूध संकलन केंद्र",
      milkType: "दूध प्रकार",
      billNo: "बिल नं.",
      from: "पासून",
      to: "पर्यंत",
      period: "कालावधी",
      date: "दिनांक",
      morning: "सकाळ",
      evening: "सायंकाळ",
      qty: "दूध",
      fat: "फॅट",
      snf: "SNF",
      rate: "दर",
      amount: "रक्कम",
      deductTitle: "कपात",
      deductName: "कपात नाव",
      openBal: "मा. बाकी",
      current: "चालू",
      totalBal: "ए. बाकी",
      deducted: "कपात",
      earned: "मिळकत",
      remaining: "ये. बाकी",
      totMilk: "एकूण दूध",
      totAmount: "एकूण रक्कम",
      totDeduct: "एकूण कपात",
      totEarn: "एकूण मिळकत",
      netPayable: "निव्वळ अदा",
      print: "बिल छापा",
      close: "बंद",
      language: "English",
      buffalo: "म्हैस",
      cow: "गाय",
    },
  };

  var state = { lang: "mr" };
  var dataStore = null;
  var supplier = null;
  // c1.mlk is keyed by unique person id (sid). A single account (c.a) can
  // own several persons, each with its own name (nm) and animal id (ty).
  var personById = {};
  var personOrder = [];
  //c1.mlk[sid] can be a legacy object or an array of per-milk-type entries
  function mlkEntries(node) {
    return Array.isArray(node) ? node.filter(Boolean) : (node ? [node] : []);
  }

  function fmtDateYYYYMMDD(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + dd;
  }

  function fmtDateDisplay(dateStr) {
    if (!dateStr) return "-";
    var d = parseDateLocal(dateStr);
    if (!d) return "-";
    return (
      String(d.getDate()).padStart(2, "0") +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      d.getFullYear()
    );
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(n) {
    return n.toFixed(2);
  }

  function dec3(n) {
    return n.toFixed(3);
  }

  function currentMonthRange() {
    var now = new Date();
    var first = new Date(now.getFullYear(), now.getMonth(), 1);
    var last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { from: fmtDateYYYYMMDD(first), to: fmtDateYYYYMMDD(last) };
  }

  // Convert a DD-MM-YYYY (or D-M-YYYY) date - the format used by c1.mlk
  // date keys and c1 billing fr/to - to YYYY-MM-DD. Already-ISO values pass
  // through unchanged. The helper defined in supHsC1.js is reused when
  // present (and this module exposes its own as a fallback) so both agree.
  function convertDDMMYYYY(v) {
    var shared = window.convertDDMMYYYY;
    if (typeof shared === "function" && shared !== convertDDMMYYYY) {
      return shared(v);
    }
    if (v === null || v === undefined || v === "") return "";
    var s = String(v).trim();
    var iso = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
    if (iso) {
      return (
        iso[1] +
        "-" +
        String(parseInt(iso[2], 10)).padStart(2, "0") +
        "-" +
        String(parseInt(iso[3], 10)).padStart(2, "0")
      );
    }
    var m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (!m) return "";
    var dd = String(parseInt(m[1], 10)).padStart(2, "0");
    var mm = String(parseInt(m[2], 10)).padStart(2, "0");
    return m[3] + "-" + mm + "-" + dd;
  }
  window.convertDDMMYYYY = window.convertDDMMYYYY || convertDDMMYYYY;

  // Parse a date value as local midnight (YYYY-MM-DD, DD-MM-YYYY, or any
  // Date-parseable value); returns null when invalid.
  function parseDateLocal(dateStr) {
    if (dateStr === null || dateStr === undefined || dateStr === "") return null;
    var s = String(dateStr).trim();
    var iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      return new Date(
        parseInt(iso[1], 10),
        parseInt(iso[2], 10) - 1,
        parseInt(iso[3], 10),
      );
    }
    var dmy = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (dmy) {
      return new Date(
        parseInt(dmy[3], 10),
        parseInt(dmy[2], 10) - 1,
        parseInt(dmy[1], 10),
      );
    }
    var d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function parseC1Value(raw) {
    var c1 = null;
    try {
      if (typeof raw === "string") {
        var s = raw.trim();
        // Unescape escaped JSON string (double-encoded) like "\"{...}\""
        if (s.charAt(0) === '"' && s.charAt(s.length - 1) === '"') {
          try { s = JSON.parse(s); } catch (e2) { /* keep as-is */ }
        }
        c1 = JSON.parse(s);
        // If still a string, parse again
        if (typeof c1 === "string") {
          try { c1 = JSON.parse(c1); } catch (e3) { /* keep */ }
        }
      } else {
        c1 = raw;
      }
    } catch (e) { c1 = null; }
    return c1;
  }

  function custConst(key, dflt) {
    var ws = window[my1uzr.worknOnPg] || {};
    var cust = (ws.clientConfig && ws.clientConfig.cust_da_const) || {};
    var v = cust[key];
    return v === undefined || v === null ? dflt : v;
  }

  function replsDrpdnMode() {
    return custConst("reptsDrpdnOrFT", 0) == 1;
  }

  function replsTB() {
    return parseInt(custConst("reptsTB", 31), 10) || 31;
  }

  function fmtShortDDMM(dateStr) {
    if (!dateStr) return "-";
    var d = parseDateLocal(dateStr);
    if (!d) return "-";
    return (
      String(d.getDate()).padStart(2, "0") +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0")
    );
  }

  function periodDateFull(ddmm, refDateStr) {
    var parts = String(ddmm).trim().split("-");
    var d = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var ref = parseDateLocal(refDateStr);
    if (!ref || isNaN(d) || isNaN(m)) return "";
    return fmtDateYYYYMMDD(new Date(ref.getFullYear(), m - 1, d));
  }

  function repRangeOptions() {
    var tb = replsTB();
    var list = [];
    var seen = {};
    dataStore.r.forEach(function (rec) {
      // C1-derived payments carry the full converted billing window
      // (bf/bt). One option per distinct window feeds the period dropdown.
      if (rec.bf || rec.bt) {
        var rFrom = rec.bf || rec.bt;
        var rTo = rec.bt || rec.bf;
        var pKey = rFrom + "|" + rTo;
        if (seen[pKey]) return;
        seen[pKey] = 1;
        list.push({
          k: rTo,
          from: rFrom,
          to: rTo,
          label: fmtShortDDMM(rFrom) + " \u2192 " + fmtShortDDMM(rTo),
        });
        return;
      }
      // Legacy table-r style rows (tb + l JSON day-month range).
      if (parseInt(rec.tb, 10) !== tb) return;
      if (!rec.k || !rec.l) return;
      var rng = null;
      try {
        rng = JSON.parse(rec.l);
      } catch (e) {
        rng = null;
      }
      if (!rng || !rng.f || !rng.t) return;
      list.push({
        k: rec.k,
        from: periodDateFull(rng.f, rec.k),
        to: periodDateFull(rng.t, rec.k),
        label: fmtShortDDMM(rec.k),
      });
    });
    list.sort(function (a, b) {
      return b.k < a.k ? -1 : b.k > a.k ? 1 : 0;
    });
    return list;
  }

  function animalOf(r) {
    if (r.animalCode) return parseInt(String(r.animalCode).split("_").pop()) || 0;
    return parseInt(r.h) || 0;
  }

  function billLabel() {
    return T[state.lang] || T.mr;
  }

  function applyReportRange(personKey) {
    // The report period is the person's billing window (b.fr..b.to). Only when
    // there is no billing window do we fall back to the full stored span.
    var supFrom = "";
    var supTo = "";
    var supplRec =
      (dataStore.c || []).find(function (x) {
        return parseInt(x && x.a) === parseInt(supplier.a);
      }) || null;
    if (supplRec) {
      var supplC1 = parseC1Value(supplRec.c1);
      var supplMlk = (supplC1 && supplC1.mlk) || {};
      Object.keys(supplMlk).some(function (sid) {
        var entries = mlkEntries(supplMlk[sid]);
        for (var i = 0; i < entries.length; i++) {
          var one = entries[i] || {};
          var pk = String(sid) + "_" + String(one.ty === undefined || one.ty === null ? "" : one.ty);
          if (personKey && pk !== String(personKey)) continue;
          var b = one.b || {};
          var fr = convertDDMMYYYY(b.fr);
          var to = convertDDMMYYYY(b.to);
          if (fr && to) {
            supFrom = fr;
            supTo = to;
            return true;
          }
        }
        return false;
      });
    }
    if (!supFrom || !supTo) {
      var dates = [];
      (dataStore.mi || []).forEach(function (r) {
        if (parseInt(r.e) !== parseInt(supplier.a) || !r.f) return;
        if (personKey && String(r.animalCode) !== String(personKey)) return;
        dates.push(r.f);
      });
      (dataStore.dates || []).forEach(function (d) {
        if (parseInt(d.e) !== parseInt(supplier.a) || !d.f) return;
        if (personKey && String(d.animalCode) !== String(personKey)) return;
        dates.push(d.f);
      });
      (dataStore.r || []).forEach(function (rec) {
        if (parseInt(rec.h) !== parseInt(supplier.a) || !rec.k) return;
        if (personKey && String(rec.animalCode) !== String(personKey)) return;
        dates.push(rec.k);
      });
      dates = dates.filter(Boolean).sort();
      supFrom = dates.length ? dates[0] : "";
      supTo = dates.length ? dates[dates.length - 1] : "";
    }
    var range = currentMonthRange();
    state.from = supFrom || range.from;
    state.to = supTo || range.to;
    state.billNo =
      "BILL-" + (supplier.a || "") + "-" + state.from.substr(0, 7).replace("-", "");
  }

  window.showCollectionReports = async function (selectedPersonKey) {
    // A milk-id chip selection (sid_ty) opens the report on that person.
    selectedPersonKey = selectedPersonKey || window.__miSelectedPersonKey || "";
    try {
      var allSuppliers = [];
      try {
        allSuppliers =
          (await dbDexieManager.getAllRecords(dbnm, "c")) || [];
      } catch (err) {
        allSuppliers = [];
      }
      // Parse c1 JSON from c records; derive records from mlk data.
      var allRecords = [];
      var allDateKeys = [];
      var allPayments = [];
      personById = {};
      personOrder = [];
      allSuppliers.forEach(function (rec) {
        if (!rec || !rec.c1) return;
        var c1 = parseC1Value(rec.c1);
        if (!c1 || !c1.mlk) return;
        // Duplicate mlk entries (same data stored under different keys) must
        // not double-count milk or deductions.
        var seenMlk = {};
        Object.keys(c1.mlk).forEach(function (sid) {
          var mlk = c1.mlk[sid] || {};
          var sig = JSON.stringify(mlk, function (key, value) {
            if (value && typeof value === "object" && !Array.isArray(value)) {
              return Object.keys(value).sort().reduce(function (o, k) {
                o[k] = value[k];
                return o;
              }, {});
            }
            return value;
          });
          if (seenMlk[sig]) return;
          seenMlk[sig] = true;
          mlkEntries(mlk).forEach(function (one) {
            var ty = one.ty;
            var personKey = String(sid) + "_" + String(ty === undefined || ty === null ? "" : ty);
            if (!personById[personKey]) {
              personById[personKey] = {
                sid: personKey,
                ty: String(ty === undefined || ty === null ? "" : ty),
                nm: one.nm || "",
                supplierId: parseInt(rec.a),
              };
              personOrder.push(personKey);
            }
            var m = one.m || {};
            var e = one.e || {};
            Object.keys(m).forEach(function (date) {
              var d = m[date] || {};
              var rt = d.rt || {};
              allDateKeys.push({ e: parseInt(rec.a), f: convertDDMMYYYY(date), animalCode: personKey });
              if (d.i === undefined && d.j === undefined) return;
              allRecords.push({ e: parseInt(rec.a), f: convertDDMMYYYY(date), g: 1, h: ty, i: d.i, j: d.j, k: null, animalCode: personKey, fat: rt.g, snf: rt.h, rate: rt.i });
            });
            Object.keys(e).forEach(function (date) {
              var d = e[date] || {};
              var rt = d.rt || {};
              allDateKeys.push({ e: parseInt(rec.a), f: convertDDMMYYYY(date), animalCode: personKey });
              if (d.i === undefined && d.j === undefined) return;
              allRecords.push({ e: parseInt(rec.a), f: convertDDMMYYYY(date), g: 2, h: ty, i: d.i, j: d.j, k: null, animalCode: personKey, fat: rt.g, snf: rt.h, rate: rt.i });
            });
            var b = one.b || {};
            var de = b.de || [];
            de.forEach(function (dd) {
              allPayments.push({
                h: parseInt(rec.a),
                k: convertDDMMYYYY(b.to || b.fr),
                bf: convertDDMMYYYY(b.fr),
                bt: convertDDMMYYYY(b.to),
                f: dd.ty,
                j: dd.a,
                note: dd.nm,
                rp: parseInt(dd.rp, 10) || 0,
                animalCode: personKey,
              });
            });
          });
        });
      });
      dataStore = {
        mi: allRecords,
        dates: allDateKeys,
        r: allPayments,
        c: allSuppliers,
      };
    } catch (err) {
      console.error("Reports data load error:", err);
      showMessageModal(
        "Error",
        "❌ " + (err.message || "Failed to load data"),
        true,
      );
      return;
    }

    // ✅ Resolve the logged-in supplier from my1uzr (mobile) + c table.
    //    Prefer the per-user workspace copy (set after login / refresh);
    //    otherwise find it here so reports stay on the right supplier.
    supplier =
      (window[my1uzr.worknOnPg] && window[my1uzr.worknOnPg].currentSupplier) ||
      null;
    // A cached fallback (__fb) may carry a stale/guessed id; resolve it again.
    if (supplier && supplier.__fb) supplier = null;
    if (!supplier) {
      var supMobile = normalizePhone(my1uzr.mo || my1uzr.phone || "");
      var supRec =
        (dataStore.c || []).find(function (x) {
          return (
            x &&
            x.e &&
            normalizePhone(x.e) === supMobile &&
            String(x.f) === "1"
          );
        }) || null;
      if (supRec) {
        supplier = {
          a: parseInt(supRec.a),
          h: supRec.h || supRec.i || my1uzr.mn || "Supplier",
          e: supRec.e || my1uzr.mo || "Unknown",
          f: String(supRec.f || "1"),
          k: supRec.k || "",
          c1: parseC1Value(supRec.c1),
        };
        if (window[my1uzr.worknOnPg]) {
          window[my1uzr.worknOnPg].currentSupplier = supplier;
        }
      }
    }

    if (!supplier) {
      showMessageModal(
        "Info",
        state.lang === "en"
          ? "⚠️ No supplier account found. Please click Refresh to sync data."
          : "⚠️ खाता आढळले नाही. डेटा सिंक करण्यासाठी कृपया Refresh वर क्लिक करा.",
        false,
      );
      return;
    }

    // Default the report range to the selected person's billing period / data span.
    applyReportRange(selectedPersonKey);

    // Open preselected on the chip's person when one was chosen; otherwise
    // default to the first animal id actually present for this account
    // (ty 1 wins when both exist, but cow-only data still opens on ty 2).
    var defPersons = supplierPersons();
    var chosen = selectedPersonKey
      ? defPersons.find(function (p) { return String(p.sid) === String(selectedPersonKey); })
      : null;
    if (chosen) {
      state.personSid = chosen.sid;
      state.animal = String(chosen.ty);
    } else {
      var supplierAnimals = [];
      (dataStore.mi || []).forEach(function (r) {
        if (parseInt(r.e) !== parseInt(supplier.a)) return;
        var tyVal = parseInt(r.h, 10);
        if (!isNaN(tyVal) && supplierAnimals.indexOf(tyVal) === -1) {
          supplierAnimals.push(tyVal);
        }
      });
      supplierAnimals.sort(function (a, b) { return a - b; });
      state.animal = String(supplierAnimals.length ? supplierAnimals[0] : 1);
      state.personSid = null;
      for (var dpi = 0; dpi < defPersons.length; dpi++) {
        if (String(defPersons[dpi].ty) === state.animal) {
          state.personSid = defPersons[dpi].sid;
          break;
        }
      }
    }

    buildModal();
  };

  function appMeta() {
    return {
      business: window[my1uzr.worknOnPg].clientConfig?.business || "शाखा",
      city: window[my1uzr.worknOnPg].clientConfig?.city || "",
    };
  }

  function hideRepCols() {
    return (
      window[my1uzr.worknOnPg] &&
      window[my1uzr.worknOnPg].clientConfig?.colsToHideSupplierReports === "1"
    );
  }

  function supplierPersons() {
    if (!supplier) return [];
    var accId = parseInt(supplier.a);
    return personOrder.map(function (k) {
      return personById[k];
    }).filter(function (p) {
      return parseInt(p.supplierId) === accId;
    });
  }

  function currentPerson() {
    if (state.personSid && personById[state.personSid]) return personById[state.personSid];
    var list = supplierPersons();
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].ty) === String(state.animal)) return list[i];
    }
    return null;
  }

  function animalSegHtml(l) {
    var list = supplierPersons();
    if (!list.length) {
      var fallbackTy = String(state.animal || "1");
      var fallbackLabel = fallbackTy === "2" ? l.cow : l.buffalo;
      return (
        '<button class="rep-seg-btn on" data-a="' +
        fallbackTy +
        '" onclick="repSetAnimal(\'' +
        fallbackTy +
        "','')" +
        "\">" +
        fallbackLabel +
        "</button>"
      );
    }
    var html = "";
    list.forEach(function (p) {
      var icon = p.ty == 1 ? "🐃 " : p.ty == 2 ? "🐄 " : "";
      var label = p.ty == 1 ? l.buffalo : p.ty == 2 ? l.cow : "-";
      html +=
        '<button class="rep-seg-btn" data-a="' +
        esc(p.ty) +
        '" data-sid="' +
        esc(p.sid) +
        '" onclick="repSetAnimal(\'' +
        esc(p.ty) +
        "','" +
        esc(p.sid) +
        "')\">" +
        icon +
        esc(label) +
        "</button>";
    });
    return html;
  }

  function supplierCode() {
    // Producer code is the animal id from c1.mlk[sid].ty.
    var p = currentPerson();
    if (p && p.ty !== "") return p.ty;
    return String(state.animal || supplier.a || "");
  }

  function supplierName() {
    // c1.mlk[sid].nm is the person name for that unique id, not the animal.
    var p = currentPerson();
    if (p && p.nm) return p.nm;
    return supplier.h || my1uzr.mn || "उत्पादक";
  }

  function supplierPhone() {
    return supplier.e || my1uzr.mo || my1uzr.phone || "";
  }

  function animalName(a) {
    var l = billLabel();
    return a == 1 ? l.buffalo : a == 2 ? l.cow : "-";
  }

  function buildModal() {
    var modalId = "collectionReportModal";
    var existing = document.getElementById(modalId);
    if (existing) existing.remove();
    ["repPrintFrame", "supplierPrintFrame", "printBillArea"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });

    var l = billLabel();

    var rangeCtrls = "";
    if (replsDrpdnMode()) {
      var ropts = repRangeOptions();
      var selIdx =
        state.rngIdx !== undefined && state.rngIdx >= 0 && state.rngIdx < ropts.length
          ? state.rngIdx
          : 0;
      if (ropts.length) {
        var def = ropts[selIdx];
        state.from = def.from || periodDateFull(def.f, def.k);
        state.to = def.to || periodDateFull(def.t, def.k);
      }
      var optsHtml = "";
      if (ropts.length) {
        ropts.forEach(function (o, i) {
          optsHtml +=
            '<option value="' +
            i +
            '"' +
            (i === selIdx ? " selected" : "") +
            ">" +
            o.label +
            "</option>";
        });
      } else {
        optsHtml = '<option value="-1">-</option>';
      }
      rangeCtrls =
        '<div class="rep-field">' +
        '<span class="rep-label">📅 ' +
        l.period +
        "</span>" +
        '<select class="rep-input rep-select" id="repRngDrp" onchange="repSetRange(this.value)">' +
        optsHtml +
        "</select>" +
        "</div>";
    } else {
      rangeCtrls =
        '<div class="rep-field">' +
        '<span class="rep-label">📅 ' +
        l.from +
        "</span>" +
        '<input type="date" class="rep-input" id="repFrom" value="' +
        state.from +
        '" onchange="repRender()">' +
        "</div>" +
        '<div class="rep-field">' +
        '<span class="rep-label">📅 ' +
        l.to +
        "</span>" +
        '<input type="date" class="rep-input" id="repTo" value="' +
        state.to +
        '" onchange="repRender()">' +
        "</div>";
    }

    var html =
      '<div id="' +
      modalId +
      '" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(15,15,35,0.6);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;animation:repFadeIn 0.25s ease;" onclick="if(event.target===this)window.closeModal(\'' +
      modalId +
      '\')">' +
      "<style>" +
      "@keyframes repFadeIn{from{opacity:0}to{opacity:1}}" +
      "@keyframes repZoomIn{from{opacity:0;transform:scale(0.95) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}" +
      "#" +
      modalId +
      ",#" +
      modalId +
      " *{box-sizing:border-box}" +
      "#" +
      modalId +
      " .rep-modal{background:#fff;border-radius:18px;max-width:1120px;width:100%;max-height:96vh;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 25px 70px rgba(0,0,0,0.35),0 4px 12px rgba(0,0,0,0.15);animation:repZoomIn 0.3s ease}" +
      "#" +
      modalId +
      " .rep-head{background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-shrink:0;gap:10px}" +
      "#" +
      modalId +
      " .rep-head-title{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#" +
      modalId +
      " .rep-close{width:36px;height:36px;border:none;border-radius:50%;background:rgba(255,255,255,0.15);color:#fff;font-size:20px;line-height:1;cursor:pointer;flex-shrink:0}" +
      "#" +
      modalId +
      " .rep-controls{padding:12px 16px;background:#f4f5fb;border-bottom:1px solid #e4e6f2;flex-shrink:0}" +
      "#" +
      modalId +
      " .rep-control-row{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}" +
      "#" +
      modalId +
      " .rep-field{display:flex;flex-direction:column;gap:3px;min-width:0}" +
      "#" +
      modalId +
      " .rep-label{font-size:10px;font-weight:700;color:#5c6bc0}" +
      "#" +
      modalId +
      " .rep-input{border:1.5px solid #c3c8ea;border-radius:8px;padding:6px 8px;font-size:12px;min-width:110px;background:#fff}" +
      " .rep-select{min-width:110px;width:100%}" +
      "#" +
      modalId +
      " .rep-seg{display:flex;border:1.5px solid #5c6bc0;border-radius:8px;overflow:hidden;background:#fff;width:100%}" +
      "#" +
      modalId +
      " .rep-seg-btn{border:none;background:transparent;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;color:#5c6bc0;flex:1}" +
      "#" +
      modalId +
      " .rep-seg-btn.on{background:#667eea;color:#fff}" +
      "#" +
      modalId +
      " .rep-btn{flex:1;border:none;border-radius:8px;padding:7px 14px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}" +
      "#" +
      modalId +
      " .rep-btn-print{background:#2e7d32;color:#fff}" +
      "#" +
      modalId +
      " .rep-actions{display:flex;gap:6px}" +
      "#" +
      modalId +
      " .rep-scroll{overflow-y:auto;flex:1;display:flex;flex-direction:column}" +
      "#" +
      modalId +
      " .rep-body{padding:16px;overflow:visible}" +
      "#" +
      modalId +
      " .rep-paper{max-width:720px;margin:0 auto;background:#fff;border:1px solid #e3e3e3;box-shadow:0 3px 14px rgba(0,0,0,0.12);padding:0 14px 14px}" +
      "#" +
      modalId +
      " .bill-table{width:100%;border-collapse:collapse;font-size:11px}" +
      "#" +
      modalId +
      " .bill-table th,.bill-table td{border:1px solid #000;padding:4px 3px;text-align:center;vertical-align:middle}" +
      "#" +
      modalId +
      " .bill-table thead th{background:#f0f0f0;font-weight:700}" +
      "#" +
      modalId +
      " .rep-red{color:#d32f2f;font-weight:700}" +
      "#" +
      modalId +
      " .rep-range-note{text-align:center;font-size:10.5px;font-weight:700;color:#8a4a0b;background:#fdefdd;border:1px solid #e07a1a;border-radius:6px;padding:4px 6px;margin:6px 0}" +
      "#" +
      modalId +
      " .rep-table-wrap{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}" +
      "#" +
      modalId +
      " .rep-table-wrap .bill-table{min-width:640px;width:100%}" +
      "#" +
      modalId +
      " .rep-deduct-title{text-align:center;font-weight:800;margin:10px 0 6px;text-decoration:underline}" +
      "#" +
      modalId +
      " .rep-tot-label{text-align:left!important;font-weight:700}" +
      "#" +
      modalId +
      " .rep-net{font-size:14px;font-weight:800}" +
      "#" +
      modalId +
      " .rep-left{text-align:left!important}" +
      "@media (max-width:600px){" +
      "#" +
      modalId +
      " .rep-paper{padding:0 6px 8px;font-size:10px}" +
      "#" +
      modalId +
      " .bill-table{font-size:9px}" +
      "#" +
      modalId +
      " .rep-input{min-width:90px}" +
      "#" +
      modalId +
      " .rep-select{min-width:90px;width:100%}" +
      "#" +
      modalId +
      " .rep-control-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));align-items:end}" +
      "#" +
      modalId +
      " .rep-actions{grid-column:1/-1}" +
      "#" +
      modalId +
      " .rep-actions .rep-btn{flex:1}" +
      "}" +
      "@media (max-width:380px){" +
      "#" +
      modalId +
      " .rep-control-row{grid-template-columns:repeat(auto-fit,minmax(90px,1fr))}" +
      "}" +
      "@media print{" +
      "#" +
      modalId +
      "{background:#fff!important;backdrop-filter:none;padding:0;align-items:flex-start}" +
      "#" +
      modalId +
      " .rep-head,#" +
      modalId +
      " .rep-controls{display:none!important}" +
      "#" +
      modalId +
      " .rep-modal{max-width:100%;max-height:none;border-radius:0;box-shadow:none;overflow:visible}" +
      "#" +
      modalId +
      " .rep-scroll{overflow:visible}" +
      "#" +
      modalId +
      " .rep-body{padding:0;overflow:visible}" +
      "#" +
      modalId +
      " .rep-paper{box-shadow:none;border:none;max-width:100%}" +
      "#" +
      modalId +
      " .bill-table th,#" +
      modalId +
      " .bill-table td{border-color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
      "#" +
      modalId +
      " .rep-table-wrap{overflow:visible}" +
      "#" +
      modalId +
      " .rep-table-wrap .bill-table{min-width:0}" +
      "}" +
      "</style>" +
      '<div class="rep-modal">' +
      '<div class="rep-head">' +
      '<div class="rep-head-title" id="repHeadTitle">📊 ' +
      l.billTitle +
      " — " +
      esc(supplierName()) +
      "</div>" +
      '<button class="rep-close" onclick="window.closeModal(\'' +
      modalId +
      '\')" title="Close">&times;</button>' +
      "</div>" +
      '<div class="rep-scroll">' +
      '<div class="rep-controls no-print">' +
      '<div class="rep-control-row">' +
      '<div class="rep-field">' +
      '<span class="rep-label">' +
      l.milkType +
      "</span>" +
      '<div class="rep-seg" id="repAnimalSeg">' +
      animalSegHtml(l) +
      "</div>" +
      "</div>" +
      '<div class="rep-field">' +
      '<span class="rep-label">🌐 ' +
      l.language +
      "</span>" +
      '<div class="rep-seg" id="repLangSeg">' +
      '<button class="rep-seg-btn on" data-l="mr" onclick="repSetLang(\'mr\')">मराठी</button>' +
      '<button class="rep-seg-btn" data-l="en" onclick="repSetLang(\'en\')">EN</button>' +
      "</div>" +
      "</div>" +
      (hideRepCols()
        ? ""
        : '<div class="rep-field">' +
          '<span class="rep-label">' +
          l.billNo +
          "</span>" +
          '<input class="rep-input" id="repBillNo" value="' +
          esc(state.billNo) +
          '" oninput="repRender()" style="min-width:130px;">' +
          "</div>") +
      (rangeCtrls) +
      '<div class="rep-field rep-actions">' +
      '<button class="rep-btn rep-btn-print" onclick="repPrint()"><i class="fas fa-print"></i> ' +
      l.print +
      "</button>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="rep-body">' +
      '<div class="rep-paper" id="repBillPaper"></div>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>";

    var div = document.createElement("div");
    div.innerHTML = html;
    document.body.appendChild(div.firstElementChild);

    var modalRoot = document.getElementById(modalId);
    modalRoot._escHandler = function (ev) {
      if (ev.key === "Escape" && document.getElementById(modalId)) {
        window.closeModal(modalId);
      }
    };
    document.addEventListener("keydown", modalRoot._escHandler);

    syncSegActive();
    repRender();
  }

  function deducGroups() {
    var supplierId = parseInt(supplier.a);
    var rows = [];
    var ws = window[my1uzr.worknOnPg] || {};
    var selectedSid = state.personSid ? String(state.personSid) : "";
    dataStore.r.forEach(function (rec) {
      if (parseInt(rec.h) !== supplierId) return;
      if (selectedSid && String(rec.animalCode) !== selectedSid) return;
      var dStr = rec.k || "";
      if (!dStr) return;
      var inRange = (dStr >= state.from && dStr <= state.to);
      var isBefore = (dStr < state.from);
      if (!inRange && !isBefore) return;
      var key = rec.note && rec.note.trim ? rec.note.trim() : "";
      if (!key) key = parseInt(rec.f) === 2 ? "Payment" : "Received";
      var amt = parseFloat(rec.j) || 0;
      var rp = parseInt(rec.rp, 10) || 0;
      var before = isBefore ? amt : 0;
      var current = inRange ? amt : 0;
      var totalBal = before + current;
      rows.push({
        name: key,
        rp: rp,
        before: before,
        current: current,
        total: totalBal,
        deducted: rp === 0 ? current : 0,
        earned: rp === 1 ? current : 0,
        remaining: totalBal - (rp === 0 ? current : 0) + (rp === 1 ? current : 0),
      });
    });

    rows.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });

    var totDeducted = 0;
    var totEarned = 0;
    rows.forEach(function (r) {
      totDeducted += r.deducted;
      totEarned += r.earned;
    });

    return { rows: rows, total: totDeducted, earningsTotal: totEarned };
  }

  function repRender() {
    var l = billLabel();
    var paper = document.getElementById("repBillPaper");
    if (!paper) return;

    var fromEl = document.getElementById("repFrom");
    var toEl = document.getElementById("repTo");
    var from = fromEl && fromEl.value ? fromEl.value : state.from;
    var to = toEl && toEl.value ? toEl.value : state.to;
    var billNoEl = document.getElementById("repBillNo");
    var billNo = billNoEl ? billNoEl.value : state.billNo;
    var animal = parseInt(state.animal) || 1;

    state.from = from;
    state.to = to;
    state.billNo = billNo;

    var supplierId = parseInt(supplier.a);
    var selectedSid = state.personSid ? String(state.personSid) : "";

    var fromDate = parseDateLocal(from);
    var toDate = parseDateLocal(to);
    if (toDate) toDate.setHours(23, 59, 59, 999);

    var rowsMap = {};
    dataStore.mi.forEach(function (r) {
      if (parseInt(r.e) !== supplierId) return;
      if (selectedSid && String(r.animalCode) !== selectedSid) return;
      if (animalOf(r) !== animal) return;
      var dObj = parseDateLocal(r.f);
      if (fromDate && dObj < fromDate) return;
      if (toDate && dObj > toDate) return;

      var dStr = r.f;
      var session = parseInt(r.g) === 2 ? "ev" : "mo";
      if (!rowsMap[dStr]) {
        rowsMap[dStr] = { date: dStr, mo: null, ev: null };
      }
      var slot = rowsMap[dStr][session];
      var qty = parseFloat(r.i) || 0;
      var rate = parseFloat(r.rate) || 0;
      var amount = parseFloat(r.j) || qty * rate;
      var fat = parseFloat(r.fat) || 0;
      var snf = parseFloat(r.snf) || 0;
      if (!slot) {
        rowsMap[dStr][session] = {
          qty: qty,
          amount: amount,
          fat: fat,
          snf: snf,
          rate: rate,
          n: 1,
        };
      } else {
        slot.qty += qty;
        slot.amount += amount;
        slot.rate = rate;
        slot.n = (slot.n || 1) + 1;
        slot.fat = ((slot.fat || 0) * (slot.n - 1) + fat) / slot.n;
        slot.snf = ((slot.snf || 0) * (slot.n - 1) + snf) / slot.n;
      }
    });

    // Every calendar date in the selected range: a missing date still gets a
    // row with blank morning/evening cells.
    var dates = [];
    if (fromDate && toDate) {
      var dcur = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
      var dend = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
      while (dcur <= dend) {
        dates.push(fmtDateYYYYMMDD(dcur));
        dcur.setDate(dcur.getDate() + 1);
      }
    } else {
      dates = Object.keys(rowsMap).sort();
    }

    var totMoQty = 0,
      totEvQty = 0,
      totMoAmt = 0,
      totEvAmt = 0;

    var bodyRows = "";
    var sessCells = function (s) {
      if (!s) return "<td>-</td><td>-</td><td>-</td><td>-</td><td>-</td>";
      return (
        "<td>" +
        window.my1Fixed(s.qty, window.ltrDeci()) +
        "</td><td>" +
        window.my1Fixed(s.fat, window.fatDeci()) +
        "</td><td>" +
        window.my1Fixed(s.snf, window.snfDeci()) +
        "</td><td>" +
        "₹" + window.my1Fixed(s.rate, 2) +
        "</td><td>" +
        "₹" + window.my1Fixed(s.amount, 2) +
        "</td>"
      );
    };
    dates.forEach(function (d) {
      var row = rowsMap[d] || {};
      var mo = row.mo || null;
      var ev = row.ev || null;
      totMoQty += mo ? mo.qty : 0;
      totEvQty += ev ? ev.qty : 0;
      totMoAmt += mo ? mo.amount : 0;
      totEvAmt += ev ? ev.amount : 0;
      bodyRows +=
        "<tr>" +
        "<td>" +
        fmtDateDisplay(d) +
        "</td>" +
        sessCells(mo) +
        sessCells(ev) +
        "</tr>";
    });

    if (!bodyRows) {
      bodyRows =
        '<tr><td colspan="11" style="text-align:center;color:#999;padding:18px;">No records</td></tr>';
    }

    var deduc = deducGroups();
    var dedRows = "";
    deduc.rows.forEach(function (g) {
      dedRows +=
        "<tr>" +
        '<td class="rep-left">' +
        esc(g.name) +
        "</td>" +
        "<td>" +
        money(g.before) +
        "</td>" +
        "<td>" +
        money(g.current) +
        "</td>" +
        "<td>" +
        money(g.total) +
        "</td>" +
        '<td class="rep-red">' +
        (g.rp === 0 ? money(g.deducted) : "-") +
        "</td>" +
        "<td>" +
        (g.rp === 1 ? money(g.earned) : "-") +
        "</td>" +
        "<td>" +
        money(g.remaining) +
        "</td>" +
        "</tr>";
    });
    if (!dedRows) {
      dedRows =
        '<tr><td colspan="7" style="text-align:center;color:#999;padding:14px;">-</td></tr>';
    }

    var totQty = totMoQty + totEvQty;
    var totAmt = totMoAmt + totEvAmt;
    var netPayable = totAmt - deduc.total + deduc.earningsTotal;

    var meta = appMeta();
    var aLabel = animalName(animal);

    var mainTable =
      '<table class="bill-table">' +
      "<thead>" +
      '<tr><th rowspan="2" style="min-width:74px;">' +
      l.date +
      "</th>" +
      '<th colspan="5" style="border-bottom:1px solid #000;">' +
      l.morning +
      "</th>" +
      '<th colspan="5" style="border-bottom:1px solid #000;">' +
      l.evening +
      "</th></tr>" +
      "<tr>" +
      "<th>" +
      l.qty +
      "</th><th>" +
      l.fat +
      "</th><th>" +
      l.snf +
      "</th><th>" +
      l.rate +
      "</th><th>" +
      l.amount +
      "</th>" +
      "<th>" +
      l.qty +
      "</th><th>" +
      l.fat +
      "</th><th>" +
      l.snf +
      "</th><th>" +
      l.rate +
      "</th><th>" +
      l.amount +
      "</th>" +
      "</tr>" +
      "</thead>" +
      "<tbody>" +
      bodyRows +
      "</tbody>" +
      "</table>";

    var dedTable =
      '<table class="bill-table" style="margin-top:14px;">' +
      "<thead><tr>" +
      "<th>" +
      l.deductName +
      "</th><th>" +
      l.openBal +
      "</th><th>" +
      l.current +
      "</th><th>" +
      l.totalBal +
      "</th><th>" +
      l.deducted +
      "</th><th>" +
      l.earned +
      "</th><th>" +
      l.remaining +
      "</th>" +
      "</tr></thead><tbody>" +
      dedRows +
      "</tbody></table>";

    var hasOutside = (dataStore.mi || []).some(function (r) {
      if (parseInt(r.e) !== supplierId || !r.f) return false;
      if (selectedSid && String(r.animalCode) !== selectedSid) return false;
      return r.f < from || r.f > to;
    });
    var rangeNote = hasOutside
      ? '<div class="rep-range-note">Records are more but report is from ' +
        fmtDateDisplay(from) + " to " + fmtDateDisplay(to) + ".</div>"
      : "";

    var html =
      '<div style="text-align:center;padding:8px 0 2px;border-bottom:2px solid #000;margin-bottom:8px;">' +
      '<div style="font-size:13px;font-weight:800;">' +
      esc(meta.business) +
      (meta.city ? ", " + esc(meta.city) : "") +
      "</div>" +
      '<div style="font-size:11px;margin-top:2px;">' +
      l.billTitle +
      "</div>" +
      "</div>" +
      '<table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">' +
      "<tbody>" +
      (hideRepCols()
        ? ""
        : '<tr><td style="padding:2px;">' +
          l.branch +
          ": <strong>" +
          esc(meta.business) +
          "</strong></td>" +
          (hideRepCols()
            ? ""
            : '<td style="padding:2px;">' +
              l.billNo +
              ": <strong>" +
              esc(billNo) +
              "</strong></td>") +
          "</tr>") +
      '<tr><td style="padding:2px;">' +
      l.producer +
      ": <strong>" +
      esc(supplierName()) +
      " (" +
      esc(supplierCode()) +
      ")</strong></td>" +
      '<td style="padding:2px;">' +
      l.milkType +
      ": <strong>" +
      aLabel +
      "</strong></td></tr>" +
      '<tr><td style="padding:2px;">' +
      l.center +
      ": <strong>" +
      esc(meta.business) +
      "</strong></td>" +
      '<td style="padding:2px;">' +
      l.from +
      ": " +
      fmtDateDisplay(from) +
      " &nbsp;→&nbsp; " +
      l.to +
      ": " +
      fmtDateDisplay(to) +
      "</td></tr>" +
      "</tbody>" +
      "</table>" +
      rangeNote +
      '<div class="rep-table-wrap">' +
      mainTable +
      '<div class="rep-deduct-title">' + l.deductTitle + "</div>" +
      dedTable +
      "</div>" +
      '<table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:12px;">' +
      "<tbody>" +
      '<tr><td style="padding:3px;">' +
      l.totMilk +
      ': <strong>' +
      window.fmtMilk(totQty) +
      " L</strong></td><td style=\"padding:3px;text-align:right;\">" +
      l.totAmount +
      ': <strong>₹' +
      money(totAmt) +
      "</strong></td></tr>" +
      '<tr><td style="padding:3px;">' +
      l.totEarn +
      ': <strong style="color:#2e7d32;">₹' +
      money(deduc.earningsTotal) +
      "</strong></td><td></td></tr>" +
      '<tr><td style="padding:3px;">' +
      l.totDeduct +
      ': <strong style="color:#d32f2f;">₹' +
      money(deduc.total) +
      "</strong></td><td style=\"padding:3px;text-align:right;\">" +
      l.netPayable +
      ': <strong class="rep-red rep-net">₹' +
      money(netPayable) +
      "</strong></td></tr>" +
      "</tbody>" +
      "</table>" +
      '<div style="text-align:right;font-size:9px;color:#999;margin-top:10px;border-top:1px solid #ccc;padding-top:4px;">' +
      (supplierPhone() ? "📱 " + esc(supplierPhone()) + " &nbsp;·&nbsp; " : "") +
      fmtDateDisplay(fmtDateYYYYMMDD(new Date())) +
      "</div>";

    paper.innerHTML = html;

    var headTitle = document.getElementById("repHeadTitle");
    if (headTitle) {
      headTitle.textContent = "📊 " + l.billTitle + " — " + supplierName();
    }
  }

  window.repSetAnimal = function (a, sid) {
    state.animal = String(a);
    state.personSid = sid ? String(sid) : null;
    if (!state.personSid) {
      var list = supplierPersons();
      for (var i = 0; i < list.length; i++) {
        if (String(list[i].ty) === state.animal) {
          state.personSid = list[i].sid;
          break;
        }
      }
    }
    applyReportRange(state.personSid);
    syncSegActive();
    repRender();
  };

  window.repSetLang = function (l) {
    if (l !== "en" && l !== "mr") return;
    state.lang = l;
    buildModal();
  };

  window.repSetRange = function (idx) {
    idx = parseInt(idx, 10);
    if (isNaN(idx) || idx < 0) return;
    var opts = repRangeOptions();
    var o = opts[idx];
    if (!o) return;
    state.rngIdx = idx;
    state.from = o.from || periodDateFull(o.f, o.k);
    state.to = o.to || periodDateFull(o.t, o.k);
    repRender();
  };

  window.repPrint = function () {
    var paper = document.getElementById("repBillPaper");
    if (!paper) return;
    var printFrame = document.createElement("iframe");
    printFrame.id = "repPrintFrame";
    printFrame.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483647;border:none;";
    document.body.appendChild(printFrame);
    var doc = printFrame.contentWindow.document;
    doc.open();
    doc.write(
      "<html><head><title>Milk Bill</title><style>" +
        "body{font-family:'Noto Sans Devanagari',Arial,sans-serif;margin:14px;}" +
        ".bill-table{width:100%;border-collapse:collapse;font-size:11px;}" +
        ".bill-table th,.bill-table td{border:1px solid #000;padding:4px 3px;text-align:center;}" +
        ".bill-table thead th{background:#f0f0f0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}" +
        ".rep-red{color:#d32f2f;font-weight:700;}" +
        ".rep-left{text-align:left!important;}" +
        "@media print{body{margin:8px;}}.rep-tot-label{text-align:left!important;font-weight:700}.rep-net{font-size:14px;font-weight:800}" +
        "</style></head><body>" +
        paper.innerHTML +
        "</body></html>"
    );
    doc.close();
    var cleanup = function () {
      if (printFrame && printFrame.parentNode) printFrame.parentNode.removeChild(printFrame);
    };
    printFrame.contentWindow.addEventListener("afterprint", cleanup);
    printFrame.contentWindow.focus();
    printFrame.contentWindow.print();
    setTimeout(cleanup, 2000);
  };
  window.repRender = repRender;

  function syncSegActive() {
    var seg = document.getElementById("repAnimalSeg");
    if (seg) {
      var btns = seg.querySelectorAll(".rep-seg-btn");
      btns.forEach(function (b) {
        var sid = b.getAttribute("data-sid");
        b.classList.toggle(
          "on",
          b.getAttribute("data-a") === state.animal &&
            (!sid || sid === state.personSid)
        );
      });
    }
    var lseg = document.getElementById("repLangSeg");
    if (lseg) {
      var lbl = lseg.querySelectorAll(".rep-seg-btn");
      lbl.forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-l") === state.lang);
      });
    }
  }
})();