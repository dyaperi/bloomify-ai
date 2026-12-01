/* ============================================================
   Bloomify AI — page-track.js
   Borang penjejakan. Endpoint /orders/track belum disambung.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var form = document.getElementById("trackForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = UI.validate(form, {
      orderId: { required: true, min: 4, label: "Nombor pesanan" },
      phone: { required: true, type: "phone", label: "Nombor telefon" }
    });
    if (!ok) return;

    UI.toast(
      "Penjejakan belum disambung",
      "Format sah, tetapi endpoint /orders/track belum tersedia. Tiada data pesanan dicari.",
      "notice"
    );
  });
})();
