/* ============================================================
   Bloomify AI — sample-data.js
   ------------------------------------------------------------
   SEMUA data di sini ialah DATA CONTOH untuk pratonton reka bentuk.
   Ia bukan katalog sebenar, bukan harga sebenar, dan tidak
   disambungkan kepada mana-mana API atau Data Table.

   Imej: stok berlesen Pexels (lihat docs/image-credits.md).
   ============================================================ */

window.BLOOMIFY_SAMPLE = (function () {
  "use strict";

  var catalogue = [
    { id:"sample-01", no:"01", name:"Sunrise Cream",
      desc:"Ros krim dan pic dengan eucalyptus, dibalut kertas kraft. Hangat, bersahaja, mudah dibawa.",
      priceFrom:16800, size:"S · M", colours:["Ivory","Peach","Sage"],
      palette:["#F3E7D3","#E8C9A0","#7E8F63","#FBF3E6"],
      image:"/assets/images/bouquet-01.jpg",
      alt:"Bouquet ros krim dan pic dengan eucalyptus dalam balutan kertas kraft",
      occasion:"Hari jadi", types:["ros","eucalyptus"], wrap:"Kraft" },

    { id:"sample-02", no:"02", name:"Lavender Haze",
      desc:"Lavender kering dibalut kain putih dan reben. Wangi tenang, gaya minimalis.",
      priceFrom:15500, size:"S · M · L", colours:["Lavender","Mauve","White"],
      palette:["#B7A6C9","#8E7BA8","#E8E1F0","#CFC3DE"],
      image:"/assets/images/bouquet-02.jpg",
      alt:"Bouquet lavender kering dibalut kain putih dengan reben",
      occasion:"Anniversary", types:["lavender"], wrap:"Linen" },

    { id:"sample-03", no:"03", name:"Sage & Ivory",
      desc:"Putih, statice ungu dan eucalyptus pada kertas putih. Segar, bertekstur, seimbang.",
      priceFrom:19500, size:"M · L", colours:["Ivory","Sage","Lilac"],
      palette:["#9DBBA0","#C9A9DB","#FFFFFF","#EAF0E8"],
      image:"/assets/images/bouquet-03.jpg",
      alt:"Bouquet putih dan ungu dengan eucalyptus pada latar putih",
      occasion:"Konvo", types:["statice","eucalyptus","ros"], wrap:"Tisu putih" },

    { id:"sample-04", no:"04", name:"Blush Carnation",
      desc:"Carnation blush berlapis dalam tisu putih. Lembut, klasik, sesuai untuk hadiah.",
      priceFrom:17800, size:"M · L · XL", colours:["Blush","Rose","Cream"],
      palette:["#F3C3CE","#E9A7B8","#FDF4F6","#D98CA0"],
      image:"/assets/images/bouquet-04.jpg",
      alt:"Bouquet carnation blush dibalut tisu putih",
      occasion:"Lamaran", types:["carnation"], wrap:"Tisu putih" },

    { id:"sample-05", no:"05", name:"Dusk Bloom",
      desc:"Peony merah gelap dalam balutan hitam dengan kad kecil. Dramatik, untuk majlis malam.",
      priceFrom:24500, size:"M · L", colours:["Plum","Crimson","Ink"],
      palette:["#402E3A","#C4405E","#6B1F33","#F0D9DE"],
      image:"/assets/images/bouquet-05.jpg",
      alt:"Bouquet peony merah gelap dalam balutan kertas hitam",
      occasion:"Gala", types:["peony"], wrap:"Hitam" },

    { id:"sample-06", no:"06", name:"Little Meadow",
      desc:"Chamomile dan daisy kecil — ringan seperti memetik bunga di padang. Kecil dan ceria.",
      priceFrom:13800, size:"S", colours:["White","Honey","Green"],
      palette:["#FFFDF6","#F2D24C","#A8C09A","#EFE6CF"],
      image:"/assets/images/bouquet-06.jpg",
      alt:"Bouquet chamomile dan daisy kecil",
      occasion:"Terima kasih", types:["chamomile","daisy"], wrap:"Kraft" }
  ];

  /* Harga bahan — SAMPEL. Unit: sen (integer). */
  var flowers = [
    { id:"ros",        name:"Ros",        unit:450,  colour:"#E9A7B8" },
    { id:"peony",      name:"Peony",      unit:1200, colour:"#F3C3CE" },
    { id:"carnation",  name:"Carnation",  unit:380,  colour:"#F5CDD5" },
    { id:"tulip",      name:"Tulip",      unit:650,  colour:"#F2C9DA" },
    { id:"ranunculus", name:"Ranunculus", unit:900,  colour:"#FBE6EA" },
    { id:"lavender",   name:"Lavender",   unit:700,  colour:"#B7A6C9" },
    { id:"statice",    name:"Statice",    unit:420,  colour:"#C9A9DB" },
    { id:"eucalyptus", name:"Eucalyptus", unit:300,  colour:"#8FAE93" },
    { id:"chamomile",  name:"Chamomile",  unit:350,  colour:"#F2D24C" },
    { id:"daisy",      name:"Daisy",      unit:300,  colour:"#FFFDF6" }
  ];

  var sizes = [
    { id:"S",  name:"Kecil",  note:"8–12 tangkai",  add:0 },
    { id:"M",  name:"Sederhana", note:"15–20 tangkai", add:1200 },
    { id:"L",  name:"Besar",  note:"24–30 tangkai", add:2600 },
    { id:"XL", name:"Grand",  note:"35+ tangkai",   add:4200 }
  ];

  var wrappings = [
    { id:"kraft",  name:"Kertas kraft",  add:300 },
    { id:"tisu",   name:"Tisu putih",    add:350 },
    { id:"sutera", name:"Kertas sutera", add:650 },
    { id:"linen",  name:"Kain linen",    add:800 },
    { id:"hitam",  name:"Kertas hitam",  add:400 }
  ];

  var ribbons = [
    { id:"tiada",   name:"Tiada reben",  add:0 },
    { id:"satin",   name:"Reben satin",  add:250 },
    { id:"sutera",  name:"Reben sutera", add:450 }
  ];

  var occasions = ["Hari jadi","Anniversary","Konvo","Lamaran","Terima kasih","Majlis rasmi","Get well"];

  var palettes = [
    { id:"blush",    name:"Blush",    hex:"#F3C3CE" },
    { id:"lavender", name:"Lavender", hex:"#CDB4DB" },
    { id:"sage",     name:"Sage",     hex:"#B8D8BA" },
    { id:"cream",    name:"Cream",    hex:"#FFF8ED" },
    { id:"plum",     name:"Plum",     hex:"#40384C" }
  ];

  var meta = {
    isSample: true,
    badge: "Data contoh",
    imageNote: "Imej konsep",
    priceNote: "Anggaran contoh",
    disclaimer: "Nama, harga dan imej di atas adalah contoh untuk pratonton reka bentuk. Katalog sebenar akan dipaparkan apabila kedai dibuka.",
    studioNote: "Semua harga di sini ialah anggaran berdasarkan harga bahan contoh. Ia bukan sebut harga — florist akan mengesahkan harga akhir selepas semakan stok."
  };

  return {
    catalogue: catalogue,
    flowers: flowers,
    sizes: sizes,
    wrappings: wrappings,
    ribbons: ribbons,
    occasions: occasions,
    palettes: palettes,
    meta: meta
  };
})();
