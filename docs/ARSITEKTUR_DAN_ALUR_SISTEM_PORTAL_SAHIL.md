# 🏛️ MATRIKS ALUR & ARSITEKTUR SISTEM PORTAL BELAJAR SAHIL
**Sahabat Ilmu & Ma'had Ta'shil Ilmu (MTI)**  
*Dokumen Resmi Presentasi & Audit Kesiapan Sistem untuk Pimpinan Yayasan*

---

## 📌 I. EKSEKUTIF SUMMARY

Portal Belajar Sahil adalah platform terpadu (*Integrated Learning Management & Academic Information System*) berbasis cloud yang dirancang khusus untuk menaungi seluruh ekosistem pendidikan Yayasan:
1. **Pendidikan Formal**: SMA Sahabat Ilmu, SD Sahil (Kelas 1–6), dan TK Islam Sahil (PAUD).
2. **Pendidikan Non-Formal & Tholabul 'Ilmi**: Ma'had Ta'shil Ilmu (MTI) Program Diniyyah Bersanad.
3. **Pendidikan Publik**: Program Kajian Tematik, Dauroh Ilmiah, dan Parenting Islami.

Sistem ini beroperasi dengan arsitektur **Server-First Security (Next.js 14 App Router + Firebase Admin)**, dilengkapi layanan kecerdasan buatan (**Gemini Flash AI**) dan bot asisten **WhatsApp 24 Jam** yang saling tersinkronisasi secara real-time.

---

## 👥 II. MATRIKS MULTI-AKTOR & HAK AKSES (RBAC)

| Aktor / Peran | Lingkup Akses & Wewenang | Menu Navigasi Utama |
| :--- | :--- | :--- |
| **Pimpinan & Admin Yayasan** (`admin`) | Pengawasan penuh seluruh jenjang: pengelolaan jadwal KBM, kalender akademik, master pengguna, presensi guru & siswa, kedisiplinan santri, buku rapot multi-jenjang, SPP/keuangan, dauroh, dan helpdesk. | Beranda, Akademik, Buku Rapot, Arsip KBM, Kehadiran, Keuangan & Inventaris, Dauroh, Helpdesk, Edit Profil. |
| **Asatidzah / Guru** (`guru`) | Pengisian jurnal harian KBM, pembuatan kuis/ujian (AI & manual), penilaian santri, presensi mengajar, serta pengisian buku rapot siswa binaan. | Beranda, Akademik, Jadwal, Presensi Guru, Buku Rapot, Tahfidz (jika pengampu), Edit Profil. |
| **Wali Kelas** (`wali_kelas`) | Memiliki seluruh hak akses guru ditambah rekapitulasi kehadiran kelas binaan, mutaba'ah tahfidz, dan pencetakan buku rapot kelas. | Beranda, Absensi Kelas Binaan, Akademik, Jadwal, Presensi Guru, Buku Rapot, Tahfidz, Edit Profil. |
| **Santri Formal (SMA)** (`siswa`) | Akses jadwal harian, penugasan & ujian interaktif, riwayat jurnal KBM, absensi mandiri, perizinan berjenjang (unggah surat dokter/izin ortu), pemantauan keterlambatan/tausiyah, dan rapot diniyyah. | Beranda, Jadwal, Akademik, Rapot, Dauroh, Tagihan SPP, Edit Profil. |
| **Santri Kajian (MTI)** (`siswa`) | Akses silabus kitab bersanad, riwayat rekaman audio/video KBM, sumpah simak rekaman & setoran faedah, perizinan mandiri otomatis, dan ujian kelulusan kitab. | Beranda, Jadwal, Akademik, Rapot, Dauroh, Tagihan SPP, Edit Profil. |
| **Wali Murid (SD & TK)** (`wali_murid`) | Pemantauan kehadiran anak, rekap mutaba'ah adab & ibadah harian, informasi tagihan SPP, buku rapot perkembangan karakter anak, dan komunikasi madrasah. | Beranda, Jadwal Anak, Akademik & Tugas, Rapot Karakter, Dauroh/Parenting, Tagihan SPP, Edit Profil. |

---

## 🔄 III. DIAGRAM ALUR INTEGRASI DATA UTAMA

