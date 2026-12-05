# 🏥 LAPORAN AUDIT MENYELURUH & HEALTH CHECK CODEBASE
**Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)**  
*Tanggal Audit: 27 Agustus 2026*  
*Status: Selesai (Analisis Penuh & Diagnosa Akar Masalah)*

---

## 📌 RINGKASAN EKSEKUTIF (EXECUTIVE SUMMARY)

Codebase portal belajar ini dibangun menggunakan **Next.js 14.2 (App Router)** dengan **Firebase Firestore** sebagai database utama, antarmuka **Tailwind CSS**, dan integrasi kecerdasan buatan **Google Gemini AI**. Secara fungsionalitas, aplikasi ini kaya fitur: mencakup presensi santri/guru, jurnal harian, bank soal AI, kuis/tugas online, mutabaah tahfizh 5 juz, manajemen SPP/kitab/inventaris, dauroh & sertifikat, hingga rapot nilai otomatis.

Namun, hasil audit teknis mendalam menemukan bahwa sistem saat ini berada dalam **kondisi sangat rentan (High Risk)** akibat arsitektur **Fat Client / Anemic Server** di mana 99% logika bisnis, autentikasi, perhitungan nilai, dan manipulasi database dijalankan langsung dari browser klien tanpa proteksi server dan tanpa Firestore Security Rules.

Ditemukan **10 kerentanan keamanan level kritis (High)**, **9 masalah integritas data & query level menengah (Medium)**, serta puluhan skrip migrasi/darurat yang ditinggalkan di root direktori sebagai akibat dari penamaan data (*taxonomy*) yang tidak standar.

---

## 1. MASALAH ARSITEKTUR UTAMA & KODE DUPLIKAT / TIDAK TERPAKAI

### 1.1 Arsitektur Fat Client (Klien Gemuk) Tanpa Layer Backend Valid
- **Semua Logika Bisnis Berjalan di Browser**: Mulai dari pengecekan login, kalkulasi keterlambatan jam presensi, pembagian nilai rapot, pemotongan stok inventaris, hingga penilaian kuis—seluruhnya dieksekusi di browser klien menggunakan direktif `"use client"`.
- **Tidak Ada Firebase Admin SDK**: Server API routes (`src/app/api/*`) menggunakan Firebase Web Client SDK (`firebase/firestore`), bukan `firebase-admin` dengan Service Account. Akibatnya, server tidak memiliki hak administratif yang aman dan tidak dapat memvalidasi token otentikasi.
- **Inisialisasi Database Gagal di SSR**:
  Pada `src/lib/firebase.ts` (baris 18–24):
  ```typescript
  export const getDb = () => {
    if (typeof window === "undefined") return null; // Mengembalikan null pada server!
    if (dbInstance) return dbInstance;
    dbInstance = getFirestore(app);
    return dbInstance;
  };
  ```
  Fungsi `getDb()` mengembalikan `null` jika dipanggil di server. Namun, beberapa route server seperti `src/app/api/check-mti/route.ts`, `src/app/api/create-students/route.ts`, dan `src/app/api/seed-schedule/route.ts` memanggil `getDb()` dan langsung mengalami *crash* HTTP 500 (`"No DB"` / `"Database not initialized"`).

---

### 1.2 Fragmentasi Skema & Inkonsistensi Nama Koleksi Firestore
Aplikasi menggunakan nama koleksi yang berbeda untuk entitas yang sama di berbagai file, mengakibatkan data sering "hilang" atau fitur tidak berfungsi:

| Entitas | Nama Koleksi yang Digunakan di File A | Nama Koleksi yang Digunakan di File B | Dampak Bug |
| :--- | :--- | :--- | :--- |
| **Tagihan / SPP** | `invoices` (`KeuanganDashboard.tsx:44`) | `bills` (`api/cron/spp-reminder/route.ts:50`) | Cron SPP mencari ke `bills` (kosong), sehingga menduga **semua santri menunggak** dan mengirim email tagihan palsu. |
| **Kalender Akademik** | `kaldik` (`MiniCalendar.tsx:20`, `siswa/kaldik`) | `kalender_akademik` (`Gamification.tsx:134`) | Indikator misi admin "Perbarui Kalender Akademik" selalu berstatus belum selesai. |
| **Dauroh Peserta** | `dauroh_registrations` (`dauroh/page.tsx:52`, `siswa/dauroh`) | `dauroh_participants` (`dashboard/page.tsx:96`) | Counter jumlah riwayat dauroh santri di Beranda selalu bernilai `0`. |
| **Target Kelas Tugas** | `targetClass` (`types/index.ts:62`, `guru/tugas:249`) | `targetKelas` (`siswa/jadwal/page.tsx:49`) | Query Firestore case-sensitive: santri tidak melihat tugas aktif di widget jadwal. |
| **Timestamp Arsip Rapot** | `createdAt` (Number) (`arsip-rapot/page.tsx:110`) | `timestamp` (`arsip-pembelajaran/page.tsx:48`) | Query `orderBy("timestamp", "desc")` menghasilkan 0 dokumen karena field tidak ada. |

