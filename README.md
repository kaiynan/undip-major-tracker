# Seek The Unseen — Find Your Potential, Define Your Next Move

Platform eksplorasi dan rekomendasi program studi Universitas Diponegoro (UNDIP) berbasis **Hybrid Multi-Dimensional Interest Matching (HMIM)** untuk siswa SMA/SMK/MA.
Diselenggarakan dalam rangka **Roadshow Sedulur Serang Diponegoro 2027 — Seek The Unseen**.

> **Tagline:** *"Find Your Potential, Define Your Next Move"*  
> **Tema:** *"Roadshow Sedulur Serang Diponegoro 2027 — Seek The Unseen"*  
> **Disclaimer:** Aplikasi ini adalah instrumen eksplorasi minat akademik dan rekomendasi prodi, **bukan diagnosis psikologis klinis atau penentu kelulusan seleksi masuk PTN**.

---

## 🎨 Empat Identitas Visual Resmi

Aplikasi mengintegrasikan empat logo resmi yang tersimpan secara lokal di direktori `public/logos/`:

1. **Roadshow 2027 (`public/logos/roadshow.png`)** — Logo utama aplikasi & acara Roadshow Sedulur Serang Diponegoro 2027 (menggantikan seluruh kotak huruf U lama).
2. **SERADIP (`public/logos/seradip.png`)** — Sedulur Serang Diponegoro (penyelenggara resmi).
3. **Gema Saujana (`public/logos/gema-saujana.png`)** — Identitas mitra strategis.
4. **UNDIP (`public/logos/undip.png`)** — Universitas Diponegoro (institusi perguruan tinggi negeri).

Konfigurasi aset logo terpusat pada `src/config/logos.ts` sebagai *single source of truth* untuk UI React, Canvas Card Generator, dan PDF Generator.

---

## 🚀 Fitur Utama

1. **Kuesioner Minat 36 Pertanyaan (4 Dimensi Terkalibrasi & Bobot Tetap):**
   - **RIASEC:** Realistic, Investigative, Artistic, Social, Enterprising, Conventional (Bobot: 20%).
   - **Domain-Specific Interest:** 12 bidang keilmuan D1–D12 (Bobot: 35%).
   - **Learning Preference:** 8 preferensi gaya belajar (Bobot: 20%).
   - **Curriculum & Competency:** 8 karakteristik kurikulum & kompetensi lulusan (Bobot: 25%).
2. **Mesin Rekomendasi HMIM (Cosine Similarity):**
   - Perhitungan keselarasan vektor multi-dimensi dengan normalisasi skor 0–100%.
   - Validasi ketat dimensi vektor (mencegah kalkulasi vektor berbeda panjang) serta normalisasi nilai non-finite (NaN/Infinity).
   - Penanganan jawaban parsial: deteksi kelengkapan 36 pertanyaan dengan banner peringatan pratinjau sementara pada halaman hasil bila belum lengkap.
   - Tier klasifikasi: **Tier S** (85–100, Sangat Cocok), **Tier A** (75–84.9, Rekomendasi Utama), **Tier B** (65–74.9, Cukup Cocok), **Tier C** (50–64.9, Potensi Alternatif), **Tier D** (0–49.9, Eksplorasi Alternatif).
   - Perumusan skor agregat fakultas: $Score_F = \frac{S_1 + S_2 + S_3}{n}$ (rata-rata 3 prodi tertinggi).
   - **Critical Consistency Rule:** Skor dan tier setiap prodi 100% identik di View 1 (*All Major Tier List*) dan View 2 (*Faculty Tier List*).
3. **Database Resmi 70 Program Studi Terverifikasi (Data Asli Tetap Terjaga):**
   - 54 Program Sarjana (S1) Kampus Utama Semarang.
   - 11 Program Sarjana Terapan (D4) Sekolah Vokasi Kampus Utama Semarang.
   - 5 Program PSDKU (di luar pemeringkatan 65 prodi utama, hanya ditampilkan pada direktori informasi khusus).
4. **Ekspor Gambar Retro 16-Bit ("SEEK THE UNSEEN — STAGE CLEAR"):**
   - 3 Format resolusi:
     - **Story:** 1080 × 1920 (9:16)
     - **Square:** 1080 × 1080 (1:1) — margin aman > 64px antara konten dan footer
     - **Landscape:** 1920 × 1080 (16:9) — 2 kolom seimbang, Rank 1 prominent
   - 3 Tema visual: Golden Hour, Malam, Fajar.
   - Mengintegrasikan 4 logo resmi, QR code offline ke URL resmi, Instagram `@sedulurdiponegoro`, dan disclaimer 1 baris.
