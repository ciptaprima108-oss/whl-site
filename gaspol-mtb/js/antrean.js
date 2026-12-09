/* Antrean kirim offline — HANYA kiriman TULIS (gaspolFotoDo, kiosDoIsian, kiosLaporDo). Aksi UANG tidak pernah masuk sini.
   Disimpan di IndexedDB tablet (tahan app ditutup / tablet mati). Dikirim berurutan (FIFO) dengan cid yang SAMA,
   jadi kirim ulang tidak pernah dobel (server menyimpan jawaban per cid 6 jam). */
window.GSP_ANTRE = (function () {
  var DB = 'gaspol_antre', TOKO = 'kiriman', db = null, sibuk = false, dengar = [], memori = [], nomor = 1;
  function buka() {
    if (db) return Promise.resolve(db);
    if (!window.indexedDB) return Promise.resolve(null);
    return new Promise(function (ok) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(TOKO, { keyPath: 'id', autoIncrement: true }); };
      r.onsuccess = function () { db = r.result; ok(db); };
      r.onerror = function () { ok(null); };
    });
  }
  function semua() {
    return buka().then(function (d) {
      if (!d) return memori.slice();
      return new Promise(function (ok) { var h = [], t = d.transaction(TOKO).objectStore(TOKO).openCursor(); t.onsuccess = function () { var c = t.result; if (c) { h.push(c.value); c.continue(); } else ok(h); }; t.onerror = function () { ok([]); }; });
    });
  }
  function tulis(item) {
    return buka().then(function (d) {
      if (!d) { if (!item.id) item.id = nomor++; var i = memori.findIndex(function (x) { return x.id === item.id; }); if (i >= 0) memori[i] = item; else memori.push(item); return item.id; }
      return new Promise(function (ok, no) { var r = d.transaction(TOKO, 'readwrite').objectStore(TOKO).put(item); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; });
    });
  }
  function hapus(id) {
    return buka().then(function (d) {
      if (!d) { memori = memori.filter(function (x) { return x.id !== id; }); return; }
      return new Promise(function (ok) { var r = d.transaction(TOKO, 'readwrite').objectStore(TOKO).delete(id); r.onsuccess = r.onerror = function () { ok(); }; });
    });
  }
  function kabar() { semua().then(function (a) { var n = a.filter(function (x) { return x.status === 'antre'; }).length, g = a.length - n; dengar.forEach(function (f) { f(n, g, a); }); }); }

  /** kiriman = hasil GSP_API.buatKiriman (fn TULIS). info = {label, kelompok(idTrip)} */
  function tambah(kiriman, info) {
    if (window.GSP_API.kategori(kiriman.fn) !== 'TULIS') return Promise.reject(new Error('Aksi uang tidak boleh diantre.'));
    var item = { kiriman: kiriman, label: (info && info.label) || kiriman.fn, kelompok: (info && info.kelompok) || '', dibuat: Date.now(), coba: 0, status: 'antre', pesan: '' };
    return tulis(item).then(function (id) { kabar(); return id; });
  }

  /** kirim semua yang antre, berurutan. Berhenti di galat jaringan (dicoba lagi nanti). */
  function proses() {
    if (sibuk) return Promise.resolve('sibuk');
    sibuk = true;
    return semua().then(function (a) {
      var antre = a.filter(function (x) { return x.status === 'antre'; }).sort(function (p, q) { return p.id - q.id; }), gagalKel = {};
      function lanjut(i) {
        if (i >= antre.length) return 'habis';
        var it = antre[i];
        if (it.kelompok && gagalKel[it.kelompok]) { it.status = 'gagal'; it.pesan = 'Kiriman sebelumnya untuk ' + it.kelompok + ' ditolak: ' + gagalKel[it.kelompok]; return tulis(it).then(function () { return lanjut(i + 1); }); }
        it.coba++;
        return window.GSP_API.panggil(it.kiriman).then(function (r) {
          var h = r.hasil || {};
          if (h.error || h.ok === false && it.kiriman.fn !== 'kiosLaporDo') {
            it.status = 'gagal'; it.pesan = String(h.error || h.alasan || 'ditolak server'); if (it.kelompok) gagalKel[it.kelompok] = it.pesan;
            return tulis(it).then(function () { return lanjut(i + 1); });
          }
          return hapus(it.id).then(function () { return lanjut(i + 1); });
        }, function (e) {
          if (e.jaringan) { it.pesan = e.message; return tulis(it).then(function () { return 'jaringan'; }); }
          if (/^(TOKEN_|DICABUT|PERANGKAT_BEDA|APP_MATI|UPDATE_WAJIB)/.test(e.kode || '')) return tulis(it).then(function () { return 'gerbang'; });
          if (e.kode === 'KEDALUWARSA' || e.kode === 'SIBUK' || e.kode === 'SEDANG_DIPROSES' || e.kode === 'TERLALU_CEPAT') { it.pesan = e.message; return tulis(it).then(function () { return 'tunda'; }); }
          it.status = 'gagal'; it.pesan = e.message; if (it.kelompok) gagalKel[it.kelompok] = it.pesan;
          return tulis(it).then(function () { return lanjut(i + 1); });
        });
      }
      return lanjut(0);
    }).then(function (h) { sibuk = false; kabar(); return h; }, function (e) { sibuk = false; kabar(); throw e; });
  }

  var jadwal = null;
  function mulaiOtomatis(ms) {
    clearInterval(jadwal); jadwal = setInterval(function () { proses().catch(function () {}); }, ms || 20000);
    window.addEventListener('online', function () { proses().catch(function () {}); });
  }

  return {
    tambah: tambah, proses: proses, semua: semua, hapus: function (id) { return hapus(id).then(kabar); },
    ulangiGagal: function (id) { return semua().then(function (a) { var it = a.filter(function (x) { return x.id === id; })[0]; if (!it) return; it.status = 'antre'; it.pesan = ''; return tulis(it); }).then(kabar); },
    saatBerubah: function (f) { dengar.push(f); kabar(); }, mulaiOtomatis: mulaiOtomatis, kabar: kabar,
    _setel: function () { db = null; memori = []; sibuk = false; }   /* uji unit */
  };
})();
