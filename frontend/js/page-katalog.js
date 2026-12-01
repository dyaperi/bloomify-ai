/* ============================================================
   Bloomify AI — page-katalog.js
   Katalog penuh: carian, penapis majlis, susunan.
   Data = contoh tempatan (belum disambung ke /catalogue).
   ============================================================ */
(function () {
  "use strict";

  var data = window.BLOOMIFY_SAMPLE;
  var C = window.BloomifyCards;
  if (!data || !C) return;

  var grid = document.getElementById("catalogueGrid");
  var empty = document.getElementById("catalogueEmpty");
  var countEl = document.getElementById("resultCount");
  var search = document.getElementById("catalogueSearch");
  var sort = document.getElementById("catalogueSort");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-occasion]"));
  var resetBtn = document.getElementById("clearFilters");

  var state = { q: "", occasion: "Semua", sort: "default" };

  function matches(item) {
    if (state.occasion !== "Semua" && item.occasion !== state.occasion) return false;
    if (!state.q) return true;
    var hay = (item.name + " " + item.desc + " " + item.occasion + " " + item.colours.join(" ") +
      " " + item.types.join(" ")).toLowerCase();
    return hay.indexOf(state.q) !== -1;
  }

  function sorted(items) {
    var arr = items.slice();
    if (state.sort === "price-asc") arr.sort(function (a, b) { return a.priceFrom - b.priceFrom; });
    if (state.sort === "price-desc") arr.sort(function (a, b) { return b.priceFrom - a.priceFrom; });
    if (state.sort === "name") arr.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return arr;
  }

  function render() {
    var items = sorted(data.catalogue.filter(matches));

    grid.innerHTML = items.map(function (it) {
      return C.bouquet(it, { href: "/customer/bouquet.html?id=" + encodeURIComponent(it.id) });
    }).join("");

    empty.hidden = items.length !== 0;
    countEl.textContent = items.length + " daripada " + data.catalogue.length + " bouquet contoh";
    if (resetBtn) resetBtn.hidden = !(state.q || state.occasion !== "Semua" || state.sort !== "default");
  }

  if (search) {
    search.addEventListener("input", function () {
      state.q = search.value.trim().toLowerCase();
      render();
    });
  }

  if (sort) {
    sort.addEventListener("change", function () { state.sort = sort.value; render(); });
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.occasion = chip.getAttribute("data-occasion");
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      render();
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      state = { q: "", occasion: "Semua", sort: "default" };
      if (search) search.value = "";
      if (sort) sort.value = "default";
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c.getAttribute("data-occasion") === "Semua"));
      });
      render();
      if (search) search.focus();
    });
  }

  render();
})();
