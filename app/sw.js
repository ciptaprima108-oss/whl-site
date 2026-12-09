/* Service worker WHL multi-site (app web iPhone). Dibuat alat/buat-pwa-ios.mjs — jangan diedit tangan.
 * Menyimpan CANGKANG app saja (HTML/CSS/JS/ikon di folder ini). TIDAK PERNAH menyentuh panggilan ke server lain:
 * jawaban API (script.google.com), sites.json (di luar folder app/), GASPOL, dan semua POST lewat langsung tanpa disimpan.
 *  - index.html / navigasi: jaringan dulu (maks 1,2 dtk kalau salinan ada, 3,5 dtk kalau belum); gagal -> salinan di HP.
 *  - berkas ber-?v=<sidik isi>: salinan HP dulu (instan); rilis baru hanya mengunduh berkas yang isinya berubah.
 * pwa-ios-whlsite-9des: nama cache "whlsite-berkas-*" supaya tidak bentrok dengan PWA WHL App lama di domain github.io yang sama.
 */
const VERSI = '2c958e7af4', CACHE = 'whlsite-berkas-1', APPV = '1.0.2';
const SIDIK = {"./":"","absen.html":"","api.js":"cb344ad3","app.js":"38f1728a","asisten.js":"4b0f587a","banner.js":"5bbabd3a","biometrik.js":"5307ab76","bpjs.js":"4906b9d4","database-visual.js":"fe95fd20","database.js":"000a8f26","dokumen.js":"fe360fcb","driver.js":"f8d18967","ekspor.js":"e2b51811","forum-konfig.js":"a10f85da","forum.js":"b541e128","gaji.js":"94616b30","galat.html":"","gaya-absen.css":"cc27a6d6","gaya.css":"0ed79a7e","hazard.js":"da5dd5c5","hrd.js":"62787b87","hub.js":"f07980db","idcard-cetak.js":"a81d7d89","idcard.js":"72a20a52","ikon.js":"7e3b09ba","ilus3d.js":"19a67d77","img/idcard-belakang.jpg":"c49c573f","img/idcard-cetak-belakang.png":"47548934","img/idcard-cetak-depan.png":"70c38dc5","img/idcard-depan.jpg":"34bbb1b7","img/logo-hadiah.jpg":"99748f98","img/logo-whl-biru.png":"db71b18a","img/logo-whl-hitam.png":"21f2133a","img/logo-whl.png":"21090ae8","index.html":"","izin.js":"3f8d6c5d","jalan.js":"52381b17","karyawan.js":"ceeb81c0","kasbon.js":"acf1d9d6","katalog.js":"1306a776","kegiatan.css":"45bdc125","kegiatan.js":"11b6e809","kelola-user.js":"1254c75d","kimper-sementara.js":"900d089a","kirim-aman.js":"a50f4060","konfig.js":"1dbc5657","ksn-wajib.js":"3db6936e","kuesioner-driver.js":"712ea286","kuesioner.js":"4085f07c","kuis-staf.js":"948fff8c","kuis.js":"82dc57d6","laba.js":"085a068d","laporan-direksi.js":"ffd4591d","laptop.css":"7655004e","laptop.js":"62a0d2f0","layar.js":"9a078aac","lembur.js":"316fa5e3","lemburfoto.js":"b7777733","lembursendiri.js":"f681b74e","lemburtim.js":"d006b1e2","lib/firebase/firebase-app-compat.js":"561b8f30","lib/firebase/firebase-auth-compat.js":"1e37575a","lib/firebase/firebase-firestore-compat.js":"b7429dfd","lib/firebase/firebase-messaging-compat.js":"0bc50d63","lib/firebase/firebase-storage-compat.js":"d6628c81","lib/karyawan-ekspor.js":"18f1d387","lib/karyawan-master.js":"190065ba","lib/kop-whl-jpg.js":"8243bfd1","lib/lembur-ekspor.js":"0cf13316","lib/qr-whl.js":"de6c4a99","muat-nanti.js":"be7b2e1b","nota-edit.js":"1aacde63","nota.js":"d1039096","online.js":"71ce6b47","p2h.js":"5bd4b9f7","pantau.js":"72fbdce4","pasang.js":"00c224c0","peringkat.js":"4d4ff612","poin-staf.js":"ad339950","poin.js":"45b09132","poskontrol-ban.js":"b2835518","poskontrol-banrevisi.js":"77bd6a76","poskontrol-kws.js":"3a2cab4b","poskontrol-setara.js":"1230ec43","poskontrol.js":"2f82613e","rasa.js":"1d5ffa47","roster.js":"c34a6358","sidik-karyawan.js":"1f4b8c84","simpan-site.js":"27982fcc","site-beku.js":"7b4f9b88","site.js":"4593f195","sites-bawaan.js":"3960db3c","skema-rute.js":"bb9a3478","suara/whl_kuis.mp3":"28709782","suara/whl_pengumuman.mp3":"1d6b1289","suara/whl_pesan.mp3":"cfad48ab","suara/whl_tiket.mp3":"1b4aced4","tema-whl.css":"041db8a0","tiruan.js":"df2538da","ultah.js":"987a2c7f","zoom-foto.js":"b3bbf3ca","ikon/ikon-192.png":"4cc8a33d","ikon/ikon-512.png":"c8d48938","ikon/ikon-maskable-512.png":"67a83713","ikon/apple-touch-icon.png":"90d649f4","manifest.webmanifest":"a4ac1a72"};
/* WEB PUSH (iPhone iOS 16.4+ HANYA dari Layar Utama): Firebase Cloud Messaging. Pesan ber-"notification" ditampilkan otomatis oleh pustaka Firebase. */
try {
  importScripts('lib/firebase/firebase-app-compat.js', 'lib/firebase/firebase-messaging-compat.js');
  firebase.initializeApp({"apiKey":"AIzaSyB3Q5O6vnQcQfbpNNIbpWgJveXZO_NaSxw","authDomain":"whl-app-27862.firebaseapp.com","projectId":"whl-app-27862","storageBucket":"whl-app-27862.firebasestorage.app","messagingSenderId":"767196688829","appId":"1:767196688829:web:81f7db8ae4304250e1a2d4"});
  firebase.messaging();
} catch (e) { /* tanpa web push, cangkang app tetap jalan */ }
const DASAR = new URL('./', self.location).pathname, DAFTAR = new URL('./__daftar-sw__', self.location).href;
function kunci(p) { const h = SIDIK[p]; return new URL(p + (h ? '?v=' + h : ''), self.location).href; }
async function cocok(r, h) {
  if (!h) return true;
  try { const d = await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()); return Array.from(new Uint8Array(d).slice(0, 4)).map((x) => x.toString(16).padStart(2, '0')).join('') === h; } catch (e) { return false; }
}
async function ambilSimpan(c, p) {
  const k = kunci(p), h = SIDIK[p];
  if (h && await c.match(k)) return 'ada';
  for (let i = 0; i < 2; i++) {
    try { const r = await fetch(k, { cache: h ? 'default' : 'no-store' }); if (r.ok && await cocok(r, h)) { await c.put(k, r); return 'unduh'; } } catch (e) { /* coba sekali lagi */ }
  }
  return 'gagal';
}
self.addEventListener('install', (e) => { e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(Object.keys(SIDIK).map((p) => ambilSimpan(c, p)));
  await self.skipWaiting();
})()); });
self.addEventListener('activate', (e) => { e.waitUntil((async () => {
  const nama = await caches.keys();
  await Promise.all(nama.filter((n) => n.startsWith('whlsite-berkas-') && n !== CACHE).map((n) => caches.delete(n))); /* cache PWA WHL App lama (whl-berkas-*) TIDAK disentuh */
  const c = await caches.open(CACHE), kini = Object.keys(SIDIK).map(kunci); let lalu = [];
  try { const r = await c.match(DAFTAR); if (r) lalu = await r.json(); } catch (x) { lalu = []; }
  const simpan = new Set(kini.concat(Array.isArray(lalu) ? lalu : []).concat([DAFTAR]));
  for (const q of await c.keys()) if (!simpan.has(q.url)) await c.delete(q);
  await c.put(DAFTAR, new Response(JSON.stringify(kini), { headers: { 'Content-Type': 'application/json' } }));
  await self.clients.claim();
})()); });
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(DASAR)) return; // bukan cangkang app: jangan ikut campur
  let p = u.pathname.slice(DASAR.length); try { p = decodeURIComponent(p); } catch (x) { /* biarkan */ } p = p || './';
  const v = u.searchParams.get('v'), halaman = q.mode === 'navigate' || p === './' || p.endsWith('.html');
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (!halaman) {
      const h = SIDIK[p];
      if (h !== undefined && (!v || v === h)) {
        const k = kunci(p), ada = await c.match(k); if (ada) return ada;
        try { const r = await fetch(k); if (r.ok && await cocok(r, h)) await c.put(k, r.clone()); return r; }
        catch (x) { const lama = await c.match(q, { ignoreSearch: true }); if (lama) return lama; throw x; }
      }
      const sidik = !!(v && /^[0-9a-f]{8}$/.test(v)), ada2 = sidik ? await c.match(q) : null; if (ada2) return ada2;
      try { const r = await fetch(q); if (r.ok && sidik && await cocok(r, v)) await c.put(q, r.clone()); return r; }
      catch (x) { const lama = await c.match(q, { ignoreSearch: true }); if (lama) return lama; throw x; }
    }
    const kH = new URL(p, self.location).href, punya = await c.match(kH);
    try {
      const batas = new Promise((_, tolak) => setTimeout(() => tolak(new Error('lama')), punya ? 1200 : 3500));
      const r = await Promise.race([fetch(q, { cache: 'no-store' }), batas]);
      if (r && r.ok) await c.put(kH, r.clone());
      return r;
    } catch (x) {
      const ada = punya || (q.mode === 'navigate' ? (await c.match(kunci('index.html')) || await c.match(kunci('./'))) : null);
      if (ada) return ada;
      throw x;
    }
  })());
});
