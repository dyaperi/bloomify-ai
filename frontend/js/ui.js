/* ============================================================
   Bloomify AI — ui.js
   Komponen kongsi: nav, header, reveal, toast, format, borang.
   TIADA localStorage/sessionStorage. TIADA token.
   ============================================================ */

window.BloomifyUI = (function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var reduceMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  /* ---------- Format ---------- */
  /* Wang: integer sen. Tunjuk perpuluhan hanya apabila perlu,
     supaya RM 4.50 tidak dibundarkan menjadi RM 5. */
  function formatRM(sen) {
    var n = Math.round(Number(sen) || 0);
    var hasSen = n % 100 !== 0;
    return "RM " + (n / 100).toLocaleString("ms-MY", {
      minimumFractionDigits: hasSen ? 2 : 0,
      maximumFractionDigits: hasSen ? 2 : 0
    });
  }
  function formatRM2(sen) {
    var n = Number(sen) || 0;
    return "RM " + (n / 100).toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------- Toast ---------- */
  var toastState = { timer: null };

  function ensureToast() {
    var t = document.getElementById("statusToast");
    if (t) return t;
    t = document.createElement("div");
    t.className = "toast";
    t.id = "statusToast";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    t.innerHTML = '<strong data-toast-title></strong><span data-toast-text></span>';
    document.body.appendChild(t);
    return t;
  }

  function toast(title, text, tone) {
    var t = ensureToast();
    t.className = "toast" + (tone ? " toast--" + tone : "");
    t.querySelector("[data-toast-title]").textContent = title;
    t.querySelector("[data-toast-text]").textContent = text;
    t.classList.add("is-open");
    window.clearTimeout(toastState.timer);
    toastState.timer = window.setTimeout(function () { t.classList.remove("is-open"); }, 7000);
    t.onclick = function () { t.classList.remove("is-open"); };
  }

  /* ---------- Nav & header ---------- */
  function initChrome() {
    var toggle = $("[data-nav-toggle]");
    var list = $("#primary-nav");

    if (toggle && list) {
      var close = function () {
        toggle.setAttribute("aria-expanded", "false");
        list.classList.remove("is-open");
      };
      toggle.addEventListener("click", function () {
        var open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!open));
        list.classList.toggle("is-open", !open);
      });
      list.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
      document.addEventListener("click", function (e) { if (!e.target.closest(".nav")) close(); });
      window.addEventListener("resize", function () { if (window.innerWidth > 900) close(); });
    }

    var header = $("[data-header]");
    if (header) {
      var ticking = false;
      var update = function () {
        header.classList.toggle("is-stuck", window.scrollY > 8);
        ticking = false;
      };
      window.addEventListener("scroll", function () {
        if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
      }, { passive: true });
      update();
    }

    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());

    $$(".reveal").forEach(function (el) {
      if (reduceMotion || !("IntersectionObserver" in window)) { el.classList.add("is-visible"); return; }
    });

    if (!reduceMotion && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
      $$(".reveal").forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- Notis [data-notice] ---------- */
  function initNotices() {
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-notice]");
      if (!trigger || trigger.tagName === "FORM") return;
      e.preventDefault();
      toast(
        trigger.getAttribute("data-notice-title") || "Belum tersedia",
        trigger.getAttribute("data-notice") || "Ciri ini belum disambungkan.",
        "notice"
      );
    });
  }

  /* ---------- Borang ---------- */
  function setFieldError(field, message) {
    var wrap = field.closest(".field") || field.parentElement;
    var err = wrap ? wrap.querySelector(".field__error") : null;
    if (message) {
      field.setAttribute("aria-invalid", "true");
      if (err) { err.textContent = message; err.hidden = false; }
    } else {
      field.removeAttribute("aria-invalid");
      if (err) { err.textContent = ""; err.hidden = true; }
    }
  }

  function clearErrors(form) {
    $$(".field__error", form).forEach(function (e) { e.textContent = ""; e.hidden = true; });
    $$("[aria-invalid]", form).forEach(function (f) { f.removeAttribute("aria-invalid"); });
  }

  /* Pengesahan asas — dikongsi semua borang.
     peraturan: { fieldName: { required, type, min, max, match, label } } */
  function validate(form, rules) {
    clearErrors(form);
    var firstBad = null;

    Object.keys(rules).forEach(function (name) {
      var r = rules[name];
      var field = form.elements[name];
      if (!field) return;
      var value = (field.value || "").trim();
      var msg = "";

      if (r.required && !value) {
        msg = (r.label || name) + " diperlukan.";
      } else if (value) {
        if (r.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          msg = "Masukkan alamat e-mel yang sah.";
        } else if (r.type === "phone" && !/^(\+?6?0)?[0-9\s-]{8,14}$/.test(value.replace(/\s/g, ""))) {
          msg = "Masukkan nombor telefon yang sah.";
        } else if (r.min && value.length < r.min) {
          msg = (r.label || name) + " mesti sekurang-kurangnya " + r.min + " aksara.";
        } else if (r.match && form.elements[r.match] && form.elements[r.match].value !== value) {
          msg = "Nilai tidak sepadan.";
        } else if (r.checked && field.type === "checkbox" && !field.checked) {
          msg = r.label || "Sila tandakan.";
        }
      }

      if (!msg && r.checked && field.type === "checkbox" && !field.checked) {
        msg = r.label || "Sila tandakan untuk meneruskan.";
      }

      if (msg) {
        if (field.type === "checkbox") {
          var wrap = field.closest(".check") || field.parentElement;
          var err = wrap.querySelector(".field__error");
          if (err) { err.textContent = msg; err.hidden = false; }
        } else {
          setFieldError(field, msg);
        }
        if (!firstBad) firstBad = field;
      }
    });

    if (firstBad) { firstBad.focus(); return false; }
    return true;
  }

  function setBusy(btn, busy, busyText) {
    if (!btn) return;
    if (busy) {
      btn.dataset.originalText = btn.innerHTML;
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      if (busyText) btn.textContent = busyText;
    } else {
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
      if (btn.dataset.originalText) {
        btn.innerHTML = btn.dataset.originalText;
        delete btn.dataset.originalText;
      }
    }
  }

  function init() {
    initChrome();
    initNotices();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    $: $, $$: $$,
    formatRM: formatRM,
    formatRM2: formatRM2,
    toast: toast,
    validate: validate,
    setFieldError: setFieldError,
    clearErrors: clearErrors,
    setBusy: setBusy,
    reduceMotion: reduceMotion
  };
})();
