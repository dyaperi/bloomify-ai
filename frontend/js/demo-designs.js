/* ============================================================
   Bloomify AI — demo-designs.js
   Imej contoh pra-sedia untuk demo (8 variasi).
   Imej ini ialah contoh yang disediakan, BUKAN dijana secara
   langsung semasa demo. Dipaparkan dengan label jelas.
   ============================================================ */
/* AI hidup dimatikan untuk demo. Tetapkan true hanya selepas kuota Gemini dibuka. */
window.BLOOMIFY_LIVE_AI = false;

window.BLOOMIFY_DEMO = (function () {
  var DESIGNS = [
    { file: "demo-01.jpg", palette: "lavender", occasions: ["Ulang tahun", "Terima kasih"],
      flowers: ["Rose krim", "Lisianthus lavender"], style: "Hand-tied klasik", wrap: "kertas kraf", ribbon: "satin" },
    { file: "demo-02.jpg", palette: "sage", occasions: ["Tahniah", "Graduasi"],
      flowers: ["Eucalyptus sage", "Baby's breath"], style: "Rustik hijau", wrap: "kertas kraf", ribbon: "jute" },
    { file: "demo-03.jpg", palette: "blush", occasions: ["Cinta", "Hari Jadi"],
      flowers: ["Carnation merah jambu", "Rose krim"], style: "Romantik pastel", wrap: "tisu", ribbon: "satin" },
    { file: "demo-04.jpg", palette: "putih", occasions: ["Maaf", "Simpati"],
      flowers: ["Rose krim", "Baby's breath"], style: "Lembut krim", wrap: "tisu", ribbon: "satin" },
    { file: "demo-05.jpg", palette: "plum", occasions: ["Ulang tahun", "Cinta"],
      flowers: ["Ranunculus plum", "Eucalyptus sage"], style: "Editorial gelap", wrap: "kertas kraf", ribbon: "baldu" },
    { file: "demo-06.jpg", palette: "lavender", occasions: ["Hari Jadi", "Tahniah"],
      flowers: ["Lisianthus lavender", "Eucalyptus sage"], style: "Tinggi berlapis", wrap: "kertas kraf", ribbon: "satin" },
    { file: "demo-07.jpg", palette: "sage", occasions: ["Terima kasih", "Graduasi"],
      flowers: ["Eucalyptus sage", "Rose krim"], style: "Isian hijau", wrap: "tisu", ribbon: "jute" },
    { file: "demo-08.jpg", palette: "blush", occasions: ["Maaf", "Ulang tahun"],
      flowers: ["Carnation merah jambu", "Baby's breath"], style: "Bulat padat", wrap: "tisu", ribbon: "satin" }
  ];

  function score(d, sel) {
    var s = 0;
    if (sel.palette && d.palette === sel.palette) s += 5;
    if (sel.occasion && d.occasions.indexOf(sel.occasion) !== -1) s += 3;
    if (sel.wrap && d.wrap === sel.wrap) s += 1;
    if (sel.ribbon && d.ribbon === sel.ribbon) s += 1;
    if (sel.flowerNames) {
      d.flowers.forEach(function (f) { if (sel.flowerNames.indexOf(f) !== -1) s += 2; });
    }
    return s;
  }

  function pick(sel) {
    var best = DESIGNS[0], bestScore = -1;
    DESIGNS.forEach(function (d) {
      var s = score(d, sel || {});
      if (s > bestScore) { bestScore = s; best = d; }
    });
    return { src: "/assets/images/demo/" + best.file, meta: best, score: bestScore };
  }

  return { designs: DESIGNS, pick: pick };
})();
