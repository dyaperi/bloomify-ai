/* ============================================================
   Bloomify AI — page-auth.js
   ------------------------------------------------------------
   Borang log masuk & daftar untuk Supabase Authentication.

   PENTING:
   - TIADA sesi dicipta di sini.
   - TIADA akaun palsu, TIADA token hardcoded, TIADA localStorage.
   - Hanya pengesahan format input yang dijalankan.
   - Apabila Supabase dikonfigurasi, gantikan blok `notConnected()`
     dengan panggilan sebenar ke Supabase Auth.
   ============================================================ */
(function () {
  "use strict";

  var UI = window.BloomifyUI;
  if (!UI) return;

  var notice = document.getElementById("authNotice");
  var noticeText = document.getElementById("authNoticeText");

  function notConnected() {
    if (!notice || !noticeText) return;
    noticeText.textContent =
      "Format input sah. Supabase Authentication belum dikonfigurasikan, jadi tiada " +
      "akaun disahkan dan tiada sesi dicipta. Tiada data dihantar ke mana-mana pelayan.";
    notice.hidden = false;
    notice.scrollIntoView({ block: "nearest", behavior: UI.reduceMotion ? "auto" : "smooth" });
    UI.toast("Belum disambung", "Borang sah, tetapi Supabase Auth belum dikonfigurasikan.", "notice");
  }

  /* Tunjuk / sembunyi kata laluan */
  UI.$$("[data-toggle-password]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("data-toggle-password"));
      if (!input) return;
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Sembunyi" : "Tunjuk";
      btn.setAttribute("aria-pressed", String(show));
    });
  });

  var login = document.getElementById("loginForm");
  if (login) {
    login.addEventListener("submit", function (e) {
      e.preventDefault();
      if (notice) notice.hidden = true;
      var ok = UI.validate(login, {
        email: { required: true, type: "email", label: "E-mel" },
        password: { required: true, min: 8, label: "Kata laluan" }
      });
      if (!ok) return;
      notConnected();
    });
  }

  var register = document.getElementById("registerForm");
  if (register) {
    register.addEventListener("submit", function (e) {
      e.preventDefault();
      if (notice) notice.hidden = true;
      var ok = UI.validate(register, {
        name: { required: true, min: 2, label: "Nama" },
        email: { required: true, type: "email", label: "E-mel" },
        phone: { required: true, type: "phone", label: "Nombor telefon" },
        password: { required: true, min: 8, label: "Kata laluan" },
        confirm: { required: true, match: "password", label: "Pengesahan kata laluan" },
        terms: { required: true, checked: true, label: "Persetujuan terma diperlukan." }
      });
      if (!ok) return;
      notConnected();
    });
  }
})();