---

### 1.3 Kekacauan Penamaan Kelas (*Class Taxonomy Anarchy*) & String Heuristics
- **Variasi Nama Kelas Tanpa Standar**: Data kelas tersimpan dengan berbagai variasi string acak:
  - SMA: `"SMA Kelas 1"`, `"Kelas 1"`, `"Kelas 1 Angkatan 05"`, `"Angkatan 1 (Kelas 7)"`, `"SMA Angkatan 1"`, `"SMA angkatan 1"`.
  - MTI: `"MTI - Angkatan 1"`, `"Marwah - Angkatan 1"`, `"Angkatan 1"`, `"MTI Angkatan 1"`, `"MTI 1"`.
- **Fungsi Tambal-Sulam `getEquivalentClasses()`**:
  Di `src/lib/constants.ts:135`, dibuat helper 30 baris untuk menerjemahkan alias kelas. Ini memicu batasan Firestore:
  - Operator `where("className", "in", equivalents)` gagal jika array melebihi batas Firestore.
  - Setiap kali ada halaman baru yang lupa memanggil `getEquivalentClasses()` (misal di `src/app/dashboard/guru/mutabaah/page.tsx:36`: `where("className", "==", className)`), santri yang memiliki format nama kelas lama langsung hilang dari layar guru!
- **Pencocokan Nama Guru Menggunakan Substring 3 Huruf**:
  Di `src/app/dashboard/guru/absen/page.tsx:68-76` dan `src/app/api/cron/guru-reminders/route.ts:109-126`:
  Jadwal pelajaran di Firestore tidak menyimpan `teacherId`, melainkan string bebas seperti `"Ust Nurudin dan Team Tahfizh"` atau `"Coach Fajar"`. Sistem mencocokkan jadwal dengan cara memecah nama guru per kata dan mencocokkan kata yang memiliki panjang > 2 huruf.
  *Dampak:* Jika ada guru bernama "Ahmad Dahlan" dan "Ahmad Fauzi", keduanya akan saling bertukar jadwal karena sama-sama mengandung kata "Ahmad".

---

### 1.4 Halaman Duplikat, Halaman Mati (*Dead Routes*), & Kode Sampah
1. **Halaman Duplikat**:
   - `/dashboard/admin/akademik` vs `/dashboard/admin/kaldik`: Keduanya mengatur kalender akademik, namun memiliki UI dan form berbeda.
   - `/dashboard/admin/jadwal` vs `/dashboard/admin/akademik`: Keduanya memiliki penampil jadwal pelajaran dengan struktur penyimpanan ID dokumen yang bertabrakan (`SMA_Kelas_1_Senin` vs `Kelas_1_Senin`).
   - `/dashboard/admin/data-kehadiran` vs `/dashboard/admin/rekap-absen`: Keduanya merekap data absensi santri.
   - `/dashboard/guru/jadwal` vs `/dashboard/guru/absen`: Duplikasi tampilan direktori jadwal guru.
2. **Broken Link (Error 404)**:
   Pada `src/components/Gamification.tsx:123`, tautan diarahkan ke `href: "/dashboard/admin/jurnal"`. Rute ini tidak ada di Next.js App Router (rute yang benar adalah `/dashboard/admin/arsip-pembelajaran`), sehingga tombol menghasilkan 404.
3. **Dependensi Tidak Terpakai (*Bloatware*)**:
   - `three`: `^0.185.1` dan `@types/three`: `^0.185.4` (~25 MB bundle size) terpasang di `package.json` tetapi tidak ada satu pun baris kode 3D yang menggunakannya.
   - `qrcode.react`: `^4.2.0` terpasang di `package.json` tanpa penggunaan sama sekali.
