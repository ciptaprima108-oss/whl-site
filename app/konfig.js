/* Alamat mesin (API) di belakang WHL App v2. Semua web app Apps Script milik WHL; app ini cuma klien.
 * Di dalam app (https://localhost tanpa port / capacitor://localhost) alamat ini TIDAK bisa dialihkan.
 * Pengalihan ke server tiruan hanya berlaku saat halaman dibuka dari server uji lokal (ada nomor port),
 * lewat localStorage "whlUji" = {"DASH":"...","ABSEN":"...","INPUTDO":"..."} (lihat uji/server-tiruan.mjs).
 */
(function () {
  /* WHL MULTI-SITE (9 Des 2026): DASH/ABSEN/INPUTDO/GASPOL/RILIS TIDAK lagi ditulis di sini -> diisi site.js dari sites.json
     (site aktif). Dasar tampilan = WHL App web 4.12 / KODE 413. VERSI/KODE di bawah = versi APK WHL multi-site (paket com.tambang.whlsite). */
  var K = {
    VERSI: '1.0.3', KODE: 4, /* dosubcon-kasjasa-10des: kartu menu per site dari sites.json MENU */ /* beku-mtb-9des: menu per site (SEMBUNYI/BEKU), localStorage PWA terpisah, ikon Mode Kios */ /* fcm-whlsite-9des: notifikasi push (FCM) dinyalakan */ DASAR_WHL: '4.12', /* empid-otomatis-foto-staf-7des */ /* poskontrol-load-failed-6des */ /* lembur-susulan-6des */ /* lembur-foto-ajukan-6des */ /* tambah-bengkel-nota-5des */ /* revisi-ban-tiket-5des */ /* storing-aktif-cetak-4des */ /* lembur-foto-wajib-4des */ /* lembur-sisa-4des */ /* sinkron-tanpa-kartu-4des */ /* driver-resign-app-4des */ /* peran-pantau-owner-rev2-4des */ /* gps-tambah-area-fix-4des */ /* lembur-5jam-semua-3des */ /* lembur-rinci-cek-3des */ /* hrd-kasbon-per-unit-3des */ /* hrd-kasbon-driver-gabung-3des */ /* idcard-gaspol-3des */ /* master-karyawan-3des */ /* kvd-cepat-3des */ /* kimper-app-cek-3des */ /* tutup-buku-otomatis-2des */ /* gaji-app-ikut-gpe-2des */ /* kimper-sementara-id-2des */ /* revisi-tiket-km-2des */ /* kimper-jpg-per-pt-2des */ /* kimper-jpg-absen-divisi-2des */ /* app-lemot-2des */ /* bpjs-karyawan-1des */ /* lembur-aju-sendiri-1des */ /* lembur-export-tanpa-kop-1des */ /* lembur-export-1des */ /* kimper-sementara-cek-ulang-1des */ /* kimper-sementara-app-1des */ /* pending-alasan-baru-1des */ /* cuti-1tahun-bukti-1des */ /* KODE = versionCode APK (dipakai cek pembaruan di browser; di APK dibaca dari Android) */
    RILIS: 'https:' + '/' + '/ciptaprima108-oss.github.io/whl-site/rilis/', /* pembaruan APK multi-site (BUKAN rilis WHL App lama) */
    DASH: '', ABSEN: '', INPUTDO: '', GASPOL: '', /* diisi site.js dari site aktif */
    UJI: false,
    JAM_KUNCI: 4, /* v3.33 (Reza 17 Nov): app tidak dibuka >= 4 jam -> akun biometrik masuk lagi; < 4 jam langsung kembali ke layar terakhir (layar.js) */
    /* v3.32 (Reza 17 Nov): akun full time tanpa kotak Absen/Lembur melayang di Beranda (menu Kehadiran tetap ada). Server boleh juga kirim user.tanpaKotakAbsen. */
    TANPA_KOTAK_ABSEN: ['WHL-01001'], /* Pak FANZA DWIYAN PRASETYA (pimpinan, full time) */
    /* tahap1-16nov: label "Baru" = 7 hari sejak tanggal rilis (06.00 WIB) DAN belum pernah dibuka di HP ini (localStorage whlBaruDibuka).
       Fitur tanpa tanggal di sini tidak pernah dapat label. id = id ikon Atur Beranda (kehadiran, nota, laba, gaji, kasbon, dokkas, kotak, proyeksi, kelolaBanner, app:<nama>). */
    KSN_WAJIB: true, /* kuesioner-wajib-25nov: false = gerbang kuesioner wajib mati dari app (sakelar utama tetap di server: KSN_WAJIB / KSD_WAJIB) */
    RILIS_FITUR: {
      nota: '2026-11-14', laba: '2026-11-15', gaji: '2026-11-15', kasbon: '2026-11-15', dokkas: '2026-11-15', kehadiran: '2026-12-01' /* app-lemot-2des: cuti H-7, export/foto/ajuan lembur (dulu 2026-11-15) */,
      kuis: '2026-11-24', /* kuis-karyawan-24nov: Kuis safety kini juga karyawan -> label "Baru" 7 hari; ganti ke tanggal rilis */
      drvProfil: '2026-11-17', drvDo: '2026-11-17', p2h: '2026-11-18' /* v3.37 P2H saya */, drvDok: '2026-11-17', katalog: '2026-11-17', jalan: '2026-11-17', hazard: '2026-11-17', hazardCek: '2026-11-17' /* v3.30 tahap 3-6 */, poin: '2026-11-17', peringkat: '2026-11-17', poinAcc: '2026-11-17', poinRekap: '2026-11-17', hubHazard: '2026-11-17', hubGaji: '2026-11-17', hubPoin: '2026-11-17' /* v3.31 ikon gabungan */, roster: '2026-11-17' /* app-tahap36 C */, nilaiRekan: '2026-11-17', ksd: '2026-11-17', kelolaUser: '2026-11-24' /* v3.51 Kelola user (ganti ke tanggal rilis) */, database: '2026-11-25' /* v3.54 Database (ganti ke tanggal rilis) */, posKontrol: '2026-12-01' /* v3.56 Pos Kontrol di app; app-lemot-2des: ⏸ Pending (dulu 2026-11-25) */, kimperSementara: '2026-12-01' /* app-lemot-2des */, p2hIsi: '2026-11-26' /* v3.60 Isi P2H di app (ganti ke tanggal rilis) */ /* v3.36 poin karyawan: Nilai rekan (staf) + Nilai staf (kuesioner driver) */ /* v3.29 menu driver: isi tanggal sesuai hari rilis */
    }
  };
  try {
    if (location.port && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      var u = JSON.parse(localStorage.getItem('whlUji') || 'null');
      if (u) { ['DASH', 'ABSEN', 'INPUTDO'].forEach(function (k) { if (u[k]) K[k] = u[k]; }); K.UJI = true; }
    }
  } catch (e) { /* abaikan */ }
  window.WHL_KONFIG = K;
})();
