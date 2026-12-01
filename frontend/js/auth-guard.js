/* ============================================================
   Bloomify AI — auth-guard.js
   ------------------------------------------------------------
   Penjaga halaman (UX sahaja):

     <body data-require-auth>          sesi diperlukan
     <body data-require-seller>        peranan seller + aal2

   Jika Supabase belum dikonfigurasi, halaman TIDAK disekat —
   sebaliknya satu sepanduk "mod pratonton" dipaparkan.
   Ini mengelak penyekatan palsu dalam prototaip.

   PENTING: ini bukan kawalan keselamatan. Setiap endpoint
   mesti mengesahkan token & peranan di server.
   ============================================================ */
(function () {
  "use strict";

  var body = document.body;
  var needAuth = body.hasAttribute("data-require-auth");
  var needSeller = body.hasAttribute("data-require-seller");
  if (!needAuth && !needSeller) return;

  function banner(text, tone) {
    var el = document.createElement("div");
    el.className = "alert alert--" + (tone || "info") + " guard-banner";
    el.style.cssText = "margin:0 0 1rem;position:relative;z-index:2";
    el.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<circle cx="8" cy="8" r="6.4" stroke="currentColor" stroke-width="1.3"/>' +
      '<path d="M8 7.2v4M8 4.9v.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      "<span></span>";
    el.querySelector("span").textContent = text;
    var main = document.getElementById("main") || document.querySelector("main");
    if (main && main.firstElementChild) main.insertBefore(el, main.firstElementChild);
    else if (main) main.appendChild(el);
  }

  function waitForAuth() {
    return new Promise(function (resolve) {
      if (window.BloomifyAuth) return resolve(window.BloomifyAuth);
      window.addEventListener("bloomify:auth-ready", function () { resolve(window.BloomifyAuth); }, { once: true });
      setTimeout(function () { resolve(window.BloomifyAuth || null); }, 4000);
    });
  }

  waitForAuth().then(function (auth) {
    if (!auth || !auth.configured) {
      banner("Mod pratonton: Supabase Authentication belum dikonfigurasikan. Halaman ini dipaparkan tanpa sesi sebenar — tiada data pelanggan disimpan.");
      return;
    }

    auth.getSession().then(function (session) {
      if (!session) {
        var next = encodeURIComponent(location.pathname + location.search);
        location.replace("/customer/login.html?next=" + next);
        return;
      }
      if (needSeller) {
        auth.requireSeller().then(function (res) {
          if (!res.ok) {
            banner("Akaun ini tidak mempunyai peranan penjual atau MFA (AAL2). Akses sebenar disekat oleh server.", "warn");
          }
        });
      }
    });
  });
})();