4. **Proyek Paralel Duplikat (`auto-quiz`)**:
   Terdapat folder `auto-quiz` di root workspace yang merupakan klon eksperimental dengan Next.js 16 / React 19 / Tailwind v4. Kuis yang dibuat di `auto-quiz` menyimpan data ke subkoleksi `quizzes/{id}/responses`, sedangkan `portal-sahil` menggunakan `student_answers`, membuat kedua sistem terisolasi dan membingungkan pengajar.
5. **38+ File Skrip Migrasi & Debugging yang Tertinggal**:
   File seperti `bonus_q11.mjs`, `check_undefined.mjs`, `fix_mti.mjs`, `migrate_category.js`, `recover.js`, dan file log `scratch/page_writes.txt` (berukuran ~1 MB) berserakan di lingkungan produksi.

---

## 2. CELAH KEAMANAN & KERAPUHAN LOGIKA

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              PETA ANCAMAN KEAMANAN UTAMA                                │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Plaintext Password di Firestore Users Collection                                     │
│ 2. Data Leak Massal Seluruh User saat Login Salah Huruf Kapital                         │
│ 3. Privilege Escalation via localStorage ("role": "admin")                             │
│ 4. Bypass Total Quiz Scoring (Jawaban & Skor Dikirim Bebas dari Client)                │
│ 5. Endpoint Migrasi & Pembuat Akun Terbuka Bebas ke Publik (/api/migrate)               │
│ 6. Hardcoded Secret API Keys (Gemini & Gmail App Password)                              │
│ 7. DoS & Quota Bleed via Unbounded Full-Table Scans (100k+ Firestore Reads)             │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Celah Keamanan Otentikasi & Otorisasi

#### 🔴 CRITICAL 1: Password Disimpan dalam Bentuk Plaintext
Pada `src/context/AuthContext.tsx:77` dan `src/app/dashboard/profil/page.tsx:75-84`:
Password santri, guru, dan admin tidak di-hash (tanpa bcrypt/argon2/pbkdf2), melainkan disimpan apa adanya sebagai string teks murni di Firestore:
```typescript
if (userData.password?.trim() !== password.trim() && userData.password !== password) {
    return false;
}
```

#### 🔴 CRITICAL 2: Kebocoran Data Massal Seluruh Pengguna (*Mass Data Dump*)
Pada `src/context/AuthContext.tsx:66-71`:
```typescript
if (querySnapshot.empty) {
    const allUsers = await getDocs(usersRef); // MENGUNDUH SELURUH KOLEKSI USERS KE BROWSER!
    const foundUser = allUsers.docs.find(d => d.data().username?.toLowerCase().trim() === username.toLowerCase().trim());
    if (foundUser) {
        querySnapshot = { empty: false, docs: [foundUser] } as any;
    }
}
```
Jika seorang siswa login dengan huruf kecil yang tidak cocok persis, browser akan **mengunduh seluruh database pengguna** (termasuk nama, username, **password teks murni admin dan guru**, nomor HP, alamat). Siapa pun dapat membuka tab *Network* di DevTools dan membaca seluruh kredensial sekolah.

#### 🔴 CRITICAL 3: Eskalasi Hak Akses via LocalStorage (*Client-Side Role Spoofing*)
Pada `src/context/AuthContext.tsx:45-48` dan `src/app/dashboard/layout.tsx:103-106`:
Sesi autentikasi hanya divalidasi dari `localStorage.getItem("sahil_user")`. Tidak ada verifikasi JWT token, Firebase Auth, maupun HTTP-Only cookies.
*Cara Eksploitasi:* Seorang santri cukup membuka Console browser dan menjalankan:
```javascript
localStorage.setItem("sahil_user", JSON.stringify({
  id: "fake_admin",
  username: "admin",
  name: "Santri Hacker",
  role: "admin"
}));
location.reload();
```
Siswa tersebut langsung mendapatkan akses penuh ke panel admin, dapat melihat data keuangan, mengedit nilai rapot, dan menghapus pengguna lain.

#### 🔴 CRITICAL 4: Tidak Ada Firestore Security Rules (`firestore.rules`)
Repository tidak memiliki file `firestore.rules`. Karena koneksi Firestore dilakukan langsung dari browser menggunakan Web SDK dengan public API Key, database Firestore diasumsikan berstatus `allow read, write: if true;`. Siapa saja di internet dapat menghapus atau mengubah seluruh database tanpa perlu login ke aplikasi.

---

### 2.2 Celah Keamanan Endpoint API Publik & Bocornya Kredensial

