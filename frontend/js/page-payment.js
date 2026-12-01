/* ============================================================
   Bloomify AI — page-payment.js
   ------------------------------------------------------------
   Muat naik resit: pengesahan fail dalam pelayar sahaja.
   TIADA muat naik berlaku. TIADA bayaran disahkan.
   ============================================================ */
(function () {
  "use strict";
  var UI = window.BloomifyUI;
  if (!UI) return;

  var MAX = 5 * 1024 * 1024;
  var TYPES = ["image/jpeg", "image/png", "application/pdf"];

  var input = document.getElementById("receiptFile");
  var preview = document.getElementById("uploadPreview");
  var previewImg = document.getElementById("previewImg");
  var previewName = document.getElementById("previewName");
  var previewSize = document.getElementById("previewSize");
  var fileError = document.getElementById("fileError");
  var removeBtn = document.getElementById("removeFile");
  var form = document.getElementById("uploadForm");
  var objectUrl = null;

  /* Kosongkan input & pratonton. TIDAK menyentuh mesej ralat —
     pemanggil yang menguruskan paparan ralat. */
  function clearFile() {
    input.value = "";
    preview.hidden = true;
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    previewImg.removeAttribute("src");
    previewImg.hidden = false;
  }

  function fail(message) {
    clearFile();
    fileError.textContent = message;
    fileError.hidden = false;
  }

  function human(bytes) {
    return bytes > 1024 * 1024
      ? (bytes / (1024 * 1024)).toFixed(1) + " MB"
      : Math.round(bytes / 1024) + " KB";
  }

  input.addEventListener("change", function () {
    fileError.hidden = true;
    var file = input.files && input.files[0];
    if (!file) return;

    if (TYPES.indexOf(file.type) === -1) {
      fail("Jenis fail tidak diterima. Guna JPG, PNG atau PDF.");
      return;
    }
    if (file.size > MAX) {
      fail("Fail terlalu besar (" + human(file.size) + "). Maksimum 5 MB.");
      return;
    }

    previewName.textContent = file.name;
    previewSize.textContent = human(file.size) + " · " + (file.type === "application/pdf" ? "PDF" : "Imej");

    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (file.type.indexOf("image/") === 0) {
      objectUrl = URL.createObjectURL(file);
      previewImg.src = objectUrl;
      previewImg.hidden = false;
    } else {
      previewImg.removeAttribute("src");
      previewImg.hidden = true;
    }
    preview.hidden = false;
  });

  removeBtn.addEventListener("click", function () { clearFile(); fileError.hidden = true; });

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var hasFile = input.files && input.files.length > 0;
    if (!hasFile) {
      fileError.textContent = "Pilih fail resit terlebih dahulu.";
      fileError.hidden = false;
      input.focus();
      return;
    }

    var ok = UI.validate(form, {
      reference: { required: true, min: 4, label: "Rujukan transaksi" }
    });
    if (!ok) return;

    UI.toast(
      "Resit belum dihantar",
      "Fail disemak dalam pelayar sahaja. Storan peribadi Supabase belum disambung — tiada muat naik berlaku dan status bayaran tidak berubah.",
      "notice"
    );

    var note = document.createElement("div");
    note.className = "alert alert--warn";
    note.style.marginTop = "1rem";
    note.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M8 1.9l6.1 10.6H1.9z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M8 6.2v3.3M8 11.4v.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' +
      "<span><strong>Tiada apa-apa dihantar.</strong> Resit anda kekal dalam pelayar sahaja. " +
      "Status bayaran masih <em>menunggu</em> sehingga florist mengesahkan transaksi bank.</span>";
    var old = form.querySelector(".upload-note");
    if (old) old.remove();
    note.classList.add("upload-note");
    form.appendChild(note);
  });
})();
