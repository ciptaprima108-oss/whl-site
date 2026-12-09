/* Tanda tangan jari. Hasil: data URL PNG kecil (1 warna di latar putih) <= GSP_KONFIG.TTD_MAKS karakter (kontrak kiosTtd 45.000). */
window.GSP_TTD = (function () {
  function Pad(kanvas) {
    this.c = kanvas; this.garis = []; this.aktif = null; var self = this;
    function titik(e) { var r = self.c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    kanvas.addEventListener('pointerdown', function (e) { e.preventDefault(); kanvas.setPointerCapture(e.pointerId); self.aktif = [titik(e)]; self.garis.push(self.aktif); self.gambar(); });
    kanvas.addEventListener('pointermove', function (e) { if (!self.aktif) return; e.preventDefault(); self.aktif.push(titik(e)); self.gambar(); });
    function selesai() { self.aktif = null; if (self.saatUbah) self.saatUbah(); }
    kanvas.addEventListener('pointerup', selesai); kanvas.addEventListener('pointercancel', selesai);
    window.addEventListener('resize', function () { self.ukur(); });
    this.ukur();
  }
  Pad.prototype.ukur = function () { var r = this.c.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width) return; this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d); this.gambar(); };
  Pad.prototype.lukis = function (ctx, w, h, tebal, latar) {
    ctx.fillStyle = latar; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#000'; ctx.lineWidth = tebal; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    this.garis.forEach(function (g) {
      ctx.beginPath(); ctx.moveTo(g[0][0] * w, g[0][1] * h);
      if (g.length === 1) ctx.lineTo(g[0][0] * w + 0.5, g[0][1] * h + 0.5);
      for (var i = 1; i < g.length; i++) ctx.lineTo(g[i][0] * w, g[i][1] * h);
      ctx.stroke();
    });
  };
  Pad.prototype.gambar = function () { var x = this.c.getContext('2d'); this.lukis(x, this.c.width, this.c.height, Math.max(3, this.c.width / 160), '#fff'); };
  Pad.prototype.hapus = function () { this.garis = []; this.gambar(); if (this.saatUbah) this.saatUbah(); };
  Pad.prototype.kosong = function () { return !this.garis.length || this.panjang() < 0.15; };
  Pad.prototype.panjang = function () { var p = 0; this.garis.forEach(function (g) { for (var i = 1; i < g.length; i++) p += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); }); return p; };
  /** ekspor kecil: lebar 480 -> 360 -> 280 px PNG, cadangan JPEG */
  Pad.prototype.ekspor = function (maks) {
    maks = maks || window.GSP_KONFIG.TTD_MAKS; var rasio = this.c.height / Math.max(1, this.c.width) || 0.5, o = document.createElement('canvas'), self = this, hasil = '';
    [480, 400, 320, 260].some(function (w) {
      o.width = w; o.height = Math.round(w * rasio); self.lukis(o.getContext('2d'), o.width, o.height, Math.max(2.5, w / 130), '#fff');
      hasil = o.toDataURL('image/png'); if (hasil.length <= maks) return true;
      hasil = o.toDataURL('image/jpeg', 0.6); return hasil.length <= maks;
    });
    return hasil.length <= maks ? hasil : '';
  };
  return { Pad: Pad };
})();
