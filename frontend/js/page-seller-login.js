/* ============================================================
   Bloomify AI — page-seller-login.js
   Log masuk penjual: Supabase Auth + peranan + MFA TOTP.
   Termasuk pendaftaran pengesah (enrollment) jika belum ada.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var form = document.getElementById("sellerLoginForm");
  var notice = document.getElementById("sellerNotice");
  var text = document.getElementById("sellerNoticeText");
  var totpField = document.getElementById("totpField");
  var enrollPanel = document.getElementById("mfaEnroll");
  var qrBox = document.getElementById("mfaQr");
  var secretEl = document.getElementById("mfaSecret");
  var enrollCode = document.getElementById("enrollCode");
  var enrollBtn = document.getElementById("enrollConfirm");
  var submitting = false;
  var pendingFactorId = null;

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
      window.addEventListener("bloomify:auth-ready", function () {
        res(window.BloomifyAuth || null);
      }, { once: true });
      setTimeout(function () { res(window.BloomifyAuth || null); }, 5000);
    });
  }

  function goDashboard() { location.replace("/seller/dashboard.html"); }

  /* Tunjuk panel pendaftaran hanya jika tiada faktor disahkan */
  function offerEnrollment(auth) {
    auth.listVerifiedTotp().then(function (list) {
      if (list && list.length) { enrollPanel.hidden = true; return; }
      enrollPanel.hidden = false;
    });
  }

  function startEnrollment(auth) {
    enrollBtn.disabled = true;
    UI.setBusy(enrollBtn, true, "Menjana…");

    /* Bersihkan faktor separuh siap sebelum mendaftar semula */
    auth.listMfaFactors().then(function (res) {
      var stale = (res && res.factors && (res.factors.totp || []))
        .filter(function (f) { return f.status !== "verified"; });
      return Promise.all(stale.map(function (f) { return auth.unenrollMfa(f.id); }));
    }).then(function () {
      return auth.enrollTotp();
    }).then(function (res) {
      UI.setBusy(enrollBtn, false);
      enrollBtn.disabled = false;
      if (!res.ok) {
        say("Pendaftaran MFA gagal: " + (res.error || "ralat tidak diketahui"), "danger");
        return;
      }
      pendingFactorId = res.factorId;
      qrBox.innerHTML = "";
      var img = document.createElement("img");
      img.src = res.qr;
      img.alt = "Kod QR untuk pengesah MFA";
      img.width = 180;
      img.height = 180;
      qrBox.appendChild(img);
      secretEl.textContent = res.secret;
      enrollCode.focus();
      say("Imbas kod QR, kemudian masukkan kod 6 digit untuk mengaktifkan MFA.");
    }).catch(function () {
      UI.setBusy(enrollBtn, false);
      enrollBtn.disabled = false;
      say("Ralat rangkaian semasa mendaftar MFA.", "danger");
    });
  }

  waitAuth().then(function (auth) {
    if (!auth || !auth.configured) {
      say("Supabase belum dikonfigurasikan. Log masuk penjual tidak tersedia.", "warn");
      return;
    }

    var reason = new URLSearchParams(location.search).get("reason");

    /* Jika sudah ada sesi penjual yang sah, terus masuk */
    auth.requireSeller().then(function (r) {
      if (r.ok) { goDashboard(); return; }
      if (r.reason === "mfa_required") {
        totpField.hidden = false;
        offerEnrollment(auth);
        if (reason === "mfa_required") {
          say("Sesi anda belum mencapai MFA. Masukkan kod 6 digit atau daftar pengesah.");
        }
      }
    });

    enrollBtn.addEventListener("click", function () {
      if (!pendingFactorId) { startEnrollment(auth); return; }

      var code = (enrollCode.value || "").trim();
      var err = enrollCode.closest(".field").querySelector(".field__error");
      if (!/^[0-9]{6}$/.test(code)) {
        err.textContent = "Masukkan 6 digit.";
        err.hidden = false;
        enrollCode.focus();
        return;
      }
      err.hidden = true;

      UI.setBusy(enrollBtn, true, "Mengesahkan…");
      auth.verifyMfa(code, pendingFactorId).then(function (m) {
        if (!m.ok) {
          UI.setBusy(enrollBtn, false);
          say("Kod tidak sah. Pastikan jam peranti anda tepat, kemudian cuba lagi.", "danger");
          return;
        }
        return auth.requireSeller().then(function (r2) {
          UI.setBusy(enrollBtn, false);
          if (r2.ok) { goDashboard(); return; }
          say("MFA lulus tetapi sesi belum aal2. Cuba log masuk semula.", "danger");
        });
      }).catch(function () {
        UI.setBusy(enrollBtn, false);
        say("Ralat rangkaian semasa mengesahkan MFA.", "danger");
      });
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
          if (r.ok) { goDashboard(); return; }

          if (r.reason === "not_seller") {
            auth.signOut();
            UI.setBusy(btn, false); submitting = false;
            say("Akaun ini tidak mempunyai akses penjual. Hubungi pemilik kedai.", "danger");
            return;
          }

          if (r.reason === "mfa_required") {
            totpField.hidden = false;
            offerEnrollment(auth);

            if (!totp.value) {
              UI.setBusy(btn, false); submitting = false;
              say("Kata laluan betul. Masukkan kod 6 digit, atau daftar pengesah jika belum ada.");
              totp.focus();
              return;
            }
            return auth.verifyMfa(totp.value).then(function (m) {
              if (!m.ok) {
                UI.setBusy(btn, false); submitting = false;
                say(m.reason === "no_factor"
                  ? "Akaun ini belum mendaftar MFA. Klik ‘Sahkan & aktifkan’ di bawah untuk mendaftar."
                  : "Kod MFA tidak sah. Cuba lagi.");
                return;
              }
              return auth.requireSeller().then(function (r2) {
                UI.setBusy(btn, false); submitting = false;
                if (r2.ok) goDashboard();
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
