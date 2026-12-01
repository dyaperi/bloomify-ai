/* ============================================================
   Bloomify AI — page-checkout.js
   ------------------------------------------------------------
   Borang permintaan pesanan. TIADA pesanan dihantar:
   endpoint /orders/create belum disambung.
   ============================================================ */
(function () {
  "use strict";

  var D = window.BLOOMIFY_SAMPLE;
  var UI = window.BloomifyUI;
  if (!D || !UI) return;

  var params = new URLSearchParams(window.location.search);
  var form = document.getElementById("checkoutForm");
  var designBox = document.getElementById("checkoutDesign");
  var totalEl = document.getElementById("checkoutTotal");
  var noDesign = document.getElementById("noDesign");
  var submitBtn = document.getElementById("checkoutSubmit");
  var addressField = document.getElementById("addressField");
  var address = document.getElementById("address");

  function label(list, id, key) {
    var hit = list.filter(function (x) { return x.id === id; })[0];
    return hit ? hit[key || "name"] : id;
  }

  function readDesign() {
    var fl = (params.get("fl") || "").split(",").filter(Boolean).map(function (pair) {
      var parts = pair.split(":");
      return { id: parts[0], qty: parseInt(parts[1], 10) || 0 };
    });
    return {
      occ: params.get("occ") || "",
      size: params.get("size") || "",
      wrap: params.get("wrap") || "",
      rib: params.get("rib") || "",
      card: params.get("card") === "1",
      total: parseInt(params.get("total"), 10) || 0,
      flowers: fl
    };
  }

  var design = readDesign();
  var hasDesign = design.flowers.length > 0;

  function renderDesign() {
    if (!hasDesign) {
      designBox.innerHTML = '<p class="hint">Tiada reka bentuk dipilih. Mulakan di studio.</p>';
      noDesign.hidden = false;
      submitBtn.disabled = true;
      return;
    }

    var rows = design.flowers.map(function (f) {
      var flower = D.flowers.filter(function (x) { return x.id === f.id; })[0];
      var name = flower ? flower.name : f.id;
      var amount = flower ? flower.unit * f.qty : 0;
      return '<div class="summary-list__row"><span>' + name + " × " + f.qty + "</span><span>" +
        UI.formatRM(amount) + "</span></div>";
    });

    if (design.size) {
      var s = D.sizes.filter(function (x) { return x.id === design.size; })[0];
      if (s && s.add) rows.push('<div class="summary-list__row"><span>Saiz ' + s.name +
        "</span><span>" + UI.formatRM(s.add) + "</span></div>");
    }
    if (design.wrap) {
      var w = D.wrappings.filter(function (x) { return x.id === design.wrap; })[0];
      if (w) rows.push('<div class="summary-list__row"><span>' + w.name + "</span><span>" +
        UI.formatRM(w.add) + "</span></div>");
    }
    if (design.card) {
      rows.push('<div class="summary-list__row"><span>Kad ucapan</span><span>RM 1.50</span></div>');
    }

    designBox.innerHTML =
      '<p class="eyebrow" style="margin-bottom:.6rem">' +
      (design.occ || "Tanpa majlis") + "</p>" +
      '<div class="summary-list">' + rows.join("") + "</div>" +
      (design.size ? '<p class="hint" style="margin-top:.6rem">Saiz ' + design.size +
        " · Pembalut " + label(D.wrappings, design.wrap) + " · " + label(D.ribbons, design.rib) +
        "</p>" : "");

    totalEl.textContent = design.total ? UI.formatRM(design.total) : "RM 0";
  }

  function syncAddress() {
    var delivery = form.querySelector('input[name="method"]:checked').value === "delivery";
    addressField.hidden = !delivery;
    if (!delivery && address) address.value = "";
  }

  form.querySelectorAll('input[name="method"]').forEach(function (r) {
    r.addEventListener("change", syncAddress);
  });

  var dateInput = document.getElementById("coDate");
  if (dateInput) {
    var t = new Date();
    t.setDate(t.getDate() + 1);
    dateInput.min = t.toISOString().slice(0, 10);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var rules = {
      name: { required: true, min: 2, label: "Nama" },
      phone: { required: true, type: "phone", label: "Nombor telefon" },
      email: { required: true, type: "email", label: "E-mel" },
      date: { required: true, label: "Tarikh" },
      slot: { required: true, label: "Slot" }
    };

    if (!addressField.hidden) {
      rules.address = { required: true, min: 10, label: "Alamat" };
    }

    var ok = UI.validate(form, rules);

    var consent = form.querySelector('input[name="consent"]');
    var consentErr = document.getElementById("consentError");
    if (!consent.checked) {
      consentErr.textContent = "Persetujuan diperlukan untuk notifikasi pesanan.";
      consentErr.hidden = false;
      if (ok) consent.focus();
      ok = false;
    } else {
      consentErr.hidden = true;
    }

    if (!ok) return;

    UI.toast(
      "Permintaan belum dihantar",
      "Borang lengkap, tetapi endpoint /orders/create belum disambung. Tiada pesanan dicipta dan tiada bayaran diambil.",
      "notice"
    );

    var alert = document.createElement("div");
    alert.className = "alert alert--warn";
    alert.style.marginTop = "1rem";
    alert.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M8 1.9l6.1 10.6H1.9z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M8 6.2v3.3M8 11.4v.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' +
      "<span><strong>Tiada pesanan dicipta.</strong> Backend n8n belum disambungkan, jadi permintaan " +
      "ini tidak dihantar dan tiada nombor pesanan dijana.</span>";

    var existing = form.querySelector(".alert--warn.form-alert");
    if (existing) existing.remove();
    alert.classList.add("form-alert");
    form.appendChild(alert);
    alert.scrollIntoView({ block: "center", behavior: UI.reduceMotion ? "auto" : "smooth" });
  });

  renderDesign();
  syncAddress();
})();
