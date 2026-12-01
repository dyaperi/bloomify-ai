/* ============================================================
   Bloomify AI — sample-data.js
   ------------------------------------------------------------
   DATA CONTOH SAHAJA (SAMPLE DATA ONLY).
   Nama, harga, penerangan dan imej di bawah adalah contoh untuk
   pratonton reka bentuk. Ia BUKAN katalog sebenar dan tidak
   disambungkan kepada mana-mana API atau pangkalan data.

   Imej: stok foto berlesen Pexels — lihat docs/image-credits.md.
   Imej ini adalah KONSEP, bukan bouquet sebenar florist.
   ============================================================ */

window.BLOOMIFY_SAMPLE = (function () {
  "use strict";

  var catalogue = [
    {
      id: "sample-01",
      no: "01",
      name: "Sunrise Cream",
      desc: "Ros krim dan pic dengan eucalyptus, dibalut kertas kraft. Hangat, bersahaja, mudah dibawa.",
      priceFrom: 168,
      size: "S · M",
      colours: ["Ivory", "Peach", "Sage"],
      palette: ["#F3E7D3", "#E8C9A0", "#7E8F63", "#FBF3E6"],
      image: "assets/images/bouquet-01.jpg",
      alt: "Bouquet ros krim dan pic dengan eucalyptus dalam balutan kertas kraft",
      occasion: "Hari jadi"
    },
    {
      id: "sample-02",
      no: "02",
      name: "Lavender Haze",
      desc: "Lavender kering dibalut kain putih dan reben. Wangi tenang, gaya minimalis.",
      priceFrom: 155,
      size: "S · M · L",
      colours: ["Lavender", "Mauve", "White"],
      palette: ["#B7A6C9", "#8E7BA8", "#E8E1F0", "#CFC3DE"],
      image: "assets/images/bouquet-02.jpg",
      alt: "Bouquet lavender kering dibalut kain putih dengan reben",
      occasion: "Anniversary"
    },
    {
      id: "sample-03",
      no: "03",
      name: "Sage & Ivory",
      desc: "Putih, statice ungu dan eucalyptus pada kertas putih. Segar, bertekstur, seimbang.",
      priceFrom: 195,
      size: "M · L",
      colours: ["Ivory", "Sage", "Lilac"],
      palette: ["#9DBBA0", "#C9A9DB", "#FFFFFF", "#EAF0E8"],
      image: "assets/images/bouquet-03.jpg",
      alt: "Bouquet putih dan ungu dengan eucalyptus pada latar putih",
      occasion: "Konvo"
    },
    {
      id: "sample-04",
      no: "04",
      name: "Blush Carnation",
      desc: "Carnation blush berlapis dalam tisu putih. Lembut, klasik, sesuai untuk hadiah.",
      priceFrom: 178,
      size: "M · L · XL",
      colours: ["Blush", "Rose", "Cream"],
      palette: ["#F3C3CE", "#E9A7B8", "#FDF4F6", "#D98CA0"],
      image: "assets/images/bouquet-04.jpg",
      alt: "Bouquet carnation blush dibalut tisu putih",
      occasion: "Lamaran"
    },
    {
      id: "sample-05",
      no: "05",
      name: "Dusk Bloom",
      desc: "Peony merah gelap dalam balutan hitam dengan kad kecil. Dramatik, untuk majlis malam.",
      priceFrom: 245,
      size: "M · L",
      colours: ["Plum", "Crimson", "Ink"],
      palette: ["#402E3A", "#C4405E", "#6B1F33", "#F0D9DE"],
      image: "assets/images/bouquet-05.jpg",
      alt: "Bouquet peony merah gelap dalam balutan kertas hitam",
      occasion: "Gala"
    },
    {
      id: "sample-06",
      no: "06",
      name: "Little Meadow",
      desc: "Chamomile dan daisy kecil — ringan seperti memetik bunga di padang. Kecil dan ceria.",
      priceFrom: 138,
      size: "S",
      colours: ["White", "Honey", "Green"],
      palette: ["#FFFDF6", "#F2D24C", "#A8C09A", "#EFE6CF"],
      image: "assets/images/bouquet-06.jpg",
      alt: "Bouquet chamomile dan daisy kecil",
      occasion: "Terima kasih"
    }
  ];

  var meta = {
    isSample: true,
    badge: "Data contoh",
    imageNote: "Imej konsep",
    priceNote: "Anggaran contoh",
    disclaimer:
      "Nama, harga dan imej di atas adalah contoh untuk pratonton reka bentuk. Katalog sebenar akan dipaparkan apabila kedai dibuka."
  };

  return { catalogue: catalogue, meta: meta };
})();
