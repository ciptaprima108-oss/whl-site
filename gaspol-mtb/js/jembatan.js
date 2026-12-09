/* Jembatan ke native (Capacitor plugin "Gaspol" + Preferences). Di browser biasa (uji di laptop) ada cadangan:
   localStorage, kamera getUserMedia + BarcodeDetector, cetak window.print. */
window.GSP_NATIVE = (function () {
  var C = window.Capacitor, asli = !!(C && C.isNativePlatform && C.isNativePlatform());
  var P = asli ? C.Plugins.Gaspol : null, PREF = asli ? C.Plugins.Preferences : null;
  var dengar = {};
  function pancar(nama, data) { (dengar[nama] || []).forEach(function (f) { try { f(data); } catch (e) { console.error(e); } }); }
  if (P) ['qr', 'bacaDo', 'kameraGalat', 'kembali', 'pembaruan', 'aktif'].forEach(function (n) { P.addListener(n, function (d) { pancar(n, d); }); });

  /* ---------- penyimpanan kecil (token, kode, perangkat, setelan) ---------- */
  var simpan = {
    ambil: function (k) {
      if (PREF) return PREF.get({ key: k }).then(function (r) { return r && r.value != null ? r.value : null; });
      try { return Promise.resolve(localStorage.getItem('gsp_' + k)); } catch (e) { return Promise.resolve(null); }
    },
    taruh: function (k, v) {
      if (PREF) return PREF.set({ key: k, value: String(v) });
      try { localStorage.setItem('gsp_' + k, String(v)); } catch (e) {} return Promise.resolve();
    },
    buang: function (k) {
      if (PREF) return PREF.remove({ key: k });
      try { localStorage.removeItem('gsp_' + k); } catch (e) {} return Promise.resolve();
    }
  };

  /* ---------- kamera cadangan di browser (uji laptop) ---------- */
  var web = { video: null, stream: null, mode: 'qr', loop: null, bd: null, el: null };
  function webMulai(o) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Kamera tidak tersedia di browser ini.'));
    web.mode = o.mode; web.el = o.el;
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }).then(function (s) {
      web.stream = s; var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = s;
      v.className = 'videoWeb'; if (o.el) o.el.insertBefore(v, o.el.firstChild); web.video = v;   /* bingkai & foto hasil di jendela tetap */
      try { if ('BarcodeDetector' in window) web.bd = new window.BarcodeDetector(); } catch (e) { web.bd = null; }
      clearInterval(web.loop);
      web.loop = setInterval(function () {
        if (!web.bd || !v.videoWidth) return;
        web.bd.detect(v).then(function (h) {
          if (!h.length) return;
          if (web.mode === 'qr') pancar('qr', { teks: h[0].rawValue, format: 'qr' });
          else pancar('bacaDo', { barcode: h.map(function (x) { return x.rawValue; }), baris: [], blok: [] });
        }).catch(function () {});
      }, 250);
    });
  }
  function webBerhenti() { clearInterval(web.loop); if (web.stream) web.stream.getTracks().forEach(function (t) { t.stop(); }); web.stream = null; if (web.video && web.video.parentNode) web.video.parentNode.removeChild(web.video); web.video = null; }
  function webJepret(maks, mutu) {
    var v = web.video; if (!v || !v.videoWidth) return Promise.reject(new Error('Kamera belum menyala.'));
    var s = Math.min(1, maks / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    return Promise.resolve({ data: c.toDataURL('image/jpeg', mutu / 100), lebar: c.width, tinggi: c.height });
  }

  function kotak(el) {
    var r = el.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    return { x: Math.round(r.left * d), y: Math.round(r.top * d), lebar: Math.round(r.width * d), tinggi: Math.round(r.height * d) };
  }

  return {
    asli: asli,
    simpan: simpan,
    on: function (nama, f) { (dengar[nama] = dengar[nama] || []).push(f); },
    pancar: pancar,
    info: function () {
      if (P) return P.info();
      return Promise.resolve({ versionCode: window.GSP_KONFIG.KODE, versionName: window.GSP_KONFIG.VERSI + '-web', paket: 'web', model: navigator.userAgent.slice(0, 60), android: '-', kios: false });
    },
    /* el = elemen jendela kamera (transparan); native: kamera diletakkan tepat di bawahnya */
    kameraMulai: function (mode, el) {
      document.documentElement.classList.add('kameraHidup');
      if (P) return P.kameraMulai(Object.assign({ mode: mode }, kotak(el)));
      return webMulai({ mode: mode, el: el });
    },
    kameraAtur: function (mode, el) {
      if (P) return P.kameraAtur(Object.assign({ mode: mode }, el ? kotak(el) : {}));
      web.mode = mode; if (el && web.video && web.video.parentNode !== el) el.insertBefore(web.video, el.firstChild);
      return Promise.resolve();
    },
    kameraBerhenti: function () {
      document.documentElement.classList.remove('kameraHidup');
      if (P) return P.kameraBerhenti();
      webBerhenti(); return Promise.resolve();
    },
    jepret: function (maks, mutu) { return P ? P.kameraJepret({ maks: maks, mutu: mutu }) : webJepret(maks, mutu); },
    senter: function (nyala) { return P ? P.senter({ nyala: !!nyala }) : Promise.resolve(); },
    kios: function (nyala) { return P ? P.kios({ nyala: !!nyala }) : Promise.resolve(); },
    keluar: function () { return P ? P.keluarApp() : Promise.resolve(); },
    bukaHalaman: function (url, judul) { if (P) return P.bukaHalaman({ url: url, judul: judul || '' }); window.open(url, '_blank'); return Promise.resolve(); },
    bukaLuar: function (url) { if (P) return P.bukaLuar({ url: url }); window.open(url, '_blank'); return Promise.resolve(); },
    cetak: function (html, judul, mm) { if (P) return P.cetak({ html: html, judul: judul || 'GASPOL', mm: mm || 200 }); return Promise.reject(new Error('Cetak hanya di tablet.')); },
    /* v1.2: QR dari foto kartu (cadangan) -> ML Kit native; di browser: BarcodeDetector kalau ada */
    pindaiGambar: function (dataUrl) {
      if (P) return P.pindaiGambar({ img: dataUrl }).then(function (r) { return (r.h || []).map(function (b) { return b.v; }); });
      if (!('BarcodeDetector' in window)) return Promise.resolve([]);
      return new Promise(function (ok) { var im = new Image(); im.onload = function () { new window.BarcodeDetector().detect(im).then(function (h) { ok(h.map(function (x) { return x.rawValue; })); }, function () { ok([]); }); }; im.onerror = function () { ok([]); }; im.src = dataUrl; });
    },
    ucap: function (t) { if (P) return P.ucap({ teks: t }).catch(function () {}); try { if (window.speechSynthesis) { var u = new SpeechSynthesisUtterance(t); u.lang = 'id-ID'; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) {} return Promise.resolve(); },
    unduhPembaruan: function (url, sha) { return P ? P.unduhPembaruan({ url: url, sha256: sha }) : Promise.reject(new Error('Pembaruan hanya di tablet.')); }
  };
})();
