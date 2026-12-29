# Properti 3D WUUS

Pratinjau lokal, 26 Desember 2026. Tidak ada perintah penerbitan dalam alur ini.

## Meninjau tur

Dari akar webuntukusaha, gunakan dependensi proyek dan server Next lokal. Mesin tur ada di public/tours, terpisah dari komponen antarmuka Next. Jika server belum berjalan, gunakan `npm run dev -- --hostname 127.0.0.1 --port 43187`.

- /properti-3d mengendalikan satu penampil dengan gulir maju atau mundur. Mode jelajah mengambil alih kamera. Pengaturan gerak minimal memakai titik tetap dan berhenti di bagian bawah.
- /properti-3d/katalog memuat contoh desain, tautan dan kode QR yang mengikuti alamat saat ini. Alamat loopback hanya berfungsi di komputer ini.
- /tur/rumah-nara/dua-lantai memiliki dua lantai 6 × 6 m dan tujuh tujuan. Naik tangga di kiri pintu, masuk ke kamar utama dan lewati sisi kaki tempat tidur untuk keluar ke balkon. Untuk pintasan, pilih tujuan 7 pada denah atau Ke balkon di bagian kamar utama pada halaman penawaran.
- Di balkon, pilih Duduk di balkon, ketuk dudukan kursi atau tekan E. Geser layar untuk melihat sekitar. Pilih Berdiri atau mulai berjalan untuk kembali ke posisi sebelumnya. Tur otomatis tetap satu menit. Balkon dapat dijelajahi secara mandiri.
- Kedua pintu kamar lantai dua bergeser otomatis saat didekati dari selasar atau dari kamar. Lampu pada 18 anak tangga mengikuti pengaturan lampu rumah. Lemari bawah tangga, bangku baca dan meja sarapan merupakan bagian dari ilustrasi interior.
- /tur/rumah-sela/36-72 dan /tur/rumah-sela/30-60 memakai data v2 satu lantai. Ganti tipe saat berada di kamar untuk melihat ruangan yang sama di tipe lain.

## Sumber dan hak penggunaan

Model Nara memakai susunan ruang, tangga, fasad, penempatan furnitur dan lintasan kamera yang dirancang untuk contoh WUUS. Sebagian fungsi pembentuk geometri dan perabot berasal dari paket tur v2 yang disediakan pemilik. Berkas h30, h36, p30, p36, l30 dan l36, materi mat.webp, garden.webp, sky.webp, mesin tampilan, kontrol dan cadangan raster.wasm berasal dari paket tersebut atau hasil adaptasinya. Poster dan gambar ruang adalah tampilan model. Atribusi font tersimpan di public/tours. Berkas pemberitahuan pustaka build di folder ini tidak otomatis memberi izin atas karya dan aset proyek v2.

