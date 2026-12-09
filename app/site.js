/* site.js — APK WHL MULTI-SITE (Tahap 1 site MUARA TARA - BAYUNG, Andro 9 Des 2026).
 * Dimuat SESUDAH konfig.js + sites-bawaan.js, SEBELUM api.js/app.js.
 *  - Daftar site dibaca dari sites.json ONLINE (alamat tetap, repo Pages whl-site); simpanan HP dipakai saat offline;
 *    salinan bawaan APK (sites-bawaan.js) dipakai kalau belum pernah terbaca. Ganti server / tambah site = ubah sites.json saja.
 *  - Site AKTIF disimpan di HP (localStorage whlSiteAktif). Saat dimuat, alamat site aktif ditulis ke WHL_KONFIG
 *    (DASH, ABSEN, INPUTDO, GASPOL, RILIS) sehingga seluruh app lama otomatis bicara ke server site itu.
 *  - Masuk: ID + PIN dicoba ke server DASH semua site (paralel, API pusat yang sama dengan WHL App). Hanya site yang berhasil
 *    yang boleh dibuka: 1 = langsung masuk, >1 = pilih site (ganti site dari Beranda), 0 = ditolak.
 *  - Mode Kios GASPOL: buka GASPOL site layar penuh (tablet pos), bisa dibuka otomatis saat app dinyalakan.
 */
