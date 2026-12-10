# Konsep kantor virtual WUUS

10 Oktober 2026. Owner menyetujui tambahan Manager, Social Specialist, Dokter, Teknisi dan OB, lalu meminta blog dan tim konten. Rekomendasi terbaru **13 peran**; laporan WhatsApp setiap pagi 07.00 WIB. Budget awal Rp0; owner baru memiliki WhatsApp pribadi.

## Organisasi

| Divisi | Peran |
| --- | --- |
| Management | Manager / Orchestrator |
| Delivery | Project Manager |
| Growth | Prospect Researcher; Sales & Client Success |
| Content & Creative | Blog & Content Writer; Content Editor & SEO; UI/UX & Content Designer; Social Media Specialist |
| Engineering | Website Developer; QA & Release Reviewer |
| Operations | Dokter Operasional; Teknisi; OB / Artifact Custodian |

Manager mengatur perusahaan, PM delivery klien. Tim konten empat peran berbagi pekerjaan blog dan sosial; hanya dua role konten baru diperlukan karena Designer/Social sudah ada. Mulai satu executor model aktif setelah anggaran tersedia. Idle/simulasi tidak memanggil model.

## Fondasi yang telah dibuat

Proyek `WUUS/wuus-office` terpisah dari website produksi, menggunakan eve 0.76.0/Node 24+ dan SQLite lokal. Profile WUUS ditulis khusus, root Manager + specialist dengan tools terbatas. Tersedia tools nyata untuk carousel SVG/PNG, draft blog Markdown/metadata, review struktur, inspect health, registry/preview/karantina artifact, restore/reconcile dan draft report.

WhatsApp inbox memeriksa signature/account/nomor owner dan message-id; prefix dapat memilih semua role. Schedule report 07.00 WIB dan adapter template tersedia, default send disabled. Model juga disabled. Compiler/tools/tes lokal tidak membuktikan percakapan dan delivery produksi sudah siap.

Frontend blog kini tersedia di source website dengan draft preview lokal, gate approval, SEO/sitemap dan import manual output Writer. Artikel pertama masih draft dan perubahan ini belum merupakan deployment produksi. Panduan ada di `BLOG-OPERATIONS.md`.

**Belum selesai/aktif:** dispatcher percakapan, seluruh role workflow, global budget/concurrency, worker lifecycle, live WhatsApp/account/host/template dan kantor 3D. Dokumen detail/acceptance ada di `WUUS/wuus-office/docs/PRD.md`, `SCOPE.md`, `CONTENT-BLOG.md` dan `WHATSAPP-SETUP.md`.

Runtime tetap eve untuk fondasi ini. Hermes/OpenClaw tidak ditambahkan sebagai runtime kedua; evaluasi ulang hanya jika ada capability yang belum terpenuhi. WhatsApp produksi dan panggilan model tetap membutuhkan verifikasi biaya serta sumber anggaran; tidak dianggap gratis hanya karena runtime open source.

## Fungsi dan visual

OB hanya membersihkan generated file yang dikonfirmasi unused setelah dependency diperiksa. Protected/ref/changed/path-escape/symlink diblokir. Karantina memindahkan file dari folder kerja dengan hash/journal dan dapat restore; tidak ada permanent delete. Animasi sukses menunggu `cleanup.completed`, bukan sekadar tombol atau file yang terlihat jelek.

Dokter adalah kesehatan operasional agent, bukan diagnosis manusia. Teknisi tahap awal mempunyai pemulihan artifact nyata; repair worker/deploy memakai action adapter khusus yang menyusul. Social bekerja bersama Writer/Editor/Designer menghasilkan draft yang diperiksa sebelum publikasi. Logo asli WUUS, palette navy/cream/amber/blue dan radius maksimal 16px berlaku.

Kantor target: 13 avatar 3D, enam zona divisi, meja/ruang rapat/kantin/lounge/infirmary/absen, warm lighting dan material nyata. React Three Fiber/Three.js, asset berlisensi, performant pada perangkat owner. Task/heartbeat/event mengendalikan work/error/offline. Lapar/ngantuk/curhat/gosip/cinlok adalah fiksi opsional tanpa data private klien, tidak memanggil model per frame dan tidak menghambat deadline.

## WhatsApp dan deployment

Satu nomor bot API resmi Meta melayani 13 role; nomor pribadi owner sebagai recipient/allowlist. Report 07.00 WIB = 00.00 UTC. Approved template diperlukan di luar window 24 jam; biaya/kategori diverifikasi, tidak dijanjikan gratis. Provider acceptance berbeda dari delivered/read; ambiguous send tidak otomatis retry. [Kebijakan Meta](https://whatsappbusiness.com/policy/), [harga resmi](https://whatsappbusiness.com/products/platform-pricing/).

Worker/runner harus hidup; komputer mati tidak mengirim report. SQLite lokal bukan storage persisten Vercel Functions. Cloud memerlukan persistent DB/storage/locks/scheduler sebelum dipasang. Browser menutup tidak menghentikan worker terpisah; worker mati harus ditampilkan offline.

## Agency Agents dan prioritas

[Agency Agents](https://github.com/msitarzewski/agency-agents) adalah referensi role/workflow, bukan engine kantor 3D. Belum diimpor massal; jika mengambil materi MIT pertahankan notice. Keahlian dalam prompt bukan bukti capability/integrasi/hasil tes.

Urutan: fondasi lokal → satu alur produktif dan frontend blog → chat/report live → kantor 3D → kehidupan simulasi. Eksperimen penjualan tetap penting: prospek tanpa website/landing page dengan operator/kanal terverifikasi, bukan daftar website lengkap lama. Kantor tidak dijadikan alasan menunda validasi pasar sampai semua animasi selesai.
