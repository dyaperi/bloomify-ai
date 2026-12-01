/* ============================================================
   Bloomify AI — demo-quotation.js
   Sebut harga demo: disimpan dalam localStorage, dikongsi
   antara dashboard penjual dan halaman pelanggan (asal sama).
   SEMUA data ialah DEMO — tiada transaksi sebenar.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "bloomify.quotations.v1";
  var ORD = "bloomify.orders.v1";

  function read(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
  function write(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  function seedOrders() {
    var list = read(ORD, null);
    if (!list) {
      list = [
        { id: "BLM-2026-0141", customer: "Ahmad Faiz", bouquet: "Dusk Bloom", size: "L",
          estimate: 24800, status: "sebut_harga" },
        { id: "BLM-2026-0142", customer: "Nurul Aina", bouquet: "Sage Whisper", size: "M",
          estimate: 18600, status: "sebut_harga" },
        { id: "BLM-2026-0143", customer: "Farid Iskandar", bouquet: "Blush Sonata", size: "S",
          estimate: 13200, status: "semak_bayaran" },
        { id: "BLM-2026-0144", customer: "Hana Yusof", bouquet: "Ivory Calm", size: "L",
          estimate: 26400, status: "semak_bayaran" },
        { id: "BLM-2026-0145", customer: "Amir Hamzah", bouquet: "Plum Nocturne", size: "M",
          estimate: 21900, status: "dalam_penyediaan" }
      ];
      write(ORD, list);
    }
    return list;
  }

  function orders() { return seedOrders(); }
  function saveOrders(l) { write(ORD, l); }
  function getOrder(id) { return orders().filter(function (o) { return o.id === id; })[0]; }
  function setStatus(id, st) {
    var l = orders().map(function (o) { return o.id === id ? Object.assign({}, o, { status: st }) : o; });
    saveOrders(l);
  }
  function quotations() { return read(KEY, {}); }
  function getQuote(id) { return quotations()[id] || null; }
  function setQuote(id, q) { var m = quotations(); m[id] = q; write(KEY, m); }

  var LABEL = {
    sebut_harga: "Hantar Sebut Harga",
    menunggu_pengesahan: "Lihat Sebut Harga",
    semak_bayaran: "Semak Resit",
    dalam_penyediaan: "Kemas Kini Status",
    selesai: "Lihat Pesanan"
  };
  function labelFor(o) { return LABEL[o.status] || "Hantar Sebut Harga"; }

  function rm(sen) { return "RM " + (Number(sen || 0) / 100).toFixed(2); }

  /* ---------------- Modal ---------------- */
  function modal(order, existing, onSave) {
    var host = document.getElementById("quoteModal");
    if (!host) {
      host = document.createElement("div");
      host.id = "quoteModal";
      host.setAttribute("role", "dialog");
      host.setAttribute("aria-modal", "true");
      host.style.cssText = "position:fixed;inset:0;z-index:200;display:grid;place-items:center;" +
        "background:rgba(64,56,76,.45);padding:1rem";
      document.body.appendChild(host);
    }
    host.hidden = false;

    var q = existing || { final: "", fee: "", notes: "" };
    host.innerHTML =
      '<div style="background:var(--cream);border-radius:18px;max-width:34rem;width:100%;padding:1.4rem;' +
      'box-shadow:0 24px 60px rgba(64,56,76,.28)">' +
      '<p style="margin:0;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--text-faint)">Data demo</p>' +
      '<h2 style="font-family:var(--font-display);margin:.3rem 0 1rem;color:var(--plum)">Sebut Harga ' + order.id + "</h2>" +
      '<p style="margin:0 0 .2rem;color:var(--plum)"><strong>' + order.customer + "</strong></p>" +
      '<p style="margin:0 0 1rem;color:var(--text-soft);font-size:.9rem">' + order.bouquet + "</p>" +
      '<p style="margin:0 0 1rem;font-size:.9rem;color:var(--text-soft)">Anggaran awal: <strong>' + rm(order.estimate) + "</strong></p>" +
      '<label style="display:block;font-size:.82rem;color:var(--text-soft)">Harga akhir bouquet (RM)' +
      '<input id="qFinal" type="number" min="0" step="0.10" value="' + (q.final ? Number(q.final) / 100 : "") + '" style="width:100%;margin:.3rem 0 .8rem;padding:.55rem;border:1px solid var(--lav-200);border-radius:10px"></label>' +
      '<label style="display:block;font-size:.82rem;color:var(--text-soft)">Fi penghantaran (RM)' +
      '<input id="qFee" type="number" min="0" step="0.10" value="' + (q.fee ? Number(q.fee) / 100 : 0) + '" style="width:100%;margin:.3rem 0 .8rem;padding:.55rem;border:1px solid var(--lav-200);border-radius:10px"></label>' +
      '<label style="display:block;font-size:.82rem;color:var(--text-soft)">Catatan tambahan' +
      '<textarea id="qNotes" rows="2" style="width:100%;margin:.3rem 0 .8rem;padding:.55rem;border:1px solid var(--lav-200);border-radius:10px">' + (q.notes || "") + "</textarea></label>" +
      '<p style="margin:0 0 1rem;font-size:1rem;color:var(--plum)">Jumlah: <strong id="qTotal">RM 0.00</strong></p>' +
      '<div style="display:flex;gap:.6rem;justify-content:flex-end">' +
      '<button type="button" data-cancel style="padding:.55rem 1rem;border-radius:999px;border:1px solid var(--lav-200);background:none;font:inherit;cursor:pointer">Batal</button>' +
      '<button type="button" data-send style="padding:.55rem 1.1rem;border-radius:999px;border:0;background:var(--plum);color:var(--cream);font:inherit;cursor:pointer">Hantar kepada pelanggan</button>' +
      "</div></div>";

    var f = host.querySelector("#qFinal"), fee = host.querySelector("#qFee"), total = host.querySelector("#qTotal");
    function calc() {
      var t = (Number(f.value) || 0) * 100 + (Number(fee.value) || 0) * 100;
      total.textContent = rm(Math.round(t));
      return Math.round(t);
    }
    f.addEventListener("input", calc); fee.addEventListener("input", calc); calc();

    host.querySelector("[data-cancel]").addEventListener("click", function () { host.hidden = true; });
    host.querySelector("[data-send]").addEventListener("click", function () {
      var payload = {
        final: Math.round((Number(f.value) || 0) * 100),
        fee: Math.round((Number(fee.value) || 0) * 100),
        notes: host.querySelector("#qNotes").value.slice(0, 300),
        total: calc(),
        at: Date.now(),
        status: "pending"
      };
      onSave(payload);
      host.hidden = true;
    });
  }

  /* ---------------- Dashboard penjual ---------------- */
  function isNav(el) {
    return !!el.closest("nav, aside, [role=navigation], .sidebar, .sidebar__nav, header");
  }
  function isRowBlank(el) {
    return !!el.closest("tr, li, .card, .row, [data-order-row]");
  }

  var SECTION_STATUS = {
    "sebut harga": ["sebut_harga"],
    "semak bayaran": ["semak_bayaran"],
    "penghantaran": ["dalam_penyediaan"],
    "pesanan": null
  };

  function currentSection() {
    var active = document.querySelector(".sidebar__nav .is-active, .sidebar__nav [aria-current=page], nav .is-active");
    return (active && active.textContent || "").toLowerCase().trim();
  }

  function wireSeller() {
    /* Delegasi: butang baris dicipta semula setiap kali seksyen bertukar */
    document.addEventListener("click", function (e) {
      var b = e.target.closest("#demoOrders button, [data-order-id] button, button[data-demo-quote]");
      if (!b || isNav(b)) return;

      var row = b.closest("[data-order-id]");
      var id = row ? row.getAttribute("data-order-id") : b.getAttribute("data-demo-quote");
      var order = id ? getOrder(id) : null;
      if (!order) return;

      e.preventDefault();
      var cur = getQuote(order.id);
      modal(order, cur, function (payload) {
        if (cur) payload.status = cur.status;
        setQuote(order.id, payload);
        if (payload.status === "pending") setStatus(order.id, "menunggu_pengesahan");
        renderPanel((currentSection() || "sebut harga").toLowerCase());
        toast("Sebut harga dihantar", order.id + " · " + rm(payload.total) + " (demo)");
      });
    });

    /* Tutup & reset modal apabila navigasi sidebar */
    [].slice.call(document.querySelectorAll("nav button, nav a, .sidebar__nav button, .sidebar__nav a"))
      .forEach(function (n) {
        n.addEventListener("click", function () {
          var m = document.getElementById("quoteModal");
          if (m) { m.hidden = true; m.innerHTML = ""; }
        });
      });
  }

  /* ---------------- Halaman pelanggan ---------------- */
  function renderCustomer() {
    var main = document.getElementById("main");
    if (!main || document.body.getAttribute("data-page") === "seller") return;
    var qs = quotations();
    var ids = Object.keys(qs);
    if (!ids.length) return;
    if (document.getElementById("demoQuoteBox")) return;

    var box = document.createElement("section");
    box.id = "demoQuoteBox";
    box.className = "section";
    box.style.cssText = "padding-block:var(--space-lg)";
    box.innerHTML = '<div class="container" style="max-width:46rem">' +
      '<p class="eyebrow">DATA DEMO</p>' +
      '<h2 style="font-family:var(--font-display);margin:.3rem 0 1rem">Sebut harga anda</h2>' +
      ids.map(function (id) {
        var q = qs[id], o = getOrder(id) || { customer: "-", bouquet: "-" };
        var pending = q.status === "pending";
        return '<div style="border:1px solid var(--lav-200);border-radius:14px;padding:1rem;margin-bottom:.8rem;background:var(--cream)">' +
          '<p style="margin:0;font-weight:600;color:var(--plum)">' + id + " · " + o.bouquet + "</p>" +
          '<p style="margin:.3rem 0;font-size:.9rem;color:var(--text-soft)">Harga bouquet ' + rm(q.final) +
          " · Penghantaran " + rm(q.fee) + "</p>" +
          '<p style="margin:.3rem 0;font-size:1rem;color:var(--plum)">Jumlah: <strong>' + rm(q.total) + "</strong></p>" +
          (q.notes ? '<p style="margin:.3rem 0;font-size:.85rem;color:var(--text-soft)">Catatan: ' + q.notes + "</p>" : "") +
          (pending
            ? '<div style="display:flex;gap:.6rem;margin-top:.7rem">' +
              '<button data-accept="' + id + '" style="padding:.5rem 1rem;border-radius:999px;border:0;background:var(--sage-600,#7fa87f);color:#fff;font:inherit;cursor:pointer">Terima</button>' +
              '<button data-reject="' + id + '" style="padding:.5rem 1rem;border-radius:999px;border:1px solid var(--lav-200);background:none;font:inherit;cursor:pointer">Tolak</button></div>'
            : '<p style="margin:.5rem 0 0;font-size:.85rem;color:var(--text-faint)">Status: ' +
              (q.status === "accepted" ? "Diterima" : "Ditolak") + " (demo)</p>") +
          "</div>";
      }).join("") +
      '<p style="font-size:.75rem;color:var(--text-faint)">Transaksi simulasi — tiada pembayaran sebenar.</p></div>';

    main.insertBefore(box, main.firstElementChild);

    box.querySelectorAll("[data-accept]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-accept");
        setQuote(id, Object.assign({}, getQuote(id), { status: "accepted" }));
        setStatus(id, "dalam_penyediaan");
        toast("Sebut harga diterima (demo)", id + " → Dalam penyediaan");
        location.reload();
      });
    });
    box.querySelectorAll("[data-reject]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-reject");
        setQuote(id, Object.assign({}, getQuote(id), { status: "rejected" }));
        setStatus(id, "selesai");
        toast("Sebut harga ditolak (demo)", id + " ditutup");
        location.reload();
      });
    });
  }

  function toast(t, m) {
    if (window.BloomifyUI && window.BloomifyUI.toast) return window.BloomifyUI.toast(t, m, "success");
    console.log(t, m);
  }


  /* Panel pesanan mengikut seksyen sidebar */
  function renderPanel(sectionLabel) {
    var host = document.getElementById("main") || document.body;
    var map = {
      "sebut harga": ["sebut_harga"],
      "semak bayaran": ["semak_bayaran"],
      "penghantaran": ["dalam_penyediaan"],
      "pesanan": null
    };
    var key = Object.keys(map).filter(function (k) { return (sectionLabel || "").indexOf(k) !== -1; })[0];
    var statuses = key ? map[key] : null;

    var box = document.getElementById("demoOrders");
    if (!box) {
      box = document.createElement("section");
      box.id = "demoOrders";
      box.style.cssText = "margin:1rem 0";
      host.insertBefore(box, host.firstElementChild);
    }

    if (!key) { box.innerHTML = ""; return; }

    var rows = orders().filter(function (o) { return statuses.indexOf(o.status) !== -1; });
    box.innerHTML =
      '<p style="font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--text-faint);margin:0 0 .4rem">DATA DEMO</p>' +
      '<h3 style="font-family:var(--font-display);margin:.2rem 0 .8rem;color:var(--plum)">' +
      (key.charAt(0).toUpperCase() + key.slice(1)) + " (" + rows.length + ")</h3>" +
      (rows.length
        ? '<table style="width:100%;border-collapse:collapse;font-size:.88rem">' +
          '<thead><tr style="text-align:left;color:var(--text-faint);font-size:.75rem">' +
          "<th style='padding:.4rem'>ID</th><th style='padding:.4rem'>Pelanggan</th>" +
          "<th style='padding:.4rem'>Bouquet</th><th style='padding:.4rem'>Anggaran</th><th></th></tr></thead><tbody>" +
          rows.map(function (o) {
            return "<tr data-order-id='" + o.id + "' style='border-top:1px solid var(--lav-200)'>" +
              "<td style='padding:.5rem .4rem'>" + o.id + "</td>" +
              "<td style='padding:.5rem .4rem'>" + o.customer + "</td>" +
              "<td style='padding:.5rem .4rem'>" + o.bouquet + " · " + (o.size || "M") + "</td>" +
              "<td style='padding:.5rem .4rem'>" + rm(o.estimate) + "</td>" +
              "<td style='padding:.5rem .4rem;text-align:right'>" +
              "<button type='button' style='padding:.35rem .8rem;border-radius:999px;border:0;background:var(--plum);color:var(--cream);font:inherit;font-size:.8rem;cursor:pointer'>" +
              (getQuote(o.id) ? "Lihat Sebut Harga" : labelFor(o)) + "</button></td></tr>";
          }).join("") + "</tbody></table>"
        : '<p style="color:var(--text-soft)">Tiada pesanan dalam status ini.</p>');
  }

  function wirePanel() {
    var navs = [].slice.call(document.querySelectorAll("nav button, nav a, .sidebar__nav button, .sidebar__nav a"));
    navs.forEach(function (n) {
      n.addEventListener("click", function () {
        var t = (n.textContent || "").toLowerCase();
        setTimeout(function () { renderPanel(t); }, 30);
      });
    });
    var active = document.querySelector(".sidebar__nav .is-active, nav .is-active, nav [aria-current=page]");
    renderPanel(((active && active.textContent) || "sebut harga").toLowerCase());
  }

  function init() {
    var page = document.body.getAttribute("data-page") || "";
    var isSeller = page.indexOf("seller") !== -1 || location.pathname.indexOf("/seller/") !== -1;
    if (isSeller) { wirePanel(); wireSeller(); } else renderCustomer();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
