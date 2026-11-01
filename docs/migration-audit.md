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
- Helper posisi section/elemen dalam koordinat dokumen relatif ke pusat viewport.
- Mobile: entrance heading `y:18` selama 0,8 detik dan fade empat kemasan;
  keripik awal pada koordinat 121/422,416, lebar 170 pada artwork 390.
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

Tidak ada aset favicon khusus; favicon memakai logo PNG asli. Sitemap satu URL
dan robots.txt berupa file statis. Canonical/OG memakai domain utama.
ERP SalSync, akun bisnis, kontak, checkout dan hosting tidak diubah.
