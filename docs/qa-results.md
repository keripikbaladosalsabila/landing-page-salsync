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
kembali bergerak sesudah drag/swipe. Hasil ini merupakan verifikasi migrasi
awal; suite terbaru setelah perbaikan preview HP dicatat di bagian akhir.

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

## Perbaikan setelah review preview di HP

Screenshot pengguna memperlihatkan keping Hero bergeser ke baris SALSABILA.
Kode semula menempatkan gambar pada `top: 50vh`, sedangkan tween mengurangi
`window.innerHeight / 2`. Di browser HP dengan bilah alamat terbuka, kedua
ukuran tersebut dapat berbeda. Perilaku viewport ini dijelaskan dalam
[dokumentasi Chrome](https://developer.chrome.com/blog/url-bar-resizing/).

Reproduksi lokal mensimulasikan selisih tinggi viewport 64px pada Chrome
headless (yang tidak memiliki bilah alamat Android). Sebelum diperbaiki,
pusat keping meleset **32,38px** pada sumbu Y. Ini merupakan simulasi terkontrol,
bukan klaim pengujian langsung pada HP pengguna atau URL Vercel.

Perbaikan memakai origin `#main` untuk semua koordinat, mengukur posisi huruf
O langsung untuk Hero mobile, mengamati perubahan ukuran artwork, dan
memulihkan posisi setelah refresh ketika halaman berada di atas. State awal
dan akhir tween mobile dibuat eksplisit agar resize/scroll balik tetap stabil.
Override background navbar mobile dihapus; navbar tetap transparan saat tampil.

Dua tes regresi khusus mobile lolos:

- Selisih tinggi viewport 64px, 0px, dan 88px: pusat keping tetap pada O,
  dengan toleransi <1px.
- Ukuran 360×690, 360×780, 390×844, 412×915, 430×932, dan 390×1100,
  termasuk resize dan scroll ke produk lalu kembali: alignment tetap benar.

Smoke test dan screenshot 360×690 menunjukkan selisih X sekitar 0,006px,
selisih Y 0px, background navbar `rgba(0, 0, 0, 0)` saat terlihat, dan tidak
ada pageerror. Preview tersimpan di `.qa/mobile-hero-fixed.png` serta
`.qa/mobile-navbar-transparent.png` dan diperiksa secara visual.

Verifikasi akhir setelah perbaikan: `npm run build` berhasil dan
`npm run test:e2e` menghasilkan **20 passed** pada desktop, tablet, dan mobile.
Ini mencakup 18 skenario migrasi serta dua regresi mobile baru. Arsip statis
diperbarui; SHA-256 seluruh 121 file di dalamnya cocok dengan `dist/` terbaru.
Tidak dilakukan deployment ke Vercel atau hosting lain.

## Review shadow foto dan icon header (sebelum klarifikasi favicon)

- Seluruh 12 elemen foto/kemasan/keping memiliki shadow pada desktop 1440×900,
  tablet 834×1112, dan mobile 390×844. Shadow mobile yang sebelumnya dimatikan
  sudah diaktifkan kembali dengan ukuran lebih ringan.
- Foto beserta wrapper produksi dan semua logo/ikon tidak memiliki shadow.
- Header memakai `public/images/icon.png` (882×882), tampil pada lebar
  50px desktop, 40px tablet, dan 36px mobile; background tetap transparan.
- `npm run build` berhasil. Smoke test Chrome memverifikasi style, pemuatan
  icon, visibilitas header, tidak ada horizontal overflow, dan tidak ada error
  JavaScript/console pada ketiga viewport. Screenshot mobile diperiksa visual.
- Arsip `salsabila-static.zip` diperbarui dari `dist/` terbaru. Tidak ada
  deployment langsung. Suite 20 tes sebelumnya tidak diulang untuk perubahan
  CSS/logo ini; verifikasi yang dilakukan adalah build dan smoke test terarah.

## Klarifikasi icon pada tab browser

`icon.png` dimaksudkan untuk favicon pada tab browser. Referensi `rel="icon"`
di BaseLayout diperbarui ke `/images/icon.png`. Logo dan ukuran navbar
dikembalikan ke versi logo lengkap Salsabila. Shadow foto dan transparansi
navbar dari perubahan sebelumnya tetap diterapkan.

## Penyegaran tekstur, warna, dan dekorasi bahan

Permintaan visual baru sudah diterapkan pada source Astro:

- Tekstur kertas 4% pada produksi/Top Picks dan 2,5% pada kolase, dirender
  sebagai tile PNG 240×240 berukuran 11.902 byte. SVG sumber tetap lokal;
  tidak ada filter noise runtime atau gambar dari situs referensi yang disalin.
- Background “Gurih dan Renyah” full-bleed `#593720`, heading/paragraf `#F4E3D7`.
  Tinggi mobile 390×844 menjadi 752,92px dari 929,92px, dengan gap foto/paragraf 24px.
- Dua gambar bahan dari pengguna disalin byte-identik ke `public/images/`,
  diberi aria-hidden dan pointer-events none, serta ditempatkan di tepi produksi.
- Navbar tetap transparan. Logo tampil terang hanya ketika melewati section
  cokelat, lalu kembali ke warna asli pada section krem.

`npm run build` berhasil. Smoke test Chrome pada 390×844, 1440×900, dan
1920×1080 memuat semua gambar, memeriksa background/tekstur dan overflow,
serta tidak menemukan error JavaScript/console. Screenshot mobile dan desktop
untuk produksi, highlights, kolase, dan produk diperiksa; screenshot layar lebar
memastikan background cokelat menutup seluruh lebar viewport.

Run suite penuh awal menghasilkan 18 passed dan dua kegagalan perbandingan
posisi keping (desktop/produksi dan mobile/highlights). Section mobile yang
dipadatkan menyebabkan tween masuk/keluar bertumpuk; start transisi diperbaiki
agar tujuan section sebelumnya tercapai terlebih dahulu. Tekstur vektor juga
dirender menjadi tile PNG yang lebih ringan. Setelah build ulang, run terarah
`npm run test:e2e -- --grep 'scroll choreography|mobile Hero'` menghasilkan
**5 passed**: perbandingan lintasan dan tema navbar pada ketiga viewport,
serta dua regresi viewport/resize HP. Toleransi geometri tidak dilonggarkan;
offset section berikutnya disesuaikan hanya sebesar pemadatan yang disetujui.

Screenshot akhir tersedia di `.qa/mobile-section3-astro.png`,
`.qa/desktop-section3-astro.png`, serta screenshot section lain dengan pola nama
yang sama. Arsip statis diperbarui dari build terbaru; tidak ada deployment.
