/* ============================================================
   Bloomify AI — page-profile.js
   Borang profil. Supabase Auth & /profile belum disambung.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var form = document.getElementById("profileForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = UI.validate(form, {
      name: { required: true, min: 2, label: "Nama" },
      phone: { type: "phone", label: "Nombor telefon" }
    });
    if (!ok) return;

    UI.toast(
      "Belum disimpan",
      "Profil perlu akaun sebenar. Supabase Auth dan endpoint /profile belum disambung — tiada data disimpan.",
      "notice"
    );
  });
})();
