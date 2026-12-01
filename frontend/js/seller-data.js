/* ============================================================
   Bloomify AI — seller-data.js
   SEMUA DATA CONTOH untuk dashboard penjual.
   Tiada data pelanggan sebenar. Nama & nombor adalah rekaan.
   ============================================================ */

window.BLOOMIFY_SELLER = (function () {
  "use strict";

  var orders = [
    { id:"BLM-2026-0142", customer:"Siti Nurhaliza", phone:"012-345 6789", design:"Blush Carnation · M",
      occasion:"Lamaran", status:"payment_under_review", method:"pickup", slot:"1 Dis, 15:00",
      total:19600, created:"29 Nov", image:"/assets/images/bouquet-04.jpg" },
    { id:"BLM-2026-0141", customer:"Ahmad Faiz", phone:"017-882 4410", design:"Dusk Bloom · L",
      occasion:"Majlis rasmi", status:"quotation_pending", method:"delivery", slot:"2 Dis, 11:00",
      total:28700, created:"29 Nov", image:"/assets/images/bouquet-05.jpg" },
    { id:"BLM-2026-0140", customer:"Nur Aisyah", phone:"013-220 7755", design:"Lavender Haze · S",
      occasion:"Anniversary", status:"preparing", method:"pickup", slot:"1 Dis, 10:00",
      total:15500, created:"28 Nov", image:"/assets/images/bouquet-02.jpg" },
    { id:"BLM-2026-0139", customer:"Lim Wei Sheng", phone:"016-771 3020", design:"Sage & Ivory · M",
      occasion:"Konvo", status:"submitted", method:"delivery", slot:"3 Dis, 14:00",
      total:19500, created:"28 Nov", image:"/assets/images/bouquet-03.jpg" },
    { id:"BLM-2026-0138", customer:"Farah Imani", phone:"019-664 2211", design:"Sunrise Cream · S",
      occasion:"Hari jadi", status:"payment_verified", method:"pickup", slot:"1 Dis, 16:00",
      total:16800, created:"27 Nov", image:"/assets/images/bouquet-01.jpg" },
    { id:"BLM-2026-0137", customer:"Kavitha R.", phone:"012-990 8843", design:"Little Meadow · S",
      occasion:"Terima kasih", status:"ready", method:"pickup", slot:"30 Nov, 12:00",
      total:13800, created:"26 Nov", image:"/assets/images/bouquet-06.jpg" },
    { id:"BLM-2026-0136", customer:"Hafiz Roslan", phone:"018-321 5590", design:"Blush Carnation · L",
      occasion:"Lamaran", status:"out_for_delivery", method:"delivery", slot:"1 Dis, 09:00",
      total:23800, created:"26 Nov", image:"/assets/images/bouquet-04.jpg" },
    { id:"BLM-2026-0135", customer:"Tan Mei Ling", phone:"011-2203 4477", design:"Lavender Haze · M",
      occasion:"Anniversary", status:"completed", method:"delivery", slot:"29 Nov, 13:00",
      total:18100, created:"25 Nov", image:"/assets/images/bouquet-02.jpg" }
  ];

  var statusMeta = {
    submitted:            { label:"Permintaan baharu", group:"wait" },
    revision_requested:   { label:"Minta semakan",     group:"wait" },
    quotation_pending:    { label:"Sebut harga",       group:"draft" },
    pending_payment:      { label:"Menunggu bayaran",  group:"wait" },
    payment_under_review: { label:"Semak bayaran",     group:"wait" },
    payment_verified:     { label:"Bayaran disahkan",  group:"ok" },
    preparing:            { label:"Disediakan",        group:"draft" },
    ready:                { label:"Sedia",             group:"ok" },
    out_for_delivery:     { label:"Dalam penghantaran",group:"draft" },
    completed:            { label:"Selesai",           group:"ok" },
    cancelled:            { label:"Dibatalkan",        group:"off" }
  };

  var flowers = [
    { name:"Ros",         price:450,  stock:"Tersedia", available:true,  colour:"#E9A7B8" },
    { name:"Peony",       price:1200, stock:"Terhad",   available:true,  colour:"#F3C3CE" },
    { name:"Carnation",   price:380,  stock:"Tersedia", available:true,  colour:"#F5CDD5" },
    { name:"Tulip",       price:650,  stock:"Tersedia", available:true,  colour:"#F2C9DA" },
    { name:"Ranunculus",  price:900,  stock:"Habis",    available:false, colour:"#FBE6EA" },
    { name:"Lavender",    price:700,  stock:"Tersedia", available:true,  colour:"#B7A6C9" },
    { name:"Statice",     price:420,  stock:"Tersedia", available:true,  colour:"#C9A9DB" },
    { name:"Eucalyptus",  price:300,  stock:"Tersedia", available:true,  colour:"#8FAE93" },
    { name:"Chamomile",   price:350,  stock:"Terhad",   available:true,  colour:"#F2D24C" },
    { name:"Daisy",       price:300,  stock:"Tersedia", available:true,  colour:"#FFFDF6" }
  ];

  var options = {
    sizes: [
      { name:"Kecil",     note:"8–12 tangkai",  add:0 },
      { name:"Sederhana", note:"15–20 tangkai", add:1200 },
      { name:"Besar",     note:"24–30 tangkai", add:2600 },
      { name:"Grand",     note:"35+ tangkai",   add:4200 }
    ],
    wrappings: [
      { name:"Kertas kraft",  add:300 },
      { name:"Tisu putih",    add:350 },
      { name:"Kertas sutera", add:650 },
      { name:"Kain linen",    add:800 },
      { name:"Kertas hitam",  add:400 }
    ],
    ribbons: [
      { name:"Tiada reben",  add:0 },
      { name:"Reben satin",  add:250 },
      { name:"Reben sutera", add:450 }
    ]
  };

  var zones = [
    { name:"Zon A — 5 km",  fee:800,  slots:4, active:true },
    { name:"Zon B — 10 km", fee:1500, slots:3, active:true },
    { name:"Zon C — 15 km", fee:2200, slots:2, active:true },
    { name:"Luar kawasan",  fee:0,    slots:0, active:false }
  ];

  var slots = [
    { date:"1 Dis", time:"10:00 – 12:00", booked:2, capacity:3 },
    { date:"1 Dis", time:"12:00 – 14:00", booked:3, capacity:3 },
    { date:"1 Dis", time:"14:00 – 16:00", booked:1, capacity:3 },
    { date:"1 Dis", time:"16:00 – 18:00", booked:0, capacity:2 },
    { date:"2 Dis", time:"10:00 – 12:00", booked:0, capacity:3 }
  ];

  var customers = [
    { name:"Siti Nurhaliza", phone:"012-345 6789", email:"siti.n@contoh.com", orders:3, spent:52400, since:"Okt 2026" },
    { name:"Ahmad Faiz",     phone:"017-882 4410", email:"faiz.a@contoh.com", orders:1, spent:28700, since:"Nov 2026" },
    { name:"Nur Aisyah",     phone:"013-220 7755", email:"aisyah@contoh.com", orders:5, spent:81200, since:"Jul 2026" },
    { name:"Lim Wei Sheng",  phone:"016-771 3020", email:"ws.lim@contoh.com", orders:2, spent:39000, since:"Sep 2026" },
    { name:"Farah Imani",    phone:"019-664 2211", email:"farah.i@contoh.com",orders:1, spent:16800, since:"Nov 2026" }
  ];

  var receipts = [
    { order:"BLM-2026-0142", amount:19600, ref:"DuitNow 8823114", uploaded:"29 Nov, 09:05",
      aiStatus:"Sepadan", aiNote:"Jumlah dan rujukan sepadan dengan sebut harga.", verified:false },
    { order:"BLM-2026-0138", amount:16800, ref:"Maybank 5512 0934", uploaded:"28 Nov, 18:22",
      aiStatus:"Perlu semakan", aiNote:"Rujukan tidak dijumpai pada sebut harga.", verified:false }
  ];

  var notifications = [
    { when:"Hari ini, 09:12", event:"Permintaan baharu", target:"BLM-2026-0139", channel:"in-app", status:"dihantar" },
    { when:"Hari ini, 08:40", event:"Resit dimuat naik", target:"BLM-2026-0142", channel:"WhatsApp", status:"dihantar" },
    { when:"Semalam, 17:30", event:"Sebut harga dihantar", target:"BLM-2026-0141", channel:"WhatsApp", status:"dihantar" },
    { when:"Semalam, 11:02", event:"Bayaran disahkan", target:"BLM-2026-0138", channel:"in-app", status:"dihantar" },
    { when:"28 Nov, 16:45", event:"Pesanan sedia", target:"BLM-2026-0137", channel:"WhatsApp", status:"gagal — tiada consent" }
  ];

  var settings = {
    businessName:"Bloomify AI (contoh)",
    email:"hello@contoh.com",
    whatsapp:"012-000 0000",
    pickupAddress:"Alamat pickup akan dipaparkan selepas diisi",
    leadTime:"2 hari",
    maxRefinements:3,
    whatsappConsentRequired:true,
    autoApproveOrders:false
  };

  return {
    orders: orders, statusMeta: statusMeta, flowers: flowers, options: options,
    zones: zones, slots: slots, customers: customers, receipts: receipts,
    notifications: notifications, settings: settings
  };
})();