#### 🔴 CRITICAL 5: Endpoint Migrasi & Mutasi Data Publik Tanpa Proteksi
- `GET /api/migrate`: Mengubah data siswa di database berdasarkan pola angka username tanpa autentikasi apa pun. Setiap bot crawler (Googlebot, Bingbot) yang mengakses URL ini akan **merusak data kategori siswa secara massal**.
- `GET /api/create-students`: Membuat user baru dengan password = username secara otomatis via request GET publik.
- `POST /api/generate`: Endpoint pembuatan soal AI tidak memiliki autentikasi atau *rate limiting*, memungkinkan pihak luar menguras kuota dan biaya Gemini API.

#### 🔴 CRITICAL 6: Hardcoded API Key & Password Gmail di Source Code
- **Gemini API Key Hardcoded**: Di `src/app/api/generate/route.ts:7`:
  ```typescript
  const apiKey = process.env.GEMINI_API_KEY || '[REDACTED_GEMINI_API_KEY]';
  ```
- **Gmail App Password**: Di `.env.local:1-2`, tersimpan email dan password aplikasi Gmail dalam teks terbuka (`EMAIL_PASS=[REDACTED_APP_PASSWORD]`).

---

### 2.3 Kerapuhan Logika Bisnis & Perhitungan Nilai

#### 🔴 CRITICAL 7: Kunci Jawaban Bocor ke Siswa & Perhitungan Nilai di Klien
Pada `src/app/dashboard/siswa/tugas/[id]/page.tsx:69-122`:
1. **Kunci Jawaban Dikirim ke Browser Siswa**: Data kuis yang diunduh siswa mencakup seluruh array soal beserta parameter `correctIndex` dan `isTrue`. Siswa cukup membuka objek `quiz.questions` di DevTools untuk melihat seluruh kunci jawaban ujian sebelum menjawab.
2. **Koreksi Nilai di Browser Siswa**: Perhitungan skor dilakukan di JavaScript klien:
   ```typescript
   const finalScore = Math.round((score / quiz.questions.length) * 100);
   await addDoc(collection(db, "student_answers"), {
     score: finalScore, // Siswa dapat mengganti nilai menjadi 100 sebelum submit!
     answers: answers,
     ...
   });
   ```
3. **Penyimpanan Ganda Tanpa Idempotensi**: Tidak ada validasi unik atau transaksi untuk mencegah siswa men-submit jawaban berkali-kali.
4. **Residu LocalStorage**: Progress pengerjaan disimpan di `localStorage.setItem('quiz_progress_${assignment.id}_${user.id}')` dan **tidak pernah dihapus** setelah kuis dikumpulkan, meninggalkan residu data tak terbatas di perangkat siswa.

#### 🟠 MEDIUM 1: Anomali Zona Waktu (*Timezone Bug: UTC vs WIB*)
- File `AdminLiveCharts.tsx:26`, `data-kehadiran/page.tsx:46`, dan `arsip-pembelajaran/page.tsx:58` menggunakan `new Date().toISOString().split("T")[0]` (UTC).
- File `siswa/absen/page.tsx:40` menggunakan string lokal browser.
- File `guru/absen/page.tsx:21` menggunakan format Swedia `toLocaleDateString("sv-SE")`.
- *Akar Masalah:* Waktu Indonesia Barat (WIB) adalah UTC+7. Antara pukul **00.00 hingga 07.00 WIB**, format `toISOString()` menghasilkan tanggal **kemarin**. Santri yang melakukan presensi subuh (misal jam 06.00 WIB) tercatat di tanggal hari ini, tetapi dashboard admin yang dibuka jam 06.30 WIB mencari data tanggal kemarin sehingga menampilkan **0 kehadiran**.

#### 🟠 MEDIUM 2: Jam Keterlambatan Bergantung pada Jam Perangkat Siswa
Pada `src/app/dashboard/siswa/absen/page.tsx:68-74`:
```typescript
const currentDecimalHour = today.getHours() + (today.getMinutes() / 60);
if (!isMTI && currentDecimalHour >= 7.5) {
  status = "terlambat";
}
```
Penentuan status terlambat menggunakan `today.getHours()` dari jam HP/laptop siswa. Siswa yang datang terlambat jam 09.00 WIB cukup memundurkan jam HP-nya ke jam 07.00 WIB untuk mendapatkan status "hadir tepat waktu".

