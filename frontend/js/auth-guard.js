/* ============================================================
   Bloomify AI — auth-guard.js
   Melindungi halaman akaun mengikut PERANAN sebenar Supabase.
   Peranan dibaca daripada app_metadata (JWT), bukan localStorage.
   ============================================================ */
(function () {
  "use strict";

  var body = document.body;
  var required = body.getAttribute("data-role") || "customer";

  function go(url) { location.replace(url); }

  function start() {
    var auth = window.BloomifyAuth;
    if (!auth || !auth.configured) { go("/customer/login.html"); return; }

    auth.getSession().then(function (session) {
      if (!session) {
        go("/customer/login.html?next=" + encodeURIComponent(location.pathname));
        return;
      }

      var role = auth.roleOf(session.user);       // app_metadata.role
      var aal = auth.assuranceOf(session);

      /* Penjual tidak boleh masuk halaman akaun pelanggan */
      if (required === "customer" && role === "seller") {
        go(aal === "aal2" ? "/seller/dashboard.html" : "/seller/login.html?reason=mfa_required");
        return;
      }
      /* Pelanggan tidak boleh masuk halaman penjual */
      if (required === "seller" && role !== "seller") {
        go("/customer/katalog.html");
        return;
      }

      body.setAttribute("data-auth", "1");
      body.setAttribute("data-auth-role", role || "customer");
      window.dispatchEvent(new CustomEvent("bloomify:guard-ok", { detail: { session: session, role: role, aal: aal } }));
    });
  }

  if (window.BloomifyAuth) start();
  else {
    window.addEventListener("bloomify:auth-ready", start, { once: true });
    setTimeout(function () { if (!window.BloomifyAuth) go("/customer/login.html"); }, 5000);
  }
})();
