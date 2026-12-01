/* ============================================================
   Bloomify AI — seller.js
   ------------------------------------------------------------
   Dashboard penjual: 12 seksyen, dipacu data contoh.
   SEMUA tindakan tulis memaparkan notis — tiada perubahan
   disimpan kerana backend belum disambung.
   ============================================================ */
(function () {
  "use strict";

  var S = window.BLOOMIFY_SELLER;
  var UI = window.BloomifyUI;
  if (!S || !UI) return;

  var view = document.getElementById("view");
  var money = UI.formatRM;
  var esc = function (v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  function notice(msg, title) {
    UI.toast(title || "Perubahan tidak disimpan",
      msg || "Tindakan ini memerlukan backend n8n. Tiada data diubah dalam pratonton ini.",
      "notice");
  }

  function pill(status) {
    var m = S.statusMeta[status] || { label: status, group: "" };
    return '<span class="status-pill status-pill--' + m.group + '">' + esc(m.label) + "</span>";
  }

  function demoBanner(text) {
    return '<div class="demo-banner"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<circle cx="8" cy="8" r="6.4" stroke="currentColor" stroke-width="1.3"/>' +
      '<path d="M8 7.2v4M8 4.9v.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      "<span>" + (text || "Data contoh — tiada pesanan sebenar. Tindakan tulis memaparkan notis sahaja.") + "</span></div>";
  }

  /* ---------- Seksyen: Ringkasan ---------- */
  function overview() {
    var o = S.orders;
    var brandNew = o.filter(function (x) { return x.status === "submitted" || x.status === "revision_requested"; }).length;
    var quoting = o.filter(function (x) { return x.status === "quotation_pending"; }).length;
    var review = o.filter(function (x) { return x.status === "payment_under_review"; }).length;
    var revenue = o.filter(function (x) { return x.status === "completed" || x.status === "payment_verified"; })
      .reduce(function (n, x) { return n + x.total; }, 0);

    return '<div class="topbar"><div><h1>Ringkasan</h1><p>Keadaan operasi hari ini.</p></div>' +
      '<div class="topbar__actions"><span class="status-pill status-pill--draft">Data contoh</span></div></div>' +
      demoBanner() +
      '<div class="kpi-grid">' +
      kpi("Permintaan baharu", String(brandNew), "Menunggu semakan anda", true) +
      kpi("Menunggu sebut harga", String(quoting), "Perlu harga akhir") +
      kpi("Semak bayaran", String(review), "Resit dimuat naik") +
      kpi("Hasil disahkan", money(revenue), "Bulan ini (contoh)") +
      "</div>" +

      '<div class="grid-2">' +
      '<div class="card-panel"><div class="card-panel__head"><h2>Pesanan terkini</h2>' +
      '<button class="btn btn--ghost btn--xs" type="button" data-goto="orders">Semua pesanan</button></div>' +
      '<div class="card-panel__body card-panel__body--flush">' +
      o.slice(0, 5).map(function (x) {
        return '<div class="order-row" data-open-order="' + esc(x.id) + '" role="button" tabindex="0">' +
          '<img class="order-row__thumb" src="' + esc(x.image) + '" alt="" width="42" height="42">' +
          '<div><p class="order-row__id">' + esc(x.id) + "</p>" +
          '<p class="order-row__meta">' + esc(x.customer) + " · " + esc(x.design) + "</p></div>" +
          pill(x.status) +
          '<span class="order-row__meta num">' + money(x.total) + "</span></div>";
      }).join("") +
      "</div></div>" +

      '<div class="card-panel"><div class="card-panel__head"><h2>Slot hari ini</h2>' +
      '<button class="btn btn--ghost btn--xs" type="button" data-goto="delivery">Urus slot</button></div>' +
      '<div class="card-panel__body">' +
      '<div class="slot-grid">' + S.slots.slice(0, 4).map(function (s) {
        var full = s.booked >= s.capacity;
        return '<div class="slot' + (full ? " slot--full" : "") + '"><strong>' + esc(s.time) + "</strong>" +
          "<span>" + s.booked + "/" + s.capacity + " ditempah</span></div>";
      }).join("") + "</div>" +
      '<p class="hint" style="margin-top:.8rem">Kapasiti contoh. Tempahan slot sebenar belum disambung.</p>' +
      "</div></div></div>" +

      '<div class="card-panel" style="margin-top:1rem"><div class="card-panel__head"><h2>Perlu perhatian</h2></div>' +
      '<div class="card-panel__body">' +
      '<div class="alert alert--warn" style="margin-bottom:.6rem"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.9l6.1 10.6H1.9z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 6.2v3.3M8 11.4v.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' +
      "<span><strong>2 resit menunggu semakan manual.</strong> AI hanya menyemak padanan medan — pengesahan bank dibuat oleh anda.</span></div>" +
      '<div class="alert alert--info"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.4" stroke="currentColor" stroke-width="1.3"/><path d="M8 7.2v4M8 4.9v.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      "<span>Ranunculus kehabisan stok — sebut harga baharu perlu cadangkan alternatif.</span></div>" +
      "</div></div>";
  }

  function kpi(label, value, meta, accent) {
    return '<div class="kpi' + (accent ? " kpi--accent" : "") + '">' +
      '<span class="kpi__label">' + esc(label) + "</span>" +
      '<span class="kpi__value">' + esc(value) + "</span>" +
      '<span class="kpi__meta">' + esc(meta) + "</span></div>";
  }

  /* ---------- Pesanan ---------- */
  function orders() {
    var filters = [
      ["all", "Semua"], ["new", "Baharu"], ["quote", "Sebut harga"],
      ["payment", "Bayaran"], ["progress", "Diproses"], ["done", "Selesai"]
    ];
    var groups = {
      "new": ["submitted", "revision_requested"],
      "quote": ["quotation_pending"],
      "payment": ["pending_payment", "payment_under_review"],
      "progress": ["payment_verified", "preparing", "ready", "out_for_delivery"],
      "done": ["completed", "cancelled"]
    };

    return '<div class="topbar"><div><h1>Pesanan</h1><p>Semua permintaan pelanggan.</p></div>' +
      '<div class="topbar__actions"><span class="status-pill status-pill--draft">Data contoh</span></div></div>' +
      demoBanner() +
      '<div class="toolbar" style="border:0;padding-top:0"><div class="toolbar__row">' +
      '<div class="search-field"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4.6" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4L14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      '<label class="sr-only" for="orderSearch">Cari pesanan</label>' +
      '<input id="orderSearch" type="search" placeholder="Cari ID, nama atau reka bentuk…"></div>' +
      '<div class="filter-chips" role="group" aria-label="Penapis status">' +
      filters.map(function (f, i) {
        return '<button class="chip-btn" type="button" data-filter="' + f[0] + '" aria-pressed="' + (i === 0) + '">' + f[1] + "</button>";
      }).join("") + "</div></div></div>" +

      '<div class="card-panel"><div class="table-wrap"><table class="data">' +
      "<thead><tr><th>Pesanan</th><th>Pelanggan</th><th>Reka bentuk</th><th>Kaedah</th><th class='num'>Jumlah</th><th>Status</th><th></th></tr></thead>" +
      '<tbody id="orderRows"></tbody></table></div></div>';
  }

  function orderRows(filter, q) {
    var groups = {
      "new": ["submitted", "revision_requested"], "quote": ["quotation_pending"],
      "payment": ["pending_payment", "payment_under_review"],
      "progress": ["payment_verified", "preparing", "ready", "out_for_delivery"],
      "done": ["completed", "cancelled"]
    };
    var list = S.orders.filter(function (o) {
      if (filter !== "all" && groups[filter] && groups[filter].indexOf(o.status) === -1) return false;
      if (!q) return true;
      return (o.id + " " + o.customer + " " + o.design + " " + o.occasion).toLowerCase().indexOf(q) !== -1;
    });

    if (!list.length) {
      return '<tr><td colspan="7"><div class="empty-state" style="border:0;background:none;padding:1.6rem"><h3 style="font-size:1.1rem">Tiada pesanan sepadan</h3><p>Cuba penapis atau kata kunci lain.</p></div></td></tr>';
    }

    return list.map(function (o) {
      return "<tr>" +
        "<td><strong>" + esc(o.id) + "</strong><br><span class='order-row__meta'>" + esc(o.created) + "</span></td>" +
        "<td>" + esc(o.customer) + "<br><span class='order-row__meta'>" + esc(o.phone) + "</span></td>" +
        "<td>" + esc(o.design) + "<br><span class='order-row__meta'>" + esc(o.occasion) + "</span></td>" +
        "<td>" + (o.method === "pickup" ? "Pickup" : "Penghantaran") + "<br><span class='order-row__meta'>" + esc(o.slot) + "</span></td>" +
        "<td class='num'>" + money(o.total) + "</td>" +
        "<td>" + pill(o.status) + "</td>" +
        "<td><button class='btn btn--ghost btn--xs' type='button' data-open-order='" + esc(o.id) + "'>Buka</button></td>" +
        "</tr>";
    }).join("");
  }

  /* ---------- Butiran pesanan ---------- */
  function orderSection() {
    return '<div class="topbar"><div><h1>Butiran pesanan</h1><p>Semak reka bentuk, pesanan dan status.</p></div>' +
      '<div class="topbar__actions"><span class="status-pill status-pill--draft">Data contoh</span></div></div>' +
      demoBanner() +
      '<div class="grid-2">' +
      '<div class="card-panel"><div class="card-panel__head"><h2>Pilih pesanan</h2></div><div class="card-panel__body card-panel__body--flush" id="orderPicker">' +
      S.orders.map(function (o) {
        return '<div class="order-row" data-open-order="' + esc(o.id) + '" role="button" tabindex="0">' +
          '<img class="order-row__thumb" src="' + esc(o.image) + '" alt="" width="42" height="42">' +
          '<div><p class="order-row__id">' + esc(o.id) + '</p><p class="order-row__meta">' + esc(o.design) + "</p></div>" +
          pill(o.status) + '<span class="order-row__meta">' + money(o.total) + "</span></div>";
      }).join("") +
      "</div></div>" +
      '<div class="card-panel"><div class="card-panel__head"><h2>Pratonton</h2></div><div class="card-panel__body">' +
      '<p class="hint">Pilih pesanan di sebelah untuk membuka panel butiran penuh — pelanggan, reka bentuk, sebut harga, bayaran dan sejarah status.</p>' +
      '<div class="alert alert--info" style="margin-top:.9rem"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.4" stroke="currentColor" stroke-width="1.3"/><path d="M8 7.2v4M8 4.9v.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      "<span>Butiran penuh memerlukan endpoint <code>/seller/orders</code>. Panel ini menunjukkan susun atur yang akan digunakan.</span></div>" +
      "</div></div></div>";
  }

  /* ---------- Sebut harga ---------- */
  function quotes() {
    var rows = S.orders.filter(function (o) {
      return ["quotation_pending", "pending_payment", "payment_under_review"].indexOf(o.status) !== -1;
    });
    return '<div class="topbar"><div><h1>Sebut harga</h1><p>Semak stok dan hantar harga akhir.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner("Sebut harga akhir mesti datang daripada florist. AI dan anggaran automatik tidak boleh menjadi sebut harga.") +
      '<div class="card-panel"><div class="table-wrap"><table class="data">' +
      "<thead><tr><th>Pesanan</th><th>Reka bentuk</th><th class='num'>Anggaran</th><th>Status</th><th></th></tr></thead><tbody>" +
      rows.map(function (o) {
        return "<tr><td><strong>" + esc(o.id) + "</strong><br><span class='order-row__meta'>" + esc(o.customer) + "</span></td>" +
          "<td>" + esc(o.design) + "</td><td class='num'>" + money(o.total) + "</td><td>" + pill(o.status) + "</td>" +
          "<td><div class='row-actions'><button class='btn btn--ghost btn--xs' type='button' data-quote='" + esc(o.id) + "'>Hantar sebut harga</button>" +
          "<button class='btn btn--ghost btn--xs' type='button' data-open-order='" + esc(o.id) + "'>Lihat</button></div></td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }

  /* ---------- Bunga ---------- */
  function flowers() {
    return '<div class="topbar"><div><h1>Katalog bunga</h1><p>Harga seunit, stok dan ketersediaan.</p></div>' +
      '<div class="topbar__actions"><button class="btn btn--primary btn--sm" type="button" data-add-flower>Tambah bunga</button></div></div>' +
      demoBanner("Harga dalam sen. Perubahan tidak disimpan sehingga backend katalog siap.") +
      '<div class="card-panel"><div class="table-wrap"><table class="data">' +
      "<thead><tr><th>Bunga</th><th class='num'>Harga / tangkai</th><th>Stok</th><th>Tersedia</th><th></th></tr></thead><tbody>" +
      S.flowers.map(function (f, i) {
        return "<tr><td><span class='swatch' style='background:" + f.colour + ";display:inline-block;vertical-align:middle;margin-right:.5rem'></span><strong>" + esc(f.name) + "</strong></td>" +
          "<td class='num'>" + money(f.price) + "</td>" +
          "<td>" + esc(f.stock) + "</td>" +
          "<td><label class='switch'><input type='checkbox' data-flower-toggle='" + i + "'" + (f.available ? " checked" : "") + "><span class='switch__track'></span><span class='sr-only'>Ketersediaan " + esc(f.name) + "</span></label></td>" +
          "<td><button class='btn btn--ghost btn--xs' type='button' data-edit-flower='" + esc(f.name) + "'>Edit</button></td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }

  /* ---------- Pilihan bouquet ---------- */
  function options() {
    function table(title, rows, extra) {
      return '<div class="card-panel"><div class="card-panel__head"><h2>' + title + "</h2></div>" +
        '<div class="table-wrap"><table class="data"><thead><tr><th>Nama</th><th>' + (extra || "") + "</th><th class='num'>Tambahan</th></tr></thead><tbody>" +
        rows.map(function (r) {
          return "<tr><td><strong>" + esc(r.name) + "</strong></td><td>" + esc(r.note || "—") + "</td>" +
            "<td class='num'>" + (r.add ? "+" + money(r.add) : "—") + "</td></tr>";
        }).join("") + "</tbody></table></div></div>";
    }

    return '<div class="topbar"><div><h1>Pilihan bouquet</h1><p>Saiz, pembalut dan reben yang boleh dipilih pelanggan.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner() +
      '<div class="grid-2">' +
      table("Saiz", S.options.sizes, "Nota") +
      table("Pembalut", S.options.wrappings, "—") +
      "</div>" +
      '<div style="margin-top:1rem">' + table("Reben", S.options.ribbons, "—") + "</div>";
  }

  /* ---------- Harga ---------- */
  function pricing() {
    return '<div class="topbar"><div><h1>Harga &amp; penghantaran</h1><p>Yuran zon dan had operasi.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner("Tiada harga dipaparkan kepada pelanggan tanpa semakan florist.") +
      '<div class="grid-2">' +
      '<div class="card-panel"><div class="card-panel__head"><h2>Zon penghantaran</h2></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Zon</th><th class="num">Yuran</th><th class="num">Slot/hari</th><th>Status</th></tr></thead><tbody>' +
      S.zones.map(function (z) {
        return "<tr><td><strong>" + esc(z.name) + "</strong></td><td class='num'>" + (z.fee ? money(z.fee) : "—") + "</td>" +
          "<td class='num'>" + z.slots + "</td><td>" + (z.active
            ? '<span class="status-pill status-pill--ok">Aktif</span>'
            : '<span class="status-pill status-pill--off">Tidak aktif</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div></div>" +

      '<div class="card-panel"><div class="card-panel__head"><h2>Had &amp; polisi</h2></div><div class="card-panel__body">' +
      '<div class="summary-list">' +
      "<div class='summary-list__row'><span>Had penghalusan imej</span><span>" + S.settings.maxRefinements + " kali</span></div>" +
      "<div class='summary-list__row'><span>Masa siap minimum</span><span>" + esc(S.settings.leadTime) + "</span></div>" +
      "<div class='summary-list__row'><span>Lulus pesanan automatik</span><span>Dimatikan</span></div>" +
      "<div class='summary-list__row'><span>Kadar penghantaran</span><span>Tetap ikut zon</span></div>" +
      "</div>" +
      '<div class="alert alert--info" style="margin-top:1rem"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.4" stroke="currentColor" stroke-width="1.3"/><path d="M8 7.2v4M8 4.9v.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      "<span>Pelulusan automatik dimatikan secara reka bentuk — setiap sebut harga melalui florist.</span></div>" +
      "</div></div></div>";
  }

  /* ---------- Pelanggan ---------- */
  function customers() {
    return '<div class="topbar"><div><h1>Pelanggan</h1><p>Sejarah pesanan ringkas.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner("Nama, telefon dan e-mel di bawah adalah rekaan. Tiada data pelanggan sebenar digunakan.") +
      '<div class="card-panel"><div class="table-wrap"><table class="data">' +
      "<thead><tr><th>Nama</th><th>Hubungan</th><th class='num'>Pesanan</th><th class='num'>Jumlah</th><th>Pelanggan sejak</th></tr></thead><tbody>" +
      S.customers.map(function (c) {
        return "<tr><td><strong>" + esc(c.name) + "</strong></td>" +
          "<td>" + esc(c.phone) + "<br><span class='order-row__meta'>" + esc(c.email) + "</span></td>" +
          "<td class='num'>" + c.orders + "</td><td class='num'>" + money(c.spent) + "</td>" +
          "<td>" + esc(c.since) + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }

  /* ---------- Semak bayaran ---------- */
  function payments() {
    return '<div class="topbar"><div><h1>Semak bayaran</h1><p>Pengesahan dibuat terhadap transaksi bank sebenar.</p></div>' +
      '<span class="status-pill status-pill--wait">2 menunggu</span></div>' +
      demoBanner("AI hanya mengekstrak medan resit. Pengesahan bayaran mesti dibuat oleh anda selepas menyemak bank.") +
      S.receipts.map(function (r) {
        return '<div class="card-panel" style="margin-bottom:1rem"><div class="card-panel__head">' +
          "<h2>" + esc(r.order) + "</h2><span class='order-row__meta'>" + esc(r.uploaded) + "</span></div>" +
          '<div class="card-panel__body"><div class="receipt-review">' +
          '<div class="receipt-box"><h4>Ekstrak AI (tidak mengesahkan)</h4><dl>' +
          "<div><dt>Jumlah</dt><dd>" + money(r.amount) + "</dd></div>" +
          "<div><dt>Rujukan</dt><dd>" + esc(r.ref) + "</dd></div>" +
          "<div><dt>Padanan</dt><dd>" + esc(r.aiStatus) + "</dd></div>" +
          "</dl><p class='hint' style='margin-top:.6rem'>" + esc(r.aiNote) + "</p></div>" +
          '<div class="receipt-box"><h4>Pengesahan bank (manual)</h4>' +
          "<p class='hint'>Semak transaksi dalam akaun bank anda. Butang ini tidak mengesahkan secara automatik.</p>" +
          "<div class='row-actions' style='margin-top:.8rem'>" +
          "<button class='btn btn--primary btn--xs' type='button' data-verify='" + esc(r.order) + "'>Sahkan dibayar</button>" +
          "<button class='btn btn--danger btn--xs' type='button' data-reject='" + esc(r.order) + "'>Tolak</button>" +
          "</div></div></div></div></div>";
      }).join("");
  }

  /* ---------- Penghantaran ---------- */
  function delivery() {
    return '<div class="topbar"><div><h1>Pickup &amp; penghantaran</h1><p>Kapasiti slot dan zon.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner("Kapasiti slot belum disimpan secara transaksional — risiko tempahan berganda perlu diselesaikan sebelum produksi.") +
      '<div class="card-panel"><div class="card-panel__head"><h2>Slot</h2></div><div class="card-panel__body">' +
      '<div class="slot-grid">' + S.slots.map(function (s) {
        var full = s.booked >= s.capacity;
        return '<div class="slot' + (full ? " slot--full" : "") + '"><strong>' + esc(s.date) + " · " + esc(s.time) + "</strong>" +
          "<span>" + s.booked + "/" + s.capacity + (full ? " — penuh" : " ditempah") + "</span></div>";
      }).join("") + "</div></div></div>" +
      '<div class="card-panel" style="margin-top:1rem"><div class="card-panel__head"><h2>Zon</h2></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Zon</th><th class="num">Yuran</th><th class="num">Slot/hari</th><th>Status</th></tr></thead><tbody>' +
      S.zones.map(function (z) {
        return "<tr><td><strong>" + esc(z.name) + "</strong></td><td class='num'>" + (z.fee ? money(z.fee) : "—") + "</td>" +
          "<td class='num'>" + z.slots + "</td><td>" + (z.active ? '<span class="status-pill status-pill--ok">Aktif</span>' :
            '<span class="status-pill status-pill--off">Tidak aktif</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }

  /* ---------- Notifikasi ---------- */
  function notifications() {
    return '<div class="topbar"><div><h1>Notifikasi</h1><p>Log penghantaran in-app dan WhatsApp.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner("WhatsApp memerlukan consent dan template yang diluluskan Meta. Tiada mesej dihantar dalam pratonton.") +
      '<div class="card-panel"><div class="table-wrap"><table class="data">' +
      "<thead><tr><th>Masa</th><th>Peristiwa</th><th>Pesanan</th><th>Saluran</th><th>Status</th></tr></thead><tbody>" +
      S.notifications.map(function (n) {
        var ok = n.status === "dihantar";
        return "<tr><td>" + esc(n.when) + "</td><td><strong>" + esc(n.event) + "</strong></td>" +
          "<td>" + esc(n.target) + "</td><td>" + esc(n.channel) + "</td>" +
          "<td><span class='status-pill status-pill--" + (ok ? "ok" : "off") + "'>" + esc(n.status) + "</span></td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }

  /* ---------- Tetapan ---------- */
  function settings() {
    var s = S.settings;
    return '<div class="topbar"><div><h1>Tetapan perniagaan</h1><p>Butiran kedai dan polisi operasi.</p></div>' +
      '<span class="status-pill status-pill--draft">Data contoh</span></div>' +
      demoBanner() +
      '<div class="grid-2">' +
      '<div class="card-panel"><div class="card-panel__head"><h2>Maklumat kedai</h2></div><div class="card-panel__body">' +
      '<form class="form" id="settingsForm" novalidate>' +
      field("Nama perniagaan", "setName", s.businessName) +
      field("E-mel", "setEmail", s.email, "email") +
      field("WhatsApp", "setPhone", s.whatsapp, "tel") +
      '<div class="field"><label for="setAddress">Alamat pickup</label>' +
      '<textarea id="setAddress" name="address">' + esc(s.pickupAddress) + "</textarea></div>" +
      '<button class="btn btn--primary btn--sm" type="submit">Simpan tetapan</button>' +
      "</form></div></div>" +

      '<div class="card-panel"><div class="card-panel__head"><h2>Polisi</h2></div><div class="card-panel__body" style="display:grid;gap:.9rem">' +
      '<div class="field"><label for="setLead">Masa siap minimum (hari)</label>' +
      '<input id="setLead" name="lead" type="number" min="1" max="14" value="2"></div>' +
      '<div class="field"><label for="setRefine">Had penghalusan imej</label>' +
      '<input id="setRefine" name="refine" type="number" min="1" max="10" value="' + s.maxRefinements + '"></div>' +
      '<label class="check"><input type="checkbox" checked disabled><span>Keperluan consent WhatsApp (wajib, tidak boleh dimatikan)</span></label>' +
      '<label class="check"><input type="checkbox" disabled><span>Lulus pesanan automatik (sentiasa dimatikan)</span></label>' +
      '<p class="hint">Pelulusan automatik sengaja tidak tersedia — setiap sebut harga memerlukan keputusan florist.</p>' +
      "</div></div></div>";
  }

  function field(label, id, value, type) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + "</label>" +
      '<input id="' + id + '" name="' + id + '" type="' + (type || "text") + '" value="' + esc(value) + '"></div>';
  }

  /* ---------- Router ---------- */
  var SECTIONS = {
    overview: overview, orders: orders, order: orderSection, quotes: quotes,
    flowers: flowers, options: options, pricing: pricing, customers: customers,
    payments: payments, delivery: delivery, notifications: notifications, settings: settings
  };

  var current = "overview";

  function setActive(id) {
    UI.$$("[data-section]").forEach(function (b) {
      if (b.getAttribute("data-section") === id) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  }

  function render(id) {
    if (!SECTIONS[id]) id = "overview";
    current = id;
    view.innerHTML = SECTIONS[id]();
    setActive(id);
    bind();
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  /* ---------- Pengikatan ---------- */
  function bind() {
    UI.$$("[data-goto]", view).forEach(function (b) {
      b.addEventListener("click", function () { location.hash = b.getAttribute("data-goto"); });
    });

    UI.$$("[data-open-order]", view).forEach(function (el) {
      var open = function () { openDrawer(el.getAttribute("data-open-order")); };
      el.addEventListener("click", open);
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });

    if (current === "orders") {
      var search = document.getElementById("orderSearch");
      var filter = "all";
      var body = document.getElementById("orderRows");

      function paint() {
        body.innerHTML = orderRows(filter, (search.value || "").trim().toLowerCase());
        UI.$$("[data-open-order]", body).forEach(function (el) {
          el.addEventListener("click", function () { openDrawer(el.getAttribute("data-open-order")); });
        });
      }

      if (search) search.addEventListener("input", paint);
      UI.$$("[data-filter]", view).forEach(function (chip) {
        chip.addEventListener("click", function () {
          filter = chip.getAttribute("data-filter");
          UI.$$("[data-filter]", view).forEach(function (c) {
            c.setAttribute("aria-pressed", String(c === chip));
          });
          paint();
        });
      });
      paint();
    }

    UI.$$("[data-quote]", view).forEach(function (b) {
      b.addEventListener("click", function () {
        notice("Menyimpan sebut harga memerlukan endpoint /seller/quotation. Tiada harga dihantar.", "Sebut harga belum dihantar");
      });
    });

    UI.$$("[data-verify]", view).forEach(function (b) {
      b.addEventListener("click", function () {
        notice("Pengesahan bayaran mesti dibuat selepas menyemak transaksi bank. Endpoint /seller/payment/verify belum disambung — tiada status berubah.",
          "Tiada pengesahan dibuat");
      });
    });

    UI.$$("[data-reject]", view).forEach(function (b) {
      b.addEventListener("click", function () {
        notice("Menolak resit memerlukan backend. Tiada status berubah.", "Tiada perubahan");
      });
    });

    UI.$$("[data-flower-toggle]", view).forEach(function (t) {
      t.addEventListener("change", function () {
        notice("Ketersediaan bunga tidak disimpan — endpoint /seller/catalogue/update belum disambung.", "Tiada perubahan disimpan");
        t.checked = !t.checked;
      });
    });

    UI.$$("[data-edit-flower],[data-add-flower]", view).forEach(function (b) {
      b.addEventListener("click", function () {
        notice("Penyuntingan katalog memerlukan backend.", "Belum tersedia");
      });
    });

    var sf = document.getElementById("settingsForm");
    if (sf) {
      sf.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = UI.validate(sf, {
          setName: { required: true, min: 2, label: "Nama perniagaan" },
          setEmail: { required: true, type: "email", label: "E-mel" }
        });
        if (!ok) return;
        notice("Tetapan tidak disimpan — endpoint /seller/settings belum disambung.", "Tiada perubahan disimpan");
      });
    }
  }

  /* ---------- Drawer ---------- */
  var drawer = document.getElementById("orderDrawer");
  var drawerTitle = document.getElementById("drawerTitle");
  var drawerBody = document.getElementById("drawerBody");
  var lastFocus = null;

  function openDrawer(id) {
    var o = S.orders.filter(function (x) { return x.id === id; })[0];
    if (!o) return;

    lastFocus = document.activeElement;
    drawerTitle.textContent = o.id;

    drawerBody.innerHTML =
      '<img src="' + esc(o.image) + '" alt="" width="720" height="420" style="width:100%;border-radius:10px;object-fit:cover;max-height:14rem">' +
      '<div class="summary-list" style="margin-top:1rem">' +
      row("Pelanggan", o.customer) + row("Telefon", o.phone) +
      row("Reka bentuk", o.design) + row("Majlis", o.occasion) +
      row("Kaedah", o.method === "pickup" ? "Ambil sendiri" : "Penghantaran") +
      row("Slot", o.slot) + row("Jumlah", money(o.total)) +
      "</div>" +
      '<div style="margin-top:.9rem">' + pill(o.status) + "</div>" +
      '<div class="timeline" style="margin-top:1.2rem">' +
      ["Permintaan dihantar", "Semakan florist", "Sebut harga", "Bayaran", "Pengesahan manual", "Penyediaan", "Siap"].map(function (t, i) {
        return '<div class="timeline__item' + (i < 3 ? " timeline__item--done" : (i === 3 ? " timeline__item--now" : "")) + '">' +
          '<span class="timeline__dot">' + (i < 3 ? "✓" : i + 1) + "</span><div><p class='timeline__title'>" + t + "</p></div></div>";
      }).join("") + "</div>" +
      '<div class="row-actions" style="margin-top:1rem">' +
      '<button class="btn btn--primary btn--xs" type="button" data-quote="' + esc(o.id) + '">Sebut harga</button>' +
      '<button class="btn btn--ghost btn--xs" type="button" data-verify="' + esc(o.id) + '">Semak bayaran</button></div>' +
      '<p class="hint" style="margin-top:.9rem">Data contoh. Tindakan memerlukan backend.</p>';

    drawer.classList.add("is-open");
    document.body.style.overflow = "hidden";
    drawerBody.querySelectorAll("[data-quote]").forEach(function (b) {
      b.addEventListener("click", function () { notice("Sebut harga memerlukan backend.", "Belum tersedia"); });
    });
    drawerBody.querySelectorAll("[data-verify]").forEach(function (b) {
      b.addEventListener("click", function () { notice("Pengesahan bayaran manual diperlukan.", "Tiada pengesahan"); });
    });
    document.getElementById("closeDrawer").focus();
  }

  function row(k, v) {
    return '<div class="summary-list__row"><span>' + esc(k) + "</span><span>" + esc(v) + "</span></div>";
  }

  function closeDrawer() {
    drawer.classList.remove("is-open");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  document.getElementById("closeDrawer").addEventListener("click", closeDrawer);
  drawer.addEventListener("click", function (e) { if (e.target === drawer) closeDrawer(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
  });

  /* ---------- Boot ---------- */
  UI.$$("[data-section]").forEach(function (b) {
    b.addEventListener("click", function () {
      location.hash = b.getAttribute("data-section");
    });
  });

  window.addEventListener("hashchange", function () {
    render(location.hash.replace("#", "") || "overview");
  });

  render(location.hash.replace("#", "") || "overview");
})();
