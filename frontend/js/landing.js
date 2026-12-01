/* ============================================================
   Bloomify AI — landing.js
   ------------------------------------------------------------
   Interaksi landing page sahaja:
     1. Nav mudah alih
     2. Keadaan sticky header
     3. Reveal on scroll
     4. Kawalan scroll katalog
     5. Toast status untuk halaman yang belum dibina
     6. Tahun footer

   TIADA panggilan API, TIADA pengesahan, TIADA simulasi
   penjanaan AI atau pembayaran. Semua butang yang menuju ke
   halaman belum siap memaparkan notis status yang jujur.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Utiliti ---------- */

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ilustrasi bouquet (SVG dijana) ---------- */
  /* Ilustrasi grafik berlapis 3 ton. Bukan imej AI, bukan foto produk. */

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [
      parseInt(h.substring(0, 2), 16),
      parseInt(h.substring(2, 4), 16),
      parseInt(h.substring(4, 6), 16)
    ];
  }

  function mixHex(hex, target, t) {
    var c = hexToRgb(hex);
    var out = c.map(function (v) {
      return Math.round(v + (target - v) * t);
    });
    return (
      "#" +
      out
        .map(function (v) {
          return v.toString(16).padStart(2, "0");
        })
        .join("")
    );
  }

  /* Kelopak lebar berhujung bulat — bertindih jadi jisim bunga. */
  function petalPath(w, l) {
    return (
      "M0 0 C" + w.toFixed(2) + " " + (-l * 0.42).toFixed(2) + " " +
      (w * 0.86).toFixed(2) + " " + (-l).toFixed(2) + " 0 " + (-l).toFixed(2) +
      " C" + (-w * 0.86).toFixed(2) + " " + (-l).toFixed(2) + " " +
      (-w).toFixed(2) + " " + (-l * 0.42).toFixed(2) + " 0 0 Z"
    );
  }

  /* pseudo-random deterministik supaya ilustrasi stabil */
  function jitter(seed) {
    var x = Math.sin(seed * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function bloomGroup(cx, cy, r, base, rot, seed) {
    var deep = mixHex(base, 0, 0.16);
    var light = mixHex(base, 255, 0.3);
    var inner = mixHex(base, 255, 0.52);
    var core = mixHex(base, 0, 0.1);
    var sd = seed || 1;
    var out =
      '<g transform="translate(' + cx + " " + cy + ") rotate(" + (rot || 0) + ')">';

    for (var i = 0; i < 7; i++) {
      var a1 = (360 / 7) * i + (jitter(sd + i) - 0.5) * 10;
      var w1 = r * (1 + (jitter(sd + i * 5) - 0.5) * 0.1);
      var l1 = r * (0.94 + (jitter(sd + i * 9) - 0.5) * 0.08);
      out += '<path d="' + petalPath(w1, l1) + '" fill="' + base + '" transform="rotate(' + a1.toFixed(1) + ')"/>';
    }
    for (var j = 0; j < 5; j++) {
      var a2 = (360 / 5) * j + 34 + (jitter(sd + 30 + j) - 0.5) * 12;
      var w2 = r * (0.72 + (jitter(sd + 40 + j) - 0.5) * 0.08);
      var l2 = r * (0.62 + (jitter(sd + 50 + j) - 0.5) * 0.06);
      out += '<path d="' + petalPath(w2, l2) + '" fill="' + light + '" transform="rotate(' + a2.toFixed(1) + ')"/>';
    }
    for (var k = 0; k < 4; k++) {
      var a3 = (360 / 4) * k + 18 + (jitter(sd + 60 + k) - 0.5) * 14;
      var w3 = r * (0.46 + (jitter(sd + 70 + k) - 0.5) * 0.06);
      var l3 = r * (0.4 + (jitter(sd + 80 + k) - 0.5) * 0.05);
      out += '<path d="' + petalPath(w3, l3) + '" fill="' + inner + '" transform="rotate(' + a3.toFixed(1) + ')"/>';
    }
    out += '<circle r="' + (r * 0.09).toFixed(1) + '" fill="' + core + '" opacity="0.55"/>';
    out += "</g>";
    return out;
  }

  function leafEl(x, y, rx, ry, angle, colour, opacity) {
    return (
      '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry +
      '" fill="' + colour + '" opacity="' + (opacity || 0.5) +
      '" transform="rotate(' + angle + " " + x + " " + y + ')"/>'
    );
  }

  function stemEl(fromX, fromY, toX, toY, width, opacity) {
    var midX = (fromX + toX) / 2 + (toX - fromX) * 0.3;
    var midY = fromY - (fromY - toY) * 0.58;
    return (
      '<path d="M' + fromX + " " + fromY + " Q" + midX.toFixed(1) + " " +
      midY.toFixed(1) + " " + toX + " " + toY +
      '" fill="none" stroke="#6f9374" stroke-width="' + (width || 2) +
      '" stroke-linecap="round" opacity="' + (opacity || 0.34) + '"/>'
    );
  }

  function bouquetArt(item, index) {
    var pal = item.palette;
    var tone = item.artBase || pal[0];
    var toneSoft = mixHex(tone, 255, 0.35);
    var gid = "bg-" + item.id;
    var sway = ((index % 3) - 1) * 6;
    var out = [];

    out.push(
      '<svg class="card__art" viewBox="0 0 300 320" role="img" aria-label="Ilustrasi grafik ' +
        esc(item.name) + ' (data contoh)" preserveAspectRatio="xMidYMid slice" focusable="false">'
    );
    out.push(
      '<defs><linearGradient id="' + gid +
        '" x1="0" y1="0" x2="0.55" y2="1"><stop offset="0" stop-color="' + pal[3] +
        '"/><stop offset="1" stop-color="#fff8ed"/></linearGradient>' +
        '<filter id="sh-' + item.id +
        '" x="-30%" y="-30%" width="160%" height="160%">' +
        '<feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#40384C" flood-opacity="0.12"/>' +
        "</filter></defs>"
    );
    out.push('<rect width="300" height="320" fill="url(#' + gid + ')"/>');

    var baseX = 150;
    var baseY = 352;
    var heads;
    var buds = [];

    if (item.variant === "peony") {
      heads = [
        [108 + sway, 140, 44, tone, 6],
        [196 - sway, 132, 36, toneSoft, -12],
        [152, 206, 30, tone, 18]
      ];
      buds = [[238, 196, 9, toneSoft], [70, 202, 8, toneSoft]];
    } else if (item.variant === "spike") {
      heads = [
        [150, 184, 27, tone, 4],
        [112 + sway, 142, 19, toneSoft, -10],
        [190 - sway, 146, 18, toneSoft, 12],
        [150, 246, 18, toneSoft, -6]
      ];
      buds = [[92, 214, 8, toneSoft], [210, 220, 7, toneSoft]];
    } else {
      heads = [
        [100 + sway, 166, 23, tone, -8],
        [150, 134, 25, toneSoft, 6],
        [204 - sway, 164, 22, tone, 14],
        [124, 218, 17, toneSoft, -14],
        [180, 222, 16, toneSoft, 10]
      ];
    }

    heads.forEach(function (h) {
      out.push(stemEl(baseX, baseY, h[0], h[1] + h[2] * 0.5, 2, 0.3));
    });
    buds.forEach(function (b) {
      out.push(stemEl(baseX, baseY, b[0], b[1] + 8, 1.5, 0.24));
    });

    out.push(leafEl(118, 262, 30, 11, -26, "#8FAE93", 0.42));
    out.push(leafEl(186, 258, 28, 10, 22, "#8FAE93", 0.42));
    out.push(leafEl(150, 292, 34, 12, 3, "#8FAE93", 0.38));


    out.push('<g filter="url(#sh-' + item.id + ')">');
    heads.forEach(function (h) {
      out.push(bloomGroup(h[0], h[1], h[2], h[3], h[4], index * 7 + 3));
    });
    buds.forEach(function (b) {
      out.push(
        '<ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="' + b[2] +
        '" ry="' + (b[2] * 1.18).toFixed(1) + '" fill="' + b[3] + '"/>'
      );
    });
    out.push("</g>");
    out.push("</svg>");
    return out.join("");
  }

  /* ---------- Render katalog ---------- */

  function renderCatalogue() {
    var track = document.getElementById("catalogueTrack");
    var data = window.BLOOMIFY_SAMPLE;
    if (!track || !data) return;

    var html = data.catalogue
      .map(function (item, index) {
        var swatches = item.colours
          .map(function (c, i) {
            return (
              '<span class="swatch" style="background:' +
              item.palette[i % item.palette.length] +
              '" title="' +
              esc(c) +
              '"></span>'
            );
          })
          .join("");

        return (
          '<article class="card reveal" style="--reveal-delay:' +
          index * 60 +
          'ms">' +
          '<div class="card__media">' +
          bouquetArt(item, index) +
          '<span class="card__index">' +
          esc(item.no) +
          "</span>" +
          '<span class="card__tag"><span class="tag tag--sample">' +
          esc(data.meta.badge) +
          "</span></span>" +
          "</div>" +
          '<div class="card__body">' +
          '<h3 class="card__title">' +
          esc(item.name) +
          "</h3>" +
          '<p class="card__desc">' +
          esc(item.desc) +
          "</p>" +
          '<div class="card__swatches" aria-label="Palet warna: ' +
          esc(item.colours.join(", ")) +
          '">' +
          swatches +
          "</div>" +
          '<div class="card__foot">' +
          '<p class="card__price">RM ' +
          esc(item.priceFrom) +
          "<small>" +
          esc(data.meta.priceNote) +
          "</small></p>" +
          '<p class="card__size">Saiz ' +
          esc(item.size) +
          "</p>" +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    track.innerHTML = html;

    var note = document.getElementById("catalogueDataNote");
    if (note) note.textContent = data.meta.disclaimer;
  }

  /* ---------- 1. Nav mudah alih ---------- */

  function initNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var list = document.getElementById("primary-nav");
    if (!toggle || !list) return;

    function close() {
      toggle.setAttribute("aria-expanded", "false");
      list.classList.remove("is-open");
    }

    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      list.classList.toggle("is-open", !open);
    });

    list.addEventListener("click", function (e) {
      if (e.target.closest("a")) close();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });

    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav")) close();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) close();
    });
  }

  /* ---------- 2. Sticky header ---------- */

  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;

    var ticking = false;

    function update() {
      header.classList.toggle("is-stuck", window.scrollY > 8);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );

    update();
  }

  /* ---------- 3. Reveal on scroll ---------- */

  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
    );

    items.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- 4. Kawalan scroll katalog ---------- */

  function initCatalogueScroll() {
    var track = document.getElementById("catalogueTrack");
    var prev = document.querySelector('[data-scroll="prev"]');
    var next = document.querySelector('[data-scroll="next"]');
    if (!track || !prev || !next) return;

    function step() {
      var card = track.querySelector(".card");
      if (!card) return 320;
      var styles = window.getComputedStyle(track);
      var gap = parseFloat(styles.columnGap || styles.gap || "16") || 16;
      return card.getBoundingClientRect().width + gap;
    }

    function sync() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }

    prev.addEventListener("click", function () {
      track.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" });
    });

    next.addEventListener("click", function () {
      track.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" });
    });

    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  /* ---------- 5. Toast status ---------- */

  function initToast() {
    var toast = document.getElementById("statusToast");
    var titleEl = toast ? toast.querySelector("[data-toast-title]") : null;
    var textEl = toast ? toast.querySelector("[data-toast-text]") : null;
    if (!toast || !titleEl || !textEl) return;

    var timer = null;

    function hide() {
      toast.classList.remove("is-open");
      window.clearTimeout(timer);
    }

    function show(title, text) {
      titleEl.textContent = title;
      textEl.textContent = text;
      toast.classList.add("is-open");
      window.clearTimeout(timer);
      timer = window.setTimeout(hide, 7000);
    }

    toast.addEventListener("click", hide);

    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-notice]");
      if (!trigger) return;
      e.preventDefault();
      show(
        trigger.getAttribute("data-notice-title") || "Belum tersedia",
        trigger.getAttribute("data-notice") ||
          "Bahagian ini belum dibina dalam pratonton ini."
      );
    });
  }

  /* ---------- 6. Tahun footer ---------- */

  function initYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------- Boot ---------- */

  function init() {
    renderCatalogue();
    initNav();
    initHeader();
    initReveal();
    initCatalogueScroll();
    initToast();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
