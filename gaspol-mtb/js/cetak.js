/* Cetak kwitansi / voucher solar 80 mm oleh driver — Tahap 1 = CARA SEKARANG: dialog cetak Android (pilih RawBT / printer 80 mm).
   Isi lembar disalin dari kios.html (lembarDrv80, 6 Nov 2026) supaya cetakan sama persis. Data dari kiosCetakDriver (BACA, online).
   Tahap 1b (printer Bluetooth langsung) BELUM. */
window.GSP_CETAK = (function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { n = Math.round(Number(n) || 0); return 'Rp ' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  var CSS = '.lbr{width:72mm;margin:0 auto;padding:1mm 0 3mm;box-sizing:border-box;font:bold 10pt/1.3 Arial,Helvetica,sans-serif;color:#000;background:#fff;text-align:left;page-break-after:always;break-after:page;break-inside:avoid}.lbr:last-child{page-break-after:auto;break-after:auto}' +
    '.kop{text-align:center;border-bottom:.5mm solid #000;padding-bottom:1mm;margin-bottom:1.5mm}.kop b{display:block;font-size:11.5pt}.kop small{display:block;font-size:7pt;letter-spacing:.12em}' +
    '.jdl{text-align:center;margin-bottom:1.5mm}.jdl h2{margin:0;font-size:13pt;color:#000}.nomor{display:inline-block;margin-top:1mm;border:.4mm solid #000;padding:.6mm 2.5mm;font:bold 11pt "Courier New",Courier,monospace}' +
    '.dcap{border:.5mm dashed #000;text-align:center;padding:1mm;margin:1mm 0;font-size:9pt;letter-spacing:.03em}.dcap small{display:block;font-size:7pt;font-weight:normal;letter-spacing:0}' +
    '.besar{border:.8mm double #000;text-align:center;padding:1.5mm 1mm;margin:1.5mm 0}.besar b{display:block;font-size:19pt;line-height:1.05}.besar span{display:block;font-size:7.5pt;letter-spacing:.08em;margin-top:.8mm}' +
    'table{width:100%;border-collapse:collapse;font-size:9.5pt}td{padding:.5mm 0;vertical-align:top;color:#000;word-break:break-word}td:first-child{width:25%;font-weight:normal;padding-right:1mm}' +
    '.ttd{display:flex;justify-content:space-between;align-items:flex-end;margin-top:3mm;font-size:8.5pt;text-align:center}.ttd div{width:48%}.ttd img{height:14mm;max-width:100%;display:block;margin:0 auto;filter:grayscale(1) contrast(4)}' +
    '.stempel{display:inline-block;border:.4mm solid #000;font:bold 7pt Arial,Helvetica,sans-serif;padding:.8mm 1.2mm;margin:1mm auto;line-height:1.25}.stempel small{display:block;font-size:6.5pt;font-weight:normal}';
  function ruteDrv(T) { var g = []; T.forEach(function (t) { var k = String(t.rute || '').trim() + (t.jalur ? ' · ' + t.jalur : ''), a = g[g.length - 1]; if (a && a.k === k) a.n++; else g.push({ k: k, n: 1 }); }); return g.map(function (x) { return x.k + ' × ' + x.n + ' rit'; }).join(' + '); }
  function bayarDrv(r) {
    var T = r.trips || [], tot = 0, sol = 0, ket = '';
    T.forEach(function (x) { tot += Number(x.uangJalan) || 0; sol += Number(x.solar) || 0; ket += (x.keterangan || '') + ' ; '; });
    var tUj = 0, tSol = 0;
    (ket.match(/UJ Rp [\d.]+ dari retur/g) || []).forEach(function (m) { tUj += Number(m.replace(/\D/g, '')) || 0; });
    (ket.match(/solar [\d.,]+ L dari retur/g) || []).forEach(function (m) { tSol += Number(m.match(/solar ([\d.,]+)/)[1].replace(',', '.')) || 0; });
    var dt = (String((r.req || {}).tf || '').match(/diterima Rp ([\d.]+)/) || [])[1], diterima = dt ? Number(dt.replace(/\./g, '')) : tot - tUj;
    var vL = 0, ada = false;
    T.forEach(function (x) { String(x.literVoucher == null ? '' : x.literVoucher).split(/\s*\+\s*/).forEach(function (v) { var n = Number(String(v).replace(',', '.')); if (v !== '' && !isNaN(n)) { vL += n; ada = true; } }); });
    if (!ada) vL = sol - tSol;
    return { tot: tot, tUj: tUj, potong: Math.max(0, tot - tUj - diterima), diterima: diterima, tSol: Math.round(tSol * 100) / 100, vL: Math.round(vL * 100) / 100 };
  }
  function lembar(r) {
    var q = r.req || {}, T = r.trips || [], t = T[0] || {}, B = bayarDrv(r), n = T.length, adm = String(q.admin || r.admin || 'admin');
    var ttd = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(String(q.ttd || '')) ? '<img src="' + esc(q.ttd) + '" alt="" style="object-fit:contain">' : '<div style="width:100%;height:12mm;white-space:nowrap;font-weight:bold">( ' + esc(r.ttdKet || 'BELUM TTD') + ' )</div>';   /* gaspol-ttd-cetak-27nov */
    function tbl(a) { return '<table>' + a.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>: ' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>'; }
    var tgl = String(t.tglAmbil || '').split('-').reverse().join('/') + (t.shiftAmbil ? ' · ' + t.shiftAmbil : ''), unit = (t.lambung || '') + (t.nopol ? ' · ' + t.nopol : ''), ids = T.map(function (x) { return x.id; }).join(', '), rute = ruteDrv(T);
    var vcrs = T.map(function (x) { return x.voucher; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    var kop = '<div class="kop"><b>PT. WHALE HOLDER LOGISTIC</b><small>COAL HAULING · MINING LOGISTICS</small></div>';
    var tanda = '<div class="dcap">DICETAK DRIVER · ' + esc(r.dicetak || '') + '<small>' + (r.hanyaSolar ? 'voucher solar saja · ' : '') + 'dicetak sendiri dari app GASPOL</small></div>';
    var ttdBox = '<div class="ttd"><div>Admin<br><span class="stempel">DISETUJUI<small>' + esc(adm) + (q.waktuAdmin ? ' · ' + esc(String(q.waktuAdmin).slice(0, 16)) : '') + '</small></span><br>' + esc(adm) + '</div><div>Driver' + ttd + esc(t.driver || '') + '</div></div>';
    var h = r.hanyaSolar ? '' : ('<div class="lbr">' + kop + '<div class="jdl"><h2>KWITANSI UANG JALAN</h2><span class="nomor">' + esc(t.kwitansi || '-') + '</span></div>' + tanda +
      '<div class="besar"><b>' + esc(rp(B.diterima)) + '</b><span>' + (B.diterima !== B.tot ? 'DITERIMA DRIVER · TOTAL UJ ' + esc(rp(B.tot)) : 'UANG JALAN' + (n > 1 ? ' · ' + n + ' RIT' : '')) + '</span></div>' +
      tbl([['Tanggal', tgl], ['Trip', ids], ['Driver', t.driver || ''], ['Unit', unit], ['Rute', rute]].concat(B.tUj ? [['Saldo retur', '- ' + rp(B.tUj)]] : []).concat(B.potong ? [['Potong kasbon', '- ' + rp(B.potong)]] : []).concat([['Solar', B.vL + ' L · ' + (vcrs.join(', ') || '-')], ['Request', q.id || '']])) + ttdBox + '</div>');
    if (vcrs.length || B.vL > 0) h += '<div class="lbr">' + kop + '<div class="jdl"><h2>VOUCHER SOLAR</h2><span class="nomor">' + esc(vcrs.join(', ') || '-') + '</span></div>' + tanda +
      '<div class="besar"><b>' + esc(String(B.vL).replace('.', ',')) + ' LITER</b><span>JUMLAH SOLAR' + (B.tSol ? ' · +' + B.tSol + ' L SALDO DI TANGKI' : (n > 1 ? ' · ' + n + ' RIT' : '')) + '</span></div>' +
      tbl([['Tanggal', tgl], ['Driver', t.driver || ''], ['Unit', unit], [r.hanyaSolar ? 'Jenis' : 'Rute', r.hanyaSolar ? (t.rute || '') : rute]].concat(r.hanyaSolar ? [] : [['Trip', ids]]).concat([['Request', q.id || '']])) + ttdBox + '</div>';
    return h;
  }
  /** tinggi kertas (mm) diukur dari lembar yang dirender tersembunyi, sama dengan kios.html */
  function ukurMm(isi) {
    var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;background:#fff';
    d.innerHTML = '<style>' + CSS.replace(/(^|\})([^{@]+)\{/g, function (m, a, sel) { return a + sel.split(',').map(function (x) { return '#ukurCetak ' + x; }).join(',') + '{'; }) + '</style><div id="ukurCetak">' + isi + '</div>';
    document.body.appendChild(d); var mm = 0;
    [].slice.call(d.querySelectorAll('.lbr')).forEach(function (a) { mm = Math.max(mm, Math.ceil(a.getBoundingClientRect().height * 25.4 / 96) + 6); });
    d.parentNode.removeChild(d); return Math.max(60, Math.min(mm || 200, 600));
  }
  function dokumen(r) {
    var isi = lembar(r); if (!isi) return null;
    var mm = ukurMm(isi);
    return { html: '<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:80mm ' + mm + 'mm;margin:0}html,body{margin:0;background:#fff}' + CSS + '</style></head><body>' + isi + '</body></html>', mm: mm };
  }
  /* gaspol-ttd-cetak-27nov (sama dengan kios.html V364 ttdTebal_): TTD dipotong ke coretannya, dibesarkan memenuhi kotak 720x240,
     garis ditebalkan, jadi hitam-putih murni supaya terbaca di printer 80 mm. TTD APK tersimpan potret 480x595 -> dipotong dulu.
     Data TTD tersimpan TIDAK diubah (hanya salinan untuk lembar cetak). cb({ada:true,url}) | cb({ada:false,ket}) */
  function ttdTebal(src, cb) {
    var beres = false, tm = 0; function jadi(o) { if (beres) return; beres = true; clearTimeout(tm); cb(o); }
    if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(String(src || ''))) { jadi({ ada: false, ket: 'BELUM TTD' }); return; }
    var im = new Image(); tm = setTimeout(function () { jadi({ ada: true, url: src, asli: true }); }, 3000);
    im.onerror = function () { jadi({ ada: false, ket: 'TTD TIDAK TERBACA' }); };
    im.onload = function () {
      var hasil;
      try {
        var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0);
        var d = x.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0, i, px, py;
        for (py = 0; py < h; py++) for (px = 0; px < w; px++) { i = (py * w + px) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 140) { n++; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } }
        if (n < 25) hasil = { ada: false, ket: 'TTD KOSONG' };
        else {
          var W = 720, H = 240, M = 14, bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = Math.min((W - 2 * M) / bw, (H - 2 * M) / bh, 4), dw = bw * s, dh = bh * s;
          var t = document.createElement('canvas'); t.width = W; t.height = H; var tg = t.getContext('2d'); tg.fillStyle = '#fff'; tg.fillRect(0, 0, W, H); tg.drawImage(c, x0, y0, bw, bh, (W - dw) / 2, (H - dh) / 2, dw, dh);
          var o = document.createElement('canvas'); o.width = W; o.height = H; var g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
          var rr = Math.max(0, Math.min(5, Math.round((10 - 3 * s) / 2))), a, b;
          g.globalCompositeOperation = 'multiply'; for (a = -rr; a <= rr; a++) for (b = -rr; b <= rr; b++) if (a * a + b * b <= rr * rr + 1) g.drawImage(t, a, b);
          g.globalCompositeOperation = 'source-over';
          var id = g.getImageData(0, 0, W, H), e = id.data, v; for (i = 0; i < e.length; i += 4) { v = (e[i] * 0.3 + e[i + 1] * 0.59 + e[i + 2] * 0.11) < 170 ? 0 : 255; e[i] = e[i + 1] = e[i + 2] = v; e[i + 3] = 255; } g.putImageData(id, 0, 0);
          hasil = { ada: true, url: o.toDataURL('image/png'), skala: s, tebal: rr, tinta: n };
        }
      } catch (err) { hasil = { ada: true, url: src, asli: true }; }
      jadi(hasil);
    };
    im.src = src;
  }
  /** sebelum dokumen(r): tebalkan TTD di salinan r.req (Promise, tidak pernah gagal) */
  function tebalkan(r) {
    return new Promise(function (ok) {
      if (!r) { ok(r); return; } if (!r.req) r.req = {};
      try { ttdTebal(r.req.ttd, function (o) { r.req.ttd = o.ada ? o.url : ''; r.ttdKet = o.ada ? '' : o.ket; ok(r); }); } catch (e) { ok(r); }
    });
  }
  return { lembar: lembar, bayar: bayarDrv, dokumen: dokumen, rp: rp, esc: esc, ttdTebal: ttdTebal, tebalkan: tebalkan };
})();
