/* ============================================================
   Bloomify AI — sample-data.js
   ------------------------------------------------------------
   DATA CONTOH SAHAJA (SAMPLE DATA ONLY).
   Semua nama bouquet, harga dan penerangan di bawah adalah
   rekaan untuk tujuan pratonton reka bentuk. Ia BUKAN katalog
   sebenar dan tidak disambungkan kepada mana-mana Data Table
   atau API.

   Apabila WF02 (Catalogue Retrieval) dibina, fail ini akan
   digantikan dengan panggilan sebenar ke endpoint /catalogue.
   Harga sebenar mesti datang dari Data Table `flowers` &
   `materials` sebagai integer sen — bukan dari fail ini.
   ============================================================ */

window.BLOOMIFY_SAMPLE = (function () {
  "use strict";

  /**
   * Setiap item:
   *  id       - pengecam stabil (bukan ID sebenar dari DB)
   *  no       - nombor paparan
   *  name     - nama bouquet (contoh)
   *  desc     - penerangan ringkas (contoh)
   *  priceFrom- harga contoh dalam Ringgit (PAPARAN SAHAJA)
   *  size     - julat saiz contoh
   *  colours  - nama warna untuk label swatch
   *  palette  - hex untuk latar ilustrasi SVG
   *  artBase   - warna asas bunga (kontras, untuk ilustrasi)
   *  variant  - corak komposisi ilustrasi
   *  occasion - majlis sasaran (contoh)
   */
  const catalogue = [
    {
      id: "sample-01",
      artBase: "#E4B951",
      no: "01",
      name: "Sunrise Mimosa",
      desc: "Ros putih lembut dengan eustoma kuning cerah dan baby's breath — ringan, cerah, untuk pagi yang bermula baik.",
      priceFrom: 168,
      size: "S · M",
      colours: ["Ivory", "Butter", "Sage"],
      palette: ["#f7f0e2", "#e8c97a", "#b9cdb4", "#f0d9d0"],
      variant: "spray",
      occasion: "Hari jadi"
    },
    {
      id: "sample-02",
      artBase: "#AE8CC9",
      no: "02",
      name: "Lavender Haze",
      desc: "Lavender Perancis, statice ungu dan silver dollar eucalyptus — wangi tenang, sedikit pudar, sangat memikat.",
      priceFrom: 195,
      size: "S · M · L",
      colours: ["Lavender", "Mauve", "Silver"],
      palette: ["#cdb4db", "#a98cc0", "#c9cfc4", "#e6dcf0"],
      variant: "spike",
      occasion: "Anniversary"
    },
    {
      id: "sample-03",
      artBase: "#93B894",
      no: "03",
      name: "Sage & Ivory",
      desc: "Ros ivory padat dengan carnation hijau sage dan ruscus — bersih, botani, sesuai untuk majlis formal.",
      priceFrom: 210,
      size: "M · L",
      colours: ["Ivory", "Sage", "Cream"],
      palette: ["#f6f1e4", "#b8d8ba", "#d9d2bf", "#e9eee2"],
      variant: "peony",
      occasion: "Konvo"
    },
    {
      id: "sample-04",
      artBase: "#E8A0B4",
      no: "04",
      name: "Peony Blush",
      desc: "Peony blush berlapis dengan ranunculus dan astrantia halus — mewah, lembut, untuk momen yang ditunggu.",
      priceFrom: 285,
      size: "M · L · XL",
      colours: ["Blush", "Rose", "Cream"],
      palette: ["#f5cdd5", "#e6a7b6", "#fbeadd", "#d9b9c5"],
      variant: "peony",
      occasion: "Lamaran"
    },
    {
      id: "sample-05",
      artBase: "#6B4A63",
      no: "05",
      name: "Dusk Bloom",
      desc: "Calla plum, dahlia burgundy dan bupleurum — gelap, dramatik, dengan sedikit kilauan mewah.",
      priceFrom: 245,
      size: "M · L",
      colours: ["Plum", "Burgundy", "Olive"],
      palette: ["#40384c", "#6d4a63", "#7f8f6b", "#cbb7d4"],
      variant: "spike",
      occasion: "Gala"
    },
    {
      id: "sample-06",
      artBase: "#E2C169",
      no: "06",
      name: "Little Meadow",
      desc: "Daisy, chamomile dan solidago — seperti memetik bunga di padang. Kecil, ceria, mudah dibawa.",
      priceFrom: 138,
      size: "S",
      colours: ["White", "Honey", "Green"],
      palette: ["#fffaf0", "#e9d08a", "#a9c4a4", "#f2e3c6"],
      variant: "spray",
      occasion: "Terima kasih"
    }
  ];

  /** Label & nota yang dipaparkan di UI — supaya data contoh jelas. */
  const meta = {
    isSample: true,
    badge: "Data contoh",
    priceNote: "Anggaran contoh",
    disclaimer:
      "Nama, harga dan penerangan di atas adalah data contoh untuk pratonton reka bentuk. Katalog sebenar akan datang dari Data Table selepas WF02 dibina."
  };

  return { catalogue: catalogue, meta: meta };
})();
