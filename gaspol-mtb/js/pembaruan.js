/* Update GASPOL dari dalam app: gaspol-rilis/versi.json (format sama dengan App WHL) + minKode dari gaspolPing / galat UPDATE_WAJIB.
   Dicek saat app dibuka + tiap 6 jam + tombol "Cek pembaruan". Wajib bila versionCode < minVersionCode, atau "wajib": true dan ada
   versi lebih baru. Hasil "wajib" disimpan supaya layar wajib tetap muncul walau app dibuka ulang tanpa sinyal.
   v1.2.1: versi baru yang TIDAK wajib juga ditawarkan (tombol di layar depan, bisa "Nanti"); cek dibatasi 20 dtk. */
window.GSP_RILIS = (function () {
  var K = window.GSP_KONFIG, N = window.GSP_NATIVE;
  var s = { kode: K.KODE, data: null, wajib: false, baru: false, minServer: 0, urlVersi: K.URL_VERSI, cekTiruan: false, nanti: 0 };
  function nilai(v, kode, minServer) {
    v = v || {}; var vc = Number(v.versionCode) || 0, min = Number(v.minVersionCode) || 0;
    var baru = vc > kode, wajib = (min > kode) || (!!v.wajib && baru) || (minServer > kode);
    return { baru: baru, wajib: wajib };
  }
  function cek() {
    var u = s.urlVersi + (s.urlVersi.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now();
    if (window.GSP_API.keadaan().url === 'tiruan' && !s.cekTiruan) return Promise.resolve(s);
    var ctl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    return fetch(u, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (v) {
      clearTimeout(batas);
      if (!v || !Number(v.versionCode)) throw new Error('versi.json tidak lengkap');
      var h = nilai(v, s.kode, s.minServer); s.data = v; s.baru = h.baru; s.wajib = h.wajib;
      return N.simpan.taruh('rilis', JSON.stringify({ v: v, wajib: h.wajib })).then(function () { return s; });
    }, function (e) { clearTimeout(batas); throw e; });
  }
  return {
    nilai: nilai,
    atur: function (o) { Object.keys(o || {}).forEach(function (k) { s[k] = o[k]; }); var h = nilai(s.data, s.kode, s.minServer); s.baru = h.baru; s.wajib = h.wajib; },   /* v1.2.1: minKode server langsung dihitung */
    keadaan: function () { return s; },
    pulihkan: function () {
      return N.simpan.ambil('rilis').then(function (t) {
        try { var o = JSON.parse(t || 'null'); if (o && o.v) { var h = nilai(o.v, s.kode, s.minServer); s.data = o.v; s.baru = h.baru; s.wajib = h.wajib; } } catch (e) {}
        return N.simpan.ambil('rilisNanti');
      }).then(function (n) { s.nanti = Number(n) || 0; return s; });
    },
    cek: cek,
    /** "Nanti" untuk versi ini: tombol di layar depan disembunyikan (cip "Versi baru" di kepala tetap ada); versi berikutnya ditawarkan lagi */
    tunda: function () { s.nanti = Number(s.data && s.data.versionCode) || 0; return N.simpan.taruh('rilisNanti', String(s.nanti)); },
    tawarkan: function () { return s.baru && !s.wajib && !!s.data && s.nanti !== Number(s.data.versionCode); },
    ukuranMb: function () { var b = Number(s.data && s.data.ukuran) || 0; return b ? Math.round(b / 1048576) : 0; },
    alamatApk: function () { return s.data && s.data.apk ? s.urlVersi.replace(/versi\.json.*$/, '') + s.data.apk : ''; },
    unduh: function () { var u = this.alamatApk(); if (!u || !s.data.sha256) return Promise.reject(new Error('Data rilis belum terbaca. Periksa sinyal lalu coba lagi.')); return N.unduhPembaruan(u, s.data.sha256); }
  };
})();
