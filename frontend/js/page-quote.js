/* ============================================================
   Bloomify AI — page-quote.js
   Tindakan sebut harga. Tiada keputusan dihantar: endpoint
   /quotation/respond belum disambung.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var actions = {
    acceptQuote: ["Sebut harga belum diterima",
      "Menerima sebut harga memerlukan backend (/quotation/respond). Tiada keputusan dihantar dan tiada bayaran diambil."],
    requestChange: ["Permintaan perubahan",
      "Menghantar permintaan perubahan memerlukan backend. Anda boleh hubungi florist secara langsung untuk pratonton ini."],
    cancelOrder: ["Pembatalan",
      "Membatalkan pesanan memerlukan backend. Tiada pesanan sebenar dibatalkan."]
  };

  Object.keys(actions).forEach(function (id) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener("click", function () {
      UI.toast(actions[id][0], actions[id][1], "notice");
    });
  });
})();
