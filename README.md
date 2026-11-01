# Keripik Balado Salsabila

Landing page Astro SSG untuk <https://kripikbaladosalsabila.com>. Migrasi
mempertahankan lima section, desain CSS, animasi GSAP dan smooth scrolling Lenis
dari working tree vanilla. Tidak ada backend, SSR, adapter, framework UI,
checkout, maupun perubahan aplikasi ERP SalSync.

## Menjalankan lokal

Gunakan Node.js **≥22.23.4** dan npm **≥9.6.5**. Environment migrasi memakai
Node 24.15.0 dan npm 11.12.1.

```sh
npm ci
npm run dev
```

Buka alamat localhost yang ditampilkan Astro (default port 4321).
Entry point aktif adalah `src/pages/index.astro`.

```sh
npm run build
npm run preview
```

`build` menghasilkan `dist/`; `preview` melayani hasil statis tersebut.
Node.js hanya diperlukan saat development/build/preview di komputer lokal,
bukan saat pengunjung mengakses hasil upload di shared hosting.

## Struktur dan pemeliharaan

```text
public/
  images/                 seluruh gambar/video asli, URL tetap
  fonts/                  seluruh font dan lisensi asli
  robots.txt
  sitemap.xml
src/
  components/
    Navbar.astro
    Hero.astro
    ProductionProcess.astro
    ProductHighlights.astro
    Gallery.astro
    TopPicks.astro
    Footer.astro
  layouts/BaseLayout.astro
  pages/index.astro
  scripts/
    gsap.js               registrasi ScrollTrigger dan SplitText
    main.js               inisialisasi sekali, font readiness, cleanup/HMR/BFCache
    animations.js         entrance, reveal, choreography keripik dan matchMedia
    smoothScroll.js       Lenis dan integrasi ticker/ScrollTrigger
    carousel.js           autoplay, drag, touch, wheel dan keyboard
  styles/
    global.css            CSS asli, tetap global untuk selector lintas komponen
    animations.css        focus, reduced motion dan fallback tanpa JS
  data/
    products.js           tiga kartu produk asli dan formatter harga
    production.js         enam tahapan produksi dan dimensi gambar
    socials.js            konfigurasi URL akun sosial
docs/
  migration-audit.md       pemetaan source, selector, event dan animasi asli
  original-source-hashes.json
  qa-results.md           hasil pemeriksaan yang benar-benar dijalankan
tests/
  landing.spec.js
  mobile-layout.spec.js    regresi posisi keping pada ukuran/viewport HP
  original-server.mjs      server referensi vanilla, hanya untuk QA lokal
astro.config.mjs
playwright.config.js
package.json
package-lock.json
```

Source asli `index.html`, `main.js`, `style.css`, `images/`, dan `fonts/` di root
**tetap utuh** untuk backup dan pembandingan. File-file itu bukan entry point
Astro dan tidak diunggah ke hosting. Edit versi baru di `src/` dan `public/`.
116 aset di `public/` disalin byte-identik; gambar/font lama yang tidak sedang
dirender juga dipertahankan sesuai cakupan migrasi.

Dependensi produksi: **Astro 7.4.4**, **GSAP 3.13.0** (termasuk ScrollTrigger
dan SplitText), **Lenis 1.3.20**. Versi GSAP dan Lenis sama dengan CDN semula.
Dependensi pengujian: **@playwright/test 1.64.1**. Semua versi dikunci melalui
package-lock.json; JavaScript halaman dibundel lokal tanpa CDN.

Pertahankan ID `#headphone`, `#hero-o`, `#section1`–`#section5`,
`#pulse-slot`, serta class yang digunakan script ketika mengedit markup.
Gambar di bawah fold lazy; gambar Hero eager dan keripik diberi prioritas tinggi.
Dimensi intrinsik dan aspect ratio CSS mencegah layout shift tanpa perlu
refresh ScrollTrigger setiap gambar lazy selesai dimuat.
Koordinat keping relatif ke `#main`; posisi awal mobile mengikuti huruf O
pada BALADO agar tetap tepat saat tinggi bilah browser HP berubah.
Navbar menggunakan latar transparan pada semua ukuran layar.
Favicon pada tab browser memakai `/images/icon.png`; navbar memakai logo lengkap Salsabila.
Seluruh foto/kemasan menggunakan shadow, termasuk mobile; foto produksi
dan semua logo/ikon dikecualikan. Foto persegi memakai `box-shadow`, sedangkan
kemasan dan keping transparan memakai `drop-shadow` mengikuti bentuk gambar.

Penyegaran visual yang disetujui setelah migrasi:

- Proses Produksi dan Top Picks memakai tekstur kertas 4%; kolase memakai 2,5%.
  Tile statis `public/images/paper-texture.png` sekitar 12 KB, bersumber dari
  SVG lokal di `src/assets/paper-texture.svg`, tanpa filter noise saat scroll.
