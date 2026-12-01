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
    catalogue:        { method: "GET",  path: "/bloomify/catalogue",          auth: false, live: true,  desc: "Senarai bunga yang tersedia" },
    priceEstimate:    { method: "POST", path: "/bloomify/price/estimate",     auth: false, live: true,  desc: "Anggaran harga daripada komponen eksplisit" },
    designGenerate:   { method: "POST", path: "/bloomify/design/generate",    auth: true,  live: true,  desc: "Jana imej konsep (Gemini) — pulangkan job_id" },
    designRefine:     { method: "POST", path: "/bloomify/design/refine",      auth: true,  live: true,  desc: "Halus imej sedia ada berdasarkan arahan" },
    designJob:        { method: "GET",  path: "/design/jobs",                 auth: true,  live: false, desc: "BELUM ADA WORKFLOW — WF07 belum dibina" },
    designSave:       { method: "POST", path: "/design/save",                 auth: true,  live: false, desc: "BELUM ADA WORKFLOW — WF14 belum dibina" },
    designList:       { method: "GET",  path: "/design/list",                 auth: true,  live: false, desc: "BELUM ADA WORKFLOW — WF18 belum dibina" },
    ordersCreate:     { method: "POST", path: "/bloomify/orders/create",      auth: true,  live: true,  desc: "Hantar permintaan pesanan (idempotent)" },
    ordersHistory:    { method: "GET",  path: "/bloomify/orders/history",     auth: true,  live: true,  desc: "Sejarah pesanan pengguna" },
    ordersTrack:      { method: "GET",  path: "/bloomify/orders/track",       auth: true,  live: true,  desc: "Status pesanan milik pengguna" },
    quotationRespond: { method: "POST", path: "/bloomify/quotation/respond",  auth: true,  live: true,  desc: "Terima atau tolak versi sebut harga" },
    paymentUpload:    { method: "POST", path: "/bloomify/payment/upload",     auth: true,  live: true,  desc: "Muat naik resit (bucket peribadi)" },
    deliverySlots:    { method: "GET",  path: "/delivery/slots",              auth: false, live: false, desc: "BELUM ADA WORKFLOW — WF14 belum dibina" },
    notifications:    { method: "GET",  path: "/bloomify/notifications",      auth: true,  live: true,  desc: "Notifikasi dalam aplikasi" },
    profile:          { method: "GET",  path: "/profile",                     auth: true,  live: false, desc: "Guna Supabase terus (auth.getProfile) — bukan n8n" },
    profileUpdate:    { method: "PATCH",path: "/profile",                     auth: true,  live: false, desc: "Guna Supabase terus (auth.updateProfile) — bukan n8n" }
  };

  function ApiError(code, message, meta) {
    this.name = "ApiError";
    this.code = code;
    this.message = message;
    this.meta = meta || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  function isConfigured() {
    /* apiBase kosong = guna proksi same-origin /api/n8n (lalai produksi). */
    return Boolean(CFG.apiBase || "/api/n8n");
  }

  /* Sesi disimpan oleh auth-service; di-cache di sini untuk panggilan pantas. */
  var _session = null;

  function getSession() {
    return _session;
  }

  function refreshSession() {
    var A = window.BloomifyAuth;
    if (!A || !A.configured) { _session = null; return Promise.resolve(null); }
    return A.getSession().then(function (s) { _session = s || null; return _session; });
  }

  function call(name, payload) {
    var ep = ENDPOINTS[name];
    if (!ep) {
      return Promise.reject(new ApiError("UNKNOWN_ENDPOINT", "Endpoint tidak dikenali: " + name));
    }
    if (ep.live === false) {
      return Promise.reject(new ApiError(
        "NOT_IMPLEMENTED",
        "Endpoint " + name + " belum mempunyai workflow n8n.",
        { endpoint: name }
      ));
    }
    if (!isConfigured()) {
      return Promise.reject(new ApiError(
        "NOT_CONFIGURED",
        "Backend belum disambung. Endpoint " + ep.method + " " + ep.path + " belum tersedia.",
        { endpoint: name }
      ));
    }

    return refreshSession().then(function (session) {
      if (ep.auth && !session) {
        throw new ApiError("AUTH_REQUIRED", "Log masuk diperlukan untuk " + ep.path + ".", { endpoint: name });
      }

      var token = session ? session.access_token : null;
      var url = CFG.apiBase.replace(/\/$/, "") + ep.path;
      var options = {
        method: ep.method,
        headers: { "Content-Type": "application/json" },
        credentials: "omit"
      };

      if (ep.method === "GET") {
        if (token) url += (url.indexOf("?") === -1 ? "?" : "&") + "access_token=" + encodeURIComponent(token);
      } else {
        /* access_token dihantar dalam badan: WF01 membacanya dari situ. */
        var body = Object.assign({}, payload || {});
        if (token) body.access_token = token;
        options.body = JSON.stringify(body);
      }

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
