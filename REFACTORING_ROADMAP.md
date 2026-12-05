# 🗺️ PETA JALAN PERBAIKAN & REFAKTORISASI CODEBASE
**Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)**

Peta jalan ini disusun berdasarkan hasil diagnosa dalam file `AUDIT_AND_HEALTH_CHECK.md`. Seluruh perbaikan dibagi ke dalam 3 fase terstruktur dengan **Fase 1 (Keamanan Kritis)** sebagai prioritas mutlak yang harus diselesaikan dan diverifikasi sebelum fase berikutnya dieksekusi.

---

## 🎯 IKHTISAR FASE REFAKTORISASI

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ FASE 1: PENAMBALAN CELAH KEAMANAN KRITIS (HIGH PRIORITY)                         │
│ ➔ Hapus password plaintext & terapkan Bcrypt/Argon2.                             │
│ ➔ Hentikan kebocoran database massal di proses login.                            │
│ ➔ Ganti otorisasi localStorage dengan Next.js Middleware & HTTP-Only Cookies.   │
│ ➔ Amankan kunci jawaban kuis & pindahkan evaluasi nilai ke Server Action.        │
│ ➔ Kunci API publik mutasi data & perbaiki Cron SPP reminder.                     │
│ ➔ Perbaiki form inventaris (field harga hilang) & atomik stok.                   │
│ ➔ Terapkan Firestore Security Rules ketat.                                       │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │ (Verifikasi & Pengujian Berhasil)
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│ FASE 2: INTEGRITAS DATA, QUERY OPTIMIZATION & STANDARISASI TAKSONOMI (MEDIUM)   │
│ ➔ Standarisasi format kelas & hapus ketergantungan getEquivalentClasses().       │
│ ➔ Relasi jadwal guru menggunakan teacherId (hapus substring 3-huruf).           │
│ ➔ Standarisasi zona waktu WIB (Asia/Jakarta) untuk presensi & dashboard.        │
│ ➔ Unifikasi nama koleksi Firestore yang terpecah (kaldik, dauroh, dll).          │
│ ➔ Server-side Pagination & eliminasi Full-Table Scans (rapot, rekap absen).      │
│ ➔ Pindahkan dokumen scan OCR besar (>1MB) ke Cloud Storage / Blob.              │
│ ➔ Konsolidasi halaman duplikat (kaldik vs akademik, jadwal vs akademik).        │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │ (Verifikasi & Pengujian Berhasil)
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│ FASE 3: CODE QUALITY, CLEANUP & PEMELIHARAAN (LOW PRIORITY)                      │
│ ➔ Bersihkan 38+ file skrip scratch/debug/log dari repository produksi.          │
│ ➔ Uninstal dependensi tidak terpakai (three.js, qrcode.react).                  │
│ ➔ Aktifkan kembali aturan ketat ESLint dan TypeScript (hilangkan tipe any).      │
│ ➔ Perbaiki penanganan CORS pada generator PDF Sertifikat Dauroh.                 │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔴 FASE 1: PENAMBALAN CELAH KEAMANAN KRITIS (PRIORITAS UTAMA)

> **Tujuan**: Menutup seluruh potensi kebocoran data, privilege escalation, pencurian kredensial, dan manipulasi nilai santri.

### 📌 Daftar Tugas Fase 1:

- [ ] **Task 1.1: Server-Side Authentication & Session Management**
  - Buat route `POST /api/auth/login` dan `POST /api/auth/logout`.
  - Gunakan HTTP-Only, Secure, SameSite Session Cookie yang ditandatangani menggunakan JWT / Session Secret.
  - Hapus penyimpanan objek kredensial/role di `localStorage` pada `AuthContext.tsx`.
  - Buat hook `useAuth()` yang membaca data user yang telah disanitasi dari sesi server.

- [ ] **Task 1.2: Password Hashing & Skrip Migrasi Aman**
  - Implementasikan hashing password menggunakan `bcryptjs` atau `scrypt` di sisi server.
  - Buat skrip migrasi satu kali (*one-time server migration*) untuk meng-hash seluruh password plaintext siswa, guru, dan admin yang ada di Firestore, lalu hapus field `password` plaintext dari dokumen `users`.
  - Pada pembaharuan password di `src/app/dashboard/profil/page.tsx`, validasi password lama menggunakan `bcrypt.compare()` di server.

- [ ] **Task 1.3: Eliminasi Total Kebocoran Database User (*Mass User Dump Leak*)**
  - Hapus logika baris 66–71 pada `AuthContext.tsx` (`const allUsers = await getDocs(usersRef)`).
  - Simpan field `usernameLower` pada setiap dokumen user di Firestore.
  - Lakukan pencarian spesifik di server dengan query terindeks: `where("usernameLower", "==", username.toLowerCase().trim())`.
  - Pastikan respons API login **hanya mengembalikan 1 objek user tanpa field password hash**.

