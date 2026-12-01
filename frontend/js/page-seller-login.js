/* ============================================================
   Bloomify AI — page-seller-login.js
   TIADA pengesahan sebenar. Hanya pengesahan format.
   Peranan seller tidak boleh dipercayai dari pelayar.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  UI.$$("[data-toggle-password]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("data-toggle-password"));
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Sembunyi" : "Tunjuk";
      btn.setAttribute("aria-pressed", String(show));
    });
  });

  var form = document.getElementById("sellerLoginForm");
  var notice = document.getElementById("sellerNotice");
  var text = document.getElementById("sellerNoticeText");

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var ok = UI.validate(form, {
      email: { required: true, type: "email", label: "E-mel" },
      password: { required: true, min: 8, label: "Kata laluan" }
    });

    var totp = form.elements.totp;
    var totpErr = totp.closest(".field").querySelector(".field__error");
    if (totp.value && !/^[0-9]{6}$/.test(totp.value.trim())) {
      totpErr.textContent = "Kod MFA mesti 6 digit.";
      totpErr.hidden = false;
      if (ok) totp.focus();
      ok = false;
    } else {
      totpErr.hidden = true;
    }

    if (!ok) return;
    if (notice) notice.hidden = true;

    if (text) {
      text.textContent =
        "Format sah. Supabase Auth dan semakan peranan server-side belum dikonfigurasikan — " +
        "tiada sesi dicipta dan dashboard tidak dibuka.";
    }
    if (notice) notice.hidden = false;

    UI.toast("Belum disambung", "Log masuk penjual memerlukan Supabase Auth + MFA. Tiada sesi dicipta.", "notice");
  });
})();