```mermaid
flowchart TD
    A["Admin / Kurikulum Menetapkan Jadwal & Kaldik"] --> B["Asatidzah Mengajar Sesuai Jadwal KBM"]
    B --> C["Asatidzah Mengisi Jurnal Belajar Harian & Tautan Rekaman"]
    C --> D{"Apakah Jurnal Sudah Terisi?"}
    
    D -- "Belum (16:30 & 20:30 WIB)" --> E["Bot WhatsApp Mengirim Pengingat Otomatis ke Ustadz"]
    E --> C
    
    D -- "Sudah Terisi" --> F["Arsip KBM & Materi Tersimpan di Database"]
    F --> G["Santri MTI/SMA Menyimak KBM / Audio Muroja'ah"]
    G --> H["Santri Konfirmasi Simak Rekaman & Kirim Faedah"]
    H --> I["Presensi Santri Otomatis Tercatat Hadir"]
    
    B --> J["Asatidzah Menerbitkan Tugas / Ujian Interaktif"]
    J --> K["Santri Mengerjakan Kuis di Web Portal"]
    K --> L["Sistem Menilai Otomatis di Server & Guru Memberi Masukan"]
    L --> M["Nilai Terakumulasi ke Buku Rapot Jenjang"]
    
    I --> N["Rekap Kehadiran Terintegrasi di Dashboard Admin & Wali"]
    M --> O["Buku Rapot Digital Siap Cetak / Unduh PDF"]
```

---

## 📊 IV. TABEL ALUR SELURUH SISTEM WEB PORTAL BELAJAR

Berikut adalah matriks komprehensif seluruh alur tahapan modul dari awal login hingga pelaporan akhir:

