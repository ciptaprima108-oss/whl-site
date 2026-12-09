/* v1.2 — ATURAN & TEKS yang disalin dari GASPOL web (kios.html Input DO, live V357) supaya fungsi app = web.
   Murni (tanpa DOM) -> diuji node di laptop (uji/uji-unit.mjs). Komentar "kios.html: <fungsi>" = asal salinan. */
(function (akar) {
  'use strict';
  var F = {};
  /* label & petunjuk isian DO (kios.html LABEL_ISI / PETUNJUK_ISI) */
  F.LABEL_ISI = { sjb: 'No. SJB (barcode)', tonBongkar: 'Berat bersih (ton)', tglMuat: 'Tanggal muat', jamMuat: 'Jam muat', room: 'ROOM', noDoManual: 'No. SJB muat (pilih U / K, lalu ketik angka)', tglBongkar: 'Tanggal bongkar', jamBongkar: 'Jam bongkar', tonMuat: 'Tonase muat (ton)' };
  F.PETUNJUK_ISI = { sjb: 'No. SJB di barcode tidak terbaca — ketik angka di bawah barcode', tonBongkar: 'berat di barcode tidak terbaca — ketik Berat Bersih di kertas DO', tglBongkar: 'ambil dari Tgl. Keluar di DO bongkar', jamBongkar: 'ambil dari Jam Keluar di DO bongkar' };
  F.jenisIsian = function (k) { return /^tgl/.test(k) ? 'tgl' : /^jam/.test(k) ? 'jam' : k === 'room' ? 'room' : k === 'noDoManual' ? 'sjb' : k === 'sjb' ? 'kode' : 'ton'; };
  F.fmtJam = function (v) { var d = String(v).replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d; };
  F.fmtTon = function (v) { var x = String(v).replace(/\./g, ',').replace(/[^\d,]/g, ''), p = x.split(','); return (p[0].slice(0, 2)) + (p.length > 1 ? ',' + p.slice(1).join('').slice(0, 2) : ''); };
  F.fmtKode = function (v) { return String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14); };
  F.jamSah = function (v) { var m = String(v).match(/^(\d{2}):(\d{2})$/); return !!m && +m[1] < 24 && +m[2] < 60; };
  F.isoTgl = function (off, kini) { var d = new Date((kini || Date.now()) + off * 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  /** kios.html cekIsi: benar / tidak tiap jenis isian */
  F.cekIsi = function (j, v) {
    v = String(v == null ? '' : v);
    if (j === 'tgl') return /^\d{4}-\d{2}-\d{2}$/.test(v);
    if (j === 'jam') return F.jamSah(v);
    if (j === 'room') return v.trim().length >= 2;
    if (j === 'sjb') return /^[UK]\d{3,10}$/.test(v);
    if (j === 'kode') return /^[A-Z][A-Z0-9]\d{12}$/.test(v);
    var n = parseFloat(v.replace(',', '.')); return n >= 5 && n <= 80;
  };
  F.lengkapDo = function (t) { var w = t.wajib || [], isi = t.isian || {}; return !!t.foto && w.every(function (k) { return isi[k] !== '' && isi[k] != null; }); };
  F.kurangIsi = function (t) { return (t.wajib || []).filter(function (k) { var v = (t.isian || {})[k]; return v === '' || v == null; }); };
  F.tglId = function (x) { x = String(x || ''); return /^\d{4}-\d{2}-\d{2}$/.test(x) ? x.slice(8) + '/' + x.slice(5, 7) + '/' + x.slice(0, 4) : x; };
  F.ringkasIsian = function (t) { var i = t.isian || {}, a = []; if (i.tglMuat || i.jamMuat) a.push('Muat ' + F.tglId(i.tglMuat) + ' ' + (i.jamMuat || '')); if (i.room) a.push('ROOM ' + i.room); if (i.noDoManual) a.push('SJB ' + i.noDoManual); if (i.tglBongkar || i.jamBongkar) a.push('Bongkar ' + F.tglId(i.tglBongkar) + ' ' + (i.jamBongkar || '')); if (i.tonMuat !== '' && i.tonMuat != null) a.push(String(i.tonMuat).replace('.', ',') + ' ton'); if (i.sjb) a.push('No. SJB ' + i.sjb); if (i.tonBongkar !== '' && i.tonBongkar != null) a.push('berat ' + String(i.tonBongkar).replace('.', ',') + ' t'); return a.join(' · '); };
  /** isian awal dari tulisan OCR yang dicatat server ("OCR:<B1>") — kios.html bukaIsian */
  F.isianOcr = function (barcode, isi) {
    /* kios.html memakai \d{4,6} rakus (kode transportir 5 angka -> angka pertama berat ikut terpotong, mis. 12.45 jadi 2.45);
       di app urutan 5,4,6 + berat 1-150 sama dengan pembaca tulisan (dilaporkan ke Dodi untuk web) */
    var ocr = (String(barcode || '').match(/OCR:([A-Z0-9.]+)/) || [])[1] || '', mo = null;
    [5].some(function (n) { var x = ocr.match(new RegExp('^([A-Z][A-Z0-9]\\d{12})\\d{' + n + '}(\\d{1,3}\\.\\d{2})$')); /* foto-do-cepat-ipad-1des P2: tulisan wajib transportir 5 angka + berat 2 desimal */ if (x && +x[2] >= 1 && +x[2] <= 150) { mo = x; return true; } return false; });
    isi = Object.assign({}, isi || {}); if (!mo) return { isi: isi, ocr: false };
    if (!isi.sjb) isi.sjb = mo[1]; if (isi.tonBongkar === '' || isi.tonBongkar == null) isi.tonBongkar = Number(mo[2]);
    return { isi: isi, ocr: true };
  };
  F.kunciUnit = function (l) { return String(l || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); };
  F.unitDoBeda = function (t, K) { return !!(t && t.lambung && K && K.lambung && F.kunciUnit(t.lambung) !== F.kunciUnit(K.lambung)); };
  F.labelUnitBeda = function (t, K) { return t && (t.unitSerap || (K && K.serap)) ? 'UNIT SERAP' : 'UNIT BEDA'; };
  F.jenisRute = function (r) { r = String(r || '').toUpperCase(); return /BSR/.test(r) ? 'BSR' : /PORT/.test(r) ? 'PORT' : ''; };
  /* setor-do-trip-terlama-1des (Fanza 1 Des, = kios.html G1-G4): DO belum lapor urut TERLAMA di atas + tanggal ambil UJ & umur
     + RUTE besar tebal berwarna. Driver tetap memilih sendiri DO mana yang difoto (tidak dipaksa). */
  F.ruteLabel = function (r) { var u = String(r || '').toUpperCase(); return /BSR/.test(u) ? 'BSR - 107' : /PORT\s*-\s*ALR/.test(u) ? 'PORT - ALR' : /MIP\s*-\s*107/.test(u) ? 'MIP - 107' : /MIP\s*-\s*PORT/.test(u) ? 'MIP - PORT' : (/107/.test(u) && /PORT/.test(u)) ? '107 - PORT' : u; };
  F.ruteWarna = function (l) { return { 'BSR - 107': '#7c3aed', '107 - PORT': '#0369a1', 'PORT - ALR': '#047857', 'MIP - 107': '#b45309', 'MIP - PORT': '#b45309' }[l] || '#475569'; };
  F.umurHari = function (t, K) { var a = String((t && t.tglAmbil) || ''), b = String((K && K.hariIni) || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return -1; return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8))) / 864e5); };
  /** umur ambil UJ -> { n, teks, lama } ; lama = merah (>= 3 hari) */
  F.umurUj = function (t, K) { var n = F.umurHari(t, K), tg = String((t && t.tglAmbil) || '').split('-').reverse().join('/'); return { n: n, lama: n >= 3, teks: '📅 Ambil UJ ' + tg + (n < 0 ? '' : ' · ' + (n === 0 ? 'hari ini' : n + ' hari lalu')) }; };
  F.kunciUrutDo = function (t) { return String(t.tglAmbil || '9999') + '|' + ('000000' + String(t.id || '').replace(/\D/g, '')).slice(-6); };
  F.urutTerlama = function (tb) { return tb.map(function (t, i) { return i; }).sort(function (a, b) { var x = F.kunciUrutDo(tb[a]), y = F.kunciUrutDo(tb[b]); return x < y ? -1 : x > y ? 1 : a - b; }); };
  F.kunciTerlamaGrup = function (tb, ix) { var k = '~'; ix.forEach(function (i) { if (!F.lengkapDo(tb[i])) { var x = F.kunciUrutDo(tb[i]); if (x < k) k = x; } }); return k; };
  /** ID DO belum lengkap paling tua — hanya kalau DO belum lengkap >= 2 (selain itu '') */
  F.idTerlama = function (K) { var tb = (K && K.terbuka) || [], b = F.urutTerlama(tb).filter(function (i) { return !F.lengkapDo(tb[i]); }); return b.length > 1 ? tb[b[0]].id : ''; };
  /** DO dikelompokkan per unit asli DO (kios.html gambarTerbuka); isi grup urut terlama, grup yang punya DO belum lengkap paling tua di atas, seri -> unit sekarang dulu */
  F.grupDo = function (K) {
    var tb = K.terbuka || [], g = {}, urut = [], kSkr = F.kunciUnit(K.lambung);
    F.urutTerlama(tb).forEach(function (i) { var t = tb[i], k = F.kunciUnit(t.lambung) || '-'; if (!g[k]) { g[k] = { lambung: t.lambung || 'Unit belum tercatat', ix: [], skr: k === kSkr }; urut.push(k); } g[k].ix.push(i); });
    urut.sort(function (a, b) { var x = F.kunciTerlamaGrup(tb, g[a].ix), y = F.kunciTerlamaGrup(tb, g[b].ix); return x < y ? -1 : x > y ? 1 : (b === kSkr) - (a === kSkr); });
    return urut.map(function (k) { return g[k]; });
  };
  F.rapiLambung = function (u) { u = String(u || '').trim().toUpperCase(); var m = u.replace(/\s+/g, '').match(/^(?:WHL)?-?(\d{1,4})$/); return m ? 'WHL ' + (m[1].length >= 4 ? m[1] : ('000' + m[1]).slice(-3)) : u; };
  F.level = function (rit) { return rit >= 60 ? '🏆 LEGENDA' : rit >= 45 ? '🥇 SENIOR' : rit >= 25 ? '🥈 ANDALAN' : '⭐ PEMULA'; };
  F.sapaan = function (jam) { var h = jam == null ? new Date().getHours() : jam; return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
  /* kategori request perbaikan = jenis tiket Pos Kontrol (kios.html KAT_PRB) */
  F.KAT_PRB = { SERVICE: { ik: '🛢️', nm: 'SERVICE', ket: 'ganti oli / filter / rutin', item: ['Ganti oli mesin', 'Ganti filter oli', 'Ganti filter solar', 'Ganti filter udara', 'Tambah / ganti air radiator', 'Cek & setel rem'] },
    GREASING: { ik: '🧴', nm: 'GREASING', ket: 'pelumasan unit', item: [] },
    PERBAIKAN: { ik: '🔧', nm: 'PERBAIKAN', ket: 'ada yang rusak', item: ['Mesin: susah hidup / overheat / kurang tenaga', 'Rem: blong / bunyi / tidak pakem', 'Kopling / transmisi: gigi susah masuk', 'Kelistrikan: lampu / aki / starter / klakson', 'Per / shock / suspensi patah', 'Kemudi / power steering berat', 'Hidrolik dump / PTO tidak naik', 'Bak / pintu bak / las retak', 'Bocor: oli / solar / angin', 'Kabin: AC / wiper / kaca / spion', 'Lainnya (tulis di keterangan)'] },
    BAN: { ik: '🛞', nm: 'BAN / TYRE', ket: 'ban bocor / pecah / botak', item: [] } };   /* v1.2.2: jenis ke-4 = kios.html gaspol-4-jenis-petugas-26nov */
  /** catatan request PERBAIKAN (kios.html kirimRequest) -> {catatan} / {error} */
  F.catatanPerbaikan = function (kat, centang, ket) {
    if (!kat || !F.KAT_PRB[kat]) return { error: 'Pilih dulu jenisnya: Perbaikan, Service, Greasing, atau Ban / Tyre.' };
    var item = F.KAT_PRB[kat].item.filter(function (n, i) { return centang[i]; }); ket = String(ket || '').trim();
    if (!item.length && !ket && kat !== 'GREASING' && kat !== 'BAN') return { error: 'Centang minimal satu pekerjaan atau tulis keterangannya.' };
    var dflt = kat === 'GREASING' ? 'Greasing unit' : (kat === 'BAN' ? 'Cek / ganti ban (laporan driver)' : '');
    return { catatan: kat + ' · ' + (item.length ? item.join(', ') : dflt) + (ket ? (item.length || dflt ? ' · ' : '') + ket : '') };
  };
  /** liter solar (kios.html skLiterCek): koma/titik desimal, titik ribuan ditolak, maks literMaks */
  F.cekLiter = function (v, literMaks) {
    var t = String(v == null ? '' : v).trim().replace(/\s*(L|LT|LTR|LITER)$/i, ''); if (!t) return { error: 'Isi jumlah solar (liter), mis. 40' };
    if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return { error: 'Tulis liter tanpa titik ribuan: 1000, bukan 1.000' };
    if (!/^\d{1,4}([.,]\d{1,2})?$/.test(t)) return { error: 'Liter harus angka, mis. 40 atau 40,5' };
    var l = Number(t.replace(',', '.')), mx = literMaks || 1000; if (!(l > 0)) return { error: 'Jumlah solar harus lebih dari 0 L' };
    if (l > mx) return { error: l + ' L terlalu besar (maks ' + mx + ' L sekali ambil). Cek lagi.' };
    return { ok: true, l: l };
  };
  /** saat driver menekan "Lanjut" di kartu (kios.html lanjutDariKartu): apa yang menghalangi? */
  F.putusLanjut = function (K, izin) {
    var tb = K.terbuka || [], belum = tb.filter(function (t) { return !F.lengkapDo(t); }), sv = K.servis || {}, pk = K.perbaikan;
    if (pk && pk.tahan) return { jenis: 'TAHAN', ik: '⛔', jd: K.serap ? 'Kamu ditahan Pos Kontrol' : 'Unit ' + pk.lambung + ' ditahan Pos Kontrol', daftar: (pk.keluhan || 'Administrasi').toUpperCase() + ' · ' + pk.lambung + (pk.driver ? ' · ' + pk.driver : '') + ' · sejak ' + pk.tgl,
      ket: 'Selesaikan dulu: ' + (pk.keluhan || 'administrasi') + '. Setelah beres, lapor ke pengawas Pos Kontrol supaya unit dicatat READY — baru bisa ambil uang jalan.' + (K.serap ? '' : ' Yang ditahan unitnya saja — kamu boleh bawa unit lain: tekan 🔄 Serap unit lain (admin yang mengizinkan).'), kiri: '👍 Oke, saya urus dulu', izin: false, serap: !K.serap };
    if (pk) return { jenis: 'PERBAIKAN', ik: '🔧', jd: 'Unit masih ' + String(pk.jenis || 'perbaikan').toLowerCase() + ' di Pos Kontrol', daftar: pk.lambung + ' · tiket ' + pk.id + ' · ' + pk.status + ' sejak ' + pk.tgl,
      ket: (pk.keluhan ? 'Keluhan: ' + pk.keluhan + '. ' : '') + 'Pengawas Pos Kontrol belum menyelesaikan tiket ini, jadi unit belum boleh jalan dan tidak bisa ambil uang jalan sampai unit dicatat READY di Pos Kontrol.' + (K.serap ? '' : ' Kalau mau bawa unit lain, tekan 🔄 Serap unit lain (admin yang mengizinkan).'), kiri: '🔧 Oke, tunggu perbaikan', izin: false, serap: !K.serap };
    var isiKosong = belum.filter(function (t) { return t.foto && (t.wajib || []).length; });
    if (isiKosong.length) return { jenis: 'ISI', ik: '✍️', jd: 'Isi data DO dulu', daftar: 'DO ' + isiKosong.map(function (t) { return t.id; }).join(', '),
      ket: 'DO ini sudah difoto, tapi data dari kertasnya belum diisi (' + F.kurangIsi(isiKosong[0]).map(function (k) { return F.LABEL_ISI[k]; }).join(', ') + '). Wajib diisi dulu sebelum lanjut — tidak bisa minta izin.', kiri: '✍️ Isi data DO sekarang', izin: false, isiIx: tb.indexOf(isiKosong[0]), prb: true };   /* prb = tombol "Mau PERBAIKAN / SERVICE?" (gaspol-perbaikan-langsung-28nov) */
    if ((belum.length || sv.wajib) && !izin) return { jenis: sv.wajib && !belum.length ? 'SERVICE' : 'FOTO', ik: sv.wajib ? '🛢️' : '📷', jd: sv.wajib && belum.length ? 'Foto DO & service dulu' : sv.wajib ? 'Unit wajib service dulu' : 'Foto & isi data DO dulu',
      daftar: (belum.length ? 'DO ' + belum.map(function (t) { return t.id; }).join(', ') : '') + (belum.length && sv.wajib ? ' · ' : '') + (sv.wajib ? Number(sv.km).toLocaleString('id-ID') + ' km sejak ganti oli ' + sv.tgl : ''),
      ket: (belum.length ? 'Tekan tombol 📷 Foto DO / ✍️ Isi data DO di daftar. ' : '') + (sv.wajib ? 'Unit sudah lewat ' + Number(sv.batas).toLocaleString('id-ID') + ' km sejak ganti oli: request SERVICE dulu ke Pos Kontrol. ' : '') + 'Kalau terpaksa harus jalan, minta izin admin: admin yang memutuskan.',
      kiri: sv.wajib && !belum.length ? '🛢️ Request service sekarang' : '📷 Oke, foto dulu', izin: true, service: !!sv.wajib && !tb.some(function (t) { return !t.foto; }), prb: true };
    return null;
  };
  /** status request dari kiosStatus -> tindakan layar (kios.html cekStatus), urutan sama dengan web */
  F.putusStatus = function (q) {
    var j = q.jenis, s = q.status;
    if (j === 'IZIN' && s === 'SELESAI') return 'IZIN_OK';
    if (j === 'IZIN' && s === 'DITOLAK') return 'IZIN_TOLAK';
    if (j === 'SERAP' && s === 'SELESAI') return 'SERAP_OK';
    if (j === 'SERAP' && s === 'DITOLAK') return 'SERAP_TOLAK';
    if (j === 'SOLAR' && s === 'SELESAI') return 'SOLAR_OK';
    if (s === 'DITOLAK') return 'DITOLAK';
    if (s === 'DIBATALKAN') return 'BATAL';
    if (j === 'PERBAIKAN' && s === 'SELESAI') return 'PERBAIKAN_OK';
    if (s === 'DITOLAK DRIVER') return 'DITOLAK_DRIVER';
    if (s === 'DISETUJUI') return 'SETUJU';
    if (s === 'DITANDATANGANI' || s === 'SELESAI') return 'SELESAI';
    return 'TUNGGU';
  };
  F.tiketDariCatatan = function (cat) { var tk = String(cat || '').match(/Tiket Pos Kontrol\s+(\S+)\s+([A-Za-z0-9]+)/) || []; return tk[2] ? tk[1] + ' ' + tk[2] : ''; };
  F.alasanTolakDriver = function (cat) { return (String(cat || '').match(/^↩ DITOLAK DRIVER [\d:]+: ([^|]*)/) || [])[1] || ''; };
  F.unitSerapDariCatatan = function (cat) { return (String(cat || '').match(/Serap ke (WHL \d{3,4})/i) || [])[1] || ''; };
  F.SEMANGAT = ['Semangat, bawa pulang rit yang banyak!', 'Jalan aman, muatan aman, rezeki aman!', 'Hati-hati di tanjakan, utamakan selamat!', 'Senyum dulu, gas kemudian. Semoga lancar!', 'Unit kencang, hati tenang. Gaspol!', 'Kerja keras hari ini, senyum keluarga nanti!'];
  /** alasan tolak driver (kios.html gtKirim) */
  F.alasanTolak = function (pilih, ket) {
    ket = String(ket || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!pilih) return { error: 'Pilih dulu yang salah.' }; if (pilih === 'LAINNYA' && !ket) return { error: 'Tulis keterangannya.' };
    return { alasan: (pilih === 'LAINNYA' ? '' : pilih) + (ket ? (pilih === 'LAINNYA' ? '' : ' · ') + ket : '') };
  };
  akar.GSP_WEB = F;
  if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
