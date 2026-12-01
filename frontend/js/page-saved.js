/* ============================================================
   Bloomify AI — page-saved.js
   Senarai reka bentuk demo yang disimpan pada peranti ini.
   ============================================================ */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.BloomifySaved) return;
  var UI = window.BloomifyUI;

  function rm(sen) {
    if (UI && UI.formatRM) return UI.formatRM(sen);
    return "RM " + (sen / 100).toFixed(2);
  }

  function render(userId) {
    var items = window.BloomifySaved.list(userId);
    var host = document.getElementById("savedDesigns");
    if (!host) {
      host = document.createElement("section");
      host.id = "savedDesigns";
      host.className = "section";
      host.style.cssText = "padding-block:var(--space-lg)";
      main.insertBefore(host, main.firstElementChild);
    }

    if (!items.length) {
      host.innerHTML =
        '<div class="container" style="max-width:52rem">' +
        '<p class="eyebrow">DATA DEMO TEMPATAN</p>' +
        '<h2 style="font-family:var(--font-display);margin:.4rem 0 .6rem">Belum ada reka bentuk disimpan</h2>' +
        '<p style="color:var(--text-soft);max-width:44ch">Buka <a href="/customer/studio.html" ' +
        'style="text-decoration:underline">Studio Bouquet</a>, pilih bunga, kemudian klik ' +
        '<strong>Simpan reka bentuk</strong>. Simpanan kekal pada peranti ini sahaja.</p></div>';
      return;
    }

    host.innerHTML =
      '<div class="container" style="max-width:52rem">' +
      '<p class="eyebrow">DATA DEMO TEMPATAN</p>' +
      '<h2 style="font-family:var(--font-display);margin:.4rem 0 1rem">Reka bentuk saya (' + items.length + ')</h2>' +
      '<ul style="list-style:none;padding:0;margin:0;display:grid;gap:.8rem">' +
      items.map(function (d) {
        return '<li style="border:1px solid var(--lav-200);border-radius:14px;padding:.9rem 1rem;background:var(--cream)">' +
          '<p style="margin:0 0 .25rem;font-weight:600;color:var(--plum)">' +
          (d.occasion || "Bouquet") + " · " + (d.palette || "lavender") + " · saiz " + (d.size || "M") + "</p>" +
          '<p style="margin:0;font-size:.85rem;color:var(--text-soft)">' + (d.flowers || "-") + "</p>" +
          '<p style="margin:.4rem 0 0;font-size:.85rem;color:var(--plum)">' + rm(d.totalSen || 0) +
          ' <span style="color:var(--text-faint)">· ' + new Date(d.at).toLocaleString("ms-MY") + "</span></p></li>";
      }).join("") + "</ul>" +
      '<p style="margin-top:.9rem;font-size:.78rem;color:var(--text-faint)">Disimpan pada pelayar ini sahaja — ' +
      'bukan dalam pangkalan data.</p></div>';
  }

  function start() {
    var auth = window.BloomifyAuth;
    if (!auth) return;
    auth.getSession().then(function (s) {
      if (!s) { render("anonymous"); return; }
      render(s.user.id);   // diasingkan ikut user id
    });
  }

  if (window.BloomifyAuth) start();
  else window.addEventListener("bloomify:auth-ready", start, { once: true });
})();
