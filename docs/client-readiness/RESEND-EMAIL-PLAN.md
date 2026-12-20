# Rancangan email WUUS dengan Resend

Status 19 Desember 2026. Rancangan untuk Operations Hub.

## Kampanye di dashboard WUUS

Di `/admin?tab=campaigns`, pilih **Unduh template CSV**, isi satu alamat penerima per baris di bawah kolom `Email`, lalu unggah file. Dashboard menampilkan jumlah alamat valid, duplikat, baris tidak valid, dan kontak yang berhenti berlangganan jika CSV menyertakan kolom `unsubscribed`. Gunakan CSV UTF-8 hingga 256 KB dengan maksimal 1.000 alamat unik.

Simpan draf, catat sumber izin penerima, lalu pilih **Tinjau penerima**. Dashboard mengecualikan alamat yang diblokir atau berhenti berlangganan di WUUS dan Resend. **Kirim sekarang** menyimpan antrean di WUUS dan memproses satu email per alamat melalui API Resend. Biarkan halaman terbuka selama pemrosesan. Gunakan **Lanjutkan antrean** bila proses terhenti. **Kirim uji ke Owner** tetap tersedia untuk memeriksa tampilan di inbox internal. [API pengiriman Resend](https://resend.com/docs/api-reference/emails/send-email)

1. Jalankan [SQL 09-email-campaign-delivery.sql](../../supabase/manual/09-email-campaign-delivery.sql) di proyek WUUS setelah SQL 07 dan 08. SQL 09 menyiapkan antrean, catatan pengiriman per alamat, dan daftar berhenti berlangganan.
2. Isi variabel server berikut di proyek Vercel WUUS. Simpan key sebagai Secret. [Izin API key Resend](https://resend.com/docs/dashboard/api-keys/permissions)

   | Variabel | Isi |
   | --- | --- |
   | `RESEND_API_Key` atau `RESEND_API_KEY` | Pakai nama yang sudah terpasang di Vercel. Kampanye membaca `RESEND_API_Key` terlebih dahulu. Full access diperlukan agar kampanye bisa membaca status kontak dan daftar blokir Resend. |
   | `WUUS_RESEND_BROADCAST_KEY` | Opsional. Isi dengan key khusus Full access jika key pengiriman yang sudah dipakai memiliki izin Sending access. |
   | `WUUS_CAMPAIGN_FROM` | Alamat pengirim dari domain WUUS terverifikasi, misalnya `hallo@webuntukusaha.com` |
   | `WUUS_CAMPAIGN_ADDRESS` | Alamat usaha WUUS yang tampil di footer |
   | `WUUS_OWNER_EMAIL` | Tujuan email uji internal, memakai pengaturan Owner yang sudah ada |
   | `WUUS_CAMPAIGN_SEND_ENABLED` | `false` selama uji email Owner. Gunakan `true` saat siap mengirim kampanye. |

3. Setelah deploy, uji ke alamat internal Owner. Ringkasan kampanye baru menampilkan antrean, penerimaan oleh Resend, penolakan, pengecualian, dan hasil yang perlu diperiksa. Status **Diterima Resend** berarti permintaan sudah diterima penyedia. Pengiriman yang perlu diperiksa tidak diulang oleh antrean. Riwayat dan laporan Broadcast lama masih dapat dibuka dari kampanye terkait.

Tab **Permintaan masuk** menampilkan inquiry website dengan filter tinjauan. **Mulai diskusi SPIN** memindahkan inquiry ke tahap diskusi dan mengisi catatan kosong dari jawaban formulir. Lanjutkan SPIN dan dokumen yang sama di tab **Klien dan proyek**. Pencatatan ini menggunakan skema Sales Workspace yang sudah ada.

## Meninjau hasil penjualan

Jalankan [SQL 10-campaign-sales-tracking.sql](../../supabase/manual/10-campaign-sales-tracking.sql) setelah SQL 08 dan 09. Template **Perkenalan WUUS** mengarahkan pembaca ke formulir konsultasi. Untuk kampanye baru dengan tujuan formulir, tautan membawa ID kampanye tanpa alamat email penerima.

Pilih kampanye di **Riwayat kampanye** untuk melihat jumlah email diterima Resend, respons tercatat, klien sepakat, dan DP dibayar. Respons dihitung dari catatan kontak yang terhubung ke kampanye. Formulir dari tautan tersebut terhubung melalui penanda kampanye. Untuk balasan email atau WhatsApp, pilih kampanye saat menambah atau mengedit kontak. Catat persetujuan tertulis dan pembayaran DP di dokumen proyek. Data uji dikecualikan dari laporan penjualan. Tanda **—** pada riwayat Broadcast lama berarti jumlah penerimaan per alamat tidak tersedia di antrean WUUS.

## Prioritas

| Tahap | Yang tersedia bagi Owner | Mulai dikirim ketika |
| --- | --- | --- |
| 1. Kampanye email | Susun kampanye, unggah CSV, lihat pratinjau, dan uji ke inbox internal | Owner meninjau isi email dan mengonfirmasi daftar penerima kampanye |
| 2. Permintaan masuk | Notifikasi lead baru, tanda terima email, pratinjau, uji kirim internal, riwayat dan tombol jeda | Owner mengaktifkan masing-masing alur setelah uji berhasil |
| 3. Dokumen dan pengingat | Kirim proposal dan invoice dari catatan klien, serta daftar tindak lanjut yang jatuh tempo | Owner memilih versi dokumen, memeriksa penerima dan menyetujui kirim |
| 4. Pengingat otomatis | Satu pengingat untuk proposal atau invoice yang masih menunggu, dengan alasan berhenti yang jelas | Pencatatan balasan, status pembayaran, dan jadwal sudah andal |

Pilot alternatif dapat dijalankan langsung di Resend Broadcasts. Panduan berikut juga menjadi acuan ketika memakai dashboard Resend untuk memeriksa hasil. [Resend Broadcasts](https://resend.com/docs/dashboard/broadcasts/introduction)

## 1. Broadcast

Mulai dengan satu kampanye dan satu segmen. Draf serta email uji internal bisa disiapkan sebelum daftar pelanggan tersedia. [Memulai Broadcasts](https://resend.com/docs/dashboard/broadcasts/introduction)

1. Periksa domain WUUS berstatus **Verified** di akun Resend yang digunakan. Pilih pengirim WUUS yang sudah diizinkan dan alamat balasan Zoho yang dipantau, misalnya `hallo@webuntukusaha.com`.
2. Buat draf di **Broadcasts**. Masukkan subjek, isi, dan satu tombol utama. Gunakan blok berhenti langganan. Isi footer dengan nama serta alamat usaha yang sah dan alasan yang sesuai dengan sumber langganan.
3. Kirim satu email uji ke alamat internal Owner. Periksa dari ponsel dan desktop, termasuk pengirim, balas, tautan tombol, dan tampilan footer. Sebelum kampanye nyata, uji juga perilaku berhenti langganan dengan kontak internal.
4. Siapkan segmen **Pelanggan berlangganan WUUS** dari kontak yang secara aktif menyetujui jenis email tersebut. Simpan sumber, waktu, tujuan, dan versi persetujuan. Untuk pendaftaran newsletter publik, konfirmasi alamat melalui email. Hormati unsubscribe dan suppression saat memilih penerima atau mengimpor ulang. Data inquiry, prospek, alamat publik, dan persetujuan kepada Binahub tidak memberikan izin menerima blast dari WUUS. [Kebijakan Resend](https://resend.com/legal/acceptable-use) · [Panduan izin email](https://resend.com/guides/email/email-consent)
5. Owner memeriksa segmen dan jumlah penerima sebelum memilih kirim atau jadwalkan. Pantau penerimaan oleh server tujuan, bounce, keluhan, dan unsubscribe. Untuk kampanye ini, perhatikan juga balasan prospek yang benar-benar masuk ke inbox. [Laporan Broadcasts](https://resend.com/docs/dashboard/broadcasts/introduction)

Jika belum ada daftar penerima dengan bukti persetujuan, uji kampanye secara internal dan siapkan cara berlangganan terpisah dari formulir konsultasi.

### Draf kampanye pertama

- **Nama internal** · WUUS — Contoh website untuk usaha
- **Subjek** · Lihat contoh website untuk usaha Anda
**Teks pratinjau** · Coba katalog, pemesanan, dan fitur untuk berbagai jenis usaha.

> Halo,
>
> Sedang mencari ide untuk website usaha Anda? WUUS menyiapkan beberapa contoh yang bisa langsung dicoba, mulai dari katalog katering, situs bengkel motor, hingga laundry dengan perkiraan biaya dan pelacakan pesanan.
>
> Pilih contoh yang paling dekat dengan cara usaha Anda berjalan. Kalau ingin membahas penyesuaiannya, balas email ini dan ceritakan kebutuhan Anda.
>
> Tim WUUS

**Tombol** · [Lihat contoh desain](https://webuntukusaha.com/contoh)

**Footer untuk segmen newsletter WUUS** · Anda menerima email ini karena mendaftar untuk mendapatkan kabar dari WUUS. Tambahkan alamat usaha yang sah dan blok **Berhenti langganan** dari editor Resend.

## Acuan dari WUUS dan Binahub

- WUUS sudah punya adapter Resend, antrean notifikasi Owner, dan status dasar. SQL workspace yang sudah diterapkan menghentikan pembentukan antrean lama. Endpoint cron juga mengembalikan status dijeda. Jalur baru perlu mengantrekan event baru pada saat aktivasi sambil mempertahankan riwayat. Tinjau hasil lama yang belum jelas sebelum memutuskan pengiriman ulang. [Adapter notifikasi WUUS](../../lib/notification.ts) · [SQL workspace](../../supabase/manual/04-sales-workspace.sql)
- Gunakan pola Binahub untuk pratinjau konten, uji ke akun admin, konfirmasi penerima, status yang bisa diperiksa, dan jeda dari dashboard. Terapkan batas waktu aktivasi per alur agar resume tidak melepas antrean lama. WUUS dan Binahub memiliki pengirim, akses, daftar kontak, dan pengaturan masing-masing. [Runbook email Binahub](<C:/Users/USER/OneDrive/Documents/Dokumen Binahub/binahub-api/OUTBOUND-EMAIL-RUNBOOK.md>)

## 2. Email operasional

| Pemicu | Penerima dan isi | Keputusan |
| --- | --- | --- |
| Formulir publik berhasil tersimpan | Owner. Jenis permintaan, nomor referensi, dan tautan dashboard. Detail SPIN tetap di dashboard. | Otomatis setelah diaktifkan |
| Formulir baru dengan email sebagai kontak pilihan | Pelanggan. Konfirmasi permintaan diterima, nomor referensi, dan cara menghubungi WUUS. | Otomatis setelah diaktifkan |
| Owner minta uji | Alamat internal Owner yang ditetapkan. Template memakai data contoh. | Tombol kirim uji |

Ketiga jalur formulir memakai tanda terima yang sama dengan konteks sesuai jenis pengajuan. Bila pelanggan memilih WhatsApp, tetap tampilkan referensi di layar dan catat kanalnya di dashboard. Tanda terima layanan tidak menyisipkan promosi. Pengiriman email yang gagal tidak membatalkan permintaan yang sudah tersimpan.

Di `/admin`, tambahkan tab **Email** dengan pengaturan awal **Dijeda**, status konfigurasi pengirim, waktu pemrosesan terakhir, pratinjau template, kirim uji, dan log. Pada detail klien, tampilkan riwayat pengiriman terkait untuk mengurangi perpindahan halaman.

## 3. Proposal dan invoice

Tambahkan tombol **Tinjau email** di alur dokumen yang sudah ada. Tampilkan penerima, subjek, isi, dan versi dokumen sebelum Owner menekan **Kirim**. Setiap pengiriman memakai salinan versi yang sudah diperiksa, termasuk nominal dan tanggal jatuh tempo untuk invoice. Draft proposal yang belum disetujui tetap untuk penggunaan internal.

- **Proposal** dikirim setelah versi tersebut disetujui Owner.
- **SKP dan BAP** disiapkan serta ditandatangani melalui alur manual yang sudah berjalan. Pengiriman lewat dashboard bisa ditambahkan ketika berkas atau tautannya dapat dibuka oleh penerima yang tepat.
- **Invoice DP** memakai referensi SKP bertanda tangan. **Invoice pelunasan** memakai referensi BAP bertanda tangan. Owner memeriksa penerima, nominal, instruksi bayar, serta versi dokumen sebelum kirim. Bukti transfer diperiksa dari mutasi. Status email tidak mengubah status pembayaran.
- **Tindak lanjut pertama** berupa pengingat di dashboard. Setelah operasional balasan stabil, tambahkan pilihan satu email pengingat, misalnya tiga hari kerja setelah proposal terkirim atau sebelum jatuh tempo invoice. Cek ulang status saat akan mengirim. Berhenti jika Owner mencatat balasan, klien menyetujui, invoice diterima pembayarannya atau dibatalkan, proyek ditutup, atau alamat ditolak penyedia.

`Reply-To` mengarah ke inbox WUUS di Zoho. Pada versi awal Owner membaca balasan di Zoho dan mencatatnya di dashboard. Tab Inbox pelanggan tetap menangani chat website. Sinkronisasi balasan email bisa dipertimbangkan jika pekerjaan manualnya mulai memakan waktu.

## Kebutuhan teknis untuk integrasi WUUS

1. **Pengirim.** Cek domain WUUS dan sender aktif di Resend dengan autentikasi SPF, DKIM, serta pengaturan DMARC yang sesuai. Pertahankan Zoho untuk balasan. Gunakan identitas pengirim WUUS untuk transaksi. Pertimbangkan subdomain pemasaran saat tahap blast dimulai. Simpan key khusus WUUS dan secret webhook di lingkungan server. Pemulihan akun lewat Supabase Auth memakai konfigurasi SMTP tersendiri jika kelak pindah ke Resend. [Domain Resend](https://resend.com/docs/dashboard/domains/introduction) · [SMTP Supabase Auth](https://supabase.com/docs/guides/auth/auth-smtp)
2. **Data dan akses.** Siapkan penyimpanan aturan yang aktif, antrean/riwayat, ID pengiriman Resend, serta metadata template dan versi dokumen. Untuk broadcast, simpan bukti izin serta catatan sumber. Gunakan login Owner yang sudah ada untuk pengaturan dan pengiriman. Batasi email, subjek, dan isi yang muncul di log sesuai kebutuhan operasional. SQL tambahan disiapkan saat implementasi dan dijalankan Owner.
3. **Antrean.** Simpan event email operasional dalam transaksi penerimaan inquiry, lalu kirim lewat pemroses di server. Cek aturan aktif, penerima, dan kuota saat pengiriman. Pakai kunci unik per event dan tujuan di database serta kunci idempotensi Resend. Setelah jendela Resend 24 jam, hasil yang masih belum pasti masuk pemeriksaan manual. Simpan pemanggilan terakhir worker agar dashboard bisa menunjukkan apakah jadwal benar-benar berjalan. Verifikasi batas paket hosting dan pilih satu scheduler saat implementasi. [Idempotensi Resend](https://resend.com/docs/dashboard/emails/idempotency-keys)
4. **Status pengiriman.** Verifikasi tanda tangan webhook sebelum memperbarui status. Proses event berulang satu kali, cocokkan ke ID email, dan pertahankan hasil terakhir yang valid ketika event tiba terlambat. Bedakan `Mengantre`, `Diterima Resend`, `Diterima server tujuan`, `Gagal`, `Tidak pasti`, dan `Diblokir`. Hormati suppressions untuk hard bounce/keluhan. Penerimaan server tujuan belum membuktikan posisi di inbox atau dibaca. [Verifikasi webhook](https://resend.com/docs/webhooks/verify-webhooks-requests) · [Suppressions](https://resend.com/docs/dashboard/emails/email-suppressions)
5. **Biaya dan uji.** Resend mencantumkan Free transaksional 3.000 email per bulan dan 100 per hari, serta Free Broadcasts hingga 1.000 kontak. Periksa pemakaian tim dan kuota yang benar sebelum mengirim. Pada awalnya uji satu inquiry sintetis dan satu kontak internal. Periksa pesan masuk, retry dari request yang sama, kegagalan penyedia, jeda, urutan webhook, dan bahwa riwayat lama tidak terkirim saat aktivasi. Untuk broadcast, uji berhenti langganan sebelum kampanye nyata. [Harga Resend](https://resend.com/pricing) · [Batas Free Broadcasts](https://resend.com/guides/email/send-newsletter-from-your-own-domain)
