/* ============================================================
   Bloomify AI — nav-auth.js
   Mengemas kini bar navigasi mengikut sesi Supabase sebenar.
   ============================================================ */
(function () {
  "use strict";

  function initials(user) {
    var n = (user.user_metadata && user.user_metadata.full_name) || user.email || "?";
    return n.trim().charAt(0).toUpperCase();
  }

  function displayName(user) {
    return (user.user_metadata && user.user_metadata.full_name) || user.email || "Akaun saya";
  }

  function build(auth, session) {
    var user = session.user;
    var role = auth.roleOf(user);
    var isSeller = role === "seller";

    /* Ganti pautan log masuk / daftar */
    var loginLinks = [].slice.call(document.querySelectorAll('a[href*="login.html"], a[href*="register.html"]'));
    if (!loginLinks.length) return;

    var anchor = loginLinks[0].parentElement;
    loginLinks.forEach(function (a) {
      if (!a.closest("#navAccount")) a.style.display = "none";
    });

    var wrap = document.createElement("div");
    wrap.id = "navAccount";
    wrap.className = "nav-account";
    wrap.style.cssText = "position:relative;display:inline-flex;align-items:center;gap:.5rem";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-account__btn";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-haspopup", "true");
    btn.style.cssText = "display:inline-flex;align-items:center;gap:.5rem;background:var(--lav-100);" +
      "color:var(--plum);border:1px solid var(--lav-200);border-radius:999px;padding:.4rem .8rem;" +
      "font:inherit;font-size:.85rem;cursor:pointer";
    btn.innerHTML = '<span aria-hidden="true" style="display:grid;place-items:center;width:1.6rem;height:1.6rem;' +
      'border-radius:50%;background:var(--plum);color:var(--cream);font-size:.75rem">' + initials(user) +
      '</span><span>' + displayName(user).split("@")[0] + "</span>";

    var menu = document.createElement("div");
    menu.hidden = true;
    menu.style.cssText = "position:absolute;top:calc(100% + .5rem);right:0;min-width:12rem;background:var(--cream);" +
      "border:1px solid var(--lav-200);border-radius:14px;box-shadow:0 12px 30px rgba(64,56,76,.16);padding:.4rem;z-index:60";
    menu.innerHTML =
      '<p style="margin:.3rem .6rem .5rem;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--text-faint)">' +
      (isSeller ? "Penjual" : "Pelanggan") + "</p>" +
      (isSeller
        ? '<a href="/seller/dashboard.html" style="display:block;padding:.5rem .6rem;border-radius:9px;text-decoration:none;color:var(--plum)">Dashboard Penjual</a>'
        : '<a href="/customer/profil.html" style="display:block;padding:.5rem .6rem;border-radius:9px;text-decoration:none;color:var(--plum)">Profil saya</a>' +
          '<a href="/customer/sejarah.html" style="display:block;padding:.5rem .6rem;border-radius:9px;text-decoration:none;color:var(--plum)">Pesanan saya</a>') +
      '<button type="button" data-logout style="display:block;width:100%;text-align:left;padding:.5rem .6rem;' +
      'border-radius:9px;border:0;background:none;color:#a33;font:inherit;cursor:pointer">Log keluar</button>';

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    anchor.appendChild(wrap);

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
      btn.setAttribute("aria-expanded", String(!menu.hidden));
    });
    document.addEventListener("click", function () { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu.hidden = true; });

    menu.querySelector("[data-logout]").addEventListener("click", function () {
      auth.signOut().then(function () { location.assign("/"); });
    });
  }

  function init() {
    var auth = window.BloomifyAuth;
    if (!auth || !auth.configured) return;
    auth.getSession().then(function (s) { if (s) build(auth, s); });
  }

  if (window.BloomifyAuth) init();
  else window.addEventListener("bloomify:auth-ready", init, { once: true });
})();
