/* ============================================================
   Bloomify AI — landing.js
   Hanya kandungan khusus landing page: kad katalog + kawalan tatal.
   Nav, header, reveal dan toast dikendalikan oleh ui.js.
   ============================================================ */
(function () {
  "use strict";

  var D = window.BLOOMIFY_SAMPLE;
  var C = window.BloomifyCards;
  var UI = window.BloomifyUI;

  function renderCatalogue() {
    var track = document.getElementById("catalogueTrack");
    if (!track || !D || !C) return;

    track.innerHTML = D.catalogue.map(function (item) {
      return C.bouquet(item, { href: "/customer/bouquet.html?id=" + encodeURIComponent(item.id) });
    }).join("");

    var note = document.getElementById("catalogueDataNote");
    if (note) note.textContent = D.meta.disclaimer;
  }

  function initScroll() {
    var track = document.getElementById("catalogueTrack");
    var prev = document.querySelector('[data-scroll="prev"]');
    var next = document.querySelector('[data-scroll="next"]');
    if (!track || !prev || !next) return;

    var reduce = UI ? UI.reduceMotion : false;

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
      track.scrollBy({ left: -step(), behavior: reduce ? "auto" : "smooth" });
    });
    next.addEventListener("click", function () {
      track.scrollBy({ left: step(), behavior: reduce ? "auto" : "smooth" });
    });

    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  function init() {
    renderCatalogue();
    initScroll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
