/* git/unlkInf.js - "After unlock" info modal.
 *
 * Opened through loadExe2Fn(23, ["n,l"], [1]) from the drawer ("After unlock" item).
 * loadExe2Fn looks up csh row a:23 (git/mr.js), loads this file and calls
 * window.mrUnlockInfoModal("n,l") with the passed keys.
 *
 * The keys are profile field keys (mr.da "fieldNameMap"). They are mapped to their
 * display labels and listed in a fixed sentence:
 *
 *   After Unlock you will be able to see Surname, Contact no. to display. Guaranteed!
 *
 * (n -> "Surname;" -> "Surname", l -> "Contact no. to display")
 */
(function () {
 "use strict";

 var MODAL_ID = "mrUnlockInfoModal";

 function P() {
  try { return window[window.my1uzr.worknOnPg] || {}; } catch (e) { return {}; }
 }
 /* full mr.da config (clientConfig is the live copy; appInfo is the same object) */
 function cfg() {
  var p = P();
  return p.clientConfig || p.appInfo || {};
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

 /* ---- styles (self-contained: matches the mrp-/rg- modal look, green unlock theme) -- */

 function close() {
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

 /* keysCsv: comma separated profile field keys, e.g. "n,l".
  * Each key is resolved through mr.da fieldNameMap; unknown keys fall back to the key. */
 function fieldLabels(keysCsv) {
  var map = cfg().fieldNameMap || {};
  return String(keysCsv || "").split(",")
   .map(function (k) { return k.trim(); })
   .filter(Boolean)
   .map(function (k) {
    var label = map[k];
    label = (label === null || label === undefined || label === "") ? k : label;
    //labels in fieldNameMap carry trailing separators ("Surname;") - drop them
    return String(label).replace(/[\s;]+$/, "");
   });
 }

 window.mrUnlockInfoModal = function (keysCsv,secondLbl) {
  var labels = fieldLabels(keysCsv);
  if (!labels.length) return;

  var msgHtml = 'After Unlock you surely see:<br><b>â€¢ ' + labels.join("<br>â€¢ ") +
   '</b>';

  close();

  var ov = el('<div class="lui-overlay" id="' + MODAL_ID + '"></div>');
  var box = el(
   '<div class="lui-box">' +
   '<div class="lui-head">' +
   '<div class="lui-ic"><i class="fas fa-unlock"></i></div>' +
   '<div class="lui-titles"><h3>After Unlock</h3></div>' +
   '<button type="button" class="lui-x" data-close aria-label="Close"><i class="fas fa-xmark"></i></button>' +
   '</div>' +
   '<div class="lui-body">' +
   '<p class="lui-msg"><i class="fas fa-circle-check"></i><span>' + msgHtml + '</span></p>' +
   '<p class="lui-msg"><i class="fas fa-circle-check"></i><span>' + secondLbl + '</span></p>' +
   '<button type="button" class="lui-ok" data-close><i class="fas fa-check"></i>OK</button>' +
   '</div>' +
   '</div>'
  );
  ov.appendChild(box);
  document.body.appendChild(ov);
  requestAnimationFrame(function () { ov.classList.add("open"); });

  ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
  Array.prototype.forEach.call(box.querySelectorAll("[data-close]"), function (b) {
   b.addEventListener("click", close);
  });
 };
})();
