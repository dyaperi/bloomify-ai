/* ============================================================
   Bloomify AI — seller-guard.js
   Dashboard penjual hanya dibuka untuk role=seller + aal2.

   Ini UX, bukan keselamatan muktamad: setiap endpoint n8n mesti
   menyemak token dan peranan sekali lagi di server.
   ============================================================ */
(function () {
  "use strict";

  function redirect(reason) {
    var url = "/seller/login.html";
    if (reason) url += "?reason=" + encodeURIComponent(reason);
    location.replace(url);
  }

  function start() {
    var auth = window.BloomifyAuth;
    if (!auth || !auth.configured) {
      /* Supabase tidak dikonfigurasi — jangan buka dashboard */
      redirect("not_configured");
      return;
    }
    auth.requireSeller().then(function (r) {
      if (r.ok) {
        document.documentElement.setAttribute("data-seller-ok", "1");
        window.dispatchEvent(new CustomEvent("bloomify:seller-ready", { detail: r }));
        return;
      }
      redirect(r.reason || "denied");
    }).catch(function () { redirect("error"); });
  }

  if (window.BloomifyAuth) {
    start();
  } else {
    window.addEventListener("bloomify:auth-ready", start, { once: true });
    setTimeout(function () { if (!window.BloomifyAuth) redirect("no_auth"); }, 5000);
  }
})();
