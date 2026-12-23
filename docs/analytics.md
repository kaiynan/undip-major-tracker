# Panduan Analitik Kunjungan (Vercel Web Analytics)

Dokumen ini menjelaskan cara mengaktifkan, membaca, dan menjaga kuota penghitung kunjungan halaman pada platform **Seek The Unseen** menggunakan Vercel Web Analytics (paket Hobby/gratis), tanpa cookie dan tanpa data pribadi.

---

## (a) Mengaktifkan Web Analytics di Dashboard Vercel

Pada ekspor statis (`output: "export"`), skrip `/_vercel/insights/script.js` hanya disajikan oleh infrastruktur Vercel jika fitur Web Analytics sudah dinyalakan di proyek Vercel.

1. Masuk ke dashboard **Vercel** dan buka proyek **undip-major-tracker**.
2. Buka tab **Analytics**.
3. Klik **Enable** untuk mengaktifkan Web Analytics pada proyek tersebut.

---

## (b) Mengatur Environment Variable (`NEXT_PUBLIC_ANALYTICS=on`)

Secara bawaan (`NEXT_PUBLIC_ANALYTICS` tidak disetel), komponen `AnalyticsGate` tidak merender skrip analitik apa pun sehingga pengembangan lokal, pratinjau PR, dan pengujian otomatis tidak mengirim event.

1. Di proyek Vercel yang sama, buka **Settings** -> **Environment Variables**.
2. Tambahkan variabel baru:
   - **Key / Name:** `NEXT_PUBLIC_ANALYTICS`
   - **Value:** `on`
   - **Environments:** pilih **Production** saja (jangan centang *Preview* atau *Development* agar pratinjau dan pengujian tidak memakai kuota bulanan).
3. Klik **Save**, lalu lakukan **Redeploy** pada deployment Production terakhir (variabel `NEXT_PUBLIC_*` disuntikkan pada saat proses `next build`).

---

## (c) Cara Membaca Dashboard Analytics

Di tab **Analytics** Vercel, fokus pada tiga metrik utama berikut:

1. **Visitors per day:** jumlah perkiraan pengunjung unik harian (dihitung tanpa cookie dan tanpa pengenal pribadi).
2. **Pages (corong halaman):** filter `src/lib/analyticsFilter.ts` hanya mengirim 4 jalur utama:
   - `/` (beranda)
   - `/questionnaire` (mulai/mengisi tes)
   - `/results` (melihat halaman hasil rekomendasi)
   - `/langkah-selanjutnya` (hub informasi pasca-tes)

   Perbandingan angka `/` -> `/questionnaire` -> `/results` memberi gambaran kasar corong (*funnel*) penggunaan selama roadshow.
   **Catatan penting:** angka `/results` menghitung **setiap kali halaman hasil dibuka atau dimuat ulang** (refresh atau kembali ke hasil), bukan jumlah penyelesaian tes yang unik per orang.
3. **Devices:** sebaran jenis perangkat (mobile vs desktop), browser, dan sistem operasi secara agregat.

---

## (d) Jendela Pelaporan 1 Bulan (Reporting Window)

Paket Hobby Vercel memakai **jendela pelaporan 1 bulan**. Data di dashboard bergeser mengikuti jendela bulanan tersebut.

- Segera ambil **screenshot atau ekspor angka** pada akhir masa roadshow sebelum pergantian bulan menggeser data periode acara.

---

## (e) Estimasi Anggaran Event & Langkah Jika Mendekati 50.000 Event

### Ketentuan Kuota Paket Hobby
- Batas: **50.000 event per bulan** (**dibagi bersama seluruh proyek** dalam satu tim/akun Vercel yang sama).
- Hanya **page view** yang tersedia pada paket Hobby (tanpa *custom events*).
- Tidak ada biaya kelebihan pemakaian (*overage fee*). Jika batas terlampaui, pencatatan tetap berjalan selama **3 hari**, lalu dijeda selama **7 hari**.

### Estimasi Pemakaian Situs Ini
- Tanpa penyaringan, 1 siswa rata-rata membuka **6 sampai 10 halaman** (beranda, kuisioner, hasil, program studi, detail prodi, halaman langkah selanjutnya, bandingkan/favorit). Pada skenario tersebut, sekitar **4.000 sampai 11.000 siswa** sudah berpotensi melewati 50.000 event per bulan, atau lebih cepat lagi jika proyek lain di akun Vercel yang sama juga memakai Analytics.
- Dengan allowlist saat ini (hanya 4 halaman utama, sub-halaman prodi/info/admin dibuang, parameter query/hash dihapus, serta `Do Not Track = 1` dilewati), rata-rata pemakaian turun menjadi **sekitar 3 sampai 4 event per siswa** (cukup untuk sekitar **12.500 sampai 16.600 siswa** dalam 50.000 event jika seluruh kuota akun hanya dipakai situs ini).

### Tindakan Jika Kuota Mendekati 50.000
Vercel akan mengirim notifikasi ketika pemakaian mendekati batas:
1. **Hemat cepat (~25%):** hapus `'/langkah-selanjutnya'` dari `ALLOWED_ANALYTICS_PATHS` di `src/lib/analyticsFilter.ts`, lalu build dan deploy ulang. Jalur yang tersisa hanya `/` -> `/questionnaire` -> `/results`.
2. **Plan B (jika lalu lintas tetap melebihi batas Hobby):** matikan `NEXT_PUBLIC_ANALYTICS` di Vercel dan ganti ke **Cloudflare Web Analytics** (gratis tanpa batas 50.000 event bulanan paket Hobby) atau **GoatCounter** (ringan dan tanpa pelacakan pribadi).

---

## (f) Pengingat Ketentuan Non-Komersial (Paket Hobby)

Paket **Vercel Hobby** ditujukan khusus untuk penggunaan **pribadi dan non-komersial**. Karena situs menampilkan logo sponsor kegiatan, periksa kembali ketentuan layanan Vercel (*Fair Use / Terms of Service*) terkait pencantuman sponsor pada paket Hobby. Jika kegiatan roadshow dianggap bersifat komersial oleh Vercel, gunakan paket berbayar (**Vercel Pro**) atau beralih ke opsi **Plan B** di atas.
