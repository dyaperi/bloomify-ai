/* ============================================================
   Bloomify AI — page-auth.js
   ------------------------------------------------------------
   Log masuk, daftar, reset kata laluan — Supabase Auth sebenar.

   Jika Supabase belum dikonfigurasi, borang kekal dalam mod
   pratonton (pengesahan format sahaja) dan memaklumkan pengguna.
   ============================================================ */
(function () {
  "use strict";

  var UI = window.BloomifyUI;
  if (!UI) return;

  var notice = document.getElementById("authNotice");
  var noticeText = document.getElementById("authNoticeText");

  function showNotice(message, tone) {
    if (!notice || !noticeText) return;
    notice.className = "alert alert--" + (tone || "warn");
    noticeText.textContent = message;
    notice.hidden = false;
    notice.scrollIntoView({ block: "nearest", behavior: UI.reduceMotion ? "auto" : "smooth" });
  }

  function hideNotice() { if (notice) notice.hidden = true; }

  /* Peta kod ralat Supabase -> mesej Bahasa Melayu */
  var MESSAGES = {
    email_not_confirmed: "E-mel anda belum disahkan. Buka pautan pengesahan dalam e-mel, kemudian log masuk semula.",
    invalid_credentials: "E-mel atau kata laluan tidak betul.",
    invalid_login_credentials: "E-mel atau kata laluan tidak betul.",
    user_already_exists: "Akaun dengan e-mel ini sudah wujud. Cuba log masuk.",
    user_already_registered: "Akaun dengan e-mel ini sudah wujud. Cuba log masuk.",
    weak_password: "Kata laluan terlalu lemah. Gunakan sekurang-kurangnya 8 aksara.",
    email_address_invalid: "Alamat e-mel tidak diterima. Gunakan e-mel sebenar.",
    over_email_send_rate_limit: "Terlalu banyak e-mel dihantar. Cuba lagi selepas beberapa minit.",
    anonymous_provider_disabled: "Log masuk tetamu belum diaktifkan pada projek Supabase.",
    provider_disabled: "Provider ini belum diaktifkan dalam Supabase."
  };

  /* Sebahagian ralat Supabase tidak membawa kod — padankan mesej. */
  var PATTERNS = [
    [/rate limit/i, "Terlalu banyak e-mel dihantar. Cuba lagi selepas beberapa minit."],
    [/already registered|already exists|user already/i, "Akaun dengan e-mel ini sudah wujud. Cuba log masuk."],
    [/invalid login credentials/i, "E-mel atau kata laluan tidak betul."],
    [/email not confirmed/i, MESSAGES.email_not_confirmed],
    [/invalid email|email address .* invalid/i, "Alamat e-mel tidak diterima. Gunakan e-mel sebenar."],
    [/password should be|weak password/i, "Kata laluan terlalu lemah. Gunakan sekurang-kurangnya 8 aksara."],
    [/anonymous.*disabled|anonymous_provider_disabled/i, MESSAGES.anonymous_provider_disabled],
    [/provider is not enabled|unsupported provider/i, "Provider ini belum diaktifkan dalam Supabase."]
  ];

  function humanError(err, fallback) {
    if (!err) return fallback;
    var code = err.code || err.error_code || "";
    if (code && MESSAGES[code]) return MESSAGES[code];
    var msg = err.message || "";
    for (var i = 0; i < PATTERNS.length; i++) {
      if (PATTERNS[i][0].test(msg)) return PATTERNS[i][1];
    }
    return msg || fallback;
  }

  function waitForAuth() {
    return new Promise(function (resolve) {
      if (window.BloomifyAuth) return resolve(window.BloomifyAuth);
      window.addEventListener("bloomify:auth-ready", function () { resolve(window.BloomifyAuth); }, { once: true });
      setTimeout(function () { resolve(window.BloomifyAuth || null); }, 5000);
    });
  }

  function nextUrl() {
    var next = new URLSearchParams(location.search).get("next");
    if (next && next.indexOf("/") === 0 && next.indexOf("//") !== 0) return next;
    return "/customer/reka-saya.html";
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

  var toggleReset = document.getElementById("toggleReset");
  var resetFormEl = document.getElementById("resetForm");
  if (toggleReset && resetFormEl) {
    toggleReset.addEventListener("click", function () {
      resetFormEl.hidden = !resetFormEl.hidden;
      if (!resetFormEl.hidden) {
        var f = resetFormEl.querySelector("input");
        if (f) f.focus();
      }
    });
  }

  /* Banner daripada URL (?verified=1 / ?reset=1) */
  var params = new URLSearchParams(location.search);
  if (params.get("verified") === "1") {
    showNotice("E-mel disahkan. Anda boleh log masuk sekarang.", "success");
  } else if (params.get("reset") === "1") {
    showNotice("Pautan reset dibuka. Tetapkan kata laluan baharu di bawah.", "info");
  }

  waitForAuth().then(function (auth) {
    if (!auth || !auth.configured) {
      /* Mod pratonton — tiada panggilan dibuat */
      bindPreview();
      return;
    }
    bindReal(auth);
  });

  /* ---------- Mod pratonton (Supabase tidak dikonfigurasi) ---------- */
  function bindPreview() {
    var login = document.getElementById("loginForm");
    if (login) {
      login.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!UI.validate(login, { email: { required: true, type: "email", label: "E-mel" },
                                  password: { required: true, min: 8, label: "Kata laluan" } })) return;
        showNotice("Format sah. Supabase belum dikonfigurasikan — tiada sesi dicipta dan tiada data dihantar.");
      });
    }
    var reg = document.getElementById("registerForm");
    if (reg) {
      reg.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!UI.validate(reg, {
          name: { required: true, min: 2, label: "Nama" },
          email: { required: true, type: "email", label: "E-mel" },
          phone: { required: true, type: "phone", label: "Nombor telefon" },
          password: { required: true, min: 8, label: "Kata laluan" },
          confirm: { required: true, match: "password", label: "Pengesahan kata laluan" },
          terms: { required: true, checked: true, label: "Persetujuan terma diperlukan." }
        })) return;
        showNotice("Format sah. Supabase belum dikonfigurasikan — tiada akaun dicipta.");
      });
    }
  }

  /* ---------- Mod sebenar ---------- */
  function bindReal(auth) {
    var login = document.getElementById("loginForm");
    if (login) {
      login.addEventListener("submit", function (e) {
        e.preventDefault();
        hideNotice();
        var ok = UI.validate(login, {
          email: { required: true, type: "email", label: "E-mel" },
          password: { required: true, min: 8, label: "Kata laluan" }
        });
        if (!ok) return;

        var btn = document.getElementById("loginSubmit");
        UI.setBusy(btn, true, "Mengesahkan…");

        auth.signIn({ email: login.elements.email.value.trim(), password: login.elements.password.value })
          .then(function (res) {
            UI.setBusy(btn, false);
            if (!res.ok) {
              showNotice(humanError({ code: res.code || res.reason, message: res.error }, "Log masuk gagal."));
              return;
            }
            var role = auth.roleOf(res.user || (auth.getSession && {}));
            auth.getSession().then(function (sn) {
              var r = sn ? auth.roleOf(sn.user) : "customer";
              location.assign(r === "seller" ? "/seller/dashboard.html" : nextUrl());
            });
          })
          .catch(function () {
            UI.setBusy(btn, false);
            showNotice("Ralat rangkaian. Semak sambungan anda dan cuba lagi.");
          });
      });
    }

    var reg = document.getElementById("registerForm");
    if (reg) {
      reg.addEventListener("submit", function (e) {
        e.preventDefault();
        hideNotice();
        var ok = UI.validate(reg, {
          name: { required: true, min: 2, label: "Nama" },
          email: { required: true, type: "email", label: "E-mel" },
          phone: { required: true, type: "phone", label: "Nombor telefon" },
          password: { required: true, min: 8, label: "Kata laluan" },
          confirm: { required: true, match: "password", label: "Pengesahan kata laluan" },
          terms: { required: true, checked: true, label: "Persetujuan terma diperlukan." }
        });
        if (!ok) return;

        var btn = document.getElementById("registerSubmit");
        UI.setBusy(btn, true, "Mencipta akaun…");

        auth.signUp({
          email: reg.elements.email.value.trim(),
          password: reg.elements.password.value,
          name: reg.elements.name.value.trim(),
          phone: reg.elements.phone.value.trim(),
          whatsappConsent: reg.elements.whatsapp.checked
        }).then(function (res) {
          UI.setBusy(btn, false);
          if (!res.ok) {
            showNotice(humanError({ code: res.code || res.reason, message: res.error }, "Pendaftaran gagal."));
            return;
          }
          var email = reg.elements.email.value.trim();
          reg.hidden = true;
          var done = document.getElementById("registerDone");
          if (done) {
            done.hidden = false;
            var slot = done.querySelector("[data-email]");
            if (slot) slot.textContent = email;
            done.scrollIntoView({ block: "center", behavior: UI.reduceMotion ? "auto" : "smooth" });
          }
        }).catch(function () {
          UI.setBusy(btn, false);
          showNotice("Ralat rangkaian. Cuba lagi.");
        });
      });
    }

    /* Reset kata laluan */
    var resetForm = document.getElementById("resetForm");
    if (resetForm) {
      resetForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = UI.validate(resetForm, { email: { required: true, type: "email", label: "E-mel" } });
        if (!ok) return;
        var btn = document.getElementById("resetSubmit");
        UI.setBusy(btn, true, "Menghantar…");
        auth.requestPasswordReset(resetForm.elements.email.value.trim()).then(function (res) {
          UI.setBusy(btn, false);
          showNotice(res.ok
            ? "Pautan reset dihantar. Semak peti masuk e-mel anda."
            : humanError({ code: res.code || res.reason, message: res.error }, "Gagal menghantar pautan."),
            res.ok ? "success" : "warn");
        });
      });
    }

    /* Tetapkan kata laluan baharu (selepas kembali dari e-mel) */
    var newPw = document.getElementById("newPasswordForm");
    if (newPw) {
      auth.getSession().then(function (session) {
        var show = params.get("reset") === "1" && session;
        newPw.hidden = !show;
        if (!show) return;
        newPw.addEventListener("submit", function (e) {
          e.preventDefault();
          if (!UI.validate(newPw, {
            password: { required: true, min: 8, label: "Kata laluan baharu" },
            confirm: { required: true, match: "password", label: "Pengesahan kata laluan" }
          })) return;
          var btn = newPw.querySelector("button[type=submit]");
          UI.setBusy(btn, true, "Menyimpan…");
          auth.updatePassword(newPw.elements.password.value).then(function (res) {
            UI.setBusy(btn, false);
            showNotice(res.ok ? "Kata laluan dikemas kini. Anda boleh log masuk." : "Gagal mengemas kini kata laluan.",
              res.ok ? "success" : "warn");
          });
        });
      });
    }

    /* Google — hanya jika provider benar-benar diaktifkan */
    var google = document.getElementById("googleBtn");
    if (google) {
      google.removeAttribute("data-notice");
      google.setAttribute("aria-disabled", "true");
      auth.providers().then(function (p) {
        var on = Boolean(p && p.google);
        if (!on) {
          google.setAttribute("aria-disabled", "true");
          google.classList.add("is-disabled");
          google.textContent = "Google — belum diaktifkan";
        } else {
          google.removeAttribute("aria-disabled");
          google.classList.remove("is-disabled");
        }
      });
      google.addEventListener("click", function (e) {
        e.preventDefault();
        auth.providers().then(function (p) {
          if (!p || !p.google) {
            showNotice("Log masuk Google belum diaktifkan pada projek Supabase. Gunakan e-mel dan kata laluan.");
            return;
          }
          auth.signInWithGoogle().then(function (res) {
            if (!res.ok) showNotice(humanError(res, "Log masuk Google gagal."));
          });
        });
      });
    }
  }
})();
