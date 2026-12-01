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
        { id: "BLM-1001", customer: "Aina Rahman", bouquet: "Hand-tied klasik · lavender · saiz M", estimate: 18150, status: "sebut_harga" },
        { id: "BLM-1002", customer: "Farid Iskandar", bouquet: "Rustik hijau · sage · saiz L", estimate: 24500, status: "menunggu_pengesahan" },
        { id: "BLM-1003", customer: "Nurul Huda", bouquet: "Romantik pastel · blush · saiz S", estimate: 13200, status: "semak_bayaran" }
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
  function wireSeller() {
    var btns = [].slice.call(document.querySelectorAll("button, a")).filter(function (b) {
      return /sebut harga|lihat sebut harga|semak resit|kemas kini status|lihat pesanan/i.test(b.textContent || "");
    });
    if (!btns.length) return;

    var list = orders();
    btns.forEach(function (b, i) {
      var o = list[i] || list[0];
      var q = getQuote(o.id);
      var label = q ? "Lihat Sebut Harga" : labelFor(o);
      b.textContent = label;
      b.setAttribute("data-demo-quote", o.id);
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var cur = getQuote(o.id);
        modal(o, cur, function (payload) {
          if (cur) payload.status = cur.status;
          setQuote(o.id, payload);
          if (payload.status === "pending") setStatus(o.id, "menunggu_pengesahan");
          b.textContent = "Lihat Sebut Harga";
          toast("Sebut harga dihantar", o.id + " · " + rm(payload.total) + " (demo)");
        });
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

  function init() {
    var page = document.body.getAttribute("data-page") || "";
    var isSeller = page.indexOf("seller") !== -1 || location.pathname.indexOf("/seller/") !== -1;
    if (isSeller) wireSeller(); else renderCustomer();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
