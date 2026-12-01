/* ============================================================
   Bloomify AI — page-seller-login.js
   Log masuk penjual sebenar: Supabase Auth + peranan + MFA TOTP.

   Nota: semakan peranan di sini adalah UX. Kebenaran sebenar
   mesti disahkan server-side (n8n WF01/RLS), bukan di pelayar.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var form = document.getElementById("sellerLoginForm");
  var notice = document.getElementById("sellerNotice");
  var text = document.getElementById("sellerNoticeText");
  var totpField = document.getElementById("totpField");
  var submitting = false;

  function say(msg, tone) {
    if (!notice || !text) return;
    notice.className = "alert alert--" + (tone || "warn");
    text.textContent = msg;
    notice.hidden = false;
  }

  UI.$$("[data-toggle-password]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("data-toggle-password"));
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Sembunyi" : "Tunjuk";
      btn.setAttribute("aria-pressed", String(show));
    });
  });

  var MESSAGES = {
    email_not_confirmed: "E-mel anda belum disahkan. Sahkan dahulu sebelum log masuk.",
    invalid_credentials: "E-mel atau kata laluan tidak betul.",
    invalid_login_credentials: "E-mel atau kata laluan tidak betul.",
    too_many_requests: "Terlalu banyak percubaan. Tunggu sebentar."
  };

  function human(err, fallback) {
    if (!err) return fallback;
    if (err.code && MESSAGES[err.code]) return MESSAGES[err.code];
    var m = err.message || "";
    if (/not confirmed/i.test(m)) return MESSAGES.email_not_confirmed;
    if (/invalid login credentials/i.test(m)) return MESSAGES.invalid_credentials;
    if (/rate limit|too many/i.test(m)) return MESSAGES.too_many_requests;
    return m || fallback;
  }

  function waitAuth() {
    return new Promise(function (res) {
      if (window.BloomifyAuth) return res(window.BloomifyAuth);
      window.addEventListener("bloomify:auth-ready", function () { res(window.BloomifyAuth); }, { once: true });
      setTimeout(function () { res(window.BloomifyAuth || null); }, 5000);
    });
  }

  waitAuth().then(function (auth) {
    if (!auth || !auth.configured) {
      say("Supabase belum dikonfigurasikan. Log masuk penjual tidak tersedia.", "warn");
      return;
    }

    /* Jika sudah ada sesi penjual yang sah, terus masuk */
    auth.requireSeller().then(function (r) {
      if (r.ok) location.replace("/seller/dashboard.html");
      else if (r.reason === "mfa_required") totpField.hidden = false;
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitting) return;

      var ok = UI.validate(form, {
        email: { required: true, type: "email", label: "E-mel" },
        password: { required: true, min: 8, label: "Kata laluan" }
      });

      var totp = form.elements.totp;
      var totpErr = totp.closest(".field").querySelector(".field__error");
      if (!totpField.hidden && totp.value && !/^[0-9]{6}$/.test(totp.value.trim())) {
        totpErr.textContent = "Kod MFA mesti 6 digit.";
        totpErr.hidden = false;
        ok = false;
      } else {
        totpErr.hidden = true;
      }
      if (!ok) return;

      if (notice) notice.hidden = true;
      submitting = true;
      var btn = form.querySelector('button[type="submit"]');
      UI.setBusy(btn, true, "Mengesahkan…");

      auth.signIn({
        email: form.elements.email.value.trim(),
        password: form.elements.password.value
      }).then(function (res) {
        if (!res.ok) {
          UI.setBusy(btn, false); submitting = false;
          say(human({ code: res.code, message: res.error }, "Log masuk gagal."));
          return;
        }
        return auth.requireSeller().then(function (r) {
          if (r.ok) { location.replace("/seller/dashboard.html"); return; }

          if (r.reason === "not_seller") {
            auth.signOut();
            UI.setBusy(btn, false); submitting = false;
            say("Akaun ini tidak mempunyai akses penjual. Hubungi pemilik kedai.", "danger");
            return;
          }

          if (r.reason === "mfa_required") {
            if (!totp.value) {
              totpField.hidden = false;
              UI.setBusy(btn, false); submitting = false;
              say("Masukkan kod 6 digit daripada aplikasi pengesah anda.");
              totp.focus();
              return;
            }
            return auth.verifyMfa(totp.value).then(function (m) {
              if (!m.ok) {
                UI.setBusy(btn, false); submitting = false;
                say(m.reason === "no_factor"
                  ? "Akaun ini belum mendaftar MFA. Daftarkan TOTP dahulu di Supabase."
                  : "Kod MFA tidak sah. Cuba lagi.");
                return;
              }
              return auth.requireSeller().then(function (r2) {
                UI.setBusy(btn, false); submitting = false;
                if (r2.ok) location.replace("/seller/dashboard.html");
                else say("MFA lulus tetapi sesi tidak mencapai AAL2. Cuba semula.", "danger");
              });
            });
          }

          UI.setBusy(btn, false); submitting = false;
          say("Sesi tidak sah. Cuba log masuk semula.", "danger");
        });
      }).catch(function () {
        UI.setBusy(btn, false); submitting = false;
        say("Ralat rangkaian. Semak sambungan anda.", "danger");
      });
    });
  });
})();