- [ ] **Task 1.4: Implementasi Next.js Middleware Edge Route Guard (`src/middleware.ts`)**
  - Buat file `src/middleware.ts` untuk mencegat setiap navigasi halaman:
    - `/dashboard/admin/*` ➔ Hanya role `admin`.
    - `/dashboard/guru/*` ➔ Hanya role `guru` dan `admin`.
    - `/dashboard/siswa/*` ➔ Hanya role `siswa`, `wali_murid`, dan `admin`.
  - Tolak akses seketika di level server (redirect ke `/login`) jika cookie sesi tidak valid atau role tidak mencukupi, sehingga kode halaman sensitif tidak dikirim ke klien.

- [ ] **Task 1.5: Pengamanan & Proteksi API Endpoint Mutasi Publik**
  - Ubah `GET /api/migrate`, `GET /api/check-mti`, dan `GET /api/create-students` agar tidak dapat diakses secara publik (hapus atau kunci dengan secret header / admin authentication guard).
  - Tambahkan autentikasi role pengajar/admin serta *rate limiting* pada `POST /api/generate` (AI Generator) agar kuota Gemini tidak dapat dikuras publik.
  - Wajibkan header `Authorization: Bearer CRON_SECRET` pada seluruh endpoint di `/api/cron/*` tanpa fallback *bypass*.

- [ ] **Task 1.6: Perbaikan Cron SPP & Eliminasi Tagihan Palsu Masal**
  - Pada `src/app/api/cron/spp-reminder/route.ts`:
    - Ganti query `collection(db, "bills")` menjadi `collection(db, "invoices")`.
    - Filter berdasarkan status `status == "Aktif"` dan `studentId`.
    - Perbaiki logika deteksi tunggakan agar hanya menagih santri yang benar-benar memiliki invoice aktif di database.

- [ ] **Task 1.7: Pemindahan Evaluasi Kuis & Perlindungan Kunci Jawaban ke Server**
  - Buat Server Action / API Route `POST /api/quiz/submit` untuk memproses jawaban kuis.
  - Pada `src/app/dashboard/siswa/tugas/[id]/page.tsx`:
    - Sanitasi objek kuis saat dikirim ke siswa (buang `correctIndex`, `isTrue`, `correctAnswer`).
    - Siswa hanya mengirim objek `{ assignmentId, answers: Record<number, string>, timeSpent }`.
    - Server mengambil kunci jawaban asli dari Firestore, menghitung skor secara independen, dan menyimpan hasil ke `student_answers`.
  - Hapus residu `localStorage` progress kuis setelah submit berhasil.

- [ ] **Task 1.8: Perbaikan Form Inventaris & Transaksi Stok Atomik**
  - Pada `src/app/dashboard/admin/inventory/page.tsx`:
    - Masukkan kembali field `price` (Number) dan `variant` (String) ke dalam payload penyimpanan `handleSubmit`.
  - Pada `src/app/dashboard/admin/keuangan/page.tsx`:
    - Gunakan Firestore Transaction (`runTransaction`) untuk memotong stok inventaris saat invoice berbayar dibuat, memastikan atomisitas dan konsistensi data.

- [ ] **Task 1.9: Pengamanan Secret & Pembersihan Kredensial Hardcoded**
  - Hapus hardcoded Gemini API Key di `src/app/api/generate/route.ts` dan ganti dengan `process.env.GEMINI_API_KEY`.
  - Hapus fallback string API key Firebase di `src/lib/firebase.ts` dan pastikan seluruh konfigurasi dibaca dari `.env.local` yang aman.
  - Tambahkan Service Account JSON / Environment Variables untuk Firebase Admin SDK.

- [ ] **Task 1.10: Pembuatan Firestore Security Rules (`firestore.rules`)**
  - Buat file `firestore.rules` di root proyek untuk mengunci akses klien:
    - Koleksi `users`: Hanya dapat dibaca oleh pemilik akun; modifikasi hanya via Server/Admin.
    - Koleksi `quizzes`: Kunci jawaban tidak dapat dibaca langsung oleh role `siswa`.
    - Koleksi `student_answers`: Siswa tidak dapat menulis field `score` secara langsung.
    - Koleksi `invoices` & `inventory`: Hanya dapat dimutasi oleh `admin`.

---

## 🟠 FASE 2: INTEGRITAS DATA, QUERY OPTIMIZATION & STANDARISASI TAKSONOMI

> **Tujuan**: Menghilangkan inkonsistensi nama data, mencegah crash kuota database, dan membenahi alur data akademik.

### 📌 Daftar Tugas Fase 2:
- [ ] **Task 2.1: Standarisasi Taksonomi Kelas & Pembersihan Alias**:
  - Terapkan enum struktur kelas baku (`SMA-1`, `SMA-2`, `SMA-3`, `MTI-1` s/d `MTI-6`, `SD-1` s/d `SD-6`, `TK-A`, `TK-B`).
  - Hapus helper tambal-sulam `getEquivalentClasses()` dan migrasikan seluruh dokumen lama ke ID kelas standar.