| No | Modul / Fitur | Aktor Terkait | Input / Pemicu Awal | Logika Bisnis & Alur Kerja Sistem | Koleksi Data Terlibat | Output / Hasil | Status Keterpaduan |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **1** | **Autentikasi & Keamanan Sesi** | Semua Aktor | Nomor WhatsApp / Email & Password | • Server memverifikasi kecocokan hash password (bcrypt/argon2).<br>• Edge Middleware menerbitkan HTTP-Only Cookie bertandatangan JWT.<br>• Melindungi rute dari role spoofing & akses liar. | `users`, `auth_sessions` | Sesi aman, redirect instan sesuai hak role, profil pengguna aktif. | 🟢 100% Sinkron & Aman |
| **2** | **Edit Profil Pengguna** | Semua Aktor | Menu Edit Profil di Desktop Sidebar / Mobile Header | Pengguna memperbarui nama, nomor WA, alamat, tanggal lahir, atau mengganti password akun secara mandiri. | `users` | Biodata mutakhir, sinkron dengan bot WA & database induk. | 🟢 100% Aktif di Desktop & HP |
| **3** | **Matriks Penjadwalan KBM** | Admin & Asatidzah | Jam, hari, kelas, nama kitab/mapel, ustadz pengampu | • Admin menyusun slot KBM per hari per jenjang (TK, SD, SMA, MTI).<br>• Asatidzah melihat jadwal pribadi di halaman Jadwal.<br>• Santri melihat jadwal kelas binaan. | `schedules`, `users` | Kalender jadwal mingguan, status sesi KBM aktif (Live Period). | 🟢 100% Sinkron |
| **4** | **Kalender Pendidikan (Kaldik)** | Admin, Guru, Siswa, Wali | Penetapan agenda libur, KBM, UTS, UAS, Dauroh | • Admin menambah/mengedit agenda libur & kegiatan.<br>• Jadwal guru & siswa terhubung langsung ke kaldik.<br>• Sistem otomatis menonaktifkan pengingat saat libur. | `kaldik` | Kalender interaktif tahunan, filter jenis kegiatan (libur/ujian/agenda). | 🟢 100% Sinkron |
| **5** | **Jurnal KBM Harian & Rekaman Muroja'ah** | Asatidzah & Santri | Asatidzah menginput materi, bab kitab, catatan, & rekaman audio/video | • Tercatat di database dengan stempel waktu WIB.<br>• Slot jadwal otomatis tercentang lunas.<br>• Tampil di dashboard santri untuk muroja'ah mandiri. | `daily_progress`, `schedules` | Arsip pembelajaran permanen, riwayat materi KBM, media muroja'ah. | 🟢 100% Sinkron |
| **6** | **Pengingat Jurnal WA Otomatis (24 Jam)** | Asatidzah & Admin | Scheduler Cron (16:30 & 20:30 WIB) | Bot WhatsApp mendeteksi sesi KBM hari ini yang belum terisi jurnalnya, lalu mengirim pesan japri santun ke ustadz terkait. | `schedules`, `daily_progress`, `users`, `kaldik` | Pengingat WA langsung dengan link pengisian jurnal 1-klik. | 🟢 100% Berjalan di Bot Server |
| **7** | **Presensi Kehadiran Siswa** | Santri, Wali, Guru, Admin | Hadir di kelas / Konfirmasi simak rekaman online | • Hadir langsung: guru mencatat di menu presensi.<br>• Online MTI: santri menyimak rekaman + sumpah faedah.<br>• Presensi tercatat dengan ID deterministik (`studentId_date`). | `attendance`, `daily_progress` | Rekap kehadiran harian, persentase hadir, alfa, sakit, izin. | 🟢 100% Sinkron |
| **8** | **Perizinan & Sakit Berjenjang** | Santri, Wali, Asatidzah, Admin | Form Izin Web / Chat WA Bot (`!izin` / `!sakit`) | • **SMA**: Wajib sertakan foto surat dokter/izin ortu.<br>• **MTI**: Langsung disetujui + link rekaman kajian.<br>• **Asatidzah**: Langsung tercatat tanpa birokrasi rumit. | `leave_requests`, `attendance` | Dokumen izin tercatat, status presensi otomatis berubah sakit/izin. | 🟢 100% Multi-Kanal (Web & WA) |
| **9** | **Kedisiplinan & Tausiyah SMA** | Santri SMA, Pembina, Admin | Jam tap presensi > 07.30 WIB | • Keterlambatan tercatat otomatis.<br>• Santri terlambat 1-2x masuk pemantauan dini.<br>• Terlambat ≥3x terjadwal konsekuensi edukatif tausiyah kultum di masjid. | `attendance`, `discipline_records`, `tausiyah_schedules` | Notifikasi WA santri, jadwal kultum sholat, modul pembinaan karakter. | 🟢 100% Terintegrasi di Data Kehadiran |
| **10** | **Tugas & Ujian Interaktif** | Guru & Santri | Buat kuis (AI/Manual/Notepad .txt) | • Kunci jawaban dilindungi ketat di server (anti-bocor).<br>• Santri mengerjakan di portal.<br>• Scoring otomatis di backend.<br>• Guru dapat memberi ulasan nilai & feedback. | `assignments`, `quizzes`, `student_answers` | Nilai instan, pembahasan soal, kartu nilai tugas, ranking siswa. | 🟢 100% Anti-Bocor & Server-Scored |
| **11** | **Buku Rapot Diniyyah (SMA & MTI)** | Asatidzah & Admin | Input nilai kitab, hafalan, kehadiran, dan adab | • Menghitung nilai kumulatif, predikat syar'i (Mumtaz, Jayyid Jiddan, dll).<br>• Mendukung multi-kelas paralel MTI & SMA.<br>• Terhubung ke arsip nilai lampau. | `rapot_records`, `rapot_archives`, `users` | Lembar Rapot Diniyyah digital & cetak standar yayasan. | 🟢 100% Terpadu dengan Navigasi Jenjang |
| **12** | **Buku Rapot SD Sahil (Kelas 1-6)** | Asatidzah SD & Wali Kelas | Input nilai mapel umum, diniyyah dasar, ekskul, fisik | Mengakomodasi kurikulum tematik/merdeka SD dengan deskripsi capaian kompetensi dan catatan wali kelas. | `rapot_sd_records`, `users` | Buku Rapot SD resmi siap bagikan ke wali murid. | 🟢 100% Terintegrasi |
| **13** | **Buku Rapot TK Islam Sahil** | Asatidzah TK / PAUD | Observasi tumbuh kembang, adab, doa harian, motorik | Menggunakan narasi perkembangan anak usia dini, aspek keagamaan, motorik halus/kasar, dan kemandirian. | `rapot_tk_records`, `users` | Buku Laporan Perkembangan Anak TK. | 🟢 100% Terintegrasi |
| **14** | **Keuangan, SPP & Inventaris** | Admin & Wali/Santri | Penerbitan invoice bulanan / pencatatan sarpras | • Menampilkan status Lunas / Belum Lunas per siswa.<br>• Riwayat pembayaran dan nominal SPP.<br>• Modul inventaris sarpras untuk aset pondok. | `invoices`, `inventory`, `transactions` | Rekap keuangan yayasan, rincian tagihan siswa transparan. | 🟢 100% Terpadu di Keuangan |
| **15** | **Dauroh, Parenting & Sertifikasi** | Admin, Peserta, Santri | Pendaftaran acara dauroh / ujian kompetensi | • Pendaftaran peserta umum & santri.<br>• Ujian online kelulusan dauroh.<br>• Penerbitan e-sertifikat ber-QR code verifikasi. | `dauroh_events`, `dauroh_participants`, `certificates` | Sertifikat digital resmi ber-ID unik, rekap peserta dauroh. | 🟢 100% Mandiri & Otomatis |
| **16** | **Asisten AI Portal Web (24 Jam)** | Seluruh Pengguna | Ikon AI mengambang di pojok kanan bawah | • Memberikan panduan cepat fitur portal, jadwal, dan prosedur.<br>• Berbentuk laci bawah (*bottom sheet*) anti-distorsi layout.<br>• Tautan 1-klik ke chat WhatsApp resmi. | `knowledge_base`, Gemini AI API | Bantuan interaktif seketika di peramban web. | 🟢 100% Terkunci di Desktop & HP |
| **17** | **Pusat Masukan & Helpdesk Admin** | Seluruh Pengguna & Tim Admin | Keluhan/saran via chat WA bot (`!keluhan`, `!saran`) | • Pesan keluhan pengguna otomatis diklasifikasikan AI.<br>• Masuk ke antrean dashboard admin secara real-time.<br>• Admin dapat merespons dan hubungi pengguna via WA 1-klik. | `user_feedback` | Tiket kendala terpantau, status Ditinjau/Selesai, kepuasan sivitas. | 🟢 100% Live di Web & Bot |

