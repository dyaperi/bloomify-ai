/* ============================================================
   Bloomify AI — api.js
   ------------------------------------------------------------
   Lapisan integrasi API. Dokumen kontrak endpoint ada di sini.

   PRINSIP:
   - TIADA respons palsu. Jika backend belum disambung, janji
     (promise) DITOLAK dengan kod yang jelas.
   - TIADA token palsu. Jika pengguna belum disahkan, panggilan
     yang memerlukan auth ditolak dengan AUTH_REQUIRED.
   - TIADA localStorage untuk token atau data pelanggan.

   Kontrak respons (setelah backend siap):
     { success: true,  data: {...}, request_id: "..." }
     { success: false, error: { code, message }, request_id: "..." }
   ============================================================ */

window.BloomifyAPI = (function () {
  "use strict";

  var CFG = window.BLOOMIFY_CONFIG || {};

  /* Dokumen kontrak endpoint — untuk rujukan pembangun. */
  var ENDPOINTS = {
    catalogue:        { method: "GET",  path: "/catalogue",            auth: false, desc: "Senarai bunga dan bahan yang tersedia" },
    priceEstimate:    { method: "POST", path: "/price/estimate",       auth: false, desc: "Anggaran harga daripada komponen eksplisit" },
    designGenerate:   { method: "POST", path: "/design/generate",      auth: true,  desc: "Jana imej konsep (Gemini) — pulangkan job_id" },
    designRefine:     { method: "POST", path: "/design/refine",        auth: true,  desc: "Halus imej sedia ada berdasarkan arahan" },
    designJob:        { method: "GET",  path: "/design/jobs",          auth: true,  desc: "Semak status kerja penjanaan" },
    designSave:       { method: "POST", path: "/design/save",          auth: true,  desc: "Simpan reka bentuk ke akaun" },
    designList:       { method: "GET",  path: "/design/list",          auth: true,  desc: "Reka bentuk tersimpan pengguna" },
    ordersCreate:     { method: "POST", path: "/orders/create",        auth: true,  desc: "Hantar permintaan pesanan (idempotent)" },
    ordersHistory:    { method: "GET",  path: "/orders/history",       auth: true,  desc: "Sejarah pesanan pengguna" },
    ordersTrack:      { method: "GET",  path: "/orders/track",         auth: true,  desc: "Status pesanan milik pengguna" },
    quotationRespond: { method: "POST", path: "/quotation/respond",    auth: true,  desc: "Terima atau tolak versi sebut harga" },
    paymentUpload:    { method: "POST", path: "/payment/upload",       auth: true,  desc: "Muat naik resit (bucket peribadi)" },
    deliverySlots:    { method: "GET",  path: "/delivery/slots",       auth: false, desc: "Slot pickup/penghantaran yang tersedia" },
    notifications:    { method: "GET",  path: "/notifications",        auth: true,  desc: "Notifikasi dalam aplikasi" },
    profile:          { method: "GET",  path: "/profile",              auth: true,  desc: "Profil pengguna" },
    profileUpdate:    { method: "PATCH",path: "/profile",              auth: true,  desc: "Kemas kini profil" }
  };

  function ApiError(code, message, meta) {
    this.name = "ApiError";
    this.code = code;
    this.message = message;
    this.meta = meta || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  function isConfigured() {
    return Boolean(CFG.apiBase);
  }

  /* Tiada sesi pengguna disimpan dalam pelayar pada peringkat ini.
     Fungsi ini wujud supaya pemanggil tidak menganggap auth sedia ada. */
  function getSession() {
    return null;
  }

  function call(name, payload) {
    var ep = ENDPOINTS[name];
    if (!ep) {
      return Promise.reject(new ApiError("UNKNOWN_ENDPOINT", "Endpoint tidak dikenali: " + name));
    }
    if (!isConfigured()) {
      return Promise.reject(
        new ApiError(
          "NOT_CONFIGURED",
          "Backend belum disambung. Endpoint " + ep.method + " " + ep.path + " belum tersedia.",
          { endpoint: name }
        )
      );
    }
    if (ep.auth && !getSession()) {
      return Promise.reject(
        new ApiError("AUTH_REQUIRED", "Log masuk diperlukan untuk " + ep.path + ".", { endpoint: name })
      );
    }

    var url = CFG.apiBase.replace(/\/$/, "") + ep.path;
    var options = {
      method: ep.method,
      headers: { "Content-Type": "application/json" },
      credentials: "omit"
    };
    if (payload && ep.method !== "GET") options.body = JSON.stringify(payload);

    return fetch(url, options).then(function (res) {
      return res.json().catch(function () {
        throw new ApiError("BAD_RESPONSE", "Respons bukan JSON yang sah.", { status: res.status });
      }).then(function (body) {
        if (!res.ok || !body || body.success !== true) {
          var err = (body && body.error) || {};
          throw new ApiError(err.code || "HTTP_" + res.status, err.message || "Permintaan gagal.", {
            status: res.status,
            requestId: body && body.request_id
          });
        }
        return body;
      });
    });
  }

  return {
    endpoints: ENDPOINTS,
    isConfigured: isConfigured,
    getSession: getSession,
    call: call,
    ApiError: ApiError
  };
})();
