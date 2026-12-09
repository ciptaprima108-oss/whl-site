/* simpan-site.js — APK WHL multi-site (pisah-simpan-pwa-9des, Andro).
 * MASALAH (9 Des, iPhone Reza): PWA multi-site (ciptaprima108-oss.github.io/whl-site/app/) satu ORIGIN dengan PWA WHL App lama
 * (folder lain di domain github.io yang sama). localStorage dipakai bersama per origin -> sesi WHL App SERVO (kunci whlV2Sesi, tanpa
 * tanda site) terbaca app multi-site saat site MTB aktif: hak menu, cache ringkasan, banner, kuis dsb. milik SERVO ikut tampil di MTB.
 * PERBAIKAN: di browser / PWA, semua kunci localStorage app ini diberi awalan "whlsite:" (WHL App lama tidak melihatnya, dan sebaliknya).
 * Di APK (https://localhost tanpa port / capacitor://localhost) origin sudah milik app sendiri -> tidak diubah.
 * WAJIB dimuat PALING AWAL di setiap halaman (sebelum skrip lain menyentuh localStorage).
 */
(function () {
  'use strict';
  try {
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !location.port) return; /* APK: origin sendiri */
    var LS = window.localStorage; if (!LS || window.WHL_SIMPAN_AWALAN) return;
    var P = 'whlsite:', SP = Storage.prototype;
    var g = SP.getItem, s = SP.setItem, r = SP.removeItem, k = SP.key, c = SP.clear;
    var dLen = Object.getOwnPropertyDescriptor(SP, 'length');
    var bebas = function (x) { return /^whlUji/.test(x); }; /* kunci uji lokal (uji/*.mjs) tetap polos */
    var pk = function (x) { x = String(x); return bebas(x) ? x : P + x; };
    var milik = function (st) { var L = [], n = dLen.get.call(st); for (var i = 0; i < n; i++) { var x = k.call(st, i); if (x != null && x.indexOf(P) === 0) L.push(x.slice(P.length)); } return L; };
    SP.getItem = function (x) { return this === LS ? g.call(this, pk(x)) : g.apply(this, arguments); };
    SP.setItem = function (x, v) { return this === LS ? s.call(this, pk(x), v) : s.apply(this, arguments); };
    SP.removeItem = function (x) { return this === LS ? r.call(this, pk(x)) : r.apply(this, arguments); };
    SP.key = function (i) { if (this !== LS) return k.apply(this, arguments); var L = milik(this); return i >= 0 && i < L.length ? L[i] : null; };
    SP.clear = function () { if (this !== LS) return c.apply(this, arguments); var self = this; milik(this).forEach(function (x) { r.call(self, P + x); }); };
    if (dLen && dLen.configurable) Object.defineProperty(SP, 'length', { configurable: true, enumerable: dLen.enumerable, get: function () { return this === LS ? milik(this).length : dLen.get.call(this); } });
    window.WHL_SIMPAN_AWALAN = P;
    /* bersihkan sisa lama: kunci khusus multi-site yang dulu tertulis TANPA awalan (bukan milik WHL App lama) */
    ['whlSiteAktif', 'whlSitesJson', 'whlSitesJsonT', 'whlSiteSaya', 'whlKios', 'whlSiteSesi', 'whlSiteDash'].forEach(function (x) { try { r.call(LS, x); } catch (e) { /* */ } });
    /* sesi bertanda site (ditulis app multi-site sebelum perbaikan ini) di kunci polos -> buang, supaya WHL App lama tidak memakai sesi MTB */
    try { var sp = JSON.parse(g.call(LS, 'whlV2Sesi') || 'null'); if (sp && sp.site) r.call(LS, 'whlV2Sesi'); } catch (e2) { /* */ }
  } catch (e) { /* mode privat dsb: biarkan */ }
})();
