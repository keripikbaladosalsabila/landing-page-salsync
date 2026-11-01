# Hasil QA migrasi — 1 November 2026

Pengujian dilakukan di workspace Windows dengan Node 24.15.0, npm 11.12.1,
Astro 7.4.4, Playwright 1.64.1, dan Google Chrome headless yang terpasang.
Ini adalah pengujian browser nyata dengan viewport/emulasi perangkat;
bukan pengujian pada perangkat fisik atau Safari/Firefox.

## Build dan development

- `npm install`: berhasil; audit saat instalasi melaporkan 0 vulnerability.
- `npm run dev -- --host 127.0.0.1 --port 4322`: berhasil.
  Browser menerima HTTP 200, title benar, lima section, Lenis aktif,
  dan tidak ada error console/pageerror pada smoke test development.
- `npm run build`: berhasil, output static, satu halaman `/index.html`.
- `npm run preview`: digunakan sebagai server production selama tes browser.
- `dist/` berisi `index.html`, `_astro/`, `images/`, `fonts/`,
  `robots.txt`, dan `sitemap.xml`; tidak ada server adapter/runtime server.

## Browser: 18 skenario utama lolos

Run mobile: **6 passed**. Run desktop + tablet: **12 passed**.
Setelah penyempurnaan jeda fokus keyboard dan resume mouse/touch, production
build terakhir diuji ulang untuk konten/aset, carousel, dan reduced motion di
ketiga viewport: **9 passed**, termasuk wheel horizontal dan autoplay yang
kembali bergerak sesudah drag/swipe. Laporan HTML terakhir berisi run 9 tes ini.

| Skenario | Desktop 1440×900 | Tablet 834×1112 | Mobile 390×844 |
| --- | --- | --- | --- |
| Konten, aset, font, metadata dan tautan | Lolos | Lolos | Lolos |
| Geometri section dan choreography keripik dibanding vanilla | Lolos | Lolos | Lolos |
| Carousel otomatis, keyboard, input pengguna dan Buy Now | Lolos | Lolos | Lolos |
| Reduced motion dan pergantian preferensi saat halaman terbuka | Lolos | Lolos | Lolos |
| Resize lintas mobile/tablet/desktop lalu kembali ke Hero | Lolos | Lolos | Lolos |
| Konten dan navigasi tanpa JavaScript | Lolos | Lolos | Lolos |

Input pengguna mencakup mouse drag pada desktop/tablet dan touch swipe yang
dikirim melalui Chrome DevTools Protocol pada emulasi mobile.

Perbandingan otomatis membuka halaman vanilla yang tidak diubah di port 4320
dan production build di port 4321 dengan GSAP/Lenis versi identik.
Diukur pada Hero, produksi, highlights, kolase, produk, lalu kembali ke Hero:
geometri delapan elemen/layout dengan toleransi <2px, bounding box keripik
<3px dan opacity <0,03. Semua assertion tersebut lolos. Horizontal overflow
tidak terdeteksi di checkpoint maupun resize yang diuji.

Screenshot desktop/tablet/mobile untuk kelima section di `.qa/` juga dihasilkan.
Hero desktop/mobile, highlights tablet/mobile, Top Picks desktop dan kolase
mobile diperiksa secara visual. Ini bukan klaim kesamaan setiap piksel:
autoplay carousel dan karakter entrance acak memang berubah terhadap waktu.

Semua gambar pada halaman berhasil di-decode, kedua font lokal terdeteksi,
sitemap/robots menerima HTTP 200, dan tidak ditemukan error JavaScript,
error console maupun warning target GSAP tidak ditemukan pada skenario sukses.

## Regresi yang ditemukan dan diperbaiki

Refresh tambahan setiap gambar lazy selesai dimuat membuat nilai awal tween
mobile berubah, sehingga keripik tertinggal di kolase saat kembali ke Hero.
Refresh tersebut dihapus: ukuran gambar sudah dicadangkan oleh atribut dimensi
dan CSS, sedangkan refresh setelah font siap, window load, dan resize tetap ada.
Perbandingan enam checkpoint mobile kemudian lolos, termasuk scroll kembali.

Jeda aksesibilitas carousel membedakan fokus keyboard dari input mouse/touch agar
autoplay tetap melanjutkan gerakan setelah timer drag/swipe sebagaimana
versi asli. Suite juga memeriksa wheel horizontal dan resume setelah interaksi.

## Integritas dan hasil hosting

- SHA-256 `index.html`, `main.js`, dan `style.css` di root sama dengan saat audit
  sebelum migrasi. Perubahan lokal yang sebelumnya ada tetap dipertahankan.
- Seluruh **116 file aset**, total **29.670.890 byte**, dibandingkan byte per byte
  dengan salinan `public/`: identik, termasuk gambar, font, lisensi, dan video.
- `salsabila-static.zip` dibuat dari isi `dist/`, dengan `index.html` langsung
  di akar arsip; bukan di subfolder dist. Arsip tidak menyertakan source, test,
  node_modules, atau aplikasi ERP.
- SHA-256 seluruh **121 file** di dalam arsip akhir cocok dengan file `dist/`.
- Tidak ada deployment, perubahan DNS, atau akses hosting yang dilakukan.

## Batas pengujian dan konfigurasi tersisa

- Hostinger aktual, domain production, perangkat fisik, Safari, Firefox dan
  back-forward cache lintas browser belum diuji.
- Akun Facebook/Instagram belum tersedia; ikon tetap ditampilkan dengan
  konfigurasi `url: null`, tanpa URL rekaan.
- Empat foto lifestyle sekitar 4 MB/file dipertahankan tanpa kompresi ulang.
  Pemuatan di bawah fold memakai lazy loading.
- Source vanilla di root sengaja dipertahankan sebagai backup/pembanding;
  hanya isi `dist/` atau arsip statis yang perlu diunggah.