- [ ] **Task 2.2: Standarisasi Relasi Jadwal & Absensi Guru**:
  - Simpan `teacherId` pada setiap slot jadwal di Firestore alih-alih string nama bebas.
  - Hapus algoritma pencocokan substring 3-huruf di modul presensi guru dan cron reminder.
- [ ] **Task 2.3: Standarisasi Zona Waktu WIB (Asia/Jakarta)**:
  - Buat modul utilitas `src/lib/utils/date.ts` dengan fungsi `getWIBDateString()` dan `getWIBCurrentHour()`.
  - Terapkan di seluruh presensi santri, guru, dashboard live charts, dan cron jobs.
  - Pindahkan validasi keterlambatan (07.30 WIB) ke Server Action menggunakan waktu server WIB terpercaya.
- [ ] **Task 2.4: Unifikasi Nama Koleksi & ID Dokumen**:
  - Ganti `kalender_akademik` ➔ `kaldik`.
  - Ganti `dauroh_participants` ➔ `dauroh_registrations`.
  - Standarisasi ID dokumen jadwal menjadi format terprediksi: `${classId}_${hari}`.
- [ ] **Task 2.5: Server-Side Pagination & Eliminasi Full-Table Scans**:
  - Refaktor `src/app/dashboard/siswa/rapot/page.tsx`: Query hanya jawaban milik `user.id` (`where("studentId", "==", user.id)`).
  - Refaktor `src/app/dashboard/admin/rekap-absen/page.tsx`: Terapkan paginasi Firestore `limit(25)` dan filter tanggal di query database (`where("date", ">=", startDate)`).
- [ ] **Task 2.6: Migrasi File OCR Buku Besar ke Storage**:
  - Pindahkan penyimpanan teks OCR dari field dokumen `books_content/{id}` ke Cloud Storage/Blob URL.
- [ ] **Task 2.7: Konsolidasi & Penghapusan Halaman Duplikat**:
  - Satukan `/admin/kaldik` ke dalam `/admin/akademik`.
  - Satukan `/admin/jadwal` ke dalam `/admin/akademik`.
  - Hapus `/guru/jadwal` yang redundan dengan `/guru/absen`.
  - Integrasikan atau hapus sub-repositori `auto-quiz` yang terpisah.

---

## 🟡 FASE 3: CODE QUALITY, CLEANUP & PEMELIHARAAN

> **Tujuan**: Membersihkan repository, meningkatkan performa bundle aplikasi, dan memastikan type safety.

### 📌 Daftar Tugas Fase 3:
- [ ] **Task 3.1: Pembersihan File Sampah & Skrip Darurat**:
  - Hapus 38+ file skrip migrasi darurat di root dan direktori `scratch/`.
  - Hapus file log `scratch/page_writes.txt` (971 KB) dan file backup lama.
- [ ] **Task 3.2: Penghapusan Dependensi Tak Terpakai**:
  - `npm uninstall three @types/three qrcode.react` (mengurangi ukuran bundle puluhan MB).
- [ ] **Task 3.3: Pengetatan Linter & TypeScript Strictness**:
  - Aktifkan kembali aturan linter di `.eslintrc.json`: `@typescript-eslint/no-explicit-any`, `react-hooks/exhaustive-deps`.
  - Ganti seluruh tipe `any` pada data model dengan TypeScript Interface yang valid (`src/types/*`).
- [ ] **Task 3.4: Perbaikan CORS PDF Sertifikat Dauroh**:
  - Pastikan aset template sertifikat di-host di storage dengan header `Access-Control-Allow-Origin: *` atau diproses melalui proxy API server.

---

## 🚦 KRITERIA KELULUSAN (*ACCEPTANCE CRITERIA*) SETIAP FASE

1. **Fase 1 Lulus Jika**:
   - Tab Network browser tidak menampilkan password plaintext atau dump koleksi `users`.
   - Mengubah `localStorage` tidak mengubah hak akses pengguna.
   - Siswa tidak dapat melihat kunci jawaban di DevTools dan tidak dapat memanipulasi nilai kuis.
   - Cron SPP tidak mengirim tagihan palsu.
   - `npx tsc --noEmit` lulus tanpa error.

2. **Fase 2 Lulus Jika**:
   - Presensi subuh (00.00–07.00 WIB) terbaca akurat di dashboard.
   - Santri tidak pernah hilang dari filter kelas guru.
   - Query rapot dan rekap absensi berjalan instan dengan paginasi tanpa lag memori.

3. **Fase 3 Lulus Jika**:
   - Root folder bersih dari skrip scratch.
   - `npm run lint` dan `npm run build` lulus 100% tanpa warning kritis.
