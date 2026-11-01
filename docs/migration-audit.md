# Audit migrasi vanilla → Astro

Audit dilakukan terhadap isi working tree sebelum migrasi, termasuk perubahan lokal
yang belum di-commit. `index.html`, `main.js`, `style.css`, `images/`, dan `fonts/`
di root tetap disimpan sebagai referensi asli; tidak digunakan oleh build Astro.
SHA-256 ketiga source asli dicatat di `original-source-hashes.json`.

## Markup, CSS, dan komponen

| Source asli | Hasil migrasi | Keterkaitan penting |
| --- | --- | --- |
| Header fixed | `Navbar.astro` | `#site-header`, `.is-visible`, logo dan Buy Now |
| `#main`, gambar keripik | `index.astro` | Tetap menjadi induk langsung kelima section dan `#headphone`; kini memakai `<main>` |
| `#section1` | `Hero.astro` | Heading tiga baris, `#hero-o`, empat `.hero-bag`, dan `.hero-center` |
| `#section2` | `ProductionProcess.astro` | Enam foto berurutan, set duplikat, `#produksi-carousel`, `#produksi-track`, slot keripik tersembunyi |
| `#section3` | `ProductHighlights.astro` | Heading Gurih dan Renyah, foto dan paragraf asli |
| `#section4` | `Gallery.astro` | Tiga foto dengan `.img1`, `.img2`, `.img3` dan rotasi kolase asli |
| `#section5` | `TopPicks.astro` | Tiga kartu identik Rp 25.000, slot tengah `#pulse-slot` |
| Footer | `Footer.astro` | Logo, ikon Facebook dan Instagram; URL belum tersedia |
| `<head>` dan stylesheet | `BaseLayout.astro` | Bahasa Indonesia, font preload, metadata, import CSS dan script browser |

`global.css` mempertahankan aturan asli secara global. URL font berubah menjadi
`/fonts/...`; selector sosial juga berlaku untuk ikon placeholder non-link.
CSS tidak di-scope per komponen karena heading, stacking layer, dan selector
GSAP melintasi komponen. `animations.css` menambahkan focus indicator, skip link,
reduced-motion untuk transition, serta fallback heading ketika JavaScript mati.

Variabel asli: latar `#F4E3D7`, teks/cokelat `#593720`, merah `#EB222A`,
hover `#c91b22`, hitam `#181010`. Heading memakai Outfit 100–900 dan body memakai
DM Sans 100–1000 dari font variabel lokal dengan `font-display: swap`.
Layer keripik/heading 100/101 di desktop dan 3/4 di mobile, header 1000,
footer 110; posisi ini dipertahankan.

Breakpoint CSS/GSAP tetap mobile ≤768px, tablet 769–1024px, desktop ≥1025px.
Mobile memakai artwork lebar maksimum 480px, panel `max(100svh, width × 844/390)`,
dan koordinat desain 390×844. Formula clamp, aspect ratio, grid produk,
margin/padding, border, filter, transform dan rotasi CSS tetap dipertahankan.

## Dependensi dan animasi browser

Versi CDN asli: GSAP **3.13.0**, ScrollTrigger **3.13.0**, SplitText **3.13.0**
dari jsDelivr, Lenis **1.3.20** dari unpkg. Semuanya sekarang diimpor dari npm;
plugin GSAP berasal dari package `gsap` yang sama. Tidak ada CDN pada hasil build.
Astro stabil yang tersedia saat migrasi adalah **7.4.4**, kompatibel dengan
Node **24.15.0** di environment ini. Tidak ada adapter/server rendering/framework UI.

`gsap.js` mendaftarkan plugin dan mempertahankan `lagSmoothing(0)`.
`animations.js` mempertahankan:

- Header tampil saat akhir Hero mencapai `25%` viewport dan hilang saat kembali.
- Helper posisi section/elemen kini relatif ke origin `#main` agar tidak
  bergantung pada kesamaan tinggi CSS `vh` dengan `window.innerHeight` di HP.
- Mobile: entrance heading `y:18` selama 0,8 detik dan fade empat kemasan;
  keripik awal mengikuti pusat huruf O yang diukur langsung, dengan koreksi
  gambar transparan 7,5% dan lebar 170 pada artwork 390. Koordinat tetap
  121/422,416 dari versi awal diganti setelah ditemukan pergeseran pada HP.
  Transisi menuju produksi, highlights, kolase memakai lebar 500,
  rotasi 50,86°/110,86°/0°, scrub 0,6, lalu memudar ke produk pertama.
- Tablet/desktop: SplitText chars/words/lines dengan line mask, entrance karakter
  acak, fade kemasan, dan entrance skala keripik dengan `back.out`.
- Penempatan keripik pada huruf O, koreksi pusat 7,5%, lebar clamp 115–482px.
- Choreography produksi/highlights dengan ukuran 92vw desktop atau 78vw tablet;
  kolase 102vw/88vw; rotasi, ease, start/end dan scrub 1,2 tetap asli.
- Timeline `package-entry`: bergerak di belakang kemasan tengah selama 88%
  timeline lalu memudar pada 12% terakhir; target 28vw/34vw.
- Reveal isi produksi, heading highlights, dan skala/fade foto kolase sesuai scroll.
- Penempatan ulang sebelum `refreshInit` dan penjagaan posisi keripik saat
  kembali ke atas halaman; semua ticker/listener dilepas saat cleanup.
- ResizeObserver mobile me-refresh saat ukuran artwork berubah. Posisi Hero
  dipulihkan setelah refresh di atas halaman; state awal/akhir tween mobile
  eksplisit agar resize dan scroll balik tidak memakai koordinat yang kedaluwarsa.

