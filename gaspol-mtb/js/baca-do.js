/* BACA DO LIVE — pola sama dengan GASPOL Scan web (gaspol-cepat-scan-25nov, gaspol.html P1-P14), mesinnya native (ML Kit):
   tulisan di bawah barcode = "B1": 2 karakter + 12 angka waktu sah (yyMMddHHmmss) + kode transportir 4/5/6 angka + berat 1-150 (x.xx).
   1 Des 2026 (foto-do-cepat-ipad-1des P2): hasil baca TULISAN (betulkan) wajib transportir TEPAT 5 angka + berat 2 desimal;
   barcode garis (urai) tetap longgar 5/4/6.
   Keputusan foto otomatis: TULISAN didahulukan (2x sama / sama dengan barcode / bertahan 1,8 dtk), barcode cadangan (tunggu tulisan 1,5 dtk).
   Dipakai juga oleh uji unit di laptop (node), jadi tanpa DOM. */
(function (akar) {
  var KE_ANGKA = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', T: '1', Z: '2', S: '5', B: '8', G: '6', A: '4', E: '6' };
  function urai(t) {
    var s = String(t || '').toUpperCase().replace(/[^A-Z0-9.]/g, ''), m = null;
    [5, 4, 6].some(function (n) {
      var x = s.match(new RegExp('^([A-Z][A-Z0-9](\\d{12}))(\\d{' + n + '})(\\d{1,3}\\.\\d{1,3})$')); if (!x) return false;
      var w = x[2].match(/../g).map(Number), d = new Date(2000 + w[0], w[1] - 1, w[2], w[3], w[4], w[5]);
      if (!(d.getMonth() === w[1] - 1 && d.getDate() === w[2] && w[3] < 24 && w[4] < 60 && w[5] < 60)) return false;
      var b = parseFloat(x[4]); if (!(b >= 1 && b <= 150)) return false;
      m = x[0]; return true;
    });
    return m;
  }
  /** tulisan OCR mentah (boleh ada huruf salah baca O/0, I/1, S/5 ...) -> B1 sah atau "" */
  function betulkan(t) {
    t = String(t || '').toUpperCase().replace(/[^A-Z0-9.]/g, '');
    for (var i = 0; i + 21 <= t.length; i++) {
      var awal = t.slice(i, i + 2), sisa = t.slice(i + 2); if (!/^[A-Z]/.test(awal)) continue;
      var angka = sisa.replace(/\./g, '|').replace(/[A-Z]/g, function (ch) { return KE_ANGKA[ch] || ch; }).replace(/\|/g, '.'), calon = [], m;
      [5].forEach(function (n) { /* foto-do-cepat-ipad-1des P2 (kasus 1 Des: 99999 59.08 terbaca 9999 9.59): TULISAN wajib transportir 5 angka + berat 2 desimal */
        if ((m = angka.match(new RegExp('^(\\d{12})(\\d{' + n + '})(\\d{1,3}\\.\\d{2})(?![0-9])')))) calon.push(awal + m[1] + m[2] + m[3]);
        if ((m = angka.replace(/\./g, '').match(new RegExp('^(\\d{12})(\\d{' + n + '})(\\d{3,5})')))) calon.push(awal + m[1] + m[2] + m[3].slice(0, -2) + '.' + m[3].slice(-2));
      });
      for (var k = 0; k < calon.length; k++) { var k5 = /^[A-Z][A-Z0-9]\d{17}(\d{1,3}\.\d{2})$/.exec(calon[k]); if (k5 && +k5[1] >= 1 && +k5[1] <= 150 && urai(calon[k])) return calon[k]; } /* foto-do-cepat-ipad-1des P2 */
    }
    return '';
  }
  /** pecah B1 sah -> {sjb, transportir, berat, huruf}; urutan panjang kode transportir 5,4,6 sama dengan urai() (jangan rakus) */
  function pecah(t) {
    var s = urai(t); if (!s) return null;
    for (var i = 0, nn = [5, 4, 6]; i < nn.length; i++) {
      var x = s.match(new RegExp('^([A-Z][A-Z0-9]\\d{12})(\\d{' + nn[i] + '})(\\d{1,3}\\.\\d{1,3})$')), b = x ? parseFloat(x[3]) : 0;
      if (x && b >= 1 && b <= 150) return { sjb: x[1], transportir: x[2], berat: b, huruf: /^[A-Z]{2}/.test(x[1]) ? 2 : 1 };
    }
    return null;
  }
  function rapi(t) { var p = pecah(t); return p ? p.sjb + ' · ' + p.transportir + ' · ' + String(p.berat).replace('.', ',') + ' t' : String(t || ''); }
  /** jenis kertas dari No. SJB: 2 huruf depan = BSR-107 & PORT - ALR (Jeti Port HA…/HB…), 1 huruf = 107-PORT (sama dengan cek SALAH KERTAS server)
      gaspol-apk-alr-4des: ikut Kios.gs gaspol-alr-tanpa-jam-bongkar-4des (ruteAlr_ = /PORT\s*-\s*ALR/i); rute lain tidak berubah */
  function ruteAlr(rute) { return /PORT\s*-\s*ALR/i.test(String(rute || '')); }
  function cocokRute(sjb, rute) {
    var R = String(rute || '').toUpperCase(), harus = /BSR/.test(R) || ruteAlr(R) ? 2 : /PORT/.test(R) ? 1 : 0; if (!harus || !sjb) return true;
    var h = (String(sjb).toUpperCase().match(/^[A-Z]+/) || [''])[0].length; return harus === 2 ? h >= 2 : h === 1;
  }

  /** Pembaca live: masukkan hasil native {barcode[], baris[], blok[]} berulang; keputusan() -> null | {sumber, tulisan, barcode[]} */
  function Pembaca(jam) {
    this.jam = jam || function () { return Date.now(); };
    this.setel();
  }
  Pembaca.prototype.setel = function () { this.b1 = ''; this.b1n = 0; this.b1T = 0; this.bc = []; this.bcB1 = ''; this.bcSjb = ''; this.bcT = 0; this.t0 = this.jam(); this.adaOcr = true; };
  Pembaca.prototype.masuk = function (r) {
    var self = this, kini = this.jam();
    (r.barcode || []).forEach(function (raw) {
      var t = String(raw || '').trim(); if (!t) return;
      if (self.bc.indexOf(t) < 0 && self.bc.length < 8) self.bc.push(t);
      var b = urai(t);
      if (b && !self.bcB1) { self.bcB1 = b; self.bcT = self.bcT || kini; }
      else if (!b && /^[A-Z][A-Z0-9]\d{12}/.test(t.toUpperCase().replace(/\s+/g, '')) && !self.bcSjb) { self.bcSjb = t; self.bcT = self.bcT || kini; }
    });
    var calon = (r.baris || []).concat((r.blok || []).map(function (x) { return String(x).replace(/\s+/g, ''); }));
    for (var i = 0; i < calon.length; i++) {
      var d = betulkan(calon[i]);
      if (d) { if (d === this.b1) this.b1n++; else { this.b1 = d; this.b1n = 1; this.b1T = kini; } break; }
    }
    return this.keputusan();
  };
  Pembaca.prototype.keputusan = function () {
    var kini = this.jam();
    var okT = this.b1 && (this.b1n >= 2 || this.b1 === this.bcB1 || kini - this.b1T > 1800);
    var okB = !this.b1 && (this.bcB1 || this.bcSjb) && kini - this.bcT > (this.adaOcr ? 1500 : 300);
    if (!okT && !okB) return null;
    return { sumber: okT ? 'OCR' : 'MLKIT', tulisan: okT ? this.b1 : '', barcode: this.bc.slice() };
  };
  Pembaca.prototype.status = function () {
    if (this.b1) return '📖 Terbaca: ' + rapi(this.b1) + (this.b1n < 2 && this.b1 !== this.bcB1 ? ' — tahan sebentar, memastikan…' : '');
    if (this.bcB1 || this.bcSjb) return '▮▮ Barcode terbaca — tahan, membaca tulisan di bawahnya…';
    if (this.jam() - this.t0 > 9000) return 'Belum terbaca: dekatkan sampai tulisan angka di bawah barcode jelas & tidak silau — atau tekan JEPRET';
    return '🔎 Stiker barcode + tulisan angka di bawahnya masuk kotak, tahan tegak — terbaca otomatis';
  };

  /** daftar "barcode" untuk gaspolFotoDo (kontrak 5.3): barcode asli + "SUMBER:TULISAN=BARCODE" / "OCR:<tulisan>"; maks 8 */
  function untukKirim(bc, tulisan) {
    var out = (bc || []).map(function (x) { return String(x).trim(); }).filter(String).slice(0, 8), sumber = out.length ? 'MLKIT' : 'MANUAL';
    if (tulisan) {
      var sama = out.some(function (x) { return urai(x) === tulisan || String(x).toUpperCase().replace(/\s+/g, '') === tulisan; });
      if (sama) { if (out.length < 8) out.push('SUMBER:TULISAN=BARCODE'); }
      else { out = out.slice(0, 7); out.push('OCR:' + tulisan); sumber = out.length > 1 ? 'MLKIT' : 'OCR'; }
    }
    return { barcode: out, sumber: sumber };
  }

  akar.GSP_BACA_DO = { urai: urai, betulkan: betulkan, rapi: rapi, pecah: pecah, cocokRute: cocokRute, ruteAlr: ruteAlr, Pembaca: Pembaca, untukKirim: untukKirim };
  if (typeof module !== 'undefined' && module.exports) module.exports = akar.GSP_BACA_DO;
})(typeof window !== 'undefined' ? window : globalThis);