- “Gurih dan Renyah” memakai cokelat brand `#593720` dan teks krem `#F4E3D7`.
  Jarak judul/foto/paragraf dan tinggi section mobile mengikuti konten.
- Dua dekorasi di tepi produksi memakai `irisan-singkong.png` dan
  `irisan-cabe.png`. Keduanya dekoratif, tidak dapat diklik, dan tidak
  menambahkan shadow pada bagian produksi.
- Navbar tetap transparan; logo tampil terang saat melewati section cokelat.
  Transisi mobile memperhitungkan section yang lebih pendek dari viewport.

## Pengujian browser

Jalankan setelah build, dengan Google Chrome terpasang:

```sh
npm run build
npm run test:e2e
```

Playwright menjalankan server preview di **4321** dan server vanilla di **4320**
secara otomatis. Tutup server lokal lain pada kedua port agar versi yang diuji
tidak tertukar. Jika tidak memakai Chrome, ubah `use.channel` di konfigurasi
Playwright dan siapkan browser yang sesuai.

Pengujian mencakup desktop 1440×900, tablet 834×1112, dan mobile 390×844:
konten/aset/font/metadata, enam titik scroll dibanding source asli, carousel
autoplay/keyboard/drag/touch, anchor Buy Now, reduced motion yang berubah saat
halaman terbuka, resize lintas breakpoint, dan fallback tanpa JavaScript.
Regresi mobile juga menguji layar 360×690 sampai 390×1100 dan simulasi
perbedaan tinggi viewport ketika bilah browser tampil/sembunyi. Tes ini
dijalankan hanya pada project mobile.
Dependensi CDN halaman referensi dilayani dari npm dengan versi identik;
source referensi tidak diubah. Ini menjaga perbandingan bebas gangguan CDN.

Laporan HTML ada di `playwright-report/`, artefak kegagalan di `test-results/`,
dan screenshot pembanding ada di `.qa/`. Ketiganya diabaikan Git dan tidak
masuk hasil build. Buka laporan dengan `npx playwright show-report`.

## Konfigurasi yang belum tersedia

- URL Facebook/Instagram: isi `url` di `src/data/socials.js` setelah akun resmi
  diverifikasi. Nilai `null` mempertahankan ikon dengan label aksesibel,
  tanpa tautan `#` atau akun yang dikarang.
- Tiga kartu sengaja memakai nama, foto, dan harga yang sama dengan source asli.
  Data tersedia di `src/data/products.js`; tidak diasumsikan sebagai tiga varian.
- Favicon tab browser memakai aset `public/images/icon.png`.
- Foto lifestyle sekitar 4 MB per file dipertahankan kualitasnya. Lazy loading
  mengurangi pemuatan awal; optimasi/compression selanjutnya perlu peninjauan visual.

## Deployment ke Hostinger Premium Shared Hosting

1. Jalankan `npm ci`, `npm run build`, kemudian `npm run preview` untuk memeriksa
   hasil terbaru secara lokal.
2. Buka File Manager atau FTP untuk website domain utama
   **kripikbaladosalsabila.com**. Backup file landing page yang sudah ada bila ada.
3. Upload **isi** folder `dist/` ke document root domain utama, biasanya
   `public_html/`. `index.html` harus langsung berada di `public_html/index.html`,
   bukan `public_html/dist/index.html`. Sertakan `_astro/`, `images/`, `fonts/`,
   `sitemap.xml`, dan `robots.txt`.
4. Jangan upload `src/`, `node_modules/`, source vanilla di root, atau file test.
   Tidak perlu menjalankan Node.js, PM2, server adapter, maupun rewrite SPA.
5. Buka domain utama melalui HTTPS dan periksa gambar/font, Buy Now, carousel,
   serta animasi scroll. Bila hosting/CDN menyimpan versi lama, bersihkan cache
   website tersebut dan muat ulang.

Jika tersedia `salsabila-static.zip`, arsip itu berisi isi `dist/` dan dapat
diekstrak langsung di document root landing page. Perbarui arsip setiap kali
build berubah. URL aset berawalan `/` karena situs ditujukan untuk root domain.

**Jangan menimpa atau menghapus direktori/subdomain ERP**
`salsync.kripikbaladosalsabila.com`. Migrasi ini tidak melakukan deployment
langsung atau mengubah konfigurasi hosting, DNS, SSL, maupun aplikasi ERP.

Canonical, Open Graph, robots dan sitemap menggunakan domain utama.
Jika domain utama berubah, perbarui `site` di `astro.config.mjs`,
`public/robots.txt`, dan `public/sitemap.xml`, lalu build ulang.