[Walk-In](https://github.com/Motionsites-AI/walk-in-skill) menjadi rujukan pola gulir, jeda adegan dan perpindahan ke tindakan berikutnya. Tidak ada kode atau media dari repo tersebut yang disalin.

Sebelum rilis, pastikan izin komersial dan redistribusi untuk kode dasar, model, perabot, tekstur, pemandangan, gambar turunan dan identitas usaha. Ganti materi tanpa bukti izin. Periksa teks, logo, judul, URL, metadata dan gambar berbagi tiap tipe. Halaman ditandai noindex. Ini tidak membatasi akses. Jangan unggah berkas publik atau bagikan tautan pratinjau klien sebelum peninjauan hak, pembatasan akses dan persetujuan pemilik.

## Rumah Aksara 72/120

Katalog memuat Aksara, Nara dan dua tipe Sela. Keempat model lain disimpan di luar direktori publik sampai selesai ditinjau. Gunakan `/tur/rumah-aksara/72-120` untuk membuka Aksara. Denah memiliki dua lantai, dua kamar tidur, dua kamar mandi, ruang kerja terbuka dan sudut baca. Naiki tangga dari ruang tamu atau gunakan pemilih lantai.

Gambar konsep fasad dan interior dibuat dengan ImageGen. Model dibangun ulang dengan geometri terukur. Empat bahan hasil ImageGen ada dalam `source/aksara-material.png`. Tekstur dipisahkan menjadi empat lapisan untuk WebGL2. Lihat [detail sembilan sudut interior](AKSARA-CYCLES.md) untuk pengaturan Cycles dan format kedalaman WGS. Poster berasal dari penampil interaktif. Langit, taman dan penampil cadangan memakai aset dasar yang disebut di bagian hak penggunaan.

### Membuat ulang

Jalankan dari akar `webuntukusaha`. Dependensi skrip: `three@0.179.1` (tercatat di `scripts/properti-3d/package.json`) dan `sharp` (tersedia di `node_modules` proyek).

```powershell
node scripts/properti-3d/make-atlas.mjs
node scripts/properti-3d/make-detail.mjs
node scripts/properti-3d/aksara-surfaces.mjs scripts/properti-3d/source/aksara-material.png
node scripts/properti-3d/rumah-aksara.mjs
```

Setiap skrip rumah membangun geometri, menulis `raw.in`, menjalankan baker WSL/Embree di `../outputs/properti-3d/uji`, lalu menulis `h{id}.bin`, `l{id}.webp`, dan `p{id}.json` ke `public/tours/koleksi/`. Baker memakai `bake-generic.cpp` (salinan `bake.cpp` tanpa bayangan khusus situs Nara). Untuk menyiapkan baker di WSL:

```sh
g++ -O3 -ffast-math -fopenmp /mnt/c/.../webuntukusaha/scripts/properti-3d/bake-generic.cpp \
  -Ldeps/usr/lib/x86_64-linux-gnu -Wl,-rpath-link,deps/usr/lib/x86_64-linux-gnu \
  -l:libembree4.so.4 -o bake2
```

`kit.mjs` berisi material, geometri, dinding berlubang, tangga, atap, tanaman, kamera, dan ekspor lightmap. `furniture.mjs` berisi perabot orisinal yang dipakai ulang dengan palet berbeda.

### Kontrol penampil koleksi

- Sampul menampilkan rumah dan spesifikasi. **Masuk & jelajahi** membuka ruang dalam pertama; **Tur otomatis** menjalankan tur antarruang dengan jeda silang.
- Saat menjelajah: `W A S D`/panah untuk berjalan, seret untuk melihat, klik lantai untuk mendekat, `Shift` untuk berlari. Di layar sentuh tersedia joystick dan geser/ketuk.
- Tombol suasana mengatur pagi/siang/sore/malam dan lampu. Ikon info membuka narasi, palet, dan panduan; tombol lantai pada Aksara berpindah antara lantai dasar dan lantai dua.
- Denah dapat diklik untuk berpindah ruang. Pada rumah bertingkat, pilih tab lantai di denah untuk melihat ruang lantai lain.
- Tanpa WebGL2, penampil memakai raster WASM; bila keduanya gagal, gambar ruang statis tersedia sebagai mode foto.

### Pemeriksaan yang disarankan setelah perubahan

Jalankan `npm run typecheck`, lalu jalankan `node` untuk skrip `check-layout.mjs`, `check-aksara-detail.mjs` dan `check-sela-nara.mjs` di direktori ini. Uji `/tours/koleksi/index.html?id=aksara` pada desktop, 390 × 844 dan 320 × 568. Periksa denah, detail tinggi, suasana malam, tur otomatis, navigasi dan mode hemat tanpa WebGL2.

Setelah mengubah geometri, buat ulang model, pencahayaan dan detail kamar. Jalankan `python scripts/properti-3d/render_posters.py` dengan Chrome, Playwright dan server Next lokal pada port 43187 untuk memperbarui poster beserta tujuh gambar ruang.

## Pembuatan ulang Nara dan Sela

Penampil tidak memerlukan kompilasi ulang saat pengujian biasa. Skrip `nara.mjs` menerima tipe 72 (Nara), 36 atau 30 (Sela) beserta direktori keluaran opsional. Tanpa argumen, skrip menimpa h72.bin, p72.json dan l72.webp di public/tours. Simpan versi sebelumnya terlebih dahulu. Model memakai Three 0.179.1 untuk geometri dan sharp dari proyek induk. Build lokal memanggil Ubuntu melalui WSL dengan Embree 4, OpenMP, direktori kerja dan pustaka yang sudah disiapkan. Berkas kerja berada di luar direktori publik. WUUS_BAKE_DIR dapat menunjuk direktori kerja yang berbeda.

Dari akar webuntukusaha di PowerShell, siapkan dependensi geometri dengan `npm install --prefix scripts/properti-3d` jika belum ada. Dari direktori kerja default `../outputs/properti-3d/uji` di Ubuntu, dengan pustaka Embree dan dependensinya di deps/usr/lib/x86_64-linux-gnu, kompilasi program cahaya dengan perintah berikut.

```sh
g++ -O3 -ffast-math -fopenmp ../../../webuntukusaha/scripts/properti-3d/bake.cpp -Ldeps/usr/lib/x86_64-linux-gnu -Wl,-rpath-link,deps/usr/lib/x86_64-linux-gnu -l:libembree4.so.4 -o bake
```

Lihat [langkah pemeriksaan, pembuatan ulang tiap tipe dan pembuatan poster](STANDAR-SELA-NARA.md#pemeriksaan-dari-akar-webuntukusaha). Gunakan direktori tinjauan sebelum mengganti berkas publik.

## Verifikasi

Setelah membuat ulang model, pertahankan h72.bin, p72.json dan l72.webp dari proses yang sama. Entri bedroomDoors di p72.json menunjuk langsung ke titik geometri pintu di h72.bin. Periksa pintu dari kedua arah, termasuk saat menggulir mundur dan menjalankan tur tanpa WebGL. Pastikan pilihan Dapur pada denah menampilkan rak dinding serta meja sarapan dan tombol Keluar dari tur mengembalikan pengunjung ke bagian halaman yang tadi dilihat.

Periksa fungsi di 320 × 568, 568 × 320, 390 × 844 dan desktop. Ulangi putaran gulir, tangga naik dan turun, denah, tombol, sofa, bukaan, suara, empat suasana, cadangan tanpa WebGL dan galeri jika model gagal. Sebelum rilis uji langsung Safari iPhone, Chrome Android, jaringan lambat, pemindaian QR lintas perangkat dan penerimaan data uji yang diizinkan di dashboard.

Kelima peristiwa tur ada di components/property/events.ts. Dengarkan wuus:properti secara lokal. Produksi memakai awalan properti_ untuk Vercel Analytics. Uji formulir dengan mencegat /api/inquiries dan mencocokkan requestId. Jangan mencatat prospek dari klik semata. Contoh diarahkan ke WUUS. Kontak agen memerlukan entri proyek yang disetujui. DP, persetujuan, pelunasan dan penerbitan tetap diperiksa manual.

## Acuan visual untuk tur berikutnya

Ikuti [standar visual Sela dan Nara](STANDAR-SELA-NARA.md) untuk seluruh ruang. [Kamar utama Aksara](AKSARA-CYCLES.md#standar-sementara-wuus-properti) tetap menjadi acuan jarak dekat untuk kain dan furnitur.

## Pengujian gerak di HP dan kawasan v2

Jalankan `node scripts/properti-3d/check-mobile.mjs` untuk memeriksa batas piksel, pemulihan detail dan bidang pandang di empat model. Uji ini mengukur geometri dan logika penjadwalan. Laju gambar aktual perlu diuji di HP fisik sesuai [rencana kawasan](MASTERPLAN-KAWASAN-V2.md). [Denah interaktif](rencana-kawasan.html) dapat dibuka langsung secara lokal.
