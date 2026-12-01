/* ============================================================
   Bloomify AI - landing.js
   ------------------------------------------------------------
   Interaksi landing page sahaja:
     1. Render kad katalog (data contoh)
     2. Nav mudah alih
     3. Keadaan sticky header
     4. Reveal on scroll
     5. Kawalan scroll katalog
     6. Toast status untuk halaman yang belum dibina
     7. Tahun footer

   TIADA panggilan API, TIADA pengesahan, TIADA simulasi
   penjanaan AI atau pembayaran.
   ============================================================ */

(function () {
  "use strict";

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

  /* ---------- 1. Render katalog ---------- */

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
          '<img src="' +
          esc(item.image) +
          '" alt="' +
          esc(item.alt) +
          '" width="720" height="778" loading="lazy" decoding="async">' +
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
  }

  /* ---------- 2. Nav mudah alih ---------- */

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

  /* ---------- 3. Sticky header ---------- */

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

  /* ---------- 4. Reveal on scroll ---------- */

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
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );

    items.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- 5. Kawalan scroll katalog ---------- */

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

  /* ---------- 6. Toast status ---------- */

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

  /* ---------- 7. Tahun footer ---------- */

  function initYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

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