#### 🔴 CRITICAL 8: Kehilangan Harga & Varian pada Modul Inventaris
Pada `src/app/dashboard/admin/inventory/page.tsx:116-130`:
Form modal inventaris memiliki input `formPrice` (harga) dan `formVariant` (penerbit/edisi). Namun pada fungsi `handleSubmit`, kedua field ini **dihapus dari payload penyimpanan**:
```typescript
const payload: InventoryItem = {
  itemCode: finalItemCode,
  name: formName,
  brand: formBrand,
  category: formCategory,
  subCategory: formCategory === "Sarpras" ? formSubCategory : "",
  allocationType: formAllocationType,
  allocationValue: formAllocationValue,
  quantity: parseInt(formQuantity) || 0,
  minStock: parseInt(formMinStock) || 0,
  unit: formUnit,
  lastUpdated: Date.now(),
  updatedBy: user.name,
  notes: formNotes
  // FIELD 'price' DAN 'variant' HILANG / TIDAK DISIMPAN!
};
```
*Dampak:* Setiap kali admin mengedit atau menambah barang buku di inventaris, harganya menjadi `undefined`. Saat admin membuat tagihan buku di modul Keuangan (`keuangan/page.tsx:127`), sistem mengambil `itemInv.price || 0` sehingga nominal tagihan buku otomatis menjadi **Rp 0**.

#### 🟠 MEDIUM 3: Desinkronisasi Stok Inventaris Tanpa Transaksi
Di `src/app/dashboard/admin/keuangan/page.tsx:135-187`:
- Pengurangan stok barang dilakukan secara manual tanpa Firestore Transaction / Batch. Jika koneksi terputus saat menyimpan tagihan, stok berkurang tetapi tagihan tidak tercipta.
- Menghapus tagihan (baris 199) secara eksplisit **tidak mengembalikan stok**.
- Mengubah status tagihan dari "Aktif" kembali ke "Estimasi" tidak mengembalikan stok.

#### 🟠 MEDIUM 4: Batas Ukuran Dokumen Firestore (Limit 1 MB) pada Bank Materi
Di `src/app/dashboard/admin/bank-materi/page.tsx:65`:
Teks hasil scan OCR seluruh buku disimpan mentah-mentah ke dalam field dokumen Firestore `books_content/{id}`. Firestore memiliki batas keras ukuran 1 MB (1.048.576 bytes) per dokumen. File buku tebal akan langsung menyebabkan *crash* `InvalidArgumentError: Document exceeds maximum size limit`.

---

### 2.4 Query Database Berbahaya (*Unbounded Full-Table Scans*)

#### 🔴 CRITICAL 9: Rapot Siswa Mengunduh Seluruh Database Jawaban Sekolah
Pada `src/app/dashboard/siswa/rapot/page.tsx:159-164`:
```typescript
// 3. Fetch Student Answers
const ansSnap = await getDocs(query(collection(db, "student_answers"))); // TANPA FILTER WHERE!
const allAnswers = ansSnap.docs.map(d => ({ id: d.id, ...d.data() } as StudentAnswer));
const answers = allAnswers.filter(d => 
  d.studentId === user.id || 
  (d.studentName && user.name && d.studentName.toLowerCase() === user.name.toLowerCase())
);
```
Untuk menampilkan rapot **1 orang siswa**, browser menjalankan query untuk mengunduh **seluruh dokumen jawaban dari seluruh siswa, seluruh angkatan, dan seluruh tahun ajaran** yang ada di database, lalu memfilternya di memori RAM browser!
*Dampak:* Jika terdapat 300 siswa yang masing-masing mengerjakan 30 kuis per semester (9.000 dokumen), setiap kali 1 siswa membuka halaman rapot, Firestore membebankan 9.000 operasi baca (*document reads*). Hal ini membuat kuota gratis Firestore habis dalam beberapa jam dan browser HP santri mengalami *freeze/out of memory*.

Pola query fatal yang sama ditemukan pada:
- `src/app/dashboard/admin/rekap-absen/page.tsx:54`: Mengunduh seluruh riwayat absensi dari awal sekolah berdiri tanpa batasan tanggal.
- `src/app/dashboard/admin/absen-guru/page.tsx:26`: Mengunduh seluruh absensi guru ke memori klien.
- `src/components/KeuanganDashboard.tsx:44`: Mengunduh seluruh invoice tagihan ke memori klien.

---

## 3. DAFTAR KERUWETAN TEKNIS & TINGKAT KEPARAHAN

