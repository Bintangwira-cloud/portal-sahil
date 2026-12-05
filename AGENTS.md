# 🤖 PEDOMAN PENGEMBANGAN & ATURAN WAJIB AI (AGENTS.MD)
**Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)**

Dokumen ini adalah pedoman arsitektur dan aturan baku (*hard constraints*) bagi AI Coding Assistant dan pengembang dalam memodifikasi atau merefaktor kode di repositori ini.

---

## 🚫 1. LARANGAN KERAS (ZERO TOLERANCE)

1. **DILARANG "QUICK-FIX" DI SISI KLIEN (`"use client"`)**:
   - Dilarang menambahkan logika bisnis, kalkulasi nilai, verifikasi keamanan, atau manipulasi data penting hanya di komponen React klien.
   - Dilarang melakukan komparasi password, hak akses, atau role di browser.
2. **DILARANG MENYIMPAN SESI DI `localStorage` / `sessionStorage`**:
   - `localStorage` TIDAK BOLEH digunakan sebagai sumber kebenaran (*source of truth*) untuk identitas pengguna atau role (`admin`, `guru`, `siswa`).
   - Dilarang menyimpan role mentah di browser yang memungkinkan *role spoofing*.
3. **DILARANG MENYIMPAN / MEMBANDINGKAN PASSWORD PLAINTEXT**:
   - Password TIDAK BOLEH disimpan dalam bentuk teks biasa di Firestore.
   - Password TIDAK BOLEH dikembalikan ke klien dalam query apa pun.
4. **DILARANG FULL-TABLE SCAN / DUMP DATABASE KE BROWSER**:
   - Dilarang keras melakukan `getDocs(collection(db, ...))` tanpa filter `where()` yang spesifik dan `limit()` yang terikat.
   - Dilarang mengunduh seluruh koleksi `users`, `student_answers`, `attendance`, atau `invoices` untuk difilter secara in-memory di browser.
5. **DILARANG MENGIRIM KUNCI JAWABAN KUIS KE BROWSER SISWA**:
   - Objek kuis yang dikirim ke siswa yang sedang mengerjakan ujian TIDAK BOLEH mengandung parameter `correctIndex`, `isTrue`, `correctAnswer`, atau penanda kunci jawaban apa pun.
6. **DILARANG MENGGUNAKAN STRING MATCHING HEURISTIK UNTUK RELASI DATA**:
   - Dilarang mencocokkan jadwal/guru dengan substring kata (`tw === uw`).
   - Dilarang menggunakan alias penamaan kelas yang bercabang (`getEquivalentClasses()`). Gunakan ID terstruktur baku.
7. **DILARANG HARDCODE KREDENSIAL & SECRET KEY**:
   - API Key (Gemini, Firebase Service Account, SMTP Password) WAJIB dimuat dari *Environment Variables* di sisi server (`process.env`).

---

## 🛡️ 2. PRINSIP WAJIB (MANDATORY ARCHITECTURE)

### A. Autentikasi & Otorisasi Berbasis Server (Server-First Auth)
- **Next.js Middleware Edge Guard (`src/middleware.ts`)**:
  Setiap request menuju rute terproteksi (`/dashboard/admin/*`, `/dashboard/guru/*`, `/dashboard/siswa/*`) WAJIB dicegat dan diverifikasi di level Edge/Server menggunakan **HTTP-Only Secure Cookies** / Token Sesi yang ditandatangani. Jika tidak valid, redirect seketika ke `/login`.
- **Password Hashing**:
  Semua password wajib di-hash menggunakan algoritma modern (`bcrypt` atau `argon2`) di sisi server sebelum disimpan ke database.
- **Firebase Admin SDK di Server**:
  Semua operasi backend, API route, Cron jobs, dan Server Actions WAJIB menggunakan Firebase Admin SDK (`firebase-admin`) dengan Service Account credentials, BUKAN Web Client SDK.

### B. Validasi Data & Service Layer
- **Validasi Skema dengan Zod**:
  Setiap input dari formulir, API request, atau Server Action WAJIB divalidasi skemanya terlebih dahulu menggunakan Zod (`src/lib/validations/*`).
- **Service Layer Terpusat (`src/lib/server/services/*`)**:
  Logika bisnis (presensi, pembuatan kuis, penilaian ujian, pemotongan stok inventaris, pencatatan SPP) harus dipusatkan dalam service module di sisi server, bukan tercecer di dalam komponen UI.
- **Transaksi Database Atomik**:
  Operasi yang memodifikasi lebih dari satu dokumen (misal: pengurangan stok buku + penerbitan invoice tagihan) WAJIB menggunakan `runTransaction()` atau `writeBatch()` Firestore.

### C. Standarisasi Waktu (WIB / Asia/Jakarta)
- Server hosting (Vercel/Cloud) berjalan di zona waktu UTC.
- Seluruh manipulasi tanggal harian (`dateString`, perhitungan jam terlambat 07.30 WIB, jadwal hari ini) WAJIB dikonversi secara eksplisit ke zona waktu **Asia/Jakarta (UTC+7)** menggunakan helper terpusat (`src/lib/utils/date.ts`).
- Dilarang menggunakan `new Date().toISOString().split("T")[0]` untuk penanggalan lokal Indonesia karena akan menyebabkan selisih 1 hari pada rentang 00.00–07.00 WIB.

### D. Firestore Security Rules
- Database Firestore wajib dikunci dengan aturan `firestore.rules` yang ketat:
  - Klien web biasa TIDAK BOLEH memiliki akses tulis langsung ke koleksi sensitif (`users`, `settings`, `quizzes`, `student_answers`, `invoices`).
  - Seluruh mutasi data dilakukan melalui backend/Admin SDK yang terotentikasi.

---

## 📋 3. CHECKLIST PRA-KOMIT (QUALITY ASSURANCE)

Sebelum menganggap suatu tugas refaktor selesai, AI wajib memastikan:
- [ ] Tidak ada warning tipe data `any` yang disengaja untuk mem-bypass TypeScript.
- [ ] Tab Network pada browser tidak menampilkan kebocoran data sensitif saat request dijalankan.
- [ ] File `npx tsc --noEmit` berhasil tanpa error kompilasi.
- [ ] Route handler server aman dari akses publik tanpa otorisasi.
- [ ] Tidak ada skrip debug sementara (`scratch/*.js`) yang dibiarkan aktif di flow produksi.
