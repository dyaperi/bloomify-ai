/* ============================================================
   Bloomify AI — config.js
   ------------------------------------------------------------
   Konfigurasi AWAM sahaja. Fail ini dihantar ke pelayar, jadi
   ia TIDAK BOLEH mengandungi apa-apa rahsia.

   DIBENARKAN di sini:
     - URL awam n8n webhook base (bukan token)
     - Supabase URL + publishable/anon key (memang awam)

   DILARANG di sini:
     - Supabase service_role key
     - DeepSeek / Gemini API key
     - WhatsApp Cloud API token
     - mana-mana password

   Semua nilai dibiarkan kosong sehingga backend disediakan.
   Apabila kosong, modul API akan melaporkan "belum disambung"
   dan bukan memalsukan kejayaan.
   ============================================================ */

window.BLOOMIFY_CONFIG = {
  /* Kosong = belum dikonfigurasi */
  apiBase: "",              // cth. "https://n8n.contoh.com/webhook"
  supabaseUrl: "",
  supabasePublishableKey: "",

  appName: "Bloomify AI",
  currency: "MYR",
  locale: "ms-MY",
  timezone: "Asia/Kuala_Lumpur",

  /* Bendera paparan — bukan pengesahan kesediaan backend */
  features: {
    auth: false,
    catalogue: false,
    studio: false,
    orders: false,
    payments: false,
    notifications: false
  }
};
