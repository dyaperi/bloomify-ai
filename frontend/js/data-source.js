/* ============================================================
   Bloomify AI — data-source.js
   ------------------------------------------------------------
   Satu tempat untuk memutuskan: API sebenar atau data contoh.

   - Jika `apiBase` dikonfigurasi DAN endpoint berjaya → source:"api"
   - Jika gagal → source:"sample" + sebab ralat (tiada kejayaan palsu)
   - Jika belum dikonfigurasi → source:"sample", tiada panggilan dibuat
   ============================================================ */
window.BloomifyData = (function () {
  "use strict";

  function sampleCatalogue() {
    var D = window.BLOOMIFY_SAMPLE;
    return D ? D.catalogue : [];
  }

  function catalogue() {
    var API = window.BloomifyAPI;
    if (!API || !API.isConfigured()) {
      return Promise.resolve({ source: "sample", items: sampleCatalogue(), reason: "not_configured" });
    }
    return API.call("catalogue")
      .then(function (res) {
        var items = (res && res.data && (res.data.items || res.data)) || [];
        if (!Array.isArray(items) || !items.length) {
          return { source: "sample", items: sampleCatalogue(), reason: "empty_response" };
        }
        return { source: "api", items: items };
      })
      .catch(function (err) {
        return {
          source: "sample",
          items: sampleCatalogue(),
          reason: (err && err.code) || "api_error"
        };
      });
  }

  return { catalogue: catalogue };
})();
