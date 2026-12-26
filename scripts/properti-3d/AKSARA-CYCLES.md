# Detail interior Rumah Aksara

Pilih Detail tinggi di panel pencahayaan. Pengaturan ini berlaku untuk semua ruang dan waktu di empat tur yang mendukung WebGL2. Tautan lokal langsung memakai `/tours/koleksi/index.html?id=aksara&room=kamar-utama&detail=tinggi`.

## Produksi ulang dari model tur

Jalankan dari direktori webuntukusaha dengan Python 3.11 terisolasi, bpy 4.5.4, NumPy 1.26.4 dan Pillow. Gunakan aset Aksara yang sudah dibuat oleh rumah-aksara.mjs. Ganti lokasi keluaran bila ingin menyimpan versi sebelumnya. Setiap sudut menghasilkan sepasang berkas WebP dan WGS di public/tours/koleksi. Saat mengubah satu ruang, ulangi proses untuk sudut yang memperlihatkan perubahan tersebut.

```powershell
node scripts/properti-3d/aksara-surfaces.mjs scripts/properti-3d/source/aksara-material.png
node scripts/properti-3d/rumah-aksara.mjs
$py = Join-Path $env:LOCALAPPDATA 'WUUS/properti-cycles45/Scripts/python.exe'
$out = '../outputs/properti-3d/uji/cycles/standar-kamar'
& $py scripts/properti-3d/aksara-cycles.py --out "$out/full" --width 1920 --samples 32
& $py scripts/properti-3d/aksara-cycles.py --out "$out/left" --width 1280 --samples 18 --offset -0.2 --fov 84
& $py scripts/properti-3d/aksara-cycles.py --out "$out/right" --width 1280 --samples 18 --offset 0.2 --fov 84
& $py scripts/properti-3d/pack-gaussians.py $out
$ruang = '../outputs/properti-3d/uji/cycles/ruang'
foreach ($id in 'tamu','makan','dapur','kerja','baca','kamar-anak','kamar-mandi','mandi-atas') {
  & $py scripts/properti-3d/aksara-cycles.py --room $id --out "$ruang/$id" --width 1024 --samples 12
  if ($LASTEXITCODE) { throw "Periksa render $id" }
  & $py scripts/properti-3d/pack-gaussians.py $ruang --room $id
  if ($LASTEXITCODE) { throw "Periksa data $id" }
}
node scripts/properti-3d/check-layout.mjs
node scripts/properti-3d/check-aksara-detail.mjs
```

## Ruang dalam tur interaktif

Pada mode Detail tinggi, setiap titik interior punya pasangan warna dan kedalaman sendiri. Hanya satu pasangan aktif di GPU. Delapan titik tambahan memakai 1024 × 576 piksel. Periksa dari sudut tetap dan saat berkeliling karena bagian yang tidak tertangkap kamera Cycles memakai bahan dan pencahayaan interaktif saja.

Kedua kamar mandi menggunakan pintu kayu geser yang bereaksi pada jarak dan lantai pengunjung. Saat berada di dekat wastafel, pantulan dinding mengambil alih proses pantulan lantai. Di mode hemat tanpa WebGL2, cermin menggunakan warna dasar. Uji dengan bergerak ke samping agar pergeseran pantulan mudah dilihat.

Uji tangga dari ruang tamu, belok kiri di bordes, lalu naik ke selasar. Lakukan juga perjalanan sebaliknya. Lewati carport ke jalan depan lalu susuri jalur kanan ke taman belakang. Periksa tinggi kamera di belakang tangga dan posisi penanda denah. Setelah pemeriksaan, jalankan `python scripts/properti-3d/render_posters.py` dari akar webuntukusaha dengan tur lokal di port 43187 untuk memperbarui sepuluh gambar cadangan.

Gunakan `/tours/koleksi/index.html?id=aksara&room=kamar-utama&suasana=malam` untuk meninjau seprai dengan lampu menyala. Tanpa parameter suasana, tur tetap dimulai pada sore hari. Seluruh suasana menggunakan geometri interaktif.

- Koordinat U pada kain ditambah kelipatan 64 untuk membedakan bahan. Nilai 1 menandai kain pelapis kaki kasur, 2 karpet, 3 lipatan atas, 4 bantal, 5 seprai serta selimut, 6 sandaran berlapis kain, dan 7 sudut kasur. Sesuaikan pemetaan di tur dan Cycles bila menambah bahan.
- Kayu, travertin, plester dan linen berasal dari empat bidang hasil ImageGen. Tiap bidang berukuran 600 × 600 piksel dan diperkecil menjadi 300 × 300 piksel pada perangkat terbatas. Periksa arah serat pada ambang dan tiang, lalu uji dari dekat dan dari pintu.
- Penyaringan cahaya bekerja pada permukaan yang berdekatan dan searah. Bandingkan bayangan di bawah bantal, sisi kasur, serta pertemuan panel dengan dinding pada keempat suasana.

## Standar sementara WUUS Properti

Gunakan kamar utama Aksara sebagai acuan visual. Tur baru mengikuti ukuran ruangnya sendiri. Uji hasil dari dekat, dari pintu dan dari samping pada pagi, siang, sore dan malam. Periksa juga dengan lampu dimatikan.

- Lengkung kasur harus berlanjut ke sisi di belakang bantal. Gunakan bentuk membulat pada sudut sandaran dengan celah yang konsisten. Hindari tekstur kotak pada bantal dan bercak cahaya di seprai.
- `upholstery` dan `linenPillow` di model ini memakai permukaan melengkung. Simpan arah normal di kedua koordinat cahaya yang kosong pada kain dengan pencahayaan per titik. Komponen pertama disimpan antara −3 dan −1. Uraikan nilainya sebelum interpolasi. Penampil hemat menghapus data normal sebelum meneruskan model ke raster WASM.
- Mode Detail tinggi meningkatkan resolusi sesuai kapasitas perangkat, memperhalus bayangan matahari pada perangkat yang mendukungnya dan menaikkan resolusi pantulan pada desktop. Mode standar tetap menjadi pilihan awal. Periksa bahwa pilihan pengguna bertahan ketika berpindah ruang, mengganti waktu atau mematikan lampu.
- Kamar utama Aksara mendapat tambahan detail dari Blender Cycles. Tiga sudut disimpan untuk proses produksi. Penampil hanya memuat sudut tengah, versi 1920 × 1080 atau 960 × 540. Simpan .blend, EXR, PNG dan NumPy di luar public. Ulangi perhitungan bila model, kamera atau bahan berubah.
- Sampel warna dan kedalaman mengikuti bidang permukaan yang terlihat. Bobot Gaussian mengurangi pengaruh titik dengan kedalaman berbeda. Pertahankan hanya kontras lokal agar warna siang tidak terbawa ke malam. Tidak ada pergantian gambar berdasarkan jarak ke kamera. Teknik ini tidak memerlukan pelatihan 3DGS.
- Uji lintasan kamera hingga 64 cm dari posisi awal sambil memeriksa tepi seprai, lampu dan kusen. Pastikan alur tetap berjalan saat pemuatan berkas detail gagal. Uji ulang tombol, denah, performa, serta cadangan hemat pada HP fisik sebelum publikasi.