---

## 🛡️ V. STANDARISASI ARSITEKTUR & KEAMANAN SISTEM

Sistem Portal Belajar Sahil telah memenuhi seluruh kriteria kepatuhan teknologi modern:

1. **Anti-Leakage Kunci Jawaban**:
   - Seluruh kunci jawaban kuis disaring secara ketat di sisi server (`src/app/api/quiz/[id]/route.ts`). Peramban siswa yang sedang mengerjakan ujian tidak akan pernah menerima kunci jawaban di dalam paket data JSON.
2. **Kalkulasi Nilai & Bisnis di Sisi Server (Server-First Logic)**:
   - Penghitungan nilai ujian, status keterlambatan, dan pencatatan presensi diproses 100% di Serverless Function backend, bukan di peramban klien.
3. **Penyelarasan Zona Waktu Asia/Jakarta (WIB / UTC+7)**:
   - Seluruh perbandingan jam (seperti batas terlambat 07.30 WIB dan jadwal pengingat 16.30 & 20.30 WIB) menggunakan konversi zona waktu Indonesia Barat terpusat (`src/lib/utils/date.ts`), mencegah anomali perbedaan waktu server hosting global.
4. **Penguncian Tata Letak Mobile (Anti Layout Shift & Auto-Zoom)**:
   - Skala viewport dikunci ketat (`maximumScale: 1, userScalable: false`).
   - Seluruh input form di perangkat seluler menggunakan ukuran font standar 16px untuk mencegah pembesaran otomatis layar oleh browser iOS Safari.
   - Jendela AI Chat Widget menggunakan model Bottom Sheet Drawer terisolasi dengan penguncian scroll background.
5. **Kebersihan Rute & Link Terpadu (Zero Dead-Links)**:
   - Rute warisan lama (`rekap-absen`, `inventory`, `tausiyah-sma`, `users`, `guru/kaldik`, `guru/jurnal`) telah dilengkapi mekanisme pengalihan otomatis (*graceful router redirect*) menuju pusat data terpadu sehingga tidak ada tautan buntu (404).

---

## 🎯 VI. KESIMPULAN KESIAPAN UNTUK YAYASAN

Seluruh alur kerja dari hulu ke hilir—mulai dari kurikulum & jadwal, pelaksanaan KBM & jurnal asatidzah, presensi kehadiran & kedisiplinan, penugasan & ujian interaktif, hingga penerbitan buku rapot dan pengelolaan SPP—telah **terhubung erat (terintegrasi) secara otomatis**. 

Sistem siap disajikan dalam forum presentasi pengurus yayasan sebagai wujud transparansi, efisiensi kerja asatidzah, dan peningkatan kualitas layanan pendidikan bagi para santri dan wali murid.
