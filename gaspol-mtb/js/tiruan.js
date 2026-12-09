/* SERVER TIRUAN (mode Latihan + uji di laptop). Mengikuti API-KONTRAK.md v1 (pintu, token, cid anti-dobel, UANG) dan
   bentuk jawaban fungsi kios* Input DO (kiosKartu: statistik, servis, perbaikan, serap, reqAktif; kiosStatus per jenis).
   Data karangan saja, TIDAK terkirim ke mana pun. Di tablet hanya aktif kalau Setelan > Server = Latihan (pita kuning). */
(function (akar) {
  var T = { putus: false, jeda: 250, cid: {}, panggilan: [], token: {}, req: {}, nReq: 0, foto: {}, isian: {}, lapor: {}, serap: {} };
  var PIN_LATIHAN = '123456';
  var P2H = ['Rem kaki & rem parkir', 'Ban & tekanan angin', 'Baut roda', 'Kemudi', 'Lampu depan, rem, sein', 'Klakson & spion', 'Sabuk pengaman', 'Oli & air radiator', 'APAR, ganjal, dongkrak', 'Radio komunikasi'];
  function dasar(o) { return Object.assign({ fotoThumb: '', jenisUnit: 'TRINTIN', rit: 0, km: 0, kmTarget: 3745, ton: 0, kasbon: 0, saldoSolar: 0, saldoUj: 0, peringkat: null, jumlahDriver: 80, perRute: {}, kmRute: {}, ruteTanpaJarak: [], lencana: [], servis: {}, perbaikan: null, serap: null, izinBerlaku: false, p2hItem: P2H, urlFotoDo: '' }, o); }
  var KARTU = {
    'WHL-D-0012': dasar({ kartu: 'WHL-D-0012', driver: 'BUDI SANTOSO', lambung: 'WHL 044', nopol: 'KT 8044 WHL', unitTerakhir: 'WHL 044', pangkat: { nm: 'Jagoan Jalan', ik: '🚚', tier: 2 }, rit: 34, km: 2310, ton: 1052.4, kasbon: 250000, saldoSolar: 12, peringkat: 7,
      perRute: { 'BSR - 107': 22, '107 - PORT': 12 }, kmRute: { 'BSR - 107': 1540, '107 - PORT': 770 }, lencana: [{ ik: '🔥', nm: 'Rajin 7 hari' }, { ik: '📸', nm: 'Foto DO rapi' }], servis: { ada: true, km: 7120, tgl: '02/11/2026', batas: 10000 } }),
    'WHL-D-0031': dasar({ kartu: 'WHL-D-0031', driver: 'ANDI PRATAMA', lambung: 'WHL 1121', nopol: 'KT 9121 WHL', unitTerakhir: 'WHL 1121', jenisUnit: 'TRONTON', rit: 9, km: 640, ton: 280, servis: { wajib: true, km: 10480, tgl: '20/10/2026', batas: 10000 } }),
    'WHL-D-0044': dasar({ kartu: 'WHL-D-0044', driver: 'DEDI KURNIAWAN', lambung: 'WHL 052', nopol: 'KT 8052 WHL', unitTerakhir: 'WHL 052', rit: 3, perbaikan: { id: 'PK-0091', jenis: 'PERBAIKAN', status: 'PROSES', tgl: '24/11/2026', lambung: 'WHL 052', keluhan: 'REM BUNYI' } })
  };
  var DO_AWAL = {
    'WHL-D-0012': [{ id: 'T04123', tglAmbil: '2026-11-25', rute: 'BSR - 107', lambung: 'WHL 044', wajibDasar: ['tglMuat', 'jamMuat', 'room', 'noDoManual'] },
                   { id: 'T04131', tglAmbil: '2026-11-25', rute: '107 - PORT', lambung: 'WHL 044', wajibDasar: ['tglBongkar', 'jamBongkar', 'tonMuat'] },
                   { id: 'T04090', tglAmbil: '2026-11-24', rute: 'BSR - 107', lambung: 'WHL 029', wajibDasar: ['tglMuat', 'jamMuat', 'room', 'noDoManual'] }],
    'WHL-D-0031': [], 'WHL-D-0044': []
  };
  /* hapus-do-foto-5des: DO yang sudah terkirim otomatis (kiosKartu.terkirim, maks 5) */
  var TK_AWAL = { 'WHL-D-0031': [{ id: 'T04011', rute: '107 - PORT', lambung: 'WHL 1121', sjb: 'E1261204081122 99999 31.40', foto: 'https:/' + '/drive.google.com/file/d/TIRUAN_T04011', thumb: '', waktuFoto: '2026-12-05 08:12:44' }] };
  function terkirimT(k) { var dari = (DO_AWAL[k.kartu] || []).filter(function (d) { return T.lapor[d.id] && T.foto[d.id]; }).map(function (d) { return { id: d.id, rute: d.rute, lambung: d.lambung, sjb: (T.isian[d.id] || {}).sjb || T.foto[d.id].barcode.join(' ; '), foto: T.foto[d.id].url, thumb: '', waktuFoto: '2026-12-05 09:00:00' }; });
    return dari.reverse().concat(TK_AWAL[k.kartu] || []).slice(0, 5); }
  var PETUGAS = {   /* contoh latihan; di server asli teksnya dari GASPOL_PETUGAS (Kios.gs) */
    PERBAIKAN: { jenis: 'PERBAIKAN', label: 'Perbaikan', kelompok: 'Mekanik', nama: [], teks: 'Petugas Perbaikan: Mekanik' },
    SERVICE: { jenis: 'SERVICE', label: 'Service', kelompok: 'Maintenance Service', nama: [], teks: 'Petugas Service: Maintenance Service' },
    GREASING: { jenis: 'GREASE', label: 'Greasing', kelompok: 'Maintenance Service', nama: [], teks: 'Petugas Greasing: Maintenance Service' },
    BAN: { jenis: 'GANTI BAN', label: 'Ban / Tyre', kelompok: 'Tyreman', nama: [], teks: 'Petugas Ban / Tyre: Tyreman' } };
  function jawab(o) { o.waktuServer = Date.now(); return o; }
  function gagal(kode, pesan, tambah) { var o = { ok: false, kode: kode, pesan: pesan }; Object.keys(tambah || {}).forEach(function (k) { o[k] = tambah[k]; }); return jawab(o); }
  function kat(fn) { return { gaspolFotoDo: 'TULIS', gaspolFotoDo3: 'TULIS', gaspolDoMtbIsi: 'TULIS', kiosDoIsian: 'TULIS', kiosLaporDo: 'TULIS', kiosBatalLaporDo: 'TULIS', kiosRequest: 'UANG', kiosSolarKantor: 'UANG', kiosTtd: 'UANG', kiosTolakDriver: 'UANG', kiosBatal: 'UANG' }[fn] || 'BACA'; }
  function cariKartu(isi) { var m = String(isi || '').match(/WHL-D-\d+/i), id = m ? m[0].toUpperCase() : ''; if (KARTU[id]) return KARTU[id]; var n = String(isi || '').trim().toUpperCase(); return Object.keys(KARTU).map(function (k) { return KARTU[k]; }).filter(function (k) { return k.driver === n; })[0] || null; }
  function wajibDo(d) { var w = d.wajibDasar.slice(), f = T.foto[d.id]; if (f && !f.terbaca) w.push('sjb', 'tonBongkar'); return w; }
  function terbuka(k) { return (DO_AWAL[k.kartu] || []).filter(function (d) { return !T.lapor[d.id]; }).map(function (d) { var f = T.foto[d.id]; return { id: d.id, tglAmbil: d.tglAmbil, rute: d.rute, lambung: d.lambung, foto: f ? f.url : '', thumb: '', barcode: f ? f.barcode.join(' ; ') : '', wajib: f ? wajibDo(d) : d.wajibDasar.slice(), isian: T.isian[d.id] || {} }; }); }
  function reqAktif(k) { var r = Object.keys(T.req).map(function (i) { return T.req[i]; }).filter(function (r) { return r.kartu === k.kartu && /^(MENUNGGU|MEMPROSES|DISETUJUI|DITOLAK DRIVER)$/.test(r.status); }).pop(); return r ? r.id : ''; }
  function majukan(r) {   /* admin tiruan: MENUNGGU -> MEMPROSES -> (DISETUJUI / SELESAI) */
    var umur = Date.now() - r.dibuat;
    if (r.status === 'MENUNGGU' && umur > 2000) { r.status = 'MEMPROSES'; r.versi++; }
    if (r.status === 'MEMPROSES' && umur > 4000) {
      r.versi++;
      if (r.jenis === 'JALAN') { r.status = 'DISETUJUI'; r.waktuAdmin = '2026-11-25 08:12:40'; r.admin = 'PUPUT'; r.idTrip = 'T04140'; }
      else if (r.jenis === 'PERBAIKAN') { r.status = 'SELESAI'; r.catAdmin = 'OK · Tiket Pos Kontrol PK-0102 PERBAIKAN'; }
      else if (r.jenis === 'SERAP') { r.status = 'SELESAI'; var k = KARTU[r.kartu]; k.serap = { unit: r.unit, sejak: '25/11/2026 08:20', asal: k.lambung, tiket: 'TANPA TIKET' }; k.lambung = r.unit; }
      else r.status = 'SELESAI';
    }
    if (r.status === 'DITOLAK DRIVER' && Date.now() - r.ditolakT > 4000) { r.status = 'DISETUJUI'; r.uj = 900000; r.catAdmin = 'Revisi: 2 rit'; r.rit = 2; r.versi++; }
  }
  var FN = {
    gaspolPing: function () { return { aktif: true, pesan: '', build: 'tiruan', minKode: 1, kontrak: 1, urlLama: window.GSP_KONFIG.URL_LAMA, urlVersi: window.GSP_KONFIG.URL_VERSI, urlSetorDo: 'https:/' + '/script.google.com/macros/s/TIRUAN/exec?mode=setordo&dari=gaspol', urlBukuSjb: 'https:/' + '/script.google.com/macros/s/TIRUAN/exec?mode=bukusjb&dari=gaspol', urlFotoDoLama: '', fitur: { fotoDoNative: true, aiBacaDo: false, cetakBluetooth: false }, uangMaksDetik: 180 }; },
    gaspolDaftar: function (a, b) { var p = a[0] || {}; if (p.pin !== PIN_LATIHAN) return { gagal: gagal('PIN_SALAH', 'PIN salah (latihan: 123456).') }; var tok = 'TIRUAN.' + p.kode + '.' + Math.random().toString(36).slice(2); T.token[tok] = { kode: p.kode, nama: p.nama || p.kode, perangkat: b.perangkat }; return { kode: p.kode, nama: p.nama || p.kode, token: tok, berlakuSampai: new Date(Date.now() + 30 * 864e5).toISOString() }; },
    gaspolCabut: function (a) { var p = a[0] || {}; if (p.pin !== PIN_LATIHAN) return { gagal: gagal('PIN_SALAH', 'PIN salah.') }; Object.keys(T.token).forEach(function (t) { if (T.token[t].kode === p.kode) T.token[t].dicabut = true; }); return { ok: true, kode: p.kode, dicabut: true }; },
    gaspolDaftarTablet: function (a) { var p = a[0] || {}; if (p.pin !== PIN_LATIHAN) return { gagal: gagal('PIN_SALAH', 'PIN salah.') }; return { ok: true, tablet: Object.keys(T.token).map(function (t) { var x = T.token[t]; return { kode: x.kode, nama: x.nama, status: x.dicabut ? 'DICABUT' : 'AKTIF', didaftarkan: '25/11/2026', oleh: p.pendaftar, terakhir: '', versi: 3 }; }) }; },
    gaspolCekToken: function (a, b, sesi) { return { ok: true, kode: sesi.kode, nama: sesi.nama, berlakuSampai: new Date(Date.now() + 30 * 864e5).toISOString() }; },
    kiosPing: function () { return { ok: true, build: 'tiruan' }; },
    kiosKartu: function (a) { var k = cariKartu(a[0]); if (!k) return { error: 'Kartu ' + String(a[0]).slice(0, 30) + ' tidak dikenal. Minta admin mendaftarkan kartumu.' }; return Object.assign({ ok: true }, JSON.parse(JSON.stringify(k)), { terbuka: terbuka(k), terkirim: terkirimT(k), reqAktif: reqAktif(k) }); },
    kiosSaranDriver: function () { return { ok: true, driver: Object.keys(KARTU).map(function (k) { return KARTU[k].driver; }) }; },
    kiosDaftarUnit: function () { return { ok: true, unit: ['WHL 029', 'WHL 044', 'WHL 052', 'WHL 061', 'WHL 1121', 'WHL 1127'], pk: { 'WHL 052': 'PERBAIKAN' } }; },
    kiosDaftarPilihan: function () { return { ok: true, unit: ['WHL 029', 'WHL 044', 'WHL 052', 'WHL 061', 'WHL 1121', 'WHL 1127'], staf: ['AGUNG PRASETYO', 'DIMAS SAPUTRA', 'RIKE AMELIA'], bagian: ['MEKANIK', 'PENGAWAS', 'ADMIN'], mesin: ['MESIN DONGFENG', 'GENSET POOL'], literMaks: 300, literYakin: 200 }; },
    kiosFotoStatus: function (a) { var p = a[0] || {}, f = T.foto[p.idTrip]; return { ok: true, foto: f ? f.url : '', thumb: '', barcode: f ? f.barcode.join(' ; ') : '', isian: T.isian[p.idTrip] || {}, wajib: [] }; },
    gaspolFotoDo: function (a) {
      var p = a[0] || {}, k = KARTU[p.kartu], d = (DO_AWAL[p.kartu] || []).filter(function (x) { return x.id === p.idTrip; })[0];
      if (!k || !d) return { error: 'Kartu / nomor DO tidak terbawa. Tutup layar foto lalu ulangi.' };
      var kode = (p.barcode || []).map(function (x) { return String(x).replace(/^OCR:/, ''); }).filter(function (x) { return /^[A-Z][A-Z0-9]\d{12}/.test(x); });
      if (kode.length) { var h = kode[0].match(/^[A-Z]+/)[0].length, harus = /BSR/.test(d.rute) ? 2 : 1; if ((harus === 2) !== (h >= 2)) return { error: 'SALAH KERTAS: barcode ' + kode[0] + ' bukan kertas rute ' + d.rute + '. Foto kertas yang benar.', salahKertas: true }; }
      T.foto[d.id] = { url: 'https:/' + '/drive.google.com/file/d/TIRUAN_' + d.id, barcode: p.barcode || [], terbaca: kode.length > 0 };
      return { ok: true, idTrip: d.id, url: T.foto[d.id].url, thumb: '', barcode: (p.barcode || []).join(' ; '), wajib: wajibDo(d), isian: T.isian[d.id] || {} };
    },
    /* foto3-mtb-10des: 3 foto per DO (latihan) */
    gaspolFotoDo3: function (a) {
      var p = a[0] || {}, d = (DO_AWAL[p.kartu] || []).filter(function (x) { return x.id === p.idTrip; })[0];
      if (!KARTU[p.kartu] || !d) return { error: 'Kartu / nomor DO tidak terbawa. Tutup layar foto lalu ulangi.' };
      if (!/^(PSU|ISP|SBL)$/.test(p.jenis || '')) return { error: 'Jenis kertas harus PSU / ISP / SBL.' };
      var s = T.slot3 = T.slot3 || {}; s[d.id] = s[d.id] || {}; s[d.id][p.jenis] = true;
      if (p.jenis === 'SBL') T.foto[d.id] = { url: 'https:/' + '/drive.google.com/file/d/TIRUAN_SBL_' + d.id, barcode: [], terbaca: true };
      return { ok: true, idDo: 'DO-TIRUAN-' + d.id, slot: { PSU: !!s[d.id].PSU, ISP: !!s[d.id].ISP, SBL: !!s[d.id].SBL } };
    },
    gaspolDoMtbKonteks: function () { return { unit: [{ lambung: '0537', per: 'CPS', driver: 'BUDI SANTOSO', nopol: 'BG 8001 XY', aktif: true }], hariIni: new Date().toISOString().slice(0, 10) }; },
    gaspolDoMtbCari: function () { return {}; },
    gaspolDoMtbOcr: function () { return { error: 'OCR server tidak ada di mode latihan.' }; },
    gaspolDoMtbIsi: function (a) { var p = a[0] || {}; T.isiMtb = T.isiMtb || {}; T.isiMtb[p.idTrip] = p; return { ok: true, idDo: 'DO-TIRUAN-' + p.idTrip, beda: p.isi && p.isi.netto === '1' ? ['Netto (kg): tersimpan "30000", baru "1"'] : [] }; },
    kiosDoIsian: function (a) { var p = a[0] || {}; if (!T.foto[p.idTrip]) return { error: 'Foto DO ' + p.idTrip + ' dulu.' }; var isi = T.isian[p.idTrip] = T.isian[p.idTrip] || {}; Object.keys(p).forEach(function (x) { if (x !== 'kartu' && x !== 'idTrip' && p[x] !== '' && p[x] != null) isi[x] = p[x]; }); return { ok: true, isian: isi, laporNanti: true }; },
    kiosLaporDo: function (a) { var p = a[0] || {}, d = (DO_AWAL[p.kartu] || []).filter(function (x) { return x.id === p.idTrip; })[0]; if (!d || !T.foto[d.id]) return { ok: false, alasan: 'belum ada foto' }; var isi = T.isian[d.id] || {}; if (wajibDo(d).some(function (k) { return isi[k] === undefined || isi[k] === ''; })) return { ok: false, alasan: 'isian belum lengkap' }; T.lapor[d.id] = 1; return { ok: true }; },
    kiosBatalLaporDo: function (a) { var p = a[0] || {}; Object.keys(TK_AWAL).forEach(function (x) { TK_AWAL[x] = TK_AWAL[x].filter(function (d) { return d.id !== p.idTrip; }); }); delete T.foto[p.idTrip]; delete T.isian[p.idTrip]; delete T.lapor[p.idTrip]; return { ok: true, idTrip: p.idTrip }; },
    kiosRequest: function (a) {
      var p = a[0] || {}, k = KARTU[p.kartu]; if (!k) return { error: 'Kartu tidak dikenal.' };
      var ada = reqAktif(k); if (ada) return { ok: true, id: ada, sudahAda: true };
      if (p.jenis === 'JALAN') { if (k.perbaikan && !k.izinBerlaku) return { error: 'Unit ' + k.perbaikan.lambung + ' masih ' + k.perbaikan.jenis + ' di Pos Kontrol. Tidak bisa ambil uang jalan sampai unit dicatat READY di Pos Kontrol.', perbaikan: true };
        var belum = terbuka(k).filter(function (d) { return !d.foto; }).map(function (d) { return d.id; }); if (belum.length && !p.tanpaFoto) return { error: 'Foto & isi data DO dulu: ' + belum.join(', ') + '. Tekan tombol 📷 / ✍️ di daftar DO belum lapor, atau minta izin admin.', belumFoto: belum }; }
      if (p.jenis === 'SOLAR' && !(Number(p.liter) > 0)) return { error: 'Jumlah solar (liter) belum benar.' };
      if (p.jenis === 'SERAP' && !/^WHL \d{3,4}$/.test(p.unit || '')) return { error: 'Unit serapan belum benar.' };
      var id = 'R' + String(++T.nReq + 900).padStart(5, '0');
      T.req[id] = { id: id, kartu: k.kartu, jenis: p.jenis, status: 'MENUNGGU', dibuat: Date.now(), uj: p.jenis === 'JALAN' ? 850000 : 0, rit: 1, rute: 'BSR - 107', voucher: 'V-1182', solar: p.jenis === 'SOLAR' ? Number(p.liter) : 120, versi: 1, ttd: p.ttd || '', unit: p.unit || '', catatan: p.jenis === 'SERAP' ? '🔄 Serap ke ' + p.unit + ' · unit asal ' + k.lambung : (p.catatan || ''), lambung: p.lambung, p: p };
      if (p.jenis === 'IZIN') { T.req[id].status = 'MENUNGGU'; return { ok: true, id: id, izin: true }; }
      if (p.jenis === 'PERBAIKAN') {   /* V359+: langsung tiket Pos Kontrol tanpa admin + petugas per jenis (gaspol-perbaikan-ke-poskontrol-26nov) */
        var j = String(p.catatan || '').split(' · ')[0], ptg = PETUGAS[j] || PETUGAS.PERBAIKAN, r0 = T.req[id];
        r0.status = 'SELESAI'; r0.petugas = ptg; r0.catAdmin = 'Tiket Pos Kontrol TRINTIN ab12cd34 · langsung ke Pos Kontrol tanpa admin · ' + ptg.teks;
        return { ok: true, id: id, langsungPk: true, petugas: ptg };
      }
      return p.jenis === 'SOLAR' ? { ok: true, id: id, solar: true } : p.jenis === 'SERAP' ? { ok: true, id: id, serap: true, unit: p.unit, asal: k.lambung } : { ok: true, id: id };
    },
    kiosSolarKantor: function (a) { var p = a[0] || {}; if (!(Number(p.liter) > 0)) return { error: 'Jumlah solar (liter) belum benar.' }; if (!p.nama) return { error: 'Isi nama pengawas / mekanik yang mengambil.' }; return { ok: true, id: 'R' + String(++T.nReq + 900).padStart(5, '0') }; },
    kiosStatus: function (a) {
      var r = T.req[a[0]]; if (!r) return { error: 'Request tidak ditemukan.', hilang: true };
      majukan(r); if (r.jenis === 'IZIN' && r.status === 'SELESAI') KARTU[r.kartu].izinBerlaku = true;
      if (String(a[1]) === String(r.versi)) return { ok: true, tidakBerubah: true, versi: r.versi };
      return { ok: true, req: { id: r.id, status: r.status, jenis: r.jenis, uj: r.uj, rit: r.rit, rute: r.rute, voucher: r.voucher, solar: r.solar, catatan: r.catatan, catAdmin: r.catAdmin || '', admin: r.admin || '', waktuAdmin: r.waktuAdmin || '', idTrip: r.idTrip || '', tf: '' }, antre: r.status === 'MENUNGGU' ? 1 : 0, versi: r.versi, petugas: r.jenis === 'PERBAIKAN' ? (r.petugas || null) : null };
    },
    kiosTtd: function (a) { var r = T.req[a[0]]; if (!r) return { error: 'Request tidak ditemukan.' }; if (r.status !== 'DISETUJUI') return { error: 'Request belum disetujui admin.' }; r.status = 'DITANDATANGANI'; r.ttd = a[1]; r.versi++; return { ok: true }; },
    kiosTolakDriver: function (a) { var r = T.req[a[0]]; if (!r) return { error: 'Request tidak ditemukan.' }; r.status = 'DITOLAK DRIVER'; r.catAdmin = '↩ DITOLAK DRIVER 08:13: ' + a[1]; r.ditolakT = Date.now(); r.versi++; return { ok: true }; },
    kiosBatal: function (a) { var r = T.req[a[0]]; if (!r) return { error: 'Request tidak ditemukan.' }; if (r.status !== 'MENUNGGU') return { error: 'Request sudah diproses admin, tidak bisa dibatalkan.' }; r.status = 'DIBATALKAN'; return { ok: true }; },
    kiosCetakDriver: function (a) {
      var r = T.req[a[0]] || Object.keys(T.req).map(function (i) { return T.req[i]; }).filter(function (x) { return x.kartu === a[1] && /DITANDATANGANI|SELESAI/.test(x.status); }).pop(); if (!r) return { error: 'Belum ada kwitansi / voucher hari ini.' };
      var k = KARTU[r.kartu];
      return { ok: true, dicetak: '25/11/2026 08.15', admin: 'PUPUT', hanyaSolar: r.jenis === 'SOLAR', req: { id: r.id, admin: 'PUPUT', waktuAdmin: '25/11/2026 08:12:40', ttd: r.ttd, tf: '' },
        trips: [{ id: 'T04140', tglAmbil: '2026-11-25', shiftAmbil: 'PAGI', driver: k.driver, lambung: k.lambung, nopol: k.nopol, rute: r.jenis === 'SOLAR' ? 'SOLAR SAJA' : 'BSR - 107', kwitansi: 'KW-25112026-031', uangJalan: r.uj, solar: r.solar, voucher: r.voucher, literVoucher: String(r.solar), keterangan: '' }] };
    }
  };
  function proses(b) {
    T.panggilan.push({ fn: b.fn, cid: b.cid || '', t: Date.now(), args: b.args });
    return new Promise(function (ok, no) {
      setTimeout(function () {
        if (T.putus) { var e = new Error('Tidak ada sinyal.'); e.jaringan = true; no(e); return; }
        if (!FN[b.fn]) return ok(gagal('FN_TIDAK_ADA', 'Fungsi ' + b.fn + ' tidak ada di app GASPOL.'));
        if (!/^[A-Za-z0-9_-]{8,80}$/.test(String(b.perangkat || ''))) return ok(gagal('ARGUMEN_SALAH', 'Id perangkat tidak valid.'));
        var tanpa = /^gaspol(Ping|Daftar|Cabut|DaftarTablet)$/.test(b.fn), sesi = null;
        if (!tanpa) {
          sesi = T.token[b.token]; if (!b.token) return ok(gagal('TOKEN_KOSONG', 'Tablet belum terdaftar.'));
          if (!sesi) return ok(gagal('TOKEN_SALAH', 'Tablet belum terdaftar / token rusak. Daftar ulang.'));
          if (sesi.dicabut) return ok(gagal('DICABUT', 'Tablet ini sudah dicabut. Minta Fanza/Reza/Rike mendaftarkan ulang.'));
          if (sesi.perangkat !== b.perangkat) return ok(gagal('PERANGKAT_BEDA', 'Token dipakai di perangkat lain.'));
        }
        var k = kat(b.fn), kunci = '';
        if (k !== 'BACA') {
          if (!/^[A-Za-z0-9_-]{12,64}$/.test(String(b.cid || ''))) return ok(gagal('CID_WAJIB', 'Kiriman tanpa id (cid).'));
          kunci = (sesi ? sesi.kode : '') + '_' + b.cid;
          if (T.cid[kunci]) return ok(jawab({ ok: true, hasil: T.cid[kunci], ulang: true }));
          if (k === 'UANG' && !(Math.abs(Date.now() - Number(b.t)) <= 180000)) return ok(gagal('KEDALUWARSA', 'Kiriman ini sudah lewat 3 menit (sinyal putus?). Belum diproses — ulangi.'));
        }
        var h = FN[b.fn](b.args || [], b, sesi);
        if (h && h.gagal) return ok(h.gagal);
        if (kunci) T.cid[kunci] = h;
        ok(jawab({ ok: true, hasil: h }));
      }, T.jeda);
    });
  }
  akar.GSP_TIRUAN = { proses: proses, T: T, PIN_LATIHAN: PIN_LATIHAN, KARTU: KARTU };
  if (typeof module !== 'undefined' && module.exports) module.exports = akar.GSP_TIRUAN;
})(typeof window !== 'undefined' ? window : globalThis);