Navbar tetap transparan saat tampil pada desktop, tablet, dan mobile. Override
latar mobile sebelumnya dihapus sesuai permintaan setelah review preview HP.

Reduced motion menonaktifkan entrance, choreography, autoplay carousel dan Lenis,
sementara keripik tetap ditempatkan di Hero dan carousel masih dapat digeser.
Perubahan preferensi saat halaman terbuka ditangani `gsap.matchMedia()`.

## Interaksi, listener, dan lifecycle

| Perilaku/listener asli | Migrasi |
| --- | --- |
| Lenis scroll → ScrollTrigger update | `smoothScroll.js`, konfigurasi smoothWheel/syncTouch/syncTouchLerp/anchors tetap |
| GSAP ticker → Lenis RAF | Satu ticker; `autoRaf:false`, remove ticker dan destroy pada cleanup |
| Gesture horizontal di carousel | Diteruskan ke scroll native, termasuk Shift+wheel |
| Pointer down pada carousel; move/up/cancel pada window | `carousel.js`, mouse drag, class is-dragging, jeda 1000ms setelah drag |
| touchstart/end/cancel | Native touch scrolling, jeda autoplay 1200ms setelah interaksi |
| wheel horizontal dan scroll | Jeda dan seamless wrap enam gambar |
| Ticker carousel 0,9px/frame | Sama pada 60fps, dikoreksi deltaRatio agar kecepatan konsisten di refresh rate lain |
| Seamless track wrap | Mengukur awal item duplikat agar gap terakhir dihitung utuh; origin drag ikut wrap |
| Keyboard | Region focusable; ArrowLeft/ArrowRight/Home/End; autoplay berhenti selama fokus keyboard, timer resume mouse/touch tetap berlaku |
| ScrollTrigger refresh | Memanggil Lenis resize |
| Window load | Refresh layout/animasi; gambar lazy memiliki dimensi tetap sehingga tidak memerlukan refresh tambahan |

`main.js` dijalankan sebagai script module terproses Astro setelah DOM tersedia.
Inisialisasi menunggu font siap sebelum SplitText dan pengukuran Hero.
Guard generation mencegah inisialisasi async yang sudah kedaluwarsa.
Cleanup menangani HMR dan pagehide; pageshow dari back-forward cache
menginisialisasi ulang. Listener memakai AbortController dan ticker dilepas.
Tidak ada ClientRouter, router SPA, ataupun loop requestAnimationFrame tambahan.

Semua Buy Now tetap ke `#section5`. Logo yang sebelumnya `href="#"` kini menuju
`#section1`. URL Facebook/Instagram tidak tersedia di source; konfigurasi null
di `src/data/socials.js` menampilkan ikon dengan keterangan aksesibel tanpa
anchor palsu. Tiga produk identik sengaja dipertahankan di `src/data/products.js`.

## Aset dan cakupan

Seluruh **116 file aset** (29.670.890 byte), termasuk font statis, lisensi font,
gambar lama yang tidak sedang dirender, dan video asli disalin byte-identik
ke `public`. Root asli dipertahankan untuk pembandingan, bukan disalin ke dist
di luar isi `public`. Gambar Hero eager, keripik prioritas tinggi, gambar di
bawah fold lazy; dimensi intrinsik disertakan. Tidak dilakukan kompresi ulang
foto untuk menjaga kualitas; empat foto lifestyle berukuran sekitar 4 MB/file.

Favicon tab browser kini memakai aset `icon.png` sesuai klarifikasi pengguna. Sitemap satu URL
dan robots.txt berupa file statis. Canonical/OG memakai domain utama.
ERP SalSync, akun bisnis, kontak, checkout dan hosting tidak diubah.

## Penyegaran visual setelah persetujuan pengguna

Permintaan setelah migrasi menyetujui variasi tekstur, satu section cokelat,
dekorasi bahan, dan mobile yang lebih rapat. Perubahan berikut memang
menyimpang dari geometri/warna vanilla pada area yang disetujui:

- Tekstur kertas berupa tile PNG statis 240×240 (11.902 byte), dirender dari
  SVG orisinal di `src/assets/paper-texture.svg`. Tidak ada noise filter runtime.
  `#section2`/`#section5` memakai opacity 0,04 dan `#section4` memakai 0,025.
  Pseudo-element background berada di bawah konten dan tidak menerima pointer.
- `#section3` memiliki background cokelat full-bleed dan heading/paragraf krem.
  Pada mobile, padding 48–64px, margin judul 28–36px, gap foto/paragraf 24px,
  dan min-height mengikuti konten. Pada viewport 390×844, tinggi berubah
  dari 929,92px menjadi 752,92px.
- `ProductionProcess.astro` menambahkan dua gambar PNG transparan milik pengguna
  di wrapper `aria-hidden`, terpotong di tepi layar dan berada di bawah carousel.
- ScrollTrigger tambahan menyesuaikan warna logo navbar saat berada di atas
  section cokelat; navbar tidak memperoleh background dan logo tidak diberi shadow.
- Start tween mobile memakai tinggi section sebelumnya bila lebih pendek dari
  viewport. Ini mencegah tween masuk/keluar section kompak menulis posisi keping
  bersamaan, sementara tujuan, rotasi, ukuran, easing, dan scrub tetap dipertahankan.

Pengujian pembanding vanilla tetap memeriksa desktop/tablet. Pada mobile,
pengujian memeriksa pemadatan section secara eksplisit dan mengoreksi offset
section berikutnya sebesar perubahan tinggi tersebut, tanpa melonggarkan
toleransi posisi/ukuran keripik maupun menyembunyikan regresi overflow.
