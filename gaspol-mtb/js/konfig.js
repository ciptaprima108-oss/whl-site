/* GASPOL WHL — konfigurasi (satu tempat). Versi tampilan = versi APK (tampilan dibawa di APK).
 * SITE MUARA TARA - BAYUNG (MTB), Dodi 9 Des 2026: salinan GaspolAppwww. URL server TIDAK lagi tertanam (dulu Input DO WHL + github WHL).
 * Urutan sumber URL: (1) window.GSP_SITE yang disuntik APK WHL multi-site (Mode Kios) SEBELUM file ini dimuat:
 *     window.GSP_SITE = { KODE:'MTB', NAMA:'MUARA TARA - BAYUNG', INPUTDO:'<url /exec Input DO MTB>', PAGES:'<folder rilis GASPOL MTB/>' };
 *   (2) parameter alamat ?inputdo=<url /exec>  (3) nilai bawaan di bawah (penanda ISI_..., diganti sesudah project MTB dideploy). */
window.GSP_SITE = window.GSP_SITE || (function () {
  var q = {}; try { location.search.replace(/^[?]/, '').split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) q[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1)); }); } catch (e) {}
  return { KODE: 'MTB', NAMA: 'MUARA TARA - BAYUNG', INPUTDO: q.inputdo || 'ISI_URL_INPUTDO_MTB', PAGES: q.pages || 'ISI_URL_GASPOL_PAGES_MTB/' };
})();
window.GSP_KONFIG = (function () {
  var SITE = window.GSP_SITE;
  var PAGES = SITE.PAGES;
  return {
    SITE: window.GSP_SITE, /* MTB: label site di judul */
    VERSI: '1.2.6',
    KODE: 9,                       /* = versionCode android/app/build.gradle (dicek uji unit) */
    KONTRAK: 1,                      /* versi API-KONTRAK.md yang diikuti */
    SERVER: {
      asli: SITE.INPUTDO, /* MTB: /exec Input DO site ini (bukan Input DO WHL) */
      latihan: 'tiruan'              /* data contoh di tablet, TIDAK terkirim ke mana pun */
    },
    URL_VERSI: PAGES + 'gaspol-rilis/versi.json',
    URL_LAMA: PAGES + 'gaspol.html',
    TABLET: ['GASPOL-01', 'GASPOL-02'],          /* keputusan Pak Fanza 25 Nov: 2 tablet */
    PENDAFTAR: ['FANZA', 'REZA', 'RIKE'],         /* MTB: belum pasti siapa pendaftar tablet di Bayung (server tetap cek GASPOL_PENDAFTAR) */         /* yang boleh daftar & cabut tablet */
    WAKTU: { biasa: 40000, foto: 60000 },          /* batas tunggu jawaban server (kontrak 1) */
    PING_MS: 120000,                               /* gaspolPing tiap 2 menit saat menganggur */
    CEK_VERSI_MS: 6 * 3600000,                     /* versi.json tiap 6 jam */
    STATUS_MS: 3000,                               /* kiosStatus tiap 3 dtk selama menunggu admin */
    DIAM_KARTU_MS: 90000,                          /* kartu driver terbuka tanpa disentuh -> kembali ke depan */
    SELESAI_MS: 5000,                              /* layar Terkirim -> depan */
    FOTO: { maks: 1600, mutu: 80 },                /* foto DO (kontrak 5.3) */
    TTD_MAKS: 45000,                               /* data URL TTD maks (kontrak kiosTtd) */
    P2H_ITEM: ['Rem kaki & rem parkir', 'Ban & tekanan angin', 'Baut roda', 'Kemudi', 'Lampu depan, rem, sein', 'Klakson & spion',
      'Sabuk pengaman', 'Oli & air radiator', 'APAR, ganjal, dongkrak', 'Radio komunikasi'],   /* sama dengan P2H_ITEM Kios.gs */
    ALASAN_TOLAK: ['UANG JALAN SALAH', 'SOLAR / VOUCHER SALAH', 'RUTE / RIT SALAH', 'UNIT / NAMA SALAH', 'LAINNYA'],   /* = GT_ALASAN kios.html */
    IK_P2H: ['🛑', '🛞', '🔩', '🎡', '💡', '📣', '🪢', '🛢️', '🧯', '📻'],
    DIAM_MS: 120000                                /* kios.html: 2 menit tanpa sentuhan -> layar awal (kecuali menunggu admin) */
  };
})();
/* MTB: label site di judul (dari GSP_SITE yang disuntik APK) */
document.addEventListener('DOMContentLoaded', function () { var s = window.GSP_SITE || {}, el = document.getElementById('labelSite'); if (el && s.KODE) el.textContent = s.KODE; if (s.NAMA) document.title = 'GASPOL WHL · ' + s.NAMA; });