(function () {
  'use strict';
  var K = window.WHL_KONFIG || (window.WHL_KONFIG = {});
  var BAWAAN = window.WHL_SITES_BAWAAN || { sites: [] };
  var URL_SITES = 'https:' + '/' + '/ciptaprima108-oss.github.io/whl-site/sites.json';
  var KD = 'whlSitesJson', KA = 'whlSiteAktif', KS = 'whlSiteSaya', KIOS = 'whlKios';
  var KUNCI_SESI_SITE = 'whlSiteSesi'; /* Capacitor Preferences: {KODE: sesi} untuk ganti site tanpa PIN */
  var BERSIH_SAAT_GANTI = ['whlV2Ping', 'whlBanner', 'whlV2Kotak', 'whlV2Kenal']; /* simpanan milik server site lama */

  function baca(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function tulis(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) { /* */ } }
  function sah(u) { return typeof u === 'string' && /^https?:\/\/[^\s"<>]+$/.test(u) && !/ISI_/.test(u); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- daftar site ---------- */
  function rapikan(d) {
    if (!d || !Array.isArray(d.sites)) return null;
    var L = d.sites.filter(function (s) { return s && /^[A-Z0-9]{2,12}$/.test(String(s.kode || '')) && s.nama && typeof s.DASH === 'string'; });
    if (!L.length) return null;
    return { rilis: typeof d.rilis === 'string' ? d.rilis : '', diperbarui: d.diperbarui || '', sites: L };
  }
  function muatDaftar() {
    if (K.UJI) { try { var u = rapikan(JSON.parse(baca('whlUjiSites') || 'null')); if (u) { u.uji = true; return u; } } catch (e) { /* */ } }
    try { var s = rapikan(JSON.parse(baca(KD) || 'null')); if (s) return s; } catch (e) { /* */ }
    return rapikan(BAWAAN) || { rilis: '', sites: [] };
  }
  var DAFTAR = muatDaftar();
  function semua() { return DAFTAR.sites.slice(); }
  function cari(kode) { return DAFTAR.sites.filter(function (s) { return s.kode === kode; })[0] || null; }
  function siapLogin() { return DAFTAR.sites.filter(function (s) { return sah(s.DASH); }); }

  /* ---------- site aktif -> WHL_KONFIG ---------- */
  var AKTIF = cari(baca(KA)) || siapLogin()[0] || DAFTAR.sites[0] || null;
  function terapkan(s) {
    if (!s) return;
    ['DASH', 'ABSEN', 'INPUTDO', 'GASPOL'].forEach(function (k) { K[k] = sah(s[k]) ? s[k] : ''; });
    var r = sah(DAFTAR.rilis) ? DAFTAR.rilis : (sah(s.RILIS) ? s.RILIS : '');
    if (r && !DAFTAR.uji) K.RILIS = r; /* uji lokal: RILIS tetap dari server tiruan */
    K.SITE = { kode: s.kode, nama: s.nama, label: s.label || s.nama, warna: s.warna || '' };
    /* CekTiketWorker (Android) membaca alamat DASH site aktif dari Preferences */
    setTimeout(function () { try { window.WHL_API.Simpan.taruh('whlSiteDash', K.DASH || null); } catch (e) { /* */ } }, 0);
  }
  terapkan(AKTIF);

  /* sites.json online dibaca di belakang (maks 1x / 30 mnt). Berlaku di pembukaan app berikutnya (atau langsung kalau site aktif berubah alamat). */
  function segarkan(paksa) {
    if (DAFTAR.uji || !window.fetch) return Promise.resolve(false);
    var t = Number(baca(KD + 'T')) || 0; if (!paksa && Date.now() - t < 30 * 60000) return Promise.resolve(false);
    return fetch(URL_SITES + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
      var x = rapikan(d); if (!x) return false;
      tulis(KD, JSON.stringify(d)); tulis(KD + 'T', String(Date.now()));
      var lama = AKTIF ? JSON.stringify([AKTIF.DASH, AKTIF.ABSEN, AKTIF.INPUTDO, AKTIF.GASPOL]) : '', lamaAtur = AKTIF ? JSON.stringify([AKTIF.SEMBUNYI || [], AKTIF.BEKU || [], AKTIF.APP || {}]) : '';
      DAFTAR = x; var baru = AKTIF ? cari(AKTIF.kode) : null;
      if (baru) { AKTIF = baru; if (JSON.stringify([baru.DASH, baru.ABSEN, baru.INPUTDO, baru.GASPOL]) !== lama) terapkan(baru);
        if (JSON.stringify([baru.SEMBUNYI || [], baru.BEKU || [], baru.APP || {}]) !== lamaAtur) { try { window.dispatchEvent(new Event('whlSiteAturBerubah')); } catch (e) { /* */ } } } /* beku-mtb-9des: atur menu baru -> muat ulang sekali */
      return true;
    }).catch(function () { return false; });
  }
  setTimeout(function () { segarkan(false); }, 2500);

  function pakai(kode) {
    var s = cari(kode); if (!s) return false;
    var ganti = !AKTIF || AKTIF.kode !== kode;
    AKTIF = s; tulis(KA, kode); terapkan(s);
    if (ganti) { try { var S = window.WHL_API.Simpan; BERSIH_SAAT_GANTI.forEach(function (k) { S.taruh(k, null); }); } catch (e) { /* */ } }
    return true;
  }
  function saya() { try { var L = JSON.parse(baca(KS) || '[]'); return Array.isArray(L) ? L.filter(function (k) { return !!cari(k); }) : []; } catch (e) { return []; } }

  /* ---------- jaringan (pola sama dengan api.js: POST text/plain {api, fn, args}) ---------- */
  function rpc(url, api, fn, args, ms) {
    return new Promise(function (ok, gagal) {
      var t = setTimeout(function () { gagal(new Error('Server lama menjawab. Cek sinyal, coba lagi.')); }, ms || 25000);
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ api: api, fn: fn, args: args || [] }), redirect: 'follow', cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (b) { clearTimeout(t); if (!b || !b.ok) throw new Error((b && (b.pesan || b.error)) || 'Server menolak'); ok(b.hasil || {}); })
        .catch(function (e) { clearTimeout(t); gagal(e); });
    });
  }
  function perangkat() { var u = navigator.userAgent; return /iPhone|iPad/.test(u) ? 'iphone' : /Android/.test(u) ? 'android' : 'lain'; }

  /* Langkah 1: nomor ID dicek di semua site (paralel). -> {ok, nama, buatPin, pesan} ; site yang kenal ID diingat untuk langkah PIN. */
  var CEK = { id: '', kode: [] };
  function cekKartu(id) {
    var L = siapLogin();
    if (!L.length) return Promise.resolve({ ok: false, pesan: 'Belum ada site yang siap. Hubungi admin WHL.' });
    return Promise.all(L.map(function (s) { return rpc(s.DASH, 'pusat', 'pusatCekKartu', [id], 20000).then(function (c) { return { s: s, c: c }; }, function (e) { return { s: s, e: e }; }); })).then(function (H) {
      var ok = H.filter(function (x) { return x.c && x.c.ok; });
      CEK = { id: id, kode: ok.map(function (x) { return x.s.kode; }) };
      if (ok.length) return { ok: true, nama: ok[0].c.nama || '', buatPin: ok.every(function (x) { return !!x.c.buatPin; }), sites: CEK.kode };
      /* pesan yang menandakan orangnya TERDAFTAR (dinonaktifkan / belum diaktifkan / terlalu banyak percobaan) didahulukan dari "tidak ditemukan" (API-LOGIN.txt Armand) */
      var tolak = H.filter(function (x) { return x.c && !/tidak ditemukan/i.test(x.c.pesan || ''); })[0] || H.filter(function (x) { return x.c; })[0];
      if (tolak) return { ok: false, pesan: tolak.c.pesan || 'Nomor tidak dikenal. Cek lagi nomor di ID card.' };
      throw (H[0] && H[0].e) || new Error('Server tidak terjangkau');
    });
  }
  /* Langkah 2: PIN dicoba ke site yang kenal ID (atau semua site siap). -> {ok:[{site, r}], pesan} */
  function masuk(id, pin) {
    var L = siapLogin().filter(function (s) { return CEK.id !== id || CEK.kode.indexOf(s.kode) >= 0; });
    if (!L.length) L = siapLogin();
    return Promise.all(L.map(function (s) { return rpc(s.DASH, 'pusat', 'pusatLogin', [id, pin], 25000).then(function (r) { return { site: s, r: r }; }, function (e) { return { site: s, e: e }; }); })).then(function (H) {
      var ok = H.filter(function (x) { return x.r && x.r.ok; });
      var salah = H.filter(function (x) { return x.r && !x.r.ok; })[0];
      if (!ok.length && !salah && H[0] && H[0].e) throw H[0].e;
      return { ok: ok, pesan: ok.length ? '' : ((salah && salah.r.pesan) || 'Gagal masuk.') };
    });
  }
  function absenLogin(site, id, pin) { if (!sah(site.ABSEN)) return Promise.reject(new Error('absen site belum tersedia')); return rpc(site.ABSEN, 'abm', 'abmLogin', [id, pin, perangkat()], 25000); }

  /* ---------- sesi per site (untuk "ganti site" tanpa PIN) ---------- */
  function sesiSemua() { try { return window.WHL_API.Simpan.ambil(KUNCI_SESI_SITE).then(function (v) { try { return JSON.parse(v || '{}') || {}; } catch (e) { return {}; } }); } catch (e) { return Promise.resolve({}); } }
  function simpanSesiSite(peta, kodeSaya) {
    tulis(KS, JSON.stringify(kodeSaya));
    var p = {}; Object.keys(peta || {}).forEach(function (k) { var s = peta[k]; if (s && !s.bio) p[k] = s; });
    return window.WHL_API.Simpan.taruh(KUNCI_SESI_SITE, JSON.stringify(p));
  }
  function perbaruiSesiAktif(sesi) { /* token terbaru site aktif ikut disimpan sebelum pindah site */
    if (!sesi || !AKTIF || sesi.bio) return Promise.resolve();
    return sesiSemua().then(function (p) { p[AKTIF.kode] = sesi; return window.WHL_API.Simpan.taruh(KUNCI_SESI_SITE, JSON.stringify(p)); });
  }
  function lupakanSesi() { tulis(KS, null); try { return window.WHL_API.Simpan.taruh(KUNCI_SESI_SITE, null); } catch (e) { return Promise.resolve(); } }

  /* ---------- lembar pilih site (gaya lembar tanya WHL) ---------- */
  function pilih(kodeList, o) {
    o = o || {};
    var L = kodeList.map(cari).filter(Boolean);
    if (L.length === 1 && !o.selalu) return Promise.resolve(L[0].kode);
    if (!L.length) return Promise.resolve('');
    return new Promise(function (selesai) {
      var d = document.createElement('div'); d.className = 'tirai buka siteTirai'; d.style.zIndex = '2147483000';
      d.innerHTML = '<div class="lembar"><div class="pegangan"></div><h3>' + esc(o.judul || 'Pilih site') + '</h3><div class="kecil" style="margin:4px 0 14px;font-size:14px">' + esc(o.ket || 'Akun kamu terdaftar di lebih dari satu site. Mau buka yang mana?') + '</div>'
        + L.map(function (s) {
          var ini = AKTIF && AKTIF.kode === s.kode && o.tandaiAktif;
          return '<button type="button" class="app" data-site="' + esc(s.kode) + '"><span class="ik" style="padding:0;overflow:hidden"><span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;border-radius:inherit;background:' + esc(s.warna || '#1565C0') + ';color:#fff;font-weight:900;font-size:12px;letter-spacing:.3px">' + esc(s.kode) + '</span></span><span class="tx"><b>' + esc(s.nama) + '</b><small>' + (ini ? 'Sedang dibuka' : 'PT. Whale Holder Logistic') + '</small></span>' + (ini ? '<span class="chip">Aktif</span>' : '') + '</button>';
        }).join('')
        + '<button type="button" class="tKecil" data-site="" style="width:100%;margin-top:6px">Batal</button></div>';
      document.body.appendChild(d);
      try { window.WHL_RASA.bunyi('sheet'); } catch (e) { /* */ }
      d.addEventListener('click', function (ev) { var b = ev.target.closest('[data-site]'); if (!b && ev.target !== d) return; d.remove(); selesai(b ? b.getAttribute('data-site') : ''); });
    });
  }

  /* ---------- MODE KIOS GASPOL ---------- */
  var kiosEl = null;
  function gaspolSites() { return DAFTAR.sites.filter(function (s) { return sah(s.GASPOL); }); }
  function bukaKios(kode) {
    var s = cari(kode); if (!s || !sah(s.GASPOL)) return false;
    tutupKios(true); tulis(KIOS, s.kode);
    var d = document.createElement('div'); d.className = 'kiosGaspol';
    d.setAttribute('style', 'position:fixed;inset:0;z-index:2147483600;background:#0b131c;display:flex;flex-direction:column');
    d.innerHTML = '<iframe title="GASPOL ' + esc(s.nama) + '" allow="camera; microphone; geolocation; fullscreen; clipboard-write" style="flex:1;border:0;width:100%;background:#0b131c"></iframe>'
      + '<button type="button" class="kiosKeluar" aria-label="Keluar mode kios (tahan 3 detik)" style="position:absolute;right:6px;bottom:calc(6px + env(safe-area-inset-bottom));width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:rgba(255,255,255,.35);font-size:16px">✕</button>'
      + '<div class="kiosPesan" style="position:absolute;left:50%;bottom:calc(50px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;padding:8px 14px;border-radius:12px;font:600 13px system-ui;display:none">Tahan 3 detik untuk keluar mode kios</div>';
    d.querySelector('iframe').src = s.GASPOL;
    var tb = d.querySelector('.kiosKeluar'), ps = d.querySelector('.kiosPesan'), t = null;
    var mulai = function (ev) { ev.preventDefault(); ps.style.display = 'block'; t = setTimeout(function () { tutupKios(); }, 3000); };
    var henti = function () { clearTimeout(t); setTimeout(function () { ps.style.display = 'none'; }, 900); };
    tb.addEventListener('pointerdown', mulai); tb.addEventListener('pointerup', henti); tb.addEventListener('pointerleave', henti); tb.addEventListener('pointercancel', henti);
    document.body.appendChild(d); kiosEl = d;
    try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { }); } catch (e) { /* */ }
    return true;
  }
  function tutupKios(diam) {
    if (!diam) tulis(KIOS, null);
    if (kiosEl) { kiosEl.remove(); kiosEl = null; try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { }); } catch (e) { /* */ } }
  }
  function mulaiKios() { /* dari layar masuk / Aplikasi: pilih site yang punya GASPOL */
    var L = gaspolSites().map(function (s) { return s.kode; });
    if (!L.length) { try { window.WHL_RASA.tanya({ judul: 'GASPOL belum tersedia', ket: 'Alamat GASPOL belum diisi untuk site mana pun. Hubungi admin WHL.', ya: 'OK', tidak: 'Tutup' }); } catch (e) { /* */ } return Promise.resolve(false); }
    return pilih(L, { judul: 'Mode Kios GASPOL', ket: 'Pilih site untuk tablet pos ini. GASPOL tampil layar penuh dan terbuka otomatis tiap app dinyalakan. Keluar: tahan tombol ✕ di pojok 3 detik.', selalu: L.length > 1 }).then(function (k) { return k ? bukaKios(k) : false; });
  }
  /* tablet yang terakhir dalam mode kios -> langsung GASPOL saat app dinyalakan */
  function kiosOtomatis() { if (!document.getElementById('layarLogin')) return; /* hanya halaman utama (bukan absen.html) */ var k = baca(KIOS); if (k && cari(k) && sah(cari(k).GASPOL)) bukaKios(k); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kiosOtomatis); else setTimeout(kiosOtomatis, 0);

  window.WHL_SITE = {
    multi: function () { return siapLogin().length > 0; },
    semua: semua, cari: cari, aktif: function () { return AKTIF; }, siapLogin: siapLogin, saya: saya, pakai: pakai, segarkan: segarkan,
    fitur: function (k) { var f = AKTIF && AKTIF.FITUR; return !f || f[k] !== false; },
    /* beku-mtb-9des: sites.json per site "SEMBUNYI" (dihapus dari site itu) & "BEKU" (dibekukan sementara; hapus dari daftar = nyala lagi).
       Dua-duanya membuat menu/kartu/banner TIDAK tampil. id: jalan, hazard, poin, kuis, kuesioner, nilai, app:<nama kartu Aplikasi>, kartu:<topik Beranda> */
    mati: function (id) { if (!AKTIF || !id) return false; var L = [].concat(Array.isArray(AKTIF.SEMBUNYI) ? AKTIF.SEMBUNYI : [], Array.isArray(AKTIF.BEKU) ? AKTIF.BEKU : []); return L.indexOf(String(id)) >= 0; },
    beku: function (id) { return !!(AKTIF && Array.isArray(AKTIF.BEKU) && AKTIF.BEKU.indexOf(String(id)) >= 0); },
    app: function (k) { var a = AKTIF && AKTIF.APP; return a && sah(a[k]) ? a[k] : ''; },
    cekKartu: cekKartu, masuk: masuk, absenLogin: absenLogin, pilih: pilih,
    sesiSemua: sesiSemua, simpanSesiSite: simpanSesiSite, perbaruiSesiAktif: perbaruiSesiAktif, lupakanSesi: lupakanSesi,
    gaspolSites: gaspolSites, mulaiKios: mulaiKios, bukaKios: bukaKios, tutupKios: tutupKios, kios: function () { return !!kiosEl; },
    URL_SITES: URL_SITES
  };
})();
