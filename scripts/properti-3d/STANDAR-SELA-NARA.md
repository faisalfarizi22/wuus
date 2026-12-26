# Standar visual sementara WUUS Properti 3D

26 Desember 2026 · Contoh desain

Berlaku untuk Rumah Nara dua lantai, Rumah Sela 36/72 dan Rumah Sela 30/60. Acuan tampilan jarak dekat adalah [kamar utama Aksara](AKSARA-CYCLES.md#standar-sementara-wuus-properti). Untuk Aruna, Kana, Laras dan Loka, tinjau ulang bentuk bangunan, denah dan proporsi perabot sebelum menerapkan standar ini ke seluruh rumah.

## Patokan saat meninjau model

| Area | Hasil yang perlu terlihat |
| --- | --- |
| Kamar tidur | Kepala ranjang berlapis bantalan membulat dengan celah seragam. Bantal memiliki jahitan tipis. Kasur melengkung sampai di belakang bantal. Seprai terang dan bersih pada malam hari. Selimut mengikuti sudut dan jatuh utuh sampai ujung, tanpa lubang atau tumpukan lapisan. Ranjang tunggal memakai susunan bantal lebih sempit. |
| Ruang tamu | Lengkung sofa, tepi sarung bantal, karpet, dan lipatan gorden terbaca saat kamera bergerak. Panel TV bersih. Periksa dari pintu serta posisi duduk. |
| Dapur | Rak bertumpu di dinding. Cek kedalaman bak cuci, bibir bak, saringan, keran, kabinet, serta cahaya di meja kerja. |
| Kamar mandi | Keramik matte, bentuk kloset dan wastafel membulat. Periksa keran, saluran air, ambang dan bukaan pintu. |
| Tangga dan balkon Nara | Periksa tepi pijakan, lampu, lemari, bordes, dua pintu geser dan sambungan pagar. Uji berjalan serta duduk di balkon. |
| Bangunan dan halaman | Arah serat kusen mengikuti papan. Pertahankan nat lantai dan tekstur plester halus. Periksa daun, garis atap, bayangan, kaca serta siluet pintu dari dekat dan jauh. |

Bandingkan dari sudut yang sama pada pagi, siang, sore, malam, dengan lampu menyala dan mati. Amati permukaan di bawah cahaya menyamping. Tolak pola kotak pada kain, bercak hitam, garis putih di tepi atau warna yang mendadak berubah saat didekati. Jangan mengubah denah, area gerak, tinggi lantai atau jalur tur untuk menutupi cacat visual.

## Penerapan

- `nara.mjs` membuat geometri tiga tipe. `soft-finish.mjs` menyesuaikan lebar ranjang, memakai geometri kain dan sandaran dari `aksara-suite.mjs` serta bantal dari `furniture.mjs`. Tandai lapisan bawah kain sebelum membentuk lipatan agar keliman tidak ikut terpotong.
- Hitung cahaya pada geometri akhir dengan 112 sampel. Saring cahaya baur dan lampu di permukaan masing-masing. Pertahankan kanal sinar langsung agar bayangan kusen tetap terbaca. Pakai `compact-mesh.mjs` sesudah menghitung cahaya. Pertahankan rentang titik tiap pintu geser sebagai satu bagian.
- `house-materials.js`, `view.js`, `lighting.js` dan cabang `HOUSE_NORMALS` di `finish.js` menangani bahan tiga model. Permukaan lengkung menyimpan arah normal pada koordinat cahaya yang kosong. Penampil hemat membersihkannya sebelum menggambar. Bahan kayu memakai tekstur bersama `koleksi/aksara-walnut.webp` dengan sisi 1536 atau 768 piksel di memori. Materi plester, batu dan kain memakai pemuat bersama di `surface-layers.js`. Pertahankan `koleksi/aksara-surfaces.webp` saat menyusun ulang koleksi. Periksa juga arah pantulan pada cermin bundar, cekungan keramik wastafel dan tepi daun di depan latar terang.
- Detail tinggi dapat dipilih pada perangkat WebGL 2. Mode standar tetap menjadi pilihan awal. Jika WebGL 2 tidak tersedia, penampil hemat menjalankan geometri yang sama. Jika model gagal dimuat, denah tetap dapat menampilkan gambar tiap ruang.
- Sela dan Nara memakai cahaya yang dihitung sebelumnya dan bahan interaktif. Data warna dan kedalaman hasil Cycles untuk sudut kamar Aksara hanya berlaku bagi kamera serta geometri asalnya. Bila diperlukan, buat data khusus untuk tiap sudut baru.

## Pemeriksaan dari akar webuntukusaha

Perintah berikut memeriksa denah, ukuran peta cahaya dan batas memori sebelum pembuatan ulang. Pemeriksaan kedua membaca berkas hasil, memvalidasi indeks geometri, dua susunan ranjang, rentang pintu geser, data normal dan ukuran gambar pratinjau.

```powershell
foreach ($tipe in @(72,36,30)) {
  node scripts/properti-3d/nara.mjs $tipe --check
  if ($LASTEXITCODE) { throw "Periksa tipe $tipe" }
}
node scripts/properti-3d/check-sela-nara.mjs
node scripts/properti-3d/check-aksara-detail.mjs
```

Untuk penampil hemat, akhir data geometri harus memenuhi `65544 + 44 × titik + 4 × indeks ≤ 6000000` dan `6000000 + 44 × titik ≤ 11000000`. Uji ulang dengan WebGL dimatikan. Keluaran geometri, data pintu dan peta cahaya satu tipe selalu dipindah bersama.

Untuk membuat ulang, siapkan program cahaya sesuai [petunjuk kompilasi](README.md#pembuatan-ulang-nara-dan-sela). Simpan hasil ke folder tinjauan dengan `node scripts/properti-3d/nara.mjs 72 ../outputs/properti-3d/uji/tinjauan`. Ganti 72 dengan 36 atau 30 sesuai model. Simpan salinan lama sebelum mengganti berkas di `public/tours`. Sesudah tur lokal menggunakan geometri baru di port 43187, jalankan `python scripts/properti-3d/render_sela_nara.py` dengan Playwright dan Chrome. Periksa 24 WebP di `../outputs/properti-3d/uji/posters` sebelum menyalin ke folder tur. Gambar kamar memakai titik denah, sedangkan dua gambar fasad malam mengikuti kamera bagian pembuka.

Periksa 19 tujuan dari denah di desktop dan ponsel. Uji ganti tipe Sela di kamar, tur otomatis, jendela, pintu, tombol duduk, mode hemat dan gambar cadangan. Catat laju gambar beserta resolusi dan perangkat. Simulasi ponsel pada GPU desktop hanya menguji tata letak dan jalur render. Pengujian perangkat fisik, peninjauan hak aset dan izin pemilik tetap diperlukan sebelum rilis.
