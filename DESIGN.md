# DESIGN.md — WUUS (`webuntukusaha.com`)

## 1. Aesthetic Point of View & Reference Archetype

- **Archetype:** **Atelier & Ledger** (*warm uncoated warm paper `#f7f2e8` + structured financial/editorial hairline borders + ink-navy authority surfaces `#1c2e43`*).
- **Physical Anchor:** Studio arsitektur & akuntansi butik di atas kertas arsip hangat dengan garis tabel tipis, kartu berbingkai `1px`, dan tombol kontras tinggi yang jujur tanpa dekorasi neon/kaca.
- **Core Product Story:** Halaman utama `/` memandu pemilik UMKM Indonesia melalui layanan **Buat & Kelola Website (*Managed Website*)**: biaya pembuatan awal (`Rp750rb` / `Rp1,75jt` / `Rp3,5jt`, termasuk Kelola Bulan ke-1) → pilihan **Kelola Bulanan vs Tahunan** + keuntungan unik keduanya → definisi konkret **`1×` / `2×` update ringan** → batas tegas **Perawatan vs Tambah Fitur** → contoh interaktif (`/contoh/*`) → formulir konsultasi yang tersimpan di database.

---

## 2. Color Tokens (WCAG 2.2 AA Verified)

- `--bg-canvas`: `#f7f2e8` — Kertas arsip hangat (Day canvas; Night `#111f30`)
- `--bg-surface`: `#fffcf6` — Permukaan kartu, tabel, dan header bar (Day surface; Night `#1c3047` / `#23364c`)
- `--fg-primary`: `#1c2e43` — Teks utama (`12.37:1` pada `--bg-canvas`, `13.48:1` pada `--bg-surface`)
- `--fg-secondary`: `#4d5c6b` — Teks pendukung & label sekunder (`6.15:1` pada `--bg-canvas`, `6.70:1` pada `--bg-surface`)
- `--fg-muted`: `#56606a` — Label halus & metadata (`5.74:1` pada `--bg-canvas`)
- `--accent`: `#f6cf83` — Aksen hangat amber sinyal (`<= 10%` viewport)
- `--accent-fg`: `#1c2e43` — Teks kontras di atas `--accent` (`9.32:1` AAA pass)
- **Dark Surface Band (`#services`, `.about`, `#contact` footer):** Latar `#1c3046` / `#1c2e43` dengan teks `#fff7e8` (`12.96:1`) dan teks pendukung `#d4dfeb` (`9.97:1`).
- **Amber Text on Light Paper:** `#7d5724` (`5.77:1` pada `#f7f2e8`, `6.29:1` pada `#fffcf6`).

---

## 3. Typography & Optical Rules

- **Display Font (`--font-outfit`):** `Outfit` lokal via `next/font/local`, weight `500–650`, `letter-spacing: -0.02em` s.d. `-0.035em`, `line-height: 1.05–1.18`, `text-wrap: balance`.
- **Body / UI Font (`--font-satoshi`):** `Satoshi` lokal via `next/font/local`, ukuran isi `15–17px` (`line-height: 1.65–1.8`), panjang baris nyaman `<= 64ch`.
- **Numeric Discipline (`tabular-nums`):** Seluruh harga Rupiah, kuota (`1×`/`2×`), angka hemat, dan kolom tabel memakai `font-variant-numeric: tabular-nums`. Inputs menggunakan `>= 16px`.

---

## 4. Spatial Grid & Geometry

- **Container & Gutters:** `min(1200px, calc(100% - 104px))` pada desktop dan `calc(100% - 40px)` pada mobile `320–600px`, menjaga nol horizontal overflow di seluruh viewport (`320px–1440px`).
- **Anti-Overlap Budget:** Elemen chat fixed kanan-bawah (`WebsiteChat` `52×52px` di `right: 24px; bottom: 24px`) diberi ruang aman `padding-right: 84px` pada baris `.bottom` hero desktop agar tidak pernah menutupi teks.
- **Radius & Elevation Discipline:** Sudut terstruktur `4px–16px` (`50px` hanya pada header pill ciri WUUS). **Blur budget = `0`** (tanpa *backdrop-filter* atau blur dekoratif).

---

## 5. Motion & Affordances

- **Zero Idle Float:** Tidak ada loop animasi mengambang (*idle bounce*) pada hero atau kartu harga.
- **Deterministic Reduced Motion:** Seluruh transisi memakai properti warna/opasitas spesifik (`180ms–250ms`), menghormati `@media (prefers-reduced-motion: reduce)`, dan wajib menyertakan `:focus-visible` `3px` outline kontras tinggi serta target sentuh minimal `44×44px`.

---

## 6. Anti-Patterns Specific to This Brand

- **JANGAN** gunakan gradien neon/ungu, *glassmorphism*, atau orb kabur dekoratif.
- **JANGAN** tampilkan metrik klien fiktif, skor palsu, testimoni rekayasa, atau janji dukungan "24/7".
- **JANGAN** menyembunyikan tarif Kelola Bulanan/Tahunan atau mengaburkan beda perawatan gratis vs tambah fitur berbayar.
- **JANGAN** mempromosikan sektor *Hospitality* pada navigasi utama `/` selama pembekuan fokus pasar UMKM dalam negeri berlaku.
