# Serambi Grove

Tur kawasan WUUS di [/tur/kawasan/serambi-grove](https://webuntukusaha.com/tur/kawasan/serambi-grove). Ini contoh desain. Hanya A3 memiliki interior. Sebelas kavling lain menampilkan fasad. Pilihan kavling disimpan sebagai parameter unit, misalnya ?unit=B6. Nomor yang tidak dikenal membuka denah.

## Pembaruan

Paket siap tayang tersimpan di public/tours/kawasan/serambi-grove. Build Next menggunakan berkas yang tersimpan di Git. Tidak perlu menyalin seluruh folder kerja Blender ke situs.

Dari akar repositori, jalankan perintah berikut hanya saat memperbarui ekspor tur.

    node scripts/properti-3d/serambi-grove/import.mjs "../outputs/properti-3d/Serambi-Grove-A3-R12/tur"
    node --experimental-strip-types --test tests/property-estate.test.mjs

Importir membaca ekspor web lokal, memeriksa geometri dan aset bersama, lalu menyesuaikan alamat berbagi, peristiwa pengukuran dan layar pemuatan. Berkas jalan.bin berisi data gzip yang diurai oleh penampil. Hindari aturan server yang mendekompres berkas ini secara otomatis. Sampul dan 12 gambar untuk berbagi diambil langsung dari tur tanpa panel. Ganti gambar tersebut bila fasad atau gerbang berubah.

## Pemeriksaan

- Uji dari katalog, pilih kavling B6 di denah lalu buka tautan salin di tab baru. Periksa judul, gambar, kavling yang terbuka serta tujuan konsultasi.
- Kembali ke A3. Periksa jalan bebas, panorama, mode malam dan layar mendatar. Coba juga tanpa WebGL 2.
- Uji di HP fisik melalui Bantuan dan pengaturan, lalu pilih Uji performa 10 menit. Pisahkan hasilnya dari simulasi di komputer.

## Asal aset

Model dan gambar berasal dari pratinjau Serambi Grove R12. Font Manrope dan Newsreader beserta lisensinya berada di public/tours. Langit menggunakan sky.webp yang sama dengan empat tur rumah sebelumnya, berasal dari paket pemilik. Dokumen lisensi terpisah untuk aset langit belum ditemukan.

Bahan sumber R5 berasal dari [Poly Haven](https://polyhaven.com/license) dengan lisensi CC0.

- [Jati](https://polyhaven.com/a/teak_veneer)
- [Walnut](https://polyhaven.com/a/american_walnut_veneer)
- [Plester](https://polyhaven.com/a/white_plaster_02)
- [Tenun linen](https://polyhaven.com/a/rough_linen)
- [Marmer](https://polyhaven.com/a/marble_01)
- [Kulit batang](https://polyhaven.com/a/bark_bluegum)
- [Pakis](https://polyhaven.com/a/fern_02)
- [Tanaman pot](https://polyhaven.com/a/potted_plant_01)
- [Semak](https://polyhaven.com/a/shrub_02)
- [Talenan](https://polyhaven.com/a/wooden_cutting_board)
- [Lemon](https://polyhaven.com/a/lemon)
- [Vas](https://polyhaven.com/a/ceramic_vase_02)