```
┌────────────────────────┬───────────────────────────────────────────┬──────────────┐
│ Kategori               │ Deskripsi Keruwetan                       │ Tingkat      │
├────────────────────────┼───────────────────────────────────────────┼──────────────┤
│ Keamanan Autentikasi   │ Password Plaintext & Bocor Seluruh User   │ 🔴 HIGH      │
│ Keamanan Otorisasi     │ Role Spoofing via LocalStorage            │ 🔴 HIGH      │
│ Keamanan Database      │ Tanpa Firestore Security Rules            │ 🔴 HIGH      │
│ Keamanan Endpoint      │ API Mutasi Publik (/api/migrate, dll)     │ 🔴 HIGH      │
│ Integritas Data Kuis   │ Siswa Mengirim Nilai & Melihat Jawaban    │ 🔴 HIGH      │
│ Otomasi Cron SPP       │ Salah Nama Koleksi -> Tagihan Palsu Masal │ 🔴 HIGH      │
│ Performa Database      │ Full Table Scans (Unduh Seluruh Koleksi)  │ 🔴 HIGH      │
│ Kredensial Bocor       │ Hardcoded Gemini Key & Gmail Password     │ 🔴 HIGH      │
│ Keuangan & Inventaris  │ Field Harga Hilang -> Tagihan Rp 0        │ 🔴 HIGH      │
│ Integritas Stok        │ Pengurangan Stok Non-Transaksional        │ 🔴 HIGH      │
├────────────────────────┼───────────────────────────────────────────┼──────────────┤
│ Anomali Waktu          │ Timezone UTC vs WIB (Absen Subuh Hilang)  │ 🟠 MEDIUM    │
│ Inkonsistensi Koleksi  │ Nama Koleksi Berbeda Antar Halaman        │ 🟠 MEDIUM    │
│ Penamaan Kelas         │ Format Kelas Tidak Baku & Alias Rumit     │ 🟠 MEDIUM    │
│ Penjadwalan Guru       │ Pencocokan Jadwal Guru via Substring 3-hr │ 🟠 MEDIUM    │
│ Skalabilitas File      │ OCR Buku Disimpan Langsung di Dokumen DB  │ 🟠 MEDIUM    │
│ Konflik ID Jadwal      │ Perbedaan Format ID Dokumen Jadwal        │ 🟠 MEDIUM    │
│ Duplikasi Halaman      │ Halaman CRUD Ganda (Kaldik, Jadwal, dll)  │ 🟠 MEDIUM    │
│ Link Rusak             │ Tombol Navigasi 404 pada Misi Admin       │ 🟠 MEDIUM    │
│ Monorepo Kotor         │ Proyek auto-quiz & portal-sahil Terpisah  │ 🟠 MEDIUM    │
├────────────────────────┼───────────────────────────────────────────┼──────────────┤
│ Aturan Linter Mati     │ ESLint & Type Rules Dinonaktifkan         │ 🟡 LOW       │
│ Dependensi Sampah      │ Three.js & QRCode Terpasang Tanpa Guna    │ 🟡 LOW       │
│ Manipulasi Jam Absen   │ Validasi Jam Telat di Jam HP Siswa        │ 🟡 LOW       │
│ Sampah File Scratch    │ 38+ Skrip Temp Tertinggal di Repo         │ 🟡 LOW       │
│ PDF Canvas CORS        │ Potensi Gagal Generate PDF Sertifikat     │ 🟡 LOW       │
└────────────────────────┴───────────────────────────────────────────┴──────────────┘
```

---

## 4. REKOMENDASI ARSITEKTUR & STRUKTUR FOLDER MODULAR

Untuk mengubah portal ini menjadi sistem yang tangguh, aman, scalable, dan mudah dirawat, berikut adalah rencana perombakan arsitektur yang direkomendasikan.

### 4.1 Prinsip Arsitektur Baru
1. **Server-First & Secure Authentication**:
   - Ganti sistem login `localStorage` dengan **Firebase Authentication + Custom Claims** atau **NextAuth (Auth.js) / HTTP-Only Session Cookie**.
   - Gunakan `middleware.ts` Next.js di level edge/server untuk mencegah akses ilegal ke rute `/admin`, `/guru`, dan `/siswa` sebelum halaman dirender.
2. **Server Actions & Backend Validation**:
   - Seluruh mutasi data (presensi, pembuatan tagihan, submit kuis) wajib melalui Server Actions atau API Route yang divalidasi oleh `zod`.
   - Perhitungan nilai kuis **HANYA** dilakukan di server. Kunci jawaban tidak pernah dikirim ke browser siswa saat kuis berlangsung.
