/* ============================================================
   Bloomify AI — page-seller-login.js  (MOD DEMO)
   E-mel + kata laluan sahaja. Tiada MFA dalam UI demo.
   MFA ProDUKSI kekal di server (WF01 memerlukan aal2).
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var form = document.getElementById("sellerLoginForm");
  var notice = document.getElementById("sellerNotice");
  var text = document.getElementById("sellerNoticeText");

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

  function waitAuth() {
    return new Promise(function (res) {
      if (window.BloomifyAuth) return res(window.BloomifyAuth);
      window.addEventListener("bloomify:auth-ready", function () { res(window.BloomifyAuth); }, { once: true });
      setTimeout(function () { res(window.BloomifyAuth || null); }, 5000);
    });
  }

  function human(code, msg) {
    if (code === "email_not_confirmed") return "E-mel belum disahkan.";
    if (code === "invalid_credentials" || code === "invalid_login_credentials") return "E-mel atau kata laluan tidak betul.";
    if (code === "too_many_requests") return "Terlalu banyak percubaan. Tunggu sebentar.";
    return msg || "Log masuk gagal.";
  }

  waitAuth().then(function (auth) {
    if (!auth || !auth.configured) { say("Supabase belum dikonfigurasikan.", "warn"); return; }

    /* Sesi penjual sedia ada -> terus masuk dashboard */
    auth.requireSeller().then(function (r) { if (r.ok) location.replace("/seller/dashboard.html"); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = UI.validate(form, {
        email: { required: true, type: "email", label: "E-mel" },
        password: { required: true, min: 8, label: "Kata laluan" }
      });
      if (!ok) return;

      if (notice) notice.hidden = true;
      var btn = form.querySelector('button[type="submit"]');
      UI.setBusy(btn, true, "Mengesahkan…");

      auth.signIn({
        email: form.elements.email.value.trim(),
        password: form.elements.password.value
      }).then(function (res) {
        if (!res.ok) {
          UI.setBusy(btn, false);
          say(human(res.code, res.error));
          return;
        }
        return auth.requireSeller().then(function (r) {
          UI.setBusy(btn, false);
          if (r.ok) { location.replace("/seller/dashboard.html"); return; }
          if (r.reason === "not_seller") {
            auth.signOut();
            say("Akaun ini bukan akaun penjual.", "danger");
            return;
          }
          say("Akaun ini memerlukan MFA. Hanya akaun demo dibenarkan masuk tanpa MFA.", "danger");
        });
      }).catch(function () {
        UI.setBusy(btn, false);
        say("Ralat rangkaian. Cuba lagi.", "danger");
      });
    });
  });
})();
