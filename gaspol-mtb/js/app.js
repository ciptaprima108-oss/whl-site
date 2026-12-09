/* GASPOL WHL v1.2 — desain app v1.0 (gelap + hijau), FITUR & ALUR = GASPOL web (kios.html Input DO live V357).
   Server = Input DO lewat GSP_API (API-KONTRAK.md v1, GaspolApi.gs). Aturan/teks web disalin di fitur-web.js (GSP_WEB).
   Alur: Depan (scan QR / foto kartu / ketik / scanner USB) -> Kartu (statistik, banner, DO per unit, serap, solar saja, cetak ulang)
   -> Lanjut (cek tahan / perbaikan / isian / foto+service -> minta izin) -> Pilih JALAN/PERBAIKAN -> P2H -> unit dibawa -> Tunggu admin
   -> Disetujui -> TTD / Tolak -> Selesai (GASPOL! + cetak). Solar kantor, Setor DO, Buku SJB dari layar depan. */
(function () {
  'use strict';
  var K = window.GSP_KONFIG, N = window.GSP_NATIVE, A = window.GSP_API, Q = window.GSP_ANTRE, R = window.GSP_RILIS, B = window.GSP_BACA_DO, C = window.GSP_CETAK, W = window.GSP_WEB;
  var st = { info: null, server: 'asli', token: '', kode: '', nama: '', perangkat: '', ping: null, pingWaktu: 0, layar: '', kartu: null, req: null, reqVersi: '', reqVersiT: 0,
    kirUang: null, izin: false, unitBawa: '', p2h: [], prbKat: '', prbItem: {}, foto: null, isian: null, admin: null, diam: null, hitung: null, poll: null, cetak: null,
    sibukQr: false, senter: false, solarKantor: false, lihatLengkap: false, sudahSetuju: false, pilihan: null, pilihanT: 0, unitDaftar: null, unitPk: {}, unitT: 0, literYakin: '' };
  function $(id) { return document.getElementById(id); }
  var esc = C.esc, rp = C.rp;
  function teks(id, t) { $(id).textContent = t == null ? '' : t; }

  /* ---------------- suara (kios.html Suara: tap / scan / sukses / gagal / kirim) + ucapan ---------------- */
  var Suara = (function () {
    var on = true, ctx = null; try { on = localStorage.getItem('gspSuara') !== '0'; } catch (e) {}
    function ac() { if (!ctx) { var Ca = window.AudioContext || window.webkitAudioContext; if (Ca) ctx = new Ca(); } return ctx; }
    function nada(f, d, t, v) { if (!on) return; var c = ac(); if (!c) return; try { var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = v || 0.08; o.connect(g); g.connect(c.destination); var m = c.currentTime + (t || 0); o.start(m); g.gain.exponentialRampToValueAtTime(0.0001, m + d); o.stop(m + d + 0.02); } catch (e) {} }
    return {
      on: function () { return on; }, set: function (v) { on = v; try { localStorage.setItem('gspSuara', v ? '1' : '0'); } catch (e) {} },
      tap: function () { nada(880, 0.05); }, scan: function () { nada(1200, 0.08); nada(1600, 0.08, 0.09); },
      sukses: function () { nada(660, 0.12); nada(880, 0.12, 0.12); nada(1320, 0.18, 0.24); }, gagal: function () { nada(300, 0.2); nada(220, 0.25, 0.2); },
      kirim: function () { nada(1000, 0.08); nada(1400, 0.1, 0.1); }
    };
  })();
  function ucap(t) { if (Suara.on()) N.ucap(t); }
  function tampilSuara() { teks('tSuara', Suara.on() ? '🔊' : '🔇'); }
  $('tSuara').onclick = function () { Suara.set(!Suara.on()); tampilSuara(); Suara.tap(); }; tampilSuara();

  /* ---------------- alat tampilan ---------------- */
  var tToast = null;
  function toast(t, merah) { var el = $('toast'); el.textContent = t; el.className = merah ? 'merah' : ''; el.hidden = false; clearTimeout(tToast); tToast = setTimeout(function () { el.hidden = true; }, merah ? 5000 : 3000); }
  function muat(t) { if (t === false) { $('muat').hidden = true; return; } teks('muatTeks', t || 'Memuat…'); $('muat').hidden = false; }
  var tPop = null;
  /** kartu pesan besar berwarna (kios.html pop) */
  function pop(o) {
    teks('popIk', o.ik || ''); teks('popJd', o.jd || ''); teks('popSb', o.sb || ''); teks('popKet', o.ket || '');
    $('popKartu').style.setProperty('--kr', o.kr || '34,197,94'); $('pop').hidden = false;
    if (o.suara && Suara[o.suara]) Suara[o.suara]();
    clearTimeout(tPop); tPop = setTimeout(function () { $('pop').hidden = true; }, o.ms || 2000);
  }
  $('pop').onclick = function () { $('pop').hidden = true; };
  function konfeti() {
    var cv = $('konfeti'), x = cv.getContext('2d'), W2 = cv.width = innerWidth, H = cv.height = innerHeight, p = [], warna = ['#22c55e', '#facc15', '#38bdf8', '#f97316', '#e879f9'], t0 = Date.now();
    for (var i = 0; i < 120; i++) p.push({ x: Math.random() * W2, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 4, vy: 3 + Math.random() * 4, r: 4 + Math.random() * 6, c: warna[i % warna.length], a: Math.random() * 6 });
    cv.hidden = false;
    (function jalan() { x.clearRect(0, 0, W2, H); p.forEach(function (q) { q.x += q.vx; q.y += q.vy; q.a += 0.2; x.fillStyle = q.c; x.save(); x.translate(q.x, q.y); x.rotate(q.a); x.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); x.restore(); }); if (Date.now() - t0 < 2600) requestAnimationFrame(jalan); else cv.hidden = true; })();
  }
  var modalTutup = null;
  function modal(judul, isiHtml, tombol, saatTutup, ikon) {
    teks('mJudul', judul); $('mIsi').innerHTML = isiHtml || ''; var w = $('mTombol'); w.innerHTML = '';
    $('mIkon').hidden = !ikon; teks('mIkon', ikon || '');
    (tombol || [{ teks: 'OK', kelas: 'hijau' }]).forEach(function (b) {
      if (b.sembunyi) return;
      var el = document.createElement('button'); el.className = 'btn ' + (b.kelas || 'abu'); el.textContent = b.teks;
      el.onclick = function () { if (b.yakin && !el.dataset.siap) { yakinDulu(el, b.teks); return; } if (b.biarkan) { b.aksi(el); return; } tutupModal(); if (b.aksi) b.aksi(); };
      w.appendChild(el);
    });
    modalTutup = saatTutup || null; $('tirai').hidden = false;
  }
  function tutupModal() { $('tirai').hidden = true; var f = modalTutup; modalTutup = null; if (f) f(); }
  function modalTerbuka() { return !$('tirai').hidden; }
  function galatModal(pesan, judul, lanjut) { Suara.gagal(); modal(judul || 'Belum bisa', '<p class="merahTeks">' + esc(pesan) + '</p>', [{ teks: 'Mengerti', kelas: 'hijau', aksi: lanjut }]); }
  function yakinDulu(el, asli) { el.dataset.siap = '1'; el.classList.add('yakin'); el.textContent = 'Ketuk sekali lagi: ' + asli; setTimeout(function () { delete el.dataset.siap; el.classList.remove('yakin'); el.textContent = asli; }, 3500); }
  function duaKali(el, aksi) { var asli = el.textContent; el.addEventListener('click', function () { if (!el.dataset.siap) { yakinDulu(el, asli); return; } delete el.dataset.siap; el.classList.remove('yakin'); el.textContent = asli; aksi(); }); }
  function jamTeks(d) { return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function tglTeks(d) { return ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][d.getDay()] + ', ' + d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()]; }
  function hariIni(off) { return W.isoTgl(off || 0, A.jamServer()); }

  /* ---------------- pindah layar + langkah 1-6 (kios.html stepper) ---------------- */
  var LAYAR = { daftar: 'layDaftar', depan: 'layDepan', kartu: 'layKartu', pilih: 'layPilih', request: 'layRequest', perbaikan: 'layPerbaikan', tunggu: 'layTunggu', rincian: 'layRincian', ttd: 'layTtd',
    foto: 'layFoto', foto3: 'layFoto3', isi3: 'layIsi3', isian: 'layIsian', solar: 'laySolar', selesai: 'laySelesai', setelan: 'laySetelan', wajib: 'layWajib', mati: 'layMati', dicabut: 'layDicabut' };
  var LANGKAH = { depan: [1, 'Scan kartu'], kartu: [2, 'Kartu & DO'], foto: [2, 'Foto DO'], foto3: [2, 'Foto 3 kertas DO'], isi3: [2, 'Cek data DO'], isian: [2, 'Isi data DO'], pilih: [3, 'Pilih'], request: [4, 'P2H'], perbaikan: [4, 'Perbaikan'], solar: [4, 'Solar'], tunggu: [5, 'Tunggu admin'], rincian: [5, 'Disetujui'], ttd: [5, 'Tanda tangan'], selesai: [6, 'Selesai'] };
  function ke(nama) {
    var lama = st.layar; if (lama === nama && nama !== 'kartu') return;
    if (lama === 'depan' || lama === 'foto' || lama === 'foto3') { N.kameraBerhenti(); st.senter = false; }
    if (lama === 'tunggu' && nama !== 'rincian' && nama !== 'ttd') { clearTimeout(st.poll); st.poll = null; }
    if (lama === 'selesai') clearInterval(st.hitung);
    if (lama === 'setelan') st.admin = null;
    Object.keys(LAYAR).forEach(function (k) { $(LAYAR[k]).hidden = k !== nama; });
    st.layar = nama; $(LAYAR[nama]).scrollTop = 0;
    var lg = LANGKAH[nama], sp = $('langkah'); sp.hidden = !lg;
    if (lg) { [].forEach.call(sp.querySelectorAll('span'), function (s, i) { s.className = i < lg[0] ? 'on' : ''; }); teks('langkahTeks', lg[0] + ' · ' + lg[1]); }
    if (nama === 'depan' || nama === 'daftar') { st.kartu = null; st.req = null; st.kirUang = null; st.izin = false; st.cetak = null; st.sudahSetuju = false; }
    if (nama === 'depan') masukDepan();
    sentuh();
  }
  /** kios.html sentuh: 2 menit tanpa sentuhan -> layar awal, KECUALI sedang menunggu admin */
  function sentuh() {
    clearTimeout(st.diam);
    var tawaran = st.layar === 'wajib' && !R.keadaan().wajib && !unduhJalan;   /* v1.2.1: layar pembaruan TIDAK wajib ditinggal -> kembali sendiri */
    if (st.layar === 'isi3' && st.f3 && st.f3.membaca) return;   /* foto3-mtb-10des: OCR 40-90 dtk, jangan dilempar ke layar awal */
    if (!tawaran && ['depan', 'daftar', 'tunggu', 'rincian', 'ttd', 'wajib', 'mati', 'dicabut'].indexOf(st.layar) >= 0) return;
    st.diam = setTimeout(function () { if (modalTerbuka()) tutupModal(); ke(st.token ? 'depan' : 'daftar'); }, st.layar === 'setelan' ? 300000 : K.DIAM_MS);
  }
  ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, sentuh, true); });

  /* ---------------- kepala: jam, sinyal, antrean ---------------- */
  function detak() {
    var d = new Date(A.jamServer()); teks('jam', jamTeks(d)); teks('tanggal', tglTeks(d));
    var c = $('cipSinyal'), k = A.keadaan(), umur = Date.now() - (k.terakhirOk || 0);
    if (st.server === 'latihan') { c.className = 'cip ok'; c.lastChild.textContent = 'Latihan'; return; }
    if (navigator.onLine === false) { c.className = 'cip putus'; c.lastChild.textContent = 'Tanpa sinyal'; }
    else if (k.terakhirOk && umur < 300000) { c.className = 'cip ' + (k.latensi > 8000 ? 'lambat' : 'ok'); c.lastChild.textContent = k.latensi > 8000 ? 'Server lambat' : 'Online'; }
    else { c.className = 'cip lambat'; c.lastChild.textContent = 'Server belum terjawab'; }
  }
  Q.saatBerubah(function (n, g) {
    var c = $('cipAntre'); c.hidden = !n && !g;
    c.className = 'cip ' + (g ? 'merah' : 'kuning'); c.lastChild.textContent = (n ? n + ' belum terkirim' : '') + (g ? (n ? ' · ' : '') + g + ' gagal' : '');
    if (st.layar === 'setelan') isiAntreSetelan();
  });

  /* ---------------- ping, gerbang, versi ---------------- */
  function ping(diam) {
    return A.panggil('gaspolPing', [], { sekali: true }).then(function (r) {
      var h = r.hasil || {}; st.ping = h; st.pingWaktu = Date.now(); detak();
      if (h.urlVersi) R.atur({ urlVersi: h.urlVersi });
      if (h.minKode) R.atur({ minServer: Number(h.minKode) || 0 });
      if (h.aktif === false) { tampilMati(h.pesan, h.urlLama); return h; }
      if (Number(h.minKode) > st.info.versionCode) { ke('wajib'); isiWajib(); return h; }
      if (st.layar === 'mati') ke(st.token ? 'depan' : 'daftar');
      return h;
    }, function (e) { detak(); if (!diam) toast(e.message, true); return null; });
  }
  A.saatGerbang = function (kode, j) {
    if (kode === 'APP_MATI') { tampilMati(j.pesan, j.urlLama); return; }
    if (kode === 'UPDATE_WAJIB') { R.atur({ minServer: Number(j.minKode) || 0, urlVersi: j.urlVersi || R.keadaan().urlVersi }); ke('wajib'); isiWajib(); return; }
    if (kode === 'DICABUT') { hapusToken().then(function () { ke('dicabut'); }); return; }
    hapusToken().then(function () { teks('dGalat', j.pesan || 'Tablet perlu didaftarkan ulang.'); if (!(st.layar === 'wajib' && R.keadaan().wajib)) ke('daftar'); });   /* v1.2.1: update wajib tidak terlewati */
  };
  A.saatTokenBaru = function (t) { st.token = t; N.simpan.taruh('token_' + st.server, t); };
  function hapusToken() { st.token = ''; A.atur({ token: '' }); return N.simpan.buang('token_' + st.server); }
  function tampilMati(pesan, url) { teks('mtKet', pesan || 'Pakai GASPOL lama dulu.'); $('tBukaLama2').dataset.url = url || K.URL_LAMA; ke('mati'); }
  /* v1.2.1: layar yang sama dipakai untuk update WAJIB (tanpa "Nanti", app terkunci) dan update BIASA (ada "Nanti saja", app tetap bisa dipakai) */
  var unduhJalan = false;
  function isiWajib() {
    var s = R.keadaan(), v = s.data || {}, mb = R.ukuranMb();
    $('wjCatatan').innerHTML = (v.catatan || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    teks('wjJudul', s.wajib ? 'Update GASPOL wajib' : 'Pembaruan GASPOL tersedia');
    teks('wjKet', 'Versi di tablet ini ' + st.info.versionName + (v.versi ? ', terbaru ' + v.versi : '') + (mb ? ' (unduhan ±' + mb + ' MB)' : '') + (s.wajib ? '. Perbarui dulu supaya data tidak salah.' : '. Tablet sudah terdaftar tidak perlu daftar ulang.'));
    $('tNanti').hidden = s.wajib;
  }
  function tampilBaru() {
    var s = R.keadaan(), v = s.data || {}; $('cipBaru').hidden = !(s.baru && !s.wajib);
    $('tAdaBaru').hidden = !R.tawarkan(); if (v.versi) teks('adaBaruKet', 'versi ' + v.versi + ' · ketuk untuk memasang');
  }
  function bukaPembaruan() { if (!R.keadaan().baru && !R.keadaan().wajib) return; ke('wajib'); isiWajib(); }
  /** tegas = dipanggil tombol "Cek pembaruan": gagal memeriksa dilempar supaya bisa ditampilkan; otomatis (buka app / 6 jam) = diam */
  function cekVersi(tegas) {
    return R.cek().then(function (s) { tampilBaru(); if (s.wajib) { ke('wajib'); isiWajib(); } else if (st.layar === 'wajib' && !s.baru) ke(st.token ? 'depan' : 'daftar'); else if (st.layar === 'wajib') isiWajib(); return s; },
      function (e) { if (tegas) throw e; return R.keadaan(); });
  }
  N.on('pembaruan', function (d) {
    var p = $('wjProgres'), g = $('wjGalat'), mb = R.ukuranMb(), persen = /^\d+$/.test(d.nilai);
    if (d.jenis === 'progres') { unduhJalan = true; p.hidden = false; p.firstChild.style.width = (persen ? d.nilai : 50) + '%'; teks('tPerbarui', 'Mengunduh… ' + d.nilai + (persen ? '%' + (mb ? ' dari ' + mb + ' MB' : '') : '')); }
    if (d.jenis === 'selesai') { unduhJalan = false; teks('tPerbarui', 'Membuka penginstal…'); }
    if (d.jenis === 'izin') teks('wjGalat', 'Izinkan "Instal aplikasi tak dikenal" untuk GASPOL WHL, lalu kembali ke app.');
    if (d.jenis === 'izinTolak') { teks('wjGalat', 'Izin pasang belum diberikan. Ketuk Perbarui lagi.'); $('tPerbarui').disabled = false; teks('tPerbarui', '⬇️ Perbarui sekarang'); }
    if (d.jenis === 'galat') { unduhJalan = false; g.textContent = d.nilai + (R.keadaan().wajib ? '' : ' App tetap bisa dipakai: ketuk "Nanti saja", coba lagi saat sinyal bagus.'); $('tPerbarui').disabled = false; teks('tPerbarui', '⬇️ Coba lagi'); if (st.layar !== 'wajib') toast(d.nilai, true); sentuh(); }
    if (d.jenis === 'penginstal') { $('tPerbarui').disabled = false; teks('tPerbarui', '⬇️ Pasang lagi'); teks('wjGalat', 'Di layar Android ketuk "Perbarui / Instal". Sesudah selesai buka lagi GASPOL WHL.'); }
  });
  /* selalu baca versi.json terbaru dulu (data tersimpan bisa versi lama); tidak terbaca -> pakai yang tersimpan */
  $('tPerbarui').onclick = function () { var b = this; b.disabled = true; teks('wjGalat', ''); teks('tPerbarui', 'Menyiapkan unduhan…'); R.cek().catch(function () {}).then(function () { isiWajib(); return R.unduh(); }).catch(function (e) { b.disabled = false; teks('tPerbarui', '⬇️ Coba lagi'); teks('wjGalat', e.message + (R.keadaan().wajib ? '' : ' App tetap bisa dipakai: ketuk "Nanti saja".')); }); };
  $('tNanti').onclick = function () { if (R.keadaan().wajib) return; R.tunda().then(function () { tampilBaru(); ke(st.token ? 'depan' : 'daftar'); if (unduhJalan) toast('Unduhan tetap berjalan. Penginstal muncul sendiri kalau sudah selesai.'); }); };
  $('tAdaBaru').onclick = function () { Suara.tap(); bukaPembaruan(); };
  $('cipBaru').onclick = function () { if (['depan', 'daftar', 'setelan'].indexOf(st.layar) >= 0) bukaPembaruan(); };

  /* ---------------- daftar tablet ---------------- */
  function isiPilihan(id, daftar, pilih, saat) {
    var w = $(id); w.innerHTML = '';
    daftar.forEach(function (x) { var b = document.createElement('button'); b.textContent = x; b.dataset.nilai = x; if (x === pilih) b.className = 'pilih'; b.onclick = function () { Suara.tap(); [].forEach.call(w.children, function (c) { c.className = ''; }); b.className = 'pilih'; if (saat) saat(x); }; w.appendChild(b); });
  }
  function nilaiPilihan(id) { var b = $(id).querySelector('.pilih'); return b ? b.dataset.nilai : ''; }
  isiPilihan('dKode', K.TABLET, ''); isiPilihan('dPendaftar', K.PENDAFTAR, '');
  $('tDaftar').onclick = function () {
    var kode = nilaiPilihan('dKode'), pend = nilaiPilihan('dPendaftar'), pin = $('dPin').value.trim(), nama = $('dNama').value.trim();
    if (!kode) return teks('dGalat', 'Pilih kode tablet dulu.'); if (!pend) return teks('dGalat', 'Pilih siapa yang mendaftarkan.');
    if (!/^\d{6}$/.test(pin)) return teks('dGalat', 'PIN harus 6 angka.');
    teks('dGalat', ''); muat('Mendaftarkan tablet…');
    A.panggil('gaspolDaftar', [{ kode: kode, pendaftar: pend, pin: pin, nama: nama || kode, model: st.info.model }], { sekali: true }).then(function (r) {
      muat(false); $('dPin').value = '';
      var h = r.hasil || {}; if (h.error || !h.token) return teks('dGalat', h.error || 'Server tidak memberi token.');
      st.token = h.token; st.kode = h.kode || kode; st.nama = h.nama || nama; A.atur({ token: st.token });
      return Promise.all([N.simpan.taruh('token_' + st.server, st.token), N.simpan.taruh('kode', st.kode), N.simpan.taruh('nama', st.nama)]).then(function () { tampilNamaTablet(); toast('Tablet ' + st.kode + ' terdaftar.'); ke('depan'); });
    }, function (e) { muat(false); $('dPin').value = ''; teks('dGalat', e.message); });
  };
  function tampilNamaTablet() { teks('namaTablet', st.token ? st.kode + ' · ' + st.nama : 'tablet belum terdaftar'); }

  /* ---------------- 1. layar depan ---------------- */
  function masukDepan() {
    teks('depanGalat', ''); st.sibukQr = false; teks('depanSapa', W.sapaan() + ', driver!'); $('idManual').value = ''; tampilBaru();
    setTimeout(function () {
      if (st.layar !== 'depan') return;
      N.kameraMulai('qr', $('kamDepan')).then(function () { $('depanPesan').innerHTML = 'Tunjukkan <b>QR kartu driver</b>-mu'; $('tFotoKartu').hidden = true; }, function (e) {
        $('depanPesan').textContent = 'Kamera live tidak menyala: ' + e.message; $('tFotoKartu').hidden = false;   /* kios.html: tombol Foto kartu cuma kalau kamera live gagal */
      });
    }, 60);
    if (Date.now() - st.pingWaktu > K.PING_MS) ping(true);
    if (!saranDimuat) muatSaran();
  }
  var saranDimuat = false;
  function muatSaran() { A.panggil('kiosSaranDriver', []).then(function (r) { saranDimuat = true; $('dlIdManual').innerHTML = ((r.hasil || {}).driver || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join(''); }, function () {}); }
  N.on('qr', function (d) { if (st.layar === 'depan' && !st.sibukQr && !modalTerbuka()) { $('idManual').value = ''; bukaKartu(d.teks); } });
  N.on('kameraGalat', function (d) { if (st.layar === 'depan') { teks('depanGalat', d.pesan); $('tFotoKartu').hidden = false; } if (st.layar === 'foto') teks('fotoStatus', d.pesan); });
  function aturKamera() { if (st.layar === 'depan') N.kameraAtur('qr', $('kamDepan')); if (st.layar === 'foto' && $('fotoHasil').hidden) N.kameraAtur('do', $('kamFoto')); }
  window.addEventListener('resize', function () { clearTimeout(aturKamera.t); aturKamera.t = setTimeout(aturKamera, 250); });
  $('tMasuk').onclick = function () { var v = $('idManual').value.trim(); if (v) bukaKartu(v.toUpperCase()); };
  $('idManual').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('tMasuk').click(); } });
  $('idManual').addEventListener('focusout', function () { this.value = this.value.toUpperCase(); });
  /* kios.html WEDGE: scanner barcode USB/Bluetooth yang "mengetik" isi QR lalu Enter */
  var wedge = '', wedgeT = 0;
  document.addEventListener('keydown', function (e) {
    if (st.layar !== 'depan' || modalTerbuka()) return; var aktif = document.activeElement === $('idManual');
    if (Date.now() - wedgeT > 600) wedge = ''; wedgeT = Date.now();
    if (e.key === 'Enter') { var t = wedge.trim(); wedge = ''; if (aktif) return; if (t.length >= 4) { e.preventDefault(); $('idManual').value = t; bukaKartu(t); } return; }
    if (typeof e.key === 'string' && e.key.length === 1) { wedge += e.key; if (!aktif && wedge.length >= 3) $('idManual').value = wedge; }
  });
  /* Foto kartu (kamera live tidak bisa): foto -> QR dibaca ML Kit */
  $('tFotoKartu').onclick = function () { $('fileKartu').value = ''; $('fileKartu').click(); };
  $('fileKartu').onchange = function () {
    var f = this.files && this.files[0]; if (!f) return; var rd = new FileReader(); muat('Membaca QR dari foto…');
    rd.onload = function () {
      var im = new Image(); im.onload = function () {
        var s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        N.pindaiGambar(c.toDataURL('image/jpeg', 0.85)).then(function (h) { muat(false); var q = (h || []).filter(Boolean)[0]; if (q) bukaKartu(q); else { Suara.gagal(); teks('depanGalat', 'QR tidak terbaca di foto. Foto lebih dekat & tidak silau, atau ketik ID kartu.'); } }, function () { muat(false); teks('depanGalat', 'QR tidak terbaca.'); });
      }; im.src = rd.result;
    }; rd.readAsDataURL(f);
  };
  function togolSenter(btn) { st.senter = !st.senter; N.senter(st.senter); btn.classList.toggle('hijau', st.senter); }
  $('tSenterDepan').onclick = function () { togolSenter(this); };
  function bukaHalamanLama(jenis) {
    var u = st.ping && (jenis === 'setordo' ? st.ping.urlSetorDo : st.ping.urlBukuSjb);
    if (!u) { toast('Alamat halaman belum diterima dari server. Coba lagi sebentar.', true); ping(true); return; }
    Suara.tap(); N.bukaHalaman(u, jenis === 'setordo' ? '📄 Setor DO · Tanda Terima Dokumen' : '📚 Minta buku SJB / Voucher solar').catch(function (e) { toast(e.message, true); });
  }
  $('tSetorDo').onclick = function () { bukaHalamanLama('setordo'); };
  $('tBukuSjb').onclick = function () { bukaHalamanLama('bukusjb'); };

  /* ---------------- 2. kartu driver ---------------- */
  function bukaKartu(isi, diam) {
    st.sibukQr = true; if (!diam) { Suara.scan(); muat('Membaca kartu…'); }
    return A.panggil('kiosKartu', [String(isi).slice(0, 300)]).then(function (r) {
      muat(false); var h = r.hasil || {};
      if (h.error) {
        st.sibukQr = false;
        if (diam) { toast(h.error, true); return null; }
        pop({ ik: '🙈', jd: /tidak dikenal|dinonaktifkan/.test(h.error) ? 'Kartu tidak dikenal' : 'Gagal membaca kartu, coba lagi', sb: String(isi).slice(0, 40), ket: h.error, kr: '239,68,68', suara: 'gagal', ms: 2600 });
        if (st.layar === 'depan') teks('depanGalat', h.error); return null;
      }
      st.kartu = h; st.izin = !!h.izinBerlaku; st.lihatLengkap = false; tampilKartu();
      if (!diam) {
        var depan = String(h.driver || '').split(' ')[0];
        pop({ ik: '👋', jd: W.sapaan() + ', ' + depan + '!', sb: (h.lambung || '') + ' · ' + (h.rit || 0) + ' rit bulan ini', ket: (h.terbuka || []).length ? 'Ada ' + h.terbuka.length + ' DO yang belum dilapor' : 'Semua DO sudah beres', kr: '34,197,94', suara: 'sukses', ms: 2000 });
        ucap(W.sapaan() + ' ' + depan);
      }
      if (h.reqAktif) { st.req = { id: h.reqAktif.id || h.reqAktif, jenis: h.reqAktif.jenis || '' }; st.reqVersi = ''; ke('tunggu'); mulaiTunggu(); }   /* kios.html: request berjalan -> langsung layar tunggu */
      else if (st.layar !== 'kartu') ke('kartu');
      if (Date.now() - st.pingWaktu > 60000) ping(true);
      return h;
    }, function (e) { muat(false); st.sibukQr = false; Suara.gagal(); if (st.layar === 'depan') teks('depanGalat', e.message); else galatModal(e.message); return null; });
  }
  function segarkanKartu() { if (st.kartu) return bukaKartu(st.kartu.kartu, true).then(function () { if (st.layar !== 'kartu' && st.kartu && !st.kartu.reqAktif) ke('kartu'); }); }
  function angka(n, d) { return Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: d == null ? 0 : d }); }
  function tampilKartu() {
    var k = st.kartu; if (!k) return;
    teks('kdSapa', W.sapaan() + ','); teks('kdDriver', k.driver || '-');
    teks('kdSub', [[k.lambung, k.nopol, k.jenisUnit].filter(Boolean).join(' · '), k.kartu].filter(Boolean).join(' · '));
    $('kdPangkat').innerHTML = '<span class="pangkat">' + esc(k.pangkat ? (k.pangkat.ik || '') + ' ' + (k.pangkat.nm || '') : W.level(k.rit || 0)) + ' · ' + esc(k.rit || 0) + ' rit</span>';
    var f = $('kdFoto'), fu = k.fotoThumb || k.foto || ''; f.style.backgroundImage = ''; f.textContent = String(k.driver || '?').split(/\s+/).map(function (x) { return x[0]; }).slice(0, 2).join('');
    var mT = String(fu).match(/thumbnail\?id=([A-Za-z0-9_-]{20,})/); if (mT) fu = 'https:' + '/' + '/lh3.googleusercontent.com/d/' + mT[1] + '=w240';
    if (/^https:\/\//.test(fu)) { var im = new Image(); im.onload = function () { if (st.kartu === k) { f.textContent = ''; f.style.backgroundImage = 'url("' + fu.replace(/"/g, '%22') + '")'; } }; im.src = fu; }
    var kmT = k.kmTarget || 3745, kmV = Math.round(k.km || 0); teks('kdKm', kmV >= 1000 ? (kmV / 1000).toFixed(1).replace('.', ',') + 'k' : kmV); $('kdRing').style.setProperty('--p', Math.min(100, Math.round(kmV / kmT * 100)));
    $('kdTon').innerHTML = angka(k.ton, 1) + ' <small>ton</small>';
    teks('kdKasbon', rp(k.kasbon)); $('kdKasbon').classList.toggle('merahTeks', k.kasbon > 0);
    $('kdSaldo').innerHTML = (k.saldoSolar || k.saldoUj) ? esc((k.saldoSolar ? k.saldoSolar + ' L' : '') + (k.saldoSolar && k.saldoUj ? ' · ' : '') + (k.saldoUj ? rp(k.saldoUj) : '')) : '<small>tidak ada</small>';
    $('kdRank').innerHTML = k.peringkat ? '#' + esc(k.peringkat) + ' <small>dari ' + esc(k.jumlahDriver || '') + '</small>' : (k.peringkatLalu ? '#' + esc(k.peringkatLalu.rank) + ' <small>bln lalu</small>' : '<small>—</small>');
    var pr = Object.keys(k.perRute || {}), kmR = k.kmRute || {};
    $('kdRute').innerHTML = pr.length ? pr.map(function (r) { var tot = 0; Object.keys(kmR).forEach(function (l) { if (l === r || l.indexOf(r + ' ') === 0) tot += kmR[l]; }); return '<div class="ruteChip"><b>' + esc(r) + '</b><span>' + esc(k.perRute[r]) + ' rit' + (tot ? ' · ' + angka(tot) + ' km' : '') + '</span></div>'; }).join('') + ((k.ruteTanpaJarak || []).length ? '<div class="ruteChip kuning"><b>⚠️ Jarak belum diisi</b><span>' + esc(k.ruteTanpaJarak.join(', ')) + '</span></div>' : '') : '<span class="redup">Belum ada rit bulan ini</span>';
    $('kdLencana').innerHTML = (k.lencana || []).map(function (x) { return '<span class="lcK">' + esc(x.ik) + ' ' + esc(x.nm) + '</span>'; }).join('');
    var sv = k.servis || {}, ks = $('kdServis'); ks.hidden = !(sv.wajib || sv.peringatan || sv.ada); ks.className = 'banner ' + (sv.wajib ? 'merah' : sv.peringatan ? 'kuning' : 'hijau');
    ks.textContent = sv.wajib ? '⛔ WAJIB SERVICE: ' + angka(sv.km) + ' km sejak ganti oli ' + sv.tgl + ' (batas ' + angka(sv.batas) + ' km). Tidak bisa minta uang jalan sebelum request SERVICE, kecuali admin mengizinkan.'
      : sv.peringatan ? '⚠️ Service oli segera: ' + angka(sv.km) + ' km sejak ganti oli ' + sv.tgl + ' — sisa ' + angka(sv.batas - sv.km) + ' km sebelum unit ditahan.' : sv.ada ? '🛢️ Oli: ' + angka(sv.km) + ' km sejak ganti ' + sv.tgl + ' · service tiap ' + angka(sv.batas) + ' km' : '';
    var pk = k.perbaikan, kp = $('kdPerbaikan'); kp.hidden = !pk;
    if (pk) kp.textContent = pk.tahan ? '⛔ DITAHAN POS KONTROL: ' + String(pk.keluhan || 'administrasi').toUpperCase() + ' · sejak ' + pk.tgl + '. Belum bisa minta uang jalan sampai pengawas mencatat unit READY.'
      : '⛔ UNIT MASIH ' + pk.jenis + ' DI POS KONTROL · ' + pk.status + ' sejak ' + pk.tgl + (pk.keluhan ? ' · ' + pk.keluhan : '') + '. Tidak bisa ambil uang jalan sampai unit READY di Pos Kontrol.';
    var sr = $('kdSerap'); sr.hidden = !k.serap;
    if (k.serap) sr.textContent = '🔄 DISERAPKAN ke ' + k.serap.unit + ' sejak ' + k.serap.sejak + ' · unit asal ' + k.serap.asal + (/^TANPA TIKET/i.test(k.serap.tiket || '') ? '. Uang jalan, P2H & foto DO pakai ' + k.serap.unit + '. Berlaku sampai akhir hari tambang (06.00) atau diakhiri admin.' : ' masih perbaikan. Uang jalan, P2H & foto DO pakai ' + k.serap.unit + '. Otomatis balik ke ' + k.serap.asal + ' setelah READY di Pos Kontrol.');
    $('tSerap').hidden = !!(k.serap || k.reqAktif);
    $('tSolarDriver').hidden = !(!k.reqAktif && /^WHL\s*\d/.test(k.lambung || ''));
    gambarDo();
  }
  /* setor-do-trip-terlama-1des (Fanza 1 Des): rute badge besar tebal berwarna + umur ambil UJ (= GASPOL web) */
  function ruteBadge(r, kecil) { var l = W.ruteLabel(r); if (!l) return ''; return '<span class="ruteDo" style="display:inline-block;padding:' + (kecil ? '2px 10px' : '4px 14px') + ';border-radius:10px;background:' + W.ruteWarna(l) + ';color:#fff;font-family:system-ui,Roboto,Arial,sans-serif;font-weight:900;font-size:' + (kecil ? '17px' : '23px') + ';line-height:1.2;letter-spacing:.5px;vertical-align:middle;white-space:nowrap">' + esc(l) + '</span>'; }
  function kartuHari(k) { return { hariIni: (k && k.hariIni) || hariIni(0) }; }
  function umurUjHtml(t, k) { var u = W.umurUj(t, kartuHari(k)); return '<span class="umurUj" style="display:inline-block;margin-top:4px;font-weight:800;font-size:16px;font-family:system-ui,Roboto,Arial,sans-serif;color:' + (u.lama ? '#f87171' : '#cbd5e1') + '">' + esc(u.teks) + '</span>'; }   /* tema gelap APK: merah terang #f87171 (web latar terang #b91c1c) */
  /* hapus-do-foto-5des (Reza 5 Des: "tambahkan fitur ajaa bro biar cepat kosongkan data") = kios.html tombolHapusDo / terkirimHtml */
  function tombolHapusDo(i) { return '<button class="btn merah kecil" data-batal="' + i + '">🗑 Kosongkan data</button>'; }
  function terkirimHtml(k) {
    var tk = k.terkirim || []; if (!tk.length) return '';
    return '<div class="grupTerkirim">📤 DO sudah terkirim — salah foto / salah DO? Tekan 🗑 Kosongkan data lalu foto ulang di DO yang benar</div>' + tk.map(function (t, j) {
      return '<div class="doBaris terkirim" id="dotk_' + esc(t.id) + '"><div class="doInfo"><div class="doId">' + ruteBadge(t.rute) + ' <b style="font-size:18px">' + esc(t.id) + '</b></div>' +
        (t.lambung ? '<span class="unitDo">🚛 ' + esc(t.lambung) + '</span>' : '') + '<div class="redup">SJB ' + esc(t.sjb || '-') + (t.waktuFoto ? ' · foto ' + esc(String(t.waktuFoto).slice(0, 16)) : '') + '</div></div>' +
        '<div class="doAksi">' + (t.foto ? '<button class="btn abu kecil" data-lihat-tk="' + j + '">👁 Lihat</button>' : '') + '<button class="btn merah kecil" data-batal-tk="' + j + '">🗑 Kosongkan data</button></div></div>';
    }).join('');
  }
  function gambarDo() {
    var k = st.kartu, tb = k.terbuka || [], sdh = tb.filter(W.lengkapDo).length, fs = $('kdFotoStatus'), w = $('kdDo'), idLama = W.idTerlama(k);
    $('kdDoWrap').hidden = !tb.length && !(k.terkirim || []).length;   /* hapus-do-foto-5des: tetap tampil kalau hanya ada DO terkirim */
    if (!tb.length) fs.hidden = true;
    if (tb.length) { fs.hidden = false; fs.className = 'banner ' + (sdh === tb.length ? 'hijau' : 'kuning'); fs.textContent = sdh === tb.length ? '✅ AMAN — semua DO sudah difoto & diisi (' + sdh + '/' + tb.length + '). Silakan tekan Lanjut.' : '📷 ' + sdh + ' dari ' + tb.length + ' DO sudah lengkap — sisa ' + (tb.length - sdh) + '. Foto & isi satu per satu, sesuai nomor DO-nya.'; }
    var baris = function (t, i) {
      if (W.lengkapDo(t) && !st.lihatLengkap) return '';
      var beda = W.unitDoBeda(t, k), aksi;
      if (!t.foto) aksi = '<button class="btn hijau" data-foto="' + i + '">📷 Foto DO</button>';
      else if (!W.lengkapDo(t)) aksi = '<button class="btn kuning" data-isi="' + i + '">✍️ Isi data DO</button><button class="btn abu kecil" data-foto="' + i + '">foto ulang</button>' + tombolHapusDo(i);   /* hapus-do-foto-5des */
      else aksi = '<span class="tanda ok">✅ Lengkap</span><button class="btn abu kecil" data-' + ((t.wajib || []).length ? 'isi' : 'foto') + '="' + i + '">ubah data</button>' + ((t.wajib || []).length ? '<button class="btn abu kecil" data-foto="' + i + '">foto ulang</button>' : '') + tombolHapusDo(i);
      var ket = t.foto && (t.wajib || []).length ? (W.lengkapDo(t) ? '<div class="hijauTeks">' + esc(W.ringkasIsian(t)) + '</div>' : '<div class="kuningTeks">Belum diisi: ' + esc(W.kurangIsi(t).map(function (x) { return W.LABEL_ISI[x]; }).join(', ')) + '</div>') : '';
      return '<div class="doBaris' + (beda ? ' beda' : '') + '" id="do_' + esc(t.id) + '"><div class="doInfo"><div class="doId">' + ruteBadge(t.rute) + ' <b style="font-size:18px">' + esc(t.id) + '</b>' + (t.id === idLama ? ' <span class="palingLama" style="display:inline-block;padding:2px 9px;border-radius:999px;background:#fee2e2;color:#991b1b;border:2px solid #f87171;font-family:system-ui,Roboto,Arial,sans-serif;font-weight:900;font-size:14px;vertical-align:middle">⏳ PALING LAMA</span>' : '') + '</div><div>' + umurUjHtml(t, k) + '</div>' +
        (t.lambung ? '<span class="unitDo' + (beda ? ' beda' : '') + '">🚛 ' + esc(t.lambung) + '</span>' : '') +
        (beda ? '<div class="peringatanUnit">⚠ ' + W.labelUnitBeda(t, k) + ': DO ini untuk ' + esc(t.lambung) + ' ≠ unit sekarang ' + esc(k.lambung) + '<br><small>Foto kertas DO milik ' + esc(t.lambung) + ' — jangan tertukar dengan DO unit lain.</small></div>' : '') + ket + '</div><div class="doAksi">' + aksi + '</div></div>';
    };
    w.innerHTML = W.grupDo(k).map(function (g) {
      var blm = g.ix.filter(function (i) { return !W.lengkapDo(tb[i]); }); if (!blm.length && !st.lihatLengkap) return '';
      return '<div class="grupUnit' + (g.skr ? '' : ' lain') + '">🚛 ' + esc(g.lambung) + ' — ' + (blm.length ? blm.length + ' DO belum foto (' + blm.map(function (i) { return esc(tb[i].id); }).join(', ') + ')' : 'semua DO lengkap') + '</div>' + g.ix.map(function (i) { return baris(tb[i], i); }).join('');
    }).join('') + (sdh ? '<div class="sudahLengkap">✅ ' + sdh + ' DO sudah lengkap' + (sdh === tb.length ? ' — semua beres' : '') + '<button class="btn abu kecil" id="tLihatLengkap">' + (st.lihatLengkap ? 'sembunyikan' : 'lihat / foto ulang / kosongkan') + '</button></div>' : '') + terkirimHtml(k);
    var tk = k.terkirim || [];
    [].forEach.call(w.querySelectorAll('[data-batal-tk]'), function (b) { b.onclick = function () { tanyaBatalDo(tk[+b.dataset.batalTk]); }; });
    [].forEach.call(w.querySelectorAll('[data-lihat-tk]'), function (b) { b.onclick = function () { var t = tk[+b.dataset.lihatTk]; if (!t || !t.foto) return; Suara.tap(); N.bukaHalaman(t.foto, 'Foto DO ' + t.id).catch(function (e) { toast(e.message, true); }); }; });
    [].forEach.call(w.querySelectorAll('[data-foto]'), function (b) { b.onclick = function () { pilihKertas(+b.dataset.foto); }; });
    [].forEach.call(w.querySelectorAll('[data-isi]'), function (b) { b.onclick = function () { bukaIsian(+b.dataset.isi); }; });
    [].forEach.call(w.querySelectorAll('[data-batal]'), function (b) { b.onclick = function () { tanyaBatalDo(+b.dataset.batal); }; });
    var tl = $('tLihatLengkap'); if (tl) tl.onclick = function () { st.lihatLengkap = !st.lihatLengkap; gambarDo(); };
  }
  /* batal laporan DO yang sudah lengkap (kios.html tanyaBatalDo / kirimBatalDo, kiosBatalLaporDo, online saja) */
  /* hapus-do-foto-5des: i = indeks DO belum lapor, atau objek DO dari daftar "DO sudah terkirim" */
  function tanyaBatalDo(i) {
    var t = typeof i === 'object' ? i : (st.kartu.terbuka || [])[i]; if (!t) return; Suara.tap();
    modal('🗑 Kosongkan data DO ' + t.id + '?', '<p>' + esc(t.rute) + (t.lambung ? ' · <b>' + esc(t.lambung) + '</b>' : '') + '<br>Foto &amp; data DO hasil scan dilepas dari DO ini, DO kembali <b>kosong / belum lapor</b>. Foto dibuang ke sampah dan dicatat. Sesudah itu foto kertas yang benar di DO yang benar.</p><p class="galat" id="mBatalGalat"></p>',
      [{ teks: 'Tidak' }, { teks: 'Ya, kosongkan', kelas: 'merah', biarkan: true, aksi: function (b) {
        b.disabled = true; b.textContent = 'Mengosongkan…';
        A.panggil(A.buatKiriman('kiosBatalLaporDo', [{ kartu: st.kartu.kartu, idTrip: t.id }])).then(function (r) {
          var h = r.hasil || {}; if (h.error) { b.disabled = false; b.textContent = 'Ya, kosongkan'; teks('mBatalGalat', h.error); Suara.gagal(); return; }
          tutupModal(); pop({ ik: '🗑', jd: 'Data DO ' + t.id + ' dikosongkan', sb: (t.rute || '') + (t.lambung ? ' · ' + t.lambung : ''), ket: 'DO kembali kosong — foto kertas yang benar di DO yang benar', kr: '220,38,38', suara: 'sukses', ms: 2200 }); segarkanKartu();
        }, function (e) { b.disabled = false; b.textContent = 'Ya, kosongkan'; teks('mBatalGalat', e.jaringan ? 'Kosongkan data DO butuh sinyal. ' + e.message : e.message); Suara.gagal(); });
      } }], null, '🗑');
  }
  $('tTutupKartu').onclick = function () { ke('depan'); };
  $('tCetakUlang').onclick = function () { Suara.tap(); cetak('', st.kartu.kartu); };
  $('tSolarDriver').onclick = function () { bukaSolar(false); };

  /* ---------------- Lanjut: cek yang menghalangi (kios.html lanjutDariKartu) ---------------- */
  $('tLanjut').onclick = function () {
    var k = st.kartu, p = W.putusLanjut(k, st.izin); Suara.tap();
    if (!p) { bukaPilih(); return; }
    Suara.gagal();
    modal(p.jd, '<div class="daftarHalang">' + esc(p.daftar) + '</div><p>' + esc(p.ket) + '</p>', [
      { teks: p.kiri, kelas: 'abu', aksi: function () { if (p.jenis === 'ISI' && p.isiIx > -1) setTimeout(function () { bukaIsian(p.isiIx); }, 150); else if (p.service) bukaPerbaikan('SERVICE'); } },
      { teks: '🙏 Minta izin admin', kelas: 'oranye', sembunyi: !p.izin, aksi: mintaIzin },
      { teks: '🔄 Serap unit lain', kelas: 'oranye', sembunyi: !p.serap, aksi: bukaSerap },
      /* gaspol-perbaikan-langsung-28nov (Pak Fanza: selaraskan dengan web): perbaikan / service tidak lewat izin admin, langsung Pos Kontrol */
      { teks: '🔧 Mau PERBAIKAN / SERVICE? Lapor langsung ke Pos Kontrol', kelas: 'hijau barisPenuh', sembunyi: !p.prb, aksi: function () { bukaPerbaikan((p.service || (k.servis || {}).wajib) ? 'SERVICE' : ''); } }
    ], null, p.ik);
  };
  function mintaIzin() {
    var k = st.kartu; Suara.kirim();
    var kir = A.buatKiriman('kiosRequest', [{ kartu: k.kartu, lambung: k.lambung, jenis: 'IZIN' }]);
    kirimUang(kir, 'Mengirim permintaan izin…').then(function (h) {
      if (!h) return; if (h.error) { galatModal(h.error); return; }
      if (h.langsung) { st.izin = true; bukaPilih(); return; }
      st.req = { id: h.id, jenis: 'IZIN' }; st.reqVersi = '';
      pop({ ik: '🙏', jd: 'Izin dikirim ke admin', sb: 'Tunggu keputusan admin', kr: '249,115,22', ms: 2200 });
      ke('tunggu'); mulaiTunggu(k.perbaikan ? 'Kamu minta izin jalan walau unit masih ' + String(k.perbaikan.jenis).toLowerCase() + ' di Pos Kontrol. Tunggu admin: kalau diizinkan, layar ini lanjut sendiri ke P2H; kalau ditolak, tunggu pengawas menyelesaikan tiket.' : 'Kamu minta izin jalan tanpa foto DO. Tunggu admin: kalau diizinkan, layar ini lanjut sendiri ke P2H; kalau ditolak, foto / setor dulu DO-nya.');
    });
  }

  /* ---------------- 3. pilih JALAN / PERBAIKAN ---------------- */
  function bukaPilih() { teks('plJudul', 'Hari ini mau apa, ' + String(st.kartu.driver || '').split(' ')[0] + '?'); ke('pilih'); }
  $('tPilihJalan').onclick = function () { Suara.tap(); bukaRequest(); };
  $('tPilihPerbaikan').onclick = function () { Suara.tap(); bukaPerbaikan(''); };

  /* ---------------- 4. P2H mandiri -> request uang jalan ---------------- */
  function bukaRequest() {
    var k = st.kartu, item = k.p2hItem && k.p2hItem.length ? k.p2hItem : K.P2H_ITEM; st.kirUang = null;
    st.p2h = item.map(function () { return true; });
    teks('rqJudul', 'P2H mandiri · ' + String(k.driver || '').split(' ')[0]); teks('rqUnit', k.lambung || '-'); $('rqCatatan').value = ''; teks('rqGalat', '');
    $('rqP2h').innerHTML = item.map(function (n, i) { return '<div class="p2h"><span class="ik">' + (K.IK_P2H[i] || '✅') + '</span><span class="nm">' + esc(n) + '</span><span class="sw"><button class="on" data-i="' + i + '" data-v="1">BAIK</button><button data-i="' + i + '" data-v="0">TIDAK</button></span></div>'; }).join('');
    [].forEach.call($('rqP2h').querySelectorAll('button'), function (b) { b.onclick = function () { Suara.tap(); var i = +b.dataset.i; st.p2h[i] = b.dataset.v === '1'; [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); }); b.closest('.p2h').classList.toggle('rusak', !st.p2h[i]); }; });
    ke('request');
  }
  $('rqCatatan').addEventListener('focusout', function () { this.value = this.value.toUpperCase(); });
  $('tKirimRequest').onclick = function () { if (st.kartu.serap) kirimJalan(''); else tanyaUnitBawa(); };
  /* kios.html tanyaUnitBawa: sebelum minta uang jalan, pilih UNIT YANG DIBAWA (awal = unit trip terakhir) */
  function tanyaUnitBawa() {
    var k = st.kartu, a = k.unitTerakhir || k.lambung || '', b = k.lambung || '', pil = a ? [a] : [];
    if (b && W.kunciUnit(b) !== W.kunciUnit(a)) pil.push(b);
    modal('🚛 Unit yang kamu bawa sekarang?', '<p>Uang jalan &amp; DO dicatat di unit ini. Trip terakhirmu: <b>' + esc(a || '-') + '</b></p>' +
      pil.map(function (u, i) { return '<button class="btn ' + (i ? 'abu' : 'hijau') + ' besar pilihUnitBawa" data-u="' + esc(u) + '">' + (i ? '' : '✅ ') + esc(u) + '</button>'; }).join('') +
      '<label class="lbl">Unit lain: ketik angka, lalu KETUK unitnya</label><input id="mUnitLain" class="isian kapital" inputmode="numeric" autocomplete="off"><div class="daftarPilih tombolUnit" id="mUnitList"></div>', [{ teks: 'Batal' }]);
    [].forEach.call($('mIsi').querySelectorAll('.pilihUnitBawa'), function (x) { x.onclick = function () { tutupModal(); pakaiUnitBawa(x.dataset.u); }; });
    pasangPilihUnit($('mUnitLain'), $('mUnitList'), '', false, function (u) { tutupModal(); pakaiUnitBawa(u); });
  }
  function pakaiUnitBawa(u) {
    var k = st.kartu, uR = W.rapiLambung(u);
    if (!/^WHL \d{3,4}$/.test(uR)) { toast('Pilih no lambung dari daftar (ketik angkanya lalu ketuk unitnya)', true); return; }
    if (!unitDiDaftar(uR) && uR !== W.rapiLambung(k.unitTerakhir || '') && uR !== W.rapiLambung(k.lambung || '')) { toast(uR + ' tidak ada di daftar unit WHL. Ketuk unit dari daftar.', true); return; }
    kirimJalan(uR);
  }
  function kirimJalan(ub) {
    var k = st.kartu, p = { kartu: k.kartu, lambung: ub || k.lambung, jenis: 'JALAN' };
    if (ub) { p.unitDipilih = true; p.unitTerakhir = k.unitTerakhir || k.lambung || ''; }
    p.p2h = { item: st.p2h.slice(), catatan: $('rqCatatan').value.trim().toUpperCase() }; if (st.izin) p.tanpaFoto = true;
    if (!st.kirUang || st.kirUang.fn !== 'kiosRequest' || JSON.stringify(st.kirUang.args) !== JSON.stringify([p])) st.kirUang = A.buatKiriman('kiosRequest', [p]);
    Suara.kirim();
    kirimUang(st.kirUang, 'Mengirim ke admin…').then(function (h) {
      if (!h) return; st.kirUang = null;
      if (h.error) { if (/izin/i.test(h.error)) st.izin = false; if (h.belumFoto || h.isiKosong) galatModal(h.error, 'Foto DO dulu', function () { ke('kartu'); sorotDo(h.belumFoto || h.isiKosong); }); else galatModal(h.error); return; }
      var tb = k.terbuka || [], blmFt = tb.filter(function (t) { return !t.foto; }).length;
      st.req = { id: h.id, jenis: 'JALAN' }; st.reqVersi = '';
      pop({ ik: '📨', jd: 'Request terkirim', sb: h.sudahAda ? 'Melanjutkan request yang masih berjalan' : 'Admin sudah menerima', ket: 'Nomor ' + h.id, kr: '47,124,246', ms: 1800 });
      ke('tunggu'); mulaiTunggu(tb.length ? (blmFt ? 'Kamu minta izin admin: ' + blmFt + ' DO belum difoto. Admin memutuskan boleh jalan atau tidak. Layar ini berubah sendiri.' : 'Ada ' + tb.length + ' DO gantung (sudah difoto). Admin akan memeriksa foto DO lalu memutuskan boleh jalan atau tidak. Layar ini berubah sendiri.') : 'Request uang jalan sudah masuk antrean admin. Layar ini berubah sendiri begitu disetujui.');
    });
  }
  function sorotDo(ids) { (ids || []).forEach(function (id) { var el = $('do_' + id); if (el) { el.classList.remove('sorot'); void el.offsetWidth; el.classList.add('sorot'); } }); }

  /* ---------------- 4b. request perbaikan (kategori + centang) ---------------- */
  function bukaPerbaikan(kat) { st.prbKat = kat || ''; st.prbItem = {}; if (kat === 'SERVICE') { st.prbItem[0] = true; st.prbItem[1] = true; } st.kirUang = null; $('prbCatatan').value = ''; teks('prbGalat', ''); teks('prbUnit', st.kartu.lambung || ''); gambarPrb(); ke('perbaikan'); }
  function gambarPrb() {
    $('prbKat').innerHTML = Object.keys(W.KAT_PRB).map(function (k) { var c = W.KAT_PRB[k]; return '<button class="aksi' + (st.prbKat === k ? (k === 'PERBAIKAN' ? ' oranye' : ' hijau') : '') + '" data-k="' + k + '"><b>' + c.ik + '</b>' + c.nm + '<small>' + c.ket + '</small></button>'; }).join('');
    var c = W.KAT_PRB[st.prbKat];
    $('prbItem').innerHTML = c ? c.item.map(function (n, i) { return '<button class="centang' + (st.prbItem[i] ? ' on' : '') + '" data-i="' + i + '"><span>' + (st.prbItem[i] ? '☑️' : '⬜') + '</span>' + esc(n) + '</button>'; }).join('') : '';
    [].forEach.call($('prbKat').querySelectorAll('[data-k]'), function (b) { b.onclick = function () { Suara.tap(); if (st.prbKat !== b.dataset.k) st.prbItem = {}; st.prbKat = b.dataset.k; gambarPrb(); }; });
    [].forEach.call($('prbItem').querySelectorAll('[data-i]'), function (b) { b.onclick = function () { Suara.tap(); st.prbItem[+b.dataset.i] = !st.prbItem[+b.dataset.i]; gambarPrb(); }; });
  }
  $('prbCatatan').addEventListener('focusout', function () { this.value = this.value.toUpperCase(); });
  $('tKirimPerbaikan').onclick = function () {
    var k = st.kartu, c = W.catatanPerbaikan(st.prbKat, st.prbItem, $('prbCatatan').value.trim().toUpperCase());
    if (c.error) { teks('prbGalat', c.error); Suara.gagal(); return; }
    var p = { kartu: k.kartu, lambung: k.lambung, jenis: 'PERBAIKAN', catatan: c.catatan };
    if (!st.kirUang || JSON.stringify(st.kirUang.args) !== JSON.stringify([p])) st.kirUang = A.buatKiriman('kiosRequest', [p]);
    Suara.kirim();
    kirimUang(st.kirUang, 'Mengirim ke Pos Kontrol…').then(function (h) {
      if (!h) return; st.kirUang = null; if (h.error) { galatModal(h.error); return; }
      st.req = { id: h.id, jenis: 'PERBAIKAN', petugas: h.petugas || null }; st.reqVersi = '';
      pop({ ik: '🔧', jd: 'Request terkirim', sb: h.sudahAda ? 'Laporan yang sama sudah tercatat' : 'Langsung ke Pos Kontrol', ket: 'Nomor ' + h.id, kr: '47,124,246', ms: 1800 });
      ke('tunggu'); mulaiTunggu('Laporan langsung masuk Pos Kontrol (tidak lewat admin). Pengawas akan menunjuk petugasnya. Layar ini berubah sendiri.');
    });
  };

  /** kirim aksi UANG: online wajib; gagal sinyal -> Coba lagi dengan kiriman SAMA (cid & t tetap) */
  function kirimUang(kir, pesanMuat) {
    if (A.uangBasi(kir, st.ping && st.ping.uangMaksDetik)) { galatModal('Kiriman ini sudah lebih dari 3 menit tertahan dan belum sampai ke server. Ulangi dari awal.', 'Belum terkirim', function () { ke(st.kartu ? 'kartu' : 'depan'); }); return Promise.resolve(null); }
    muat(pesanMuat || 'Mengirim…');
    return A.panggil(kir).then(function (r) { muat(false); return r.hasil || {}; }, function (e) {
      muat(false);
      if (e.jaringan) return new Promise(function (ok) {
        modal('Belum terkirim', '<p class="merahTeks">Tidak ada sinyal — belum terkirim. Uang jalan / solar / izin tidak bisa disimpan dulu, harus online.</p><p class="redup">Pindah ke tempat bersinyal lalu ketuk Coba lagi.</p>',
          [{ teks: 'Batal', aksi: function () { ok(null); } }, { teks: 'Coba lagi', kelas: 'hijau', aksi: function () { kirimUang(kir, pesanMuat).then(ok); } }]);
      });
      if (e.kode === 'KEDALUWARSA') { galatModal(e.message, 'Belum terkirim', function () { ke(st.kartu ? 'kartu' : 'depan'); }); return null; }
      if (!/^(TOKEN_|DICABUT|PERANGKAT_BEDA|APP_MATI|UPDATE_WAJIB)/.test(e.kode || '')) galatModal(e.message);
      return null;
    });
  }

  /* ---------------- serap / bawa unit lain (kios.html bukaSerap / kirimSerap) ---------------- */
  function muatDaftarUnit(cb) { if (st.unitDaftar && Date.now() - st.unitT < 300000) { if (cb) cb(); return; } A.panggil('kiosDaftarUnit', []).then(function (r) { var h = r.hasil || {}; if (h.unit && h.unit.length) { st.unitDaftar = h.unit; st.unitT = Date.now(); st.unitPk = h.pk || {}; } if (cb) cb(); }, function () { if (cb) cb(); }); }
  function unitDiDaftar(u) { return !st.unitDaftar || !st.unitDaftar.length || st.unitDaftar.indexOf(u) >= 0; }
  /** daftar unit: ketik angka untuk mencari, KETUK untuk memilih; tolakPk = unit masih di Pos Kontrol tidak bisa dipilih */
  function pasangPilihUnit(inp, box, kecuali, tolakPk, saatPilih) {
    inp.dataset.pilih = '';
    function gambar() {
      if (!st.unitDaftar) { box.innerHTML = '<div class="redup">Memuat daftar unit…</div>'; return; }
      var q = String(inp.value || '').replace(/[^0-9]/g, ''), L = st.unitDaftar.filter(function (u) { return u !== kecuali && (!q || u.replace(/[^0-9]/g, '').indexOf(q) >= 0); });
      box.innerHTML = (tolakPk && kecuali ? '<div class="redup kecil penuh">' + esc(kecuali) + ' (unitmu) tidak ada di daftar. 🔧 = masih di Pos Kontrol, tidak bisa dipilih.</div>' : '') +
        (L.length ? L.map(function (u) { var p = tolakPk && st.unitPk[u]; return p ? '<button class="pudar" data-u="' + esc(u) + '" data-pk="' + esc(p) + '">🔧 ' + esc(u) + '</button>' : '<button class="' + (inp.dataset.pilih === u ? 'pilih' : '') + '" data-u="' + esc(u) + '">' + (inp.dataset.pilih === u ? '✅ ' : '') + esc(u) + '</button>'; }).join('') : '<div class="merahTeks penuh">Tidak ada unit "' + esc(q) + '" di daftar unit WHL. Hapus angkanya untuk melihat semua unit.</div>');
    }
    inp.oninput = function () { inp.dataset.pilih = ''; gambar(); };
    box.onclick = function (e) { var b = e.target.closest('button[data-u]'); if (!b) return; if (b.dataset.pk) { toast(b.dataset.u + ' masih ' + b.dataset.pk + ' di Pos Kontrol. Pilih unit lain yang READY.', true); Suara.gagal(); return; } Suara.tap(); inp.value = b.dataset.u; inp.dataset.pilih = b.dataset.u; gambar(); if (saatPilih) saatPilih(b.dataset.u); };
    gambar(); muatDaftarUnit(gambar);
  }
  $('tSerap').onclick = bukaSerap;
  function bukaSerap() {
    var k = st.kartu; if (!k) return; if (k.serap) { toast('Kamu sudah diserapkan ke ' + k.serap.unit + '.'); return; } if (k.reqAktif) { toast('Masih ada request yang menunggu admin.'); return; }
    Suara.tap(); var pk = k.perbaikan;
    modal('🔄 Serap / bawa unit lain', '<p>' + (pk ? 'Unit <b>' + esc(k.lambung) + '</b> masih <b>' + esc(pk.tahan ? 'ditahan' : String(pk.jenis || 'perbaikan').toLowerCase()) + '</b> di Pos Kontrol' + (pk.tgl ? ' (sejak ' + esc(pk.tgl) + ')' : '') + '. Cari lalu <b>ketuk</b> unit yang mau kamu bawa. <b>Admin yang mengizinkan</b>; setelah ' + esc(k.lambung) + ' READY kamu otomatis balik ke unitmu.' : 'Unitmu <b>' + esc(k.lambung) + '</b> tidak ada tiket di Pos Kontrol. Cari lalu <b>ketuk</b> unit yang mau kamu bawa. <b>Admin yang mengizinkan</b>; serapan berlaku sampai akhir hari tambang (06.00) atau diakhiri admin.') + '</p>' +
      '<label class="lbl">Unit yang dibawa</label><input id="mSrUnit" class="isian kapital" inputmode="numeric" placeholder="ketik angkanya, lalu KETUK unitnya" autocomplete="off"><div class="daftarPilih tombolUnit" id="mSrList"></div><label class="lbl">Catatan</label><input id="mSrCat" class="isian kapital" maxlength="120"><p class="galat" id="mSrGalat"></p>',
      [{ teks: 'Batal' }, { teks: '🔄 Kirim ke admin', kelas: 'hijau', biarkan: true, aksi: kirimSerap }]);
    pasangPilihUnit($('mSrUnit'), $('mSrList'), W.rapiLambung(k.lambung), true);
  }
  function kirimSerap(btn) {
    var k = st.kartu, ada = !!(st.unitDaftar && st.unitDaftar.length), u = ada ? String($('mSrUnit').dataset.pilih || '') : W.rapiLambung($('mSrUnit').value), g = function (m) { teks('mSrGalat', m); Suara.gagal(); };
    if (ada && !u) return g('Ketuk salah satu tombol unit di daftar (tidak bisa ketik bebas). Ketik angka cuma untuk mencari.');
    if (!/^WHL \d{3,4}$/.test(u)) return g('Pilih unit serapan dari daftar, mis. WHL 052 atau WHL 1129.');
    if (ada && st.unitPk[u]) return g(u + ' masih ' + st.unitPk[u] + ' di Pos Kontrol. Pilih unit lain yang READY.');
    if (!unitDiDaftar(u)) return g(u + ' tidak ada di daftar unit WHL. Ketuk salah satu unit di daftar.');
    if (u === W.rapiLambung(k.lambung)) return g(u + ' itu unit asalmu sendiri. Ketik no lambung unit LAIN.');
    var kir = A.buatKiriman('kiosRequest', [{ kartu: k.kartu, lambung: k.lambung, jenis: 'SERAP', unit: u, catatan: $('mSrCat').value.trim().toUpperCase() }]);
    btn.disabled = true; tutupModal(); Suara.kirim();
    kirimUang(kir, 'Mengirim permintaan serap…').then(function (h) {
      if (!h) return; if (h.error) { galatModal(h.error); return; }
      st.req = { id: h.id, jenis: 'SERAP' }; st.reqVersi = '';
      pop({ ik: '🔄', jd: 'Permintaan serap terkirim', sb: k.lambung + ' → ' + u, ket: 'Tunggu admin mengizinkan', kr: '47,124,246', ms: 2200 });
      ke('tunggu'); mulaiTunggu(h.sudahAda ? 'Melanjutkan request yang masih berjalan. Layar ini berubah sendiri.' : 'Kamu minta serap ke ' + u + (k.perbaikan ? ' karena ' + k.lambung + ' masih perbaikan' : ' (unit asal ' + k.lambung + ')') + '. Tunggu admin: kalau diizinkan, layar ini lanjut sendiri memakai ' + u + '.');
    });
  }

  /* ---------------- 5. menunggu admin (kios.html cekStatus) ---------------- */
  function mulaiTunggu(ket) {
    teks('tgId', st.req.id); teks('tgAntre', ''); teks('tgJudul', st.req.jenis === 'PERBAIKAN' ? 'Mengirim ke Pos Kontrol…' : 'Menunggu admin…'); teks('tgKet', ket || 'Request sudah masuk antrean admin. Layar ini berubah sendiri begitu disetujui.'); $('tBatalReq').hidden = false;
    st.sudahSetuju = false; clearTimeout(st.poll); tanyaStatus();
  }
  function tanyaStatus() {
    if (['tunggu', 'rincian', 'ttd'].indexOf(st.layar) < 0 || !st.req) return;
    var v = st.reqVersi && Date.now() - st.reqVersiT < 30000 ? String(st.reqVersi) : '';   /* paksa jawaban penuh tiap 30 dtk (kios.html ST_PENUH) */
    A.panggil('kiosStatus', [st.req.id, v], { sekali: true }).then(function (r) {
      var h = r.hasil || {}; if (['tunggu', 'rincian', 'ttd'].indexOf(st.layar) < 0) return;
      if (h.error) { if (h.hilang) { toast('Request tidak ditemukan lagi, kembali ke awal.', true); ke('depan'); return; } }
      else { if (h.versi != null && !h.tidakBerubah) { st.reqVersi = h.versi; st.reqVersiT = Date.now(); } if (h.petugas && st.req) st.req.petugas = h.petugas; if (!h.tidakBerubah && h.req) { if (olahStatus(h.req, h.antre) === 'stop') return; } }
      st.poll = setTimeout(tanyaStatus, K.STATUS_MS);
    }, function () { if (st.layar === 'tunggu') teks('tgKet', 'Sinyal putus — terus mencoba…'); st.poll = setTimeout(tanyaStatus, K.STATUS_MS * 2); });
  }
  function olahStatus(q, antre) {
    st.req.data = q; if (q.jenis) st.req.jenis = q.jenis; if (antre != null) teks('tgAntre', antre ? '· antrean #' + antre : '· ✓');
    var k = st.kartu, a = W.putusStatus(q);
    if (a === 'TUNGGU') { $('tBatalReq').hidden = q.status !== 'MENUNGGU'; teks('tgJudul', q.status === 'MEMPROSES' ? 'Admin sedang memproses…' : 'Menunggu admin…'); return; }
    if (a === 'IZIN_OK') { st.req = null; st.izin = true; pop({ ik: '✅', jd: 'Admin mengizinkan', sb: 'Boleh lanjut minta uang jalan', ket: 'Lanjutkan P2H lalu request uang jalan', kr: '34,197,94', suara: 'sukses', ms: 2600 }); ucap('Admin mengizinkan. Silakan lanjut P2H.'); bukaPilih(); return 'stop'; }
    if (a === 'IZIN_TOLAK') { st.req = null; st.izin = false; pop({ ik: '📷', jd: 'Izin ditolak', sb: q.catAdmin || q.catatanAdmin || 'Foto / setor dulu DO-nya', kr: '239,68,68', suara: 'gagal', ms: 3000 }); ke('kartu'); return 'stop'; }
    if (a === 'SERAP_OK') { var u = W.unitSerapDariCatatan(q.catatan); st.req = null; pop({ ik: '🔄', jd: 'Serapan diizinkan admin', sb: 'Sekarang kamu bawa ' + u, ket: 'Lanjut P2H & minta uang jalan pakai ' + u, kr: '34,197,94', suara: 'sukses', ms: 3000 }); ucap('Serapan diizinkan. Sekarang kamu bawa ' + u.replace(/WHL/i, 'W H L')); segarkanKartu(); return 'stop'; }
    if (a === 'SERAP_TOLAK') { st.req = null; pop({ ik: '🔄', jd: 'Serapan ditolak admin', sb: q.catAdmin || 'Silakan temui admin', kr: '239,68,68', suara: 'gagal', ms: 3500 }); ke('kartu'); return 'stop'; }
    if (a === 'SOLAR_OK') { var id = st.req.id; st.req = null; pop({ ik: '⛽', jd: 'Voucher solar disetujui', sb: (q.voucher || '') + ' · ' + (q.solar || 0) + ' L', ket: 'Ambil voucher di meja admin', kr: '34,197,94', suara: 'sukses', ms: 3500 }); selesai('⛽ Voucher solar ' + (q.voucher || '') + ' siap', 'Ambil voucher solar ' + (q.solar || 0) + ' L di meja admin. ' + (q.catAdmin || ''), { id: id, kartu: k && k.kartu, solar: true }); return 'stop'; }
    if (a === 'DITOLAK') { st.req = null; pop({ ik: '🙏', jd: 'Request ditolak', sb: q.catAdmin || q.catatanAdmin || 'Silakan temui admin', kr: '239,68,68', suara: 'gagal', ms: 3000 }); selesai('Request ditolak', q.catAdmin || q.catatanAdmin || 'Silakan temui admin.', null, null, 'merah'); return 'stop'; }
    if (a === 'BATAL') { st.req = null; ke('depan'); return 'stop'; }
    if (a === 'PERBAIKAN_OK') { var tk = W.tiketDariCatatan(q.catAdmin), ptg = (st.req && st.req.petugas && st.req.petugas.teks) || ''; st.req = null; pop({ ik: '🛠️', jd: 'Terkirim ke Pos Kontrol', sb: ptg || 'Temui pengawas untuk tiket WO', ket: (tk ? 'Tiket ' + tk + ' · ' : '') + 'Temui pengawas untuk tiket WO', kr: '249,115,22', suara: 'sukses', ms: 6000 }); ucap('Laporan terkirim ke pos kontrol. Temui pengawas untuk tiket work order.'); selesai('🛠️ Cari pengawas di Pos Kontrol', 'Terkirim ke Pos Kontrol. ' + (ptg ? ptg + '. ' : '') + 'Temui pengawas untuk tiket WO' + (tk ? ' (tiket ' + tk + ')' : '') + '. Setelah unit selesai, scan lagi kartumu untuk minta uang jalan.'); return 'stop'; }
    if (a === 'DITOLAK_DRIVER') { if (st.layar !== 'tunggu') ke('tunggu'); st.sudahSetuju = false; $('tBatalReq').hidden = true; teks('tgJudul', 'Dikembalikan ke admin'); teks('tgKet', 'Kamu menolak: ' + (W.alasanTolakDriver(q.catAdmin) || '-') + '. Admin sedang merevisi, layar ini berubah sendiri begitu revisi disetujui.'); return; }
    if (a === 'SETUJU') { tampilRincian(q); if (st.layar === 'tunggu') ke('rincian'); if (!st.sudahSetuju) { st.sudahSetuju = true; pop({ ik: '✅', jd: 'Disetujui!', sb: rp(q.uj) + ' · ' + (q.rit || 0) + ' rit', ket: 'oleh ' + (q.admin || 'admin') + ' · tanda tangani di layar', kr: '34,197,94', suara: 'sukses', ms: 2400 }); konfeti(); ucap('Uang jalan disetujui. Silakan tanda tangan.'); } return; }
    if (a === 'SELESAI') { var id2 = st.req.id; st.req = null; selesai('Terima kasih, selamat jalan!', 'Ambil kwitansi dan voucher solar di meja admin. Hati-hati di jalan.', { id: id2, kartu: k && k.kartu }); return 'stop'; }
  }
  duaKali($('tBatalReq'), function () {
    var kir = A.buatKiriman('kiosBatal', [st.req.id]);
    kirimUang(kir, 'Membatalkan…').then(function (h) { if (!h) return; if (h.error) return galatModal(h.error); toast('Request dibatalkan'); ke('depan'); });
  });

  /* ---------------- disetujui -> TTD / tolak (kios.html tampilSetuju, gtBuka) ---------------- */
  function tampilRincian(q) {
    var mTf = /diterima Rp ([\d.]+)/.exec(q.tf || ''), jam = String(q.waktuAdmin || '').slice(11, 16);
    var sel = [['Nama', st.kartu ? st.kartu.driver : q.driver], ['Rit', (q.rit || 0) + ' × ' + (q.rute || '')], ['Solar', (q.solar || 0) + ' L'], ['Transfer / diterima', mTf ? 'Rp ' + mTf[1] : rp(q.uj)], ['Voucher', q.voucher || '-'], ['Admin', (q.admin || 'admin') + (jam ? ' · ' + jam : '')], ['Trip', q.idTrip || ''], ['Request', q.id]].filter(function (x) { return x[1] != null && x[1] !== ''; });
    $('rnIsi').innerHTML = '<div class="uang"><small>Uang jalan</small><b>' + esc(rp(q.uj)) + '</b></div>' + sel.map(function (x) { return '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('');
    var c = q.catAdmin || q.catatanAdmin; $('rnCatatan').hidden = !c; teks('rnCatatan', c ? 'ℹ️ ' + c : '');
  }
  $('tKeTtd').onclick = function () { st.kirUang = null; bukaTtd(); };
  $('tTolak').onclick = function () {
    var pilih = '';
    modal('✋ Tolak & kembalikan ke admin', '<p class="redup">Pilih yang salah. Admin akan merevisi, lalu kamu tanda tangan versi barunya.</p><div class="daftarPilih">' + K.ALASAN_TOLAK.map(function (a) { return '<button data-a="' + esc(a) + '">' + esc(a) + '</button>'; }).join('') + '</div><input id="mAlasan" class="isian kapital" maxlength="120" placeholder="Keterangan singkat (mis. harusnya 2 rit)">',
      [{ teks: 'Batal' }, { teks: 'Kirim penolakan ke admin', kelas: 'merah', biarkan: true, aksi: function () {
        var c = W.alasanTolak(pilih, ($('mAlasan') || {}).value); if (c.error) { toast(c.error, true); Suara.gagal(); return; }
        tutupModal(); var kir = A.buatKiriman('kiosTolakDriver', [st.req.id, c.alasan.slice(0, 290)]);
        kirimUang(kir, 'Mengirim penolakan…').then(function (h) {
          if (!h) return; if (h.error) return galatModal(h.error);
          st.sudahSetuju = false; st.reqVersi = ''; ke('tunggu'); $('tBatalReq').hidden = true; teks('tgJudul', 'Dikembalikan ke admin'); teks('tgKet', 'Kamu menolak: ' + c.alasan + '. Admin sedang merevisi, layar ini berubah sendiri begitu revisi disetujui.');
          pop({ ik: '↩', jd: 'Dikembalikan ke admin', sb: c.alasan, ket: 'Tunggu revisi, lalu tanda tangan versi baru', kr: '239,68,68', ms: 2600 }); ucap('Dikembalikan ke admin. Tunggu revisi.');
          clearTimeout(st.poll); tanyaStatus();
        });
      } }]);
    [].forEach.call($('mIsi').querySelectorAll('[data-a]'), function (b) { b.onclick = function () { Suara.tap(); [].forEach.call($('mIsi').querySelectorAll('[data-a]'), function (x) { x.classList.remove('pilihMerah'); }); b.classList.add('pilihMerah'); pilih = b.dataset.a; }; });
  };

  /* ---------------- tanda tangan ---------------- */
  var pad = new window.GSP_TTD.Pad($('ttdKanvas'));
  pad.saatUbah = function () { $('tTtdKirim').disabled = pad.kosong(); };
  function bukaTtd() { teks('ttdJudul', 'Tanda tangan terima ' + rp((st.req.data || {}).uj) + ' — di kotak putih'); ke('ttd'); setTimeout(function () { pad.ukur(); pad.hapus(); }, 30); }
  $('tTtdHapus').onclick = function () { pad.hapus(); st.kirUang = null; };
  $('tTtdKirim').onclick = function () {
    if (pad.kosong()) { toast('Tanda tangani dulu di kotak putih.', true); Suara.gagal(); return; }
    var data = pad.ekspor(K.TTD_MAKS); if (!data) return toast('Tanda tangan terlalu rumit, hapus lalu ulangi lebih sederhana.', true);
    if (!st.kirUang || st.kirUang.fn !== 'kiosTtd') st.kirUang = A.buatKiriman('kiosTtd', [st.req.id, data]);
    kirimUang(st.kirUang, 'Mengirim tanda tangan…').then(function (h) {
      if (!h) return; if (h.error) { galatModal(h.error); return; }
      st.kirUang = null; var id = st.req.id; clearTimeout(st.poll); st.req = null; st.sudahSetuju = false; semangatGaspol(id);
    });
  };
  /** kios.html semangatGaspol: pop "WHL 044 GASPOL!" + konfeti + ucapan */
  function semangatGaspol(id) {
    var k = st.kartu || {}, nama = String(k.driver || '').split(' ')[0], unit = k.lambung || '', rit = (k.rit || 0) + 1, kal = W.SEMANGAT[Math.floor(Math.random() * W.SEMANGAT.length)];
    pop({ ik: '🚀', jd: unit + ' GASPOL!', sb: 'P2H ✔ · Kwitansi ✔ · Voucher solar ✔', ket: kal + ' Rit ke-' + rit + ' bulan ini, ' + nama + '!', kr: '34,197,94', suara: 'sukses', ms: 5000 }); konfeti(); setTimeout(konfeti, 900);
    ucap(unit.replace(/WHL/i, 'W H L') + ' gaspol! ' + kal + ' Hati-hati di jalan, ' + nama + '.');
    selesai('🚀 ' + unit + ' GASPOL!', 'P2H, kwitansi, dan voucher solar sudah beres. Ambil kwitansi & voucher di meja admin. ' + kal, { id: id, kartu: k.kartu });
  }

  /* ---------------- solar saja (driver) & solar kantor (kios.html bukaSolarDriver / bukaSolarKantor) ---------------- */
  var padSolar = new window.GSP_TTD.Pad($('slTtd')), solarUntuk = 'UNIT', solarMesin = '';
  function muatPilihanSolar(cb) {
    if (st.pilihan && Date.now() - st.pilihanT < 1800000) { if (cb) cb(); return; }
    A.panggil('kiosDaftarPilihan', []).then(function (r) { var h = r.hasil || {}; if (h.ok) { st.pilihan = h; st.pilihanT = Date.now(); if (h.unit && h.unit.length) { st.unitDaftar = h.unit; st.unitT = Date.now(); } } else st.pilihan = { gagal: true, staf: [], mesin: [] }; if (cb) cb(); },
      function () { st.pilihan = { gagal: true, staf: [], mesin: [] }; st.pilihanT = Date.now() - 1740000; if (cb) cb(); });
  }
  function bukaSolar(kantor) {
    var k = st.kartu; st.solarKantor = kantor; st.kirUang = null; st.literYakin = ''; solarUntuk = 'UNIT'; solarMesin = '';
    $('slKantor').hidden = !kantor; $('slUnitWrap').hidden = kantor;
    teks('slJudul', kantor ? '⛽ Solar Kantor' : '⛽ Solar saja (tanpa uang jalan)');
    teks('slSub', kantor ? 'Pengawas / mekanik ambil solar saja — untuk unit perbaikan atau mesin kantor. Admin yang menyetujui.' : 'Voucher atas nama ' + k.driver + ' · unit ' + k.lambung + '. Bawaan: dipotong dari gaji driver. Admin yang menyetujui.');
    ['slLiter', 'slKet', 'slUntuk', 'slNama', 'slLain'].forEach(function (i) { $(i).value = ''; }); $('slNama').dataset.pilih = ''; teks('slGalat', ''); teks('slLiterInfo', '');
    if (!kantor) teks('slUnit', k.lambung || '-');
    ke('solar'); setTimeout(function () { padSolar.ukur(); padSolar.hapus(); }, 30);
    if (kantor) {
      isiPilihan('slJenis', ['UNIT', 'MESIN'], 'UNIT', function (x) { solarUntuk = x; tampilUntuk(); });
      tampilUntuk(); gambarNama(); muatPilihanSolar(function () { tampilUntuk(); gambarNama(); });
    } else muatPilihanSolar();
  }
  function tampilUntuk() { var unit = solarUntuk === 'UNIT'; $('slUnitPilih').hidden = !unit; $('slMesinPilih').hidden = unit; if (unit) pasangPilihUnit($('slUntuk'), $('slUntukList'), ''); else gambarMesin(); }
  function gambarMesin() {
    var P = st.pilihan; if (!P) { $('slMesinList').innerHTML = '<div class="redup">Memuat daftar mesin…</div>'; return; }
    var L = (P.mesin || []).concat(['LAINNYA']);
    $('slMesinList').innerHTML = L.map(function (m) { var on = solarMesin === m; return '<button class="' + (on ? 'pilih' : '') + '" data-m="' + esc(m) + '">' + (on ? '✅ ' : '') + (m === 'LAINNYA' ? '✏️ Lainnya (tulis)' : esc(m)) + '</button>'; }).join('');
    $('slLain').hidden = !(solarMesin === 'LAINNYA' || (P.gagal && !(P.mesin || []).length));
  }
  $('slMesinList').onclick = function (e) { var b = e.target.closest('button[data-m]'); if (!b) return; Suara.tap(); solarMesin = b.dataset.m; gambarMesin(); teks('slGalat', ''); };
  function gambarNama() {
    var P = st.pilihan, box = $('slNamaList'), inp = $('slNama');
    if (!P) { box.innerHTML = '<div class="redup">Memuat daftar nama…</div>'; return; }
    var L = P.staf || []; if (!L.length) { box.innerHTML = '<div class="redup">Daftar nama tidak bisa dimuat. Ketik nama lengkap.</div>'; return; }
    var q = String(inp.value || '').toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim(), H = [];
    L.forEach(function (n, i) { if (!q || n.indexOf(q) >= 0 || n.replace(/ /g, '').indexOf(q.replace(/ /g, '')) >= 0) H.push({ n: n, b: (P.bagian || [])[i] || '' }); });
    box.innerHTML = H.length ? H.slice(0, 60).map(function (x) { var on = inp.dataset.pilih === x.n; return '<button class="' + (on ? 'pilih' : '') + '" data-n="' + esc(x.n) + '">' + (on ? '✅ ' : '') + esc(x.n) + '<small>' + esc(x.b) + '</small></button>'; }).join('') : '<div class="merahTeks penuh">Tidak ada nama "' + esc(q) + '" di daftar pengawas / mekanik WHL.</div>';
  }
  $('slNama').oninput = function () { this.dataset.pilih = ''; gambarNama(); };
  $('slNama').addEventListener('focusout', function () { this.value = this.value.toUpperCase().replace(/\s+/g, ' ').trim(); });
  $('slNamaList').onclick = function (e) { var b = e.target.closest('button[data-n]'); if (!b) return; Suara.tap(); $('slNama').value = b.dataset.n; $('slNama').dataset.pilih = b.dataset.n; gambarNama(); teks('slGalat', ''); };
  $('slLain').addEventListener('focusout', function () { this.value = this.value.toUpperCase().replace(/\s+/g, ' ').trim(); });
  $('slUntuk').addEventListener('focusout', function () { var v = this.value.trim(); if (v) this.value = W.rapiLambung(v); });
  function infoLiter() {
    var el = $('slLiterInfo'), v = $('slLiter').value.trim(); if (!v) { el.className = 'infoLiter'; el.textContent = ''; return; }
    var lc = W.cekLiter(v, st.pilihan && st.pilihan.literMaks), yk = (st.pilihan && st.pilihan.literYakin) || 200;
    if (lc.error) { el.className = 'infoLiter x'; el.textContent = '⚠ ' + lc.error; return; }
    el.className = 'infoLiter ' + (lc.l > yk ? 'w' : 'ok'); el.textContent = (lc.l > yk ? '⚠ ' : '✔ ') + String(lc.l).replace('.', ',') + ' liter' + (lc.l > yk ? ' (banyak, cek lagi)' : '');
  }
  $('slLiter').oninput = function () { var v = this.value.replace(/[^0-9.,]/g, ''); if (v !== this.value) this.value = v; st.literYakin = ''; infoLiter(); };
  $('slLiterCepat').onclick = function (e) { var b = e.target.closest('button[data-l]'); if (!b) return; Suara.tap(); $('slLiter').value = b.dataset.l; st.literYakin = ''; infoLiter(); teks('slGalat', ''); };
  $('tSolarKantor').onclick = function () { st.kartu = null; Suara.tap(); bukaSolar(true); };
  $('tSolarKembali').onclick = function () { ke(st.solarKantor ? 'depan' : 'kartu'); };
  $('tSlHapus').onclick = function () { padSolar.hapus(); st.kirUang = null; };
  $('slKet').addEventListener('focusout', function () { this.value = this.value.toUpperCase(); });
  $('tKirimSolar').onclick = function () {
    var salah = function (m) { teks('slGalat', m); Suara.gagal(); }, P = st.pilihan, ada = P && !P.gagal, ket = $('slKet').value.trim().toUpperCase(), p, fn;
    var lc = W.cekLiter($('slLiter').value, P && P.literMaks); if (lc.error) return salah(lc.error);
    if (st.solarKantor) {
      var u = '';
      if (solarUntuk === 'UNIT') { u = W.rapiLambung($('slUntuk').value); $('slUntuk').value = u; if (!/^WHL \d{3,4}$/.test(u)) return salah('Pilih no lambung: ketik angkanya lalu KETUK unitnya, mis. WHL 052'); if (!unitDiDaftar(u)) return salah(u + ' tidak ada di daftar unit WHL. Ketuk unit dari daftar.'); }
      else { var lain = $('slLain').value.toUpperCase().replace(/\s+/g, ' ').trim();
        if (ada && (P.mesin || []).length) { if (!solarMesin) return salah('Pilih mesin / keperluan dari daftar (atau ✏️ Lainnya).'); if (solarMesin === 'LAINNYA') { if (lain.length < 3) return salah('Tulis mesin / keperluan lainnya (minimal 3 huruf).'); u = 'LAINNYA: ' + lain; } else u = solarMesin; }
        else { if (lain.length < 3) return salah('Tulis mesin / keperluan (minimal 3 huruf).'); u = lain; } }
      var nm = $('slNama').value.toUpperCase().replace(/\s+/g, ' ').trim(); $('slNama').value = nm;
      if (!nm) return salah('Pilih nama pengawas / mekanik yang mengambil.');
      if (ada && (P.staf || []).length && P.staf.indexOf(nm) < 0) return salah(nm + ' tidak ada di daftar. Ketik sebagian nama lalu KETUK namanya.');
      fn = 'kiosSolarKantor'; p = { jenisUntuk: solarUntuk, untuk: u, liter: String(lc.l), nama: nm, ket: ket };
    } else { fn = 'kiosRequest'; p = { kartu: st.kartu.kartu, lambung: st.kartu.lambung, jenis: 'SOLAR', liter: String(lc.l), catatan: ket }; }
    var yk = (P && P.literYakin) || 200; if (lc.l > yk && st.literYakin !== String(lc.l)) { st.literYakin = String(lc.l); return salah('⚠ ' + String(lc.l).replace('.', ',') + ' L itu banyak (di atas ' + yk + ' L). Kalau sudah benar, ketuk Kirim sekali lagi.'); }
    if (padSolar.kosong()) return salah('Tanda tangani dulu di kotak putih.');
    var ttd = padSolar.ekspor(K.TTD_MAKS); if (!ttd) return salah('Tanda tangan terlalu rumit, hapus lalu ulangi.'); p.ttd = ttd;
    teks('slGalat', '');
    if (!st.kirUang || st.kirUang.fn !== fn || JSON.stringify(st.kirUang.args) !== JSON.stringify([p])) st.kirUang = A.buatKiriman(fn, [p]);
    kirimUang(st.kirUang, 'Mengirim permintaan solar…').then(function (h) {
      if (!h) return; if (h.error) { teks('slGalat', h.error); Suara.gagal(); st.kirUang = null; return; }
      st.kirUang = null;
      if (st.solarKantor) { pop({ ik: '⛽', jd: 'Request solar terkirim', sb: p.liter + ' L untuk ' + p.untuk, ket: 'Minta admin menyetujui di antrean — voucher dicetak admin', kr: '34,197,94', suara: 'sukses', ms: 3500 }); ke('depan'); return; }
      st.req = { id: h.id, jenis: 'SOLAR' }; st.reqVersi = '';
      pop({ ik: '⛽', jd: 'Request solar saja terkirim', sb: p.liter + ' L untuk ' + st.kartu.lambung, ket: 'Voucher atas nama ' + st.kartu.driver + ' — tunggu admin', kr: '34,197,94', suara: 'sukses', ms: 2200 });
      ke('tunggu'); mulaiTunggu(h.sudahAda ? 'Melanjutkan request solar yang masih berjalan. Layar ini berubah sendiri.' : 'Kamu minta voucher solar saja ' + p.liter + ' L untuk ' + st.kartu.lambung + '. Tunggu admin menyetujui, lalu ambil voucher di meja admin.');
    });
  };

  /* ---------------- FOTO DO: pilih kertas dulu (kios.html fotoDo / pilihKertas), lalu baca DO live ---------------- */
  function pilihKertas(i) {
    var k = st.kartu, t = (k.terbuka || [])[i]; if (!t) return; var jr = W.jenisRute(t.rute);
    if (pakaiFoto3()) return mulaiFoto3(t);   /* foto3-mtb-10des: site MTB = 3 kertas (PSU/ISP/SBL) */
    if (st.ping && st.ping.fitur && st.ping.fitur.fotoDoNative === false) return fotoLama(t);
    if (!jr) return mulaiFoto(t); Suara.tap();
    var beda = W.unitDoBeda(t, k);
    modal('DO ' + t.id + ' · ' + t.rute + (t.lambung ? ' · ' + t.lambung : ''), (beda ? '<div class="peringatanUnit">⚠ <b>' + W.labelUnitBeda(t, k) + '</b>: DO ' + esc(t.id) + ' untuk <b>' + esc(t.lambung) + '</b> ≠ unit sekarang <b>' + esc(k.lambung) + '</b>.<br>Pegang kertas DO milik ' + esc(t.lambung) + ', jangan tertukar.</div>' : '') +
      '<p>Kertas apa yang kamu pegang?</p><div class="dua sama"><button class="aksi" data-kertas="BSR"><b>📄</b>Surat Jalan BSR<small>ada No. SJB U/K…</small></button><button class="aksi" data-kertas="PORT"><b>🎫</b>Tiket timbangan PORT<small>107 - PORT · Jeti Port ALR: HA… / HB…</small></button></div><div class="galat" id="mKertasGalat"></div>', [{ teks: 'Batal' }]);
    $('mJudul').innerHTML = 'DO ' + esc(t.id) + ' · ' + ruteBadge(t.rute, 1) + (t.lambung ? ' · ' + esc(t.lambung) : '');   /* setor-do-trip-terlama-1des */
    [].forEach.call($('mIsi').querySelectorAll('[data-kertas]'), function (b) { b.onclick = function () {
      var j = b.dataset.kertas;
      if (j !== jr) { Suara.gagal(); $('mKertasGalat').innerHTML = '❌ <b>SALAH KERTAS!</b><br>DO ' + esc(t.id) + ' itu rute <b>' + esc(t.rute) + '</b>.<br>' + (jr === 'BSR' ? 'Foto <b>Surat Jalan BSR</b> (ada No. SJB U/K…), bukan tiket timbangan PORT.' : 'Foto <b>tiket timbangan PORT</b>, bukan Surat Jalan BSR.') + '<br><small>Kalau kertas yang kamu pegang memang ' + (j === 'BSR' ? 'BSR' : 'PORT') + ', pilih DO ' + (j === 'BSR' ? 'BSR - 107' : '107 - PORT') + ' di daftar.</small>'; return; }
      tutupModal(); mulaiFoto(t);
    }; });
  }
  var pembaca = null, tKirimFoto = null;
  function mulaiFoto(d) {
    var k = st.kartu; st.foto = { do: d, data: '', putusan: null, kir: null };
    pembaca = new B.Pembaca(); $('fotoJudul').innerHTML = 'Foto DO ' + esc(d.id) + ' · ' + ruteBadge(d.rute, 1) + (d.lambung ? ' · ' + esc(d.lambung) : '');   /* setor-do-trip-terlama-1des */
    var beda = W.unitDoBeda(d, k); $('fotoUnitBeda').hidden = !beda; if (beda) teks('fotoUnitBeda', '⚠ ' + W.labelUnitBeda(d, k) + ' ≠ ' + k.lambung + ' — foto kertas DO milik ' + d.lambung);
    $('fotoHasil').hidden = true; $('fotoBaca').hidden = true; $('tUlangFoto').hidden = true; $('tKirimFoto').hidden = true; $('tJepret').hidden = false; $('tJepret').disabled = false;
    $('tFotoLama').hidden = !(k && k.urlFotoDo);
    teks('fotoStatus', 'Menyalakan kamera…'); ke('foto');
    setTimeout(function () { N.kameraMulai('do', $('kamFoto')).then(function () { teks('fotoStatus', pembaca.status()); }, function (e) { teks('fotoStatus', 'Kamera tidak menyala: ' + e.message); }); }, 60);
  }
  N.on('bacaDo', function (r) {
    if (st.layar !== 'foto' || !pembaca || !$('fotoHasil').hidden || $('tJepret').disabled) return;
    var put = pembaca.masuk(r); teks('fotoStatus', pembaca.status());
    document.querySelector('#kamFoto .bingkai').classList.toggle('ok', !!(pembaca.b1 || pembaca.bcB1 || pembaca.bcSjb));
    if (put) jepret(put);
  });
  $('tJepret').onclick = function () { jepret(pembaca ? { sumber: pembaca.b1 ? 'OCR' : (pembaca.bc.length ? 'MLKIT' : 'MANUAL'), tulisan: pembaca.b1, barcode: pembaca.bc.slice() } : null, true); };
  function jepret(put, manual) {
    var b = $('tJepret'); if (b.disabled) return; b.disabled = true; teks('fotoStatus', 'Memotret…');
    N.jepret(K.FOTO.maks, K.FOTO.mutu).then(function (h) {
      var f = st.foto; f.data = h.data; f.putusan = put || { sumber: 'MANUAL', tulisan: '', barcode: [] };
      N.kameraBerhenti(); $('fotoHasil').src = h.data; $('fotoHasil').hidden = false; b.hidden = true; $('tUlangFoto').hidden = false; $('tKirimFoto').hidden = false;
      var pc = B.pecah(f.putusan.tulisan), bc = f.putusan.barcode, el = $('fotoBaca'); el.hidden = false; el.className = 'hasilBaca';
      var sjb = pc ? pc.sjb : (bc[0] || ''), cocok = B.cocokRute(sjb, f.do.rute);
      if (pc) el.innerHTML = 'Terbaca:<b>' + esc(B.rapi(f.putusan.tulisan)) + '</b>';
      else if (bc.length) el.innerHTML = 'Barcode terbaca:<b>' + esc(bc[0]) + '</b>';
      else el.innerHTML = 'Tulisan & barcode tidak terbaca.<br><span class="redup">Tidak apa-apa — nanti ketik No. SJB & berat dari kertas.</span>';
      if (!cocok) { el.className = 'hasilBaca salah'; el.innerHTML += '<br>⚠ SALAH KERTAS? Kertas ini sepertinya BUKAN untuk rute ' + esc(f.do.rute) + '. Ketuk Ulang kalau salah kertas.'; teks('fotoStatus', 'Periksa kertas.'); Suara.gagal(); return; }
      if (manual || (!pc && !bc.length)) { teks('fotoStatus', 'Periksa fotonya, lalu Kirim.'); return; }
      teks('fotoStatus', 'Terkirim otomatis dalam 2 detik… (Ulang untuk membatalkan)'); Suara.scan();
      clearTimeout(tKirimFoto); tKirimFoto = setTimeout(kirimFoto, 2000);
    }, function (e) { b.disabled = false; teks('fotoStatus', e.message); });
  }
  $('tUlangFoto').onclick = function () { clearTimeout(tKirimFoto); mulaiFoto(st.foto.do); };
  $('tKirimFoto').onclick = function () { clearTimeout(tKirimFoto); kirimFoto(); };
  $('tFotoBatal').onclick = function () { clearTimeout(tKirimFoto); ke('kartu'); };
  $('tSenterFoto').onclick = function () { togolSenter(this); };
  $('tFotoLama').onclick = function () { clearTimeout(tKirimFoto); fotoLama(st.foto.do); };
  function fotoLama(d) {
    var k = st.kartu, u = k && k.urlFotoDo; if (!u) { toast('Halaman Foto DO lama belum tersedia.', true); return; }
    u += (u.indexOf('?') < 0 ? '?' : '&') + ['kartu=' + encodeURIComponent(k.kartu), 'driver=' + encodeURIComponent(k.driver || ''), 'lambung=' + encodeURIComponent(d.lambung || k.lambung || ''), 'idTrip=' + encodeURIComponent(d.id), 'rute=' + encodeURIComponent(d.rute || '')].join('&');
    ke('kartu'); N.bukaHalaman(u, 'Foto DO ' + d.id).catch(function (e) { toast(e.message, true); });
  }
  N.on('aktif', function () { if (st.layar === 'kartu' && st.kartu) segarkanKartu(); });   /* kembali dari halaman Foto DO lama -> kartu dibaca ulang */
  function kirimFoto() {
    var f = st.foto; if (!f || !f.data || st.layar !== 'foto') return;
    var kb = B.untukKirim(f.putusan.barcode, f.putusan.tulisan);
    if (!f.kir) f.kir = A.buatKiriman('gaspolFotoDo', [{ kartu: st.kartu.kartu, idTrip: f.do.id, foto: f.data, barcode: kb.barcode, sumber: f.putusan.tulisan && kb.sumber === 'MANUAL' ? 'OCR' : kb.sumber }]);
    $('tKirimFoto').disabled = true; muat('Mengirim foto DO…');
    A.panggil(f.kir).then(function (r) {
      muat(false); $('tKirimFoto').disabled = false; var h = r.hasil || {};
      if (h.error) {
        if (h.pakaiFotoLama) { galatModal(h.error, 'Foto DO', function () { fotoLama(f.do); }); return; }
        f.kir = null; galatModal(h.error, h.salahKertas ? 'Salah kertas' : h.kertasDobel ? 'Kertas sudah dipakai' : 'Foto DO ditolak', function () { mulaiFoto(f.do); }); return;
      }
      var d = f.do; d.foto = h.url || 'ada'; d.barcode = h.barcode || ''; d.wajib = h.wajib || []; d.isian = Object.assign({}, h.isian || {}, d.isian || {});
      var sisa = (st.kartu.terbuka || []).filter(function (x) { return !W.lengkapDo(x); }).length;
      pop({ ik: '📸', jd: 'Foto DO ' + d.id + ' tersimpan', sb: d.rute || '', ket: d.wajib.length && !W.lengkapDo(d) ? 'Sekarang isi data DO-nya' : sisa ? 'Masih ' + sisa + ' DO lagi' : '✅ AMAN — semua DO lengkap, silakan Lanjut', kr: '34,197,94', suara: 'sukses', ms: 1200 });
      if (d.wajib.length && !W.lengkapDo(d)) bukaIsian((st.kartu.terbuka || []).indexOf(d), f.putusan.tulisan, true);
      else { antreLapor(d); ke('kartu'); tampilKartu(); }
    }, function (e) {
      muat(false); $('tKirimFoto').disabled = false;
      if (e.jaringan) {   /* TULIS boleh diantre: foto disimpan di tablet, terkirim otomatis */
        Q.tambah(f.kir, { label: 'Foto DO ' + f.do.id, kelompok: f.do.id }).then(function () {
          var d = f.do; d.foto = 'antre'; d.offline = true; if (!f.putusan.tulisan && !f.putusan.barcode.length && (d.wajib || []).indexOf('sjb') < 0) d.wajib = (d.wajib || []).concat(['sjb', 'tonBongkar']);
          if ((d.wajib || []).length) bukaIsian((st.kartu.terbuka || []).indexOf(d), f.putusan.tulisan, false);
          else { antreLapor(d); selesai('Foto disimpan di tablet', 'Tidak ada sinyal. Foto DO ' + d.id + ' terkirim otomatis begitu ada sinyal.', null, 'kartu', 'kuning'); }
        });
        return;
      }
      if (!/^(TOKEN_|DICABUT|PERANGKAT_BEDA|APP_MATI|UPDATE_WAJIB)/.test(e.kode || '')) galatModal(e.message);
    });
  }
  function antreLapor(d) { Q.tambah(A.buatKiriman('kiosLaporDo', [{ kartu: st.kartu.kartu, idTrip: d.id }]), { label: 'Lapor DO ' + d.id, kelompok: d.id }).then(function () { Q.proses().catch(function () {}); }); }

  /* ---------------- foto3-mtb-10des: SITE MTB — 1 DO = 3 FOTO (Form PSU, Tiket Keluar ISP, Tiket Timbang SBL) + baca berlapis ----------------
     Server Input DO MTB: gaspolFotoDo3 (tiap foto, SBL juga dicatat ke FOTO DO lama), gaspolDoMtbKonteks / Cari / Ocr (BACA), gaspolDoMtbIsi (TULIS). */
  var F3_JENIS = ['PSU', 'ISP', 'SBL'];
  var F3_INFO = { PSU: ['Form PSU', 'kode 6 angka kiri atas'], ISP: ['Tiket Keluar ISP', 'ISP-xxxxxx'], SBL: ['Tiket Timbang SBL', 'SBL/xxxxxxx + berat'] };
  var F3_KOLOM = ['sbl', 'tanggal', 'jam', 'lambung', 'driver', 'bruto', 'tara', 'netto', 'isp', 'tglIsp', 'jamIsp', 'psu'];
  function pakaiFoto3() { return !!(K.SITE && K.SITE.KODE === 'MTB') && !(st.ping && st.ping.fitur && st.ping.fitur.fotoDo3 === false); }
  function f3Blob(d) { var p = String(d).split(','), b = atob(p[1] || ''), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }
  function mulaiFoto3(d) {
    var k = st.kartu; Suara.tap();
    if (!st.f3 || st.f3.do.id !== d.id) st.f3 = { do: d, slot: { PSU: '', ISP: '', SBL: d.foto ? 'ok' : '' }, data: {}, aktif: '', foto: '' };   /* foto DO lama (SBL) sudah ada di server */
    $('f3Judul').innerHTML = 'Foto 3 kertas · DO ' + esc(d.id) + (d.lambung ? ' · ' + esc(d.lambung) : '');
    var beda = W.unitDoBeda(d, k); $('f3UnitBeda').hidden = !beda; if (beda) teks('f3UnitBeda', '⚠ ' + W.labelUnitBeda(d, k) + ' ≠ ' + k.lambung + ' — foto kertas DO milik ' + d.lambung);
    ke('foto3'); f3Ke(f3Berikut());
  }
  function f3Berikut() { var f = st.f3; return F3_JENIS.filter(function (j) { return !f.slot[j]; })[0] || ''; }
  function f3Gambar() {
    var f = st.f3; if (!f) return;
    $('f3Slot').innerHTML = F3_JENIS.map(function (j, i) {
      var s = f.slot[j], cl = (j === f.aktif ? 'aktif ' : '') + (s === 'ok' ? 'ok' : s === 'antre' ? 'antre' : '');
      var ket = s === 'ok' ? '✅ tersimpan' : s === 'antre' ? '⏳ tersimpan di tablet, terkirim saat ada sinyal' : j === f.aktif ? '📷 sekarang' : 'belum';
      return '<button data-f3="' + j + '" class="' + cl + '"><span class="no">' + (s ? '✓' : i + 1) + '</span><span class="tk"><b>' + esc(F3_INFO[j][0]) + '</b><small>' + esc(F3_INFO[j][1]) + ' · ' + ket + (s ? ' · ketuk untuk ulang' : '') + '</small></span>' + (f.data[j] ? '<img alt="" src="' + f.data[j] + '">' : '') + '</button>';
    }).join('');
    [].forEach.call($('f3Slot').querySelectorAll('[data-f3]'), function (b) { b.onclick = function () { Suara.tap(); f3Ke(b.dataset.f3); }; });
    var semua = !f3Berikut(); $('f3Akhir').hidden = !(semua && !f.aktif);
    $('tF3Baca').hidden = !Object.keys(f.data).length;
  }
  /** aktifkan slot j (kamera menyala) atau, kalau j kosong, 3 slot beres -> tombol akhir */
  function f3Ke(j) {
    var f = st.f3; f.aktif = j; f.foto = '';
    $('f3Hasil').hidden = true; $('tF3Ulang').hidden = true; $('tF3Simpan').hidden = true;
    $('f3Tombol').hidden = !j; $('tF3Jepret').hidden = false; $('tF3Jepret').disabled = false;
    f3Gambar();
    if (!j) { N.kameraBerhenti(); teks('f3Status', '✅ 3 kertas sudah difoto. Tekan Baca otomatis untuk cek data, atau simpan foto dulu.'); return; }
    teks('f3Status', 'Foto ' + F3_INFO[j][0] + ' (' + F3_INFO[j][1] + '). Kertas rata, terang, penuh di bingkai.');
    setTimeout(function () { if (st.layar !== 'foto3' || f.aktif !== j) return; N.kameraMulai('do', $('kamFoto3')).then(function () {}, function (e) { teks('f3Status', 'Kamera tidak menyala: ' + e.message + ' — pakai tombol 📁 Pakai kamera HP.'); }); }, 60);
  }
  function f3Pratinjau(data) {
    var f = st.f3; f.foto = data; N.kameraBerhenti();
    $('f3Hasil').src = data; $('f3Hasil').hidden = false; $('tF3Jepret').hidden = true; $('tF3Ulang').hidden = false; $('tF3Simpan').hidden = false;
    teks('f3Status', 'Periksa foto ' + F3_INFO[f.aktif][0] + ': tulisan terbaca jelas? Lalu Simpan foto ini.');
  }
  $('tF3Jepret').onclick = function () {
    var b = this; if (b.disabled || !st.f3 || !st.f3.aktif) return; b.disabled = true; teks('f3Status', 'Memotret…');
    N.jepret(K.FOTO.maks, K.FOTO.mutu).then(function (h) { Suara.scan(); f3Pratinjau(h.data); }, function (e) { b.disabled = false; teks('f3Status', e.message + ' — pakai tombol 📁 Pakai kamera HP.'); });
  };
  $('tF3File').onclick = function () { if (!st.f3 || !st.f3.aktif) return; $('f3Input').value = ''; $('f3Input').click(); };
  $('f3Input').onchange = function () {
    var fl = this.files && this.files[0]; if (!fl || !st.f3) return; teks('f3Status', 'Mengecilkan foto…');
    var kecil = window.ScanDoMtb && ScanDoMtb.kecilkan ? ScanDoMtb.kecilkan(fl) : Promise.reject(new Error('Pengolah foto belum termuat.'));
    kecil.then(f3Pratinjau, function (e) { teks('f3Status', e.message); });
  };
  $('tF3Ulang').onclick = function () { if (st.f3) f3Ke(st.f3.aktif); };
  $('tF3Senter').onclick = function () { togolSenter(this); };
  $('tF3Tutup').onclick = function () { f3Selesai(); };
  $('tF3Nanti').onclick = function () { pop({ ik: '📸', jd: 'Foto DO ' + st.f3.do.id + ' tersimpan', sb: 'Data DO diisi nanti', kr: '34,197,94', suara: 'sukses', ms: 1400 }); f3Selesai(); };
  $('tF3Simpan').onclick = function () {
    var f = st.f3, j = f && f.aktif; if (!j || !f.foto) return;
    var kir = A.buatKiriman('gaspolFotoDo3', [{ kartu: st.kartu.kartu, idTrip: f.do.id, jenis: j, foto: f.foto, barcode: [] }]), data = f.foto;
    $('tF3Simpan').disabled = true; muat('Mengirim foto ' + F3_INFO[j][0] + '…');
    A.panggil(kir).then(function (r) {
      muat(false); $('tF3Simpan').disabled = false; var h = r.hasil || {};
      if (h.error) { galatModal(h.error, 'Foto ' + j + ' ditolak', function () { f3Ke(j); }); return; }
      f.data[j] = data; f.slot[j] = 'ok'; if (h.slot) F3_JENIS.forEach(function (x) { if (h.slot[x] && !f.slot[x]) f.slot[x] = 'ok'; });
      if (j === 'SBL') f.do.foto = f.do.foto || 'ada';
      toast('✅ ' + F3_INFO[j][0] + ' tersimpan'); f3Ke(f3Berikut());
    }, function (e) {
      muat(false); $('tF3Simpan').disabled = false;
      if (e.jaringan) { Q.tambah(kir, { label: 'Foto ' + j + ' DO ' + f.do.id, kelompok: f.do.id }).then(function () { f.data[j] = data; f.slot[j] = 'antre'; if (j === 'SBL') { f.do.foto = f.do.foto || 'antre'; f.do.offline = true; } toast('⏳ Tidak ada sinyal — foto ' + j + ' disimpan di tablet'); f3Ke(f3Berikut()); }); return; }
      if (!/^(TOKEN_|DICABUT|PERANGKAT_BEDA|APP_MATI|UPDATE_WAJIB)/.test(e.kode || '')) galatModal(e.message);
    });
  };
  /** keluar dari alur 3 foto: kartu dibaca ulang; DO yang sudah lengkap dilapor seperti alur lama */
  function f3Selesai() {
    var id = st.f3 && st.f3.do.id; N.kameraBerhenti(); st.f3 = null; ke('kartu'); tampilKartu();
    var p = navigator.onLine === false ? null : segarkanKartu();
    if (p && p.then) p.then(function () { var d = ((st.kartu && st.kartu.terbuka) || []).filter(function (x) { return x.id === id; })[0]; if (d && W.lengkapDo(d)) antreLapor(d); }, function () {});
  }

  /* ----- baca berlapis (ScanDoMtb, sama dengan Input DO MTB doSubcon "Baca otomatis") ----- */
  $('tF3Baca').onclick = function () {
    var f = st.f3; if (!f) return; f.membaca = true; f.hasil = null; f.kenal = {}; f.yakinKosong = 0;
    teks('i3Judul', '🔎 Data DO ' + f.do.id); teks('i3Galat', ''); $('i3Pesan').hidden = true; $('i3Tabel').innerHTML = ''; $('tI3Simpan').hidden = true;
    teks('i3Prog', 'Menyiapkan… (±1 menit untuk 3 foto). Boleh tekan "Isi nanti".'); ke('isi3');
    var kon = { unit: [], hariIni: hariIni() };
    function konteks() { return { unit: kon.unit || [], hariIni: kon.hariIni || hariIni(), cariDo: function (j, v) { return (f.kenal || {})[j + '|' + String(v).replace(/\D/g, '').replace(j === 'PSU' ? /^0+/ : /^$/, '')] || null; } }; }
    function prog(t) { if (st.f3 === f && st.layar === 'isi3') teks('i3Prog', t); }
    var ocrServer = function (dataUrl) { return A.panggil('gaspolDoMtbOcr', [dataUrl], { waktu: K.WAKTU.foto, sekali: true }).then(function (r) { return (r.hasil || {}).teks || ''; }); };
    var file = {}; F3_JENIS.forEach(function (j) { if (f.data[j]) file[j] = f3Blob(f.data[j]); });
    if (!window.ScanDoMtb || !ScanDoMtb.bacaTiga) { f3TampilHasil(f, { kolom: {}, ragu: F3_KOLOM.slice(), catatan: ['Pembaca otomatis tidak termuat — ketik dari kertas.'] }); return; }
    A.panggil('gaspolDoMtbKonteks', []).then(function (r) { kon = r.hasil || kon; }, function () {})
      .then(function () { return ScanDoMtb.bacaTiga(file, { kon: konteks(), prog: prog, ocrServer: ocrServer }); })
      .then(function (h) {
        var daftar = [['SBL', h.kolom.sbl], ['PSU', h.kolom.psu], ['ISP', h.kolom.isp]].filter(function (x) { return x[1] && x[1].nilai && !/\?/.test(x[1].nilai); }).map(function (x) { return { jenis: x[0], nilai: x[1].nilai }; });
        prog('Mencocokkan dengan rekap DO…');
        return (daftar.length ? A.panggil('gaspolDoMtbCari', [daftar]).then(function (r) { f.kenal = r.hasil || {}; }, function () {}) : Promise.resolve()).then(function () {
          var per = h.perKertas || {}, u = ScanDoMtb.cocokkan({ SBL: per.SBL && per.SBL.kolom, ISP: per.ISP && per.ISP.kolom, PSU: per.PSU && per.PSU.kolom }, konteks()); u.perKertas = per; return u;
        });
      })
      .then(function (h) { f3TampilHasil(f, h); }, function (e) { f3TampilHasil(f, { kolom: {}, ragu: F3_KOLOM.slice(), catatan: ['Baca otomatis gagal: ' + e.message + ' — ketik dari kertas.'] }); });
  };
  function f3TampilHasil(f, h) {
    f.membaca = false; if (st.f3 !== f) return; f.hasil = h; h.kolom = h.kolom || {}; h.ragu = h.ragu || []; h.catatan = h.catatan || [];
    var d = f.do, kd = st.kartu || {};
    /* lambung & driver diketahui pasti dari trip/kartu kalau kertas tidak terbaca yakin */
    [['lambung', String(d.lambung || kd.lambung || '').replace(/\D/g, '').slice(-4), 'trip ' + d.id], ['driver', kd.driver || '', 'kartu driver']].forEach(function (x) {
      if (x[1] && (!h.kolom[x[0]] || !h.kolom[x[0]].nilai || h.ragu.indexOf(x[0]) > -1)) {
        h.kolom[x[0]] = { nilai: x[1], yakin: 1, sumber: x[2] }; h.ragu = h.ragu.filter(function (k) { return k !== x[0]; });
      }
    });
    teks('i3Prog', h.ragu.length ? '✍️ ' + h.ragu.length + ' kolom KUNING tidak yakin terbaca: ketik dari kertas. Kolom lain cukup dicek.' : '✅ Semua kolom terbaca. Cek sekilas lalu Simpan.');
    var cat = h.catatan.slice(); if (h.kolom.dobel) cat.push('Nomor ini sudah ada di rekap DO (' + h.kolom.dobel.nilai + '): kolom kosong dilengkapi, data lama tidak ditimpa.');
    $('i3Pesan').hidden = !cat.length; $('i3Pesan').innerHTML = cat.map(esc).join('<br>');
    var LB = (window.ScanDoMtb && ScanDoMtb.LABEL) || {};
    $('i3Tabel').innerHTML = F3_KOLOM.map(function (k) {
      var x = h.kolom[k] || {}, ragu = h.ragu.indexOf(k) > -1, tipe = /^(tanggal|tglIsp)$/.test(k) ? 'date' : /^jam/.test(k) ? 'time' : 'text', im = /^(bruto|tara|netto|lambung|psu)$/.test(k) ? ' inputmode="numeric"' : '';
      return '<tr class="' + (ragu ? 'ragu' : '') + '"><td class="lb">' + esc(LB[k] || k) + '<small>' + (x.nilai ? (ragu ? '⚠ ' : '✓ ') + Math.round((x.yakin || 0) * 100) + '% · ' + esc(x.sumber || '') : 'tidak terbaca') + '</small></td>' +
        '<td><input data-k="' + k + '" type="' + tipe + '"' + im + ' class="isian' + (tipe === 'text' ? ' kapital' : '') + '" autocomplete="off" value="' + esc(String(x.nilai || '').replace(/\?/g, '')) + '" placeholder="' + (ragu ? 'ketik dari kertas' : '') + '"></td></tr>';
    }).join('');
    $('tI3Simpan').hidden = false; $('tI3Simpan').disabled = false; Suara.scan();
  }
  $('i3Tabel').addEventListener('focusout', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('kapital')) t.value = t.value.toUpperCase(); });
  $('tI3Nanti').onclick = function () { if (st.f3) st.f3.membaca = false; f3Selesai(); };
  $('tI3Simpan').onclick = function () {
    var f = st.f3; if (!f || !f.hasil) return;
    var isi = {}, manual = [], kosong = [];
    [].forEach.call($('i3Tabel').querySelectorAll('input[data-k]'), function (i) {
      var k = i.dataset.k, v = String(i.value || '').trim().toUpperCase(), x = f.hasil.kolom[k] || {};
      isi[k] = v; if (v && (v !== String(x.nilai || '').toUpperCase() || f.hasil.ragu.indexOf(k) > -1)) manual.push(k); if (!v) kosong.push((ScanDoMtb.LABEL || {})[k] || k);
    });
    if (kosong.length && f.yakinKosong < 1) { f.yakinKosong++; teks('i3Galat', 'Masih kosong: ' + kosong.join(', ') + '. Kalau memang tidak ada di kertas, tekan Simpan sekali lagi.'); Suara.gagal(); return; }
    f.yakinKosong = 0; teks('i3Galat', '');
    var kir = f.kirIsi && JSON.stringify(f.kirIsi.args) === JSON.stringify([{ kartu: st.kartu.kartu, idTrip: f.do.id, isi: isi, manual: manual }]) ? f.kirIsi : (f.kirIsi = A.buatKiriman('gaspolDoMtbIsi', [{ kartu: st.kartu.kartu, idTrip: f.do.id, isi: isi, manual: manual }]));
    $('tI3Simpan').disabled = true; muat('Menyimpan data DO…');
    A.panggil(kir).then(function (r) {
      muat(false); $('tI3Simpan').disabled = false; var h = r.hasil || {};
      if (h.error) { f.kirIsi = null; teks('i3Galat', h.error); Suara.gagal(); return; }
      pop({ ik: '📄', jd: '3 kertas DO tersimpan', sb: 'DO ' + f.do.id + (h.idDo ? ' · ' + h.idDo : ''), ket: h.beda && h.beda.length ? 'Data beda dengan rekap, admin akan cek' : '', kr: '34,197,94', suara: 'sukses', ms: h.beda && h.beda.length ? 3200 : 1800 });
      f3Selesai();
    }, function (e) {
      muat(false); $('tI3Simpan').disabled = false;
      if (e.jaringan) { Q.tambah(kir, { label: 'Data DO ' + f.do.id, kelompok: f.do.id }).then(function () { pop({ ik: '⏳', jd: '3 kertas DO tersimpan di tablet', sb: 'DO ' + f.do.id, ket: 'Terkirim otomatis begitu ada sinyal', kr: '250,204,21', suara: 'sukses', ms: 2200 }); f3Selesai(); }); return; }
      if (!/^(TOKEN_|DICABUT|PERANGKAT_BEDA|APP_MATI|UPDATE_WAJIB)/.test(e.kode || '')) teks('i3Galat', e.message);
    });
  };

  /* ---------------- ISIAN DATA DO (kios.html bukaIsian / simpanIsian: format otomatis + validasi) ---------------- */
  function bukaIsian(i, tulisan, online) {
    var k = st.kartu, t = (k.terbuka || [])[i]; if (!t || !(t.wajib || []).length) return; Suara.tap();
    if (online == null) online = navigator.onLine !== false && !t.offline;
    st.isian = { do: t, ix: i, online: online, kir: null };
    var o = W.isianOcr(tulisan ? 'OCR:' + tulisan : t.barcode, t.isian), isi = o.isi;
    teks('isJudul', '✍️ Isi data DO ' + t.id); var umIs = W.umurHari(t, kartuHari(k));   /* setor-do-trip-terlama-1des: rute badge + umur ambil UJ */
    $('isKet').innerHTML = ruteBadge(t.rute, 1) + ' · ambil UJ ' + esc(W.tglId(t.tglAmbil)) + (umIs > 0 ? ' (' + umIs + ' hari lalu)' : '') + (t.lambung ? ' · unit ' + esc(t.lambung) : '') + (W.unitDoBeda(t, k) ? ' (⚠ ' + esc(W.labelUnitBeda(t, k)) + ', unit sekarang ' + esc(k.lambung) + ')' : '') + ' — lihat kertas DO-nya' + (online ? '' : '. (Tanpa sinyal: tersimpan di tablet, terkirim otomatis.)');
    $('isOcr').hidden = !(o.ocr && (t.wajib.indexOf('sjb') > -1 || t.wajib.indexOf('tonBongkar') > -1));
    $('isKolom').innerHTML = t.wajib.map(function (kk) {
      var j = W.jenisIsian(kk), v = isi[kk] === '' || isi[kk] == null ? '' : (j === 'ton' ? String(isi[kk]).replace('.', ',') : String(isi[kk]));
      var lbl = '<label class="lbl" for="is_' + kk + '">' + esc(W.LABEL_ISI[kk] || kk) + (W.PETUNJUK_ISI[kk] ? ' <span class="petunjuk">— ' + esc(W.PETUNJUK_ISI[kk]) + '</span>' : '') + '</label>';
      if (j === 'room') return '<div class="isiBaris">' + lbl + '<input id="is_' + kk + '" data-j="room" type="hidden" value="' + esc(v) + '"><div class="pilihan" data-room>' + ['UTARA', 'KILI'].map(function (r) { return '<button data-room="' + r + '" class="' + (v === r ? 'pilih' : '') + '">' + r + '</button>'; }).join('') + '</div></div>';
      if (j === 'sjb') { var ms = v.match(/^([UK])(\d*)$/), pf = ms ? ms[1] : '', ag = ms ? ms[2] : v.replace(/\D/g, ''); if (!pf && isi.room) pf = isi.room === 'KILI' ? 'K' : isi.room === 'UTARA' ? 'U' : '';
        return '<div class="isiBaris">' + lbl + '<input id="is_' + kk + '" data-j="sjb" type="hidden" value="' + esc(pf + ag) + '"><div class="sjbBaris"><div class="pilihan sjbPfx">' + ['U', 'K'].map(function (x) { return '<button data-p="' + x + '" class="' + (pf === x ? 'pilih' : '') + '">' + x + '</button>'; }).join('') + '</div><input id="is_sjbAngka" class="isian" inputmode="numeric" autocomplete="off" placeholder="mis. 301018" value="' + esc(ag) + '"></div></div>'; }
      if (j === 'tgl') return '<div class="isiBaris">' + lbl + '<input id="is_' + kk + '" data-j="tgl" class="isian" type="date" min="' + hariIni(-20) + '" max="' + hariIni(1) + '" value="' + esc(v) + '"><div class="pilihan cepat"><button data-k="' + kk + '" data-off="0">Hari ini</button><button data-k="' + kk + '" data-off="-1">Kemarin</button><button data-k="' + kk + '" data-off="-2">2 hari lalu</button></div></div>';
      var ph = { jam: 'HH:MM', kode: 'mis. CE261030193633', ton: 'mis. 52,34' }[j], im = { jam: 'numeric', kode: 'text', ton: 'decimal' }[j];
      return '<div class="isiBaris">' + lbl + '<input id="is_' + kk + '" data-j="' + j + '" class="isian' + (j === 'kode' ? ' kapital' : '') + '" inputmode="' + im + '" autocomplete="off" placeholder="' + ph + '" value="' + esc(v) + '"></div>';
    }).join('');
    var kol = $('isKolom');
    [].forEach.call(kol.querySelectorAll('input[data-j]'), function (inp) {
      var j = inp.dataset.j, f = { jam: W.fmtJam, ton: W.fmtTon, kode: W.fmtKode }[j];
      if (f) inp.addEventListener('input', function () { inp.value = f(inp.value); cekIsi(inp); });
      if (j === 'tgl') { inp.addEventListener('change', function () { cekIsi(inp); }); inp.addEventListener('click', function () { try { inp.showPicker(); } catch (e) {} }); }
      cekIsi(inp);
    });
    [].forEach.call(kol.querySelectorAll('[data-room] button'), function (b) { b.onclick = function () { Suara.tap(); $('is_room').value = b.dataset.room; [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('pilih', x === b); }); if ($('is_noDoManual')) setPfx(b.dataset.room === 'KILI' ? 'K' : 'U', true); teks('isGalat', ''); }; });
    if ($('is_sjbAngka')) {
      $('is_sjbAngka').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 10); gabungSjb(); });
      [].forEach.call(kol.querySelectorAll('.sjbPfx button'), function (b) { b.onclick = function () { Suara.tap(); setPfx(b.dataset.p, false); }; });
      if (!$('is_noDoManual').value.match(/^[UK]/) && $('is_room') && $('is_room').value) setPfx($('is_room').value === 'KILI' ? 'K' : 'U', true); gabungSjb();
    }
    [].forEach.call(kol.querySelectorAll('.cepat button'), function (b) { b.onclick = function () { Suara.tap(); var inp = $('is_' + b.dataset.k); inp.value = hariIni(+b.dataset.off); cekIsi(inp); }; });
    teks('isGalat', ''); ke('isian');
  }
  function cekIsi(inp) { var ok = W.cekIsi(inp.dataset.j, inp.value); inp.classList.toggle('ok', ok); inp.classList.toggle('salah', !ok && inp.dataset.j !== 'tgl' && inp.value.length >= (inp.dataset.j === 'jam' ? 5 : 2)); if (inp.dataset.j === 'sjb' && $('is_sjbAngka')) { $('is_sjbAngka').classList.toggle('ok', ok); $('is_sjbAngka').classList.toggle('salah', !ok && $('is_sjbAngka').value.length >= 3); } return ok; }
  function pfx() { var b = $('isKolom').querySelector('.sjbPfx .pilih'); return b ? b.dataset.p : ''; }
  function gabungSjb() { var h = $('is_noDoManual'); if (!h) return; h.value = pfx() + $('is_sjbAngka').value; cekIsi(h); }
  function setPfx(p, dariRoom) {
    [].forEach.call($('isKolom').querySelectorAll('.sjbPfx button'), function (x) { x.classList.toggle('pilih', x.dataset.p === p); }); gabungSjb(); teks('isGalat', '');
    if (!dariRoom && $('is_room')) { var r = p === 'K' ? 'KILI' : 'UTARA'; $('is_room').value = r; [].forEach.call($('isKolom').querySelectorAll('[data-room] button'), function (x) { x.classList.toggle('pilih', x.dataset.room === r); }); }
  }
  $('tIsianNanti').onclick = function () { ke('kartu'); tampilKartu(); };
  $('tKirimIsian').onclick = function () {
    var s = st.isian, t = s.do, p = { kartu: st.kartu.kartu, idTrip: t.id }, salah = [];
    t.wajib.forEach(function (kk) { var inp = $('is_' + kk); if (!inp || !cekIsi(inp)) salah.push(W.LABEL_ISI[kk] || kk); if (!inp) return; var j = inp.dataset.j; p[kk] = j === 'tgl' ? inp.value : j === 'ton' ? inp.value.replace(',', '.') : inp.value.trim(); });
    if (salah.length) { Suara.gagal(); teks('isGalat', 'Belum benar: ' + salah.join(', ')); return; }
    if (!s.kir || JSON.stringify(s.kir.args) !== JSON.stringify([p])) s.kir = A.buatKiriman('kiosDoIsian', [p]);
    function selesaiIsian(isian, pesan, kuning) {
      t.isian = Object.assign({}, t.isian || {}, isian || {}); var sisa = (st.kartu.terbuka || []).filter(function (x) { return !W.lengkapDo(x); }).length;
      if (kuning) { selesai('Disimpan di tablet', pesan, null, 'kartu', 'kuning'); return; }
      Suara.sukses(); pop({ ik: '✅', jd: pesan, sb: W.ringkasIsian(t), ket: sisa ? 'Masih ' + sisa + ' DO lagi' : 'AMAN — semua DO lengkap, silakan Lanjut', kr: '34,197,94', ms: 2000 }); ke('kartu'); tampilKartu();
    }
    if (!s.online) { Q.tambah(s.kir, { label: 'Data DO ' + t.id, kelompok: t.id }).then(function () { antreLapor(t); selesaiIsian(p, 'Tidak ada sinyal. Foto & data DO ' + t.id + ' terkirim otomatis begitu ada sinyal.', true); }); return; }
    muat('Menyimpan data DO…');
    A.panggil(s.kir).then(function (r) {
      muat(false); var h = r.hasil || {};
      if (h.error) { s.kir = null; Suara.gagal(); return teks('isGalat', h.error); }
      if (h.laporNanti) antreLapor(t);   /* kios.html: lapor DO di belakang, driver tidak menunggu */
      selesaiIsian(h.isian || p, 'Data DO ' + t.id + ' tersimpan' + (h.lapor && h.lapor.ok ? ' & sudah masuk laporan' : ''));
    }, function (e) {
      muat(false);
      if (e.jaringan) { Q.tambah(s.kir, { label: 'Data DO ' + t.id, kelompok: t.id }).then(function () { antreLapor(t); selesaiIsian(p, 'Sinyal putus. Data DO ' + t.id + ' terkirim otomatis.', true); }); return; }
      teks('isGalat', e.message);
    });
  };

  /* ---------------- 6. selesai + cetak ---------------- */
  function selesai(judul, ket, cetakData, lanjut, warna) {
    st.cetak = cetakData || null; teks('slsJudul', judul); teks('slsKet', ket || '');
    var ik = $('slsIkon'); ik.className = 'cekBesar' + (warna ? ' ' + warna : ''); ik.textContent = warna === 'kuning' ? '⏳' : warna === 'merah' ? '✕' : '✓';
    $('tCetak').hidden = !cetakData; $('tCetak').disabled = false; teks('tCetak', cetakData && cetakData.solar ? '🖨️ Cetak voucher solar (printer 80 mm)' : '🖨️ Cetak kwitansi sendiri (printer 80 mm)');
    ke('selesai'); var sisa = Math.round((cetakData ? K.SELESAI_MS * 3 : (lanjut ? 2500 : K.SELESAI_MS)) / 1000);
    function akhir() { clearInterval(st.hitung); if (lanjut === 'kartu' && st.kartu) { ke('kartu'); segarkanKartu(); } else ke('depan'); }
    $('tSlsOk').onclick = akhir; teks('slsHitung', '(' + sisa + ')');
    clearInterval(st.hitung); st.hitung = setInterval(function () { sisa--; teks('slsHitung', '(' + sisa + ')'); if (sisa <= 0) akhir(); }, 1000);
  }
  $('tCetak').onclick = function () { clearInterval(st.hitung); teks('slsHitung', ''); teks('tCetak', '🖨️ Cetak lagi'); if (st.cetak) cetak(st.cetak.id, st.cetak.kartu); };
  function cetak(id, kartu) {
    muat('Menyiapkan cetakan…');
    A.panggil('kiosCetakDriver', [id || '', kartu], { sekali: true }).then(function (r) {
      muat(false); var h = r.hasil || {}; if (h.error) return galatModal(h.error || 'Gagal mengambil data kwitansi', 'Cetak');
      return C.tebalkan(h).then(function () {   /* gaspol-ttd-cetak-27nov: TTD driver ditebalkan dulu */
        var d = C.dokumen(h); if (!d) return galatModal('Tidak ada kwitansi / voucher untuk dicetak.', 'Cetak');
        toast('Di layar cetak pilih printer RawBT / printer 80 mm, kertas 80 mm, skala 100%.' + (h.ttdKet && (h.trips || []).length ? ' ⚠️ Dicetak TANPA tanda tangan driver (' + h.ttdKet + ').' : ''));
        return N.cetak(d.html, 'GASPOL ' + (id || kartu), d.mm).catch(function (e) { galatModal(e.message, 'Cetak'); });
      });
    }, function (e) { muat(false); galatModal(e.jaringan ? 'Cetak butuh sinyal (data kwitansi diambil dari server). ' + e.message : e.message, 'Cetak'); });
  }

  /* ---------------- setelan (PIN pendaftar) ---------------- */
  $('tSetelan').onclick = function () {
    if (st.layar === 'setelan') return;
    if (!st.token) { bukaSetelan(null, null); return; }
    modal('Setelan — khusus Fanza / Reza / Rike', '<div class="pilihan" id="mPend"></div><label class="lbl">PIN 6 angka</label><input id="mPin" class="isian pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><p class="galat" id="mGalat"></p>',
      [{ teks: 'Batal' }, { teks: '⬆ Cek pembaruan', biarkan: true, aksi: function (btn) {   /* v1.2.1: tanpa PIN */
        if (st.server === 'latihan' && !R.keadaan().cekTiruan) { teks('mGalat', 'Mode Latihan: pembaruan tidak diperiksa. App ' + st.info.versionName + '.'); return; }
        btn.disabled = true; teks('mGalat', 'Memeriksa pembaruan…');
        cekVersi(true).then(function (s) {
          btn.disabled = false; if (s.wajib) { tutupModal(); return; }
          if (s.baru) { tutupModal(); bukaPembaruan(); return; }
          teks('mGalat', 'Sudah versi terbaru: GASPOL WHL ' + st.info.versionName + '.');
        }, function () { btn.disabled = false; teks('mGalat', 'Belum bisa memeriksa (tanpa sinyal / server pembaruan tidak terjawab). App tetap bisa dipakai, coba lagi nanti.'); });
      } }, { teks: 'Buka setelan', kelas: 'hijau', biarkan: true, aksi: function (btn) {
        var pend = nilaiPilihan('mPend'), pin = ($('mPin').value || '').trim();
        if (!pend || !/^\d{6}$/.test(pin)) { teks('mGalat', 'Pilih nama & isi PIN 6 angka.'); return; }
        btn.disabled = true; teks('mGalat', 'Memeriksa PIN…');
        A.panggil('gaspolDaftarTablet', [{ pendaftar: pend, pin: pin }], { sekali: true }).then(function (r) {
          btn.disabled = false; var h = r.hasil || {}; if (h.error) { teks('mGalat', h.error); return; }
          tutupModal(); bukaSetelan({ pendaftar: pend, pin: pin }, h);
        }, function (e) { btn.disabled = false; teks('mGalat', e.jaringan ? 'Setelan butuh sinyal (PIN diperiksa server). ' + e.message : e.message); });
      } }]);
    isiPilihan('mPend', K.PENDAFTAR, '');
  };
  function bukaSetelan(admin, data) {
    ke('setelan'); st.admin = admin;
    var i = st.info, k = A.keadaan();
    $('stInfo').innerHTML = [['Kode', st.kode || '-'], ['Nama', st.nama || '-'], ['App', i.versionName + ' (kode ' + i.versionCode + ')'], ['Perangkat', st.perangkat], ['Model', i.model + ' · Android ' + i.android],
      ['Server', st.server === 'latihan' ? 'LATIHAN (tiruan)' : 'Input DO asli'], ['Selisih jam', Math.round(k.selisih / 1000) + ' dtk'], ['Kios', i.kios ? 'terkunci' : 'tidak']].map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('');
    isiPilihan('stServer', ['Asli', 'Latihan'], st.server === 'latihan' ? 'Latihan' : 'Asli', function (x) { gantiServer(x === 'Latihan' ? 'latihan' : 'asli'); });
    $('stTablet').innerHTML = data && data.tablet ? data.tablet.map(function (t) { return '<div class="itemAntre"><span><b>' + esc(t.kode) + '</b> · ' + esc(t.nama) + '<br>' + esc(t.status) + ' · daftar ' + esc(t.didaftarkan || '') + ' oleh ' + esc(t.oleh || '') + (t.terakhir ? ' · terakhir ' + esc(t.terakhir) : '') + '</span></div>'; }).join('') || 'Belum ada.' : 'Buka dengan PIN untuk melihat.';
    $('tCabut').hidden = !admin; isiVersiSetelan(); isiAntreSetelan();
  }
  function isiVersiSetelan() { var s = R.keadaan(), v = s.data || {}; teks('stVersi', 'Terpasang ' + st.info.versionName + ' (' + st.info.versionCode + ')' + (v.versionCode ? ' · terbaru ' + v.versi + ' (' + v.versionCode + ')' + (s.wajib ? ' WAJIB' : '') : ' · versi.json belum terbaca')); $('tUnduhVersi').hidden = !s.baru; }
  function isiAntreSetelan() {
    Q.semua().then(function (a) {
      var n = a.filter(function (x) { return x.status === 'antre'; }).length, g = a.filter(function (x) { return x.status === 'gagal'; });
      teks('stAntre', n + ' menunggu sinyal · ' + g.length + ' gagal');
      $('stAntreDaftar').innerHTML = g.map(function (x) { return '<div class="itemAntre"><span><b>' + esc(x.label) + '</b><br>' + esc(x.pesan) + '</span><button class="btn abu kecil" data-ulang="' + x.id + '">Ulangi</button><button class="btn merah kecil" data-buang="' + x.id + '">Buang</button></div>'; }).join('');
      [].forEach.call($('stAntreDaftar').querySelectorAll('[data-ulang]'), function (b) { b.onclick = function () { Q.ulangiGagal(+b.dataset.ulang).then(function () { Q.proses(); }); }; });
      [].forEach.call($('stAntreDaftar').querySelectorAll('[data-buang]'), function (b) { duaKali(b, function () { Q.hapus(+b.dataset.buang); }); });
    });
  }
  $('tSetelanTutup').onclick = function () { ke(st.token ? 'depan' : 'daftar'); };
  $('tKiosNyala').onclick = function () { N.kios(true).then(function () { st.info.kios = true; toast('Layar dikunci ke GASPOL.'); }, function (e) { toast(e.message, true); }); };
  $('tKiosMati').onclick = function () { N.kios(false).then(function () { st.info.kios = false; toast('Kunci layar dilepas.'); }, function (e) { toast(e.message, true); }); };
  $('tCekVersi').onclick = function () { teks('stVersi', 'Memeriksa…'); cekVersi(true).then(function () { if (st.layar === 'setelan') isiVersiSetelan(); }, function () { isiVersiSetelan(); teks('stVersi', $('stVersi').textContent + ' · belum bisa memeriksa (sinyal?)'); }); };
  $('tUnduhVersi').onclick = function () { bukaPembaruan(); if (st.layar === 'wajib') $('tPerbarui').click(); };
  $('tKirimAntre').onclick = function () { Q.proses().then(function (h) { toast(h === 'jaringan' ? 'Masih tanpa sinyal.' : 'Antrean diproses.'); isiAntreSetelan(); }); };
  $('tBukaLama').onclick = function () { N.bukaLuar((st.ping && st.ping.urlLama) || K.URL_LAMA).catch(function (e) { toast(e.message, true); }); };
  $('tBukaLama2').onclick = function () { N.bukaLuar(this.dataset.url || K.URL_LAMA).catch(function (e) { toast(e.message, true); }); };
  $('tCobaLagiMati').onclick = function () { ping(); };
  $('tDaftarUlang').onclick = function () { ke('daftar'); };
  duaKali($('tCabut'), function () {
    if (!st.admin) return;
    A.panggil('gaspolCabut', [{ kode: st.kode, pendaftar: st.admin.pendaftar, pin: st.admin.pin }], { sekali: true }).then(function (r) {
      var h = r.hasil || {}; if (h.error) return galatModal(h.error);
      hapusToken().then(function () { toast('Tablet ' + st.kode + ' dicabut.'); tampilNamaTablet(); ke('daftar'); });
    }, function (e) { galatModal(e.message); });
  });
  duaKali($('tKeluarApp'), function () { N.keluar(); });
  function gantiServer(s) { if (s === st.server) return; N.simpan.taruh('server', s).then(function () { location.reload(); }); }

  /* ---------------- tombol Back HP ---------------- */
  N.on('kembali', function () {
    if (!$('pop').hidden) { $('pop').hidden = true; return; }
    if (modalTerbuka()) { tutupModal(); return; }
    var l = st.layar;
    if (l === 'kartu' || l === 'selesai') ke('depan');
    else if (l === 'pilih' || l === 'isian') ke('kartu');
    else if (l === 'request' || l === 'perbaikan') ke('pilih');
    else if (l === 'foto') { clearTimeout(tKirimFoto); ke('kartu'); }
    else if (l === 'solar') ke(st.solarKantor ? 'depan' : 'kartu');
    else if (l === 'ttd') ke('rincian');
    else if (l === 'setelan') ke(st.token ? 'depan' : 'daftar');
    else if (l === 'wajib' && !R.keadaan().wajib) $('tNanti').click();
  });
  [].forEach.call(document.querySelectorAll('[data-kembali]'), function (b) { b.onclick = function () { Suara.tap(); ke(b.dataset.kembali); }; });
  N.on('aktif', function () { if (st.layar === 'depan') masukDepan(); Q.proses().catch(function () {}); });

  /* ---------------- mulai ---------------- */
  function acakPerangkat() { var b = new Uint8Array(16); crypto.getRandomValues(b); return 'gsp-' + Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function mulai() {
    return N.info().then(function (info) {
      st.info = info; A.atur({ versi: Number(info.versionCode) || K.KODE }); R.atur({ kode: Number(info.versionCode) || K.KODE });
      return Promise.all(['server', 'perangkat', 'kode', 'nama'].map(N.simpan.ambil));
    }).then(function (v) {
      st.server = v[0] === 'latihan' ? 'latihan' : 'asli'; st.perangkat = v[1] || acakPerangkat(); st.kode = v[2] || ''; st.nama = v[3] || '';
      if (!v[1]) N.simpan.taruh('perangkat', st.perangkat);
      $('pitaLatihan').hidden = st.server !== 'latihan';
      A.atur({ url: K.SERVER[st.server], perangkat: st.perangkat });
      return N.simpan.ambil('token_' + st.server);
    }).then(function (tok) {
      st.token = tok || ''; A.atur({ token: st.token }); tampilNamaTablet(); detak(); setInterval(detak, 1000);
      return R.pulihkan();
    }).then(function (rs) {
      if (rs.wajib) { ke('wajib'); isiWajib(); } else ke(st.token ? 'depan' : 'daftar');
      tampilBaru();
      ping(true); cekVersi(); setInterval(function () { if (st.layar === 'depan' || st.layar === 'daftar' || st.layar === 'mati') ping(true); }, K.PING_MS);
      setInterval(cekVersi, K.CEK_VERSI_MS);
      Q.mulaiOtomatis(20000); Q.proses().catch(function () {});
      if (st.token) A.panggil('gaspolCekToken', [], { sekali: true }).catch(function () {});
    });
  }
  window.GSP_APP = { st: st, ke: ke, bukaKartu: bukaKartu, selesai: selesai, mulaiFoto: mulaiFoto, bukaIsian: bukaIsian };
  mulai().catch(function (e) { document.body.insertAdjacentHTML('beforeend', '<p style="color:#fca5a5;padding:20px">Gagal memulai: ' + esc(e.message) + '</p>'); });
})();