3. **Standarisasi Taksonomi & Relasi Database**:
   - Hapus pencocokan string nama kelas dan string nama guru.
   - Gunakan ID unik terstruktur:
     - `userId` (NIS/NIP)
     - `classId` (contoh: `sma-10-a`, `mti-angkatan-1`, `sd-kelas-1`)
     - `teacherId` (mengacu pada document ID user guru)
     - `academicYear` (contoh: `2025-2026-ganjil`)
4. **Optimasi Query & Firestore Pagination**:
   - Terapkan Server-Side Pagination dengan `limit(20)` dan `startAfter()` untuk seluruh tabel riwayat.
   - Buat file `firestore.rules` ketat dan `firestore.indexes.json` untuk query komposit.
5. **Storage Khusus untuk File Besar**:
   - Pindahkan teks OCR buku dari dokumen Firestore ke **Firebase Cloud Storage** atau **Vercel Blob**. Dokumen Firestore hanya menyimpan metadata dan URL file.

---

### 4.2 Rekomendasi Struktur Folder Modular (`portal-sahil`)

```text
portal-sahil/
├── firestore.rules               <-- Wajib: Aturan keamanan database
├── firestore.indexes.json        <-- Wajib: Index query komposit
├── next.config.mjs
├── package.json                  <-- Hapus dependensi sampah (three, dll)
├── tsconfig.json
├── src/
│   ├── middleware.ts             <-- Proteksi rute berbasis Role di server
│   │
│   ├── app/                      <-- Next.js App Router (Rute Ramping)
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx      <-- Halaman login bersih
│   │   ├── (portal)/             <-- Layout utama terproteksi middleware
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx      <-- Beranda agregat peran dinamis
│   │   │   ├── admin/            <-- Modul Admin (Tanpa Duplikasi)
│   │   │   │   ├── users/
│   │   │   │   ├── akademik/     <-- Menggabungkan Kaldik & Jadwal
│   │   │   │   ├── kehadiran/    <-- Menggabungkan Rekap & Live Absen
│   │   │   │   ├── pembelajaran/ <-- Menggabungkan Bank Materi, Jurnal & Rapot
│   │   │   │   ├── keuangan/     <-- SPP & Pembayaran
│   │   │   │   ├── inventaris/   <-- Manajemen Stok Barang/Buku
│   │   │   │   └── dauroh/
│   │   │   ├── guru/             <-- Modul Guru
│   │   │   │   ├── kehadiran/    <-- Absensi Guru
│   │   │   │   ├── jurnal/
│   │   │   │   ├── tugas/        <-- Pembuat Kuis AI & Penilaian
│   │   │   │   └── mutabaah/
│   │   │   ├── siswa/            <-- Modul Siswa
│   │   │   │   ├── jadwal/
│   │   │   │   ├── kehadiran/    <-- Presensi & Izin
│   │   │   │   ├── tugas/        <-- Pengerjaan Kuis (Tanpa Kunci Jawaban)
│   │   │   │   ├── rapot/        <-- Rapot Nilai Paginated
│   │   │   │   ├── tagihan/
│   │   │   │   └── mutabaah/
│   │   │   └── profil/
│   │   ├── api/                  <-- Endpoint Server Terproteksi
│   │   │   ├── ai/
│   │   │   │   └── generate-quiz/route.ts
│   │   │   └── cron/
│   │   │       ├── reminders-siswa/route.ts
│   │   │       ├── reminders-guru/route.ts
│   │   │       └── reminders-spp/route.ts
│   │   └── dauroh/               <-- Halaman Publik Dauroh & Sertifikat
│   │       ├── page.tsx
│   │       └── sertifikat/
│   │
│   ├── components/               <-- Komponen UI Modular
│   │   ├── ui/                   <-- Button, Modal, Input, Badge, Table, dll.
│   │   ├── forms/                <-- Form reusable dengan validasi Zod
│   │   ├── charts/               <-- Recharts wrappers
│   │   ├── layout/               <-- Sidebar, Header, MobileNav
│   │   └── modules/              <-- Komponen spesifik fitur (Mading, MutabaahGrid, dll.)
│   │
│   ├── lib/
│   │   ├── firebase/
│   │   │   ├── client.ts         <-- Inisialisasi Firebase Client SDK
│   │   │   └── admin.ts          <-- Inisialisasi Firebase Admin SDK (Server Only)
│   │   ├── server/               <-- Service Layer (Logika Bisnis Server)
│   │   │   ├── auth.service.ts
│   │   │   ├── attendance.service.ts
│   │   │   ├── quiz.service.ts   <-- Evaluasi kuis di server
│   │   │   ├── finance.service.ts<-- Transaksi stok & tagihan atomik
│   │   │   └── ai.service.ts
│   │   ├── utils/
│   │   │   ├── date.ts           <-- Standarisasi Waktu WIB (Asia/Jakarta)
│   │   │   ├── currency.ts       <-- Format Rupiah
│   │   │   └── certificate.ts
│   │   ├── validations/          <-- Schema Zod untuk validasi data
│   │   │   ├── user.schema.ts
│   │   │   ├── quiz.schema.ts
│   │   │   └── invoice.schema.ts
│   │   └── constants/
│   │       ├── subjects.ts       <-- Daftar Mapel Resmi
│   │       ├── classes.ts        <-- Struktur Kelas Standar
│   │       └── navigation.ts     <-- Daftar Menu Sidebar
│   │
│   └── types/                    <-- TypeScript Type Definitions yang Ketat
│       ├── user.types.ts
│       ├── academic.types.ts
│       ├── quiz.types.ts
│       └── finance.types.ts
```