5. **Ekspor Dokumen PDF Vektor A4 Profesional (`hasil-seek-YYYY-MM-DD.pdf`):**
   - Dokumen teks-searchable berbasis vektor A4 menggunakan jsPDF dan jspdf-autotable.
   - Meng-embed font TrueType lokal (`GeistSans`, `GeistMono`).
   - Halaman 1: Cover/Header dengan 4 logo resmi, metadata peserta, STAGE CLEAR ribbon profil minat, Top 3 podium dengan aksen warna fakultas dan penjelasan personal, kotak selisih skor, serta strip tautan Langkah Selanjutnya.
   - Halaman 2–3: Tabel lengkap 65 Program Studi Semarang (0 PSDKU) dengan zebra striping dan repeatable headers (`showHead: 'everyPage'`).
   - Halaman 4: **Horizontal Bar Chart 12 Fakultas** (proposional berwarna, tier badge, skor agregat) serta kartu kontak dedicated SERADIP (Kak Dian, Kak Cindy, tautan WhatsApp langsung, Instagram, dan QR code).
   - Running footer 1 baris pada setiap halaman: *"Hasil eksplorasi minat akademik — bukan tes psikologi resmi."*
6. **Campus Map Tembalang & Tur Fakultas:**
   - Peta interaktif berbasis koordinat kampus Tembalang dengan tur fakultas dan daftar prodi tanpa PSDKU.
7. **PWA & Mobile Optimization:**
   - Service worker precaching (`public/sw.js`) dengan cache name `seek-the-unseen-v1`.
   - Manifest PWA dan ikon resolusi tinggi berbasis logo Roadshow 2027.

---

## 📐 Formula Rekomendasi — HMIM

Skor kecocokan dihitung secara deterministik menggunakan bobot multi-dimensi:

$$S_{\text{prodi}} = w_{\text{RIASEC}} \times S_{\text{RIASEC}} + w_{\text{Domain}} \times S_{\text{Domain}} + w_{\text{Learning}} \times S_{\text{Learning}} + w_{\text{Curriculum}} \times S_{\text{Curriculum}}$$

*(dengan bobot standar: $w_{\text{RIASEC}} = 0.20$, $w_{\text{Domain}} = 0.35$, $w_{\text{Learning}} = 0.20$, $w_{\text{Curriculum}} = 0.25$, dan $\sum w_i = 1.0$)*

Di mana setiap dimensi dihitung melalui Cosine Similarity antara vektor jawaban pengguna ($\mathbf{u}$) dan vektor karakteristik prodi ($\mathbf{p}$):

$$\text{Sim}(\mathbf{u}, \mathbf{p}) = \frac{\sum_{i=1}^n u_i \cdot p_i}{\sqrt{\sum_{i=1}^n u_i^2} \cdot \sqrt{\sum_{i=1}^n p_i^2}} \times 100$$

---

## 🛠️ Menjalankan Proyek Secara Lokal

### Prasyarat
- Node.js 18+ (disarankan Node.js 20+)
- npm

### Menjalankan Development Server

```bash
cd undip-major-matcher
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) pada peramban.

### Menjalankan Seluruh Suite Pengujian

```bash
# Jalankan test unit engine, export data, dan data integrity
npm test

# Jalankan type checking TypeScript
npx tsc --noEmit

# Jalankan linter ESLint
npm run lint

# Jalankan build statis Next.js
npm run build

# Jalankan Playwright production export verification
node scripts/test-round7-exports.js

# Jalankan seluruh suite Playwright end-to-end
npm run test:all:prod
npm run test:round8
npm run test:round9
```

---

## 📄 Lisensi & Hak Cipta

Dikembangkan dalam rangka **Roadshow Sedulur Serang Diponegoro 2027 — Seek The Unseen** untuk calon mahasiswa Universitas Diponegoro.  
Data program studi, kuota daya tampung, UKT, dan beasiswa merujuk pada publikasi resmi **PMB UNDIP** dan **SNPMB Kemendikbudristek RI**.
