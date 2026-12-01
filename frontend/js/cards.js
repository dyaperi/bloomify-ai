/* ============================================================
   Bloomify AI — cards.js
   Render kad bouquet kongsi (katalog, hasil carian, contoh).
   ============================================================ */
window.BloomifyCards = (function () {
  "use strict";

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function price(sen) {
    var n = Math.round(sen || 0);
    var hasSen = n % 100 !== 0;
    return "RM " + (n / 100).toLocaleString("ms-MY", {
      minimumFractionDigits: hasSen ? 2 : 0,
      maximumFractionDigits: hasSen ? 2 : 0
    });
  }

  function bouquet(item, opts) {
    var o = opts || {};
    var meta = (window.BLOOMIFY_SAMPLE || {}).meta || {};
    var tag = o.hideTag
      ? ""
      : '<span class="card__tag"><span class="tag tag--sample">' +
        esc(meta.badge || "Data contoh") + "</span></span>";

    var swatches = item.colours
      .map(function (c, i) {
        return '<span class="swatch" style="background:' +
          item.palette[i % item.palette.length] + '" title="' + esc(c) + '"></span>';
      })
      .join("");

    var inner =
      '<div class="card__media">' +
      '<img src="' + esc(item.image) + '" alt="' + esc(item.alt) +
      '" width="720" height="778" loading="lazy" decoding="async">' +
      '<span class="card__index">' + esc(item.no) + "</span>" + tag + "</div>" +
      '<div class="card__body">' +
      '<h3 class="card__title">' + esc(item.name) + "</h3>" +
      '<p class="card__desc">' + esc(item.desc) + "</p>" +
      '<div class="card__swatches" aria-label="Palet: ' + esc(item.colours.join(", ")) + '">' +
      swatches + "</div>" +
      '<div class="card__foot">' +
      '<p class="card__price">' + price(item.priceFrom) +
      "<small>" + esc(meta.priceNote || "Anggaran contoh") + "</small></p>" +
      '<p class="card__size">Saiz ' + esc(item.size) + "</p>" +
      "</div></div>";

    if (o.href) {
      return '<a class="card card--link" href="' + esc(o.href) +
        '" aria-label="Lihat ' + esc(item.name) + '">' + inner + "</a>";
    }
    return '<article class="card">' + inner + "</article>";
  }

  return { bouquet: bouquet, esc: esc };
})();
