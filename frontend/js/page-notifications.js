/* ============================================================
   Bloomify AI — page-notifications.js
   Senarai notifikasi contoh + penapis tab.
   TIADA data pelanggan sebenar. TIADA keadaan 'dibaca' disimpan.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var SAMPLE = [
    { id: "n1", kind: "payment", title: "Resit diterima untuk semakan", text: "Florist sedang menyemak transaksi bank anda.", when: "2 jam lalu", unread: true },
    { id: "n2", kind: "order", title: "Sebut harga v1 dihantar", text: "Blush Carnation — Saiz M · RM 196. Menunggu jawapan anda.", when: "Semalam", unread: true },
    { id: "n3", kind: "order", title: "Pesanan dalam penyediaan", text: "Bouquet sedang disediakan untuk pickup.", when: "2 hari lalu", unread: false },
    { id: "n4", kind: "payment", title: "Bayaran disahkan", text: "Pengesahan dibuat oleh florist selepas semakan bank.", when: "5 hari lalu", unread: false }
  ];

  var list = document.getElementById("notifList");
  var empty = document.getElementById("notifEmpty");
  var markBtn = document.getElementById("markRead");
  var current = "all";

  function icon(kind) {
    var path = kind === "payment"
      ? '<rect x="3.5" y="6" width="17" height="12" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 10.5h17" stroke="currentColor" stroke-width="1.4"/>'
      : '<path d="M6 9.5a6 6 0 0112 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13.5 6 9.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 18.5a2 2 0 004 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>';
    return '<span class="notif-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">' + path + "</svg></span>";
  }

  function render() {
    var items = SAMPLE.filter(function (n) { return current === "all" || n.kind === current; });

    list.innerHTML = items.map(function (n) {
      return '<div class="row-item' + (n.unread ? " row-item--unread" : "") + '" data-kind="' + n.kind + '">' +
        icon(n.kind) +
        '<div class="row-item__body">' +
        '<p class="row-item__title">' + n.title + "</p>" +
        '<p class="row-item__meta">' + n.text + "</p>" +
        "</div>" +
        '<p class="row-item__meta">' + n.when + "</p>" +
        "</div>";
    }).join("");

    if (!items.length) {
      list.innerHTML = "";
      empty.hidden = false;
    } else {
      empty.hidden = true;
    }
  }

  UI.$$("[data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      current = btn.getAttribute("data-tab");
      UI.$$("[data-tab]").forEach(function (b) {
        b.setAttribute("aria-selected", String(b === btn));
      });
      render();
    });
  });

  if (markBtn) {
    markBtn.addEventListener("click", function () {
      UI.toast(
        "Tidak disimpan",
        "Menanda dibaca memerlukan akaun dan backend. Perubahan ini hanya untuk pratonton.",
        "notice"
      );
      SAMPLE.forEach(function (n) { n.unread = false; });
      render();
    });
  }

  render();
})();
