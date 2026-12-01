/* ============================================================
   Bloomify AI — demo-quotation.js  (v3, satu komponen sahaja)
   - Penjual: naik taraf jadual SEDIA ADA dalam #view (tiada jadual
     baharu, tiada panel di luar dashboard)
   - Pelanggan: kad sebut harga di halaman pesanan
   - Data sebut harga: localStorage (demo)
   ============================================================ */
(function () {
  "use strict";

  var QKEY = "bloomify.quotations.v1";

  function readJSON(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
  function quotations() { return readJSON(QKEY, {}); }
  function getQuote(id) { return quotations()[id] || null; }
  function setQuote(id, q) { var m = quotations(); m[id] = q; localStorage.setItem(QKEY, JSON.stringify(m)); }

  function rm(sen) { return "RM " + (Number(sen || 0) / 100).toFixed(2); }

  var LABEL = {
    sebut_harga: "Hantar Sebut Harga",
    menunggu_pengesahan: "Lihat Sebut Harga",
    semak_bayaran: "Semak Resit",
    dalam_penyediaan: "Kemas Kini Status",
    selesai: "Lihat Pesanan"
  };
  function labelFor(status) { return LABEL[status] || "Hantar Sebut Harga"; }

  function toast(t, m) {
    if (window.BloomifyUI && window.BloomifyUI.toast) return window.BloomifyUI.toast(t, m, "success");
    console.log(t, m);
  }

  /* ---------- Modal ---------- */
  function openModal(order, existing, onSave) {
    var host = document.getElementById("quoteModal");
    if (!host) {
      host = document.createElement("div");
      host.id = "quoteModal";
      host.setAttribute("role", "dialog");
      host.setAttribute("aria-modal", "true");
      host.style.cssText = "position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(64,56,76,.45);padding:1rem";
      document.body.appendChild(host);
    }
    host.hidden = false;
    var q = existing || {};

    host.innerHTML =
      '<div style="background:var(--cream);border-radius:18px;max-width:34rem;width:100%;padding:1.4rem;box-shadow:0 24px 60px rgba(64,56,76,.28)">' +
      '<p style="margin:0;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--text-faint)">Data demo</p>' +
      '<h2 style="font-family:var(--font-display);margin:.3rem 0 1rem;color:var(--plum)">Sebut Harga ' + order.id + "</h2>" +
      '<p style="margin:0 0 .2rem;color:var(--plum)"><strong>' + (order.customer || "Pesanan " + order.id) + "</strong></p>" +
      '<p style="margin:0 0 1rem;color:var(--text-soft);font-size:.9rem">' + order.bouquet + " · saiz " + (order.size || "M") + "</p>" +
      '<p style="margin:0 0 1rem;font-size:.9rem;color:var(--text-soft)">Anggaran: <strong>' + rm(order.estimate) + "</strong></p>" +
      '<label style="display:block;font-size:.82rem;color:var(--text-soft)">Harga akhir bouquet (RM)' +
      '<input id="qFinal" type="number" min="0" step="0.10" value="' + (q.final ? q.final / 100 : "") + '" style="width:100%;margin:.3rem 0 .8rem;padding:.55rem;border:1px solid var(--lav-200);border-radius:10px"></label>' +
      '<label style="display:block;font-size:.82rem;color:var(--text-soft)">Fi penghantaran (RM)' +
      '<input id="qFee" type="number" min="0" step="0.10" value="' + (q.fee ? q.fee / 100 : 0) + '" style="width:100%;margin:.3rem 0 .8rem;padding:.55rem;border:1px solid var(--lav-200);border-radius:10px"></label>' +
      '<label style="display:block;font-size:.82rem;color:var(--text-soft)">Catatan' +
      '<textarea id="qNotes" rows="2" style="width:100%;margin:.3rem 0 .8rem;padding:.55rem;border:1px solid var(--lav-200);border-radius:10px">' + (q.notes || "") + "</textarea></label>" +
      '<p style="margin:0 0 1rem;color:var(--plum)">Jumlah: <strong id="qTotal">RM 0.00</strong></p>' +
      '<div style="display:flex;gap:.6rem;justify-content:flex-end">' +
      '<button type="button" data-cancel style="padding:.55rem 1rem;border-radius:999px;border:1px solid var(--lav-200);background:none;font:inherit;cursor:pointer">Batal</button>' +
      '<button type="button" data-send style="padding:.55rem 1.1rem;border-radius:999px;border:0;background:var(--plum);color:var(--cream);font:inherit;cursor:pointer">Hantar</button>' +
      "</div></div>";

    var f = host.querySelector("#qFinal"), fee = host.querySelector("#qFee"), total = host.querySelector("#qTotal");
    function calc() {
      var t = Math.round((Number(f.value) || 0) * 100 + (Number(fee.value) || 0) * 100);
      total.textContent = rm(t);
      return t;
    }
    f.addEventListener("input", calc); fee.addEventListener("input", calc); calc();

    host.querySelector("[data-cancel]").addEventListener("click", closeModal);
    host.querySelector("[data-send]").addEventListener("click", function () {
      onSave({ final: Math.round((Number(f.value) || 0) * 100),
               fee: Math.round((Number(fee.value) || 0) * 100),
               notes: host.querySelector("#qNotes").value.slice(0, 300),
               total: calc(), at: Date.now(), status: "pending" });
      closeModal();
    });
  }

  function closeModal() {
    var m = document.getElementById("quoteModal");
    if (m) { m.hidden = true; m.innerHTML = ""; }
  }

  /* ---------- Penjual: naik taraf jadual sedia ada ---------- */
  /* Petakan lajur menggunakan tajuk jadual sebenar (bukan andaian posisi) */
  function columnMap(table) {
    var ths = [].slice.call(table.querySelectorAll("thead th"));
    var map = {};
    ths.forEach(function (th, i) {
      var t = (th.textContent || "").toLowerCase();
      if (/pelanggan|nama|name|customer/.test(t) && map.customer == null) map.customer = i;
      if (/bouquet|produk|bunga|item|reka bentuk/.test(t) && map.bouquet == null) map.bouquet = i;
      if (/anggaran|harga|jumlah|total/.test(t) && map.estimate == null) map.estimate = i;
    });
    return map;
  }

  function parseRow(tr) {
    var table = tr.closest("table");
    var map = table ? columnMap(table) : {};
    var cells = [].slice.call(tr.querySelectorAll("td"));
    if (!cells.length) return null;

    var txt = cells.map(function (c) { return c.textContent.trim(); });
    var idCell = txt.filter(function (t) { return /BLM-[0-9-]+/.test(t); })[0];
    var id = idCell ? (idCell.match(/BLM-[0-9-]+/) || [])[0] : null;
    if (!id) return null;

    /* Jadual dashboard tiada lajur pelanggan — jangan teka dari lajur lain. */
    var customer = map.customer != null ? txt[map.customer] : null;
    var bouquet = map.bouquet != null ? txt[map.bouquet] : (txt[1] || "-");

    var moneyTxt = map.estimate != null ? txt[map.estimate] : tr.textContent;
    var money = (moneyTxt.match(/RM\s?([0-9]+(?:\.[0-9]{2})?)/) || [])[1];
    var size = (bouquet.match(/saiz\s*([SML])/i) || [])[1] || "M";

    return { id: id, customer: customer || null, bouquet: bouquet || "-", size: size,
             estimate: money ? Math.round(parseFloat(money) * 100) : 0 };
  }

  function enhance() {
    var view = document.getElementById("view");
    if (!view) return;
    [].slice.call(view.querySelectorAll("table tbody tr")).forEach(function (tr) {
      var o = parseRow(tr);
      if (!o) return;
      tr.setAttribute("data-order-id", o.id);
      var btn = tr.querySelector("button, a");
      if (!btn) return;
      btn.setAttribute("data-demo-quote", o.id);
      btn.textContent = getQuote(o.id) ? "Lihat Sebut Harga" : labelFor("sebut_harga");
    });
  }

  function wireSeller() {
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-order-id] button, button[data-demo-quote]");
      if (!b) return;
      var row = b.closest("[data-order-id]");
      var id = b.getAttribute("data-demo-quote") || (row && row.getAttribute("data-order-id"));
      if (!id) return;
      var order = row ? parseRow(row) : null;
      if (!order) return;
      e.preventDefault();
      var cur = getQuote(id);
      openModal(order, cur, function (payload) {
        setQuote(id, payload);
        enhance();
        toast("Sebut harga dihantar", id + " · " + rm(payload.total) + " (demo)");
      });
    });

    [].slice.call(document.querySelectorAll("[data-section]")).forEach(function (n) {
      n.addEventListener("click", function () { closeModal(); setTimeout(enhance, 80); });
    });
  }

  /* ---------- Pelanggan ---------- */
  function renderCustomer() {
    var main = document.getElementById("main");
    if (!main) return;
    var qs = quotations();
    var ids = Object.keys(qs);
    if (!ids.length || document.getElementById("demoQuoteBox")) return;

    var box = document.createElement("section");
    box.id = "demoQuoteBox";
    box.className = "section";
    box.style.cssText = "padding-block:var(--space-lg)";
    box.innerHTML = '<div class="container" style="max-width:46rem">' +
      '<p class="eyebrow">DATA DEMO</p>' +
      '<h2 style="font-family:var(--font-display);margin:.3rem 0 1rem">Sebut harga anda</h2>' +
      ids.map(function (id) {
        var q = qs[id], pending = q.status === "pending";
        return '<div style="border:1px solid var(--lav-200);border-radius:14px;padding:1rem;margin-bottom:.8rem;background:var(--cream)">' +
          '<p style="margin:0;font-weight:600;color:var(--plum)">' + id + "</p>" +
          '<p style="margin:.3rem 0;font-size:.9rem;color:var(--text-soft)">Bouquet ' + rm(q.final) + " · Hantar " + rm(q.fee) + "</p>" +
          '<p style="margin:.3rem 0;color:var(--plum)">Jumlah: <strong>' + rm(q.total) + "</strong></p>" +
          (q.notes ? '<p style="margin:.3rem 0;font-size:.85rem;color:var(--text-soft)">Catatan: ' + q.notes + "</p>" : "") +
          (pending
            ? '<div style="display:flex;gap:.6rem;margin-top:.7rem">' +
              '<button data-accept="' + id + '" style="padding:.5rem 1rem;border-radius:999px;border:0;background:var(--plum);color:var(--cream);font:inherit;cursor:pointer">Terima</button>' +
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
        toast("Sebut harga diterima (demo)", id);
        location.reload();
      });
    });
    box.querySelectorAll("[data-reject]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-reject");
        setQuote(id, Object.assign({}, getQuote(id), { status: "rejected" }));
        toast("Sebut harga ditolak (demo)", id);
        location.reload();
      });
    });
  }

  function init() {
    var isSeller = location.pathname.indexOf("/seller/") !== -1;
    if (isSeller) { wireSeller(); enhance(); }
    else renderCustomer();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
