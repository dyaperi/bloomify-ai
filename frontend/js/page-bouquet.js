/* ============================================================
   Bloomify AI — page-bouquet.js
   Butiran bouquet daripada data contoh (belum dari /catalogue).
   ============================================================ */
(function () {
  "use strict";

  var data = window.BLOOMIFY_SAMPLE;
  var UI = window.BloomifyUI;
  if (!data || !UI) return;

  var id = new URLSearchParams(window.location.search).get("id");
  var item = data.catalogue.filter(function (x) { return x.id === id; })[0];

  var detail = document.getElementById("bouquetDetail");
  var missing = document.getElementById("bouquetNotFound");

  if (!item) {
    if (detail) detail.hidden = true;
    if (missing) missing.hidden = false;
    document.title = "Bouquet tidak dijumpai — Bloomify AI";
    return;
  }

  function flowerName(typeId) {
    var f = data.flowers.filter(function (x) { return x.id === typeId; })[0];
    return f ? f.name : typeId;
  }

  var img = document.getElementById("detailImage");
  img.src = item.image;
  img.alt = item.alt;

  document.getElementById("detailName").textContent = item.name;
  document.getElementById("detailDesc").textContent = item.desc;
  document.getElementById("detailPrice").textContent = UI.formatRM(item.priceFrom);
  document.getElementById("detailOccasion").textContent = item.occasion;

  document.title = item.name + " — Bloomify AI";

  var sizes = document.getElementById("detailSizes");
  item.size.split(" · ").forEach(function (s) {
    var span = document.createElement("span");
    span.className = "chip-btn";
    span.setAttribute("aria-disabled", "true");
    span.style.cursor = "default";
    span.textContent = s;
    sizes.appendChild(span);
  });

  var sw = document.getElementById("detailSwatches");
  item.colours.forEach(function (c, i) {
    var s = document.createElement("span");
    s.className = "swatch swatch--lg";
    s.style.background = item.palette[i % item.palette.length];
    s.title = c;
    s.setAttribute("aria-label", c);
    sw.appendChild(s);
  });

  var includes = document.getElementById("detailIncludes");
  var rows = item.types.map(function (t) { return flowerName(t) + " segar"; });
  rows.push("Pembalut " + item.wrap.toLowerCase());
  rows.push("Reben dan kad ucapan (pilihan)");

  rows.forEach(function (text) {
    var li = document.createElement("li");
    li.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M3.2 8.4l3 3 6.6-7" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
    li.querySelector("span").textContent = text;
    includes.appendChild(li);
  });

  document.getElementById("detailCustomise").href =
    "/customer/studio.html?from=" + encodeURIComponent(item.id);
})();