---

### 4.3 Alur Data Ideal (*Target Data Flow*)

```
[ Siswa / Guru / Admin ]
        │ (HTTPS Request)
        ▼
[ Next.js Middleware (Edge) ] ──▶ Cek Session Token & Role Guard (Tolak jika unauthenticated)
        │
        ▼
[ Server Component / Server Action ]
        │
        ├─▶ 1. Validasi Input Data dengan Zod Schema
        ├─▶ 2. Panggil Service Layer (lib/server/*.service.ts)
        ├─▶ 3. Eksekusi Query / Transaksi via Firebase Admin SDK
        ├─▶ 4. Standard Date Conversion (Paksa Waktu Asia/Jakarta)
        │
        ▼
[ Firestore Database (Terproteksi Firestore Security Rules) ]
        │
        ▼
[ Sanitized Response ] (Kembalikan data tanpa data sensitif / password / kunci jawaban)
```

---

## 5. RANGKUMAN AKAR PENYEBAB BUG SERING MUNCUL (*ROOT CAUSE SUMMARY*)

1. **Kenapa data siswa sering hilang di tabel guru?**  
   *Akar Masalah:* Tidak adanya standarisasi string nama kelas (contoh: `"SMA Kelas 1"` vs `"Kelas 1"`). Query yang tidak memakai `getEquivalentClasses()` langsung gagal mencocokkan data.
2. **Kenapa presensi santri di pagi hari kadang tidak muncul di admin?**  
   *Akar Masalah:* Perbedaan zona waktu UTC (`toISOString`) dan WIB pada jam 00.00–07.00 WIB, sehingga sistem mencatat kehadiran di tanggal yang berbeda.
3. **Kenapa seluruh santri menerima email tunggakan tagihan setiap tanggal 2?**  
   *Akar Masalah:* Script Cron SPP mencari data pembayaran di koleksi `bills` (yang tidak pernah dipakai oleh UI keuangan, yang memakai `invoices`).
4. **Kenapa harga buku di modul keuangan tiba-tiba menjadi Rp 0?**  
   *Akar Masalah:* Pada form edit/tambah inventaris, field `price` tidak dimasukkan ke dalam objek penyimpanan `payload`.
5. **Kenapa jadwal pelajaran guru sering tertukar?**  
   *Akar Masalah:* Pencocokan jadwal dihitung dari substring nama (kata > 2 huruf) bukan dari `teacherId` dokumen guru.
6. **Kenapa aplikasi menjadi lemot seiring berjalannya waktu?**  
   *Akar Masalah:* Halaman rapot dan rekap absensi mengunduh seluruh dokumen se-sekolah tanpa filter `where` dan tanpa pagination, membebani memori browser dan menghabiskan kuota baca database.

---

## 6. KESIMPULAN & LANGKAH SELANJUTNYA

Kodebase ini memiliki pondasi fungsional yang sangat bermanfaat dan UI yang menarik, namun membutuhkan **refactoring struktural** terfokus agar aman dan stabil.

Sesuai instruksi pengguna, **tidak ada perubahan atau penulisan kode aplikasi yang dilakukan pada tahap audit ini**. Laporan ini menjadi rujukan lengkap sebelum perbaikan kode (*refactoring phase*) dijalankan.

---
*Dokumen ini dibuat secara otomatis melalui audit statis & penelusuran alur eksekusi kode menyeluruh.*
