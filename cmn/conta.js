(function () {
  "use strict";

  var MODAL_ID = "htContactModal";

  if (typeof injectHTStyles === "function") {
    try {
      injectHTStyles();
    } catch (e) {}
  }


  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getContaUsInfo() {
    try {
      if (typeof my1uzr !== "undefined" && window[my1uzr.worknOnPg] &&
          window[my1uzr.worknOnPg].clientConfig &&
          window[my1uzr.worknOnPg].clientConfig.contaUsInfo &&
          typeof window[my1uzr.worknOnPg].clientConfig.contaUsInfo === "object") {
        return window[my1uzr.worknOnPg].clientConfig.contaUsInfo;
      }
    } catch (e) {}
    return {};
  }

  // Contact email comes from 0.da (clientConfigByAdm.ml), preloaded at app start.
  function getAdmContactEmail() {
    try {
      if (typeof my1uzr !== "undefined" && window[my1uzr.worknOnPg] &&
          window[my1uzr.worknOnPg].clientConfigByAdm &&
          typeof window[my1uzr.worknOnPg].clientConfigByAdm === "object") {
        var ml = window[my1uzr.worknOnPg].clientConfigByAdm.ml;
        if (ml != null) return String(ml).trim();
      }
    } catch (e) {}
    return "";
  }

  window.showContactModal = function () {

    var old = document.getElementById(MODAL_ID);
    if (old) old.parentNode.removeChild(old);

    var ov = document.createElement("div");
    ov.className = "ht-modal-overlay";
    ov.id = MODAL_ID;

    var close = function () {
      ov.classList.remove("open");
      setTimeout(function () {
        var node = document.getElementById(MODAL_ID);
        if (node) node.parentNode.removeChild(node);
      }, 260);
    };

    var admMail = getAdmContactEmail();
    var mailHtml = admMail
      ? '<div class="ht-cont-mail"><i class="fa-solid fa-envelope"></i><a href="mailto:' + esc(admMail) + '">' + esc(admMail) + '</a></div>'
      : "";

    ov.innerHTML =
      '<div class="ht-modal ht-cont-modal">' +
      '<button type="button" class="ht-cont-x" id="htContX" title="Close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>' +
      '<div class="ht-cont-head">' +
      '<span class="m-ic"><i class="fa-solid fa-envelope-open-text"></i></span>' +
      "<h3>" + esc(getContaUsInfo().title || "Contact Us") + "</h3>" +
      "</div>" +
      '<div class="m-sub">' + esc(getContaUsInfo().sub || "We would love to hear from you. Drop us a message below.") + '</div>' +
      mailHtml +
      '<form class="ht-cont-form" id="htContForm" novalidate>' +
      '<div class="ht-cont-field"><label for="htContNm">Name</label><input class="ht-cont-input" id="htContNm" name="nm" type="text" autocomplete="name" placeholder="Your name" required></div>' +
      '<div class="ht-cont-field"><label for="htContNu">Email</label><input class="ht-cont-input" id="htContNu" name="nu" type="email" autocomplete="email" placeholder="you@example.com" required></div>' +
      '<div class="ht-cont-field"><label for="htContMs">Subject</label><textarea class="ht-cont-textarea" id="htContMs" name="ms" placeholder="Write your message..." required></textarea></div>' +
      '<div id="htContStatus"></div>' +
      '<div class="ht-cont-actions">' +
      '<button type="button" class="ht-btn ht-btn-ghost" id="htContClose">Close</button>' +
      '<button type="submit" class="ht-btn ht-btn-ember" id="htContSend"><i class="fa-solid fa-paper-plane"></i><span>Send</span></button>' +
      "</div>" +
      "</form>" +
      "</div>";

    document.body.appendChild(ov);

    var form = ov.querySelector("#htContForm");
    var sendBtn = ov.querySelector("#htContSend");
    var statusEl = ov.querySelector("#htContStatus");

    function showStatus(kind, msg) {
      statusEl.innerHTML = '<div class="ht-cont-status ht-cont-' + kind + '">' + esc(msg) + "</div>";
    }

    function setSending(on) {
      sendBtn.disabled = on;
      if (on) {
        sendBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Sending...</span>';
      } else {
        sendBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Send</span>';
      }
    }

    ov.addEventListener("click", function (e) {
      if (e.target === ov) close();
    });
    ov.querySelector("#htContClose").addEventListener("click", close);
    ov.querySelector("#htContX").addEventListener("click", close);
    document.addEventListener("keydown", function hk(e) {
      if (e.key === "Escape" && document.getElementById(MODAL_ID) === ov) {
        close();
        document.removeEventListener("keydown", hk);
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      statusEl.innerHTML = "";

      var nm = form.nm.value.trim();
      var nu = form.nu.value.trim();
      var ms = form.ms.value.trim();

      if (!nm || !nu || !ms) {
        showStatus("err", "Name, email, and a message are required.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nu)) {
        showStatus("err", "Please enter a valid email address.");
        return;
      }

      var body =
        "nm=" + encodeURIComponent(nm) +
        "&nu=" + encodeURIComponent(nu) +
        "&ms=" + encodeURIComponent(ms);

      setSending(true);

      var endpoint = getContaUsInfo().endPoint || "mel.php";

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
        body: body
      })
        .then(function (res) {
          return res.text().then(function (txt) {
            return { ok: res.ok, txt: txt };
          });
        })
        .then(function (data) {
          setSending(false);
          if (data.ok) {
            form.innerHTML =
              '<div class="ht-cont-thanks">' +
              '<div class="ic"><i class="fa-solid fa-check"></i></div>' +
              "<h3>Submitted successfully</h3>" +
              "<p>Thank you for reaching out. We will get back to you soon.</p>" +
              '<button type="button" class="ht-btn ht-btn-ember" id="htContDone">Done</button>' +
              "</div>";
            ov.querySelector("#htContDone").addEventListener("click", close);
          } else {
            showStatus("err", data.txt || "Please try again. Email sending failed.");
          }
        })
        .catch(function () {
          setSending(false);
          showStatus("err", "Connection error. Please try again.");
        });
    });

    requestAnimationFrame(function () {
      ov.classList.add("open");
    });
  };
})();
