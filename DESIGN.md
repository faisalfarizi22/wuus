# DESIGN.md — WUUS (`webuntukusaha.com`)

## 1. Aesthetic Point of View & Reference Archetype

- **Archetype:** **Atelier & Ledger (Modern Card Chapters)** — kertas arsip hangat `#f7f2e8` berpadu blok kontainer membulat (*rounded section cards* `24px–32px`), permukaan ivory `#fffcf6`, dan aksen navy otoritatif `#1c2e43` dengan *1px structural hairlines*.
- **Physical Anchor:** Studio arsitektur & akuntansi modern: hirarki visual tajam lewat blok kartu kontras, *interactive product mockups* menggantikan dinding teks panjang, serta kepadatan kata ramping (~60% lebih ringkas) dengan nol hiasan neon atau *glassmorphism*.
- **Core Product Story:** Halaman utama `/` memandu pemilik UMKM Indonesia lewat 6 bab ringkas:
  1. **Hero Dual-Card:** Penjelasan 1 kalimat *"Website usaha dibuatkan, lalu kami rawat"* berpasangan dengan kartu status visual (`HTTPS & Backup`, `Mulai Rp750rb`, `Gratis Kelola Bln 1`).
  2. **3 Feature Split Cards (`01`–`03`):** Pratinjau UI paket pembuatan, panel perawatan rutin, dan jaminan hak kepemilikan klien.
  3. **Paket Buat & Kelola (`#pricing`):** 3 paket awal (`Rp750rb` / `Rp1,75jt` / `Rp3,5jt`, gratis Kelola Bulan ke-1) → pilihan **Kelola Web vs Kelola Sistem** + toggle `Bulanan` vs `Tahunan (Hemat 2 bln)` → ringkasan visual jatah `1×`/`2×` update (`3 teks · 5 harga/+2 item · 3 foto`) dan plafon awal `Rp4.750.000`.
  4. **Interactive Example Switcher (`#examples`):** Pemilih 8 konsep UMKM nyata dengan pratinjau langsung per kategori usaha (`/contoh/*`).
  5. **4-Step Flow & Tabbed Rules (`#process` & `#scope`):** Alur 4 langkah bergambar + panel tab `Batas Kelola vs Tambah Fitur` dan `Domain, Telat Bayar & Berhenti`.
  6. **6 FAQ Inti + Formulir Konsultasi (`#faq` & `#contact`):** Tanya jawab ringkas, intake konsultasi tersimpan di database, dan footer rapi.

---

## 2. Color Tokens (WCAG 2.2 AA Verified)

- `--bg-canvas`: `#f7f2e8` — Kertas arsip hangat (Day canvas; Night `#111f30`)
- `--bg-surface`: `#fffcf6` — Kartu & panel utama (Day surface; Night `#1c3047` / `#23364c`)
- `--bg-subtle`: `#efe5d2` — Kartu sekunder hangat (`11.05:1` dengan `#1c2e43`, `5.50:1` dengan `#4d5c6b`)
- `--fg-primary`: `#1c2e43` — Teks utama (`12.37:1` pada `--bg-canvas`, `13.48:1` pada `--bg-surface`)
- `--fg-secondary`: `#4d5c6b` — Teks pendukung (`6.15:1` pada `--bg-canvas`, `6.70:1` pada `--bg-surface`)
- `--fg-muted`: `#56606a` — Label halus & metadata (`5.74:1` pada `--bg-canvas`)
- `--accent`: `#f6cf83` — Aksen hangat amber sinyal (`<= 10%` viewport)
- `--accent-fg`: `#1c2e43` — Teks kontras di atas `--accent` (`9.32:1` AAA pass)
- **Dark Surface Band (`Hero left`, `Card 02`, `#examples`, `#contact` footer):** Latar `#1c2e43` / `#1c3047` dengan teks `#fff5e3` (`12.43:1`), pendukung `#c6d2df` (`8.76:1`), dan amber `#f6cf83` (`9.07:1`).
- **Status Indicator Green:** `#14533d` di atas `#e6f4ec` (`7.93:1`) atau `#fffcf6` (`8.78:1`); `#86efac` di atas `#1c3047` (`9.57:1`).
- **Amber Text on Light Paper / Sand:** `#7d5724` (`5.77:1` pada `#f7f2e8`, `5.15:1` pada `#efe5d2`).

---

## 3. Typography & Optical Rules

- **Display Font (`--font-outfit`):** `Outfit` lokal via `next/font/local`, weight `500–650`, `letter-spacing: -0.025em` s.d. `-0.035em`, `line-height: 1.05–1.16`, `text-wrap: balance`.
- **Body / UI Font (`--font-satoshi`):** `Satoshi` lokal via `next/font/local`, ukuran isi `15–17px` (`line-height: 1.55–1.7`), panjang baris nyaman `<= 60ch`.
- **Numeric Discipline (`tabular-nums`):** Seluruh harga Rupiah, kuota (`1×`/`2×`), penomoran kartu (`01`–`04`), dan kolom tabel memakai `font-variant-numeric: tabular-nums`. Inputs menggunakan `>= 16px`.

---

## 4. Spatial Grid & Geometry

- **Container & Gutters:** `min(1240px, calc(100% - 80px))` pada desktop dan `calc(100% - 36px)` pada mobile `320–600px`, menjaga nol horizontal overflow di seluruh viewport (`320px–1920px`).
- **Anti-Overlap Budget:** Elemen chat fixed kanan-bawah (`WebsiteChat` `52×52px` di `right: 24px; bottom: 24px`) diberi jarak aman pada section hero & closing sehingga tidak pernah menutupi teks atau tombol utama.
- **Radius & Elevation Discipline:** Kartu bab modern `20px–28px`, komponen dalam `10px–16px`, tombol pill `50px`. **Blur budget = `0`** (tanpa *backdrop-filter* atau orb kabur dekoratif).

---

## 5. Motion & Affordances

- **Zero Idle Float:** Tidak ada loop animasi mengambang (*idle bounce*) pada hero maupun kartu harga.
- **Deterministic Reduced Motion:** Seluruh transisi memakai properti warna/opasitas/transform spesifik (`160ms–220ms cubic-bezier(0.22, 1, 0.36, 1)`), menghormati `@media (prefers-reduced-motion: reduce)`, dan wajib menyertakan `:focus-visible` `3px` outline kontras tinggi serta target sentuh minimal `44×44px`.

---

## 6. Anti-Patterns Specific to This Brand

- **JANGAN** gunakan gradien neon/magenta/pelangi, *glassmorphism*, atau orb kabur dekoratif.
- **JANGAN** tampilkan metrik klien fiktif (`14.000+ kreator`), skor palsu, testimoni rekayasa, atau janji dukungan "24/7".
- **JANGAN** menyembunyikan tarif Kelola Bulanan/Tahunan, batasan update `1×`/`2×`, atau hak domain klien.
- **JANGAN** mempromosikan sektor *Hospitality* pada navigasi utama `/` selama pembekuan fokus pasar UMKM dalam negeri berlaku.
