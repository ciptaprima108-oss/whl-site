/* Panggilan server Input DO lewat pintu api 'gaspol' (API-KONTRAK.md versi 1).
   - BACA  : boleh diulang bebas
   - TULIS : wajib cid, boleh diantre offline (antrean.js)
   - UANG  : wajib cid + t, WAJIB ONLINE, tidak pernah diantre; kirim ulang manual dengan cid & t yang SAMA
   Galat pintu (token / dicabut / app mati / update wajib) diteruskan ke app lewat GSP_API.saatGerbang. */
window.GSP_API = (function () {
  var K = window.GSP_KONFIG;
  var KAT = { gaspolFotoDo: 'TULIS', gaspolFotoDo3: 'TULIS', gaspolDoMtbIsi: 'TULIS',   /* foto3-mtb-10des */
    kiosDoIsian: 'TULIS', kiosLaporDo: 'TULIS', kiosBatalLaporDo: 'TULIS',
    kiosRequest: 'UANG', kiosSolarKantor: 'UANG', kiosTtd: 'UANG', kiosTolakDriver: 'UANG', kiosBatal: 'UANG' };
  var GERBANG = ['APP_MATI', 'UPDATE_WAJIB', 'TOKEN_KOSONG', 'TOKEN_SALAH', 'TOKEN_KEDALUWARSA', 'DICABUT', 'PERANGKAT_BEDA'];
  var s = { url: K.SERVER.asli, token: '', perangkat: '', versi: K.KODE, selisih: 0, terakhirOk: 0, latensi: 0 };
  var api = { saatGerbang: null, saatTokenBaru: null, saatSelisih: null };

  function kategori(fn) { return KAT[fn] || 'BACA'; }
  function acak(n) {
    var h = '', a = 'abcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(b); for (var i = 0; i < n; i++) h += a[b[i] % a.length]; return h;
  }
  function jamServer() { return Date.now() + s.selisih; }
  /** Satu kiriman TULIS/UANG dibuat SEKALI saat tombol ditekan; kirim ulang = objek yang sama (cid & t tetap). */
  function buatKiriman(fn, args) {
    var k = { fn: fn, args: args || [], cid: (s.perangkat.slice(0, 6) || 'gsp') + Date.now().toString(36) + acak(8), dibuat: Date.now() };
    if (kategori(fn) === 'UANG') k.t = jamServer();
    return k;
  }
  function tunda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function galat(pesan, tambah) { var e = new Error(pesan); Object.keys(tambah || {}).forEach(function (x) { e[x] = tambah[x]; }); return e; }

  function kirimMentah(isi, ms) {
    if (s.url === 'tiruan') return window.GSP_TIRUAN.proses(JSON.parse(JSON.stringify(isi)));
    if (navigator.onLine === false) return Promise.reject(galat('Tidak ada sinyal.', { jaringan: true }));
    var ctl = window.AbortController ? new AbortController() : null, t0 = Date.now();
    var batas = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return fetch(s.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi), redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw galat('Server menjawab ' + r.status + '.', { jaringan: r.status >= 500 || r.status === 429 }); return r.text(); })
      .then(function (t) {
        clearTimeout(batas); s.latensi = Date.now() - t0;
        try { return JSON.parse(t); } catch (e) { throw galat('Jawaban server tidak terbaca (bukan JSON). Server belum dipasang?', { jaringan: false, bukanJson: true }); }
      }, function (e) {
        clearTimeout(batas);
        if (e && typeof e.jaringan === 'boolean') throw e;     /* galat buatan sendiri (HTTP 4xx/5xx) diteruskan apa adanya */
        throw galat(e && e.name === 'AbortError' ? 'Server tidak menjawab (sinyal lemah?).' : 'Tidak ada sinyal / server tidak terjangkau.', { jaringan: true });
      });
  }

  /** panggil(fn, args) untuk BACA; panggil(kiriman) untuk TULIS/UANG (kiriman dari buatKiriman). Hasil: {hasil, ulang}. */
  function panggil(fnAtauKiriman, args, opsi) {
    opsi = opsi || {};
    var kir = typeof fnAtauKiriman === 'string' ? { fn: fnAtauKiriman, args: args || [] } : fnAtauKiriman, kat = kategori(kir.fn);
    if (kat !== 'BACA' && !kir.cid) return Promise.reject(galat('Bug app: kiriman ' + kir.fn + ' tanpa cid.', { kode: 'CID_WAJIB' }));
    var isi = { api: 'gaspol', fn: kir.fn, args: kir.args, perangkat: s.perangkat, versi: s.versi };
    if (s.token && !/^gaspol(Ping|Daftar|Cabut|DaftarTablet)$/.test(kir.fn)) isi.token = s.token;
    if (kir.cid) isi.cid = kir.cid;
    if (kir.t) isi.t = kir.t;
    var ms = opsi.waktu || (/^(gaspolFotoDo3?|gaspolDoMtbOcr)$/.test(kir.fn) ? K.WAKTU.foto : K.WAKTU.biasa), coba = 0, jedaSibuk = [1500, 3000, 6000, 6000, 6000, 6000, 6000, 6000];
    function jalan() {
      coba++;
      return kirimMentah(isi, ms).then(function (j) {
        if (j && j.waktuServer) { s.selisih = Number(j.waktuServer) - Date.now(); if (api.saatSelisih) api.saatSelisih(s.selisih); }
        if (j && j.ok) {
          s.terakhirOk = Date.now();
          if (j.tokenBaru) { s.token = j.tokenBaru; if (api.saatTokenBaru) api.saatTokenBaru(j.tokenBaru); }
          return { hasil: j.hasil == null ? {} : j.hasil, ulang: !!j.ulang };
        }
        var kode = (j && j.kode) || 'GALAT', pesan = (j && j.pesan) || 'Server menolak.';
        if (kode === 'SIBUK' && coba <= jedaSibuk.length) return tunda(jedaSibuk[coba - 1]).then(jalan);
        if (kode === 'SEDANG_DIPROSES' && coba <= 10) return tunda(3000).then(jalan);
        if (kode === 'TERLALU_CEPAT' && coba <= 2) return tunda(10000).then(jalan);
        var e = galat(pesan, { kode: kode, data: j || {} });
        if (GERBANG.indexOf(kode) >= 0 && api.saatGerbang) api.saatGerbang(kode, j || {});
        throw e;
      }, function (e) {
        if (e.jaringan && kat === 'BACA' && coba < 2 && !opsi.sekali) return tunda(1200).then(jalan);
        throw e;
      });
    }
    return jalan();
  }

  api.atur = function (o) { Object.keys(o || {}).forEach(function (k) { s[k] = o[k]; }); };
  api.keadaan = function () { return { url: s.url, adaToken: !!s.token, perangkat: s.perangkat, versi: s.versi, selisih: s.selisih, terakhirOk: s.terakhirOk, latensi: s.latensi }; };
  api.kategori = kategori;
  api.buatKiriman = buatKiriman;
  api.panggil = panggil;
  api.jamServer = jamServer;
  api.acak = acak;
  /** UANG: kiriman sudah lewat batas umur (kontrak 180 dtk) & belum pernah sukses -> wajib mulai ulang (cid baru) */
  api.uangBasi = function (kir, maksDetik) { return !!kir.t && jamServer() - kir.t > (maksDetik || 180) * 1000; };
  return api;
})();
