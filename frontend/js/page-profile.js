/* ============================================================
   Bloomify AI — page-profile.js
   Profil pelanggan: baca & simpan melalui Supabase (RLS v3).
   Hanya full_name, phone, whatsapp_consent boleh ditulis.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var form = document.getElementById("profileForm");
  if (!form) return;

  var nameI = document.getElementById("pfName");
  var emailI = document.getElementById("pfEmail");
  var phoneI = document.getElementById("pfPhone");
  var waI = form.querySelector('input[name="whatsapp"]');
  var submit = form.querySelector('button[type="submit"]');
  var loading = true;

  function waitAuth() {
    return new Promise(function (res) {
      if (window.BloomifyAuth) return res(window.BloomifyAuth);
      window.addEventListener("bloomify:auth-ready", function () {
        res(window.BloomifyAuth || null);
      }, { once: true });
      setTimeout(function () { res(window.BloomifyAuth || null); }, 5000);
    });
  }

  function lockReadonly() {
    form.querySelectorAll("input, button").forEach(function (el) { el.disabled = true; });
  }

  function fill(user, profile) {
    emailI.value = user.email || "";
    /* Jika profil kosong, guna metadata pendaftaran sebagai nilai awal */
    var meta = user.user_metadata || {};
    nameI.value = (profile && profile.full_name) || meta.full_name || "";
    phoneI.value = (profile && profile.phone) || meta.phone || "";
    waI.checked = Boolean(profile && profile.whatsapp_consent);
    loading = false;
  }

  waitAuth().then(function (auth) {
    if (!auth || !auth.configured) {
      lockReadonly();
      UI.toast("Tidak tersedia", "Supabase belum dikonfigurasikan.", "notice");
      return;
    }

    auth.getSession().then(function (session) {
      if (!session) { lockReadonly(); return; }

      auth.getProfile().then(function (res) {
        if (!res.ok) {
          /* Sesi ada tetapi profil tidak dapat dibaca */
          emailI.value = session.user.email || "";
          loading = false;
          UI.toast("Gagal memuatkan", "Profil tidak dapat dibaca. Cuba muat semula halaman.", "danger");
          return;
        }
        fill(res.user, res.profile);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (loading) return;

      var ok = UI.validate(form, {
        name: { required: true, min: 2, label: "Nama" },
        phone: { type: "phone", label: "Nombor telefon" }
      });
      if (!ok) return;

      UI.setBusy(submit, true, "Menyimpan…");
      auth.updateProfile({
        full_name: nameI.value,
        phone: phoneI.value,
        whatsapp_consent: waI.checked
      }).then(function (res) {
        UI.setBusy(submit, false);
        if (!res.ok) {
          var msg = res.code === "42501"
            ? "Akaun ini tiada kebenaran mengemas kini profil. Hubungi pemilik."
            : "Profil tidak dapat disimpan. Cuba lagi.";
          UI.toast("Tidak disimpan", msg, "danger");
          return;
        }
        UI.toast("Disimpan", "Perubahan profil anda telah disimpan.", "success");
      }).catch(function () {
        UI.setBusy(submit, false);
        UI.toast("Ralat rangkaian", "Semak sambungan anda dan cuba lagi.", "danger");
      });
    });
  });
})();
