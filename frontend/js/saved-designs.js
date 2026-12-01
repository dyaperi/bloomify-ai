/* ============================================================
   Bloomify AI — saved-designs.js
   Reka bentuk demo disimpan SECARA TEMPATAN, diasingkan ikut
   user id yang sahih. Tiada data pelanggan dihantar ke pelayan.
   ============================================================ */
window.BloomifySaved = (function () {
  var KEY = "bloomify.saved.v1";

  function all() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }

  function list(userId) {
    var store = all();
    return (store[userId] || []).slice().sort(function (a, b) { return b.at - a.at; });
  }

  function add(userId, design) {
    var store = all();
    var arr = store[userId] || [];
    arr.unshift(Object.assign({ at: Date.now() }, design));
    store[userId] = arr.slice(0, 20);
    localStorage.setItem(KEY, JSON.stringify(store));
    return arr.length;
  }

  function remove(userId, at) {
    var store = all();
    store[userId] = (store[userId] || []).filter(function (d) { return d.at !== at; });
    localStorage.setItem(KEY, JSON.stringify(store));
  }

  return { list: list, add: add, remove: remove };
})();
