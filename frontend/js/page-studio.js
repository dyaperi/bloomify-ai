/* ============================================================
   Bloomify AI — page-studio.js
   ------------------------------------------------------------
   Logik studio: pilihan komponen + anggaran harga deterministik.

   PENTING:
   - Anggaran dikira daripada harga bahan contoh (sen).
   - AI TIDAK menentukan harga; florist mengesahkan sebut harga.
   - "Jana imej" TIDAK menjana imej: Gemini belum disambung.
   - Tiada localStorage; keadaan hanya dalam memori halaman.
   ============================================================ */
(function () {
  "use strict";

  var D = window.BLOOMIFY_SAMPLE;
  var UI = window.BloomifyUI;
  var API = window.BloomifyAPI;
  if (!D || !UI) return;

  var CARD_PRICE = 150;

  var state = {
    occasion: "",
    flowers: {},
    size: "",
    palettes: [],
    wrap: "",
    ribbon: "tiada",
    card: "",
    budget: "",
    notes: ""
  };

  var el = {
    occasions: document.getElementById("occasionOptions"),
    flowers: document.getElementById("flowerList"),
    sizes: document.getElementById("sizeOptions"),
    palettes: document.getElementById("paletteOptions"),
    wraps: document.getElementById("wrapOptions"),
    ribbons: document.getElementById("ribbonOptions"),
    card: document.getElementById("cardMessage"),
    cardCount: document.getElementById("cardCount"),
    budget: document.getElementById("budget"),
    notes: document.getElementById("notes"),
    rows: document.getElementById("estimateRows"),
    total: document.getElementById("estimateTotal"),
    budgetNote: document.getElementById("budgetNote"),
    generate: document.getElementById("generateBtn"),
    refine: document.getElementById("refineBtn"),
    refineText: document.getElementById("refineText"),
    save: document.getElementById("saveDesignBtn"),
    cont: document.getElementById("continueBtn"),
    previewEmpty: document.getElementById("previewEmpty"),
    flowerError: document.getElementById("flowerError")
  };

  var money = function (sen) { return UI.formatRM(sen); };

  /* ---------- Render pilihan ---------- */

  function radioCard(name, value, title, meta, checked) {
    return (
      '<label class="option">' +
      '<input type="radio" name="' + name + '" value="' + value + '"' +
      (checked ? " checked" : "") + ">" +
      '<span class="option__title">' + title + "</span>" +
      (meta ? '<span class="option__meta">' + meta + "</span>" : "") +
      "</label>"
    );
  }

  function renderOptions() {
    el.occasions.innerHTML = D.occasions.map(function (o, i) {
      return radioCard("occasion", o, o, "", i === 0);
    }).join("");
    if (!state.occasion) state.occasion = D.occasions[0];

    el.sizes.innerHTML = D.sizes.map(function (s) {
      return radioCard("size", s.id, s.name, s.note + " · +" + money(s.add), s.id === "M");
    }).join("");
    if (!state.size) state.size = "M";

    el.wraps.innerHTML = D.wrappings.map(function (w) {
      return radioCard("wrap", w.id, w.name, "+" + money(w.add), w.id === "tisu");
    }).join("");
    if (!state.wrap) state.wrap = "tisu";

    el.ribbons.innerHTML = D.ribbons.map(function (r) {
      return radioCard("ribbon", r.id, r.name, r.add ? "+" + money(r.add) : "Percuma", r.id === "tiada");
    }).join("");

    el.palettes.innerHTML = D.palettes.map(function (p) {
      return (
        '<label class="palette-chip">' +
        '<input type="checkbox" name="palette" value="' + p.id + '">' +
        '<span class="palette-chip__dot" style="--c:' + p.hex + '"></span>' +
        '<span>' + p.name + "</span></label>"
      );
    }).join("");

    el.flowers.innerHTML = D.flowers.map(function (f) {
      return (
        '<div class="flower-row" data-flower="' + f.id + '">' +
        '<span class="flower-row__dot" style="--c:' + f.colour + '"></span>' +
        '<span class="flower-row__name">' + f.name +
        '<span class="flower-row__price">' + money(f.unit) + " / tangkai</span></span>" +
        '<div class="stepper">' +
        '<button type="button" data-step="-1" aria-label="Kurangkan ' + f.name + '">−</button>' +
        '<input type="number" min="0" max="40" value="0" inputmode="numeric" ' +
        'aria-label="Kuantiti ' + f.name + '" data-flower-input="' + f.id + '">' +
        '<button type="button" data-step="1" aria-label="Tambah ' + f.name + '">+</button>' +
        "</div></div>"
      );
    }).join("");
  }

  /* ---------- Kiraan ---------- */

  function flowerLines() {
    return D.flowers
      .filter(function (f) { return (state.flowers[f.id] || 0) > 0; })
      .map(function (f) {
        return { label: f.name + " × " + state.flowers[f.id], amount: f.unit * state.flowers[f.id] };
      });
  }

  function sizeObj() { return D.sizes.filter(function (s) { return s.id === state.size; })[0]; }
  function wrapObj() { return D.wrappings.filter(function (w) { return w.id === state.wrap; })[0]; }
  function ribbonObj() { return D.ribbons.filter(function (r) { return r.id === state.ribbon; })[0]; }

  function compute() {
    var rows = flowerLines();
    var s = sizeObj();
    if (s && s.add) rows.push({ label: "Saiz " + s.name, amount: s.add });
    var w = wrapObj();
    if (w) rows.push({ label: w.name, amount: w.add });
    var r = ribbonObj();
    if (r && r.add) rows.push({ label: r.name, amount: r.add });
    if (state.card.trim()) rows.push({ label: "Kad ucapan", amount: CARD_PRICE });

    var total = rows.reduce(function (sum, x) { return sum + x.amount; }, 0);
    return { rows: rows, total: total };
  }

  function flowerCount() {
    return Object.keys(state.flowers).reduce(function (n, k) { return n + (state.flowers[k] || 0); }, 0);
  }

  /* ---------- Paparan ---------- */

  function update() {
    var calc = compute();

    el.rows.innerHTML = calc.rows.length
      ? calc.rows.map(function (x) {
          return '<div class="summary-list__row"><span>' + x.label + "</span><span>" +
            money(x.amount) + "</span></div>";
        }).join("")
      : '<div class="summary-list__row"><span>Pilih komponen untuk melihat anggaran</span><span>—</span></div>';

    el.total.textContent = money(calc.total);

    var budget = Number(state.budget);
    if (budget > 0) {
      var over = calc.total > budget * 100;
      el.budgetNote.hidden = false;
      el.budgetNote.className = "estimate-note " + (over ? "estimate-note--over" : "estimate-note--ok");
      el.budgetNote.textContent = over
        ? "Anggaran melebihi bajet anda sebanyak " + money(calc.total - budget * 100) +
          ". Florist boleh cadangkan alternatif."
        : "Anggaran masih dalam bajet anda.";
    } else {
      el.budgetNote.hidden = true;
    }

    el.cardCount.textContent = String(state.card.length);

    /* Teruskan ke pesanan hanya apabila komponen asas lengkap */
    var ready = flowerCount() > 0 && state.size && state.wrap;
    el.cont.setAttribute("aria-disabled", String(!ready));
    el.cont.href = ready ? "/customer/checkout.html?" + queryString() : "#";
    el.cont.classList.toggle("is-disabled", !ready);
  }

  function queryString() {
    var fl = Object.keys(state.flowers)
      .filter(function (k) { return state.flowers[k] > 0; })
      .map(function (k) { return k + ":" + state.flowers[k]; })
      .join(",");
    var q = new URLSearchParams();
    q.set("occ", state.occasion);
    q.set("size", state.size);
    q.set("wrap", state.wrap);
    q.set("rib", state.ribbon);
    q.set("fl", fl);
    q.set("total", String(compute().total));
    if (state.card.trim()) q.set("card", "1");
    return q.toString();
  }

  /* ---------- Peristiwa ---------- */

  el.occasions.addEventListener("change", function (e) {
    if (e.target.name === "occasion") { state.occasion = e.target.value; update(); }
  });

  el.sizes.addEventListener("change", function (e) {
    if (e.target.name === "size") { state.size = e.target.value; update(); }
  });

  el.wraps.addEventListener("change", function (e) {
    if (e.target.name === "wrap") { state.wrap = e.target.value; update(); }
  });

  el.ribbons.addEventListener("change", function (e) {
    if (e.target.name === "ribbon") { state.ribbon = e.target.value; update(); }
  });

  el.palettes.addEventListener("change", function (e) {
    if (e.target.name !== "palette") return;
    state.palettes = UI.$$('input[name="palette"]:checked', el.palettes)
      .map(function (i) { return i.value; });
    update();
  });

  el.flowers.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-step]");
    if (!btn) return;
    var row = btn.closest(".flower-row");
    var id = row.getAttribute("data-flower");
    var input = row.querySelector("input");
    var next = Math.max(0, Math.min(40, (parseInt(input.value, 10) || 0) + Number(btn.getAttribute("data-step"))));
    input.value = String(next);
    state.flowers[id] = next;
    if (el.flowerError) el.flowerError.hidden = true;
    update();
  });

  el.flowers.addEventListener("input", function (e) {
    var input = e.target.closest("[data-flower-input]");
    if (!input) return;
    var v = Math.max(0, Math.min(40, parseInt(input.value, 10) || 0));
    state.flowers[input.getAttribute("data-flower-input")] = v;
    update();
  });

  el.card.addEventListener("input", function () {
    state.card = el.card.value;
    update();
  });

  el.budget.addEventListener("input", function () {
    state.budget = el.budget.value;
    update();
  });

  el.notes.addEventListener("input", function () { state.notes = el.notes.value; });

  /* ---------- Tindakan ---------- */

  function generationUnavailable() {
    return API && !API.isConfigured();
  }

  el.generate.addEventListener("click", function () {
    if (flowerCount() === 0) {
      if (el.flowerError) el.flowerError.hidden = false;
      UI.toast("Bunga belum dipilih", "Pilih sekurang-kurangnya satu bunga sebelum menjana imej.", "notice");
      el.flowers.scrollIntoView({ block: "center", behavior: UI.reduceMotion ? "auto" : "smooth" });
      return;
    }

    var payload = {
      occasion: state.occasion,
      size: state.size,
      wrap: state.wrap,
      ribbon: state.ribbon,
      notes: state.notes || "",
      budget: state.budget ? Math.round(Number(state.budget) * 100) : null,
      palette: (state.palettes && state.palettes[0]) || "lavender",
      flowers: Object.keys(state.flowers).map(function (id) {
        return { id: id, quantity: state.flowers[id] };
      })
    };

    /* Mod demo: AI hidup dimatikan (ALLOW_LIVE_AI=false) — papar contoh pra-jana.
       Tiada rangkaian, tiada kos, tiada kebergantungan pada backend. */
    if (window.BLOOMIFY_DEMO && window.BLOOMIFY_LIVE_AI !== true) {
      renderDemo(payload, "demo");
      return;
    }

    var auth = window.BloomifyAuth;
    if (!auth || typeof auth.getSession !== "function") {
      renderDemo(payload, "no_auth_module");
      return;
    }
    auth.getSession().then(function (session) {
      if (!session) {
        UI.toast("Log masuk diperlukan", "Log masuk untuk menjana imej bouquet.", "notice");
        location.assign("/customer/login.html?next=" + encodeURIComponent("/customer/studio.html"));
        return;
      }

      var label = el.generate.textContent;
      el.generate.disabled = true;
      el.generate.textContent = "Menjana…";

      fetch("/api/design/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().then(function (b) { return { status: r.status, body: b }; }); })
        .then(function (out) {
          el.generate.disabled = false;
          el.generate.textContent = label;
          var b = out.body;

          if (!b || b.success !== true) {
            var code = b && b.error && b.error.code;
            if (out.status === 429) {
              UI.toast("Had dicapai", "Had harian penjanaan anda telah dicapai. Cuba lagi esok.", "danger");
              return;
            }
            /* AI hidup dimatikan atau gagal — tunjuk contoh demo berlabel. */
            renderDemo(payload, code);
            return;
          }

          renderResult(b);
          UI.toast("Imej dijana", "Anggaran " + money(b.estimate.total_sen) + " · baki " +
            (b.quota.limit - b.quota.used) + " penjanaan hari ini.", "success");
        })
        .catch(function () {
          el.generate.disabled = false;
          el.generate.textContent = label;
          UI.toast("Ralat rangkaian", "Imej tidak dijana. Cuba lagi.", "danger");
        });
    });
  });

  /* Contoh demo berlabel — BUKAN penjanaan langsung */
  function renderDemo(payload, code) {
    var DD = window.BLOOMIFY_DEMO;
    if (!DD) { UI.toast("Tidak dijana", "AI dimatikan dan tiada imej demo.", "danger"); return; }

    var flowerNames = Object.keys(state.flowers).map(function (id) {
      var f = (D.flowers || []).filter(function (x) { return x.id === id; })[0];
      return f ? f.name : id;
    });

    var hit = DD.pick({
      palette: payload.palette,
      occasion: payload.occasion,
      wrap: payload.wrap,
      ribbon: payload.ribbon,
      flowerNames: flowerNames
    });

        var host = el.previewEmpty.parentElement;
    var img = host.querySelector("#aiImage");
    if (!img) {
      img = document.createElement("img");
      img.id = "aiImage";
      img.className = "studio-preview__img";
      img.alt = "Contoh reka bentuk bouquet (imej demo)";
      img.style.cssText = "width:100%;border-radius:var(--radius-lg);display:block";
      host.insertBefore(img, el.previewEmpty);
    }
    img.src = hit.src;
    img.hidden = false;
    el.previewEmpty.hidden = true;

    var badge = host.querySelector("#demoBadge");
    if (!badge) {
      badge = document.createElement("p");
      badge.id = "demoBadge";
      badge.style.cssText = "margin:.6rem 0 0;font-size:.74rem;letter-spacing:.08em;" +
        "text-transform:uppercase;color:var(--plum);background:var(--lav-100);" +
        "display:inline-block;padding:.25rem .6rem;border-radius:999px";
      host.insertBefore(badge, img.nextSibling);
    }
    badge.textContent = "Contoh reka bentuk AI (pra-jana)";

    var desc = host.querySelector("#aiDescription");
    if (!desc) {
      desc = document.createElement("p");
      desc.id = "aiDescription";
      desc.style.cssText = "margin-top:.7rem;font-size:.88rem;color:var(--text-soft)";
      host.appendChild(desc);
    }
    desc.textContent = hit.meta.style + " — padanan " +
      (payload.occasion || "majlis") + ", palet " + (payload.palette || "lavender") +
      ". Imej contoh sedia ada untuk demo, bukan dijana secara langsung.";

    UI.toast("Imej contoh dipaparkan", "Penjanaan AI hidup dimatikan untuk demo.", "notice");
  }

  /* Papar imej + deskripsi + anggaran sebenar daripada server */
  function renderResult(b) {
    var host = el.previewEmpty.parentElement;
    var img = host.querySelector("#aiImage");
    if (!img) {
      img = document.createElement("img");
      img.id = "aiImage";
      img.className = "studio-preview__img";
      img.alt = "Pratonton bouquet yang dijana AI";
      img.style.cssText = "width:100%;border-radius:var(--radius-lg);display:block";
      host.insertBefore(img, el.previewEmpty);
    }

    if (b.image) {
      img.src = b.image;
      img.hidden = false;
      el.previewEmpty.hidden = true;
    } else {
      img.hidden = true;
      el.previewEmpty.hidden = false;
      el.previewEmpty.querySelector(".studio-preview__title").textContent = "Imej tidak dijana";
      el.previewEmpty.querySelector(".studio-preview__text").textContent = b.note || "Model tidak memulangkan imej.";
    }

    var desc = host.querySelector("#aiDescription");
    if (!desc) {
      desc = document.createElement("p");
      desc.id = "aiDescription";
      desc.className = "studio-preview__caption";
      desc.style.cssText = "margin-top:.9rem;font-size:.9rem;color:var(--text-soft)";
      host.appendChild(desc);
    }
    desc.textContent = b.description + " Anggaran " + money(b.estimate.total_sen) +
      " — florist akan mengesahkan.";
  }

  el.refine.addEventListener("click", function () {
    UI.toast("Belum tersedia", "Penghalusan imej memerlukan imej asal yang telah dijana.", "notice");
  });

  el.save.addEventListener("click", function () {
    var auth = window.BloomifyAuth;
    if (!auth || !auth.getSession) {
      UI.toast("Log masuk diperlukan", "Log masuk untuk menyimpan reka bentuk.", "notice");
      return;
    }
    auth.getSession().then(function (session) {
      if (!session) {
        UI.toast("Log masuk diperlukan", "Log masuk untuk menyimpan reka bentuk.", "notice");
        location.assign("/customer/login.html?next=" + encodeURIComponent("/customer/studio.html"));
        return;
      }
      var names = Object.keys(state.flowers).map(function (id) {
        var f = (D.flowers || []).filter(function (x) { return x.id === id; })[0];
        return (f ? f.name : id) + " ×" + state.flowers[id];
      }).join(", ");

      var count = window.BloomifySaved.add(session.user.id, {
        occasion: state.occasion,
        palette: (state.palettes && state.palettes[0]) || "lavender",
        size: state.size,
        wrap: state.wrap,
        ribbon: state.ribbon,
        notes: state.notes || "",
        flowers: names,
        totalSen: Number(String(el.total.textContent).replace(/[^0-9]/g, "")) || 0
      });

      UI.toast("Disimpan", "Reka bentuk disimpan pada peranti ini (" + count + " simpanan).", "success");
    });
  });

  el.cont.addEventListener("click", function (e) {
    if (el.cont.getAttribute("aria-disabled") === "true") {
      e.preventDefault();
      UI.toast("Belum lengkap", "Pilih bunga, saiz dan pembalut sebelum meneruskan.", "notice");
    }
  });

  /* ---------- Pra-isi daripada butiran bouquet ---------- */

  function prefillFrom() {
    var fromId = new URLSearchParams(window.location.search).get("from");
    if (!fromId) return;
    var item = D.catalogue.filter(function (x) { return x.id === fromId; })[0];
    if (!item) return;

    state.occasion = item.occasion;
    var occRadio = el.occasions.querySelector('input[value="' + item.occasion + '"]');
    if (occRadio) occRadio.checked = true;

    item.types.forEach(function (t) {
      if (!state.flowers[t]) return;
      state.flowers[t] = 6;
      var row = el.flowers.querySelector('[data-flower="' + t + '"]');
      if (row) row.querySelector("input").value = "6";
    });

    var wrapMap = { Kraft: "kraft", Linen: "linen", "Tisu putih": "tisu", Hitam: "hitam" };
    if (wrapMap[item.wrap]) {
      state.wrap = wrapMap[item.wrap];
      var w = el.wraps.querySelector('input[value="' + state.wrap + '"]');
      if (w) w.checked = true;
    }

    update();
    UI.toast("Reka bentuk dimulakan", "Komponen daripada " + item.name + " telah dipilih.", "notice");
  }

  renderOptions();
  prefillFrom();
  update();
})();
