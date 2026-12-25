# 📋 CHANGELOG & ARSIP PESAN SIAP SHARE
**Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)**

Dokumen ini mencatat seluruh riwayat pembaruan sistem dan memuat **kumpulan draf pesan siap share (WhatsApp broadcast)** untuk dibagikan kepada seluruh pengguna (Asatidzah, Santri, Wali Murid, dan Admin).

---

## 📢 ARSIP PESAN RILIS SIAP SHARE (WHATSAPP BROADCAST)

### 📌 [25 Desember 2026 - Rilis 57] Input Nilai Mapel Mode Per-Santri Kini Tersedia untuk MTI & Marwah
**Target Audiens**: Para Asatidzah Pengampu Mapel MTI, Marwah, SMA, & Tim Admin Portal Belajar Sahil  
**Kategori**: Perluasan Fitur Input Nilai Mapel Mode Per-Santri ke Jenjang MTI & Marwah

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah pengampu mata pelajaran MTI, Marwah, dan SMA serta Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, halaman **Input Nilai Mapel (Mode Fokus Per-Santri)** kini juga sudah bisa digunakan untuk jenjang **MTI & Marwah** (tidak hanya SMA saja):

📚 *YANG BARU* 📚
1. **Dukungan Penuh SMA, MTI & Marwah**:
   • Asatidzah yang mengajar di MTI/Marwah maupun SMA kini bisa berpindah jenjang (`SMA` / `MTI`) dan angkatan langsung di satu halaman **Input Nilai Mapel**.
   • Tombol **Input Nilai Mapel MTI** juga tersedia langsung dari halaman **Buku Rapot Diniyyah (MTI & Marwah)**, serta kartu pintasan di halaman Akademik kini berlabel **SMA & MTI**.
2. **Mode Fokus Per-Santri & Hemat Firebase**:
   • Lengkap dengan daftar santri, pencarian nama, multi-kolom Ujian (40%) & Tugas (30%), Kehadiran (20%), Adab (10%), serta tombol **Simpan Santri Ini** dan **Simpan & Lanjut →** yang langsung tersinkron ke Buku Rapot MTI & SMA.
   • Hanya menampilkan angkatan MTI/Marwah yang memiliki santri atau jadwal aktif agar tampilan tetap ringkas dan nyaman.

Silakan refresh halaman portal (`Ctrl+F5` atau tarik ke bawah di HP) untuk mencobanya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [25 Desember 2026 - Rilis 56] Mode Fokus Per-Santri Input Nilai Mapel SMA & Penghematan Read/Write Firebase
**Target Audiens**: Para Asatidzah Pengampu Mapel SMA & Tim Admin Portal Belajar Sahil  
**Kategori**: Penyempurnaan UX Input Nilai Mapel SMA & Optimasi Cache Database Firebase

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah pengampu mata pelajaran SMA dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, halaman **Input Nilai Mapel SMA** kini menggunakan **Mode Fokus Per-Santri** agar pengisian kelas dengan banyak santri (20+) jauh lebih cepat, rapi, tidak perlu scroll panjang, sekaligus menghemat beban pembacaan & penulisan Firebase:

🎯 *YANG BARU DI INPUT NILAI MAPEL SMA* 🎯
1. **Tampilan Fokus 1 Santri Sekaligus**:
   • Di laptop tersedia **daftar santri di sisi kiri** lengkap dengan pencarian nama, skor akhir langsung, dan tanda status (*Tersimpan / Belum disimpan*).
   • Di HP tersedia **bar pilih santri cepat** dengan dropdown + tombol `‹` / `›` dan pencarian nama (jika santri > 8).
2. **Simpan Langsung di Kartu Santri**:
   • Tidak perlu scroll ke paling bawah — tombol **Simpan Santri Ini** dan **Simpan & Lanjut →** langsung tersedia di bawah form nilai santri aktif.
   • Jika mengubah banyak santri sekaligus (misalnya lewat *Adab semua* atau *Tarik Ulang Portal*), tombol **Simpan Semua** otomatis muncul di bagian yang sama.
3. **Lebih Hemat Database Firebase**:
   • Simpan per-santri kini hanya menulis santri yang diubah saja tanpa menimpa santri lain.
   • Cache data nilai mapel dipisahkan dari cache utama rapot agar penyimpanan nilai tidak memicu pemuatan ulang ratusan data presensi/tugas di server.

Silakan refresh halaman Input Nilai Mapel SMA (`Ctrl+F5` atau tarik ke bawah di HP) untuk mencobanya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [25 Desember 2026 - Rilis 55] Perbaikan Bug Refresh & Hilangnya Kolom Baru di Input Nilai Mapel SMA
**Target Audiens**: Para Asatidzah Pengampu Mapel SMA & Tim Admin Portal Belajar Sahil  
**Kategori**: Perbaikan Bug Kritis (Reload Otomatis Saat Tambah Tugas/Ujian)

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah pengampu mata pelajaran SMA dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kendala pada halaman **Input Nilai Mapel SMA** di mana layar berkedip/refresh dan kolom baru hilang saat menekan tombol **+ Tambah Tugas** atau **+ Tambah Ujian** kini telah diperbaiki sepenuhnya:

🔧 *YANG DIPERBAIKI* 🔧
1. **Tidak Lagi Refresh Saat Tambah Kolom atau Terapkan Nilai**:
   • Memperbaiki pemicu reload otomatis dari sistem notifikasi (*toast*) yang sebelumnya memuat ulang halaman dan menghapus perubahan belum tersimpan setiap kali tombol **Tambah Tugas**, **Tambah Ujian**, **Terapkan Adab**, atau **Tarik Ulang Portal** ditekan.
2. **Sorotan & Fokus Otomatis ke Kolom Baru**:
   • Setelah menambah kolom **Tugas** atau **Ujian**, tampilan tabel di laptop otomatis bergeser ke kolom baru dan menyorot nama kolom agar langsung bisa diberi judul tanpa harus mencari ke kanan.
   • Di tampilan HP, kartu kolom baru juga diberi sorotan sementara agar langsung terlihat jelas.

Silakan refresh halaman Input Nilai Mapel SMA (`Ctrl+F5` atau tarik ke bawah di HP) lalu coba kembali.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [18 Desember 2026 - Rilis 54] Multi-Kolom Tugas & Tombol Tambah Ujian/Tugas Langsung di Kolom Penilaian Mapel SMA
**Target Audiens**: Para Asatidzah Pengampu Mapel SMA & Tim Admin Portal Belajar Sahil  
**Kategori**: Penyempurnaan Input Nilai Mapel SMA (Multi-Kolom Ujian & Tugas)

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah pengampu mata pelajaran SMA dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, halaman **Input Nilai Mapel SMA** kini sudah dilengkapi fitur tambah kolom **Tugas** (selain kolom **Ujian**) beserta pintasan tambah langsung di kolom penilaian:

➕ *YANG BARU DI INPUT NILAI MAPEL SMA* ➕
1. **Multi-Kolom Tugas (Bobot 30%)**:
   • Sebelumnya hanya kolom Ujian yang bisa ditambah/dikurangi, sedangkan nilai Tugas masih satu kotak tunggal.
   • Kini Asatidzah dapat menambah, mengganti nama label, maupun menghapus kolom **Tugas** (hingga 12 kolom tugas) layaknya kolom Ujian — sistem otomatis menghitung **Rata² Tugas** dan menyinkronkannya ke Buku Rapot SMA.
2. **Tombol Tambah Langsung di Kolom Penilaian**:
   • Di samping tombol **+ Tambah Ujian** dan **+ Tambah Tugas** pada toolbar atas, kini tersedia tombol **`+`** langsung di header kolom **Rata² Ujian** dan **Rata² Tugas** (tampilan laptop), serta tombol **`+ Ujian`** dan **`+ Tugas`** langsung di setiap bagian kartu santri (tampilan HP).
   • Setiap penambahan kolom langsung menampilkan notifikasi konfirmasi dan terdeteksi otomatis bila ada tugas atau ujian portal baru.

Silakan refresh halaman Input Nilai Mapel SMA (`Ctrl+F5` atau tarik ke bawah di HP) untuk mencobanya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 53] Auto-Save Pengisian Rapot Semua Jenjang (TK, SD, SMA, & MTI) Langsung ke Firebase
**Target Audiens**: Kepala Sekolah, Wali Kelas, Asatidzah, & Tim Admin (TK, SD, SMA, & MTI)  
**Kategori**: Keamanan Data, Auto-Save Langsung ke Database Firebase, & Perbaikan Sinkronisasi Edit Manual

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, Asatidzah, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, seluruh sistem penyimpanan **Buku Rapot di semua jenjang (TK, SD, SMA, & MTI)** kini telah diperkuat dengan **Auto-Save Langsung ke Firebase** agar Bapak/Ibu Ustadz & Ustadzah bisa mencicil pengisian rapot dari jauh hari dengan tenang tanpa khawatir perubahan hilang besoknya:

💾 *PENINGKATAN AUTO-SAVE & KEAMANAN DATA RAPOT SEMUA JENJANG* 💾
1. **Rapot TK (`tk_reports`)**:
   • Edit *Nama Ustadzah, Kepala Sekolah, Tanggal Rapot,* dan *Catatan Ustadzah* di panel **Atur Cetak** kini otomatis tersimpan ke Firebase + dilengkapi tombol **Simpan Pengaturan Cetak**.
   • Penyimpanan menggunakan ID dokumen tetap per santri, tahun ajaran, dan semester (mencegah tertimpanya data antar tahun ajaran).
2. **Rapot SD (`sd_reports`)**:
   • Pengaturan *Tempat/Tanggal TTD, Wali Kelas, Kepala Sekolah, Catatan Wali Kelas,* serta centang *Tampilkan Rekap Kehadiran* kini otomatis tersimpan ke Firebase.
3. **Rapot SMA & MTI (`diniyah_reports` + `subject_gradebooks`)**:
   • Perubahan *Program, Semester, Kelas/Angkatan, Tahun Ajaran, TTD, Adab,* dan *Kedisiplinan* di panel **Atur Cetak** otomatis tersimpan ke Firebase.
4. **Identitas & NIS Santri (Semua Jenjang)**:
   • Memperbaiki bug di editor *Identitas & NIS* (yang sebelumnya membuat tombol Simpan terkunci saat mengetik) serta menambahkan auto-save langsung ke koleksi utama `users`.
5. **Pengaman Otomatis Saat Menutup / Cetak / Unduh PDF**:
   • Setiap perubahan yang baru diketik otomatis tersimpan dalam ~1 detik, dan jika jendela pratinjau langsung ditutup, dicetak, atau diunduh PDF, sistem tetap memastikan seluruh perubahan masuk ke Firebase terlebih dahulu.

Silakan refresh halaman rapot (`Ctrl+F5` atau tarik ke bawah di HP) sebelum melanjutkan pengisian.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 52] Standarisasi Program Rapot (SMA / MTI) & Tombol Simpan Pengaturan Cetak ke Firebase
**Target Audiens**: Tim Admin, Wali Kelas, & Para Asatidzah Portal Belajar Sahil  
**Kategori**: Penyempurnaan Pratinjau Cetak Rapot & Persistensi Database Firebase

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Tim Admin, Wali Kelas, dan Para Asatidzah Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, pengelolaan cetak **Buku Rapot (SMA, MTI, & SD)** kini telah diperbarui agar label Program seragam dan setiap editan di panel **Atur Cetak** tidak lagi hilang saat halaman di-refresh:

📝 *YANG DIPERBARUI* 📝
1. **Label Program Rapot Otomatis Sesuai Jenjang**:
   • Rapot jenjang **SMA** kini otomatis menampilkan Program **SMA**, sedangkan **MTI / Marwah** otomatis menampilkan Program **MTI** (menggantikan label lama *Reguler* / *Non Reguler*), termasuk pembaruan seluruh 44 data rapot tersimpan di database.
2. **Tombol "Simpan Pengaturan Cetak" ke Firebase**:
   • Di dalam panel **Atur Cetak** (pada Pratinjau Rapot Diniyyah SMA/MTI maupun Rapot SD), kini tersedia tombol **Simpan Pengaturan Cetak**.
   • Perubahan manual pada Program, Semester, Angkatan/Kelas, Tahun Ajaran, Tempat & Tanggal TTD, Nama Direktur/Mudir/Kepsek, Nama Wali Santri/Wali Kelas, Catatan, serta status Adab & Kedisiplinan langsung tersimpan permanen ke Firebase tanpa menimpa nilai mapel yang sudah ada.

Silakan refresh halaman Buku Rapot (`Ctrl+F5` atau tarik ke bawah di HP) lalu gunakan tombol **Simpan Pengaturan Cetak** setelah mengubah data pada panel *Atur Cetak*.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 51] Pemfilteran Ketat Mapel Pengajar, Sinkronisasi Presensi & Tampilan Minimalis Input Nilai Mapel SMA
**Target Audiens**: Para Asatidzah Pengampu Mapel SMA & Tim Admin Portal Belajar Sahil  
**Kategori**: Perbaikan Alur Pengajaran, Akurasi Data Presensi/Ujian, & Perapian Tampilan Mobile/Desktop

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah pengampu mata pelajaran SMA dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, halaman **Input Nilai Mapel SMA** kini telah diperbarui agar jauh lebih tepat sasaran, minimalis, dan nyaman dibuka dari HP maupun laptop:

🧭 *YANG DIPERBAIKI* 🧭
1. **Hanya Menampilkan Kelas & Mapel yang Diampu**:
   • Sebelumnya, saat membuka kelas yang tidak memiliki jadwal mapel pengajar bersangkutan, sistem menampilkan seluruh mapel milik guru lain.
   • Kini akun Guru/Asatidzah hanya menampilkan kelas SMA dan mata pelajaran yang benar-benar diampu (sesuai jadwal & tugas), sementara Admin tetap dapat meninjau seluruh kelas dan mapel SMA.
   • Di **SMA Kelas 1**, mata pelajaran **Khat** dan **Imla'** otomatis terpisah agar selaras dengan struktur Buku Rapot SMA.
2. **Tampilan Minimalis & Rapi di HP**:
   • Pemilih kelas dan mata pelajaran diringkas menjadi deretan chip kompak satu panel tanpa tumpukan kartu panjang ke bawah.
   • Teks header tidak lagi terpotong di layar sempit, dan tombol Simpan di bagian bawah tidak tertutup navigasi seluler.
3. **Deteksi Ujian Portal Baru & Proteksi Perubahan**:
   • Apabila ada ujian portal baru setelah nilai pernah disimpan, muncul pemberitahuan untuk menariknya ke tabel tanpa menghapus nilai Adab atau kolom manual yang sudah ada.
   • Perhitungan kehadiran dan izin kini disinkronkan persis dengan Buku Rapot SMA, disertai konfirmasi sebelum berpindah kelas/mapel jika ada perubahan yang belum disimpan.

Silakan muat ulang halaman Akademik (`Ctrl+F5` atau tarik ke bawah di HP) lalu buka menu **Input Nilai Mapel SMA**.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 50] Perlindungan Nilai Manual & Sinkronisasi Aman pada Editor Rapot Diniyyah (SMA & MTI)
**Target Audiens**: Tim Admin & Para Asatidzah Pengampu Rapot Portal Belajar Sahil  
**Kategori**: Perbaikan Bug Sinkronisasi Nilai Manual, Cache Segarkan Data, & Notifikasi Simpan

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Tim Admin dan Para Asatidzah Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, telah dilakukan perbaikan penting pada fitur **Edit Buku Rapot Diniyyah (SMA, MTI, & Marwah)** agar nilai editan manual tidak lagi tertimpa oleh nilai otomatis saat melakukan sinkronisasi:

🛡️ *YANG DIPERBAIKI* 🛡️
1. **Nilai Manual & Guru Mapel Kini Terlindungi**:
   • Tombol **Sinkronkan Nilai Terbaru** di modal Edit Rapot kini hanya memperbarui mapel berstatus *Auto* dan menambahkan mapel baru.
   • Seluruh nilai yang sudah berstatus *Manual* atau *Guru Mapel* tetap aman dipertahankan (tidak tertimpa ulang). Jika ingin mengembalikan satu mapel tertentu ke hitungan sistem, gunakan tombol **Reset Auto** di baris mapel tersebut.
2. **Tombol "Segarkan Data" Kini Membypass Cache**:
   • Mengklik **Segarkan Data** di halaman Buku Rapot Diniyyah kini langsung membersihkan cache server sehingga hasil koreksi kuis terbaru langsung termuat akurat.
3. **Notifikasi Simpan Lebih Jelas**:
   • Jika terjadi kendala validasi/jaringan saat menyimpan rapot, peringatan langsung muncul di layar melalui notifikasi *toast* dan layar modal otomatis menggulir ke pesan error.

Silakan refresh halaman Buku Rapot (`Ctrl+F5` atau muat ulang di HP) sebelum melanjutkan pengeditan rapot.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 49] Penataan Ulang Alur Halaman Akademik (2 Grup Alur Kerja & Penghapusan Kartu Ganda)
**Target Audiens**: Para Asatidzah, Wali Kelas, & Tim Admin Portal Belajar Sahil  
**Kategori**: Penyederhanaan Alur Akademik & Keselarasan Desain Neumorphism

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah, Wali Kelas, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, halaman **Akademik & Evaluasi** (Guru maupun Admin) kini telah ditata ulang agar jauh lebih ringkas, tidak berulang-ulang, dan alurnya langsung mengikuti urutan kerja sehari-hari:

🧭 *ALUR BARU HALAMAN AKADEMIK* 🧭
1. **Grup 1 — KBM & Kebutuhan Harian**:
   • **Jurnal KBM**: Catat jurnal harian mengajar beserta sesi jadwal hari ini.
   • **Mapel Diampu / Silabus Mapel**: Pantau target bab & capaian kurikulum.
   • **Presensi & Absensi**: Pintasan langsung ke presensi harian guru & kelas.
2. **Grup 2 — Evaluasi, Tugas & Nilai**:
   • **Tugas & Ujian**: Daftar penugasan aktif sekaligus tombol **Buat Tugas / Soal AI** di dalamnya.
   • **Input Nilai Mapel SMA**: Rekap transparan 40% Ujian · 30% Tugas · 20% Kehadiran · 10% Adab yang langsung sinkron ke Rapot SMA.
3. **Lebih Ringkas Tanpa Kartu Ganda**: Kartu *Sesi Hari Ini* dan *Bank Soal AI* yang sebelumnya tumpang tindih kini dilebur ke dalam alur di atas sehingga tampilan di desktop maupun HP lebih lega, rapi, dan konsisten bertema *soft-neumorphism*.

Silakan refresh halaman Akademik (`Ctrl+F5` atau tarik ke bawah di HP) untuk mencoba tampilan terbarunya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 48] Halaman Khusus Input Nilai Guru Mapel SMA (Transparansi 40% Ujian · 30% Tugas · 20% Kehadiran · 10% Adab)
**Target Audiens**: Para Asatidzah Pengampu Mapel SMA, Wali Kelas SMA, & Tim Admin Akademik  
**Kategori**: Fitur Baru Penilaian Guru Mapel & Sinkronisasi Langsung ke Rapot SMA

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para Asatidzah pengampu mata pelajaran SMA dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, agar perhitungan nilai lebih transparan dan memudahkan guru mapel sebelum masuk ke Buku Rapot SMA, kini telah tersedia halaman khusus **Input Nilai Mapel** (`/dashboard/guru/nilai-mapel`):

📊 *FITUR INPUT NILAI GURU MAPEL SMA* 📊
1. **Cara Akses via Menu Akademik**: Buka menu **Akademik** lalu pilih kartu **Input Nilai Mapel** (atau tombol *Input Nilai Mapel SMA* di *Pusat Akademik Admin* maupun *Buku Rapot*). Menu utama di sidebar dan navigasi bawah HP tetap bersih tanpa tambahan item baru.
2. **Rumus Transparan Skala 100**:
   • **Nilai Ujian (40%)**: Otomatis menarik seluruh ujian dari portal (bisa lebih dari 1 ujian & ditambah kolom ujian lisan/tulis manual), lalu dihitung otomatis **rata-rata akhirnya**.
   • **Tugas Pekanan (30%)**: Otomatis menarik nilai Tugas Akhir Pekan (TAP) dari portal dan bisa disesuaikan oleh pengajar.
   • **Kehadiran (20%)**: Otomatis terhitung dari rekap presensi santri di portal dan bisa ditinjau ulang.
   • **Adab (10%)**: Kolom khusus penilaian adab dari guru mapel (tersedia fitur *Isi Adab Massal* untuk seluruh santri di kelas).
3. **Deteksi Mapel Jadwal vs Di Luar Jadwal**: Sistem otomatis menandai apakah mapel sesuai *Jadwal Kelas* atau terdeteksi *Di Luar Jadwal* agar tidak terjadi kekeliruan soal seperti mapel beda tingkat.
4. **Sinkron Langsung ke Rapot**: Setelah diklik **Simpan & Sinkronkan ke Rapot SMA**, nilai akhir langsung tercatat di **Buku Rapot SMA** maupun tampilan rincian nilai pada akun **Santri/Wali Murid**.

Silakan login ke portal dan me-refresh halaman (`Ctrl+F5` / tarik ke bawah di HP) untuk mulai mengisi nilai mapel SMA.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [17 Desember 2026 - Rilis 47] Arsip Rapot MTI Angkatan 1 (Semester Ganjil TA 2025/2026) Sudah Dapat Dilihat di Portal
**Target Audiens**: Santri MTI Angkatan 1 (Non Reguler), Pengurus, & Admin Akademik  
**Kategori**: Dokumentasi Arsip Nilai & Penyempurnaan Tampilan Rapot Masa Lalu

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Para santri Ma'had Ta'shil Ilmu (MTI) Angkatan 1, Asatidzah, dan Pengurus yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, seluruh data nilai **Rapot Semester Ganjil (Semester 6 - TA 2025/2026)** dari dokumen resmi *RAPOT SMT GANJIL NREG 01* kini telah diinput dan didokumentasikan ke dalam sistem **Portal Belajar Sahil**:

📜 *CARA MELIHAT ARSIP RAPOT SEBELUMNYA (SANTRI MTI ANGKATAN 1)* 📜
1. Login ke akun santri masing-masing di **Portal Belajar Sahil**.
2. Buka menu **Rapot Belajar**.
3. Di pojok kanan atas, klik pilihan **Periode** lalu ubah dari *Semester Aktif (Berjalan)* ke **`Semester 1 / Ganjil (Sem 6) - TA 2025/2026`**.
4. Seluruh rincian nilai mata pelajaran beserta **Nama Kitab**, **Predikat**, **Total Akhir**, **Laporan Kehadiran** (*Izin, Sakit, Alpha, Terlambat*), **Catatan Adab & Kedisiplinan**, **Pesan**, dan **Pengesahan** akan langsung tampil lengkap.

✨ *Pembaruan untuk Admin (`Arsip Rapot Lama`)*:
Admin kini dapat menekan ikon **Lihat Detail** pada daftar arsip untuk meninjau rincian kitab, nilai akhir, kehadiran, dan pengesahan setiap santri.

Apabila ada data nilai atau nama yang perlu disesuaikan, silakan hubungi tim Admin Akademik Sahil.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 46] Sinkronisasi 26 NIS Resmi Siswa SD & Penyederhanaan Label "Kelas: 1" di Rapot SD
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Sinkronisasi Data Induk Resmi & Kerapian Identitas Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, dua pembaruan data & tampilan pada **Buku Rapot SD** telah selesai diterapkan:

📘 *NIS RESMI SD & FORMAT KELAS RAPOT SD* 📘
1. **Sinkronisasi 26 NIS Resmi Siswa SD (`01001` s/d `01026`)**: Seluruh 26 Nomor Induk resmi siswa SD kelas 1 telah diperbarui ke database utama portal dan otomatis tampil di daftar rapot, ekspor Excel, tampilan wali murid, maupun cetakan PDF (*Nomor Induk*).
2. **Format Kelas Rapot Menjadi `Kelas : 1`**: Pada cetakan rapot PDF Halaman 1 (`Kelas : 1`), header Halaman 2 (`Kelas 1`), dan tampilan akun siswa/wali murid, penulisan kelas kini tampil ringkas tanpa pengulangan kata *SD*.

Silakan klik **Segarkan Data** pada halaman **Buku Rapot SD** (lalu *refresh* browser bila perlu) agar NIS terbaru `01001`–`01026` langsung muncul.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 45] Penghapusan Persentase Kehadiran (%) pada Rapot SD
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Penyempurnaan Informasi Kehadiran Orang Tua / Wali Murid SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, untuk mencegah kesalahpahaman di sisi orang tua/wali murid, angka **Persentase Kehadiran (%)** pada **Buku Rapot SD** kini telah dihapus:

📘 *PENGHAPUSAN PERSENTASE KEHADIRAN RAPOT SD* 📘
1. **Cetakan & Unduh PDF (`D. Rekap Kehadiran`)**: Bagian Rekap Kehadiran kini hanya menampilkan **Sakit**, **Izin**, dan **Tanpa Keterangan (Alpa)** tanpa baris *Persentase Kehadiran (%)*.
2. **Tampilan Rapot Akun Siswa/Wali Murid**: Kartu *Rekap Kehadiran Sekolah* di portal santri SD kini tidak lagi menampilkan persentase (%) agar fokus ke rincian *Sakit*, *Izin*, dan *Alpa*.

Silakan di-refresh halaman Buku Rapot SD (`Ctrl+F5` atau tarik ke bawah di HP) sebelum mencetak atau mengunduh PDF.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 44] Pemisahan Tab Rapot SMA & Diniyyah (4 Tab: TK · SD · SMA · Diniyyah) serta Label Kelas 1–3 SMA
**Target Audiens**: Admin Akademik, Wali Kelas SMA, & Asatidzah MTI / Marwah  
**Kategori**: Penyederhanaan Navigasi Jenjang Rapot & Penamaan Identitas SMA

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, Asatidzah, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, navigasi halaman **Buku Rapot** kini telah dirapikan menjadi **4 tab terpisah** agar pengelolaan masing-masing jenjang lebih fokus dan tidak bercampur (tanpa mengubah atau memengaruhi data nilai yang sudah diinput di database):

📋 *PEMISAHAN TAB RAPOT SMA & DINIYYAH* 📋
1. **Urutan 4 Tab Jenjang**: Kini tersedia **Rapot TK · Rapot SD · Rapot SMA · Rapot Diniyyah (MTI & Marwah)** yang terpisah dan langsung memfilter santri sesuai jenjangnya.
2. **Label "Kelas" (`Kelas 1 / 2 / 3`) Khusus SMA**: Pada cetakan PDF, *Atur Cetak*, dan *Modal Edit Nilai* santri SMA, kolom yang sebelumnya tertulis *Angkatan* kini otomatis tampil sebagai **Kelas** (`Kelas 1`, `Kelas 2`, atau `Kelas 3`).
3. **Database 100% Aman**: Seluruh nilai dan catatan manual SMA maupun MTI yang sedang dikerjakan tetap tersimpan utuh di tempatnya.

Silakan di-refresh halaman Portal Belajar Sahil (`Ctrl+F5` atau tarik ke bawah di HP) untuk melihat susunan 4 tab barunya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 43] Perbaikan Cetak & Unduh PDF Rapot SD dan SMA agar Tetap Tepat 2 Halaman A4
**Target Audiens**: Admin Akademik, Kepala Sekolah, Wali Kelas, & Asatidzah (SD & SMA)  
**Kategori**: Presisi Paginasi Cetak & Ekspor PDF A4

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, Asatidzah, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kendala hasil **Unduh PDF** atau **Cetak Langsung (`Ctrl+P`)** yang sebelumnya sempat meluap menjadi 3 halaman (padahal di pratinjau sudah 2 halaman pas) kini sudah kami perbaiki:

📄 *CETAK & UNDUH PDF PAS 2 HALAMAN A4* 📄
1. **Rapot SD Pas 2 Halaman Saat Print Maupun PDF**: Tinggi sel padat (*dense rows*) dan padding vertikal cetak pada Halaman 1–2 telah dikalibrasi ulang (margin kop & halaman kiri-kanan tetap **1 cm** serta spasi atas-bawah teks tetap nyaman dibaca), sehingga dokumen tidak meluap ke lembar ke-3 saat dicetak langsung.
2. **Rapot SMA Pas 2 Halaman Saat Unduh PDF**: Ekspor PDF untuk jenjang SMA kini otomatis menyesuaikan skala penuh per lembar A4 (`fitSinglePage`) agar tidak terpotong menjadi 3 halaman oleh margin otomatis.
3. **Tanpa Halaman Kosong Tambahan di Akhir Cetak**: Aturan *page-break* cetak dirapikan agar tidak menyisakan halaman kosong tambahan setelah halaman terakhir.

Silakan di-refresh halaman Buku Rapot (`Ctrl+F5` atau tarik ke bawah di HP) lalu coba *Unduh PDF* atau *Cetak Langsung*.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 42] Kustomisasi Tanggal TTD Semua Rapot (SD, TK, SMA, & MTI)
**Target Audiens**: Admin Akademik, Kepala Sekolah, Wali Kelas, & Asatidzah (SD, TK, SMA, & MTI)  
**Kategori**: Pengaturan Tanggal Pengesahan Rapot Terpusat

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, Asatidzah, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kini Admin dapat **mengatur tanggal tanda tangan (TTD) setiap rapot secara langsung** untuk seluruh jenjang (**SD**, **TK**, **SMA**, dan **MTI**) dari satu form terpusat:

📅 *KUSTOMISASI TANGGAL TTD SETIAP RAPOT* 📅
1. **Form Terpusat per Jenjang (`Edit Kop & Tanggal TTD`)**: Buka menu *Buku Rapot*, klik tombol **Edit Kop & Tanggal TTD**, pilih tab jenjang (`SD`, `TK / PAUD`, `SMA`, atau `MTI`), lalu pilih **Tanggal TTD Rapot** lewat kalender.
2. **Samakan ke Semua Jenjang / Otomatis Hari Ini**: Tersedia tombol **Samakan ke Semua Jenjang** jika tanggal pembagian rapot serentak, atau tombol **Otomatis Hari Ini** agar tanggal TTD otomatis mengikuti hari cetak.
3. **Pemilih Kalender Cepat di Pratinjau Cetak**: Saat membuka *Pratinjau Cetak* tiap santri (panel *Atur Cetak*), kini juga tersedia pemilih tanggal kalender di samping kolom *Tempat & Tanggal TTD* untuk penyesuaian per siswa bila diperlukan.

Silakan di-refresh halaman Portal Belajar Sahil (`Ctrl+F5` atau tarik ke bawah di HP) untuk mencoba pengaturannya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 41] Penambahan Margin Kop 1 cm & Penyeimbangan Spasi Atas-Bawah Tabel Rapot SD (Tetap 2 Lembar A4)
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Presisi Margin Cetak 1 cm & Keseimbangan Spasi Vertikal PDF Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tata letak cetak & ekspor PDF **Buku Rapot SD** kini telah dirapikan kembali agar lebih proporsional dan nyaman dibaca dalam 2 lembar A4:

📘 *PERAPIHAN MARGIN KOP & SPASI TABEL RAPOT SD* 📘
1. **Margin Kiri & Kanan 1 cm di Kop Surat**: Kop resmi kini memiliki jarak tepi kertas **1 cm (10mm)** di kiri dan kanan, sejajar rapi dengan tabel di bawahnya di Halaman 1 maupun Halaman 2.
2. **Spasi Atas-Bawah Teks Lebih Seimbang**: Jarak atas dan bawah (*space before & after*) pada kotak identitas, judul seksi A–F, serta seluruh sel tabel nilai dan pembiasaan adab dibuat seimbang sehingga teks tidak mepet ke garis batas.
3. **Tetap Pas 2 Lembar A4**: Ukuran huruf tetap terjaga rapi dan seluruh isi Halaman 1 & Halaman 2 tetap tercetak utuh tepat 2 lembar A4.

Silakan di-refresh halaman Buku Rapot SD (`Ctrl+F5` atau tarik ke bawah di HP) lalu coba *Pratinjau Cetak / Unduh PDF*.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 40] Perbaikan Tampilan Pratinjau Cetak Rapot di HP (Full-Screen + Tombol Zoom A4)
**Target Audiens**: Admin Akademik, Kepala Sekolah, Wali Kelas, & Asatidzah (SD, TK, SMA, & MTI)  
**Kategori**: Perbaikan Pengalaman Pengguna Mobile

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, Asatidzah, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tampilan **Pratinjau Cetak Rapot** (untuk jenjang **SD**, **TK**, **SMA**, dan **MTI**) ketika dibuka dari **HP / Ponsel** kini jauh lebih lega dan nyaman dilihat:

📱 *PEMBARUAN PRATINJAU RAPOT DI HP* 📱
1. **Layar Penuh Langsung Menampilkan Kertas Rapot**: Form pengaturan cetak (Tanggal, Nama Wali Kelas, Catatan, & Identitas/NIS) kini disembunyikan secara rapi di balik tombol **"Atur Cetak"** agar kertas rapot langsung terlihat penuh sejak pertama kali dibuka.
2. **Satu Alur Gulir (Scroll) & Header Ringkas**: Bila panel *Atur Cetak* dibuka, isiannya ikut terguling bersama dokumen sehingga tidak lagi menjepit kertas rapot di bagian bawah layar HP.
3. **Tombol Zoom A4 di Ponsel**: Tersedia tombol **"Pas Layar"** (otomatis muat 1 layar penuh) dan **"Perbesar 100%"** bila ingin membaca tulisan tabel rapot dengan ukuran penuh dan menggeser layar.

Silakan coba buka pratinjau rapot di HP setelah me-refresh browser. Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 39] Pembaruan Logo & Kop Rapot SD Menjadi "Sahabat Ilmu Islamic School"
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Identitas Resmi Kop & Logo Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kop surat dan logo resmi pada **Buku Rapot SD** kini telah diperbarui dengan menghapus unsur kata *Primary*:

📘 *PEMBARUAN KOP & LOGO RAPOT SD* 📘
1. **Logo Perisai Resmi**: Teks pada bagian bawah perisai kini tertulis **ISLAMIC SCHOOL** (tanpa kata *Primary*).
2. **Judul Kop & Footer Halaman**: Nama sekolah pada kop utama dan footer cetakan Halaman 1 & 2 kini tertulis **SAHABAT ILMU ISLAMIC SCHOOL**.

Silakan di-refresh halaman Buku Rapot SD (`Ctrl+F5` atau tarik ke bawah di HP) lalu cek *Pratinjau Cetak / Unduh PDF* agar gambar kop terbaru langsung termuat.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 38] Perbesaran & Perataan Simetris Rata-rata Nilai Akhir Rapot SD
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Fokus Tipografi & Simetri Tata Letak PDF Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tampilan bagian **Rata-rata Nilai Akhir** pada cetak & unduh PDF **Buku Rapot SD** Halaman 1 kini telah diperbesar dan dibuat simetris:

📘 *PENYEMPURNAAN RATA-RATA NILAI AKHIR RAPOT SD* 📘
1. **Ukuran Font Rata-rata Nilai Akhir Diperbesar**: Label, angka nilai akhir, dan predikat pada ringkasan nilai akhir Halaman 1 kini tampil lebih besar (`17px` teks & `22px` angka nilai) agar mudah terlihat saat dicetak, sementara ukuran font tabel dan bagian lainnya tetap seperti sebelumnya agar proporsi A4 tetap rapi.
2. **Posisi Simetris Horizontal & Vertikal**: Kotak *Rata-rata Nilai Akhir* beserta angka di dalamnya kini diposisikan tepat di tengah secara horizontal dan vertikal di antara tabel nilai dan footer halaman.

Silakan di-refresh halaman Buku Rapot SD (`Ctrl+F5` atau tarik ke bawah di HP) lalu coba *Pratinjau Cetak / Unduh PDF*.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 37] Penyesuaian Tanda Tangan Kepala Sekolah Rapot SD (Hanya Semester Genap / Kenaikan Kelas)
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Pengesahan & Tata Letak Tanda Tangan Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, pengesahan tanda tangan pada **Buku Rapot SD** kini telah disesuaikan dengan ketentuan semester:

📘 *TANDA TANGAN KEPALA SEKOLAH RAPOT SD* 📘
1. **Semester 1 (Ganjil)**: Kolom tanda tangan **Kepala Sekolah SD** dihilangkan pada cetakan PDF, tampilan akun santri, maupun editor pengesahan, sehingga lembar tanda tangan rapi menampilkan **Orang Tua / Wali Murid** dan **Guru / Wali Kelas** saja.
2. **Semester 2 (Genap / Kenaikan Kelas)**: Kolom tanda tangan **Kepala Sekolah SD** beserta input pengesahannya otomatis tampil kembali (3 kolom: *Orang Tua / Wali Murid*, *Kepala Sekolah SD*, dan *Guru / Wali Kelas*).

Silakan di-refresh halaman Buku Rapot SD (`Ctrl+F5` atau tarik ke bawah di HP) sebelum mencetak atau mengunduh PDF.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [16 Desember 2026 - Rilis 36] Penghapusan Kolom Hadir & Terlambat pada Buku Rapot SD
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Tim Admin SD Sahabat Ilmu  
**Kategori**: Penyederhanaan Rekap Kehadiran Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah, Wali Kelas, dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, sesuai masukan dari pihak SD, kolom **Hadir** dan **Terlambat** pada seluruh tampilan **Buku Rapot SD** kini telah dihapus sehingga rekap kehadiran rapot berfokus pada **Sakit**, **Izin**, dan **Alpa**:

📘 *PENYEDERHANAAN REKAP KEHADIRAN RAPOT SD* 📘
1. **Editor Nilai & Rapot SD**: Kolom *Hadir (Hari)* dan *Terlambat (Kali)* pada panel *Rekap Kehadiran* kini dihapus, menyisakan **Sakit**, **Izin**, dan **Alpa**.
2. **Tampilan Rapot Siswa/Wali Murid SD & Detail Rapot**: Kartu ringkasan kehadiran siswa serta detail modal rapot kini hanya menampilkan **Sakit**, **Izin**, dan **Alpa** (tanpa menampilkan jumlah *Hadir* maupun *Telat*).
3. **Ekspor Excel Rapot SD**: Kolom *Hadir (Hari)* pada file ekspor Excel rekap rapot SD telah dihapus.

Silakan di-refresh halaman Buku Rapot SD (`Ctrl+F5` atau tarik ke bawah di HP) untuk melihat pembaruannya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 35] Sinkronisasi NIS Manual Rapot TK ke Database Utama & Pembaruan NIS 12 Santri SMA
**Target Audiens**: Admin Akademik, Kepala Sekolah & Ustadzah TK, serta Wali Kelas SMA  
**Kategori**: Pengelolaan Nomor Induk (NIS) Terpusat & Sinkronisasi Rapot TK

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Kepala Sekolah TK, Ustadzah, Wali Kelas SMA, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kami telah memperbarui pengelolaan **Nomor Induk (NIS)** di Portal Belajar Sahil:

🪪 *PEMBARUAN NIS SMA & SINKRONISASI NIS RAPOT TK* 🪪
1. **Update NIS 12 Santri SMA (`R301`–`R503`)**: Seluruh 12 data NIS santri SMA Reguler Angkatan III, IV, dan V (`R301` s/d `R503`) telah diperbarui langsung di database utama dan otomatis tampil di rapot tanpa mengubah username login.
2. **Edit NIS Manual di Rapot TK Otomatis Masuk Database Utama**: Ustadzah / Kepala Sekolah TK maupun Admin kini dapat mengisi **Nomor Induk / NIS** langsung pada tab *5. Biodata & Parenting* di Editor Rapot TK maupun di panel identitas **Pratinjau Cetak Rapot TK**.
3. **Prioritas NIS Manual Lebih Kuat dari Default Sistem**: Setiap NIS manual yang disimpan dari rapot TK langsung tersimpan ke profil akun utama santri (`users.nomorInduk`) dan selalu diprioritaskan di atas ID/username bawaan sistem pada daftar siswa, lembar cetak cover/biodata PDF, maupun tampilan akun santri.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 34] Penyederhanaan Pengesahan Rapot MTI (Tanpa Kolom Orang Tua / Wali Santri)
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah MTI / Marwah  
**Kategori**: Tata Letak Pengesahan Rapot MTI

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Ma'had Ta'shil Ilmu (MTI) & Marwah yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, bagian pengesahan tanda tangan pada **Buku Rapot MTI & Marwah (1 Halaman A4)** kini disesuaikan agar lebih pas untuk santri dewasa:

✍️ *PENYESUAIAN TANDA TANGAN RAPOT MTI* ✍️
- Kolom **Mengetahui, Orang Tua / Wali Santri** (beserta input opsionalnya pada pratinjau cetak) kini ditiadakan khusus untuk jenjang **MTI / Marwah**.
- Lembar pengesahan tampil rapi dalam 2 kolom sejajar: **Pembina** di sebelah kiri dan **Tanggal + Direktur MTI (`Bintang Wira Dharma, B.A`)** di sebelah kanan.
- Untuk unit **SMA**, kolom tanda tangan Orang Tua / Wali Santri tetap tersedia seperti biasa.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 33] Penyesuaian Tahun Ajaran Rapot SD ke 2026/2027 (+ Migrasi 26 Data Rapot)
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Admin SD Sahabat Ilmu  
**Kategori**: Penyesuaian Tahun Ajaran & Migrasi Data Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah Kepala Sekolah, Wali Kelas, dan Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, seluruh data **Buku Rapot SD** yang sebelumnya tersimpan pada tahun ajaran `2024/2025` telah dipindahkan dan disesuaikan ke tahun ajaran berdirinya SD (`2026/2027`):

📅 *PEMBARUAN TAHUN AJARAN RAPOT SD* 📅
1. **Migrasi Seluruh 26 Rapot Siswa ke `2026/2027`**: Seluruh 26 data nilai, deskripsi capaian kompetensi, perkembangan pembiasaan/adab, catatan wali kelas, dan tanda tangan pengesahan pada Semester 1 telah dipindahkan utuh ke **TA 2026/2027** tanpa ada data yang hilang.
2. **Default & Pilihan Tahun Ajaran Mulai 2026/2027**: Halaman **Rapot SD** kini otomatis terbuka di `2026/2027`, dengan pilihan tahun ajaran berurutan mulai `2026/2027` ke depan (`2027/2028`, `2028/2029`, `2029/2030`).

Silakan refresh halaman Rapot SD dan cek kembali data rapot siswa. Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 32] Perbaikan Tab Editor Rapot TK, Penggabungan Hafalan ke Halaman Kehadiran, & Tanggal Rapot di Atas Kepala Sekolah
**Target Audiens**: Kepala Sekolah & Ustadzah TK Sahabat Ilmu  
**Kategori**: Perbaikan Tampilan Editor & Tata Letak Cetak Rapot TK

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah Kepala Sekolah dan Tim Guru TK Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tiga masukan terkait **Buku Rapot TK** sudah kami perbaiki dan perbarui di Portal Belajar Sahil:

📋 *PEMBARUAN RAPOT TK SAHABAT ILMU* 📋
1. **Tab Pindah Menu Editor Selalu Terlihat (Laptop & HP)**: Bar tab *1. 7 Aspek Perkembangan PAUD* s/d *5. Biodata & Parenting* di bagian atas form edit kini terkunci rapi (`wrap` otomatis) sehingga tidak lagi hilang/terpotong di laptop maupun HP.
2. **Surat Pendek & Doa Harian Digabung ke Lembar Kehadiran**: Kotak *Surat-Surat Pendek Terhafal* dan *Doa Harian & Hadits Pilihan* kini diletakkan di halaman penutup bersama *Informasi Kehadiran*, *Catatan Kesehatan*, *Parenting*, dan *Tanda Tangan* agar lebih hemat kertas dan tidak terpisah sendiri.
3. **Tanggal Rapot di Atas Kepala Sekolah Bisa Diubah**: Di atas kolom tanda tangan *Kepala Sekolah* pada lembar penutup kini tampil tanggal rapot (misal: `Semarang, 14 Desember 2026`) dan bisa langsung diubah lewat kolom **Tanggal Rapot** di pratinjau cetak maupun tab *Kehadiran & Catatan Ustadzah*.

Silakan di-refresh browsernya (`Ctrl+F5` atau tarik ke bawah di HP) lalu dicoba kembali. Jika ada masukan lain, silakan kabari kami ya Ustadzah.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 31] Perbaikan Tampilan Responsif Tablet pada Header & Tab Jenjang Buku Rapot
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah Portal Belajar Sahil  
**Kategori**: Perbaikan Tata Letak UI Tablet

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tampilan halaman **Buku Rapot** ketika dibuka di **tablet / layar menengah** (ketika sidebar aktif) kini sudah dirapikan:

📱 *PERBAIKAN TAMPILAN TABLET BUKU RAPOT* 📱
1. **Judul & Tombol Aksi Tidak Lagi Bertumpuk**: Judul, badge, dan keterangan di bagian atas kini terbentang penuh, sementara tombol aksi (`+ Input Nilai Offline`, `Arsip Nilai Lampau`, `Segarkan Data`, `Ekspor Excel`) otomatis turun rapi ke baris berikutnya tanpa menutupi teks atau terpotong ke kanan.
2. **Tab Jenjang Rapot Utuh**: Tab *Rapot Diniyyah*, *Rapot SD*, dan *Rapot TK* kini tampil sejajar dan penuh di layar tablet tanpa terpotong di tepi kanan.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 30] Pemisahan Mapel Khat & Imla' Rapot SMA Kelas 1 serta Satuan Terlambat "Kali"
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah Portal Belajar Sahil  
**Kategori**: Kelengkapan Nilai Rapot SMA Kelas 1 & Akurasi Satuan Keterlambatan

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kami telah memperbarui dua hal pada **Buku Rapot**:

📘 *PEMISAHAN KHAT & IMLA' (SMA KELAS 1) & SATUAN TERLAMBAT* 📘
1. **Mapel Khat & Imla' Dipisah (SMA Kelas 1)**: Nilai *Khat* dan *Imla'* kini tampil pada dua baris terpisah di Rapot SMA Kelas 1 (`Imla'` otomatis mengambil nilai kuis Imla' yang sudah ada, sedangkan `Khat` siap diisi tersendiri lewat Edit Nilai atau Input Nilai Manual Offline).
2. **Satuan Terlambat Menjadi "Kali"**: Pada bagian *Laporan Kehadiran* di cetakan PDF maupun modal edit rapot (Diniyyah & SD), hitungan keterlambatan kini tertulis dengan satuan **Kali** (misal: `28 Kali`), bukan *Hari*.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 29] Perapihan Posisi Tanda Tangan & Footer Rapot SD Mepet Batas Bawah A4
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Admin SD Sahabat Ilmu  
**Kategori**: Presisi Tata Letak Cetak PDF Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah dan Tim Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tata letak cetak dan ekspor PDF **Buku Rapot SD** (Halaman 1 & Halaman 2) kini juga telah dirapikan mengikuti standar kertas A4 penuh:

🖨️ *PERAPIHAN TATA LETAK CETAK RAPOT SD* 🖨️
- **Tanda Tangan & Footer Mepet Batas Bawah A4**: Kolom tanda tangan *Orang Tua / Wali Murid*, *Kepala Sekolah SD Sahil* (`Nisa Taqina, S.Gz., S.Pd., M.M.`), *Guru / Wali Kelas* (`Maryam Dzubyan, S.E`), serta catatan kaki halaman 1 dan 2 kini otomatis rata menempel rapi ke batas bawah kertas A4 tanpa ruang kosong berlebih.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 28] Perapihan Posisi Tanda Tangan & Footer Rapot MTI Mepet Batas Bawah A4
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah MTI / Marwah  
**Kategori**: Presisi Tata Letak Cetak PDF Rapot MTI

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Ma'had Ta'shil Ilmu (MTI) & Marwah yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tata letak **Buku Rapot MTI & Marwah (1 Halaman A4)** telah dirapikan lagi agar hasil cetak maupun unduhan PDF tampil lebih proporsional:

🖨️ *PERAPIHAN TATA LETAK CETAK RAPOT MTI* 🖨️
- **Tanda Tangan & Footer Mepet Batas Bawah Kertas**: Kolom tanda tangan Pembina, Direktur MTI (`Bintang Wira Dharma, B.A`), Wali Santri, serta footer Arab kini otomatis menempel rapi di bagian bawah halaman A4 tanpa jarak kosong berlebih.
- **Label `RAPOT NILAI` Utuh**: Judul `RAPOT NILAI` di kanan atas tidak lagi terpotong saat diekspor ke PDF.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 27] Penyesuaian Nama & Jabatan Direktur MTI pada Buku Rapot
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah MTI / Marwah  
**Kategori**: Pengesahan Tanda Tangan Rapot MTI

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Ma'had Ta'shil Ilmu (MTI) & Marwah yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, pengesahan tanda tangan pimpinan pada **Buku Rapot MTI & Marwah** kini telah disesuaikan secara otomatis:

✍️ *PENYESUAIAN PENGESAHAN DIREKTUR MTI* ✍️
- **Jabatan**: `Direktur MTI`
- **Nama**: `Bintang Wira Dharma, B.A`
- Otomatis muncul pada pratinjau cetak/PDF A4 1 halaman, modal edit nilai rapot MTI, tampilan rapot siswa, serta konfigurasi Kop Resmi MTI (`settings/rapot_kop`).
- Untuk unit **SMA**, nama dan jabatan Kepala SMA / Mudir Ma'had tetap tidak berubah.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 26] Rapot MTI & Marwah 1 Halaman A4 Tanpa Bagian Hafalan / Mutun
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah MTI / Marwah  
**Kategori**: Penyederhanaan Format Cetak & Tampilan Rapot MTI

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Ma'had Ta'shil Ilmu (MTI) & Marwah yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, format **Buku Rapot MTI & Marwah** kini telah disesuaikan agar lebih ringkas dan sesuai dengan kurikulum yang berjalan:

📄 *PEMBARUAN RAPOT MTI & MARWAH (1 HALAMAN A4)* 📄
1. **Tanpa Bagian Hafalan / Mutun**: Mata pelajaran *Tahfidz Al-Qur'an* dan *Tahfiz Matan / Mutun* telah dihapus dari daftar mapel MTI, editor nilai rapot, tampilan cetak/PDF, serta halaman Rapot Siswa MTI/Marwah.
2. **Format Cetak Resmi 1 Halaman A4**: Seluruh elemen rapot MTI/Marwah (Kop Resmi, Identitas Santri, Tabel Nilai Kitab & Total Akhir, Laporan Kehadiran, Catatan Keadaan Siswa, Pesan, Keterangan Predikat, Tanda Tangan Pembina/Mudir/Wali Santri, & Footer Arab) kini tertata rapi dalam **1 halaman A4 penuh** baik untuk fitur **Cetak (Ctrl+P)** maupun **Unduh PDF Langsung**.
3. **Rapot SMA Tetap 2 Halaman**: Format rapot unit **SMA** tidak berubah dan tetap menampilkan bagian Tahfidz Qur'an & Mutun pada halaman 2.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 25] Penambahan Mata Pelajaran Bahasa Inggris dari Jadwal ke Rapot SMA
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah SMA Sahabat Ilmu  
**Kategori**: Kelengkapan Mata Pelajaran Rapot SMA

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, mata pelajaran **Bahasa Inggris** (jadwal *Ustadz Mohammed Shamim Hanif, Lc* pada **SMA Kelas 1, Kelas 2, dan Kelas 3**) kini otomatis ditampilkan pada **Buku Rapot SMA** (halaman Admin Rapot & Rapot Belajar Siswa):

📘 *PEMBARUAN MAPEL BAHASA INGGRIS RAPOT SMA* 📘
- **Otomatis Muncul dari Jadwal**: Mapel *Bahasa Inggris* tidak lagi tersaring dari daftar rapot SMA.
- **Siap Diinput Nilainya**: Karena belum ada penugasan/ujian online *Bahasa Inggris* di portal, sementara tampil sebagai **Belum Dinilai (`-`)** dan tidak memengaruhi rata-rata akhir sampai nilai diisi lewat **Edit Nilai** atau **Input Nilai Manual Offline**.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 24] Penyesuaian Penulisan Nama Tanda Tangan Wali Kelas & Kepala Sekolah pada Rapot SD
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Admin SD Sahabat Ilmu  
**Kategori**: Format Penulisan Pengesahan Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah dan Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, penulisan nama pada bagian pengesahan (tanda tangan **Wali Kelas** dan **Kepala Sekolah**) di **Buku Rapot SD** kini telah disesuaikan agar langsung menampilkan nama lengkap dan gelar akademik tanpa sapaan "Ustadzah":

✍️ *PENYESUAIAN TANDA TANGAN RAPOT SD* ✍️
- **Wali Kelas**: `Maryam Dzubyan, S.E`
- **Kepala Sekolah**: `Nisa Taqina, S.Gz., S.Pd., M.M.`
- Berlaku di seluruh lembar cetak PDF, modal edit, tampilan rapot siswa, serta seluruh 26 data rapot SD yang sudah tersimpan.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 23] Sinkronisasi Otomatis Nilai Ujian & Mapel Revisi pada Buku Rapot Diniyyah
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah Portal Belajar Sahil  
**Kategori**: Akurasi & Sinkronisasi Real-Time Nilai Rapot Diniyyah

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kami telah memperbaiki bug sinkronisasi nilai pada **Buku Rapot Diniyyah** agar nilai ujian susulan maupun revisi nama mata pelajaran (misal *Fiqh 01 -> Fiqh 02*) langsung tercermin di rapot santri tanpa tertahan data lama:

🔄 *PERBAIKAN SINKRONISASI NILAI RAPOT* 🔄
1. **Mode Auto vs Manual per Baris Mapel**: Mengedit judul kitab atau catatan lain pada modal Edit Rapot kini tidak lagi membekukan angka nilai mata pelajaran lain. Nilai tetap bertanda **Auto** (mengikuti hasil ujian & tugas terbaru secara real-time), sedangkan angka yang sengaja diubah admin ditandai **Manual** agar aman dari penimpaan.
2. **Mapel Baru & Revisi Otomatis Muncul**: Mata pelajaran baru atau yang direvisi dari ujian (seperti *Fiqh 02* pada SMA Kelas 3) otomatis muncul ke rapot santri meskipun rapot santri tersebut sudah pernah diedit sebelumnya.
3. **Tombol Sinkronkan Nilai Terbaru & Pembaruan Cache**: Tersedia tombol **"Sinkronkan Nilai Terbaru"** dan **"Reset Auto"** di modal Edit Rapot, serta pembersihan cache server otomatis tiap kali guru merevisi mapel/soal atau admin menyimpan nilai offline.
4. **Data Rapot Lama Sudah Disinkronkan**: Seluruh data rapot santri SMA Kelas 2 dan Kelas 3 yang sempat tertahan nilainya (termasuk *Fiqh 02* dan *Fiqh 03 Part II*) sudah disinkronkan ulang ke nilai ujian terbaru.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 22] Bagian Setoran Mutun Rapot Diniyyah Otomatis Disembunyikan Jika Belum Ada Data
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah Portal Belajar Sahil  
**Kategori**: Kebersihan Tampilan & Cetak Buku Rapot Diniyyah

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tampilan **Buku Rapot Diniyyah** (Halaman 2 Cetak PDF, Modal Edit Nilai, & Tampilan Siswa) telah dirapikan untuk bagian **Tahfidz Mutun Tholabil Ilmi**:

📜 *PERBAIKAN BAGIAN SETORAN MUTUN* 📜
- Data contoh bawaan Mutun tidak lagi muncul otomatis bila santri belum memiliki setoran mutun.
- Jika belum ada setoran mutun yang diinput, bagian **Laporan Perkembangan Tahfidz Mutun Tholabil Ilmi** otomatis tidak ditampilkan saat cetak/unduh PDF maupun di halaman Rapot Siswa.
- Admin/ustadz tetap dapat menambahkannya kapan saja melalui menu **Edit Nilai -> Tahfidz Qur'an & Mutun -> Tambah Baris Mutun**.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 21] Bebas Wajib Jurnal Otomatis saat Agenda Khusus (Classmeeting, Rihlah, Rapotan, dll.)
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah Portal Belajar Sahil  
**Kategori**: Kalender Akademik & Pengisian Jurnal KBM

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kami telah memperbarui integrasi **Kalender Akademik (Kaldik)** dengan sistem **Jurnal KBM Guru** dan **Pengingat Admin**:

📅 *BEBAS WAJIB JURNAL SAAT AGENDA KHUSUS* 📅
1. **Otomatis Tanpa Jurnal**: Saat admin menetapkan agenda non-KBM di Kaldik seperti *Classmeeting*, *Rihlah*, *Pembagian Rapot*, *Haflah/Wisuda*, *Dauroh*, atau *Lomba*, jadwal KBM reguler pada tanggal tersebut otomatis dibebaskan dari kewajiban mengisi jurnal.
2. **Pengingat & Action Center Tidak Menagih**: Daftar "Ustadz Belum Mengisi Jurnal" di Dashboard Admin, Action Center, Kalender Guru, serta email pengingat otomatis tidak lagi menagih sesi pada hari agenda khusus berlangsung.
3. **Kontrol Penuh di Kaldik**: Tersedia opsi *"Tanpa wajib isi jurnal KBM (agenda khusus / non-KBM)"* pada form Tambah/Edit Agenda Kaldik agar admin dapat mengaktifkan atau menonaktifkannya kapan saja secara fleksibel, langsung aktif seketika.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 20] Daftar Mapel Default Rapot SMA Otomatis Mengambil dari Jadwal Pelajaran
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah SMA Sahabat Ilmu  
**Kategori**: Otomatisasi & Kelengkapan Daftar Mapel Rapot SMA

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, modul **Buku Rapot SMA** (halaman Admin Rapot & Rapot Belajar Siswa) kini telah diperbarui agar daftar mata pelajaran default **otomatis mengikuti jadwal pelajaran resmi masing-masing kelas**:

📚 *PEMBARUAN RAPOT DINIYYAH SMA* 📚
1. **Otomatis Tampil dari Jadwal Kelas**: Seluruh mata pelajaran Diniyyah Kitab pada jadwal SMA Kelas 1, 2, dan 3 kini otomatis tampil di tabel rapot meskipun belum dibuatkan tugas/ujian online di portal.
2. **Filter Cerdas & Anti-Dobel**: Mata pelajaran umum dan Tahfidz/Mutun (Bagian B) tetap tersaring otomatis dari tabel Kitab Bagian A, sedangkan mapel yang sudah punya nilai tugas/ujian tetap tergabung rapi tanpa duplikasi baris.
3. **Aman untuk Mapel Belum Dinilai**: Mapel dari jadwal yang belum memiliki tugas/ujian atau belum diisi nilainya ditandai sebagai *Belum Dinilai* (`-`) dan **tidak menurunkan** rata-rata akhir santri sampai admin/guru mengisikan nilainya.

Silakan cek dan lengkapi nilai melalui menu **Rapot** -> **Edit Nilai**. Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [14 Desember 2026 - Rilis 19] Perbaikan Deduplikasi Perhitungan Sakit & Izin pada Rekap Rapot
**Target Audiens**: Admin Akademik, Wali Kelas, & Asatidzah Portal Belajar Sahil  
**Kategori**: Akurasi Rekap Kehadiran Rapot

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kami telah memperbaiki perhitungan rekap kehadiran (**Hadir, Terlambat, Sakit, Izin, Alpa**) pada modul **Buku Rapot** (Diniyyah, SD, dan halaman Rapot Siswa) agar jauh lebih akurat:

📊 *PERBAIKAN ANTI-HITUNG GANDA KEHADIRAN* 📊
- Data presensi kini otomatis dideduplikasi **1 catatan per hari (per tanggal)** sehingga input manual admin dan persetujuan izin pada tanggal yang sama tidak lagi terhitung ganda.
- Data izin yang sudah disetujui dan tercatat di tabel presensi tidak lagi dihitung ulang dari tabel pengajuan izin (*anti double/triple count*).

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [12 Desember 2026 - Rilis 18] Rubrik Resmi Karakter & Pembiasaan SD (6 Aspek × 3 Kategori)
**Target Audiens**: Kepala Sekolah, Wali Kelas, & Asatidzah SD Sahabat Ilmu  
**Kategori**: Standardisasi Rubrik Penilaian Karakter Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah dan Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, bagian **C. Perkembangan Pembiasaan dan Adab** pada **Buku Rapot SD** kini telah disesuaikan sepenuhnya dengan **Panduan Resmi Penilaian Karakter dan Pembiasaan Siswa** dari Kepala Sekolah:

📋 *1. 6 ASPEK RESMI PEMBIASAAN & KARAKTER* 📋
1. Adab Islami
2. Adab kepada Guru dan Teman
3. Kedisiplinan
4. Kemandirian
5. Tanggung Jawab dan Kepedulian
6. Pengendalian Diri

🏷️ *2. 3 KATEGORI RESMI & KETERANGAN BAKU OTOMATIS* 🏷️
- Setiap aspek menggunakan 3 kategori baku: **Berkembang dengan Baik**, **Berkembang Sesuai Harapan**, dan **Memerlukan Pendampingan**.
- Kolom **Keterangan** otomatis terisi sesuai kalimat resmi panduan saat kategori dipilih maupun pada seluruh 26 data rapot SD yang sudah tersimpan (tinggal disesuaikan pada aspek *Adab Islami* jika perlu perubahan kategori per santri).

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [12 Desember 2026 - Rilis 17] Perbaikan Cetak Langsung Anti-Blank, PDF SD Pas 2 Halaman A4, & Keterangan Otomatis Adab/Pembiasaan
**Target Audiens**: Wali Kelas, Asatidzah, & Admin Akademik Portal Belajar Sahil  
**Kategori**: Penyempurnaan Cetak Langsung, Unduh PDF, & Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, fitur cetak dan unduh PDF **Buku Rapot** telah disempurnakan kembali untuk kenyamanan pembagian rapot:

🖨️ *1. PERBAIKAN CETAK LANGSUNG (CTRL+P / PRINT)* 🖨️
- Mengatasi halaman putih kosong (*blank*) saat mencetak langsung dari browser sehingga lembar rapot kini tampil utuh sesuai halaman A4.

📄 *2. PDF RAPOT SD PAS 2 HALAMAN (TANPA BARIS TERPOTONG)* 📄
- Merapikan kepadatan tabel mapel Diniyyah & Nasional serta mengunci penyesuaian skala per lembar A4 agar baris mapel terakhir (seperti PJOK & Seni Rupa) tidak terbelah ke halaman tambahan.

📝 *3. KETERANGAN OTOMATIS PEMBIASAAN & ADAB (BAGIAN C)* 📝
- Kolom **Keterangan** pada bagian *C. Perkembangan Pembiasaan dan Adab* otomatis terisi kalimat deskripsi sesuai capaian yang dipilih guru (**Sangat Baik**, **Baik**, **Cukup**, **Perlu Bimbingan**) dan tetap dapat diedit manual jika perlu penyesuaian khusus.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [12 Desember 2026 - Rilis 16] Penyeragaman Wali Kelas, Kepala Sekolah, & Nama Mapel Diniyyah Rapot SD
**Target Audiens**: Wali Kelas, Asatidzah, & Admin SD Islam Sahabat Ilmu  
**Kategori**: Penyempurnaan Data & Format Buku Rapot SD

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, data pengesahan dan daftar mata pelajaran pada **Buku Rapot SD** kini telah diseragamkan secara menyeluruh:

✍️ *1. DATA PENGESAHAN RESMI RAPOT SD* ✍️
- **Wali Kelas**: Ustadzah Maryam Dzubyan, S.E
- **Kepala Sekolah**: Ustadzah Nisa Taqina, S.Gz., S.Pd., M.M.

📚 *2. PENYERAGAMAN NAMA MAPEL DINIYYAH* 📚
- Penamaan mata pelajaran Diniyyah untuk seluruh santri SD kini seragam (**Tahfidz**, **Tahsin**, **Aqidah Akhlak**, **Fiqih**, **Al-Quran Hadits**, dan **Bahasa Arab**) termasuk data rapot yang sudah tersimpan sebelumnya.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [12 Desember 2026 - Rilis 15] Perlindungan Anti-Timpa Jawaban Ujian, Auto-Deteksi Mode Review, & Tampilan Waktu Submit WIB
**Target Audiens**: Seluruh Asatidzah, Santri, & Wali Murid Portal Belajar Sahil  
**Kategori**: Keamanan & Integritas Pengerjaan Ujian/Tugas

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah, Santri, dan Wali Murid Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kami telah memperbarui sistem pengerjaan **Tugas & Ujian Online** agar jauh lebih aman dari risiko jawaban tertimpa secara tidak sengaja:

🛡️ *1. PENGAMAN ANTI-TIMPA (1 KALI KIRIM)* 🛡️
- Jawaban yang sudah berhasil dikirim tidak lagi bisa tertimpa apabila halaman ujian terbuka kembali tanpa sengaja (misal melalui tombol Back browser atau widget kalender).

🔍 *2. OTOMATIS MASUK MODE HASIL & INFO WAKTU WIB* 🔍
- Setiap kali santri membuka kembali halaman tugas/ujian yang sudah dikumpulkan, sistem otomatis menampilkan **Mode Review (Hasil & Pembahasan)** beserta informasi durasi dan **jam pengiriman dalam WIB**, bukan lembar soal kosong lagi.
- Jika terdapat riwayat timer lokal yang sudah kedaluwarsa, penghitung waktu otomatis disetel ulang secara akurat.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [11 Desember 2026 - Rilis 14] Penghapusan Peringkat Kelas pada Kertas Cetak Rapot SD
**Target Audiens**: Seluruh Asatidzah & Admin Akademik SD Sahabat Ilmu  
**Kategori**: Penyempurnaan Format Cetak Rapot

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah dan Admin SD Sahabat Ilmu yang dirahmati Allah Ta'ala, 🌿

Sebagai penyempurnaan format cetak **Buku Rapot Sekolah Dasar**, baris **Peringkat Kelas** kini telah dihilangkan dari lembar kertas cetak rapot (digantikan tampilan informasi **Semester** agar kolom identitas tetap rapi).

Catatan peringkat tetap tersedia pada rekap internal guru/admin apabila dibutuhkan, sementara lembaran rapot yang dicetak atau dibagikan ke wali murid bersih tanpa pencantuman peringkat.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [11 Desember 2026 - Rilis 13] Design System Figma, Primitif UI Bersama, & Standardisasi Menyeluruh Halaman Dashboard
**Target Audiens**: Tim Admin & Pengelola Portal Belajar Sahil  
**Kategori**: Konsistensi Antarmuka (UI/UX) & Design System

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, seluruh halaman dashboard Portal Belajar Sahil kini telah diselaraskan dengan **Figma Design System** dan **komponen UI bersama** agar tampil konsisten di Mode Terang maupun Gelap:

🎨 *1. FIGMA DESIGN SYSTEM & BLUEPRINT HALAMAN* 🎨
- Seluruh token warna Mode Terang & Gelap (`bg/surface`, `brand/primary`, `semantic/*`), radius sudut, komponen standar (`Button`, `StatusBadge`, `Input`, `PageHeader`, `SurfaceCard`, `EmptyState`), dan blueprint tata letak halaman standar kini terdokumentasi rapi di Figma.

🧩 *2. KOMPONEN BERSAMA & STANDARDISASI 15 HALAMAN DASHBOARD* 🧩
- Komponen bersama (`SurfaceCard`, `PageHeader`, `StatusBadge`, `EmptyState`) tersedia di `src/components/ui/` untuk menjaga konsistensi jarak, kartu, header, lencana status, dan state kosong/error.
- Seluruh 15 halaman dashboard prioritas (mulai dari Pusat Notifikasi Admin, Mutabaah & Keuangan Santri/Guru, Jadwal, Bank Materi, Akademik, Dauroh, Arsip Pembelajaran, Keuangan & Logistik, hingga header & viewport Rapot Diniyyah/TK/SD) kini memakai token `m3-*` dan komponen bersama, sementara layout cetak kertas putih A4/kwitansi tetap terjaga rapi.

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [11 Desember 2026 - Rilis 12] Pratinjau Soal Per 4 Butir & Teks Arab Lebih Besar pada Pembuat/Edit Ujian
**Target Audiens**: Seluruh Asatidzah (Ustadz & Ustadzah) Portal Belajar Sahil  
**Kategori**: Kenyamanan Review Soal Ujian & Tugas Akhir Pekan

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tampilan **Pratinjau & Edit Butir Soal** di menu **Akademik Guru (Buat Tugas / Ujian & Edit Soal)** kini telah diperbarui agar jauh lebih nyaman saat memeriksa soal berbahasa Arab maupun soal berjumlah banyak:

✨ *1. HURUF ARAB LEBIH BESAR & RATA KANAN OTOMATIS (RTL)* ✨
- Teks soal, pilihan jawaban, hingga pedoman isian yang memuat huruf Arab otomatis tampil dengan **font Arab yang lebih besar dan jelas** (`font-arabic` + arah kanan-ke-kiri / RTL) agar asatidzah mudah mengecek harakat dan mencegah typo sebelum soal diterbitkan.
- Tersedia pengatur ukuran huruf cepat (**Arab: A / A+ / A++**) di bagian atas pratinjau sesuai kenyamanan mata.

✨ *2. TAMPILAN RINGKAS PER 4 SOAL (GESER HALAMAN)* ✨
- Daftar soal kini ditampilkan **4 butir per halaman** (`1–4`, `5–8`, `9–12`, dst.) lengkap dengan tombol **4 Sebelumnya** & **4 Selanjutnya** serta pil lompat nomor soal, sehingga tidak perlu lagi menggulir layar terlalu panjang ke bawah.
- Jika diperlukan, tetap tersedia tombol **Tampilkan Semua** untuk melihat seluruh soal dalam satu daftar.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [11 Desember 2026 - Rilis 11] Aset 16 Kitab Muqorror MTI & SMA: Klik Cepat Capaian Harian Jurnal & Rujukan Ujian AI
**Target Audiens**: Seluruh Asatidzah MTI, SMA, Marwah, dan Tim Admin Portal Belajar Sahil  
**Kategori**: Pintasan Jurnal KBM 16 Kitab Muqorror & Generator Ujian AI Berbasis Kitab

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah Pengampu MTI, SMA, Marwah, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, seluruh **16 kitab muqorror utama MTI & SMA** kini sudah terintegrasi langsung ke dalam Portal Belajar Sahil untuk mempercepat pengisian jurnal harian maupun pembuatan soal ujian AI:

✨ *1. KLIK CEPAT CAPAIAN HARIAN DI JURNAL KBM* ✨
- Saat mengisi **Jurnal KBM** (di Beranda Guru maupun menu Aktivitas Akademik), ustadz/ustadzah jenjang **MTI, SMA, dan Marwah** kini mendapatkan panel **Klik Cepat Muqorror (16 Kitab)**.
- Sistem otomatis mengenali kitab sesuai mata pelajaran yang dipilih (termasuk *Al-Khulashah Nahwiyah, Al-Ajurumiyyah, Mukhtashar Sharaf, Qawaid Arba' & Ushul Tsalatsah, Ta'lim Al-Ahibb, Tafsir Fatihah & Qishar, Manhajus Salikin, Al-Munirah Sirah, Kitab Tauhid, Ushul fi At-Tafsir, Risalah Da'wah, Risalah Lathifah, Al-Wasithiyyah, Kasyfu Syubhat, Mandzumah Qawaid Fiqhiyyah 49 Bait, dan Musthalah Hadits*).
- Cukup **1 klik pada bab atau rentang halaman** untuk mengisi otomatis judul topik dan nomor halaman jurnal, lengkap dengan tombol **Pratinjau Teks Kitab** untuk mengecek matan Arabnya secara langsung.

✨ *2. ASET RUJUKAN SIAP PAKAI UNTUK UJIAN AI* ✨
- Saat membuat tugas/ujian pada mode **Generator AI (Dari Bank Materi)** di menu **Akademik Guru** maupun **Ujian Dauroh Admin**, tersedia grup **Kitab Muqorror MTI & SMA (16 Kitab Siap Pakai)**.
- Ustadz/ustadzah tinggal memilih kitab dan menekan chip **Klik Cepat Bab / Rentang Halaman** — AI akan meracik soal merata dari rentang halaman matan kitab yang dipilih tanpa perlu mengunggah file `.txt` secara manual lagi.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [09 Desember 2026 - Rilis 10] Pembaruan Format Resmi Rapot (MTI, SD, dan TK 6 Halaman) & Fitur Tarik-untuk-Segarkan
**Target Audiens**: Seluruh Asatidzah, Wali Kelas TK/SD/MTI, dan Admin Portal Belajar Sahil  
**Kategori**: Format Resmi Rapot Lembaga, Upload Dokumentasi TK, & Performa Portal

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah, Wali Kelas, dan Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, telah hadir pembaruan besar pada modul **Buku Rapot (MTI, SD, dan TK)** serta peningkatan kecepatan portal:

✨ *1. FORMAT RESMI RAPOT MTI, SD, DAN TK (CETAK PRESISI A4)* ✨
- Tampilan pratinjau & cetak PDF rapot kini menggunakan **Kop Resmi masing-masing lembaga (MTI, SD, dan TK)** dengan skala **A4 presisi** sehingga hasil cetak sama persis dengan pratinjau.
- Tersedia opsi cetak per bagian (ceklis halaman) pada Rapot TK dan pengaturan tampil/sembunyi rekap kehadiran pada Rapot SD agar tanda tangan tidak terpotong ke halaman berikutnya.

✨ *2. RAPOT TK 6 HALAMAN: ISIAN MANUAL LENGKAP & FOTO KEGIATAN* ✨
- Seluruh kolom **Rapot TK** kini bisa diisi manual oleh Ustadzah melalui **Tab 5 (Biodata & Parenting)**:
  - **16 kolom Biodata Peserta Didik** + upload **Pas Photo 3x4** (Halaman 2).
  - **NIP Guru Kelas & Kepala Sekolah** serta **7 kolom Tanggal & Keterangan Kegiatan Parenting** (Halaman 6).
- Pada setiap aspek perkembangan anak, tersedia tombol **Upload Foto Dokumentasi** (otomatis dikompresi ringan, maksimal **8 foto dokumentasi + 1 pas photo** per rapot agar tetap cepat saat diunduh menjadi PDF).

✨ *3. TARIK UNTUK SEGARKAN (PULL-TO-REFRESH) & PERFORMA LEBIH RINGAN* ✨
- Di tampilan HP/mobile, Anda kini bisa **tarik layar ke bawah di puncak halaman** untuk menyegarkan data terbaru secara langsung.
- Halaman rapot, jadwal, silabus, dan beranda kini dimuat jauh lebih cepat dan hemat pembacaan database.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [04 Desember 2026 - Rilis 9] Fitur Persetujuan (Acknowledgement) Ujian & Panduan Contoh Format Impor Soal Manual
**Target Audiens**: Seluruh Asatidzah (Ustadz & Ustadzah) Portal Belajar Sahil  
**Kategori**: Tata Tertib Ujian Online & Kemudahan Impor Naskah Soal

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, telah hadir pembaruan pada menu **Akademik Guru -> Buat Tugas / Ujian** untuk memudahkan pelaksanaan ujian online:

✨ *1. PERNYATAAN / ACKNOWLEDGEMENT SEBELUM MENGERJAKAN UJIAN* ✨
- Saat membuat atau mengedit kuis/ujian, kini tersedia kolom opsional **"Pernyataan / Acknowledgement Sebelum Mengerjakan"** yang isinya dapat ditulis bebas oleh ustadz/ustadzah (misalnya ikrar kejujuran atau tata tertib ujian).
- Jika diisi, santri wajib membaca dan mencentang persetujuan terlebih dahulu sebelum soal dan timer ujian dimulai.
- Jika dikosongkan, ujian langsung terbuka seperti biasa.

✨ *2. CONTOH & TEMPLATE IMPOR NASKAH SOAL MANUAL (TANPA AI)* ✨
- Pada mode **Impor Naskah (.txt / Copas)**, klik **"Lihat Contoh Format Notepad"** untuk melihat panduan format lengkap sekaligus menggunakan tombol:
  - **"Pakai Contoh Ini"** (langsung mengisi contoh soal ke kotak teks), atau
  - **"Unduh Template .txt"** (`template-soal-sahil.txt`).
- Format yang dikenali otomatis oleh sistem:
  - **Nomor Soal**: `1.`, `1)`, `No. 1`, `[1]`, atau angka Arab (`١.`, `٢.`).
  - **Pilihan Ganda**: opsi `A.`–`E.` / `أ.`–`هـ.`, dengan `Kunci: C`, `Jawaban: C`, atau tanda bintang `*C.` di depan opsi benar.
  - **Benar / Salah**: `Kunci: Benar` / `Salah` (`صح` / `خطأ`), atau penanda `(Benar / Salah)` / `( ✓ / ✗ )`.
  - **Isian Singkat**: tulis soal tanpa opsi lalu `Kunci: jawaban singkat`.
  - **Kunci Terpisah di Bawah**: boleh menuliskan seluruh soal dulu, lalu blok `Kunci Jawaban:` (atau `مفتاح الإجابة:`) berisi `1. C`, `2. Benar`, dst.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [03 Desember 2026 - Rilis 8] Pembaruan Beranda Asatidzah: Kartu Ringkas Geser & Kalender Mengajar Terintegrasi
**Target Audiens**: Seluruh Asatidzah (Ustadz & Ustadzah) Portal Belajar Sahil  
**Kategori**: Optimalisasi Mobile UI Beranda Guru & Kalender Jurnal Terintegrasi

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Asatidzah Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tampilan **Beranda Asatidzah** kini telah diperbarui agar jauh lebih ringkas saat dibuka dari HP dan langsung menampilkan jadwal serta pengisian jurnal di halaman awal:

✨ *APA YANG BARU DI BERANDA ASATIDZAH:* ✨

1️⃣ **Kartu Info & Tombol Cepat Geser Samping (Swipeable)**
   - 4 kotak ringkasan (*Jadwal Hari Ini, Jurnal KBM, Tugas & Ujian, Tahfidz*) dan 4 tombol cepat kini berjejer ringkas menyamping sehingga bisa langsung di-swipe di layar HP tanpa memenuhi layar.

2️⃣ **Kalender Mengajar & Notifikasi Jurnal Terintegrasi (Satu Tampilan Lengkap)**
   - Sama seperti beranda santri, tampilan utama beranda asatidzah kini langsung menampilkan **Kalender Mengajar & Jurnal** bulanan (menggantikan kotak pengingat terpisah di bawahnya).
   - Notifikasi **"Sesi Jurnal Belum Diisi"** kini muncul langsung di bagian atas kalender lengkap dengan tombol **"Isi Sekarang"** dan pintasan tanggal untuk langsung melengkapi sesi yang tertinggal.
   - Cukup **klik tanggal mana saja di kalender** untuk langsung melihat seluruh kebutuhan dalam satu tempat:
     - **Agenda Kaldik Lembaga**: Info hari libur, ujian, rapot, maupun kegiatan lembaga pada tanggal tersebut dan daftar kegiatan bulan berjalan.
     - **Jadwal & Isi Jurnal KBM**: Melihat daftar kelas & jam mengajar, lalu klik **"Isi Jurnal Sesi Ini"** atau **"Lihat / Edit Jurnal"** langsung dari tanggal yang dipilih.
     - **Status Tugas Siswa**: Melihat apakah tugas sudah dibuat/jatuh tempo (**Sudah ada** + jumlah santri yang mengumpulkan, atau **Belum ada** + pintasan buat tugas baru).
     - **Presensi & Mutabaah Tahfidz**: Status kehadiran ustadz/ustadzah serta pencatatan setoran tahfidz pada tanggal terpilih.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [03 Desember 2026 - Rilis 7] Lini Pendidikan Baru: Program Tahsina (Belajar Al-Qur'an Ibu-Ibu Usia Umum)
**Target Audiens**: Ustadzah Pengajar Tahsina & Tim Admin Akademik  
**Kategori**: Lini Pendidikan Baru, Daftar Absen & Jadwal Tahsina

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah Pengajar Tahsina & Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, lini pendidikan baru **Program Tahsina** (Belajar Al-Qur'an untuk Ibu-Ibu Usia Umum) kini sudah aktif di Portal Belajar Sahil beserta daftar nama peserta untuk keperluan absensi:

✨ *RINGKASAN PENGATURAN TAHSINA:* ✨

1️⃣ **2 Kelas & Jadwal Belajar**
   - **Tahsina - Pra I'dad A**: Senin & Jumat (Sesi Pagi 09.00 - 10.30 WIB & Sesi Sore 15.30 - 17.00 WIB) — 10 peserta
   - **Tahsina - Pra I'dad B**: Rabu & Kamis (Sesi Pagi 09.00 - 10.30 WIB & Sesi Sore 15.30 - 17.00 WIB) — 7 peserta

2️⃣ **Akses Absen & Capaian Tahsin Harian (Ustadzah Azizah)**
   - Login menggunakan akun:
     - Username: `azizah.tahsina`
     - Password: `azizah.tahsina` (disarankan diganti setelah login pertama)
   - Di halaman utama dashboard guru tersedia tombol cepat **"Absen Pra I'dad A"** dan **"Absen Pra I'dad B"**, atau buka menu **Presensi -> Daftar Absen Siswa**.
   - Setiap peserta sudah dilengkapi label **Sesi Pagi** atau **Sesi Sore**, serta kolom **Capaian Tahsin Harian** (Bacaan/Surat/Jilid, Jumlah Halaman, dan Nilai Tahsin) yang otomatis tersimpan dan ikut terekspor ke Excel.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [02 Desember 2026 - Rilis 6] Pembaruan Skala Capaian Rapot TK (BM, MM, M)
**Target Audiens**: Ustadzah & Wali Kelas TK, Admin Akademik, & Wali Murid TK  
**Kategori**: Penyesuaian Skala Penilaian Perkembangan TK

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ustadzah Pengajar TK & Tim Admin Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Skala capaian perkembangan pada **Buku Rapot TK** kini telah diperbarui menjadi 3 tingkatan:

1️⃣ **BM** = Belum Muncul
2️⃣ **MM** = Mulai Muncul
3️⃣ **M** = Muncul

Perubahan sudah berlaku di form input nilai ustadzah, pratinjau/cetak PDF rapot, serta tampilan rapot wali murid/santri TK. Data rapot lama otomatis menyesuaikan ke skala terbaru.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [02 Desember 2026 - Rilis 5] Pengaturan Nomor Induk (NIS) Rapot Manual Khusus Admin (Semua Jenjang)
**Target Audiens**: Admin Akademik & Operator Data Santri (TK, SD, SMA, MTI)  
**Kategori**: Pengaturan Nomor Induk Rapot Terpusat

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Tim Admin & Operator Akademik Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kini Admin dapat mengisi dan mengubah **Nomor Induk (NIS)** yang tampil pada rapot seluruh santri (TK, SD, SMA, dan MTI) secara manual tanpa mengubah username login akun:

✨ *PEMBARUAN NOMOR INDUK RAPOT:* ✨

1️⃣ **Menu "Edit Nomor Induk" di Bar Navigasi & Pratinjau Rapot**
   - Khusus akun **Admin**, tombol **"Edit Nomor Induk"** tersedia langsung di bar atas jenjang rapot (**Diniyyah SMA/MTI**, **SD**, dan **TK**) serta tombol **"Edit NIS"** di toolbar **Pratinjau Cetak Rapot**.
   - Mendukung pencarian nama/kelas serta pengisian massal untuk banyak santri sekaligus dalam satu kali simpan.

2️⃣ **Default Otomatis ke Username**
   - Jika Nomor Induk manual belum diisi atau dikosongkan, rapot secara otomatis menampilkan **username** santri sebagai nilai default.
   - Perubahan langsung tersinkron ke cetakan PDF/print maupun tampilan rapot di akun siswa.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [01 Desember 2026 - Rilis 4] Penyeragaman Format Cetak Rapot Monokrom SD (SMA, MTI, TK) & Editor Kop Sekolah Admin
**Target Audiens**: Admin Akademik, Kepala Sekolah, & Wali Kelas (TK, SD, SMA, MTI)  
**Kategori**: Standarisasi Desain Cetak Rapot & Pengaturan Identitas Sekolah Dinamis

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Segenap Pimpinan, Tim Admin, Wali Kelas, dan Asatidzah Pengajar (TK, SD, SMA, & MTI) Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, format cetak seluruh jenjang Buku Rapot kini telah diseragamkan dan lebih mudah dikelola:

✨ *PEMBARUAN FORMAT RAPOT & KOP SEKOLAH:* ✨

1️⃣ **Satu Tema Monokrom Formal Mengikuti Format SD**
   - Seluruh rapot cetak & PDF untuk **SMA, MTI, dan TK** kini menggunakan format kop surat dan tabel monokrom yang bersih seperti **Rapot SD** (tanpa blok warna biru tua/hijau pada kop maupun ribbon judul).

2️⃣ **Admin Dapat Mengedit Kop & Identitas Sekolah Langsung**
   - Tersedia tombol **"Edit Kop Sekolah"** di halaman Rapot Admin/SD/TK (khusus akun Admin) untuk mengubah **Nama Yayasan, Nama Sekolah/Ma'had, Subjudul/SK, Alamat Lengkap, Kontak, Kota, Judul Dokumen, hingga Jabatan/Nama Pimpinan** untuk masing-masing jenjang (SD, TK, SMA, MTI) atau disamakan sekaligus ke seluruh jenjang.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [01 Desember 2026 - Rilis 3] Pembaruan Tampilan MTI Calm Academic (Material Design 3) di Seluruh Portal
**Target Audiens**: Seluruh Pengguna (Admin, Asatidzah, Santri, & Wali Murid)  
**Kategori**: Penyempurnaan Antarmuka, Aksesibilitas Keyboard & Mobile, serta Konsistensi Visual

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Segenap Pimpinan, Tim Admin, Asatidzah Pengajar, Santri, dan Wali Murid Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, seluruh halaman dan komponen Portal Belajar Sahil kini telah diperbarui dengan tampilan **MTI Calm Academic (Material Design 3)** agar lebih tenang, rapi, konsisten di mode terang maupun gelap, serta nyaman digunakan di HP maupun laptop:

✨ *PEMBARUAN UTAMA:* ✨

1️⃣ **Tampilan Akademik Lebih Rapi & Konsisten**
   - Halaman Publik (`Login`, `Dauroh`, `Cek Sertifikat`, `Ikhtibar`), Dashboard Beranda, serta seluruh halaman **Admin, Guru, dan Santri/Wali Murid** kini menggunakan palet warna dan tipografi seragam yang nyaman dibaca dalam waktu lama.
   - Angka nilai, tanggal, persentase kehadiran, dan nominal tagihan kini tertata sejajar (`tabular-nums`).

2️⃣ **Lebih Nyaman di HP & Keyboard**
   - Kolom input, dropdown, dan textarea tidak lagi memicu zoom otomatis di browser iPhone/Safari.
   - Seluruh jendela popup/modal (termasuk Asisten Sahil, form jadwal, dan koreksi nilai) kini mendukung penutupan cepat dengan tombol `Escape`.
   - Format cetak resmi rapot A4, kwitansi, dan template laporan WhatsApp tetap berjalan seperti biasa tanpa perubahan.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [01 Desember 2026 - Rilis 2] Edit Nama Mapel, Tambah/Hapus Mapel di Semua Jenjang Rapot & Auto-Fit Cetak A4
**Target Audiens**: Admin Akademik, Kepala Sekolah, Wali Kelas (TK, SD, SMA & MTI)  
**Kategori**: Fleksibilitas Kurikulum Rapot & Standarisasi Cetak A4 / PDF  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Segenap Pimpinan, Tim Admin, Wali Kelas, dan Asatidzah Pengajar (TK, SD, SMA, & MTI) Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kini seluruh jenjang Buku Rapot telah diperbarui agar lebih fleksibel dan rapi saat dicetak:

✨ *PEMBARUAN RAPOT SEMUA JENJANG & CETAK A4:* ✨

1️⃣ **Edit Nama, Tambah & Hapus Mapel / Muatan di Semua Jenjang**
   - **Diniyyah SMA & MTI (`/dashboard/admin/rapot`)**: Selain memilih dari katalog kitab, kini Admin bisa mengetik langsung **mapel & kitab baru secara manual**, mengedit nama pelajaran/kitab, atau menghapus baris mapel sesuai kebutuhan kelas.
   - **SD Sahabat Ilmu (`/dashboard/guru/rapot-sd`)**: Sekarang dapat mengubah **nama mata pelajaran**, memindahkan kelompok (**A: Diniyyah** / **B: Umum**), menambahkan mapel baru (dari daftar SD atau ketik manual), serta menghapus mapel yang tidak dipakai di periode tersebut.
   - **TK Islam (`/dashboard/guru/rapot-tk`)**: Kini dapat mengedit **judul aspek / muatan belajar**, menambahkan baris aspek atau mapel baru (misal Iqro / Tahfidz), dan menghapus baris yang tidak diperlukan pada tabel rapot.

2️⃣ **Seluruh Tabel Rapot & PDF Otomatis Muat di Ukuran A4**
   - Layout cetak A4 (`Ctrl+P` / tombol Cetak) dan **Unduh PDF** pada **Diniyyah, SD, dan TK** (termasuk halaman rapot siswa/wali murid) telah diseragamkan pada lebar kertas **A4 (`210mm x 297mm`)** dengan penyesuaian kepadatan baris otomatis, pembungkusan teks panjang (`break-words`), serta skala proporsional agar seluruh tabel dan tanda tangan tidak terpotong atau melebar keluar halaman.

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [01 Desember 2026 - Rilis 1] Fitur Edit Manual Buku Rapot SD & Diniyyah (SMA / MTI)
**Target Audiens**: Admin Akademik, Wali Kelas SD, & Asatidzah Pengajar  
**Kategori**: Pengelolaan Nilai Rapot, Sinkronisasi Cetak A4/PDF, & Transparansi Wali Murid  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Segenap Tim Admin, Wali Kelas SD, dan Asatidzah Pengajar Portal Belajar Sahil yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kini telah hadir fitur **Edit Manual Buku Rapot** langsung untuk jenjang **SD Sahabat Ilmu** maupun **Diniyyah (SMA / MTI / Marwah)** tanpa perlu menumpuk data dari kuis offline:

✨ *RINGKASAN FITUR BARU BUKU RAPOT:* ✨

1️⃣ **Edit Manual Rapot SD (`/dashboard/guru/rapot-sd`)**
   - Klik ikon **Edit** (kuning) pada baris siswa atau di dalam detail/pratinjau cetak.
   - Admin dan Wali Kelas dapat mengubah nilai **Tugas**, **Ujian**, **Nilai Akhir**, serta **Catatan Capaian Kompetensi** untuk seluruh mapel Kelompok A (Diniyyah) dan Kelompok B (Umum).
   - Mendukung hitung otomatis nilai akhir (40% Tugas + 40% Ujian + 20% Kehadiran) atau kunci angka manual per periode Tahun Ajaran dan Semester (1 / 2).
   - Tersedia juga tab **Kehadiran & Catatan Wali** untuk menyesuaikan rekap Hadir, Terlambat, Sakit, Izin, Alpa, Catatan Wali Kelas, serta nama penandatangan cetak.

2️⃣ **Edit Manual Rapot Diniyyah SMA & MTI (`/dashboard/admin/rapot`)**
   - Klik ikon **Edit** pada baris santri atau di pratinjau cetak untuk mengedit nilai per kitab/mapel (bahkan menambah atau menghapus mapel khusus santri tersebut).
   - Tab **Tahfidz Qur'an & Mutun** memungkinkan penyesuaian baris hafalan Al-Qur'an dan Mutun Ilmiyyah per santri.
   - Tab **Kehadiran, Adab & Pengesahan** menyimpan angka kehadiran (termasuk rincian Izin dan Sakit yang kini tampil akurat di halaman 2 cetak A4), status Adab, Kedisiplinan, serta nama Pembina dan Mudir.

3️⃣ **Langsung Tersinkron ke PDF, Excel, dan Akun Siswa / Wali Murid**
   - Perubahan yang disimpan otomatis memperbarui peringkat kelas, ekspor Excel, pratinjau cetak A4 / unduh PDF, serta tampilan di menu **Rapot Belajar** siswa dan wali murid (`/dashboard/siswa/rapot`).
   - Tersedia tombol **"Reset ke Nilai Sistem"** jika sewaktu-waktu ingin mengembalikan nilai ke kalkulasi otomatis awal.

Semoga fitur ini mempermudah proses finalisasi rapot semester dengan lebih cepat, rapi, dan akurat. 🤲

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [27 November 2026 - Rilis 3] Absensi Fisik Santri MTI Langsung di Dalam Form Jurnal KBM (Tanpa Halaman Tambahan)
**Target Audiens**: Asatidzah Pengajar MTI, Santri MTI, & Tim Admin  
**Kategori**: Efisiensi Pengisian Jurnal & Triangulasi Kehadiran MTI  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah Pengajar MTI yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, agar pengisian presensi kelas MTI semakin ringkas dan efisien tanpa perlu membuka halaman baru lagi, kini fitur **Absensi Kehadiran Fisik Santri MTI** telah disatukan **langsung di dalam Form Isi Jurnal KBM**:

✨ *CARA PRAKTIS ABSEN SANTRI MTI SAAT ISI JURNAL:* ✨

1️⃣ Buka menu **Isi Jurnal KBM** seperti biasa (baik dari Beranda Guru maupun halaman Akademik).
2️⃣ Saat memilih kelas jenjang **MTI / Marwah**, kolom **"Absensi Fisik Santri MTI di Kelas (Triangulasi Real)"** akan langsung muncul otomatis di dalam form jurnal.
3️⃣ Ustadz cukup klik cepat **"Set Semua Hadir di Kelas"** atau tandai santri yang tidak masuk (*Izin / Sakit / Alpa*), sekaligus bisa melihat langsung santri yang sudah mengisi absen mandiri/rekaman secara online.
4️⃣ Jumlah santri hadir pada jurnal otomatis menyesuaikan, dan begitu klik **"Simpan Jurnal"**, Jurnal KBM dan Presensi Fisik Santri MTI tersimpan bersamaan dalam satu langkah.

📌 *Catatan:* Fitur absensi mandiri santri maupun konfirmasi simak rekaman tetap aktif seperti biasa sehingga Ma'had memperoleh triangulasi data real antara santri yang datang ke kelas dan yang menyimak secara online.

Semoga semakin memudahkan Ustadz dalam berkhidmah dan menjaga ketertiban administrasi Ma'had. 🤲

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [27 November 2026 - Rilis 2] Sistem Absensi Triangulasi Khusus MTI (Presensi Kelas oleh Ustadz Pengajar + Absen Mandiri Online Santri)
**Target Audiens**: Asatidzah Pengajar MTI, Santri MTI, & Tim Admin  
**Kategori**: Presensi MTI, Triangulasi Kehadiran Fisik vs Online, & Kemudahan Orang Tua/Santri Dewasa  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah Pengajar & Santri Ma'had Ta'shil Ilmu (MTI) yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, kini telah resmi dirilis pembaruan sistem presensi khusus jenjang **MTI** dengan metode **Triangulasi Data Real** antara kehadiran fisik di kelas dan partisipasi online:

✨ *FITUR BARU: ABSENSI MTI OLEH GURU PENGAJAR + TRIANGULASI ONLINE* ✨

👨‍🏫 *1. Untuk Ustadz Pengajar MTI Hari Itu:*
• Saat membuka *Beranda Guru*, Ustadz yang memiliki jadwal mengajar MTI pada hari tersebut akan melihat kartu pintasan **[Absen MTI - Angkatan ...]** untuk langsung membuka daftar hadir santri di kelas.
• Bisa juga diakses melalui menu *Presensi Guru* > tab *Presensi Siswa* (https://portal-sahil.vercel.app/dashboard/guru/absen?tab=students).
• Cukup klik cepat *"Set Semua Hadir di Kelas"* atau tandai santri satu per satu:
  - 🏫 *Hadir di Kelas* (datang langsung secara fisik)
  - 📝 *Izin* / 🩺 *Sakit*
  - ❌ *Tidak di Kelas* (Alpa fisik)
• Jika santri datang ke kelas namun lupa absen mandiri di HP, absensi dari Ustadz otomatis mencatat santri tersebut **Hadir** di rekap & rapot.

🌐 *2. Untuk Santri MTI (Absen Mandiri / Online Tetap Aktif):*
• Fitur absensi mandiri di menu *Presensi* (https://portal-sahil.vercel.app/dashboard/siswa/absen) dan konfirmasi simak rekaman di menu *Akademik* **TETAP AKTIF**.
• Bagi santri MTI yang berhalangan datang fisik ke kelas namun menyimak pelajaran secara online, tetap diperbolehkan mengisi absen mandiri/rekaman dan tetap terhitung hadir.

📊 *3. Triangulasi Data Real untuk Evaluasi Ma'had:*
• Sistem kini memisahkan secara akurat tanpa saling menimpa:
  - ✓✓ *Terverifikasi (Kelas + Mandiri)*: Hadir fisik di kelas dan mengisi absen mandiri.
  - 🏫 *Hadir di Kelas*: Hadir fisik dicatat Ustadz (meski lupa klik di HP).
  - 🌐 *Hadir Online / Simak Rekaman*: Tidak datang fisik di kelas, tetapi mengikuti pembelajaran secara online.

Semoga semakin memudahkan Ustadz dan para santri MTI dalam berkhidmah dan menuntut ilmu syar'i. 🤲

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [27 November 2026] Pembersihan Total Repositori, Perbaikan Akurasi Notifikasi Jurnal Admin, & Sinkronisasi Tanggal WIB
**Target Audiens**: Tim Admin & Pengurus Ma'had  
**Kategori**: Optimasi Performa, Pembersihan Sistem, & Akurasi Pusat Tindakan Admin  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Tim Admin & Pengurus Ma'had yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, telah selesai dilakukan audit kesehatan mingguan sekaligus pembersihan dan perbaikan sistem pada Portal Belajar Sahil:

✨ *PEMBARUAN HASIL AUDIT: BERSIH-BERSIH KODE & PERBAIKAN KOTAK TINDAKAN ADMIN* ✨

1️⃣ 🧹 *Pembersihan Sampah Repositori & Paket Tak Terpakai*:
   - Membersihkan puluhan skrip sementara/migrasi lama dan dependensi berat yang tidak terpakai (`three`) agar build dan deployment portal lebih ringan dan cepat.

2️⃣ 🎯 *Kotak Tindakan & Lonceng Notifikasi Admin Lebih Akurat*:
   - *Sadar Libur Kaldik (Umum & Per Jenjang)*: Jika hari ini libur umum atau libur khusus jenjang (mis. MTI), sesi tersebut tidak lagi muncul sebagai alarm "Jurnal Kosong".
   - *Sadar Waktu Sesi*: Sesi KBM sore/malam (seperti MTI Ba'da Maghrib/Isya) tidak lagi ditandai kosong secara prematur di pagi hari sebelum waktunya tiba.
   - *Sadar Izin/Sakit Ustadz*: Ustadz yang tercatat izin/sakit pada hari berjalan tidak ditandai lalai di daftar jurnal kosong.
   - *Hemat Beban Database*: Menghilangkan polling ganda 60 detik antara Lonceng Notifikasi dan Kotak Tindakan Admin serta otomatis menjeda polling saat tab browser tidak aktif.

3️⃣ 🕒 *Perbaikan Akurasi Penanggalan WIB (Asia/Jakarta)*:
   - Memastikan seluruh pencatatan tanggal pada broadcast jurnal, asisten AI portal, dan bot WhatsApp menggunakan zona waktu WIB secara konsisten sehingga aman dari selisih hari pada rentang 00.00–07.00 WIB.

Semoga sistem semakin ringan, akurat, dan nyaman digunakan. 🤲

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [20 November 2026] Fitur Input Nilai Manual Offline (Ujian & Tugas Tatap Muka) di Admin & Filter Libur Kaldik Berbasis Jenjang
**Target Audiens**: Asatidzah & Tim Admin / Pengurus Akademik Ma'had  
**Kategori**: Manajemen Nilai Rapot Diniyyah, Ujian Offline, & Akurasi Kalender Pendidikan  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah & Pengurus Ma'had yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, telah dirilis fitur baru dan penyempurnaan sistem pada Portal Belajar Sahil:

✨ *FITUR BARU: INPUT NILAI MANUAL OFFLINE (UJIAN & TUGAS TATAP MUKA) & FILTER LIBUR PER JENJANG* ✨

📝 *1. Input Nilai Ujian & Tugas Offline (Tulis/Lisan) di Buku Rapot:*
Kini Asatidzah dan Admin dapat langsung mencatat nilai hasil ujian tulis/lisan atau tugas mandiri/hafalan yang dilaksanakan secara langsung di kelas:
• Buka menu *Buku Rapot Diniyyah* (https://portal-sahil.vercel.app/dashboard/admin/rapot)
• Tekan tombol emas: *[+ Input Nilai Offline]*
• Pilih kategori (*Ujian Offline* atau *Tugas Offline*), jenjang (SMA/MTI/Marwah/SD), kelas, dan mata pelajaran.
• Roster santri kelas tersebut akan otomatis muncul. Admin/Ustadz cukup mengetikkan nilai angka (0–100) dan catatan/evaluasi.
• Tersedia fitur *Isi Nilai Cepat (Batch Set)* untuk mengisi santri secara serentak, serta ringkasan live rata-rata kelas, nilai tertinggi, dan nilai terendah.
• 📊 *Sinkronisasi Otomatis ke Rapot*: Nilai yang disimpan otomatis masuk ke kalkulasi komposit Buku Rapot Diniyyah santri (kehadiran 20% + tugas 30% + ujian 50%) dan langsung muncul di akun santri.
• 📂 *Riwayat & Ekspor Excel*: Tersedia tab riwayat untuk mengedit nilai kapan saja atau mengunduh rekap per mata pelajaran ke file Excel (.xlsx).

🎯 *2. Filter Libur Kaldik Lebih Cerdas Berbasis Jenjang (Target Level):*
• Kalender pendidikan (Kaldik) yang diliburkan khusus untuk jenjang tertentu (contoh: *Libur karena hujan deras sore khusus sesi MTI*) kini *HANYA* meliburkan jenjang yang dituju.
• Jenjang lain seperti SMA dan SD yang KBM-nya tetap berjalan normal di pagi/siang hari tidak akan ikut tertandai libur.
• Bot WhatsApp resmi Sahil dan dashboard akademik kini otomatis menyaring pengingat KBM sesuai jenjang kelas masing-masing.

Semoga fasilitas ini semakin mempermudah pencatatan prestasi dan evaluasi belajar santri. 🤲

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [16 November 2026] Desain Ulang Kotak Tindakan & Pengajuan Admin: Tampilan 1-Baris Slider & Swipe Hemat Tempat
**Target Audiens**: Tim Admin & Pengurus Ma'had  
**Kategori**: Tampilan UI Dashboard, Efisiensi Ruang Beranda, & Navigasi Tugas Admin  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Tim Admin & Pengurus yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, beranda dashboard admin kini telah diperbarui agar lebih rapi, lega, dan tidak memakan banyak tempat ke bawah:

📱 *PEMBARUAN DASHBOARD ADMIN: KOTAK TINDAKAN 1-BARIS HORIZONTAL SLIDER* 📱
Akses Dashboard: https://portal-sahil.vercel.app/dashboard

✨ *Penyempurnaan Utama:*
1️⃣ 🎠 *Desain 1-Baris Kompak (Single-Row Swipe)*:
   - Kotak Tindakan & Pengajuan Admin kini terkunci maksimal 1 baris saja (~240px) meskipun terdapat puluhan tugas (izin santri, jurnal tertunda, helpdesk).
   - Beranda tidak lagi molor ke bawah, sehingga modul ringkasan lainnya langsung terlihat di layar pertama.

2️⃣ 👆 *Navigasi Sentuh di HP & Tombol Panah di Laptop*:
   - Di smartphone/tablet: Cukup usap (swipe) ke samping dengan mulus (snap-to-card).
   - Di komputer/laptop: Tersedia tombol panah navigasi kiri (<) dan kanan (>) di samping filter tab.

3️⃣ ⚡ *Kartu Pintasan "Buka Semua" di Ujung Slider*:
   - Di akhir baris kartu tersedia tombol pintasan langsung menuju layar penuh (https://portal-sahil.vercel.app/dashboard/admin/notifikasi) untuk meninjau seluruh tugas sekaligus.

Semoga pembaruan ini semakin memudahkan ikhwah sekalian dalam menjalankan amanah harian. 🤲

Jazakumullahu khayran wa baarakallahu fiikum.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [15 November 2026] Fitur Generator Ringkasan Jurnal KBM Mingguan Siap Share Jumat Sore Khusus SMA & MTI
**Target Audiens**: Grup WhatsApp Santri & Wali Murid Jenjang SMA & MTI  
**Kategori**: Manajemen Arsip Pembelajaran, Laporan KBM Pekanan (Jumat Sore), & SOP Pengurus Sahil  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

📚 *RINGKASAN JURNAL KBM PEKAN INI: SMA KELAS 1* 📚
🗓️ Periode: Senin, 10 Nov 2026 – Jumat, 14 Nov 2026
🏫 Ma'had Ta'shil Ilmu & Sahabat Ilmu

1️⃣ *Fiqih 01* (Ust. Ryan Abu Ahnaf)
   📖 Topik: Kitabuth Thaharah – Syarat & Rukun Wudhu
   📑 Rujukan: Hal. 24–28

2️⃣ *Nahwu 01 / Al-Ajurrumiyyah* (Ust. Uwais Dzubyan, Lc.)
   📖 Topik: Al-I'rob dan Tanda-Tanda Rofa'
   📑 Rujukan: Hal. 15–18

3️⃣ *Tahfidz Al-Qur'an* (Ust. Nur Udin)
   📖 Topik: Setoran Surat Al-Mulk ayat 1–15 & Mutabaah Tajwid

Jazakumullahu khayran wa baarakallahu fiikum.
```

---

### 📌 [10 November 2026] Fitur Pengendalian Reminder Terlambat & Konfirmasi Maju Tausiyah SMA oleh Admin
**Target Audiens**: Grup Admin Kesantrian, Wali Kelas SMA, & Pembina Kedisiplinan  
**Kategori**: Manajemen Kedisiplinan SMA, Pengendalian Reminder Keterlambatan, & Konfirmasi Tuntutan Tausiyah  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Tim Admin Kesantrian, Wali Kelas SMA, dan Pembina yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, telah dirilis fitur kendali baru pada modul *Kedisiplinan & Penugasan Tausiyah Santri SMA*:

🔕 *KENDALI PEMATIAN REMINDER KETERLAMBATAN & KONFIRMASI MAJU TAUSIYAH SANTRI SMA* 🔕
Akses Modul: https://portal-sahil.vercel.app/dashboard/admin/data-kehadiran?tab=tausiyah

Sebelumnya, santri yang terlambat > 2x dalam sepekan (≥ 3x) terus mendapatkan banner darurat merah berdenyut di portalnya meskipun santri tersebut sebenarnya sudah maju menunaikan kultum/tausiyah di Masjid Baitul Muhsinin.

Kini Admin dan Tim Kesantrian memiliki wewenang penuh untuk mematikan peringatan tersebut secara langsung:

🎯 *Keunggulan & Cara Kerja Fitur Baru:*
1️⃣ 🔕 *Tombol 1-Klik "Matikan Reminder (Sudah Maju)"*:
   - Pada kartu santri yang melebihi batas keterlambatan di menu Pusat Kedisiplinan SMA, tersedia tombol hijau tegas *"Matikan Reminder (Sudah Maju)"*.
   - Admin dapat memasukkan tanggal santri tampil dan catatan evaluasi (misal: "Sudah kultum ba'da subuh di Masjid Baitul Muhsinin dengan lancar").
2️⃣ 🌿 *Tampilan Portal Santri Berubah Damai & Mengapresiasi*:
   - Begitu reminder dimatikan oleh Admin, banner merah darurat di portal santri (/dashboard, /absen, /jadwal, /akademik) seketika dinonaktifkan dan berubah menjadi kartu hijau apresiasi *"Tugas Tausiyah Tuntas ✓"* yang menentramkan.
3️⃣ 🔄 *Fleksibilitas Pengaktifan Kembali (Undo/Re-enable)*:
   - Jika admin salah klik atau santri perlu diingatkan kembali, admin dapat mengaktifkan reminder lagi kapan saja dengan tombol *"Aktifkan Lagi"*.
4️⃣ 📊 *Sinkronisasi KPI & Filter Cepat*:
   - Banner peringatan darurat Admin kini hanya menghitung santri yang remindernya masih aktif.
   - Tersedia filter dropdown baru: *"🔔 Reminder Aktif (Belum Maju)"* dan *"🔕 Sudah Maju (Reminder Mati)"* untuk mempermudah pengecekan harian.

Silakan akses menu Pusat Kedisiplinan & Tausiyah SMA di:
👉 https://portal-sahil.vercel.app/dashboard/admin/data-kehadiran?tab=tausiyah

Jazakumullahu khayran wa barakallahu fiikum atas khidmah dan sinergi bersama dalam membina ketertiban para thalibul ilmi. 🤲

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [09 November 2026] Pembaruan Navigasi Desktop: Topbar Navigasi Header, Dropdown Profil, & Akses Logout Aman
**Target Audiens**: Admin, Asatidzah, & Pengguna Desktop / Laptop  
**Kategori**: Aksesibilitas Akun, Navigasi Desktop Topbar, Sesi Keamanan & Responsivitas Layar  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah dan Pengurus/Admin yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, tim pengembang telah memperbarui kenyamanan navigasi dan manajemen akun Portal Belajar Sahil khususnya untuk pengguna desktop dan laptop:

🖥️ *PEMBARUAN NAVIGASI & AKSES LOGOUT DESKTOP* 🖥️
Akses Dashboard: https://portal-sahil.vercel.app/dashboard

✨ *Penyempurnaan Utama:*
1️⃣ 🧭 *Header Navigasi Atas (Desktop Topbar)*:
   - Kini hadir bilah atas (topbar) di desktop yang menampilkan sapaan nama pengguna, badge status akun, tombol cepat Asisten AI 24 Jam, tombol install aplikasi, dan lonceng notifikasi admin.
2️⃣ 👤 *Menu Dropdown Profil & Logout 1-Klik*:
   - Di sudut kanan atas desktop, pengguna kini memiliki tombol avatar profil dengan dropdown menu lengkap.
   - Tersedia tombol "Keluar dari Aplikasi" berwarna merah yang jelas, serta ikon logout cepat langsung di bilah header.
3️⃣ 📐 *Sidebar Desktop Anti-Terpotong*:
   - Tombol logout di bagian bawah bilah sisi (sidebar) kini telah diperbaiki agar tidak lagi terpotong atau tersembunyi pada layar laptop/desktop dengan resolusi sedang atau display scaling tinggi. Area daftar menu kini memiliki scrolling mandiri (independent scroll).
4️⃣ ⚙️ *Akses Logout di Halaman Profil*:
   - Ditambahkan tombol "Keluar dari Akun" di kartu utama profil dan tab Keamanan Akun (/dashboard/profil).
5️⃣ 🔒 *Hard Session Reset*:
   - Logout kini melakukan pembersihan sesi menyeluruh (hard session reload) sehingga cookie dan cache sesi keluar seketika dengan aman.

Jazakumullahu khairan atas masukan yang diberikan untuk kenyamanan bersama. 🤲

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [06 November 2026] Pembaruan Modul Ikhtibar Syafahi AI: Mode Hiwar Mengalir Hands-Free & Respon Super Cepat 2 Detik
**Target Audiens**: Grup Santri, Wali Murid, Asatidzah, & Pengurus Ma'had  
**Kategori**: Optimasi Kecepatan Ujian Lisan, Suara Ustadz Fusha Alami, & Hands-Free Audio VAD  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Santri, Wali Murid, dan Asatidzah yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, menindaklanjuti uji coba dan masukan terkait modul ujian lisan bahasa Arab (*Ikhtibar Syafahi AI*), tim pengembang telah merilis pembaruan performa besar-besaran agar percakapan (hiwar) mengalir lancar dan alami:

⚡ *PEMBARUAN IKHTIBAR SYAFAHI: HIWAR MENGALIR HANDS-FREE & RESPON KILAT* ⚡
Akses Langsung: https://portal-sahil.vercel.app/ikhtibar

🎯 *Penyempurnaan Utama:*
1️⃣ 🎙️ *Percakapan Mengalir Bebas Tekan Tombol (Hands-Free)*:
   - Cukup tekan tombol "Mulai Ujian" di awal sekali saja untuk memberikan izin mikrofon di HP.
   - Setelah Ustadz selesai mengajukan soal atau memberi umpan balik, mikrofon santri akan otomatis aktif mendengarkan.
   - Dilengkapi *Voice Activity Detection (VAD)*: Begitu santri selesai berbicara dan terdiam selama 1.5 detik, sistem otomatis mengirimkan rekaman suara ke penguji tanpa harus memencet tombol mic atau kirim!

2️⃣ 🚀 *Respon AI Super Cepat (~1.5 - 2 Detik)*:
   - Evaluasi ucapan lisan kini diproses secara *Single-Step Direct Multimodal* langsung oleh AI Gemini.
   - Menghilangkan proses antrean lama sebelumnya (dari 15 detik terpangkas drastis menjadi hanya ~1.5 - 2 detik), sehingga suasana hiwar terasa hidup dan responsif selayaknya berbincang langsung dengan guru.

3️⃣ 🔊 *Suara Ustadz Pria Saudi yang Jernih & Berwibawa*:
   - Menggunakan mesin *Neural Voice Engine* beraksen Arab Saudi murni (Fusha) dengan nada baritone maskulin yang fasih dan alami di seluruh jenis browser smartphone (Android & iPhone).
   - Dilengkapi sistem *Fast Failover* otomatis sehingga audio tidak akan pernah terputus atau membisu meskipun lalu lintas jaringan sedang padat.

4️⃣ 📝 *Transkripsi Lisan Real-Time & Rapor Lengkap*:
   - Setiap ucapan santri langsung ditampilkan di kolom jawaban agar santri mengetahui bahwa suaranya dipahami dengan baik oleh AI.
   - Sesi diakhiri dengan lembar Rapor Ujian Lisan resmi (skor 0-100, predikat Mumtaz/Jayyid, dan tombol cetak PDF).

Mari manfaatkan fitur ini untuk melatih keberanian dan kefasihan berbicara lisan bahasa Arab Fusha di sela waktu belajar antum. 🤲

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [06 November 2026] Peluncuran Modul Ikhtibar Syafahi AI (Ujian Lisan Bahasa Arab Interaktif Berbasis Suara)
**Target Audiens**: Grup Santri, Wali Murid, Asatidzah, & Pengurus Ma'had  
**Kategori**: Peluncuran Fitur Baru, Evaluasi Lisan Bahasa Arab, & AI Voice Examiner  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Santri, Wali Murid, dan Asatidzah yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, biidznillah wa karamih, kini telah hadir inovasi baru di Portal Belajar Sahil:

🎙️ *PELUNCURAN RESMI: IKHTIBAR SYAFAHI AI (UJIAN LISAN BAHASA ARAB INTERAKTIF)* 🎙️
Akses Langsung: https://portal-sahil.vercel.app/ikhtibar

Sebuah modul pintar untuk menguji dan mengukur kemampuan berbicara lisan serta kefasihan bahasa Arab santri secara mandiri dan interaktif:

✨ *FITUR & KEUNGGULAN UTAMA*:
1. 🗣️ *Tanya Jawab Suara Lisan Dua Arah*: Ustadz AI (الْمُمْتَحِنُ) mengajukan soal dalam bahasa Arab Fusha berharakat lengkap melalui suara audio yang fasih. Santri menjawab langsung dengan menekan tombol mikrofon.
2. 🎯 *Pilihan 3 Tingkat Kemampuan (Level)*:
   - 🟢 *Mubtadi' (Dasar)*: Mufrodat harian, kalimat ringkas, isim isyarah, & dhamir.
   - 🔵 *Mutawassith (Menengah)*: Kaidah fi'il & fa'il, membuat jumlah mufidah, dan percakapan ma'had.
   - 🟣 *Mutaqaddim (Lanjutan)*: I'rab kalimat, kaidah Nahwu Al-Ajurumiyah, dan syarah matan diniyah.
3. 📚 *Pilihan Fokus Bidang Ujian*: Mufrodat, Nahwu & Shorof, Hiwar/Kalam, Matan Diniyah (Ushul Tsalatsah), atau Ujian Campuran Komprehensif.
4. 🧠 *Evaluasi Otomatis & Nasihat Edukatif*: Setiap jawaban santri langsung dinilai akurasi harakat dan maknanya, lengkap dengan umpan balik ramah dari penguji.
5. 📜 *Rapor Hasil Ujian Digital (Shahadah Natijah)*: Menampilkan skor akhir (0-100), predikat resmi (Mumtaz, Jayyid Jiddan, dst.), rincian 4 pilar kompetensi, serta tombol simpan/cetak rapor PDF!
6. 🌐 *Dukungan Subdomain*: Dapat diakses langsung via browser HP/laptop tanpa perlu menginstall aplikasi tambahan.

Mari manfaatkan sarana ini untuk mengasah lisan dan kefasihan berbahasa Arab sebagai kunci memahami ilmu syar'i. 🤲

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [05 November 2026] Personalisasi Silabus Guru Berbasis Mapel Diampu & Restriksi Hak Akses Kurikulum Ma'had
**Target Audiens**: Grup Asatidzah & Pengurus Ma'had  
**Kategori**: Penyempurnaan Tampilan Portal Akademik Guru & Reorganisasi Kurikulum  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah dan Pengurus Ma'had yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, guna memberikan pengalaman penggunaan yang lebih rapi, fokus, dan bebas distraksi pada Portal Belajar Sahil:

✨ *PENYEMPURNAAN TAB SILABUS: KHUSUS MAPEL YANG DIAMPU ASATIDZAH* ✨

Kini menu *Silabus Mapel* pada Dasbor Guru telah disesuaikan secara otomatis dan personal:
1. 🎯 *Fokus Mata Pelajaran Sendiri*: Saat Ustadz membuka tab Silabus, sistem secara cerdas hanya memunculkan alur capaian dan bab kitab yang memang terjadwal diampu oleh Ustadz tersebut (tidak lagi tercampur dengan 46 silabus mapel lain se-ma'had).
2. 📊 *Kartu Metrik Akurat*: Jumlah kartu di dasbor kini menampilkan `Mapel Diampu` milik ustadz yang bersangkutan secara presisi.
3. 📝 *Isi Jurnal 1-Klik*: Setiap alokasi pertemuan silabus tetap dilengkapi tombol cepat untuk langsung mencatat Jurnal KBM dengan nomor bab dan materi terisi otomatis.
4. 🔒 *Arsip Lengkap Khusus Admin & Siswa*: Akses pengawasan seluruh kurikulum 46 silabus ma'had kini dikunci khusus untuk Administrator Kurikulum & Siswa (guna melihat alur belajar berjenjang dari TK hingga MTI).

Semoga pembaruan ini semakin memudahkan asatidzah dalam mengawal ketuntasan materi KBM santri. 🤲

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [05 November 2026] Integrasi Datadog Real User Monitoring (RUM) & Pemantauan Performa Portal Sahil
**Target Audiens**: Grup Tim Pengurus / Administrator & Tim IT Ma'had  
**Kategori**: Peningkatan Observabilitas, Pemantauan Error Otomatis, & Kestabilan Sistem  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Tim Pengurus dan Administrator Ma'had yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, guna menjamin kelancaran akses dan mendeteksi potensi kendala teknis (error/lemot) pada Portal Belajar Sahil secara proaktif dan real-time:

🚀 *SISTEM PEMANTAUAN KESTABILAN (DATADOG REAL USER MONITORING - RUM) RESMI DIAKTIFKAN* 🚀

Kini setiap sesi penggunaan Portal Belajar Sahil telah dilengkapi dengan sistem observabilitas cerdas:
1. 🔍 *Deteksi Error & Crash Otomatis*: Segala kendala JavaScript atau kegagalan request jaringan akan langsung tercatat di dasbor pusat tanpa pengguna harus repot melapor secara manual.
2. ⚡ *Pemantauan Kecepatan & Core Web Vitals*: Menganalisis waktu muat halaman pada berbagai jenis perangkat (ponsel/laptop) dan koneksi internet santri/asatidzah.
3. 🔒 *Privasi 100% Terjaga (`mask-user-input`)*: Seluruh input sensitif (seperti password dan data pribadi) disamarkan secara ketat sesuai standar keamanan data.
4. 👤 *Konteks Peran (Role-Aware)*: Memudahkan tim teknis mengetahui bila ada modul tertentu (seperti Rapot, Kuis, atau Jurnal) yang mengalami kendala pada level pengguna spesifik.

Semoga pembaruan ini semakin meningkatkan kenyamanan, keandalan, dan barakah dalam seluruh aktivitas KBM di lingkungan Ma'had. 🤲

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
```

---

### 📌 [04 November 2026] Penonaktifan Sementara (Jeda) Pengingat Otomatis Jurnal KBM Asatidzah via WhatsApp Bot
**Target Audiens**: Grup WhatsApp Pengurus / Administrator & Asatidzah Ma'had  
**Kategori**: Penyesuaian Sistem Bot WhatsApp & Penjeda Sementara Pengingat Jurnal  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah dan Pengurus Ma'had yang dirahmati Allah Ta'ala, 🌿

Sehubungan dengan proses penyempurnaan standarisasi jam KBM dan integrasi jadwal pengajar, kami informasikan bahwa:

⏸️ *PENGIRIMAN PENGINGAT OTOMATIS JURNAL KBM VIA WHATSAPP SEMENTARA DINONAKTIFKAN (MODE JEDA)*

1. Bot WhatsApp Sahil untuk sementara waktu tidak akan mengirimkan pesan notifikasi penagihan jurnal otomatis harian (16:30 & 20:30 WIB) ke nomor asatidzah.
2. Asatidzah tetap dapat mengisi Jurnal Pembelajaran KBM secara mandiri seperti biasa melalui Portal Belajar Sahil:
   👉 https://portal-sahil.vercel.app/dashboard/guru/akademik?tab=jurnal
3. Administrator tetap dapat memantau keterisian jurnal dan status KBM kapan saja melalui perintah bot:
   👉 Ketik: *!cekjurnal*

Insya Allah pengingat otomatis akan kembali diaktifkan setelah penyesuaian sistem operasional selesai.

Jazakumullahu khayran wa barakallahu fiikum atas perhatian dan kerja samanya. 🤲
```

---

### 📌 [04 November 2026] Fitur Pusat Tindakan & Notifikasi Admin (Action Center 1-Klik) & Formulir Pengajuan Ganti Jadwal / Muqorror Khatam Asatidzah
**Target Audiens**: Grup Asatidzah & Pengurus / Administrator Ma'had  
**Kategori**: Efisiensi Manajemen Operasional, Pusat Notifikasi 1-Klik, & Pengajuan Muqorror Khatam  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah segenap Asatidzah dan Pengurus Ma'had yang dirahmati Allah Ta'ala, 🌿

Alhamdulillah, guna mewujudkan manajemen ma'had yang semakin rapi, responsif, dan terpadu, kini telah resmi dirilis fitur baru:

✨ *FITUR BARU: PUSAT TINDAKAN ADMIN (ACTION CENTER) & FORM PENGAJUAN MUQORROR KHATAM / GANTI JADWAL* ✨

🎯 *1. Bagi Asatidzah (Pengajar):*
Kini Asatidzah dapat mengajukan perubahan jadwal KBM atau melaporkan khatamnya materi pembelajaran secara praktis langsung dari web portal:
• Buka menu *Jadwal* (https://portal-sahil.vercel.app/dashboard/guru/jadwal)
• Tekan tombol hijau: *[+ Ajukan Ganti Jadwal / Muqorror]*
• Pilih jenis pengajuan:
  1️⃣ *Muqorror Khatam*: Jika kitab saat ini telah selesai dan Ustadz mengusulkan kitab baru/lanjutan.
  2️⃣ *Ganti Hari/Jam*: Untuk perubahan jadwal rutin KBM.
  3️⃣ *Inhal*: Untuk pengajuan jadwal kelas pengganti.
Pengajuan Ustadz akan langsung masuk ke radar notifikasi Administrator untuk segera ditindaklanjuti.

🎯 *2. Bagi Administrator:*
Admin kini memiliki *Pusat Tindakan Terpadu (Action Center)* agar tidak ada lagi tugas operasional yang terlewat:
• 🔔 *Lonceng Notifikasi Interaktif di Topbar*: Menampilkan angka riil tugas mendesak hari ini.
• 🎯 *Widget Kotak Tindakan di Dashboard Utama*: Rangkuman to-do list harian (Izin Santri, Follow-up Jurnal Kosong, Pengajuan Muqorror Khatam, dan Tiket Helpdesk).
• ⚡ *Tindakan 1-Klik Langsung*:
  - Setujui / tolak perizinan santri secara instan.
  - Chat langsung ke nomor WA Ustadz dengan draf pesan pengingat sopan yang sudah terisi otomatis.
  - Setujui pengajuan muqorror baru dan langsung sesuaikan jadwal KBM.
• 📱 *Halaman Penuh*: Akses riwayat lengkap di menu baru *Pusat Tindakan* (https://portal-sahil.vercel.app/dashboard/admin/notifikasi).

Semoga kemudahan ini semakin memperlancar koordinasi dakwah dan pembelajaran di ma'had kita tercinta.

Barakallahu fiikum wa jazakumullahu khayran.
```

---

### 📌 [04 November 2026] Pembebasan Tagihan Jurnal KBM bagi Asatidzah yang Sedang Sakit / Izin & Pengalihan ke Tanggungan Administrator
**Target Audiens**: Grup WhatsApp Asatidzah & Pengurus / Admin Portal Sahil  
**Kategori**: Sinkronisasi Presensi Guru, Pembebasan Pengingat Jurnal, & Pengalihan Tanggungan Admin  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah serta Pengurus yang dirahmati Allah Ta'ala, 🌿

Melengkapi penyempurnaan sistem presensi dan pengingat KBM, alhamdulillah kini telah diaktifkan fitur baru:

✨ *SINKRONISASI OTOMATIS: ASATIDZAH SAKIT / IZIN TIDAK DITAGIH JURNAL KBM* ✨

1️⃣ 🚫 *Tidak Ada Tagihan Pengingat WhatsApp ke Ustadz yang Sedang Izin/Sakit*:
• Asatidzah yang mengajukan izin atau sakit (baik melalui perintah WhatsApp *!izin* / *!sakit* maupun melalui Web Portal) secara otomatis *TIDAK AKAN DITAGIH* pengisian jurnal KBM untuk hari tersebut.
• Bot WhatsApp resmi Sahil tidak akan mengirimkan pesan pengingat ke nomor pribadi Ustadz yang sedang berhalangan hadir agar Ustadz dapat fokus beristirahat atau menyelesaikan keperluannya.

2️⃣ 📋 *Otomatis Dialihkan Menjadi Tanggungan Administrator / Badal*:
• Seluruh sesi pembelajaran milik Ustadz yang sedang izin/sakit akan otomatis dicatat ke dalam rekap *Tanggungan Administrator / Guru Pengganti (Badal)* di sistem akademik.
• Pihak Administrator / Pengurus KBM dapat memantau dan melengkapi jurnal atau mencatat penugasan pengganti dari ustadz yang bersangkutan.

3️⃣ 📊 *Pengecekan Jurnal Mandiri (!jurnal)*:
• Apabila Ustadz yang sedang berhalangan hadir mengetik perintah *!jurnal*, bot akan mengonfirmasi bahwa status izin/sakit antum telah tercatat dan seluruh sesi KBM telah dialihkan ke pengurus disertai doa tulus untuk kesembuhan atau kelancaran urusan antum.

Semoga pembaruan ini memberikan ketenangan dan kemudahan bagi segenap Asatidzah yang sedang diuji dengan sakit atau keperluan mendesak.

Jazakumullahu khayran wa barakallahu fiikum. 💐
```

---

### 📌 [04 November 2026] Pembaruan Logika Pengingat Jurnal KBM: Penyesuaian Waktu Spesifik Sesi Siang vs Malam (MTI)
**Target Audiens**: Grup WhatsApp Asatidzah & Pengajar Ma'had Ta'shil Ilmu / Sahabat Ilmu  
**Kategori**: Perbaikan Filter Waktu (Time-Aware Reminder), Pengingat Dua Sesi (16:30 & 20:30 WIB)  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah yang kami muliakan dan dirahmati Allah Ta'ala, 🌿

Menindaklanjuti masukan dari asatidzah terkait sistem pengingat otomatis Jurnal KBM melalui WhatsApp Bot Sahil, alhamdulillah tim pengembang telah selesai memperbarui dan menyempurnakan logika penjadwalan pengingat:

✨ *PENYEMPURNAAN SISTEM PENGINGAT JURNAL KBM BERBASIS WAKTU (TIME-AWARE)* ✨

1️⃣ ⏰ *Pemisahan Jadwal Siang & Malam (MTI)*:
• Sesi pembelajaran sore/malam seperti *MTI (19.45 WIB Ba'da Maghrib)* kini *TIDAK AKAN LAGI* dikirimkan pengingat pada sore hari (16:30 WIB).
• Pengingat sore (pukul 16:30 WIB ba'da Ashar) kini hanya ditujukan khusus untuk sesi KBM siang (SMA, SD, TK) yang jam belajarnya telah selesai.

2️⃣ 🌙 *Pengingat Sesi Malam Ba'da Isya (20:30 WIB)*:
• Bagi Asatidzah pengampu kelas malam (MTI), pesan pengingat jurnal hanya akan dikirimkan pada jadwal malam (pukul 20:30 WIB ba'da Isya) setelah sesi pembelajaran selesai dilaksanakan.

3️⃣ 📊 *Pengecekan Mandiri Lebih Akurat*:
• Jika Ustadz mengetik perintah *!jurnal* di WhatsApp Bot sebelum sesi malam dimulai, bot akan mencatat bahwa sesi yang telah lewat sudah lengkap dan menginfokan jadwal sesi malam yang akan datang tanpa menandainya sebagai sesi yang tertinggal.

Mohon maaf atas ketidaknyamanan dari pesan pengingat yang sempat masuk mendahului jam mengajar Ustadz sebelumnya. Masukan dari Asatidzah sangat membantu kami untuk terus menyempurnakan layanan.

Jazakumullahu khayran wa barakallahu fiikum atas khidmah, kesabaran, dan bimbingan antum kepada para santri. 💐
```

---

### 📌 [04 November 2026] Pemberitahuan Uji Coba Pengingat (Reminder) KBM via WhatsApp Bot Sahil & Permohonan Maaf Penyesuaian Nama Asatidzah
**Target Audiens**: Grup WhatsApp Asatidzah & Pengajar Ma'had Ta'shil Ilmu / Sahabat Ilmu  
**Kategori**: Sosialisasi Bot Pengingat KBM, Rekap Jurnal Harian, & Penyesuaian Database Asatidzah  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Izin menginfokan kepada segenap Asatidzah, bahwa barusan *Sahil WhatsApp Bot* telah mulai melakukan uji coba pengingat (reminder) otomatis rekap Jurnal KBM ke nomor pribadi Ustadz sekalian.

Afwan dan mohon maaf sebesar-besarnya apabila penulisan nama, gelar, atau sapaan Ustadz di pesan bot masih belum sesuai, karena data nama di sistem portal saat ini masih dalam proses penyesuaian & perapian.

Jika ada koreksi nama, nomor, atau jadwal yang kurang tepat, mohon berkenan menginfokan ke Admin agar segera kami perbaiki.

Jazakumullahu khayran wa barakallahu fiikum atas kesabaran dan kerja samanya. 🙏
```

---

### 📌 [03 November 2026] Fitur Auto-Forward Jurnal Pembelajaran KBM ke Grup WhatsApp Kelas via Sahil WhatsApp Bot
**Target Audiens**: Grup Asatidzah, Admin Pengurus, dan Santri/Wali Murid  
**Kategori**: Efisiensi Administrasi Guru, Otomasi Jurnal KBM, & Integrasi Baileys WhatsApp Bot  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah serta Pengurus yang dirahmati Allah Ta'ala,

Alhamdulillah, menanggapi usulan fitur dari asatidzah di lapangan mengenai efisiensi pelaporan jurnal KBM, kini telah resmi dirilis fitur baru:

✨ *FITUR BARU: AUTO-FORWARD JURNAL KBM KE GRUP WHATSAPP KELAS* ✨

Kini asatidzah tidak perlu lagi menyalin dan membagikan laporan jurnal secara manual satu per satu ke setiap grup WhatsApp kelas. Sistem Portal Belajar Sahil dan WhatsApp Bot Sahil (+62 815-3526-1109) telah terintegrasi penuh untuk meneruskan laporan pembelajaran secara otomatis!

🎯 *Keunggulan Fitur:*
1️⃣ ⚡ *Otomatis Terkirim Sekali Simpan*:
Saat asatidzah mengisi dan menyimpan Jurnal Pembelajaran di Portal Belajar Sahil (Menu Akademik ➡️ Tab Jurnal Pembelajaran), laporan KBM otomatis diposting oleh WhatsApp Bot ke grup WhatsApp kelas terkait.

2️⃣ 📋 *Format Laporan Islami, Rapi, & Lengkap*:
Pesan otomatis memuat tanggal, kelas, mata pelajaran, materi/bab yang dipelajari, halaman/ayat, catatan/tugas, serta shortlink rekaman pembelajaran (YouTube/Drive).

3️⃣ 📲 *Tombol Manual "Kirim ke Grup WA"*:
Di setiap riwayat kartu jurnal pada web portal, tersedia tombol langsung [📲 Kirim WA] dan [Salin WA] untuk membagikan ulang kapan saja jika diperlukan.

4️⃣ 🔗 *Cara Praktis Menautkan Grup WhatsApp Kelas (Khusus Guru/Admin)*:
Cukup undang nomor Bot Sahil (*+62 815-3526-1109*) ke dalam grup WhatsApp kelas, lalu ketik perintah berikut di dalam obrolan grup:
👉 `!linkgrup [Nama Kelas]`
_Contoh:_
• `!linkgrup MTI 1`
• `!linkgrup SMA 2`
• `!linkgrup MTI 5`
Bot akan langsung mengonfirmasi bahwa grup kelas telah berhasil ditautkan ke database portal!

📌 *Perintah Tambahan di Grup WA:*
• `!listgrup` : Melihat daftar seluruh grup kelas yang sedang aktif terhubung.
• `!unlinkgrup` : Melepas tautan grup jika ada pergantian kelas baru.

Semoga inovasi ini mempermudah tugas administrasi asatidzah sehingga proses transfer ilmu kepada para santri dapat berlangsung lebih optimal.

Barakallahu fiikum wa jazakumullahu khayran.
```

---

### 📌 [03 November 2026] Pembaruan Dashboard Autentikasi QR Code WhatsApp Bot Sahil & Penanganan Sesi Otomatis
**Target Audiens**: Admin Pengurus & Pemegang Nomor WhatsApp Bot Sahil  
**Kategori**: Infrastruktur WhatsApp Bot, Keandalan Autentikasi QR Code, & Fitur Reset Mandiri  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah pengurus dan pengelola layanan WhatsApp Bot Sahil yang dirahmati Allah Ta'ala,

Alhamdulillah, pembaruan sistem autentikasi WhatsApp Bot di cloud server Render telah selesai dirilis dan siap digunakan kembali:

✨ *PEMBARUAN DASHBOARD QR CODE WHATSAPP BOT SAHIL* ✨

Jika sebelumnya tampilan web bot sempat memuat tanpa henti (spinner terus berputar) akibat residu sesi lama yang belum terverifikasi, kini masalah tersebut telah dituntaskan sepenuhnya:

🎯 *Pembaruan yang Telah Diterapkan:*
1️⃣ 📱 *Tampilan QR Code Instan & Stabil*:
Halaman dashboard kini memunculkan QR Code WhatsApp secara segar, tajam, dan langsung siap dipindai menggunakan kamera aplikasi WhatsApp di HP.

2️⃣ 🔄 *Tombol Reset Sesi Mandiri*:
Tersedia tombol baru *"QR Macet? Klik Reset & Minta QR Baru"* yang dapat diklik kapan saja untuk membersihkan residu sesi dan memunculkan QR Code segar dalam 2 detik tanpa perlu restart server manual.

3️⃣ 🛡️ *Pembersihan Otomatis Residu Sesi (Auto-Purge)*:
Sistem kini secara cerdas menolak dan menghapus token setengah jadi atau sesi kadaluwarsa dari database, sehingga bot tidak akan pernah lagi terjebak dalam putaran putus-sambung (bootloop).

👉 *Langkah Menghubungkan WhatsApp Bot:*
1. Buka tautan: https://sahil-wa-bot.onrender.com
2. Buka aplikasi WhatsApp di HP pengurus
3. Buka menu *Setelan* (Settings) ➡️ *Perangkat Tertaut* (Linked Devices)
4. Tekan *Tautkan Perangkat* lalu sorot kamera ke QR Code di layar.

Setelah terhubung, status akan langsung berubah menjadi hijau *"BOT AKTIF 24 JAM (ONLINE)"* dan bot siap melayani asatidzah serta santri secara otomatis.

Jazakumullahu khayran wa barakallahu fiikum.
```

---

### 📌 [03 November 2026] Aktivasi Mesin AI Multi-Domain Otonom (Autonomous Dynamic Tool Calling) di Seluruh Database Firestore Sahil
**Target Audiens**: Grup Asatidzah, Pengurus / Admin, dan Seluruh Pengguna Portal Sahil  
**Kategori**: Transformasi Mesin AI Cerdas, Dynamic RAG Multi-Domain, & Akses Data Akademik Real-Time  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah serta Pengurus yang dirahmati Allah Ta'ala,

Alhamdulillah, kini sistem asisten cerdas Sahil AI (baik di Web Portal Belajar maupun di WhatsApp Bot Sahil) telah diperbarui secara menyeluruh menjadi Mesin AI Multi-Domain Otonom (*Autonomous Dynamic Tool Calling*):

✨ *FITUR BARU: SAHIL AI ASISTEN MULTI-DOMAIN REAL-TIME* ✨

Sebelumnya asisten AI memerlukan penyesuaian kata kunci satu per satu secara manual. Kini AI telah terhubung secara otonom dan dinamis langsung ke seluruh dokumen resmi database Firestore dengan sistem keamanan berlapis (RBAC Server-Side):

🎯 *Cakupan Data yang Dapat Ditanyakan Secara Alami:*
1️⃣ 📊 *Kehadiran & Status Kedisiplinan*:
• _"Siapa saja santri yang terlambat hari ini?"_
• _"Cek kehadiran Dzulqarnain siswa SMA kelas 3 minggu ini"_
(Menampilkan rekap jam hadir, total terlambat, dan analisis sisa toleransi keterlambatan santri SMA).

2️⃣ 📖 *Jadwal KBM & Guru Pengampu*:
• _"Jadwal KBM hari Kamis untuk Ustadz Ryan"_
• _"Pelajaran apa saja di MTI besok?"_

3️⃣ 📚 *Inventaris & Stok Kitab/Buku*:
• _"Berapa stok kitab Jurumiyyah yang tersedia di gudang?"_
• _"Cek stok buku Balaghah"_

4️⃣ 💳 *Keuangan & Tagihan SPP Santri*:
• _"Apakah ada tagihan SPP Dzulqarnain yang belum lunas?"_

5️⃣ 📝 *Evaluasi, Tugas, & Kuis Aktif*:
• _"Ada tugas atau evaluasi apa yang aktif untuk kelas MTI 1?"_

6️⃣ 🏆 *Rekapitulasi Nilai Ujian Santri*:
• _"Cek nilai kuis santri Dzulqarnain"_

7️⃣ 📅 *Kalender Akademik (Kaldik) & Libur*:
• _"Kapan jadwal libur semester menurut kalender akademik?"_

8️⃣ ✍️ *Presensi & Jurnal Mengajar Asatidzah*:
• _"Apakah hari ini ustadz sudah mengisi jurnal KBM?"_

9️⃣ 📜 *Dauroh Ilmiah Bersertifikat*:
• _"Info dauroh ilmiah yang sedang dibuka dan passing grade ujiannya"_

🛡️ *Keamanan & Privasi Tingkat Tinggi (RBAC)*:
• *Asatidzah & Admin*: Memiliki wewenang penuh mengecek rekap data sekolah, absensi, jurnal, SPP, dan inventaris.
• *Santri*: Hanya dapat melihat data pribadinya (nilai pribadi, tagihan SPP sendiri, jadwal kelasnya).
• *Tamu*: Hanya dapat mengakses informasi umum ma'had.

Silakan manfaatkan kemudahan ini melalui Chat Web Portal maupun WhatsApp Bot Sahil:
👉 https://portal-sahil.vercel.app

Jazakumullahu khayran wa barakallahu fiikum atas sinergi bersama dalam memajukan Ma'had Ta'shil Ilmu & Sahabat Ilmu.
```

---

### 📌 [03 November 2026] Aktivasi Fitur Cek Kehadiran & Status Kedisiplinan Santri Real-Time Khusus Asatidzah & Admin
**Target Audiens**: Grup Asatidzah, Wali Kelas, & Pengurus / Admin Portal Sahil  
**Kategori**: Integrasi Database Real-Time (RAG), Akses Data Presensi Siswa Khusus Guru/Admin, & Ketertiban SOP Kedisiplinan SMA  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah, segenap Asatidzah dan Tim Pengurus yang dirahmati Allah Ta'ala,

Menindaklanjuti masukan konstruktif dari Ustadz Ryan Abu Ahnaf terkait efisiensi pengecekan data di lapangan, alhamdulillah kini telah diaktifkan fitur pencarian data presensi santri secara langsung melalui asisten AI:

✨ *FITUR PENGECEKAN KEHADIRAN & KEDISIPLINAN SANTRI REAL-TIME* ✨

🎯 *Keunggulan & Cara Kerja Fitur:*
1️⃣ 🔍 *Pencarian Langsung via Percakapan (RAG Database Live)*:
Asatidzah dan Admin kini dapat langsung menanyakan status kehadiran santri tertentu di widget Chat Portal maupun via WhatsApp Bot Sahil tanpa perlu membuka menu manual.
Contoh perintah:
• _"Cekkan kehadiran Dzulqarnain siswa SMA kelas 3 minggu ini"_
• _"Bagaimana absensi Dzulqornain pekan ini?"_
• _"Status kedisiplinan Dzulqarnain SMA"_

2️⃣ 📊 *Rincian Faktual & Transparan*:
Sistem otomatis menyajikan:
• Rincian hari & jam keterlambatan (misal: Senin 02 Nov pukul 09:27 WIB dan Selasa 03 Nov pukul 07:58 WIB).
• Rekapitulasi jumlah hadir, terlambat, izin, sakit, dan alpa pekan ini.
• Evaluasi SOP Kedisiplinan SMA (Batas toleransi maks 2x terlambat per pekan. Jika mencapai 2x, sistem memberikan peringatan kritis bahwa kuota telah habis sebelum kewajiban kultum/tausiyah di masjid).

3️⃣ 🛡️ *Privasi & Keamanan Ketat (RBAC Berbasis Server)*:
• *Asatidzah, Wali Kelas, & Admin*: Memiliki hak akses penuh memeriksa kehadiran seluruh santri.
• *Santri*: Dibatasi ketat hanya dapat melihat data presensi dan tugas tausiyah milik pribadi (tidak dapat mengintip catatan santri lain).
• *Tamu*: Wajib login terlebih dahulu ke portal untuk mengakses data akademik.

Silakan dicoba langsung melalui widget obrolan di Web Portal maupun WhatsApp Bot Sahil:
👉 https://portal-sahil.vercel.app

Jazakumullahu khayran wa barakallahu fiikum atas sinergi bersama dalam memajukan ketertiban dakwah dan tarbiyah Ma'had Ta'shil Ilmu & Sahabat Ilmu.
```

---

### 📌 [03 November 2026] Penjelasan Transparansi Jadwal Asatidzah & Konsolidasi Kelas Gabungan/Paralel KBM
**Target Audiens**: Asatidzah, Admin Pengurus, & Civitas Ma'had  
**Kategori**: Akurasi Data Jadwal, Konsolidasi Kelas Paralel MTI, & Keandalan Bot Sahil  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah serta Pengurus yang dirahmati Allah Ta'ala,

Menindaklanjuti audit data jadwal KBM dan sinkronisasi bot WhatsApp dengan database portal, kami ingin menyampaikan penjelasan resmi dan pembaruan teknis terkait pencatatan sesi mengajar:

✨ *PENJELASAN DATA JADWAL & KONSOLIDASI KELAS GABUNGAN/PARALEL* ✨

🎯 *Hasil Audit & Pembaruan Sistem:*
1️⃣ 🔄 *Sinkronisasi Bot & Firebase 100% Valid*:
Bot WhatsApp dan Portal AI membaca data langsung secara real-time dari dokumen koleksi jadwal resmi. Seluruh data yang ditampilkan bot merupakan cerminan langsung dari jadwal yang tersimpan di sistem akademik.

2️⃣ 📚 *Konsolidasi Kelas Paralel / Gabungan MTI*:
Bagi kajian yang bersifat gabungan lintas angkatan di waktu yang sama (seperti materi Tathbiq Qira'ah Kutub pada Kamis malam yang diikuti santri MTI Angkatan 1, 2, 3, dan 4 secara serentak), sistem bot kini secara cerdas mengelompokkannya menjadi *1 Sesi Gabungan*.
Asatidzah tidak akan lagi menerima notifikasi atau catatan berganda untuk jam mengajar yang sama.

3️⃣ 🧹 *Penertiban Slot Mata Pelajaran*:
Pengurus dan Admin Akademik dapat meninjau serta menyesuaikan pembagian mata pelajaran secara fleksibel melalui menu Admin > Jadwal KBM di portal:
👉 https://portal-sahil.vercel.app/dashboard/admin/jadwal

4️⃣ 💬 *Akurasi Chat Asisten AI Web*:
Parser jadwal pada Chatbot Web telah diselaraskan penuh dengan struktur database dokumen Firestore sehingga mampu menjawab jadwal harian asatidzah secara presisi.

Jazakumullahu khayran wa barakallahu fiikum atas perhatian dan kerja samanya.
```

---

### 📌 [03 November 2026] Kebijakan Transparansi AI (Anti-PHP) & Tiket Otomatis Permintaan Pengingat KBM
**Target Audiens**: Asatidzah & Admin Pengurus Portal Sahil  
**Kategori**: Standarisasi Respons AI (Anti-Overpromising), Integrasi Helpdesk, & Otomasi Pengingat  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah yang dirahmati Allah Ta'ala,

Guna menjaga ketertiban komunikasi dan mencegah kesalahpahaman informasi (*over-promising* / janji palsu asisten AI), kini sistem Sahil AI Assistant (baik di Web maupun di WhatsApp) telah diperbarui dengan standar:

✨ KEBIJAKAN TRANSPARANSI ALUR & TIKET OTOMATIS PENGINGAT KBM ✨

🎯 Pembaruan & Alur Kerja:
1️⃣ 🚫 Kebijakan Anti-PHP (Kejujuran Sistem):
Ketika asatidzah meminta diingatkan jadwal atau tugas berkala (contoh: "Tolong ingatkan saya setiap Jumat untuk buat soal evaluasi"), AI dilarang mengaku bisa menyetel alarm sendiri. AI akan secara jujur menjelaskan alur yang nyata dan mengarahkan asatidzah ke menu terkait.

2️⃣ 🎫 Pembuatan Tiket Otomatis ke Pusat Masukan & Helpdesk:
Setiap permohonan pengingat atau jadwal khusus otomatis tercatat sebagai tiket baru berkategori "Pengingat" di panel admin (Pusat Masukan & Helpdesk).

3️⃣ 👨‍💼 Penjadwalan & Tindak Lanjut Pengurus:
Tim Admin Pengurus meninjau tiket tersebut dan mendaftarkannya ke server pengingat WhatsApp resmi Sahil, sehingga pesan pengingat masuk tepat waktu ke nomor HP asatidzah setiap pekannya.

4️⃣ 🖥️ Akses Mandiri:
Asatidzah tetap dapat mengelola materi atau membuat soal secara mandiri kapan saja melalui menu Akademik (tab Tugas & Ujian) di:
👉 https://portal-sahil.vercel.app/dashboard/guru/akademik?tab=tugas

Jazakumullahu khayran wa barakallahu fiikum.
```

---

### 📌 [03 November 2026] Pembaruan Tampilan Mobile & Kunci Dimensi Layar (Anti-Zoom & Bottom Sheet AI Chat)
**Target Audiens**: Seluruh Pengguna Portal Belajar Sahil (Asatidzah, Santri, dan Wali Murid)  
**Kategori**: Stabilitas Tampilan Mobile (UI/UX) & Asisten Chat Web 24 Jam  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap keluarga besar Portal Belajar Sahil yang dirahmati Allah Ta'ala,

Alhamdulillah, telah dilakukan pembaruan teknis pada tampilan web di perangkat HP (Mobile View) demi kenyamanan berinteraksi:

✨ *PENGUNCIAN DIMENSI LAYAR HP & BOTTOM SHEET AI CHAT 24 JAM* ✨

🎯 *Pembaruan yang Telah Diterapkan:*
1️⃣ 📱 *Dimensi Layar Terkunci Rapi (Bebas Geser / Goyang)*:
Sebelumnya ketika mengetik di form input atau membuka modul AI pada sebagian peramban HP (khususnya iPhone/Safari), layar dapat membesar (auto-zoom) atau bergeser ke samping. Kini seluruh dimensi viewport telah dikunci paten (*strict viewport lock & overflow isolation*), sehingga halaman web tidak akan melar atau bergeser sama sekali.

2️⃣ 💬 *Jendela Chat AI Model Drawer (Bottom Sheet)*:
Pada tampilan layar HP, tombol *Sahil AI 24 Jam* kini membuka jendela obrolan dalam bentuk laci bawah (*bottom sheet drawer*) yang halus dan terisolasi penuh dari halaman utama. Antum dapat bertanya jadwal, cara izin, atau materi tanpa mengganggu tampilan menu lain di belakangnya.

3️⃣ 🎛️ *Navigasi Bawah Bebas Halangan*:
Tombol bulat obrolan diposisikan secara pas di atas navbar bawah mobile, dan akan otomatis disembunyikan saat jendela chat dibuka agar layar tetap lapang dan bersih.

4️⃣ 🖥️ *Akses Edit Profil di Laptop / PC*:
Kini menu "Edit Profil" juga telah disematkan langsung pada bilah navigasi samping desktop, memudahkan pengguna komputer untuk memperbarui biodata atau nomor kontak.

Silakan akses Portal Belajar Sahil di browser HP antum (cukup lakukan *refresh* / muat ulang jika tampilan sebelumnya masih tersimpan):
👉 https://portal-sahil.vercel.app

Jazakumullahu khayran wa barakallahu fiikum.
```

---

### 📌 [03 November 2026] Peluncuran Pusat Masukan Pengguna (AI Helpdesk) & Fitur AI Cerdas Portal Sahil
**Target Audiens**: Seluruh Pengguna (Asatidzah, Santri, Wali Murid, dan Admin)  
**Kategori**: Modul AI Helpdesk, Pusat Bantuan, & Otomasi Akademik  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah, asatidzah, santri, dan para wali murid yang dirahmati Allah Ta'ala,

Alhamdulillah, guna menghadirkan pelayanan ma'had yang responsif dan memudahkan komunikasi, kini Portal Belajar Sahil resmi meluncurkan pembaruan terpadu:

✨ *PUSAT MASUKAN & AI HELPDESK RESMI PORTAL SAHIL* ✨

Mulai hari ini, asatidzah, santri, dan wali santri dapat menyampaikan kendala teknis, pertanyaan akademik, maupun saran perbaikan langsung melalui chat WhatsApp resmi Sahil AI Bot (Aktif 24 Jam):

🎯 *Manfaat & Cara Penggunaan:*
1️⃣ 🤖 *Bantuan Otomatis Cerdas & Instan*:
Jika antum menghadapi kendala teknis atau pertanyaan (misal: cara izin sakit, cara setor mutaba'ah, kendala rapot, cara isi jurnal kasyfu syubhat), Sahil AI Bot akan langsung memberikan petunjuk langkah demi langkah beserta link formulirnya.

2️⃣ 📝 *Pencatatan Masukan & Keluhan Otomatis*:
Setiap laporan kendala, bug, keluhan, atau ide perbaikan yang antum kirimkan akan otomatis dicatat ke sistem pusat pengembang (*Firestore database*) untuk segera dievaluasi dan disesuaikan kodenya.
👉 Cukup ketik keluhan/saran antum di chat WA bot, atau gunakan format: *!keluhan [isi kendala]* / *!saran [ide usulan]*.

3️⃣ 📊 *Pusat Masukan Admin (Web Dashboard)*:
Tim pengurus dan admin ma'had kini memiliki menu *Pusat Masukan & Helpdesk* di dashboard web untuk memantau seluruh kendala pengguna secara real-time, meninjau status, serta menghubungi pengguna kembali via WhatsApp.

4️⃣ ⏰ *Pengingat Jurnal KBM Asatidzah Terjadwal*:
Pengingat mengajar harian otomatis setiap 16:30 & 20:30 WIB bagi sesi yang belum tercatat jurnalnya.

Akses Menu Helpdesk Admin:
👉 https://portal-sahil.vercel.app/dashboard/admin/feedback

Jazakumullahu khayran wa barakallahu fiikum atas partisipasi aktif antum sekalian dalam menyempurnakan kualitas pembelajaran di Sahabat Ilmu & Ma'had Ta'shil Ilmu.
```

---

### 📌 [03 November 2026] Pengingat Otomatis Jurnal KBM Harian Asatidzah via WhatsApp Bot (24 Jam)
**Target Audiens**: Grup Asatidzah Pengampu KBM & Grup Pengurus / Admin Akademik  
**Kategori**: Otomasi Akademik & Pengingat KBM WhatsApp Bot  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah pengampu KBM yang dirahmati Allah Ta'ala,

Alhamdulillah, guna mendukung ketertiban dokumentasi pembelajaran dan memudahkan asatidzah sekalian, kini *Sahil AI WhatsApp Bot* (Layanan Otomatis 24 Jam) telah dilengkapi fitur pengingat jurnal KBM:

✨ *PENGINGAT OTOMATIS JURNAL KBM HARIAN ASATIDZAH* ✨

🎯 *Cara Kerja & Manfaat Fitur Baru:*
1️⃣ ⏰ *Jadwal Pengingat Terjadwal*:
Sistem otomatis memeriksa jadwal KBM harian setiap Senin s.d. Jumat pada pukul 16:30 WIB (ba'da Ashar) dan 20:30 WIB (ba'da Isya).

2️⃣ 🤖 *Pengingat Personal & Spesifik via WhatsApp*:
Jika terdapat sesi mengajar hari ini yang belum tercatat jurnalnya di web portal, bot akan mengirimkan pesan pengingat personal ke WhatsApp Ustadz pengampu yang memuat:
• Nama Kelas & Mata Pelajaran yang belum diisi
• Jam/Waktu Sesi KBM
• Tautan langsung 1-klik untuk membuka formulir jurnal di portal

3️⃣ 🔍 *Fitur Cek Mandiri (!jurnal)*:
Asatidzah dapat mengecek status kelengkapan jurnal pribadi kapan saja dengan mengirimkan pesan:
👉 Ketik: *!jurnal* ke nomor WhatsApp Bot Sahil
Bot akan langsung merespons apakah seluruh jurnal hari ini sudah lengkap atau masih ada sesi yang terlewat.

4️⃣ 🛡️ *Panel Admin (!cekjurnal & !ingatkanjurnal)*:
Admin / pengurus akademik dapat memantau rekap kepatuhan jurnal seluruh asatidzah dan memicu broadcast pengingat instan kapan saja.

Tautan Portal Akademik:
👉 https://portal-sahil.vercel.app/dashboard/guru/akademik?tab=jurnal

Jazakumullahu khayran wa barakallahu fiikum atas khidmah dan dedikasi asatidzah sekalian dalam mentarbiyah para santri.
```

---

### 📌 [02 November 2026] Fitur Pintasan Cepat Pencatatan Jurnal Materi Kasyfu Syubhat (21 Sesi)
**Target Audiens**: Grup WhatsApp Asatidzah Pengampu KBM  
**Kategori**: Modul Akademik & Pencatatan Jurnal Mengajar  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah pengampu KBM yang dirahmati Allah Ta'ala,

Alhamdulillah, telah ditambahkan fitur baru pada sistem pencatatan jurnal KBM di Portal Belajar Sahil:

✨ *FITUR SHORTCUT / PINTASAN PENCATATAN JURNAL KASYFU SYUBHAT* ✨

Kini Asatidzah pengampu kitab *Kasyfu Asy-Syubuhat* dapat mencatat jurnal pembelajaran dengan jauh lebih cepat, rapi, dan terstruktur tanpa perlu mengetik judul materi secara manual:

🎯 *Keunggulan Fitur Pintasan Baru:*
1️⃣ ⚡ *1-Klik Buka Jurnal Kasyfu Syubhat*:
Tombol pintasan cepat disematkan di menu utama Akademik dan Beranda Guru untuk langsung membuka formulir jurnal materi Kasyfu Syubhat.

2️⃣ ⭐ *Deteksi Cerdas Sesi Berikutnya*:
Sistem otomatis membaca riwayat sesi yang telah diajarkan sebelumnya dan memberikan rekomendasi tombol *"Isi Instan Sesi Ini"* untuk pertemuan berikutnya.

3️⃣ 📖 *Auto-Fill Rujukan Kitab & Sub-Topik Lengkap*:
Sekali klik pada salah satu dari 21 sesi pertemuan, sistem otomatis mengisi:
• Judul Pertemuan & Materi Pembahasan
• Nomor Halaman Rujukan Kitab (Hal. 583–665)
• Ringkasan Pokok Bahasan & Sub-Topik Pembelajaran

4️⃣ 🔍 *Pencarian Cepat & Filter Status Sesi*:
Tersedia kolom pencarian topik (contoh: "syafaat", "rububiyyah", "istighatsah") serta filter sesi *Belum Terlaksana* vs *Sudah Tercatat*.

Silakan coba fitur ini langsung melalui menu Guru:
👉 https://portal-sahil.vercel.app/dashboard/guru/akademik

Jazakumullahu khayran wa barakallahu fiikum atas khidmah dan bimbingan asatidzah sekalian dalam mentarbiyah santri.
```

---

### 📌 [02 November 2026] Fitur Filter Bulanan & Rekap Jurnal KBM Fleksibel
**Target Audiens**: Grup Asatidzah & Tim Admin Akademik  
**Kategori**: Administrasi KBM & Monitoring Jurnal Mengajar  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah serta Tim Admin Akademik yang dirahmati Allah Ta'ala,

Alhamdulillah, telah dirilis fitur pembaruan pada modul *Jurnal KBM & Monitoring Mengajar* di Portal Belajar Sahil:

✨ *FITUR FILTER BULANAN JURNAL KBM & MONITORING FLEKSIBEL* ✨

Kini Asatidzah dan Tim Admin tidak lagi terbatas hanya melihat jurnal "Bulan Ini" atau "Minggu Ini" saja. Pengecekan rekap mengajar bulanan kini jauh lebih fleksibel:

🎯 *Pembaruan di Menu Guru (Akademik):*
1. 🗓️ *Pilihan Bulan Dinamis*: Asatidzah dapat langsung memilih bulan yang ingin dilihat (November 2026, Oktober 2026, September 2026, dst.) pada dropdown periode.
2. 📆 *Pemilih Kalender Kustom*: Tersedia opsi "Pilih Bulan Kalender..." untuk mengecek riwayat jurnal pada bulan/tahun spesifik apa pun.
3. 🏷️ *Badge Filter Aktif & Reset Cepat*: Menampilkan penanda bulan yang sedang aktif dan tombol 1-klik untuk mereset filter.

🎯 *Pembaruan di Panel Admin (Dashboard & Arsip Pembelajaran):*
1. 📊 *Monitoring Bulanan Fleksibel*: Widget kepatuhan jurnal di Beranda Admin kini memiliki sub-bar "Bulan Ini", "Bulan Lalu", serta pilihan bulan kustom. Sistem otomatis menghitung daftar asatidzah yang belum mengisi jurnal untuk bulan yang dipilih.
2. 📑 *Filter Arsip & Ekspor Excel*: Menu Arsip Pembelajaran kini dilengkapi filter "Bulan KBM" sehingga riwayat materi dan ekspor laporan ke Excel dapat difilter per bulan secara rapi.

Silakan akses melalui portal:
• 👨‍🏫 Menu Akademik Guru: https://portal-sahil.vercel.app/dashboard/guru/akademik
• 📊 Monitoring Admin: https://portal-sahil.vercel.app/dashboard/admin

Jazakumullahu khayran wa barakallahu fiikum atas ketertiban dan dedikasi asatidzah dalam mendokumentasikan KBM.
```

---

### 📌 [02 November 2026] Pembaruan Sinkronisasi Ringkasan Nilai & Pengerjaan Ujian di Menu Guru
**Target Audiens**: Grup WhatsApp Asatidzah & Guru  
**Kategori**: Modul Akademik & Penugasan Guru  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Asatidzah pengampu KBM yang dirahmati Allah Ta'ala,

Alhamdulillah, telah dilakukan perbaikan dan optimalisasi pada sistem rekap nilai & kartu tugas di *Portal Belajar Sahil*:

✨ *PEMBARUAN REKAP NILAI & KARTU PENUGASAN GURU* ✨
1️⃣ *Sinkronisasi Data Pengerjaan Siswa 100% Akurat*:
Sebelumnya pada kartu tugas/ujian di beranda guru dan menu akademik sempat menampilkan "0 Siswa" meskipun santri telah selesai mengerjakan, dikarenakan pembatasan pemuatan database global. Kini sistem telah dioptimalkan secara terarah (*targeted batch query*), sehingga total santri yang mengumpulkan dan rata-rata nilai kelas langsung terhitung akurat dan seketika pada kartu utama.

2️⃣ *Status "DITUTUP" / "AKTIF" pada Tugas*:
Tombol hijau *Buka Tugas* / *Tutup Tugas* pada kartu penugasan berfungsi untuk mengontrol akses pengerjaan santri:
• Status *Aktif*: Santri dapat membuka dan mengerjakan ujian/tugas melalui portal.
• Status *Ditutup*: Akses pengerjaan dikunci sementara setelah batas waktu pengerjaan berakhir. Asatidzah dapat membuka kembali akses kapan saja dengan 1-klik tombol *Buka Tugas*.

Silakan cek rekap penugasan dan nilai santri melalui:
👉 https://portal-sahil.vercel.app/dashboard/guru/akademik

Jazakumullahu khayran wa barakallahu fiikum atas bimbingan dan khidmah asatidzah sekalian.
```

---

### 📌 [02 November 2026] Peluncuran Bot Asisten WhatsApp Sahil 24 Jam & Sistem Perizinan Berjenjang
**Target Audiens**: Seluruh Sivitas Akademika (Grup Santri MTI, Grup Orang Tua/Santri SMA, & Grup Asatidzah)  
**Kategori**: Bot Otomasi WhatsApp, AI Assistant, & Layanan Perizinan Mandiri  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap keluarga besar Sahabat Ilmu & Ma'had Ta'shil Ilmu (MTI),

Alhamdulillah, kini telah hadir layanan resmi:
🤖 *BOT ASISTEN WHATSAPP PORTAL SAHIL 24 JAM*

Layanan ini dirancang untuk mempermudah ikhwah sekalian dalam mengakses informasi akademik, jadwal kajian/KBM, serta perizinan secara otomatis dan cepat langsung melalui WhatsApp.

✨ *FITUR & CARA PENGGUNAAN:*

1️⃣ *Tanya Jadwal KBM & Kajian (Didukung AI Cerdas)*
Ketik pertanyaan secara wajar atau gunakan perintah singkat:
• Contoh: `Besok selasa jadwal di mti apa ya?`
• Atau ketik: `!jadwal`
Bot akan langsung membaca database resmi Portal Sahil dan memberikan rincian mata pelajaran/kitab, waktu, dan ustadz pengampu.

2️⃣ *Perizinan & Sakit Mandiri Berjenjang:*
• 🎓 *Santri SMA*:
  Ketik `!sakit [alasan]`. Untuk menjaga kedisiplinan santri formal, bot akan meminta foto Surat Dokter / Surat Izin tertulis dari Orang Tua. Begitu foto dikirimkan ke chat, sistem akan otomatis mencatat presensi Sakit ke database.
• 📖 *Santri MTI*:
  Ketik `!izin [alasan]` atau `!sakit [alasan]`. Langsung disetujui otomatis dan bot akan menyertakan tautan rekaman kajian agar materi thalabul ilmi tidak tertinggal.
• 👨‍🏫 *Asatidzah*:
  Ketik `!izin [alasan]`. Langsung disetujui tanpa verifikasi berbelit dan dicatat rapi ke rekap perizinan asatidzah.

3️⃣ *Cek Status Kedisiplinan & Tausiyah (Khusus SMA)*
Ketik: `!tausiyah`
Untuk mengecek rekap keterlambatan pekan berjalan dan jadwal tugas tausiyah edukatif.

4️⃣ *Menu Bantuan Lengkap*
Ketik: `!menu` untuk melihat seluruh panduan perintah yang tersedia.

🌐 Web Portal Belajar:
👉 https://portal-sahil.vercel.app

Jazakumullahu khayran wa barakallahu fiikum atas sinergi dan kerja sama segenap sivitas akademika Sahabat Ilmu.
```

---

### 📌 [01 November 2026] Fitur Tombol Salin & Hubungi WhatsApp Tugas Tausiyah Santri SMA
**Target Audiens**: Admin Kesantrian & Pengurus Kedisiplinan SMA  
**Kategori**: Modul Kedisiplinan & Penugasan Edukatif Tausiyah  

```text
Assalamu'alaikum Warahmatullahi Wabarakatuh,

Ikhwah fillah dan segenap Tim Admin Kesantrian SMA Sahabat Ilmu,

Alhamdulillah, telah dirilis fitur baru pada modul *Kedisiplinan & Jadwal Tausiyah Santri SMA*:

✨ *TOMBOL SALIN PESAN & HUBUNGI LANGSUNG VIA WHATSAPP KE SANTRI* ✨
Kini admin dan pembina kedisiplinan dapat langsung menyalin draf pemberitahuan atau menghubungi santri via WhatsApp dengan 1 kali klik:

🎯 *Fitur Utama:*
1. 📋 *Tombol "Salin Pesan"*: Menyalin draf pesan notifikasi resmi santri ke clipboard secara instan, lengkap dengan rincian hari & jam keterlambatan (WIB), tanggal kultum, sesi sholat, tempat masjid, dan tema materi.
2. 💬 *Tombol "Hubungi WA"*: Langsung membuka WhatsApp Web / Aplikasi WA (`wa.me`) dengan nomor santri dan pesan rapi yang sudah terisi otomatis tanpa perlu mengetik ulang.
3. 📱 *Modal Simpan Nomor WA Cepat*: Jika santri belum memiliki nomor WA terdaftar di sistem, admin dapat langsung menginputnya; sistem akan otomatis menyimpan nomor ke profil santri dan seketika membuka chat WhatsApp.
4. ⚡ *Aksi Cepat di Modal Penjadwalan*: Tombol salin dan buka WA juga tersedia langsung di dalam formulir penjadwalan tausiyah.
5. 🛡️ *Pesan Peringatan Dini (1-2x Terlambat)*: Santri dalam pemantauan juga dapat dikirimi pesan pengingat persuasif terkait sisa kuota keterlambatan sebelum terkena konsekuensi tausiyah.

Silakan akses modul melalui tautan:
👉 https://portal-sahil.vercel.app/dashboard/admin/data-kehadiran?tab=tausiyah

Jazakumullahu khayran wa barakallahu fiikum atas ikhtiar bersama dalam membimbing kedisiplinan santri.
```

---

### 📌 [30 Oktober 2026] Fitur Impor Naskah Soal Notepad (.txt / Copas) Tanpa AI
**Target Audiens**: Grup WhatsApp Asatidzah & Guru  
**Kategori**: Modul Akademik & Evaluasi KBM  

```text
Assalamu'alaikum warahmatullah wabarakatuh,

Ikhwah fillah dan segenap Asatidzah yang dirahmati Allah Ta'ala,

Alhamdulillah, telah dirilis pembaruan fitur pada menu *Akademik & Penugasan* di Web Portal Belajar Sahil:

✨ *FITUR BARU: IMPOR NASKAH SOAL NOTEPAD (TANPA AI)* ✨
Kini ustadz yang telah menyusun soal sendiri di Notepad/Word tidak perlu lagi menyalin satu per satu ke form kuis. Cukup unggah file `.txt` atau langsung tempel (copas) seluruh teks soal, sistem akan otomatis memetakan nomor soal, pilihan ganda, dan kunci jawaban secara instan (100% presisi sesuai ketikan ustadz, tanpa campur tangan / diubah oleh AI).

📌 *Cara Menggunakan:*
1. Buka menu *Akademik* ➡️ klik *Buat Penugasan Baru*.
2. Pilih tab hijau: *📥 Impor Naskah (.txt / Copas)*.
3. Unggah file `.txt` atau langsung *Paste* teks soal dari Notepad.
4. Klik *Masukkan Soal ke Lembar Ujian*.
5. Tinjau sebentar soal & kunci jawaban yang sudah otomatis terpilih, lalu klik *Terbitkan ke Kelas*.

📝 *Contoh Format Praktis di Notepad:*
1. Siapakah nabi terakhir yang diutus Allah?
A. Nabi Musa 'alaihissalam
B. Nabi Isa 'alaihissalam
C. Nabi Muhammad shallallahu 'alaihi wa sallam
D. Nabi Ibrahim 'alaihissalam
Kunci: C

2. Rukun iman yang kelima adalah iman kepada hari akhir.
Kunci: Benar

*(Sistem juga mendukung pilihan A-B-C-D, huruf Arab أ-ب-ج-د, tanda bintang `*C. Opsi Benar`, atau format `Jawaban: C`)*

Silakan dicoba melalui tautan:
👉 https://portal-sahil.vercel.app/dashboard/guru/akademik

Jazakumullahu khayran wa barakallahu fiikum atas khidmah dan bimbingan asatidzah sekalian dalam mendidik para thalibul ilmi.
```

---

### 📌 [30 Oktober 2026] Pembaruan Tampilan Mobile: Navigasi Sliding Menu Akademik Guru
**Target Audiens**: Grup WhatsApp Asatidzah & Guru  
**Kategori**: Tampilan & Kenyamanan Penggunaan Mobile (UI/UX)  

```text
Assalamu'alaikum warahmatullah wabarakatuh,

Ikhwah fillah dan segenap Asatidzah yang dirahmati Allah Ta'ala,

Alhamdulillah, telah dilakukan pembaruan tampilan pada menu *Akademik Guru* di Web Portal Belajar Sahil:

✨ *NAVIGASI SLIDING CARD LEBIH HEMAT RUANG PADA HP/TABLET* ✨
Kini 5 kartu metrik utama di halaman Akademik (*Jurnal KBM, Silabus Mapel, Tugas & Ujian, Sesi Hari Ini, dan Bank Soal AI*) telah dirampingkan menjadi *sliding carousel* horizontal pada layar HP:
- 📱 Menghemat ruang layar vertikal hingga ~280px (tidak perlu lagi scroll panjang untuk melihat jadwal atau jurnal KBM).
- 👆 Cukup geser (swipe) ke samping dengan jari atau gunakan tombol panah `<` / `>` untuk berpindah kartu.
- 🎯 Mengetuk salah satu kartu akan otomatis memposisikan kartu tepat di tengah layar secara halus.
- 💻 Pada layar laptop / PC, tampilan tetap menggunakan 5 kolom lengkap yang rapi dan elegan.

Silakan akses langsung melalui browser HP antum:
👉 https://portal-sahil.vercel.app/dashboard/guru/akademik

Jazakumullahu khayran wa barakallahu fiikum atas khidmah asatidzah sekalian.
```

---

### 📌 [30 Oktober 2026] Pengingat Jadwal KBM & Tugas Santri (Format Langsung Edit)
**Target Audiens**: Grup WhatsApp Kelas Santri / Wali Murid  
**Kategori**: Notifikasi Operasional & KBM  

```text
Assalamu'alaikum ikhwah fillah,

Pengingat jadwal KBM santri untuk hari ini/besok:

📖 [Nama Mata Pelajaran / Kitab]
⏰ Waktu: Sesuai jadwal sesi
👨‍🏫 Pengampu: Asatidzah terdaftar

📌 Catatan Penting:
• Mohon hadir tepat waktu sebelum sesi KBM dimulai
• Jangan lupa mengisi absensi di Web Portal Belajar:
  👉 https://portal-sahil.vercel.app/dashboard/siswa/absen
• Siapkan kitab kajian dan alat tulis

Jazakumullahu khayran wa barakallahu fiikum.
```

---

### 📌 [28 Oktober 2026] Pengingat Pengisian Jurnal Harian KBM Asatidzah
**Target Audiens**: Jalur Pribadi (Japri) / Grup Asatidzah  
**Kategori**: Administrasi KBM & Monitoring Jurnal  

```text
Assalamu'alaikum warahmatullah wabarakatuh Ustadz [Nama Ustadz],

Mengingatkan kembali untuk berkenan mengisi Jurnal KBM harian di Portal Belajar Sahil:

📚 Sesi Terdaftar: [Daftar Mata Pelajaran & Kelas]

Link pengisian jurnal:
👉 https://portal-sahil.vercel.app/dashboard/guru/jurnal

Jazakumullahu khayran wa barakallahu fiikum atas khidmah dan bimbingan Ustadz.
```

---

## 🛠️ RIWAYAT LOG TEKNIS PEMBARUAN (CHANGELOG)

### [2026-12-25]
#### Ditambahkan & Dioptimalkan (Added & Optimized)
- **Perluasan Input Nilai Mapel Mode Per-Santri ke Jenjang MTI & Marwah (`src/types/index.ts`, `src/lib/validations/subject-gradebook.ts`, `src/app/actions/subject-gradebook-actions.ts`, `src/app/dashboard/guru/nilai-mapel/page.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/akademik/page.tsx`, `src/app/dashboard/admin/akademik/page.tsx`)**:
  - Memperluas tipe `SubjectGradebookDoc.level` menjadi `"SMA" | "MTI"` dan menambahkan konstanta `GRADEBOOK_SMA_CLASSES`, `GRADEBOOK_MTI_CLASSES`, serta `GRADEBOOK_SUPPORTED_CLASSES` (SMA Kelas 1–3, MTI Angkatan 1–6, Marwah Angkatan 1–6) di skema Zod.
  - Memperbarui `fetchCachedDiniyahSubjectGradebooks` (cache tag `"subject-gradebooks"`, key `"diniyah-subject-gradebooks-v2"`, `where("level", "in", ["SMA", "MTI"])`, `limit(200)`), menambahkan `getDiniyahSubjectGradebooksAction`, serta menentukan `level` dan pesan sukses secara dinamis (`SMA` / `MTI`) di `saveSubjectGradebookAction`.
  - Menambahkan tab jenjang `SMA` / `MTI`, pembacaan query `?jenjang=mti|sma` (dibungkus `<Suspense>`), filter angkatan MTI/Marwah aktif, serta label & tautan rapot dinamis di `/dashboard/guru/nilai-mapel`.
  - Memperbarui tautan navigasi di `admin/rapot`, `guru/akademik`, dan `admin/akademik` agar mengarah ke jenjang yang sesuai.
- **Full Mode Per-Santri, Simpan Parsial, & Isolasi Cache `subject-gradebooks` (`src/lib/validations/subject-gradebook.ts`, `src/app/actions/subject-gradebook-actions.ts`, `src/app/dashboard/guru/nilai-mapel/page.tsx`)**:
  - Menambahkan opsi `mergeEntries?: boolean` pada `saveSubjectGradebookSchema` dan `saveSubjectGradebookAction` agar penyimpanan 1 santri menggabungkan entri terbaru ke `subject_gradebooks.entries` tanpa menimpa nilai santri lain serta hanya membaca/menulis dokumen `diniyah_reports` milik santri yang diubah (2 read + 2 write).
  - Membungkus query `getSmaSubjectGradebooksAction` dengan `unstable_cache` (tag `"subject-gradebooks"`, revalidate 1800 detik) dan mengganti `revalidateTag("rapot-dataset")` menjadi `revalidateTag("subject-gradebooks")` agar setiap klik Simpan tidak lagi mereset cache massal 30 menit untuk koleksi `users`, `attendance`, `leaves`, `assignments`, dan `student_answers`.
  - Merombak `/dashboard/guru/nilai-mapel` menjadi **Full Mode Per-Santri**: daftar santri *sticky* + pencarian & progres di desktop, selector dropdown + `‹`/`›` di mobile/tablet, 1 kartu fokus santri aktif dengan tombol **Simpan Santri Ini**, **Simpan & Lanjut →**, serta tombol kondisional **Simpan Semua** saat lebih dari 1 santri berubah.
  - Mengganti state `isDirty` tunggal dengan `dirtyStudentIds` & `columnsDirty` serta menjaga hidrasi memakai `initializedContextRef` dan `dataRevision` agar penyimpanan 1 santri tidak mereset draf belum tersimpan milik santri lain.

#### Diperbaiki (Fixed)
- **Bug Refresh & Hilangnya Kolom Baru pada Input Nilai Mapel SMA (`src/context/ToastContext.tsx`, `src/app/dashboard/guru/nilai-mapel/page.tsx`)**:
  - Mememoisasi objek `contextValue` pada `ToastContext.Provider` menggunakan `useMemo` agar kemunculan/hilangnya notifikasi *toast* tidak lagi menghasilkan referensi konteks baru yang memicu ulang efek pemuatan data di konsumen `useToast` (termasuk `/dashboard/guru/nilai-mapel` dan `/dashboard/admin/notifikasi`).
  - Memisahkan dependensi `loadAllData` di `src/app/dashboard/guru/nilai-mapel/page.tsx` dari `toast` menggunakan `toastRef` sehingga pemanggilan toast saat menekan **Tambah Tugas**, **Tambah Ujian**, **Terapkan Adab**, atau **Tarik Ulang Portal** tidak pernah lagi memicu `loadAllData(false)` maupun mereset perubahan belum tersimpan.
  - Menambahkan state `recentlyAddedColId` dan `columnHeaderInputRefs` agar kolom Tugas/Ujian yang baru ditambahkan otomatis di-*scroll*, di-*focus*, di-*select* pada tabel desktop serta diberi sorotan visual sementara di desktop maupun kartu mobile.

### [2026-12-18]
#### Ditambahkan & Diperbarui (Added & Updated)
- **Multi-Kolom Tugas & Tombol Tambah Ujian/Tugas Langsung di Kolom Penilaian Mapel SMA (`src/types/index.ts`, `src/lib/validations/subject-gradebook.ts`, `src/app/actions/subject-gradebook-actions.ts`, `src/app/dashboard/guru/nilai-mapel/page.tsx`)**:
  - Memperluas tipe `SubjectGradebookStudentEntry` (`taskScores?: Record<string, number | null>`) dan `SubjectGradebookDoc` (`taskColumns?: SubjectGradebookExamColumn[]`), serta skema Zod `subjectGradebookEntrySchema` dan `saveSubjectGradebookSchema` agar mendukung 1 hingga 12 kolom penilaian Tugas per mata pelajaran secara paralel dengan kolom Ujian.
  - Memperbarui `saveSubjectGradebookAction` agar memvalidasi, menormalisasi, menghitung ulang rata-rata `taskScores` secara otoritatif di server, menyimpan `taskColumns` serta `taskScores` ke `subject_gradebooks`, dan tetap menyinkronkan `tugasAvg` akhir ke `diniyah_reports`.
  - Menambahkan state & handler multi-kolom Tugas (`handleAddTaskColumn`, `handleRenameTaskColumn`, `handleRemoveTaskColumn`, `handleTaskScoreChange`, `computeRowTugasAvg`, dan deteksi `untrackedPortalTasks`) di `/dashboard/guru/nilai-mapel`, beserta tombol **`+ Tambah Tugas`** di toolbar, tombol **`+`** langsung di header kolom `Rata² Ujian` & `Rata² Tugas` pada tabel desktop, tombol **`+ Ujian`** & **`+ Tugas`** pada kartu mobile, dan umpan balik toast saat kolom ditambahkan.

### [2026-12-17]
#### Ditambahkan & Diperbarui (Added & Updated)
- **Persistensi & Auto-Save Menyeluruh pada Buku Rapot Seluruh Jenjang TK, SD, SMA, & MTI (`src/components/RapotPrintIdentityEditor.tsx`, `src/app/actions/tk-report-actions.ts`, `src/app/dashboard/guru/rapot-tk/page.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/types/index.ts`, `src/lib/validations/rapot.ts`)**:
  - Memperbaiki bug pada `RapotPrintIdentityEditor` di mana `onDraftChange` menimpa prop `student` sehingga `isDirty` selalu `false` dan tombol *Simpan Identitas* tidak aktif; menambahkan pembanding `savedBaseline` per `studentId` serta auto-save debounced 900ms ke Firebase `users`.
  - Memperbaiki `saveTKReportAction` dan `getTKReportsByClassAction` agar selalu memakai ID dokumen deterministik `${studentId}_${academicYear}_sem${semester}`, selalu memanggil `revalidateTag("rapot-dataset")`, serta menduplikasi-aman berdasarkan `updatedAt` terbaru; menambahkan auto-save, tombol *Simpan Pengaturan Cetak*, dan flush-before-close/print/PDF di `guru/rapot-tk`.
  - Menambahkan field `showAttendance?: boolean` pada `SDReportPrintMeta` (`src/types/index.ts`, `src/lib/validations/rapot.ts`) agar preferensi tampilan kehadiran di rapot SD tersimpan permanen di Firestore `sd_reports`, beserta auto-save 900ms, flush sebelum tutup/cetak/PDF/edit nilai, dan sinkronisasi state `selectedStudentReport` di `guru/rapot-sd` maupun `admin/rapot` (SMA & MTI).
- **Standarisasi Program Rapot (`SMA` / `MTI`) & Tombol Simpan Pengaturan Cetak ke Firebase (`src/lib/utils/rapot.ts`, `src/lib/validations/rapot.ts`, `src/types/index.ts`, `src/app/actions/rapot-actions.ts`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, Firestore `diniyah_reports`)**:
  - Menambahkan helper `resolveDiniyahProgramLabel` di `src/lib/utils/rapot.ts` agar rapot jenjang SMA otomatis memakai Program `SMA` dan MTI/Marwah memakai `MTI` (menggantikan label lama *Reguler* / *Non Reguler*), serta menyinkronkan seluruh 44 dokumen di koleksi Firestore `diniyah_reports` secara atomik (13 SMA diperbarui + 3 SMA sudah sesuai = 16 SMA; 28 MTI diperbarui).
  - Menambahkan skema Zod (`saveDiniyahPrintMetaSchema`, `saveSDPrintMetaSchema`) dan server actions non-destruktif (`saveDiniyahPrintMetaAction`, `saveSDPrintMetaAction`) untuk menyimpan `printMeta` langsung ke Firestore (`diniyah_reports` / `sd_reports`) sambil mempertahankan seluruh nilai mapel, hidden subjects, habituation, dan attendance override yang sudah tersimpan.
  - Menambahkan tombol **Simpan Pengaturan Cetak**, indikator perubahan belum disimpan (`printMetaDirty`), serta input Adab/Kedisiplinan di dalam panel **Atur Cetak** pada Pratinjau Rapot Diniyyah (`admin/rapot`) dan Pratinjau Rapot SD (`guru/rapot-sd`).

#### Diperbaiki (Fixed)
- **Alur Kepemilikan Jadwal, Akurasi Presensi, & Tampilan Minimalis Input Nilai Mapel SMA (`src/app/dashboard/guru/nilai-mapel/page.tsx`, `src/app/dashboard/layout.tsx`, `src/components/ui/PageHeader.tsx`)**:
  - Memperbaiki bug di `src/app/dashboard/guru/nilai-mapel/page.tsx` di mana guru non-admin sebelumnya melihat seluruh mata pelajaran milik guru lain ketika kelas default (`SMA Kelas 1`) tidak memiliki jadwal mengajar atas namanya (`hasMySubjects === false`). Kini kelas dan mapel dihitung untuk seluruh `SMA_CLASSES` sekaligus: akun Guru/Wali Kelas hanya melihat kelas SMA dan mata pelajaran dengan `isMine === true`, otomatis membuka kelas pertama yang diampu, serta memisahkan `Khat - Imla'` pada jadwal SMA Kelas 1 menjadi `Khat` dan `Imla'`.
  - Menyamakan pencocokan dan deduplikasi presensi serta izin disetujui (`attByStudentKey`, `leavesByStudentKey`, `answersByStudentKey` via `id`, `username`, dan `name`) agar persentase kehadiran 100% selaras dengan Buku Rapot SMA.
  - Menambahkan deteksi ujian portal baru (`untrackedPortalExams`) dengan tombol **Tarik Ujian Baru** non-destruktif serta konfirmasi berpindah kelas/mapel saat masih ada perubahan belum disimpan (`isDirty`).
  - Merombak tampilan menjadi minimalis dan responsif: menghapus badge berulang, 3 kartu KPI dekoratif, serta kartu mapel tinggi di mobile; menggantinya dengan chip kelas/mapel ringkas dalam satu panel, ringkasan angka `tabular-nums` satu baris, tombol fokus aksesibel (`focus-visible:ring-2`), serta menambahkan `min-w-0` dan `break-words` pada `<main>` di `layout.tsx` dan `PageHeader.tsx` agar teks judul tidak terpotong di layar HP sempit.
- **Perlindungan Nilai Manual, Cache Refresh, & Notifikasi Error Rapot Diniyyah (`src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/admin/rapot/page.tsx`)**:
  - Memperbaiki `handleSyncFromLiveExams` pada `DiniyahReportEditorModal.tsx` agar hanya memperbarui baris mapel berstatus `Auto` (`isManualScore === false`) serta menambahkan mapel baru, tanpa menimpa baris `Manual` atau `Guru Mapel` (`isManualScore !== false`). Menambahkan ringkasan toast informatif tentang jumlah mapel yang disinkronkan dan yang tetap dipertahankan.
  - Memastikan `handleGradeChange` saat mengubah nilai secara eksplisit menandai `isManualScore: true` dan `source: "admin_override"`, serta menyamakan badge status mobile (*Auto* / *Guru Mapel* / *Manual*) dengan tampilan desktop.
  - Menambahkan helper `reportError` disertai `bodyScrollRef` di `DiniyahReportEditorModal.tsx` agar kegagalan validasi/simpan/reset selalu memunculkan `toast.error` dan menggulir ke banner peringatan.
  - Memperbaiki tombol **Segarkan Data** di `src/app/dashboard/admin/rapot/page.tsx` dari `onClick={fetchData}` menjadi `onClick={() => fetchData(true)}` agar cache dataset rapot server (`getCachedRapotDatasetAction(true)`) benar-benar dibersihkan, menambahkan `toast.error` saat pemuatan gagal, dan menandai item kalkulasi otomatis awal dengan `isManualScore: false`.

#### Ditambahkan & Diperbarui (Added & Updated)
- **Penataan Ulang Halaman Akademik Berbasis 2 Grup Alur Soft-Neumorphism (`src/app/dashboard/guru/akademik/page.tsx`, `src/app/dashboard/admin/akademik/page.tsx`)**:
  - Menghapus kartu ganda/berlebih (`Sesi Hari Ini` dan `Bank Soal AI`), slider horizontal seluler (`tabsSliderRef` / `handleSlideTabs`), serta kicker pill duplikat di atas H1 *Akademik & Evaluasi* dan tombol ganda di header `admin/akademik`.
  - Mengganti navigasi kartu di `guru/akademik` dan tautan aksi di `admin/akademik` dengan **Hub 2 Grup Alur Kerja** (*recessed tray* `bg-m3-surfaceLow` berisi kartu timbul *soft-neumorphic* `shadow-m3-1` / `shadow-m3-2`):
    - **Grup 1 (KBM & Kebutuhan Harian)**: `Jurnal KBM`, `Mapel Diampu / Silabus Mapel`, `Presensi & Absensi` (`/dashboard/guru/absen`); dan di Admin: `Kelola Jadwal`, `Kelola Kaldik`, `Data Kehadiran`.
    - **Grup 2 (Evaluasi, Tugas & Nilai)**: `Tugas & Ujian` (mencakup sub-alur pembuatan tugas & soal AI dengan tombol kembali langsung) dan `Input Nilai Mapel` (`/dashboard/guru/nilai-mapel`); dan di Admin: `Bank Materi` dan `Input Nilai Mapel SMA`.
  - Membuat tombol header `guru/akademik` bersifat kontekstual (`Ekspor` hanya tampil di tab `Jurnal KBM`; tombol `Buat Tugas / Soal` berganti menjadi `Kembali ke Tugas & Ujian` saat mode pembuat kuis aktif).
- **Halaman Khusus Input Nilai Guru Mapel SMA (`src/app/dashboard/guru/nilai-mapel/page.tsx`, `src/app/actions/subject-gradebook-actions.ts`, `src/lib/validations/subject-gradebook.ts`, `src/lib/utils/rapot.ts`, `src/types/index.ts`)**:
  - Menambahkan halaman `/dashboard/guru/nilai-mapel` khusus jenjang SMA (*SMA Kelas 1–3*) dengan bobot transparan skala 100: **Ujian 40% (rata-rata multi-ujian, otomatis menarik semua ujian portal + dukungan tambah/ubah/hapus kolom ujian)**, **Tugas Pekanan 30%**, **Kehadiran 20%**, dan **Adab 10%** (dilengkapi tombol *Isi Adab Massal* serta *Tarik Ulang dari Portal*).
  - Menambahkan deteksi filter **Mapel Saya** vs **Semua Mapel** berbasis jadwal (`isTeacherAssignedToSlot`) serta penanda visual *Jadwal Kelas* vs *Di Luar Jadwal* guna mencegah kekeliruan input mapel.
  - Membuat server action `getSmaSubjectGradebooksAction` dan `saveSubjectGradebookAction` dengan validasi Zod (`saveSubjectGradebookSchema`), kalkulasi ulang otoritatif di sisi server (`calculateAverageExamScore`, `calculateSubjectGradebookFinalScore`), serta penyimpanan atomik `writeBatch` ke koleksi `subject_gradebooks` dan penggabungan non-destruktif ke `diniyah_reports/{studentId}`.
- **Integrasi Navigasi Akademik & Tampilan Rapot (`src/app/dashboard/guru/akademik/page.tsx`, `src/app/dashboard/admin/akademik/page.tsx`, `src/app/dashboard/layout.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menempatkan akses **Input Nilai Mapel SMA** di dalam halaman **Akademik** (kartu ke-6 pada `guru/akademik`, tombol header pada `admin/akademik`, dan pintasan di `admin/rapot`) sekaligus menjaga menu *Akademik* tetap aktif di sidebar & bottom nav tanpa menambah item baru di navigasi utama.
  - Mempertahankan rincian `kehadiranScore`, `adabScore`, `ujianScores`, `source` (`"guru_mapel"`), `gradedByName`, dan `gradedAt` pada `DiniyahReportGradeOverride`, editor rapot admin (menampilkan label *Guru Mapel*), dan rincian rapot santri (`Rapot Belajar`).
- **Import & Dokumentasi Arsip Rapot MTI Angkatan 1 (`rapot_archives` Firestore)**:
  - Mengimpor secara atomik (`writeBatch`) seluruh 9 data rapot resmi MTI Angkatan 1 (*Program Non Reguler*, *Semester 6 / Ganjil*, *Tahun Ajaran 2025/2026*, bertanggal *Semarang, 03 Januari 2026*) dari dokumen `RAPOT SMT GANJIL NREG 01.pdf` ke koleksi Firestore `rapot_archives` dengan ID dokumen deterministik (`mti_nreg01_2025_2026_sem6_*`).
  - Memetakan 8 santri ke akun aktif di koleksi `users` (`agung1`, `bayu1`, `fajar1`, `ikhwan1`, `jishnu1`, `rifanzi1`, `wahab1`, `yudho1`) dan mendokumentasikan 1 santri (`Bayu Aji Nugroho`, NIS `NR104`) sebagai arsip non-aktif portal (`studentId: "unmatched_nr104"`, `accountStatus: "non_aktif_portal"`) tanpa membuat akun baru di `users`.
  - Setiap arsip menyimpan rincian 4 mata pelajaran beserta nama kitab (*Adab Penuntut Ilmu*, *Hadits 02*, *Fiqh 01*, *Tatbiq Qiraatil Kutub*), `totalScore`, `totalPredicate`, `attendance` (`izin`, `sakit`, `alpha`, `terlambat`), `notes` (`adab`, `kedisiplinan`), `quote`, `pembinaName`, `mudirName`, dan `reportDate`.
- **Peningkatan Tampilan Arsip Rapot Siswa (`src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan tipe data `RapotArchiveMapelStat` dan `RapotArchiveRecord` (menggantikan `any`) serta memperbarui label dropdown pemilih semester menjadi `Periode:`.
  - Menampilkan detail lengkap arsip rapot: `NIS`, `Program`, `Tahun Ajaran`, kolom `Nama Kitab` (kondisional), nomor urut tabel, perbaikan `dir="auto"` pada lencana predikat agar tanda petik Latin (seperti `Mumtaz Murtafi'`) tidak terbalik, penandaan warna merah untuk nilai `< 60` (`Rasib`), baris ringkasan `Total Akhir`, serta kartu `Laporan Kehadiran`, `Catatan Keadaan Siswa`, `Pengesahan Rapot`, dan `Pesan`.
- **Peningkatan Tampilan Admin Arsip Rapot (`src/app/dashboard/admin/arsip-rapot/page.tsx`)**:
  - Menambahkan tipe data `ArchiveRecord` dan `StudentOption` serta menampilkan `NIS` dan ringkasan `Total Akhir` pada tabel daftar arsip.
  - Menambahkan tombol **Lihat Detail** (`Eye`) dan modal pratinjau detail arsip rapot agar admin dapat meninjau nilai mapel, nama kitab, total akhir, kehadiran, adab/kedisiplinan, dan pengesahan secara langsung.

### [2026-12-16]
#### Ditambahkan (Added)
- **Form Kustomisasi Tanggal TTD Semua Rapot (`src/types/index.ts`, `src/lib/validations/rapot.ts`, `src/lib/utils/rapot-kop.ts`, `src/lib/utils/date.ts`, `src/components/RapotKopEditorModal.tsx`, `src/components/RapotJenjangNav.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/guru/rapot-tk/page.tsx`)**:
  - Menambahkan field `signatureDate?: string` (ISO `YYYY-MM-DD`) pada `RapotKopUnitConfig` dan `rapotKopUnitSchema` (`settings/rapot_kop`) beserta default `""` di `DEFAULT_RAPOT_KOP_SETTINGS`.
  - Menambahkan helper `formatRapotDatePlaceFromISO()` dan `resolveTKReportDate()` serta memperbarui `resolveRapotDatePlace()` di `src/lib/utils/date.ts` agar memprioritaskan `signatureDate` konfigurasi admin per jenjang (dan fallback ke override/hari ini WIB bila kosong).
  - Menambahkan bagian *Tanggal TTD Rapot* pada `RapotKopEditorModal` dengan date picker, tombol *Otomatis Hari Ini*, tombol *Samakan ke Semua Jenjang*, serta live preview cetak; memperbarui label tombol di `RapotJenjangNav` menjadi `Edit Kop & Tanggal TTD`.
  - Menghubungkan `signatureDate` ke `admin/rapot` (SMA & MTI), `guru/rapot-sd`, dan `guru/rapot-tk` (editor, pratinjau cetak, dan sinkronisasi instan saat modal disimpan), sekaligus menambahkan pemilih tanggal kalender cepat pada panel *Atur Cetak* di SD dan SMA/MTI.

#### Diperbaiki & Diperkuat (Fixed & Enhanced)
- **Pencegahan Meluapnya Cetak Langsung & Ekspor PDF Menjadi 3 Halaman (`src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/globals.css`)**:
  - Mengkalibrasi tinggi vertikal Halaman 1 & 2 pada `guru/rapot-sd/page.tsx` (`cellPad` padat `px-2 pt-[3px] pb-[7px]` dengan `leading-[1.3]`, padding cetak `print:pt-[1mm] print:pb-[1mm] print:min-h-0`, serta menjaga margin horizontal `px-[10mm]` = 1 cm) agar rapot 11+ mapel tidak meluap melewati tinggi cetak A4 saat `window.print()`.
  - Menambahkan `{ fitSinglePage: true }` pada `addCanvasToPdfA4Fit()` untuk Halaman 1 dan Halaman 2 rapot SMA di `admin/rapot/page.tsx` agar ekspor PDF selalu tetap 2 lembar A4 utuh.
  - Memperbarui aturan `@media print` di `src/app/globals.css` dengan `:not(:last-child)` pada `page-break-after: always` dan `break-after: auto` pada `#rapot-diniyah-page-2, #rapot-sd-page-2` untuk mencegah halaman kosong ekstra di akhir dokumen cetak.
- **Perbaikan Tampilan Pratinjau Cetak Rapot di HP (`src/components/ResponsiveA4Preview.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-tk/page.tsx`)**:
  - Mengubah modal pratinjau cetak seluruh jenjang (SD, Diniyyah/SMA/MTI, dan TK) menjadi layar penuh di ponsel (`h-[100dvh] rounded-none border-0`) dengan toolbar ringkas satu baris aksi yang dapat digeser (`overflow-x-auto`) dan tombol tutup di pojok kanan atas.
  - Menjadikan panel pengaturan cetak (`Tanggal`, `Wali Kelas`, `Catatan`, `Identitas & NIS`, dll.) bersifat collapsible lewat tombol **Atur Cetak** (`showPrintSettings`, default tertutup saat modal dibuka) serta menggabungkan area pengaturan dan lembar A4 dalam satu kontainer gulir (`flex-1 min-h-0 overflow-y-auto`) agar dokumen rapot selalu mendapatkan ruang pandang luas di HP.
  - Menambahkan tombol sakelar **Pas Layar** vs **Perbesar 100%** khusus layar ponsel/sempit pada `ResponsiveA4Preview` (`print:hidden`, nonaktif otomatis saat `disableScale` / unduh PDF atau `@media print`).

#### Diubah (Changed)
- **Format Ringkas `Kelas : 1` pada Rapot SD & Sinkronisasi 26 NIS Resmi SD (`src/lib/utils/rapot.ts`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/components/SDStudentReportView.tsx`, Firestore `users`)**:
  - Menambahkan helper `formatSDClassNumber()` di `src/lib/utils/rapot.ts` untuk memformat tampilan kelas SD (misal `SD Kelas 1` → `1`) pada identitas Halaman 1 (`Kelas : 1`), header Halaman 2 (`Kelas 1`), serta kartu `SDStudentReportView` tanpa mengubah `className` asli di database.
  - Menyinkronkan `nomorInduk` resmi (`01001`–`01026`) secara atomik untuk seluruh 26 siswa SD pada koleksi Firestore `users` tanpa mengubah username maupun password login.
- **Penghapusan Persentase Kehadiran (%) pada Rapot SD (`src/app/dashboard/guru/rapot-sd/page.tsx`, `src/components/SDStudentReportView.tsx`)**:
  - Menghapus baris `Persentase Kehadiran (%)` dari kotak `D. Rekap Kehadiran` pada pratinjau cetak/PDF di `guru/rapot-sd/page.tsx` agar hanya menampilkan `Sakit`, `Izin`, dan `Tanpa Keterangan (Alpa)`.
  - Menghapus badge `{kehadiranScore}%` beserta perhitungan `kehadiranScore` pada `SDStudentReportView.tsx` agar tampilan orang tua/siswa tidak membingungkan.
- **Pemisahan Tab Rapot SMA & Rapot Diniyyah (4 Tab: TK · SD · SMA · Diniyyah) & Label Kelas SMA (`src/components/RapotJenjangNav.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/admin/rapot/page.tsx`)**:
  - Memperluas `RapotJenjangNav` menjadi 4 tab berurutan (`TK`, `SD`, `SMA`, `Diniyyah`) menggunakan parameter `?jenjang=sma` dan `?jenjang=diniyah` tanpa mengubah koleksi database `diniyah_reports` maupun field tersimpan.
  - Membungkus `AdminRapotPage` dalam `<Suspense>` untuk `useSearchParams()`, memfilter daftar & opsi kelas otomatis antara `SMA` (`Kelas 1–3`) dan `MTI_ALL` (`MTI & Marwah`), serta menyinkronkan `defaultUnit` pada `RapotKopEditorModal`.
  - Menambahkan helper `resolveSmaClassLabel()` agar santri SMA otomatis menampilkan label **Kelas** (`Kelas 1` / `Kelas 2` / `Kelas 3`) alih-alih `Angkatan` di cetakan PDF, panel *Atur Cetak*, dan `DiniyahReportEditorModal`, sementara MTI/Marwah tetap menggunakan `Angkatan`.
- **Margin Kop 1 cm & Penyeimbangan Spasi Atas-Bawah Rapot SD (`src/components/RapotKopHeader.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Menambahkan prop opsional `insetBanner?: boolean` di `RapotKopHeader.tsx` sehingga kop SD dapat mengikuti padding kertas horizontal `10mm` (1 cm) tanpa negative margin `-mx-*` (tanpa memengaruhi layout MTI/TK).
  - Menyeragamkan padding horizontal Halaman 1 & Halaman 2 SD ke `px-[10mm]` (`print:px-[10mm]`), menyeimbangkan spasi vertikal (`pt`/`pb` optis + `align-middle` + `leading-[1.4]`/`1.45` dan `mb-2` pada judul seksi) di kotak identitas dan sel tabel A, B, serta C agar spasi atas-bawah merata tanpa mepet ke garis batas sambil tetap pas dalam 2 lembar A4.
- **Pembaruan Kop & Logo SD menjadi "Sahabat Ilmu Islamic School" (`public/images/kop-rapot-sd.png`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/lib/utils/rapot-kop.ts`, Firestore `settings/rapot_kop`)**:
  - Mengganti `public/images/kop-rapot-sd.png` dengan versi terbaru (`1344x314`) di mana teks logo perisai berbunyi `ISLAMIC SCHOOL` dan judul kop berbunyi `SAHABAT ILMU ISLAMIC SCHOOL`.
  - Menambahkan query `?v=2` pada `bannerImageSrc` (`kop-rapot-sd.png?v=2`) di `guru/rapot-sd/page.tsx` untuk cache-busting, serta memperbarui `DEFAULT_RAPOT_KOP_SETTINGS.sd.schoolName` di `rapot-kop.ts` dan `sd.schoolName` di dokumen Firestore `settings/rapot_kop`.
- **Perbesaran & Perataan Simetris Rata-rata Nilai Akhir Rapot SD (`src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Mempertahankan ukuran font tabel dan seksi lainnya tetap seperti sebelumnya (sesuai `5ef976c`) serta hanya memperbesar dan memusatkan bar **Rata-rata Nilai Akhir** di Halaman 1 (`17px` label/predikat, `22px` angka nilai pada badge `h-[44px] leading-none`) dalam kontainer `flex-1 flex items-center justify-center` agar simetris penuh secara horizontal maupun vertikal antara tabel nilai dan footer halaman (`Halaman 1 dari 2 • Capaian Nilai Akademik`).
- **Tanda Tangan Kepala Sekolah SD Hanya pada Semester Genap / Kenaikan Kelas (`src/app/dashboard/guru/rapot-sd/page.tsx`, `src/components/SDReportEditorModal.tsx`, `src/components/SDStudentReportView.tsx`)**:
  - Menyembunyikan kolom tanda tangan `Kepala Sekolah SD` dan input cepat `Nama Kepala Sekolah` pada modal Pratinjau Cetak/PDF ketika `selectedSemester === 1` (`grid-cols-2`), serta otomatis menampilkannya (`grid-cols-3`) ketika `selectedSemester === 2`.
  - Menyembunyikan input `Nama Kepala Sekolah` di `SDReportEditorModal` saat `data.semester === 1` (dengan keterangan informatif) sambil tetap mempertahankan field `printMeta.kepsekName` di state dan payload `saveSDReportOverrideAction`.
  - Menyembunyikan baris pengesahan `Kepala Sekolah SD` di `SDStudentReportView` saat `activeReport.semester === 1`.
- **Penghapusan Kolom Hadir & Terlambat pada Rapot SD (`src/components/SDReportEditorModal.tsx`, `src/components/SDStudentReportView.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Menghapus input `Hadir (Hari)` dan `Terlambat (Kali)` dari grid *Rekap Kehadiran* di `SDReportEditorModal` (`sm:grid-cols-3`, menyisakan `Sakit`, `Izin`, `Alpa`) sambil tetap mempertahankan `hadir` dan `terlambat` pada state dan payload `saveSDReportOverrideAction` agar validasi Zod dan perhitungan persentase kehadiran tetap berjalan.
  - Menghapus kartu `Hadir` dan `Telat` pada `SDStudentReportView` (`grid-cols-3`, menyisakan `Sakit`, `Izin`, `Alpa`).
  - Menghapus kolom `"Hadir (Hari)"` dari ekspor Excel `handleExportExcel` serta mengganti teks detail modal kehadiran di `guru/rapot-sd/page.tsx` menjadi ringkasan `Sakit • Izin • Alpa`.

### [2026-12-14]
#### Diperbaiki & Diperkuat (Fixed & Enhanced)
- **Sinkronisasi NIS Manual Rapot TK ke Database Utama & Update NIS 12 Santri SMA (`src/types/index.ts`, `src/app/actions/tk-report-actions.ts`, `src/app/actions/rapot-actions.ts`, `src/components/RapotPrintIdentityEditor.tsx`, `src/app/dashboard/guru/rapot-tk/page.tsx`, `src/components/TKStudentReportView.tsx`)**:
  - Menambahkan field `studentNis` pada `TKReport` dan `tkReportSchema`, serta menyinkronkan nilai non-kosong langsung ke `users/{studentId}.nomorInduk` (beserta `revalidateTag("rapot-dataset")`) di `saveTKReportAction`.
  - Memperluas izin `updateStudentPrintIdentityAction` bagi Guru/Wali Kelas (`STAFF_ROLES`) selain Admin, menambahkan input manual NIS pada Tab 5 Biodata Editor Rapot TK, membuka `RapotPrintIdentityEditor` di Pratinjau Cetak Rapot TK untuk pengajar TK, serta memastikan `studentNis` rapot/database utama selalu diprioritaskan di atas default `username`/`studentId`.
  - Memperbarui field `nomorInduk` pada 12 akun santri SMA di Firestore (`R301`, `R303`, `R304`, `R306`, `R307`, `R308`, `R401`, `R402`, `R403`, `R501`, `R502`, `R503`) secara atomik.
- **Penghapusan Kolom Tanda Tangan Orang Tua / Wali Santri pada Rapot MTI (`src/app/dashboard/admin/rapot/page.tsx`)**:
  - Menghilangkan kolom `Mengetahui, Orang Tua / Wali Santri` serta menyembunyikan input `Nama Wali Santri (Opsional)` pada bar kustomisasi pratinjau cetak khusus untuk santri MTI/Marwah (`isMtiReportStudent`), dan menata blok tanda tangan menjadi 2 kolom sejajar (`Pembina` dan `Tanggal + Direktur MTI`) sementara rapot SMA tetap 3 kolom.
- **Migrasi Tahun Ajaran Rapot SD ke `2026/2027` (`src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Mengubah default `academicYear` di `rapot-sd` dari `"2024/2025"` menjadi `"2026/2027"` serta memperbarui pilihan dropdown tahun ajaran menjadi mulai `"2026/2027"` hingga `"2029/2030"`.
  - Memigrasikan seluruh 26 dokumen `sd_reports` di Firestore secara atomik dari `{studentId}_2024-2025_sem1` ke `{studentId}_2026-2027_sem1` (`academicYear: "2026/2027"`) dengan menjaga seluruh 13 baris nilai, pembiasaan/adab, absensi, dan metadata pengesahan tetap utuh.
- **Perbaikan Modal Editor & Tata Letak Cetak Rapot TK (`src/app/dashboard/guru/rapot-tk/page.tsx`)**:
  - Menambahkan `shrink-0` pada header modal, bar navigasi tab, dan footer modal editor (`max-h-[92dvh]`, `min-h-0` pada body), serta mengubah bar tab menjadi `flex-wrap` agar seluruh 5 tab (*Aspek PAUD*, *Hafalan*, *Fisik*, *Kehadiran*, *Biodata & Parenting*) selalu tampil penuh dan mudah diklik di layar laptop maupun HP.
  - Memindahkan kotak *Surat-Surat Pendek Terhafal* dan *Doa Harian & Hadits Pilihan* dari bagian bawah `#rapot-tk-sec-capaian` ke bagian atas `#rapot-tk-sec-penutup` agar menyatu dengan lembar kehadiran, kesehatan, parenting, dan tanda tangan.
  - Menampilkan `{kota}, {formatIndonesianDate(reportDate)}` tepat di atas *Kepala Sekolah* pada blok tanda tangan `#rapot-tk-sec-penutup` dan mengubah input *Tanggal Rapot* di Pratinjau Cetak menjadi `type="date"`.
- **Perbaikan Layout Responsif Tablet pada `PageHeader` & `RapotJenjangNav` (`src/components/ui/PageHeader.tsx`, `src/components/RapotJenjangNav.tsx`, `src/app/dashboard/admin/rapot/page.tsx`)**:
  - Mengubah breakpoint horizontal `PageHeader` dari `sm:flex-row` ke `xl:flex-row`, menambahkan `flex-1 min-w-0` pada wrapper kiri, serta menghapus `shrink-0` pada kontainer `actions` sehingga tombol aksi tidak bertumpuk di atas teks atau meluap keluar kartu saat dibuka di layar tablet (`768px–1279px` dengan sidebar terbuka).
  - Merapikan `RapotJenjangNav` (`lg:flex-row`, `flex-1 min-w-0` per tab, serta menyembunyikan badge sekunder di bawah `xl:`) agar tab *Rapot Diniyyah*, *Rapot SD*, dan *Rapot TK* tampil utuh tanpa terpotong di tepi kanan, serta menambahkan `whitespace-nowrap` pada tombol aksi header `admin/rapot`.
- **Pemisahan Mapel Khat & Imla' untuk Rapot SMA Kelas 1 dan Satuan Terlambat "Kali" (`src/lib/constants.ts`, `src/lib/utils/rapot.ts`, `src/app/dashboard/admin/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/components/SDReportEditorModal.tsx`)**:
  - Menambahkan `"Khat"` dan `"Imla'"` pada `MATA_PELAJARAN_SMA` serta `DINIYAH_SUBJECT_BOOK_MAP`, memisahkan kunci kanonik `"khat"` vs `"imla"` di `getDiniyahCanonicalSubjectKey()`, dan memecah slot jadwal `"Khat - Imla'"` pada `extractScheduledDiniyahSubjectsForClass()` khusus `SMA Kelas 1` menjadi `"Khat"` dan `"Imla'"`.
  - Memigrasikan secara atomik kuis/penugasan Imla' (`AbQxUcb6DBtzkkuJAXX5` / `MC8gSFW4S4VS35VqImG7`) serta ke-4 dokumen `diniyah_reports` SMA Kelas 1 di Firestore agar memiliki baris `Imla'` dan `Khat` terpisah tanpa mengubah nilai mapel lain.
  - Mengubah satuan **Terlambat** dari **Hari** menjadi **Kali** (`X Kali` / `- Kali` dan label `Terlambat (Kali)`) pada cetakan rapot Diniyyah/MTI/SMA maupun modal editor rapot Diniyyah & SD.
- **Perapihan Posisi Bawah Tanda Tangan & Footer Rapot SD (`src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Mengatur tinggi minimum `#rapot-sd-page-1` dan `#rapot-sd-page-2` ke `min-h-[1116px]` (`print:min-h-[282mm]`) dengan padding bawah rapat (`pb-2.5 sm:pb-3 print:pb-[2mm]`, serta `space-y-4 pt-4` dan `pt-2 pb-0` pada footer halaman 2) agar ringkasan rata-rata halaman 1 maupun blok tanda tangan + footer halaman 2 menempel rapi di batas bawah kertas A4 saat cetak maupun ekspor PDF (`fitSinglePage: true`).
- **Perapihan Posisi Bawah Tanda Tangan & Footer Rapot MTI 1 Halaman A4 (`src/app/dashboard/admin/rapot/page.tsx`, `src/lib/utils/rapot.ts`)**:
  - Memperbarui `min-h-[1116px]` (`print:min-h-[282mm]`) dan mengurangi padding bawah (`pb-2.5 sm:pb-3 print:pb-[2mm]`, `pb-0` pada footer Arab) agar tanda tangan & footer Arab menempel rapi di batas bawah kertas A4 tanpa meluap ke halaman 2.
  - Memperbarui mode `fitSinglePage` pada `addCanvasToPdfA4Fit()` di `src/lib/utils/rapot.ts` agar kanvas setinggi `<= 297mm` dirender skala 1:1 mulai `y = 0` hingga batas bawah kertas A4, serta memperbaiki tinggi/perataan bar judul `RAPOT NILAI` agar tidak terpotong di PDF.
- **Penyesuaian Jabatan & Nama Direktur MTI pada Rapot (`src/lib/utils/rapot.ts`, `src/lib/utils/rapot-kop.ts`, `src/app/dashboard/admin/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan konstanta `DEFAULT_MTI_DIRECTOR_TITLE` (`"Direktur MTI"`), `DEFAULT_MTI_DIRECTOR_NAME` (`"Bintang Wira Dharma, B.A"`), dan helper `resolveDiniyahPrincipalName()` agar unit MTI/Marwah otomatis memakai nama Direktur MTI tanpa memengaruhi unit SMA.
  - Memperbarui `DEFAULT_RAPOT_KOP_SETTINGS.mti` serta fallback `normalizeRapotKopSettings()` dan memperbarui dokumen `settings/rapot_kop` (`mti.principalTitle` & `mti.principalName`) di Firestore.
- **Format Rapot MTI & Marwah 1 Halaman A4 Tanpa Hafalan/Mutun (`src/lib/constants.ts`, `src/lib/utils/rapot.ts`, `src/app/dashboard/admin/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan helper `isMtiReportStudent()` di `src/lib/utils/rapot.ts` dan menghapus `Tahfidz Al-Qur'an` serta `Tahfiz Matan` dari `MATA_PELAJARAN_MTI` (tetap dipertahankan di `MATA_PELAJARAN_SMA`).
  - Menyaring mapel/penugasan Tahfidz & Mutun pada kalkulasi rapot MTI/Marwah di `admin/rapot` dan `siswa/rapot`, menyembunyikan tab `Tahfidz Qur'an & Mutun` di `DiniyahReportEditorModal`, serta mengosongkan `tahfidzQuranRows` dan `tahfidzMutunRows` khusus unit MTI/Marwah.
  - Mengubah pratinjau cetak & ekspor PDF `admin/rapot` untuk santri MTI/Marwah menjadi **1 Halaman A4 penuh** (`#rapot-diniyah-page-1` tanpa `pageBreakAfter`, memuat Kop, Identitas, Tabel Nilai, Kehadiran & Catatan Keadaan Siswa, Pesan & Keterangan Predikat berdampingan, Tanda Tangan 3 kolom, dan Footer Arab, menggunakan `fitSinglePage: true` pada `addCanvasToPdfA4Fit`) sementara rapot **SMA** tetap 2 halaman A4.
- **Menampilkan Bahasa Inggris dari Jadwal pada Rapot SMA (`src/lib/constants.ts`, `src/lib/utils/rapot.ts`)**:
  - Menghapus `"bahasa inggris"` dari `MAPEL_UMUM_KEYWORDS` sehingga tidak tersaring oleh `isMapelUmum()`, menambahkan entri bawaan `"bahasa inggris"` di `DINIYAH_SUBJECT_BOOK_MAP` (`Modul Bahasa Inggris`), serta menambahkan normalisasi kunci kanonik `"bahasa-inggris"` di `getDiniyahCanonicalSubjectKey()`.
  - Memperbarui `hiddenSubjectKeys` pada 2 dokumen siswa *Mustami'* SMA Kelas 3 di Firestore (`diniyah_reports`) agar tetap menampilkan khusus `Balaghah`.
- **Penulisan Nama Pengesahan Rapot SD Tanpa Predikat "Ustadzah" (`src/lib/utils/rapot.ts`, `src/lib/utils/rapot-kop.ts`)**:
  - Memperbarui `DEFAULT_SD_WALI_KELAS_NAME` (`Maryam Dzubyan, S.E`), `DEFAULT_SD_KEPSEK_NAME` (`Nisa Taqina, S.Gz., S.Pd., M.M.`), `DEFAULT_RAPOT_KOP_SETTINGS.sd.principalName`, serta menambahkan `stripSDHonorificPrefix()` pada `resolveSDWaliKelasName()` dan `resolveSDKepsekName()` agar sapaan `Ustadzah`/`Ustadz` di awal nama otomatis dihapus pada tampilan cetak PDF, editor, maupun halaman siswa.
  - Memigrasikan seluruh 26 dokumen `sd_reports` dan `settings/rapot_kop` di Firestore secara atomik.
- **Sinkronisasi Nilai Ujian & Mapel Revisi pada Rapot Diniyyah (`src/types/index.ts`, `src/lib/validations/rapot.ts`, `src/app/actions/rapot-actions.ts`, `src/lib/constants.ts`, `src/lib/utils/rapot.ts`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/guru/akademik/page.tsx`, `src/app/dashboard/guru/tugas/[id]/page.tsx`, `src/components/AdminManualGradeModal.tsx`)**:
  - Menambahkan penanda `isManualScore?: boolean` per baris mapel dan `hiddenSubjectKeys?: string[]` pada `DiniyahReportOverride` sehingga pengeditan metadata/kitab di `DiniyahReportEditorModal` tidak lagi membekukan nilai ujian mapel lain; mapel baru atau hasil revisi (mis. `Fiqh 02`) juga otomatis ditambahkan tanpa memunculkan ulang mapel yang memang disembunyikan (mis. siswa Mustami').
  - Menambahkan tombol **Sinkronkan Nilai Terbaru** & **Reset Auto** di `DiniyahReportEditorModal`, badge status **Auto / Manual**, serta memperbarui `forceRefresh` pada `onSaved` modal.
  - Memperbaiki urutan deteksi `sirah` sebelum keyword `khulashah` pada `getDiniyahCanonicalSubjectKey()` agar `Sirah / Khulashah Nur Al-Yaqin` selalu mendapat kunci `"sirah"`, bukan `"nahwu-01"`, dan memperbarui default nama kitab `Al-Istima' wa Tafrigh` menjadi `Maqāṭiʿ al-Masyāyikh`.
  - Memanggil `invalidateAllCachesAction()` saat guru/admin mengubah metadata tugas, menambah/menghapus penugasan, atau menyimpan nilai offline (`AdminManualGradeModal`), serta menjaga skor koreksi manual guru (`gradedAt`) tidak tertimpa saat hanya metadata tugas yang disunting.
  - Memigrasikan seluruh 12 dokumen `diniyah_reports` eksisting di Firestore secara atomik sehingga nilai susulan (termasuk `Ujian Fiqih 03 Part II`), mapel revisi (`Fiqh 02`), dan pembersihan baris placeholder Mutun langsung sinkron.

#### Ditambahkan & Diperbarui (Added & Changed)
- **Penyembunyian Otomatis Bagian Setoran Mutun Kosong pada Rapot Diniyyah (`src/app/dashboard/admin/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menghapus data contoh bawaan `defaultMutunRows` di `admin/rapot` agar santri tanpa data setoran mutun tidak otomatis terisi matan bawaan.
  - Menyembunyikan blok `Laporan Perkembangan Tahfidz Mutun Tholabil Ilmi` pada Halaman 2 cetak PDF/Print A4 (`#rapot-diniyah-page-2`) dan tampilan `Hafalan Mutun Ilmiyyah` di `siswa/rapot` apabila tidak ada baris mutun terisi, serta menampilkan keterangan kosong yang jelas pada tab `Tahfidz Qur'an & Mutun` di `DiniyahReportEditorModal`.
- **Bebas Wajib Jurnal KBM pada Agenda Khusus Kaldik (`src/lib/utils/kaldik.ts`, `src/types/index.ts`, `src/components/kaldik/KaldikEventModal.tsx`, `src/components/kaldik/KaldikAgendaTable.tsx`, `src/app/dashboard/admin/kaldik/page.tsx`, `src/app/actions/action-center-actions.ts`, `src/app/api/cron/guru-reminders/route.ts`, `src/app/dashboard/guru/akademik/page.tsx`, `src/components/GuruDashboardView.tsx`, `src/components/GuruJournalCalendarWidget.tsx`, `src/components/AdminLiveCharts.tsx`)**:
  - Membuat helper terpusat `isKaldikEventJournalExempt()`, `isSpecialNonKbmAgendaTitle()`, `findJournalExemptKaldikEvent()`, `doesKaldikTargetMatch()`, dan `getKaldikExemptLabel()` yang mengenali kata kunci agenda khusus (*Classmeeting*, *Rihlah*, *Pembagian Rapot*, *Haflah*, *Wisuda*, *Dauroh*, *Lomba*, dll.) sekaligus membaca flag eksplisit `exemptJournal` pada `KaldikEvent`.
  - Menambahkan opsi centang *"Tanpa wajib isi jurnal KBM (agenda khusus / non-KBM)"* (auto-terdeteksi dari judul & terkunci aktif untuk kategori Libur/Ujian) serta memperluas pilihan target jenjang (`SD`, `TK`) di `KaldikEventModal`, badge `Tanpa Jurnal` di `KaldikAgendaTable`, dan pemanggilan `invalidateAllCachesAction()` saat admin menyimpan/menghapus agenda Kaldik.
  - Menerapkan pengecualian agenda khusus di Action Center, Cron pengingat email guru, Dashboard Admin (`AdminLiveCharts`), Dashboard Guru (`GuruDashboardView` & `GuruJournalCalendarWidget`), serta halaman Jurnal & Jadwal Guru (`guru/akademik`).
- **Seeding Mapel Default Rapot SMA dari Jadwal Pelajaran (`src/lib/constants.ts`, `src/lib/utils/rapot.ts`, `src/app/actions/cached-data-actions.ts`, `src/app/dashboard/admin/rapot/page.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan helper `extractScheduledDiniyahSubjectsForClass()`, `getDiniyahCanonicalSubjectKey()`, `isSmaStudent()`, `isTahfidzOrMutunSubject()`, dan `isNonLessonScheduleSlot()` di `src/lib/utils/rapot.ts` untuk mengambil mapel Diniyyah Kitab unik per kelas SMA dari `schedules` sekaligus menyaring mapel Umum, slot non-pelajaran, dan Tahfidz/Mutun Bagian B.
  - Memperbarui `MAPEL_UMUM_KEYWORDS` (`pendidikan agama`, `budi pekerti`) dan `parseSubjectAndBook()` agar pengecekan exact-match di `DINIYAH_SUBJECT_BOOK_MAP` berjalan sebelum pemisahan `/` (menjaga `"Hiwar/Ta'bir"` tidak terpecah).
  - Menyertakan `fetchCachedSchedules()` di `getCachedRapotDatasetAction()` tanpa menambah beban baca Firestore klien.
  - Menggabungkan mapel jadwal dengan tugas/ujian yang sudah ada secara anti-duplikat serta menampilkan status `Belum Dinilai` (`-`) pada mapel yang belum memiliki nilai maupun penugasan, tanpa memengaruhi perhitungan rata-rata akhir (`overallGPA`, `liveSummary`, maupun tampilan cetak PDF A4).

#### Diperbaiki & Diperkuat (Fixed)
- **Deduplikasi Kehadiran per Tanggal & Anti-Double-Count Izin pada Rapot (`src/lib/utils/rapot.ts`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan helper terpusat `aggregateStudentAttendanceByDate()` yang mengelompokkan presensi berdasarkan tanggal kalender (`YYYY-MM-DD`, memilih record terbaru apabila ada duplikat pada hari yang sama) serta hanya mengisi tanggal izin yang disetujui dari `leave_requests` jika tanggal tersebut belum memiliki catatan di `attendance`.
  - Mengganti logika penjumlahan terpisah `myAtt + myLeaves` di `admin/rapot`, `guru/rapot-sd`, dan `siswa/rapot` agar kasus hitungan sakit/izin ganda atau lipat tiga tidak terjadi lagi.

### [2026-12-12]
#### Diperbaiki & Diperkuat (Fixed)
- **Rubrik Resmi Karakter & Pembiasaan SD 6 Aspek × 3 Kategori (`src/lib/utils/rapot.ts`, `src/components/SDReportEditorModal.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Memperbarui `DEFAULT_SD_HABITUATION_ASPECTS` menjadi 6 aspek resmi (*Adab Islami*, *Adab kepada Guru dan Teman*, *Kedisiplinan*, *Kemandirian*, *Tanggung Jawab dan Kepedulian*, *Pengendalian Diri*) beserta `SD_HABITUATION_RATINGS` 3 kategori (*Berkembang dengan Baik*, *Berkembang Sesuai Harapan*, *Memerlukan Pendampingan*).
  - Mengisi templat deskripsi baku `getSDHabituationAutoNote()`, normalizer aspek/kategori lama (`normalizeSDHabituationAspect`, `normalizeSDHabituationRating`), dan panduan guru di editor modal serta penyesuaian lebar kolom tabel Bagian C pada Halaman 2 cetak SD.
  - Memigrasikan seluruh 26 dokumen `sd_reports` di Firestore ke format resmi 6 aspek × 3 kategori beserta teks keterangan baku.
- **Perbaikan Cetak Langsung Anti-Blank, PDF SD Pas 2 Halaman, & Keterangan Otomatis Bagian C (`src/app/globals.css`, `src/lib/utils/rapot.ts`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/components/SDReportEditorModal.tsx`)**:
  - Memperbarui aturan `@media print` menggunakan `body:has(#printable-rapot-container)` untuk membuka bungkus `flex`/`fixed`/`overflow-hidden`/`transform` pada ancestor layout sehingga `window.print()` tidak lagi menghasilkan halaman kosong putih (*blank*).
  - Menambahkan mode `fitSinglePage` pada `addCanvasToPdfA4Fit()` dan merapikan kepadatan tabel `#rapot-sd-page-1` (`isDenseSD` untuk `>= 11` mapel + `RapotKopHeader compact`) agar unduh PDF rapot SD pas 2 halaman penuh tanpa memotong baris tabel ke halaman ke-3.
  - Menambahkan `getSDHabituationAutoNote()` dan `isAutoGeneratedSDHabituationNote()` untuk menghasilkan deskripsi otomatis pada Bagian *C. Perkembangan Pembiasaan dan Adab* sesuai pilihan `Capaian`, baik di lembar cetak maupun reaktif saat guru mengubah `Capaian` di editor.
- **Penyeragaman Pengesahan & Mapel Diniyyah Rapot SD (`src/lib/utils/rapot.ts`, `src/lib/utils/rapot-kop.ts`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/components/SDStudentReportView.tsx`, `src/components/SDReportEditorModal.tsx`)**:
  - Memperbarui default resmi pengesahan SD ke **Ustadzah Maryam Dzubyan, S.E** (Wali Kelas) dan **Ustadzah Nisa Taqina, S.Gz., S.Pd., M.M.** (Kepala Sekolah SD), lengkap dengan resolver agar data placeholder lama otomatis terganti di modal edit, preview cetak, dan tampilan siswa.
  - Menyeragamkan `DINIYAH_SD_SUBJECTS` dan menambahkan `normalizeSDSubjectName()` (`Dzikir Pagi Petang & Tahfidz` → `Tahfidz`, `Tahsin & Tilawah (Metode Asy-Syafi'i)` → `Tahsin`, `Fiqh Ibadah Dasar` → `Fiqih`, `Bahasa Arab SD` → `Bahasa Arab`).
  - Memigrasikan seluruh 26 dokumen `sd_reports` dan `settings/rapot_kop` di Firestore agar seluruh santri SD menggunakan data yang seragam.
- **Perlindungan Anti-Timpa Jawaban Kuis (`src/app/api/quiz/submit/route.ts`)**:
  - Menambahkan validasi status penugasan (`ditutup`/`belum_dibuka`), pengecekan kiriman sebelumnya, serta `runTransaction()` atomik agar submit kedua untuk `assignmentId` & `studentId` yang sama ditolak (`409 Conflict`) sehingga waktu submit, durasi, dan nilai pertama tidak tertimpa.
- **Auto-Deteksi Mode Review & Perbaikan Timer (`src/app/dashboard/siswa/tugas/[id]/page.tsx`, `src/app/api/quiz/[id]/route.ts`, `src/components/StudentJournalCalendarWidget.tsx`)**:
  - Halaman `siswa/tugas/[id]` kini selalu memeriksa Firestore saat dimuat untuk mendeteksi apakah santri sudah pernah submit meskipun URL tidak membawa `?view=result`, lalu otomatis beralih ke Mode Review, membersihkan sisa cache `localStorage`, menangani respons `409`, serta menampilkan stempel waktu pengiriman WIB pada panel hasil.
  - Menambahkan validasi timestamp `quiz_start_*` (>24 jam tanpa progres/invalid/masa depan) agar durasi pengerjaan tidak membengkak akibat data sesi lama, dan menambahkan `hasAcknowledged` ke dependency timer.
  - Memperbarui `/api/quiz/[id]` agar `view=result&assignmentId=...` memverifikasi dokumen jawaban di Firestore berdasarkan `assignmentId`, `quizId`, maupun query fallback sebelum melepas kunci pembahasan, serta mengarahkan link tugas selesai di `StudentJournalCalendarWidget.tsx` langsung ke `?view=result`.

### [2026-12-11]
#### Ditambahkan (Added)
- **Design System Figma & Primitif UI Bersama (`src/components/ui/SurfaceCard.tsx`, `PageHeader.tsx`, `StatusBadge.tsx`, `EmptyState.tsx`, `index.ts`)**:
  - Membuat berkas **Portal Sahil - Design System** di Figma (`Semantic Colors` mode Light/Dark + `Dimensions`, halaman `01 · Foundations & Components`, dan `02 · Standard Page Blueprint`).
  - Menambahkan 4 komponen primitif UI bersama (`SurfaceCard`, `PageHeader`, `StatusBadge`, `EmptyState`) di `src/components/ui/` yang selaras dengan token M3 Soft-UI (`globals.css`, `UI_STANDARDS.md`) serta dukungan aksesibilitas (`motion-reduce:transition-none`) dan status kosong/galat.
- **Aset 16 Kitab Muqorror MTI & SMA (`public/muqorror/*.txt`, `src/lib/muqorror-catalog.ts`)**:
  - Menambahkan 16 naskah `.txt` muqorror MTI & SMA ke `public/muqorror/` beserta katalog terpusat `MUQORROR_CATALOG` (pemetaan mapel MTI/SMA, rentang halaman valid, `quickSections` per bab, serta helper `isMuqorrorBookId`, `getMuqorrorById`, dan `findMuqorrorForSubject`).
- **Pintasan Klik Cepat Capaian Harian Jurnal (`src/components/syllabus/MuqorrorJournalShortcut.tsx`)**:
  - Membuat komponen `MuqorrorJournalShortcut` dengan deteksi otomatis kitab dari mata pelajaran, daftar bab & rentang halaman siap klik, pengisian rentang halaman manual, pratinjau teks matan Arab *on-demand* dengan cache sesi, serta tab Sesi Silabus saat silabus aktif tersedia.
  - Mengintegrasikan `MuqorrorJournalShortcut` ke form Jurnal KBM di `src/components/GuruDashboardView.tsx` dan `src/app/dashboard/guru/akademik/page.tsx`.
- **Tampilan Aset Muqorror di Bank Materi (`src/app/dashboard/admin/bank-materi/page.tsx`)**:
  - Menambahkan bagian *read-only* **Aset Muqorror Bawaan (16 Kitab MTI & SMA)** agar admin dapat melihat daftar kitab siap pakai beserta rentang halaman dan mapel terkait.

#### Diubah & Diperkuat (Changed)
- **Penghapusan Peringkat pada Lembar Cetak Rapot SD (`src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Menghapus entri `Peringkat Kelas` pada grid identitas kertas cetak A4 `#rapot-sd-page-1` dan menggantinya dengan `Semester` (`semLabel`), menyamakan lembar cetak SD dengan rapot Diniyyah (SMA/MTI), TK, dan Siswa yang tidak menampilkan peringkat pada kertas rapot.
- **Standardisasi UI Menyeluruh Halaman Dashboard (`15 halaman`)**:
  - Menerapkan `PageHeader`, `SurfaceCard`, `StatusBadge`, dan `EmptyState` serta membersihkan sisa kelas `slate-*` non-cetak menjadi token semantik `m3-*` pada halaman `admin/notifikasi`, `siswa/mutabaah`, `guru/tugas`, `admin/users`, `siswa/keuangan`, `guru/mutabaah`, `admin/bank-materi`, `admin/akademik`, `admin/dauroh`, `admin/arsip-pembelajaran`, `guru/jadwal`, `admin/keuangan` (termasuk tombol non-cetak), `admin/rapot`, `guru/rapot-tk` (chrome & container preview), dan `guru/rapot-sd` (chrome & container preview), dengan tetap mempertahankan dokumen cetak fisik putih `#ffffff` / A4 / kwitansi sesuai `UI_STANDARDS.md`.
- **Dukungan Naskah Soal Arab Berharakat Penuh (`src/lib/utils/quiz-parser.ts`)**:
  - Menambahkan normalisasi harakat/tasykil Arab (`stripArabicDiacritics` & `mapStrippedIndexToOriginal`) untuk pencocokan kata kunci (`الْمِفْتَاحُ:`, `الْجَوَابُ:`, `مِفْتَاحُ الْإِجَابَةِ`, dll.), akhiran Benar/Salah `(صَوَابٌ / خَطَأٌ)` / `(صَحِيحٌ / خَطَأٌ)`, serta nilai kunci `صَوَابٌ` / `خَطَأٌ` agar soal berharakat otomatis terurai menjadi tipe Benar/Salah dengan harakat pada teks soal tetap utuh.
- **Pratinjau & Edit Soal Per 4 Butir + Font Arab Diperbesar (`src/app/dashboard/guru/akademik/page.tsx`)**:
  - Menambahkan paginasi 4 soal per halaman (`REVIEW_PAGE_SIZE = 4`, komponen `QuestionPaginationBar`) lengkap dengan tombol `4 Sebelumnya` / `4 Selanjutnya`, pil rentang halaman (`1–4`, `5–8`, ...), serta opsi `Tampilkan Semua` pada tampilan Pratinjau Terbit Kuis maupun Modal Edit Butir Soal.
  - Menambahkan deteksi teks Arab otomatis (`hasArabicChars`) dengan `dir="rtl"` dan pengatur skala font Arab (**A / A+ / A++**) menggunakan `font-arabic` pada `<textarea>` soal, `<input>` opsi pilihan ganda, dan `<input>` pedoman jawaban singkat.
- **Parser Halaman Muqorror (`src/lib/utils/book-extractor.ts`)**:
  - Menambahkan prioritas *Pattern 0* di `extractPageMarkers()` untuk mengenali penanda halaman `〔hlm. N〕` secara presisi tanpa mengganggu format penanda halaman lama.
- **Generator Soal AI (`src/app/api/generate/route.ts`, `next.config.mjs`, `src/app/dashboard/guru/akademik/page.tsx`, `src/app/dashboard/admin/dauroh/page.tsx`)**:
  - Menambahkan `experimental.outputFileTracingIncludes` untuk `/api/generate` agar seluruh berkas `public/muqorror/**/*` terbawa di serverless Vercel.
  - Memperbarui `POST /api/generate` untuk membaca berkas `muqorror:*` secara langsung dari sistem berkas server melalui katalog resmi tanpa query `books_content` Firestore.
  - Menambahkan pilihan 16 Kitab Muqorror, sinkronisasi otomatis mapel ke kitab rujukan saat `genSubject` berubah, dan chip klik cepat bab/halaman pada antarmuka Generator Ujian AI di `guru/akademik` dan `admin/dauroh`.
- **Kelengkapan Silabus & Precision Matcher 16 Kitab (`src/lib/syllabus.ts`, `src/lib/muqorror-catalog.ts`, `src/components/syllabus/MuqorrorJournalShortcut.tsx`)**:
  - Menambahkan 6 kitab yang sebelumnya belum masuk `DEFAULT_SEED_SYLLABI` (`Sharaf / Mukhtashar`, `Fiqh / Manhajus Salikin`, `Sirah / Al-Munirah`, `Fiqh Dakwah / Risalah fid Da'wah`, `Ushul Fiqh / Risalah Lathifah`, dan `Al-Qawaid Al-Fiqhiyah / Mandzumah 49 Bait`) untuk kelas MTI 1–2 & SMA 1–2 serta memperluas `findMatchingSyllabus`.
  - Memperbaiki matcher `findMuqorrorForSubject` agar bebas tabrakan kata kunci ambigu (`ushul`, `qawaid`, `nahwu dasar`) dan menjaga nama mapel spesifik (`Aqidah 02`, `Fiqh 02–04`, `Sharaf - Tashrif`) tetap utuh saat menerapkan pintasan jurnal.

#### Dioptimalkan (Optimized)
- **Penghematan Firestore Reads & Percepatan Loading Halaman Rapot (`src/app/actions/cached-data-actions.ts`, `src/lib/client/action-center-cache.ts`, `src/components/AdminNotificationBell.tsx`, `src/components/AdminActionCenterWidget.tsx`, `src/app/dashboard/admin/notifikasi/page.tsx`, `src/components/AdminLiveCharts.tsx`, `src/app/actions/rapot-actions.ts`, `src/app/api/quiz/submit/route.ts`, `src/app/api/quiz/correction/route.ts`, `src/app/dashboard/admin/arsip-pembelajaran/page.tsx`)**:
  - Mematikan polling interval otomatis 60 detik (`AdminNotificationBell`, `AdminActionCenterWidget`, `admin/notifikasi`) dan polling 5 menit + *visibility auto-refresh* (`AdminLiveCharts`), serta memperpanjang cache klien `action-center-cache` dari 15 detik menjadi 3 menit.
  - Memangkas payload `rapot-dataset` menggunakan proyeksi field inti (`pickFields`) pada `attendance`, `leave_requests`, `assignments`, dan `student_answers` agar transfer data ke halaman Rapot jauh lebih ringan dan cepat.
  - Menaikkan TTL `unstable_cache` server (`rapot-dataset` menjadi 30 menit, data referensi & dauroh menjadi 60 menit, grafik admin menjadi 15 menit) dan menambahkan *on-demand revalidation* (`revalidateTag("rapot-dataset")`) setiap kali santri mengirim kuis, guru mengoreksi nilai, atau admin/wali kelas menyimpan edit rapot & identitas santri.
  - Membatasi *unbounded collection scan* pada `admin/arsip-pembelajaran` (`users` limit 500, `assignments` limit 300, `student_answers` limit 500).

### [2026-12-09]
#### Ditambahkan (Added)
- **Rapot TK 6 Halaman Editable Penuh & Upload Foto Dokumentasi (`src/app/dashboard/guru/rapot-tk/page.tsx`, `src/types/index.ts`, `src/app/actions/tk-report-actions.ts`)**:
  - Menambahkan field `biodata`, `parentingSessions` (maks 7 sesi), `teacherNip`, dan `headmasterNip` pada `TKReport` dan validasi Zod `tkReportSchema`.
  - Menambahkan tab baru **5. Biodata & Parenting** di editor Rapot TK untuk pengisian manual 16 kolom biodata peserta didik (Halaman 2), upload **Pas Photo 3x4** (kompresi `260px` JPEG), input NIP penandatangan, dan 7 kolom **Tanggal & Keterangan Kegiatan Parenting** (Halaman 6), serta menghubungkan seluruhnya ke pratinjau cetak A4.
  - Menerapkan kompresi otomatis sisi klien (`360px` JPEG, kualitas `0.72`) serta batas maksimal **8 foto dokumentasi aspek** per rapot untuk menjaga ukuran dokumen Firestore dan bebas error CORS saat ekspor PDF `html2canvas`.
- **Pull-to-Refresh dengan Animasi SVG Progress Ring (`src/components/ui/PullToRefresh.tsx`, `src/app/dashboard/layout.tsx`)**:
  - Menambahkan fitur tarik-untuk-segarkan pada layar sentuh dengan indikator lingkaran progres SVG yang terhubung ke `invalidateAllCachesAction()` untuk membersihkan cache server Vercel secara semi-manual, lengkap dengan dukungan `motion-reduce`, cooldown 5 detik, dan proteksi agar tidak aktif di dalam modal (`[role="dialog"]`).

#### Dioptimalkan (Optimized)
- **Penghematan Firestore Reads & Vercel Data Cache (`src/app/actions/cached-data-actions.ts`, `src/lib/firebase.ts`, `src/components/AdminLiveCharts.tsx`, `src/app/dashboard/guru/tugas/[id]/page.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/guru/jadwal/page.tsx`, `src/app/dashboard/guru/akademik/page.tsx`, `src/components/syllabus/SiswaSyllabusView.tsx`, `src/app/dauroh/page.tsx`, `src/app/dauroh/sertifikat/page.tsx`, `src/app/dashboard/siswa/dauroh/page.tsx`, `src/app/dashboard/siswa/keuangan/page.tsx`, `src/app/dashboard/admin/arsip-pembelajaran/page.tsx`, `src/app/dashboard/admin/data-kehadiran/page.tsx`, `src/app/dashboard/admin/absen-guru/page.tsx`)**:
  - Mengganti full-collection scan `student_answers` di `guru/tugas/[id]` dengan query `where("assignmentId", ...)` / `where("quizId", ...)`.
  - Menerapkan **Vercel `unstable_cache` (TTL 5 menit)** untuk agregasi rapot (`getCachedRapotDatasetAction`), grafik dashboard admin (`getCachedAdminChartsRawAction`), data referensi (`schedules`, `kaldik`, `syllabi`, `books`), daftar dauroh, dan pencarian sertifikat dauroh.
  - Mengaktifkan `persistentLocalCache` (`persistentMultipleTabManager`) di `src/lib/firebase.ts` dan mengganti `onSnapshot` pada `settings/keuangan` di `siswa/keuangan/page.tsx` menjadi `getDoc`.

### [2026-12-06]
#### Ditambahkan & Dioptimalkan (Added & Optimized)
- **Token Soft-UI Hybrid Menyeluruh: Tombol, Menu, Input, Highlight & Diagram (`src/app/globals.css`, `src/app/dashboard/layout.tsx`, `src/components/ui/SlidingSegmentedTabs.tsx`, `src/app/global-error.tsx`)**:
  - Memperbarui warna latar (`#EDF1F6`), kartu permukaan (`#F6F8FC`), kontainer dalam (`#EBF0F5`), border kartu lembut (`rgba(255,255,255,0.88)`), dan *dual soft shadow* pada mode terang tanpa mengubah mode gelap maupun aturan `@media print` A4.
  - Menerapkan efek taktil Soft-UI secara global pada tombol primer (`bg-mti-navy`), tombol sekunder/surface (`bg-m3-surface`/`bg-m3-surfaceLow`), input/select/textarea (*recessed inner shadow*), highlight/badge kontainer, grafik `.recharts-wrapper`, tab `SlidingSegmentedTabs`, serta header & item aktif sidebar di `dashboard/layout.tsx`.
- **Redesign Halaman Login Soft-UI Hybrid (`src/app/page.tsx`)**:
  - Memperbarui halaman login dengan pendekatan **Soft-UI Hybrid** sesuai pedoman `antislop-ui`: latar `#EDF1F6`, kartu login *raised* dengan *dual soft shadow* terukur (`R-12`), input *recessed* berborder jelas untuk kontras & anti-zoom iOS (`text-base sm:text-sm`), tombol CTA solid **MTI Navy** (`#07364B`, `R-01`), serta panel akses cepat **Kajian & Dauroh** dan **Ikhtibar Bahasa Arab** di layar desktop.
- **GitHub Pro CI Workflow & Optimasi Hemat Firebase + Render (`.github/workflows/ci.yml`, `.vercelignore`, `next.config.mjs`, `src/app/dashboard/layout.tsx`, `src/app/dashboard/page.tsx`, `src/components/GuruDashboardView.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan workflow GitHub Actions (`.github/workflows/ci.yml`) untuk menjalankan `npx tsc --noEmit` dan `npm run lint` secara otomatis pada setiap `push`/`pull_request` ke `main` agar error tertangkap sebelum memakan kuota build Vercel.
  - Menambahkan `.vercelignore` untuk mengecualikan direktori non-runtime (`anti-slop/`, `scratch/`, `.agents/`, `.github/`, `*.md`, `*.pptx`) dari upload deployment Vercel.
  - Mengaktifkan `experimental.optimizePackageImports` (`lucide-react`, `recharts`) serta `poweredByHeader: false` pada `next.config.mjs` untuk memperkecil bundle JS klien dan mempercepat render.
  - Mengganti listener `onSnapshot` global pada `settings/keuangan` di `dashboard/layout.tsx` menjadi `getDoc` dengan cache `sessionStorage` ber-TTL 5 menit untuk menghemat koneksi realtime & pembacaan Firestore di seluruh halaman dashboard.
  - Menambahkan batas `limit(...)` pada query Firestore di `dashboard/page.tsx` (`kaldik`), `GuruDashboardView.tsx` (`users`, `daily_progress`, `schedules`, `assignments`, `mutabaah_tahfizh`, `syllabi`), dan `siswa/rapot/page.tsx` (`assignments`).

### [2026-12-04]
#### Ditambahkan (Added)
- **Pernyataan / Acknowledgement Sebelum Mengerjakan Ujian (`src/types/index.ts`, `src/app/dashboard/guru/akademik/page.tsx`, `src/app/dashboard/siswa/tugas/[id]/page.tsx`)**:
  - Menambahkan field opsional `acknowledgementText?: string` pada interface `Assignment`.
  - Menambahkan input teks bebas *Pernyataan / Acknowledgement Sebelum Mengerjakan (Opsional)* pada form pembuatan tugas/ujian baru maupun modal edit soal/detail tugas di `guru/akademik/page.tsx`.
  - Menambahkan layar gerbang persetujuan (*Acknowledgement Gate*) di `siswa/tugas/[id]/page.tsx` sebelum soal dan stopwatch ujian dimulai apabila `acknowledgementText` diisi oleh pengampu, lengkap dengan checkbox persetujuan wajib dan penyimpanan status `quiz_ack_*` di `localStorage` selama sesi berlangsung.
- **Panduan & Template Contoh Impor Soal Manual (`src/app/dashboard/guru/akademik/page.tsx`)**:
  - Memperluas panel *Lihat Contoh Format Notepad* di tab **Impor Naskah** dengan ringkasan format lengkap (`quiz-parser.ts`: nomor Latin/Arab, Pilgan + tanda `*`, Benar/Salah, Isian Singkat, serta Kunci Jawaban Terpisah di bagian bawah).
  - Menambahkan tombol 1-klik **Pakai Contoh Ini** (memasukkan contoh soal siap-proses ke textarea) dan **Unduh Template .txt** (`template-soal-sahil.txt`).

### [2026-12-03]
#### Ditambahkan & Diperbaiki (Added & Changed)
- **Beranda Asatidzah Compact Swipeable & Kalender Mengajar Terintegrasi (`src/components/GuruJournalCalendarWidget.tsx`, `src/components/GuruDashboardView.tsx`)**:
  - Membuat komponen `GuruJournalCalendarWidget` bergaya M3 selaras dengan `StudentJournalCalendarWidget`, lengkap dengan banner notifikasi langsung di kalender (*Ada N sesi jurnal belum diisi* + pintasan tanggal + tombol cepat *Isi Sekarang*), pintasan *Hari Ini / Kemarin / Kemarin Lusa*, filter layer (*Semua, Jurnal, Tugas, Kaldik, Tahfidz, Presensi*), grid kalender bulanan berkode warna status presensi, libur, agenda lembaga, dan kelengkapan jurnal per tanggal, serta strip kegiatan lembaga bulan berjalan (`monthKaldikEvents`).
  - Menghapus blok terpisah *Pengingat pengisian jurnal KBM* (`Section 4.5`), panel tab duplikat *Jadwal / Jurnal / Tugas*, serta kartu terpisah *Agenda Ma'had* pada `GuruDashboardView.tsx` karena seluruh fungsinya sudah terpusat di kalender utama (menyisakan kartu ringkas *Setoran tahfidz terbaru* di bawah kalender).
  - Menyajikan satu panel terpadu untuk setiap tanggal kalender yang diklik: (1) **Agenda Kaldik Lembaga** lengkap dengan tipe, target jenjang, rentang tanggal, dan deskripsi; (2) **Jadwal Mengajar & Input Jurnal** dengan tombol langsung *Isi Jurnal Sesi Ini*, *Lihat / Edit Jurnal*, dan *Tulis Manual*; (3) **Status Tugas Siswa** yang diindeks baik pada tanggal pembuatan maupun deadline beserta status eksplisit *Sudah ada* (lengkap dengan rasio `submissionStats`) atau *Belum ada*; serta (4) **Setoran Tahfidz & Presensi Guru**.
  - Mengubah 4 kartu KPI (`Bento KPI`) dan 4 tombol akses cepat pada `GuruDashboardView.tsx` menjadi strip geser horizontal *snap-scroll* di perangkat mobile (`flex md:grid`, `overflow-x-auto snap-x snap-mandatory`), sambil tetap menjaga layout grid 4 kolom di layar desktop (`md:grid-cols-4` / `sm:grid-cols-4`).
  - Memperluas query `teacher_attendance` di `fetchDashboardData` (`where("teacherId", "==", user.id), limit(150)`) serta menaikkan query `kaldik` ke `orderBy("startDate", "desc"), limit(150)` dengan pemetaan `targetLevel` agar status kehadiran guru & agenda lembaga terpetakan akurat di kalender.
- **Lini Pendidikan Baru `Tahsina` & Capaian Tahsin Harian (`src/types/index.ts`, `src/lib/constants.ts`, `src/app/actions/tahsina-actions.ts`, `src/app/dashboard/guru/absen/page.tsx`, `src/components/GuruDashboardView.tsx`, `src/app/dashboard/admin/data-kehadiran/page.tsx`, `src/app/dashboard/admin/akademik/page.tsx`, `src/app/api/seed-tahsina/route.ts`)**:
  - Menambahkan kategori `Tahsina` ke `SchoolCategory`, `KATEGORI_SEKOLAH`, `STANDARDIZED_CLASSES` (`Tahsina - Pra I'dad A`, `Tahsina - Pra I'dad B`), `KELAS_TAHSINA`, `MATA_PELAJARAN_TAHSINA`, `normalizeClassName`, `getCategoryFromClassName`, dan `getScheduleSlots` (`Senin & Jumat` untuk Pra I'dad A; `Rabu & Kamis` untuk Pra I'dad B dengan sesi Pagi `09.00 - 10.30 WIB` dan Sore `15.30 - 17.00 WIB`).
  - Memperbarui halaman absensi guru (`guru/absen/page.tsx`) serta menambahkan role khusus `pengajar_tahsina` (`types/index.ts`, `middleware.ts`, `jwt.ts`, `role.ts`, `dashboard/layout.tsx`, `dashboard/page.tsx`) agar pengajar Tahsina terpisah dari role guru lain, langsung melihat daftar absen & tombol pilih kelas **Pra I'dad A** / **Pra I'dad B** (tanpa dropdown kelas SMA/SD/MTI/TK), menampilkan label sesi Pagi/Sore, serta mengisi **Capaian Tahsin Harian** (`Bacaan/Materi`, `Jumlah Halaman`, `Nilai Tahsin`) yang tersimpan ke `tahsina_progress` via Server Action `tahsina-actions.ts` (berotorisasi cookie JWT & Zod) dan ikut terekspor ke Excel.
  - Menambahkan kartu akses cepat di `GuruDashboardView.tsx` untuk pengajar Tahsina serta dukungan kategori `Tahsina` di halaman admin (`data-kehadiran` & `akademik`).
  - Menambahkan endpoint `/api/seed-tahsina` (khusus Admin/`CRON_SECRET`, password di-hash dengan `bcrypt`) dan mengimpor 17 peserta Tahsina, akun pengajar **Ustadzah Azizah** (`azizah.tahsina`), serta 4 jadwal kelas ke Firestore.

### [2026-12-01]
#### Ditambahkan & Diperbaiki (Added, Changed & Fixed)
- **Penyeragaman Format Rapot Monokrom SD (SMA, MTI, TK) & Pengaturan Kop Sekolah Admin (`src/types/index.ts`, `src/lib/utils/rapot-kop.ts`, `src/lib/validations/rapot.ts`, `src/app/actions/rapot-actions.ts`, `src/components/RapotKopHeader.tsx`, `src/components/RapotKopEditorModal.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/guru/rapot-tk/page.tsx`, `src/components/TKStudentReportView.tsx`)**:
  - Menghapus blok kop berwarna (`#162238`, `#0A223E` ribbon, aksen hijau TK) pada cetakan rapot SMA, MTI, dan TK, lalu menyeragamkan seluruhnya ke komponen bersama `RapotKopHeader` bergaya monokrom formal SD.
  - Menambahkan skema Zod `rapotKopSettingsSchema`, Server Actions `getRapotKopSettingsAction` / `saveRapotKopSettingsAction` (`settings/rapot_kop`, khusus Admin untuk simpan), serta modal `RapotKopEditorModal` dengan tab **SD, TK/PAUD, SMA, MTI** dan tombol **"Samakan Yayasan & Alamat ke Semua"**.
- **Audit & Penyeragaman UI `MTI Calm Academic` (Material Design 3) Seluruh Portal (`src/app/**`, `src/components/**`, `anti-slop/audit-003-2026-12-01.md`)**:
  - Menyeragamkan halaman publik (`/`, `/dauroh`, `/dauroh/sertifikat`, `/dauroh/ujian/[id]`, `/ikhtibar`, `/preview`), shell dashboard & profil, halaman Admin, halaman Guru (`absen`, `akademik`, `jadwal`, `mutabaah`, `tugas/[id]`, `rapot-sd`, `rapot-tk`), halaman Siswa/Wali Murid (`absen`, `akademik`, `dauroh`, `jadwal`, `jurnal`, `kaldik`, `keuangan`, `mutabaah`, `rapot`, `tugas`, `tugas/[id]`), serta komponen bersama (`PortalAIChatWidget`, `MtiJournalAttendanceSection`, `ScheduleChangeRequestModal`, `SubmissionCorrectionModal`, `GuruSyllabusTab`, `KasyfuSyubhatJournalShortcut`, `SiswaSyllabusView`, `DiniyahReportEditorModal`, `SDReportEditorModal`, `SDStudentReportView`, `TKStudentReportView`, `RapotJenjangNav`, dan widget dashboard/kaldik/WhatsApp share) ke sistem token M3 (`bg-m3-*`, `text-m3-*`, `border-m3-outline`, `shadow-m3-*`, `bg-mti-navy`).
  - Menghapus elemen UI slop (ikon dekoratif `Sparkles`/`Flame`, gradien berlebih, `backdrop-blur-*`, animasi `animate-pulse`/`animate-in`, `font-black` berlebih, `uppercase tracking-*`, `active:scale-*`, `rounded-3xl`, serta emoji UI non-template) sambil menjaga 100% keutuhan container cetak resmi (`#printable-invoice`, `#printable-receipt`, `#printable-rapot-container`, `#rapot-sd-print-sheet`, TK print view), teks Arab `.font-arabic`, dan template broadcast WhatsApp.
  - Menambahkan dukungan `role="dialog"`, `aria-modal="true"`, penutupan tombol `Escape`, `isAnimationActive={false}` pada grafik Recharts, `tabular-nums` pada angka/tanggal/nominal, serta pencegahan auto-zoom iOS Safari (`text-base sm:text-xs` / `sm:text-sm`) pada seluruh input/select/textarea.
- **Edit Nama, Tambah & Hapus Mapel Seluruh Jenjang + Standarisasi Cetak A4 (`src/lib/utils/rapot.ts`, `src/app/globals.css`, `src/components/SDReportEditorModal.tsx`, `src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`, `src/app/dashboard/admin/rapot/page.tsx`, `src/app/dashboard/guru/rapot-tk/page.tsx`, `src/components/SDStudentReportView.tsx`, `src/components/TKStudentReportView.tsx`)**:
  - **SD (`SDReportEditorModal.tsx`, `rapot-sd/page.tsx`)**: Menambahkan input edit nama mata pelajaran, pengubah kelompok (`A` / `B`), panel tambah mapel (dari preset default SD atau ketik manual), dan tombol hapus mapel (`Trash2`) dengan validasi unik di form & Zod. Memperbarui kalkulasi `reportsData` di `rapot-sd` agar merender `override.grades` secara langsung sehingga penambahan, penggantian nama, pindah kelompok, maupun penghapusan mapel langsung tercermin di tabel, detail, Excel, cetak A4, dan PDF.
  - **Diniyyah (`DiniyahReportEditorModal.tsx`, `admin/rapot/page.tsx`)**: Menambahkan opsi input nama pelajaran & nama kitab manual di luar daftar katalog pada panel tambah mapel.
  - **TK (`types/index.ts`, `tk-report-actions.ts`, `rapot-tk/page.tsx`, `TKStudentReportView.tsx`)**: Menambahkan field opsional `aspectRows?: TKAspectRow[]` + helper `resolveTKAspectRows()` (kompatibel penuh dengan dokumen TK lama), sehingga pengajar TK dapat mengedit judul/sub-judul aspek atau muatan pelajaran, menambahkan baris baru, dan menghapus baris yang tidak diperlukan, sekaligus langsung tampil pada tampilan wali murid.
  - **Cetak & Ekspor PDF Ukuran A4 (`globals.css`, `addCanvasToPdfA4Fit`)**: Menambahkan fungsi bersama `addCanvasToPdfA4Fit` untuk penskalaan proporsional A4 (`210mm x 297mm`) pada unduh PDF langsung di SD, Diniyyah (Halaman 1 & 2), dan TK. Memperbarui aturan `@media print` serta layout `#printable-rapot-container` (`table-fixed`, `break-words`, `print-avoid-break`, kepadatan adaptif saat baris banyak, serta `print:block` pada tabel desktop di `SDStudentReportView`) termasuk memperbaiki container cetak SD & TK yang sebelumnya tidak tertarget oleh `@media print`.
- **Skema, Validasi & Server Actions Edit Buku Rapot Manual (`src/types/index.ts`, `src/lib/utils/rapot.ts`, `src/lib/validations/rapot.ts`, `src/app/actions/rapot-actions.ts`)**:
  - Menambahkan tipe data `SDReportOverride` dan `DiniyahReportOverride` beserta struktur nilai per mapel, override kehadiran, baris tahfidz Al-Qur'an & Mutun, serta metadata penandatanganan cetak.
  - Membuat modul utilitas bersama `rapot.ts` (`DINIYAH_SD_SUBJECTS`, `UMUM_SD_SUBJECTS`, `getSDPredicate`, `calculateAttendancePercentage`, `buildSDReportDocId`, `clampScore`) dan validasi skema Zod (`sdReportOverrideSchema`, `diniyahReportOverrideSchema`).
  - Menambahkan Server Actions berotorisasi cookie JWT (`AUTH_COOKIE_NAME` via `verifySessionToken`) dan Firestore server (`getServerDb()`) untuk membaca, menyimpan, dan mereset dokumen override di koleksi `sd_reports` dan `diniyah_reports` (`saveSDReportOverrideAction`, `resetSDReportOverrideAction`, `saveDiniyahReportOverrideAction`, `resetDiniyahReportOverrideAction`, serta `getStudentManualReportAction`).
- **Editor & Integrasi Halaman Rapot SD (`src/components/SDReportEditorModal.tsx`, `src/app/dashboard/guru/rapot-sd/page.tsx`)**:
  - Menambahkan `SDReportEditorModal` dengan tab Nilai Mapel (Kelompok A Diniyyah & Kelompok B Umum, hitung otomatis 40% Tugas + 40% Ujian + 20% Kehadiran atau edit manual, catatan kompetensi per mapel), tab Kehadiran & Catatan Wali, serta tombol Simpan dan Reset ke Nilai Sistem.
  - Mengintegrasikan filter periode `academicYear` + `selectedSemester`, lencana `Diedit Manual`, tombol aksi edit pada tabel/detail/pratinjau cetak, kontrol cepat pengesahan sebelum cetak, serta tombol unduh PDF langsung via `html2canvas` & `jsPDF`.
- **Editor & Integrasi Halaman Rapot Diniyyah Admin (`src/components/DiniyahReportEditorModal.tsx`, `src/app/dashboard/admin/rapot/page.tsx`)**:
  - Menambahkan `DiniyahReportEditorModal` dengan 3 tab: Nilai Kitab (edit, tambah, hapus mapel), Tahfidz Qur'an & Mutun (edit, tambah, hapus baris), serta Kehadiran, Adab & Pengesahan.
  - Menyinkronkan override ke peringkat kelas, ekspor Excel, pratinjau cetak 2 halaman A4, serta memperbaiki tampilan `1. Izin` dan `2. Sakit` di halaman 2 cetak rapot agar membaca angka nyata `attStats.izin` dan `attStats.sakit`.
- **Sinkronisasi Tampilan Siswa & Wali Murid (`src/components/SDStudentReportView.tsx`, `src/app/dashboard/siswa/rapot/page.tsx`)**:
  - Menambahkan `SDStudentReportView` bagi akun jenjang SD (`wali_murid`) untuk melihat daftar nilai Kelompok A & B, rekap kehadiran, catatan wali kelas, pemilih periode jika lebih dari satu semester tersedia, dan opsi cetak.
  - Memperbarui tampilan Rapot Belajar Diniyyah siswa agar membaca override nilai, kehadiran, baris Tahfidz Qur'an/Mutun, dan keterangan pembina/adab dari `diniyah_reports`.

### [2026-11-27]
#### Ditambahkan & Diperbaiki (Added & Changed)
- **Integrasi Langsung Absensi Fisik MTI di Dalam Form Jurnal KBM (`src/components/MtiJournalAttendanceSection.tsx`, `src/components/GuruDashboardView.tsx`, `src/app/dashboard/guru/akademik/page.tsx`)**:
  - Menambahkan komponen `MtiJournalAttendanceSection` yang otomatis muncul di modal pembuatan dan pengeditan Jurnal KBM saat kelas yang dipilih adalah jenjang MTI / Marwah.
  - Menyediakan tombol aksi cepat (`Set Semua Hadir di Kelas`, `Sisa → Alpa Fisik`), kolom pencarian santri, catatan izin/sakit inline, pratinjau status triangulasi real-time (kehadiran fisik vs absen mandiri/rekaman online), serta sinkronisasi otomatis kolom `attendanceCount` di form jurnal.
  - Menambahkan parameter opsional `viaJournal` pada Server Action `saveMtiTeacherAttendanceAction` (`src/app/actions/mti-attendance-actions.ts`) dan `offlineMarkedSource: "jurnal_kbm"` agar guru pengajar/badal yang mengisi jurnal KBM dapat langsung menyimpan absensi fisik tanpa memblokir sesi susulan atau badal dan tetap mempertahankan data `selfStatus` / `hadir_rekaman` santri.
  - Menghapus banner pintasan terpisah yang sebelumnya mengarahkan guru ke halaman `/dashboard/guru/absen` dari Beranda Guru agar alur pengisian terpusat di Jurnal KBM.

### [2026-11-09]
#### Diperbaiki & Ditambahkan (Fixed & Added)
- **Aksesibilitas Logout Desktop & Topbar Navigasi Header (`portal-sahil/src/app/dashboard/layout.tsx`)**:
  - **Penambahan Bilah Atas Desktop (Desktop Header Topbar)**: Menambahkan topbar sticky dengan backdrop-blur pada tampilan desktop (`hidden md:flex`), menampilkan sapaan nama pengguna, badge peran/role, tombol Asisten AI, tombol unduh/install PWA, lonceng notifikasi admin, sakelar tema (ThemeToggle), dan menu profil dropdown.
  - **Menu Profil Dropdown & Logout 1-Klik**: Menghadirkan tombol avatar profil di sudut kanan atas dengan dropdown menu berisi informasi pengguna, tautan ke pengaturan profil, dan tombol *"Keluar dari Aplikasi"* berwarna merah yang kontras dan jelas, ditambah ikon logout cepat langsung di bilah header.
  - **Perbaikan Sidebar Desktop Overflow Cut-Off**: Memperbaiki container `renderDesktopMenu` dengan `min-h-0` dan `overflow-y-auto` mandiri serta menetapkan `shrink-0` dan `p-3.5` pada container bawah sidebar. Tombol logout di sidebar kini tidak akan pernah terpotong atau terdorong ke luar layar pada laptop beresolusi sedang (1366x768 atau display scaling 125%/150%).
- **Hard Session Reset & RFC-Compliant Cookie Clearance (`portal-sahil/src/context/AuthContext.tsx`, `portal-sahil/src/app/api/auth/logout/route.ts`)**:
  - Mengganti navigasi klien `router.push("/")` pada fungsi `logout` dengan `window.location.href = "/"` untuk memastikan hard reload, mereset state React sepenuhnya, dan memaksa middleware memverifikasi status unauthenticated dari awal.
  - Menambahkan atribut `maxAge: 0` pada endpoint `/api/auth/logout` untuk pembersihan cookie seketika sesuai spesifikasi RFC 6265.
- **Akses Logout di Halaman Pengaturan Profil (`portal-sahil/src/app/dashboard/profil/page.tsx`)**:
  - Menambahkan tombol *"Keluar dari Akun"* di kartu header profil dan di tab Keamanan Akun sebagai opsi logout alternatif yang mudah dijangkau.


### [2026-11-06]
#### Dioptimalkan & Dipercepat (Optimized & Accelerated)
- **Single-Step Direct Multimodal Audio Evaluation & Latensi Pangkas 85% (`portal-sahil/src/app/actions/ikhtibar-actions.ts`, `portal-sahil/src/app/ikhtibar/page.tsx`)**:
  - **Pangkas Latensi dari 15s Menjadi ~1.5 - 2 Detik**: Mengeliminasi alur dua tahap lambat (STT Gemini terpisah ➡️ hitung mundur 2s ➡️ Evaluasi Gemini terpisah). Server Action `submitIkhtibarAnswerAction` kini menerima audio buffer base64 santri secara langsung.
  - **Evaluasi Multimodal Sekali Panggilan (Single Roundtrip)**: Model AI `gemini-2.5-flash` langsung mendengarkan audio rekaman santri, mentranskripsikannya ke bahasa Arab Fusha berharakat, menilai kebenaran nahwu/harakat, menghitung skor, dan menyusun dialog percakapan Ustadz berikutnya dalam 1 kali panggilan komprehensif.
  - **Pembersihan Model AI Fiktif**: Menghapus looping retries ke model fiktif yang sebelumnya memicu timeout 30+ detik; kini distandarisasi menggunakan model resmi Google: `gemini-2.5-flash`, `gemini-2.0-flash`, dan `gemini-1.5-flash`.

- **Fast Failover Microsoft Edge Neural TTS & Eliminasi Rate-Limit 429 (`portal-sahil/src/app/api/tts/route.ts`)**:
  - **Timeout Ketat 2.5 Detik**: Memberikan `AbortController` pada pemanggilan Gemini TTS agar jika kuota rate-limit 429 terjadi, sistem tidak menggantung.
  - **Failover Instan (< 50ms) ke Edge Neural TTS (`ar-SA-HamedNeural`)**: Audio seketika dialihkan ke model neural suara pria Ustadz Saudi berwibawa dari Microsoft Edge yang terbukti stabil, jernih, dan berkecepatan tinggi (~1.4 detik total) tanpa kendala 429.

- **Redesain Antarmuka Voice-First Hiwar Orb & Eliminasi Kotak Teks (`portal-sahil/src/app/ikhtibar/page.tsx`)**:
  - **Eliminasi Kotak Input Ketik yang Tidak Praktis**: Menghilangkan textarea ketik jawaban dan tombol kirim manual yang membebani layar, mengubah alur ujian menjadi murni percakapan suara lisan (*voice-call experience*) selayaknya panggilan telepon dua arah.
  - **Bola Suara Akustik Berdenyut & Equalizer Hidup (Acoustic Calling Orb)**: Menyematkan avatar bola suara interaktif dengan cincin riak gelombang akustik (*pulsing concentric ripples*):
    - *Mode Ustadz Berbicara*: Berpendar biru/cyan dengan gelombang suara saat audio ustadz melantunkan soal/umpan balik (*اِسْتَمِعْ إِلَى الْأُسْتَاذِ*).
    - *Mode Santri Berbicara*: Berpendar hijau emerald dengan cincin riak membesar dan bouncing equalizer bars saat mendengarkan ucapan santri (*تَفَضَّلْ بِالْكَلَامِ*), lengkap dengan timer lisan real-time.
    - *Mode Evaluasi AI*: Animasi shimmering halo amber saat AI multimodal Gemini menganalisis audio (~1.5 detik).
  - **Subtitel Lisan Real-Time & Fallback Tersembunyi**: Menampilkan transkripsi lafazh Arab ucapan santri dalam balon subtitel rapi di bawah bola suara, serta menyematkan opsi teks tersembunyi yang hanya muncul jika mic fisik pengguna rusak.

- **Persistent Audio Stream & Voice Activity Detection (VAD) Hands-Free (`portal-sahil/src/app/ikhtibar/page.tsx`)**:
  - **Solusi Restriksi Keamanan Browser Mobile**: Browser mobile (Chrome Android & Safari iOS) memblokir pemanggilan `getUserMedia()` di dalam timer asinkron jika tidak dipicu gesture klik pengguna. Sistem kini meminta izin mic saat santri menekan "Mulai Ujian" di awal dan menjaga track stream audio tetap aktif sepanjang sesi hiwar tanpa mematikan perangkat (`track.stop()`).
  - **VAD Jeda Hening 1.5 Detik**: Menghubungkan Web Audio `AnalyserNode` ke stream aktif untuk mendeteksi volume vokal santri secara real-time. Begitu santri selesai berbicara dan terdiam selama 1.5 detik, perekam otomatis berhenti dan langsung mengirim rekaman suara tanpa santri harus menekan tombol mic atau tombol kirim secara manual.

#### Diperbaiki (Fixed)
- **Integrasi Dual-Engine MediaRecorder & Gemini Multimodal Speech-to-Text (STT) Bahasa Arab (`portal-sahil/src/app/actions/ikhtibar-actions.ts`, `portal-sahil/src/app/ikhtibar/page.tsx`)**:
  - **Mengatasi Kendala Jawaban Tidak Ter-register di HP**: Pada browser Android di Indonesia, Google Speech Services seringkali belum mengunduh modul pengenalan suara bahasa Arab (`ar-SA`) sehingga rekaman browser lokal gagal memunculkan teks di kotak jawaban.
  - **Multimodal AI Speech-to-Text (`transcribeStudentAudioAction`)**: Merekam suara santri langsung via `MediaRecorder` ke audio buffer base64, lalu secara otomatis mentranskripsikannya menggunakan model AI multimodal Google Gemini Flash (`gemini-2.5-flash`). Model mengenali lafazh bahasa Arab Fusha berharakat, tajweed, dan aksen Indonesia dengan akurasi tinggi, lalu mengisi kotak jawaban secara otomatis dalam hitungan detik.
  - **Indikator Audio Visual & Timer Real-time**: Menambahkan animasi bouncing equalizer wave bars dan timer perekaman real-time (`00:05`) saat mikrofon aktif, sehingga santri memiliki kejelasan visual bahwa suaranya sedang ditangkap oleh sistem.
  - **Penyempurnaan Penangkapan Suara Lisan Santri (Anti-Timeout Mobile Microphone)**: Mengaktifkan continuous listening dan mekanisme pengunci niat bicara (`isListeningIntentRef`) guna mencegah mikrofon mati sendiri di ponsel.

#### Ditambahkan (Added)
- **Mode Hiwar Mengalir (Semi-Otomatis Percakapan 2-Arah Hands-Free) (`portal-sahil/src/app/ikhtibar/page.tsx`, `portal-sahil/src/app/actions/ikhtibar-actions.ts`)**:
  - **Auto-Listen Berkelanjutan**: Sistem secara otomatis mengaktifkan mikrofon santri setelah Ustadz selesai membacakan pertanyaan/dialog (tanpa perlu santri repot memencet tombol mic secara manual berulang-ulang).
  - **Auto-Submit Countdown (2 Detik)**: Setelah santri selesai berbicara dan AI Gemini mentranskripsikan audio ke teks bahasa Arab, sistem menampilkan hitungan mundur 2 detik untuk mengirim jawaban ke Ustadz secara otomatis, lengkap dengan opsi `[Edit Teks]` jika santri ingin merevisi.
  - **Dialog Menyambung Alami (Conversational Flow)**: Pertanyaan Ustadz berikutnya digenerate secara kontekstual dari jawaban santri sebelumnya, lalu umpan balik dan pertanyaan berikutnya disuarakan dalam satu tarikan nafas audio alami, menghadirkan atmosfer percakapan Arab (Hiwar) yang hidup dan interaktif.
  - **Opsi Toggle Cepat**: Dilengkapi sakelar `[Hiwar Mengalir: AKTIF ⚡ / MANUAL ✋]` yang dapat dinyalakan/dimatikan sewaktu-waktu sesuai kenyamanan santri/penguji.

- **Official Google Gemini Native Audio TTS Ustadz Pria (`/api/tts`, `src/app/ikhtibar/page.tsx`)**:
  - **Native Gemini Speech Generation**: Mengintegrasikan model resmi `gemini-2.5-flash-preview-tts` dan `gemini-3.1-flash-tts-preview` dengan persona suara maskulin berwibawa (`Charon`).
  - **PCM-to-WAV 24kHz Streaming**: Audio mentah (raw 16-bit 24kHz PCM) dikonversi secara in-memory menjadi format standar WAV audio container yang kompatibel 100% dengan browser smartphone (Android & iPhone).
  - **Kualitas Suara Super Natural**: Suara penutur asli bahasa Arab Fusha yang luwes, hidup, dan jernih, langsung dari mesin kecerdasan Google Gemini tanpa bergantung pada TTS lokal HP.
  - **Fallback Cerdas**: Dilengkapi failover otomatis ke Edge TTS (`ar-SA-HamedNeural`) jika terjadi kendala jaringan.

- **Modul Ikhtibar Syafahi AI (Ujian Lisan Bahasa Arab Mandiri Berbasis Suara) (`portal-sahil/src/app/ikhtibar/page.tsx`, `portal-sahil/src/app/actions/ikhtibar-actions.ts`, `portal-sahil/src/middleware.ts`)**:
  - **Ujian Lisan Interaktif 2-Arah**: Mengembangkan modul ujian lisan khusus untuk menilai kemampuan bahasa Arab santri (Mufrodat, Qawa'id Nahwu & Shorof, Hiwar/Kalam, dan Pemahaman Kitab).
  - **AI Voice Examiner Berbasis Gemini 3.5 Flash**: Mengimplementasikan persona Ustadz Penguji AI berwibawa yang mengajukan soal dalam bahasa Arab Fusha berharakat lengkap, mengevaluasi akurasi lafazh/makna jawaban lisan santri, dan memberikan koreksi ramah serta skor dinamis per butir soal.
  - **Speech-to-Text & Text-to-Speech Tanpa Biaya (Zero Cost)**: Mengintegrasikan Web Speech Recognition (`ar-SA`) untuk merekam ucapan santri di browser HP/laptop dan Web Speech Synthesis untuk melafalkan suara penguji Fusha secara instan tanpa biaya API pihak ketiga berbayar.
  - **Dukungan Subdomain Rewrite di Middleware**: Middleware mengenali request host subdomain (seperti `ikhtibar.portal-sahil.vercel.app`, `tes-lisan.*`, atau `arab.*`) dan secara otomatis me-rewrite ke `/ikhtibar`.
  - **Rapor Natijah Digital & Sertifikat PDF**: Menghasilkan lembar evaluasi digital lengkap dengan radar 4 parameter kemampuan, predikat resmi (Mumtaz, Jayyid Jiddan, dst.), rekomendasi perbaikan, serta pencatatan riwayat ke Firestore `ikhtibar_syafahi_records`.
  - **Mode Uji Coba Terbatas (Pilot Test)**: Tautan publik di halaman depan login sengaja disembunyikan agar modul ini dapat diuji coba secara privat oleh Asatidzah terlebih dahulu melalui direct link (`/ikhtibar`) sebelum diumumkan ke santri umum.

### [2026-11-05]
#### Ditambahkan (Added)
- **Integrasi Datadog Real User Monitoring (RUM) & Session Telemetry (`portal-sahil/src/components/DatadogRumProvider.tsx`, `portal-sahil/src/app/layout.tsx`, `portal-sahil/package.json`)**:
  - Mengintegrasikan `@datadog/browser-rum` (v7.16.2) langsung di lapisan klien Next.js 14 App Router tanpa ketergantungan pada Vercel Log Drain berbayar (100% kompatibel dengan Free Tier Vercel).
  - Mengonfigurasi kredensial RUM Datadog resmi (Application ID: `375b86dc-ea99-457d-acb2-8a03fca5708c`, Client Token: `pub345e179e874b4ed83eaef167b6f6f0b6`, Remote Config ID: `0ec1012a-312e-4b4a-ba5d-07731dd3b6ae`, Site: `us5.datadoghq.com`, Service: `portal-sahil`, Version: `1.0.0`).
  - Mengaktifkan pelacakan sumber daya jaringan (`trackResources: true`), interaksi klik pengguna (`trackUserInteractions: true`), pendeteksi tugas berat (`trackLongTasks: true`), serta Session Replay Recording (`datadogRum.startSessionReplayRecording()`) dengan sampling rate yang efisien (20%).
  - Menerapkan perlindungan privasi ketat (`defaultPrivacyLevel: 'mask-user-input'`) guna menyamarkan input sensitif seperti formulir password.
  - Sinkronisasi identitas pengguna terautentikasi (`datadogRum.setUser`) berbasis role (`admin`, `guru`, `siswa`) dan reset konteks saat logout (`datadogRum.clearUser`) untuk isolasi diagnosa bug per role.

#### Dioptimalkan (Optimized)
- **Personalisasi Tab Silabus Berbasis Mapel Diampu Guru & Restriksi Hak Akses Admin (`portal-sahil/src/components/syllabus/GuruSyllabusTab.tsx`, `portal-sahil/src/app/dashboard/guru/akademik/page.tsx`, `portal-sahil/src/types/index.ts`)**:
  - **Filter Otomatis Berbasis Jadwal Guru**: Menghilangkan tampilan 46 silabus global yang membingungkan bagi guru bidang studi/kitab. Tab Silabus kini secara otomatis memfilter dan menampilkan HANYA mata pelajaran dan kelas yang diampu oleh ustadz yang bersangkutan (`myTaughtCombinations`).
  - **Restriksi Hak Akses Kurikulum Ma'had**: Tampilan katalog lengkap seluruh 46 silabus ma'had kini dikunci khusus untuk Admin (dapat di-toggle oleh admin atau diakses di menu Arsip Pembelajaran Admin). Guru biasa hanya melihat mapel miliknya dengan antarmuka yang bersih dan terfokus.
  - **Penyesuaian Kartu Bento Metrik**: Kartu di beranda akademik guru kini menampilkan `{X} Mapel Diampu` (bukan `46 Silabus`) dan subjudul kontekstual.
- **Modular Tab-Based Lazy Loading & Penghapusan Full-Table Scan Users di Halaman Guru Akademik (`portal-sahil/src/app/dashboard/guru/akademik/page.tsx`, `portal-sahil/src/app/actions/user-actions.ts`)**:
  - **Pangkas 147 Network Request Menjadi 3 Request Saja**: Mengisolasi pemuatan awal data agar hanya mengambil `daily_progress` guru, `schedules`, dan `syllabi`. Mengubah initial load time dari ~5.89 detik menjadi < 0.5 detik.
  - **Lazy Loading untuk Tab Penugasan & Buat Kuis**: Tab Tugas baru di-fetch saat tab diklik atau setelah 2.5 detik idle time di latar belakang; buku perpustakaan baru dimuat saat tab Buat Kuis aktif.
  - **Server-First Cached Student Aggregation (`getClassStudentCountsAction`)**: Menghentikan query full-table scan pada koleksi `users` di sisi klien sesuai pedoman `AGENTS.md` nomor 4. Jumlah santri per kelas kini dihitung di sisi server dengan caching in-memory 5 menit, menghasilkan penghematan bandwidth dan pemuatan instan.

### [2026-11-04]
#### Ditambahkan (Added)
- **Pusat Tindakan & Notifikasi Terpadu Admin (Admin Action Center & Live Notification Bell) (`portal-sahil/src/app/actions/action-center-actions.ts`, `portal-sahil/src/components/AdminNotificationBell.tsx`, `portal-sahil/src/components/AdminActionCenterWidget.tsx`, `portal-sahil/src/app/dashboard/admin/notifikasi/page.tsx`)**:
  - **Server-First Action Item Aggregator (`fetchAdminActionItemsAction`)**: Mengagregasikan seluruh tugas tertunda lintas modul (perizinan santri `leave_requests` status pending, pengajuan jadwal/muqorror `schedule_requests` status pending, jurnal KBM hari ini yang belum dilaporkan berdasarkan sinkronisasi jadwal vs `daily_progress`, dan tiket masukan `user_feedback` status baru).
  - **Live Topbar Notification Bell (`AdminNotificationBell`)**: Komponen lonceng interaktif dengan badge counter dinamis di header mobile & desktop admin, filter tab instan (Semua, Izin, Jurnal, Muqorror, Helpdesk), tombol tindakan 1-klik (Approve/Reject Izin, Send formatted WA reminder, Approve schedule, Mark reviewed).
  - **Admin Action Center Bento Widget (`AdminActionCenterWidget`)**: Widget tugas terpusat di beranda dashboard admin (`/dashboard`) yang langsung menyajikan agenda penting yang harus ditindaklanjuti admin setiap hari, lengkap dengan status 100% aman (empty state Islami) saat semua tugas tuntas.
  - **Halaman Penuh Pusat Tindakan (`/dashboard/admin/notifikasi`)**: Layar penuh dengan metrik bento kartu ringkasan, pencarian instan (nama santri, guru, mapel, kelas), dan navigasi terpadu.
- **Formulir & Skema Pengajuan Pergantian Jadwal / Muqorror Khatam Asatidzah (`portal-sahil/src/components/ScheduleChangeRequestModal.tsx`, `portal-sahil/src/app/dashboard/guru/jadwal/page.tsx`, `portal-sahil/src/app/actions/action-center-actions.ts`)**:
  - Modal pengajuan khusus bagi Asatidzah untuk melaporkan muqorror khatam/usai dengan usulan kitab baru, pergantian hari/jam, atau kelas inhal.
  - Integrasi tombol aksi cepat `[+ Ajukan Ganti Jadwal / Muqorror]` pada menu Jadwal Guru.
- **Sinkronisasi Presensi Izin & Sakit Asatidzah ke Jurnal KBM (`whatsapp-bot/src/services/firestore-service.ts`, `whatsapp-bot/src/services/scheduler.ts`, `whatsapp-bot/src/handlers/command-handler.ts`)**:
  - **Pembebasan Penagihan Otomatis**: Asatidzah yang tercatat sakit atau izin pada hari KBM otomatis dibebaskan dari penagihan Jurnal KBM harian (`unfilledSlots = []`), sehingga bot tidak lagi mengirimkan pesan WhatsApp pengingat kepada mereka.
  - **Pengalihan Tanggungan ke Administrator / Badal**: Seluruh sesi KBM milik guru yang sedang izin/sakit dipindahkan ke `leaveSlots` (*Tanggungan Administrator / Guru Pengganti*) agar pengurus dapat mengurus mutaba'ah atau mencatat tugas pengganti.
  - **Dual-Write Presensi Guru di WhatsApp Bot (`recordUserLeave`)**: Saat ustadz mengajukan izin/sakit via WhatsApp, sistem secara atomik mencatat dokumen ke `teacher_leave_requests` dan `teacher_attendance` agar status di portal web guru dan portal web admin langsung sinkron seketika.
  - **Tampilan Khusus Monitoring Admin (`!cekjurnal`)**: Menambahkan seksi `📋 TANGGUNGAN ADMINISTRATOR / BADAL (USTADZ SAKIT/IZIN)` yang menampilkan nama ustadz, alasan izin/sakit, guru pengganti (jika ada), serta daftar mata pelajaran yang perlu diisi oleh pengurus.
  - **Respons Santun & Doa Kesembuhan (`!jurnal`)**: Saat guru yang sedang sakit/izin memeriksa status jurnal pribadi di WhatsApp Bot, bot secara takzim mengonfirmasi bahwa sesi telah dialihkan ke administrator dan memanjatkan doa kesembuhan (*Syafakallahu syifaa-an 'aajilan*) atau kelancaran urusan.

#### Diperbaiki (Fixed)
- **Time-Aware Slot Filtering untuk Pengingat Jurnal KBM (`whatsapp-bot/src/services/firestore-service.ts`, `whatsapp-bot/src/services/scheduler.ts`, `whatsapp-bot/src/handlers/command-handler.ts`)**:
  - **Pencegahan Pengingat Prematur (Early Reminder Guard)**: Menyelesaikan kendala di mana pengingat rekap jurnal dikirimkan pada pukul 16:30 WIB (Ashar) untuk kelas malam yang belum dimulai (seperti MTI Angkatan 2 dengan mata pelajaran Tafsir 02 pada pukul 19:45 WIB).
  - **Fungsi Deterministic `parseSlotTimeRange` & `isSlotTimePassedOrOngoing`**: Membaca format waktu slot KBM (misal `19.45 WIB`, `Ba'da Maghrib`, `s0..s6`, `sd_1..sd_9`) dan membandingkannya terhadap waktu saat ini (Asia/Jakarta WIB).
  - **Dua Sesi Pengingat Terpisah (Two-Tier Cron Strategy)**:
    - Sesi Sore (*16:30 WIB*): Khusus menagih sesi pembelajaran siang (SMA, SD, TK) yang telah selesai dilaksanakan. Sesi malam MTI otomatis dikecualikan.
    - Sesi Malam (*20:30 WIB*): Menagih sesi pembelajaran malam (MTI) yang telah usai ba'da Isya, sekaligus rekapitulasi penutupan harian bagi asatidzah yang belum mengisi.
  - **Penyempurnaan Perintah `!cekjurnal` & `!jurnal`**:
    - Admin dapat melihat pembagian jelas antara *Sesi Telah Selesai (Belum Diisi)* vs *Sesi Mendatang Hari Ini (Belum Dimulai)*.
    - Asatidzah yang memeriksa jurnal pribadinya sebelum jam KBM malam dimulai mendapatkan konfirmasi bahwa seluruh sesi yang telah selesai sudah lengkap terisi, disertai daftar sesi mendatang tanpa penandaan keliru sebagai sesi tertinggal.
  - **Penyelesaian Tiket Helpdesk**: Tiket layanan `user_feedback/CMIpeNhDGc7IksdGOvsk` atas nama Ust. Bintang Wira Dharma, B.A telah diselesaikan (`status: "selesai"`).

#### Diubah (Changed)
- **Penonaktifan Sementara (Jeda) Pengingat Otomatis Jurnal KBM WhatsApp Bot (`whatsapp-bot/src/services/scheduler.ts`, `whatsapp-bot/src/handlers/command-handler.ts`, `whatsapp-bot/.env.example`)**:
  - **Environment Variable Guard (`ENABLE_JURNAL_REMINDER`)**: Pengingat jurnal KBM otomatis harian (cron 16:30 & 20:30 WIB) dinonaktifkan sementara secara default (`ENABLE_JURNAL_REMINDER=false`). Sistem dapat diaktifkan kembali sewaktu-waktu tanpa deploy ulang kode melalui konfigurasi environment variable / Doppler.
  - **Pencegahan Pengiriman di Service Scheduler**: Fungsi `runGuruJournalReminderNow` menambahkan proteksi `shouldSend = options?.sendWA !== false && (isJurnalReminderActive || options?.forceSend === true);`, memastikan pesan WhatsApp pengingat tidak dikirimkan kecuali `ENABLE_JURNAL_REMINDER === "true"` atau parameter `forceSend: true` diberikan.
  - **Pemberitahuan Status Jeda pada Perintah Admin (`!ingatkanjurnal`)**: Jika admin menjalankan perintah pengingat biasa, bot secara ramah menginformasikan bahwa sistem pengingat otomatis sedang dalam masa jeda sesuai arahan pengurus, menyarankan pengecekan via `!cekjurnal`, dan menyediakan perintah override `!ingatkanjurnal force [nama]` jika diperlukan pengiriman paksa manual.
- **Aktivasi Uji Coba Pengingat Otomatis Jurnal KBM ke WhatsApp Asatidzah (`whatsapp-bot/src/services/scheduler.ts`)**:
  - Mengaktifkan cron pengingat rekapitulasi jurnal KBM harian langsung ke nomor telepon terdaftar masing-masing asatidzah.
  - Membuka kanal konfirmasi dan penyesuaian standarisasi nama asatidzah, gelar, dan nomor kontak di database Firestore.

### [2026-11-03]
#### Ditambahkan (Added)
- **Auto-Forward Jurnal Pembelajaran KBM ke Grup WhatsApp Kelas via Sahil WhatsApp Bot (`whatsapp-bot/src/services/journal-broadcaster.ts`, `whatsapp-bot/src/services/firestore-service.ts`, `portal-sahil/src/app/api/journal/broadcast/route.ts`, `portal-sahil/src/app/dashboard/guru/akademik/page.tsx`)**:
  - **Firestore Class Groups Mapping**: Pemetaan dinamis antara WhatsApp Group JID (`@g.us`) dengan kunci kelas standar (`class_groups` collection) dengan normalisasi string cerdas (`normalizeClassKey`) untuk SMA (1-3), MTI (1-5), SD, TK, dan kelas kustom.
  - **WhatsApp Bot Group Commands**: Perintah `!linkgrup [nama_kelas]` (atau `!setgrup`), `!unlinkgrup`, dan `!listgrup` yang dapat dieksekusi oleh guru/admin langsung di dalam obrolan grup WhatsApp untuk menautkan JID grup secara instan.
  - **Format Laporan Jurnal Islami**: Template pesan WhatsApp rapi yang menyajikan rincian KBM (tanggal WIB, kelas, mapel, ustadz pengampu, materi/bab, halaman/ayat, kehadiran siswa, kendala/solusi, serta shortlink rekaman kajian YouTube/Drive).
  - **Secure Edge API Route (`/api/journal/broadcast`)**: Endpoint server Next.js dengan validasi JWT session cookie dan RBAC (`guru` & `admin`) yang meneruskan payload jurnal ke backend WhatsApp Bot Baileys.
  - **Otomasi Form & Tombol Cepat Web Guru**: Checkbox toggle `[x] Otomatis teruskan laporan jurnal ke Grup WhatsApp Kelas` (default aktif) saat asatidzah menerbitkan jurnal di menu Akademik, serta tombol aksi manual `[Kirim ke Grup WA]` pada setiap kartu jurnal dan modal detail.
- **Autonomous Dynamic Tool Calling & Multi-Domain RAG Engine (`portal-sahil/src/lib/server/ai-tools.ts`, `whatsapp-bot/src/services/ai-tools.ts`, `portal-sahil/src/app/api/chat/route.ts`, `whatsapp-bot/src/services/gemini.ts`)**:
  - Membangun 9 typed AI Tool Function Declarations terpusat untuk Gemini 2.5 Flash: `getStudentAttendance`, `getKbmSchedule`, `getAssignmentsAndQuizzes`, `getStudentExamScores`, `getBillingAndSpp`, `getInventoryStock`, `getAcademicCalendar`, `getTeacherTeachingJournals`, `getDaurohInfo`.
  - Mengimplementasikan `executeAITool` dengan penegakan RBAC di level server (`admin`, `guru`, `siswa`, `tamu`) dan targeted Firestore query tanpa scanning tabel menyeluruh.
  - Mengubah arsitektur chat AI menjadi Two-Tier: Tier 1 Autonomous Dynamic Tool Calling (Gemini 2.5 Flash) dan Tier 2 Fallback Semantic Pre-fetch Dispatcher jika kuota API mengalami lonjakan/timeout.
  - Menghilangkan ketergantungan pada pemetaan kata kunci manual (`if-else`) satu per satu: AI secara mandiri mengenali maksud pertanyaan dan memilih alat/koleksi database yang relevan.
  - Sinkronisasi dua arah otomatis antara dialog chat dengan koleksi `user_feedback` untuk penangkapan saran, permintaan pengingat berkala, dan keluhan teknis.
- **Konsolidasi Kelas Paralel/Gabungan KBM & Deduplikasi Sesi Mengajar (`whatsapp-bot/src/services/firestore-service.ts`)**:
  - Penambahan mekanisme konsolidasi kelas paralel pada `getScheduleSummaryForDay`. Kajian atau pembelajaran yang diampu guru yang sama di jam yang sama pada banyak angkatan (contoh: *Tathbiq Qira'ah Kutub* MTI 1, 2, 3, 4 pada Kamis malam) kini otomatis dirangkum menjadi satu baris: `MTI Gabungan (Angk. 1, Angk. 2, Angk. 3, Angk. 4)`.
  - Penambahan logika pengelompokan sesi paralel pada `getUnfilledJournalsForToday`: slot jadwal multi-kelas dengan slotKey, mata pelajaran, dan rentang waktu yang identik otomatis disatukan sehingga tidak lagi melipatgandakan beban target pengisian jurnal harian ustadz (dari 4 slot menjadi 1 slot sesi nyata).
  - Peningkatan fleksibilitas `isJournalClassMatch` dengan dukungan pemisahan tanda koma multi-kelas sehingga pengisian 1 jurnal KBM pada kelas gabungan otomatis memenuhi kewajiban seluruh angkatan paralel.
- **Penyelarasan Parser Jadwal Object Map pada AI Chat Web (`portal-sahil/src/app/api/chat/route.ts`)**:
  - Perbaikan fungsi `getScheduleContext` pada API chat web portal agar mendukung pembacaan `data.slots` berbasis Object Map Firestore (menggantikan asumsi array lama).
  - Penambahan filter nama pengampu cerdas (`filterTeacher`) yang otomatis mendeteksi nama ustadz dari query pengguna atau dari profil sesi guru yang sedang aktif login, sehingga asisten web menampilkan rincian jadwal KBM personal secara presisi.
- **Sinkronisasi Tab Jadwal Guru & Konsolidasi Rute Terpadu (`src/app/dashboard/guru/jadwal/page.tsx`, `guru/kaldik`, `admin/rekap-absen`, `admin/tausiyah-sma`)**:
  - Penambahan sinkronisasi `useSearchParams` pada menu Jadwal Asatidzah (`?tab=kaldik`, `?tab=direktori`, `?tab=guru`) sehingga tab dapat diakses langsung via link/URL.
  - Pengalihan otomatis (*graceful redirect*) rute warisan lama (`/dashboard/guru/kaldik` -> `/dashboard/guru/jadwal?tab=kaldik`, `/dashboard/admin/rekap-absen` -> `/dashboard/admin/data-kehadiran`, dan `/dashboard/admin/tausiyah-sma` -> `/dashboard/admin/data-kehadiran?tab=tausiyah`) untuk menyatukan alur kerja admin dan mencegah duplikasi tabel.
  - Penambahan tautan terpadu ke "Bank Materi E-Book" (`/dashboard/admin/bank-materi`) dari halaman Akademik Admin dan tautan "Arsip Nilai Lampau" (`/dashboard/admin/arsip-rapot`) dari halaman Buku Rapot Diniyyah.
- **Penyusunan Master Dokumen Arsitektur & Tabel Alur Seluruh Sistem (`docs/ARSITEKTUR_DAN_ALUR_SISTEM_PORTAL_SAHIL.md`)**:
  - Dokumentasi resmi 17 modul terintegrasi, diagram alur Mermaid KBM-to-Rapot, matriks multi-aktor RBAC, dan audit kepatuhan keamanan server untuk materi presentasi ke pimpinan Yayasan.
- **Penguncian Dimensi Viewport & Anti Layout Shift Mobile (`src/app/layout.tsx`, `src/app/globals.css`, `src/app/dashboard/layout.tsx`)**:
  - Konfigurasi `viewport` Next.js 14 dengan batasan ketat: `width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false`.
  - Pembatasan CSS global: `html, body { width: 100%; max-width: 100vw; overflow-x: hidden; position: relative; -webkit-text-size-adjust: 100%; }` untuk mencegah layout melar ke samping dan mematikan auto-resize font pada Safari/Chrome mobile.
  - Pembatasan overflow horizontal pada root dashboard container (`w-full max-w-[100vw] overflow-x-hidden`).
- **Redesain Mobile AI Chat Widget menjadi Isolated Bottom Sheet (`src/components/PortalAIChatWidget.tsx`)**:
  - Transformasi modal chat mobile dari floating fixed box menjadi Bottom Sheet Drawer (`fixed inset-0 z-[150] bg-black/60 backdrop-blur-xs flex flex-col justify-end`), dengan animasi slide-up halus (`h-[84vh] max-h-[84dvh] w-full rounded-t-3xl border-t`).
  - Penguncian background scroll (`document.body.style.overflow = "hidden"`) saat modal chat terbuka di mobile.
  - Penyesuaian ukuran font form input chat menjadi `text-base sm:text-xs` (16px pada mobile), secara permanen mengeliminasi perilaku auto-zoom iOS Safari saat pengguna menyentuh/fokus pada kotak input.
  - Pemisahan floating trigger button (`fixed z-40 right-3.5 bottom-20 md:right-6 md:bottom-6`) yang otomatis disembunyikan saat modal obrolan aktif.
- **Penyelarasan Akses Edit Profil Desktop (`src/app/dashboard/layout.tsx`)**:
  - Penambahan menu navigasi Edit Profil pada sidebar desktop sehingga sejajar dengan aksesibilitas pada navigasi mobile tanpa mengubah struktur navbar.
- **Halaman Pusat Masukan & AI Helpdesk Admin (`src/app/dashboard/admin/feedback/page.tsx` & `src/app/dashboard/layout.tsx`)**:
  - Halaman terpadu admin untuk meninjau seluruh keluhan pengguna, kendala teknis, dan saran perbaikan yang dikirim via WhatsApp Bot.
  - Bento card metrik ringkasan (Antrean Baru, Kendala/Keluhan, Saran/Ide Fitur, dan Selesai).
  - Filter interaktif berbasis kategori (*Kendala*, *Keluhan*, *Saran*, *Pertanyaan*), status (*Baru*, *Ditinjau*, *Selesai*), dan pencarian instan.
  - Tautan 1-klik hubungi pengguna kembali via WhatsApp resmi (`wa.me`) dan kontrol perubahan status laporan.
  - Terintegrasi pada navigasi bilah samping utama Admin (`MENU_ITEMS`).
- **Modul Deteksi & Pengingat Jurnal KBM Harian Asatidzah (`whatsapp-bot/src/services/firestore-service.ts`)**:
  - Fungsi `getUnfilledJournalsForToday(targetDateStr, targetDayName)` untuk mendeteksi sesi KBM yang belum terisi jurnalnya pada tanggal terkait.
  - Pengecekan otomatis kalender libur resmi (`kaldik`) agar tidak mengirimkan pengingat saat hari libur pondok.
  - Normalisasi nama kelas (`normalizeClassName`) dan nama guru (`normalizeTeacherName`, `extractOfficialTeachers`) untuk pencocokan akurat jadwal multikelas.
  - Algoritma pencocokan deterministik 1-ke-1 (`matchSlotsToJournals`) berbasis multi-pass (SlotId + Kelas, Kelas + Mata Pelajaran, dan Fallback Kelas) sehingga satu jurnal tidak dapat mengklaim lebih dari satu slot jadwal.
  - Resolusi nomor telepon WhatsApp guru langsung dari koleksi `users` (`phone`, `whatsapp`, `noHp`).
- **Targeting Pengingat Per Ustadz (`whatsapp-bot/src/services/scheduler.ts`)**:
  - Penambahan parameter `teacherFilter` pada `runGuruJournalReminderNow({ sendWA, teacherFilter })` yang memungkinkan pengiriman pengingat terarah khusus ke satu ustadz tertentu (misal: "bintang" untuk Ust. Bintang Wira Dharma).
- **Modul Pusat Bantuan AI & Pencatatan Feedback / Keluhan Pengguna (`whatsapp-bot/src/services/firestore-service.ts` & `command-handler.ts`)**:
  - Koleksi Firestore `user_feedback` untuk mencatat keluhan pengguna, kendala teknis, saran perbaikan, dan pertanyaan secara terstruktur (*senderPhone*, *senderName*, *senderRole*, *category*, *message*, *aiResponse*, *status*).
  - Klasifikasi otomatis teks pengguna (`detectFeedbackCategory`) menjadi kategori: *kendala_teknis*, *keluhan*, *saran*, atau *pertanyaan*.
  - Penyampaian jawaban solutif dan instruktif langsung oleh Gemini AI beserta konfirmasi pencatatan laporan ke sistem antrean pengembang.
  - Perintah `!keluhan [pesan]`, `!saran [pesan]`, `!lapor [pesan]`, dan perintah khusus admin `!rekapkeluhan` untuk meninjau masukan pengguna terbaru langsung dari WhatsApp.
- **Endpoint Web Trigger & Pemantauan (`whatsapp-bot/src/index.ts`)**:
  - Endpoint `GET /test-reminder?teacher=...` untuk memicu tes pengiriman pengingat jurnal guru melalui browser.
  - Endpoint `GET /feedback-list` untuk memantau daftar feedback/keluhan pengguna via JSON.
- **Scheduler Cron Otomatis 24 Jam (`whatsapp-bot/src/services/scheduler.ts`)**:
  - Penjadwalan cron harian otomatis setiap Senin–Jumat pukul 16:30 WIB (ba'da Ashar) dan 20:30 WIB (ba'da Isya) melalui `CRON_JURNAL_REMINDER`.
  - Proteksi anti-spam rate-limit WhatsApp (jeda acak 3.5–5.5 detik antar ustadz).
- **Perintah Interaktif Bot Guru & Admin (`whatsapp-bot/src/handlers/command-handler.ts`)**:
  - Perintah `!jurnal` untuk pengecekan mandiri status kelengkapan jurnal harian oleh Asatidzah.
  - Perintah `!cekjurnal [nama]` bagi Admin untuk memantau rekap sesi KBM yang belum tercatat (seluruh guru atau spesifik per nama).
  - Perintah `!ingatkanjurnal [nama]` bagi Admin untuk memicu pengiriman notifikasi pengingat WhatsApp secara instan (seluruh guru atau spesifik per nama).

#### Diperbaiki (Fixed)
- **Eliminasi Infinite Spinner & Stabilisasi Pembuatan QR Code WhatsApp Bot (`whatsapp-bot/src/services/whatsapp.ts`, `session-store.ts`, `index.ts`)**:
  - Menyelesaikan akar masalah layar dashboard web `https://sahil-wa-bot.onrender.com` yang terus memutar *"Menyiapkan QR Code WhatsApp..."* dengan status `CLOSED`.
  - Akar masalah: Pemulihan file sesi lama (`creds.json`) dari Firestore yang belum terdaftar (`registered: false`) namun memiliki sisa ID parsial (`me`), menyebabkan Baileys mengira perangkat telah tertaut dan menolak menghasilkan QR Code baru dari WhatsApp.
  - Penambahan proteksi ketat pada `restoreSessionFromFirestore` & `backupSessionToFirestore`: Firestore hanya diperbolehkan menyimpan dan memulihkan sesi yang telah berstatus `registered === true`. Sesi setengah jadi atau kadaluwarsa otomatis ditolak.
  - Penambahan auto-purge direktori sesi lokal saat terjadi penutupan koneksi 401 (`DisconnectReason.loggedOut`) atau saat bot belum terdaftar, sehingga Baileys selalu memulai dalam keadaan bersih dan segera memicu penerimaan QR Code segar.
  - Penambahan endpoint web `/reset` dan tombol antarmuka *"QR Macet? Klik Reset & Minta QR Baru"* yang memungkinkan admin melakukan reset total sesi hanya dengan satu klik dari peramban.
- **Perbaikan Kontras Warna Mode Gelap (Dark Mode) AI Chat Widget (`src/components/PortalAIChatWidget.tsx`)**:
  - Memperbaiki kotak pesan AI yang sebelumnya menggunakan warna `bg-slate-850` (yang menghasilkan latar belakang putih/terang tidak disengaja di dark mode) menjadi `bg-slate-800` terstandarisasi dengan kontras teks tajam dan konsisten.
- **Pencegahan Janji Palsu (Anti-PHP) Fitur Otomasi Pengingat AI (`src/lib/server/ai-tools.ts`, `whatsapp-bot/src/services/gemini.ts`)**:
  - Menanamkan instruksi pembatas (*guardrail*) pada prompt AI agar tidak memberikan janji otomatisasi berkala mandiri jika fitur belum memiliki scheduler aktif di backend.
  - AI secara otomatis menerbitkan tiket permintaan pengingat berkala ke koleksi Firestore `user_feedback` dengan kategori `permintaan_pengingat` untuk ditindaklanjuti admin.
- **Penjadwalan Pengingat Evaluasi MTI 1 Ust. Uwais Dzubyan (`whatsapp-bot/src/services/scheduler.ts`)**:
  - Mengaktifkan cron job terjadwal otomatis setiap hari Jumat pukul 08:30 WIB (`30 8 * * 5`) untuk mengingatkan Ust. Uwais Dzubyan, Lc. dalam menyusun soal evaluasi pekanan kelas MTI 1 di Portal Sahil.

### [2026-11-16]
#### Diperbaiki (Fixed)
- **Eliminasi Kebocoran Jurnal Lintas Jenjang pada Ringkasan KBM Mingguan (`src/components/AdminWeeklyJournalWhatsAppShare.tsx`, `src/lib/constants.ts`)**:
  - **Akar Masalah**: Penggunaan alias kelas heuristik `getEquivalentClasses()` untuk SMA Kelas 3 mencantumkan `"Angkatan 3 (Kelas 9)"`. Saat dinormalisasi melalui `normalizeClassName()`, string tersebut otomatis terpetakan menjadi `"MTI - Angkatan 3"`, sehingga seluruh jurnal dari kelas MTI Angkatan 3 (seperti *Aqidah 04 / Kasyfu Syubhat*, *Tafsir Al-Humazah wa Qishar Mufashal*, dan *Tathbiq Qira'ah Kutub*) bocor masuk ke ringkasan SMA Kelas 3.
  - **Solusi Sesuai AGENTS.md Rule 6**: Mengganti string matching heuristik dengan **ID Terstruktur Baku (`getClassId`)** dan isolasi ketat antar jenjang (`selectedCategory === "SMA"` tidak akan pernah mencocokkan dokumen MTI, begitu pula sebaliknya).
  - Menghapus entri alias rancu `"Angkatan 1 (Kelas 7)"`, `"Angkatan 2 (Kelas 8)"`, dan `"Angkatan 3 (Kelas 9)"` dari daftar ekuivalen SMA di `constants.ts`.

#### Dioptimalkan & Desain Ulang UI (UI Redesign & Compact Layout)
- **Desain Ulang Kotak Tindakan & Pengajuan Admin Jadi Slider Horizontal 1-Baris (`src/components/AdminActionCenterWidget.tsx`)**:
  - Mengubah layout grid vertikal multi-baris (yang sebelumnya memakan banyak tempat hingga belasan baris kartu) menjadi **1 baris horizontal kompak (*single-row horizontal carousel*)**.
  - Menyediakan navigasi tombol geser panah kiri/kanan (`<` dan `>`) pada toolbar filter dengan deteksi scroll dinamis (`canScrollLeft`, `canScrollRight`).
  - Mendukung gestur sentuh / *swipe horizontal* alami di layar HP/tablet dengan CSS `snap-x snap-mandatory` dan lebar kartu adaptif (`280px` s/d `350px`).
  - Menyematkan kartu indikator *"Buka Layar Penuh"* di ujung slider untuk akses instan ke seluruh daftar tugas di `/dashboard/admin/notifikasi` tanpa mengotori halaman beranda admin.

### [2026-11-15]
#### Ditambahkan (Added)
- **Komponen Generator Ringkasan Jurnal KBM Mingguan Siap Share (`src/components/AdminWeeklyJournalWhatsAppShare.tsx`)**:
  - Menyediakan generator ringkasan KBM mingguan otomatis (Senin s/d Jumat) khusus untuk jenjang **SMA** (`SMA Kelas 1`, `SMA Kelas 2`, `SMA Kelas 3`) dan **MTI** (`MTI - Angkatan 1`, `MTI - Angkatan 2`, dst.).
  - Otomatis merangkum seluruh catatan mengajar dari koleksi Firestore `daily_progress` dalam rentang pekan kalender KBM WIB (`getWIBWeekInfo`).
  - Mengelompokkan materi secara otomatis per mata pelajaran, nama asatidzah pengampu, topik/bab pembahasan, dan rujukan halaman/ayat kitab.
  - Memformat draf pesan WhatsApp yang ringkas, padat, to-the-point, dan bebas basa-basi sesuai instruksi pimpinan ma'had.
  - Dilengkapi fitur interaktif:
    - Navigasi pekan KBM (`< Pekan Lalu`, `Pekan Depan >`, dan `Pekan Ini`).
    - Tab Switcher Jenjang (SMA vs MTI) dan selector chip kelas.
    - Editable Textarea untuk modifikasi catatan khusus wali kelas/admin sebelum dibagikan.
    - Tombol aksi 1-klik: *Salin Ringkasan WA* (dengan feedback status tersalin) dan *Bagikan ke WhatsApp* (`wa.me/?text=...`).
    - Tracking checklist kelas yang sudah di-share dalam sesi admin aktif.
- **Integrasi di Tab Jurnal Mengajar Admin (`src/app/dashboard/admin/arsip-pembelajaran/page.tsx`)**:
  - Menyematkan komponen `AdminWeeklyJournalWhatsAppShare` di bagian paling atas tab *Jurnal KBM* (`activeTab === "jurnal"`) sebagai SOP resmi pembagian laporan KBM setiap Jumat sore.

#### Diperbaiki & Dioptimalkan (Fixed & Optimized)
- **Pemulihan Tipografi Modern Sans-serif & Pencegahan Fallback Serif (`src/app/layout.tsx`, `src/app/globals.css`, `tailwind.config.ts`)**:
  - Menyematkan variabel CSS font Google (`--font-noto-sans`, `--font-noto-arabic`) langsung ke root elemen `<html className="...">` serta menerapkan kelas langsung `notoSans.className` ke `<body>`.
  - Menambahkan konfigurasi `display: "swap"` eksplisit pada `Noto_Sans` dan `Noto_Sans_Arabic` untuk eliminasi FOIT (Flash of Invisible Text) dan kestabilan hashing font server-client.
  - Memperkaya fallback font stack di `tailwind.config.ts` dan `src/app/globals.css` dengan system font sans-serif modern (`ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`) agar saat web font belum tuntas dimuat atau terhalang koneksi, tampilan tidak pernah jatuh (*fallback*) ke font serif / Times New Roman.
- **Mitigasi Rate Limit AI Studio & Rotasi Model Gemini (`src/app/actions/ikhtibar-actions.ts`, `src/app/api/chat/route.ts`, `src/app/api/tts/route.ts`)**:
  - Mengalihkan prioritas utama model ujian lisan bahasa Arab (*Ikhtibar Lisan*) dan AI Chat dari `gemini-2.5-flash` (limit ketat 5 RPM) ke **`gemini-3.5-flash-lite`** (kuota **15 RPM**, 3x lebih lega) dengan rantai fallback otomatis multi-model (`gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-3.8-flash`, `gemini-3-flash`, `gemini-2.5-flash`).
  - Menambahkan multi-model TTS fallback dan *in-memory cooldown* 60 detik pada rute `/api/tts` sehingga jika kuota audio Google AI Studio (3 RPM) tercapai, sistem secara cerdas langsung mengalihkan audio santri ke Microsoft Edge Neural TTS (`ar-SA-HamedNeural`) tanpa menimbulkan status error 429 atau kuota habis.

### [2026-11-10]
#### Ditambahkan (Added)
- **Fitur Pematian Reminder Terlambat & Konfirmasi Maju Tausiyah SMA oleh Admin (`src/app/actions/tausiyah-actions.ts`)**:
  - Menambahkan Server Action aman `toggleTausiyahReminderAction` dengan skema validasi Zod `toggleReminderSchema`.
  - Memungkinkan Admin mematikan pengingat keterlambatan (`reminderDismissed: true`, `status: "completed"`) bagi santri SMA yang telah maju kultum/tausiyah di Masjid Baitul Muhsinin, baik yang sudah terjadwal maupun yang maju langsung.
  - Menyimpan metadata penuntasan: `completedAt` (timestamp), `scheduledDate` (tanggal maju), `notes` (catatan evaluasi admin), dan `reminderDismissedBy` (identitas admin).
  - Menyediakan fungsionalitas pengaktifan kembali (*re-enable/undo*) jika reminder perlu diaktifkan lagi sewaktu-waktu.
- **Pembaruan Evaluasi Status Kedisiplinan SMA (`src/lib/utils/sma-discipline.ts` & `src/types/index.ts`)**:
  - Penambahan level status kedisiplinan baru `"completed"` pada interface `SMALateDisciplineStatus` dan field `reminderDismissed` pada `TausiyahAssignment`.
  - Fungsi `evaluateSMALateStatus(lateCount, reminderDismissed)` kini menghasilkan status apresiatif berbadge hijau emerald *"Sudah Maju Tausiyah (Tuntas)"* dan pesan damai bahwa pengingat telah dinonaktifkan oleh Admin, menghilangkan seluruh warna merah darurat.
- **Pembaruan Widget Kedisiplinan Portal Santri (`src/components/SMADisciplineWidget.tsx`)**:
  - Jika santri telah ditandai tuntas oleh Admin (`reminderDismissed: true`), banner darurat merah berdenyut seketika dinonaktifkan di seluruh rute santri (`/dashboard`, `/dashboard/siswa/absen`, `/dashboard/siswa/jadwal`, `/dashboard/siswa/akademik`).
  - Menampilkan kartu hijau emerald apresiasi *"Tugas Tausiyah Tuntas ✓"* dengan ucapan *Baarakallahu fiik*.
- **Pusat Kendali Reminder Tausiyah Admin (`src/components/AdminTausiyahManager.tsx`)**:
  - Tombol aksi utama *"🔕 Matikan Reminder (Sudah Maju)"* dengan modal dialog konfirmasi input tanggal tampil dan catatan admin.
  - Tombol *"🔔 Aktifkan Lagi"* jika admin membutuhkan pembatalan status.
  - Filter status baru: *"🔔 Reminder Aktif (Belum Maju)"* dan *"🔕 Sudah Maju (Reminder Mati)"*.
  - KPI Card 5 memuat counter rincian *"Reminder Aktif"* vs *"Dimatikan"*.
- **Sinkronisasi Banner Alert Admin (`src/components/AdminSMADisciplineAlert.tsx`)**:
  - Banner peringatan di dashboard admin kini menghitung santri yang remindernya masih aktif (`activeReminderCount`). Jika seluruh santri yang terlambat sudah maju tausiyah, banner darurat otomatis tersembunyi.

### [2026-11-02]
#### Ditambahkan (Added)
- **Komponen Tombol Mengambang (Floating Action Button) WhatsApp Bot 24 Jam (`src/components/WhatsAppBotFloatingButton.tsx`)**:
  - Tombol aksi mengambang berdesain modern dengan gradasi hijau WhatsApp, badge `24h`, dan indikator live pulse online.
  - Terpasang rapi di seluruh halaman Dashboard (`src/app/dashboard/layout.tsx`) dan Halaman Login / Landing Page (`src/app/page.tsx`).
  - Dilengkapi popover bantuan interaktif di desktop dan penempatan ergonomis di mobile (`bottom-20 right-4`) yang berada aman di atas bottom navigation bar tanpa tumpang tindih.
  - Membuka obrolan WhatsApp resmi bot Sahil dengan salam pembuka otomatis via `https://wa.me/...`.
- **Komponen Pintasan Cepat Jurnal Materi Kasyfu Syubhat (`src/components/syllabus/KasyfuSyubhatJournalShortcut.tsx`)**:
  - Komponen interaktif dedicated untuk pencatatan jurnal KBM kitab *Kasyfu Asy-Syubuhat* (21 Sesi Silabus, Al-Imam Muhammad bin Abdul Wahhab).
  - Dilengkapi fitur pendeteksi cerdas sesi berikutnya (*Next Untaught Session Recommendation*) yang otomatis membaca riwayat jurnal ustadz untuk mengarahkan ke pertemuan selanjutnya dengan 1 tombol *"Isi Instan Sesi Ini"*.
  - Menampilkan progress bar penyelesaian silabus (misal: 4/21 Sesi Tercatat, 19%), pencarian materi instan (keyword judul, nomor pertemuan, ayat/halaman, atau sub-topik), dan filter status (Semua / Belum / Sudah).
  - Grid interaktif 21 sesi pertemuan dengan status visual (*Tercatat*, *Berikutnya*, *Belum*) yang mengotomatiskan pengisian:
    - Judul Materi / Bab Pembahasan (`Pertemuan X: [Judul]`)
    - Halaman Rujukan Kitab (`Hal. 583–665`)
    - Catatan KBM & Rincian Sub-Topik Pembahasan
    - Nomor Pertemuan (`meetingNo`) & Integrasi ID Silabus
- **Integrasi Tombol Pintasan Jurnal Kasyfu Syubhat di Menu Guru (`src/app/dashboard/guru/akademik/page.tsx` & `src/components/GuruDashboardView.tsx`)**:
  - Menyematkan tombol aksi cepat *"⚡ Jurnal Kasyfu Syubhat"* di header utama Akademik Guru untuk akses 1-klik tanpa melalui navigasi berbelit.
  - Menyematkan chip pintasan *"⚡ Kasyfu Syubhat (21 Sesi)"* pada baris jadwal cepat di modal formulir jurnal guru.
  - Menampilkan panel interaktif silabus secara otomatis saat mata pelajaran yang dipilih adalah *Aqidah 04 / Kasyfu Syubhat*, serta memberikan prompt saran buka pintasan saat guru membuka form jurnal mapel lain.

- **Filter Jurnal KBM Bulanan Fleksibel Guru (`src/app/dashboard/guru/akademik/page.tsx`)**:
  - Menggantikan batasan filter kaku ("Bulan Ini / Minggu Ini") dengan dropdown bulan dinamis yang otomatis merangkum bulan-bulan aktif semester berjalan (November 2026, Oktober 2026, September 2026, dst.) dan seluruh bulan riwayat jurnal di Firestore.
  - Opsi pemilihan bulan kustom menggunakan date picker kalender (`<input type="month">`) untuk fleksibilitas pengecekan tahun dan bulan apa pun.
  - Badge indikator visual bulan aktif beserta tombol *Reset Filter* 1-klik untuk memudahkan guru kembali ke tampilan default.
  - Dukungan deep-linking via URL query parameter `?period=...` untuk navigasi langsung dari modul lain.
- **Filter Bulan KBM & Ekspor Excel di Arsip Pembelajaran Admin (`src/app/dashboard/admin/arsip-pembelajaran/page.tsx`)**:
  - Menambahkan dropdown "Bulan KBM" pada toolbar 6-kolom (Jenjang, Kelas, Asatidzah, Bulan KBM, Tanggal Spesifik, Cari Materi).
  - Ekspor laporan Excel kini secara otomatis menyaring data jurnal sesuai bulan yang dipilih sehingga arsip per bulan dapat diunduh terpisah.
- **Monitoring Kepatuhan Jurnal Bulanan di Beranda Admin (`src/components/AdminLiveCharts.tsx`)**:
  - Mengubah tab monitoring jurnal dari "Bulan Ini" kaku menjadi "Bulanan" dinamis dengan sub-bar navigasi: *Bulan Ini*, *Bulan Lalu*, dan pemilih bulan kustom semester berjalan.
  - Perhitungan otomatis kepatuhan asatidzah dan deteksi sesi KBM yang belum terisi jurnal untuk bulan apa pun yang dipilih (dari tanggal 1 hingga akhir bulan terkait).
- **Utilitas Standarisasi Format Bulan Indonesia (`src/lib/utils/date.ts`)**:
  - Menambahkan helper `formatIndonesianMonthYear()` yang aman mengonversi string `YYYY-MM`, `YYYY-MM-DD`, atau Date object ke format bahasa Indonesia baku (misal: "November 2026", "Oktober 2026") dalam zona waktu Asia/Jakarta (WIB).
- **Modul Server Daemon WhatsApp Bot Otonom 24 Jam (`whatsapp-bot/`)**:
  - Arsitektur mandiri berbasis Node.js TypeScript (`@whiskeysockets/baileys` v6) siap di-deploy 24/7 di VPS (Oracle Cloud Always Free / PM2 / Docker).
  - Autentikasi multi-device dengan QR terminal atau Pairing Code dan auto-reconnect saat jaringan drop.
  - Sesi tersimpan persisten di direktori `./session` tanpa perlu scan ulang setelah restart.
- **Simulasi Perilaku Manusiawi & Anti-Ban WhatsApp (`src/handlers/command-handler.ts` & `src/services/whatsapp.ts`)**:
  - State presence `composing` ("Sedang mengetik...") aktif sebelum bot mengirim pesan.
  - Jitter delay acak 1.5–3.5 detik untuk balasan chat dan 2.5–4.5 detik untuk pengiriman broadcast agar aktivitas bot tidak terdeteksi sebagai robot spam oleh server WhatsApp.
- **Sistem Perizinan & Sakit Berjenjang Berbasis Peran (`src/handlers/command-handler.ts`)**:
  - **Santri SMA**: Mencegah izin asal-asalan. Saat mengajukan izin sakit (`!sakit`), bot menahan pengajuan dan meminta santri mengirimkan foto Surat Dokter atau Surat Tertulis Orang Tua. Begitu foto/media dilampirkan, bot otomatis memverifikasi dan mencatat status `sakit` di database Firestore.
  - **Santri MTI**: Perizinan (`!izin` / `!sakit`) langsung disetujui otomatis tanpa syarat rumit, dan bot seketika mengirimkan link jurnal rekaman kajian (`/dashboard/siswa/jurnal`) agar santri dapat menyimak rekaman materi.
  - **Asatidzah**: Perizinan asatidzah langsung disetujui dan dicatat ke koleksi `teacher_leave_requests` disertai doa kesembuhan / kemudahan urusan.
- **Integrasi Gemini 2.5 Flash RAG dengan Firestore (`src/services/gemini.ts` & `src/services/firestore-service.ts`)**:
  - Mengatasi migrasi model v1beta dari `gemini-1.5-flash` ke `gemini-2.5-flash` dengan rantai fallback cerdas (`gemini-flash-latest`, `gemini-2.5-flash-lite`, `gemini-pro-latest`).
  - Menjawab pertanyaan jadwal santri/guru dalam bahasa natural dengan menarik data resmi Firestore `schedules` secara real-time.
- **Cron Job Otomatis Tausiyah Kedisiplinan SMA (`src/services/scheduler.ts`)**:
  - Penjadwalan cron 24 jam setiap Senin–Jumat pukul 07:35 WIB untuk mendeteksi santri SMA yang telah terlambat $\ge 3\times$ dan mengirimkan pesan tugas tausiyah ringkas.

#### Diperbaiki (Fixed)
- **Targeted Batch Query Rekap Nilai & Pengumpulan Tugas (`src/app/dashboard/guru/akademik/page.tsx` & `src/components/GuruDashboardView.tsx`)**:
  - Menghilangkan query `limit(300)` yang memotong dokumen `student_answers` di database global sehingga kuis yang memiliki ID berawalan abjad 'u' ke atas (termasuk tugas SMA Kelas 2) tidak lagi terpotong.
  - Menerapkan *targeted chunked in-query* (`where("assignmentId", "in", chunk)`) dalam kelompok maksimal 30 ID tugas ustadz, 100% akurat tanpa scan database berlebih (mematuhi aturan AGENTS.md rule 4).
  - Mengoptimalkan modal *"Rincian & Nilai"* agar tidak lagi mengunduh seluruh koleksi jawaban siswa, melainkan secara spesifik mengambil dokumen jawaban dari penugasan terkait saja.

### [2026-11-01]
#### Ditambahkan (Added)
- **Asisten Cerdas Web Portal AI Chat Bot 24 Jam (`src/components/PortalAIChatWidget.tsx` & `src/app/api/chat/route.ts`)**:
  - Menyediakan widget obrolan interaktif (Interactive Chat Drawer) langsung di dalam peramban web portal dengan dukungan Google Gemini AI 2.5 Flash.
  - Endpoint API aman berbasis Edge/Serverless (`/api/chat`) dengan verifikasi JWT cookie (`AUTH_COOKIE_NAME`) untuk mengotentikasi pengguna dan menginjeksi konteks identitas (nama, role, kelas).
  - Integrasi pencarian jadwal dinamis dari Firestore (`schedules`) untuk merespon pertanyaan jadwal KBM harian secara presisi.
  - Mengintegrasikan tombol pintas cerdas (*Quick Prompt Chips*), riwayat sesi chat, animasi mengetik, format teks kaya (Markdown bold/links), tombol minimize/reset, serta pintasan langsung ke WhatsApp resmi.
  - Penempatan ergonomis (`bottom-20 right-4` di mobile, `bottom-6 right-6` di desktop) yang dipastikan tidak menghalangi navigation bottom bar pada layar ponsel.
- **Tombol Salin Pesan & Hubungi WhatsApp Konsekuensi Tausiyah (`src/components/AdminTausiyahManager.tsx`)**:
  - Tombol aksi *"Salin Pesan"* dengan status umpan balik instan (*"Tersalin!"*) untuk menyalin pesan pemberitahuan ke clipboard.
  - Tombol aksi *"Hubungi WA"* berwarna hijau khas WhatsApp dengan launcher direct link `https://wa.me/<cleanPhone>?text=<encodedMessage>`.
  - Generator pesan otomatis `generateTausiyahWAMessage()` dengan redaksi ringkas, padat, dan to the point (tanpa kalimat berbunga-bunga/bertele-tele).
  - Dukungan pesan untuk santri dengan tugas terjadwal (hari/tanggal, waktu sesi, tempat, materi, dan durasi 7-10 menit).
  - Dukungan pesan untuk santri berstatus *Perlu Jadwal* (konfirmasi jadwal segera ke pembina kesantrian).
  - Dukungan pesan persuasif peringatan dini untuk santri dalam pemantauan (1 atau 2 kali terlambat, sisa kuota sebelum penugasan).
- **Proyeksi Data Kontak Santri (`src/app/actions/tausiyah-actions.ts` & `src/types/index.ts`)**:
  - Penambahan field `phone` dan `parentPhone` pada interface `SMALateDisciplineStatus`.
  - Query pemetaan nomor telepon santri (`student.phone || student.whatsapp || student.noHp`) dari koleksi Firestore `users`.
- **Modal Input & Penyimpanan Cepat Nomor WhatsApp Santri**:
  - Dialog prompt nomor WhatsApp apabila data kontak santri belum tersimpan di Firestore.
  - Menyimpan nomor secara server-side ke dokumen user via `updateUserPhoneAction` lalu seketika membuka obrolan WhatsApp.
  - Pembaruan state in-memory secara real-time tanpa perlu me-reload seluruh halaman.
- **Aksi Cepat di Modal Penjadwalan Tausiyah**:
  - Tombol *"Salin Pesan WA"* dan *"Hubungi WA"* disematkan di footer modal form penjadwalan agar admin dapat langsung meneruskan jadwal ke santri begitu selesai mengisi form.

### [2026-10-30]
#### Ditambahkan (Added)
- **Modul Utilitas Parser Deterministic (`src/lib/utils/quiz-parser.ts`)**:
  - Algoritma ekstraksi otomatis butir soal dari teks/Notepad tanpa memanggil API AI.
  - Mendukung ekstraksi nomor soal latin (`1.`, `1)`, `No. 1`) dan nomor Arab (`١.`, `٢.`).
  - Mendukung pilihan ganda Latin (`A.`, `B.`, `C.`, `D.`) dan pilihan Arab (`أ.`, `ب.`, `ج.`, `د.`).
  - Mendukung deteksi kunci jawaban dari baris `Kunci: X`, `Jawaban: X`, maupun tanda bintang `*A.`.
  - Mendukung soal Benar/Salah (`Kunci: Benar` / `Kunci: Salah`) dan Isian Singkat.
- **Tiga Tab Mode Pembuatan Soal di Dashboard Guru (`src/app/dashboard/guru/akademik/page.tsx`)**:
  - `📥 Impor Naskah (.txt / Copas)`: 100% deterministik, 0 detik, tanpa AI halusinasi.
  - `📚 Dari Kitab Kurikulum`: Pembuatan soal baru otomatis berbasis AI dari buku kurikulum.
  - `✨ Dari Rangkuman Materi`: Pembuatan soal baru dari artikel teks/rangkuman kajian.
- **Smart Exam Detection Banner**: Mendeteksi jika ustadz keliru mengunggah naskah soal jadi ke mode materi bacaan, dan menawarkan tombol 1-klik untuk langsung mengimpor tanpa diacak AI.

#### Diperbaiki (Fixed)
- **Navigasi Bawah 5 Menu Penuh Mobile (`src/app/dashboard/layout.tsx`)**:
  - Mengubah ambang batas bottom navigation dari `<= 4` menjadi `<= 5` sehingga seluruh 5 menu utama ustadz (*Beranda, Akademik, Jadwal, Presensi Guru, Buku Rapot*) langsung tampil utuh di layar HP tanpa tombol *"Lainnya"*.
  - Menghilangkan redundansi tombol *Edit Profil* di menu sheet bawah karena sudah tersedia secara baku pada avatar header atas.
  - Merapikan urutan navigasi ustadz menjadi alur ergonomis: Beranda ➡️ Akademik ➡️ Jadwal ➡️ Presensi ➡️ Rapot.
- **Horizontal Sliding Navigation Menu Guru (`src/app/dashboard/guru/akademik/page.tsx`)**:
  - Mengubah susunan 5 kartu navigasi metrik akademik (Jurnal KBM, Silabus Mapel, Tugas & Ujian, Sesi Hari Ini, Bank Soal AI) dari sebelumnya grid 2-kolom yang boros baris vertikal menjadi *horizontal sliding carousel* bersnap-scroll di mobile/tablet (`lg:hidden`).
  - Menghemat tinggi tampilan mobile dari ~380px menjadi hanya ~105px (hemat ~280px vertikal).
  - Menambahkan kontrol navigasi tombol geser cepat `<` dan `>` serta auto-centering kartu saat diklik.
  - Mempertahankan grid 5 kolom presisi pada layar desktop (`lg:grid lg:grid-cols-5`).
- **Mobile Stacking Bento Dashboard Admin (`src/components/AdminLiveCharts.tsx`)**:
  - Mengubah susunan 3 kartu bento (Presensi, Kas SPP, Asatidzah) menjadi Segmented Tab Switcher di mobile view (`lg:hidden`).
  - Memangkas tinggi scroll layar HP dari ~700px menjadi ~250px sehingga widget Jurnal Harian langsung terlihat.
- **Penanganan Text & Badge Overlapping**:
  - Mencegah badge *"8 Ustadz Belum Mengisi"* bertabrakan dengan tombol filter waktu pada resolusi layar laptop/tablet.
  - Memperbaiki judul *"Tren Kedisiplinan"* di mobile agar tidak terpotong elipsis (`...`).
  - Menambahkan jarak (`gap-2`) antara label Pending dan Goal pada kartu Kas Masuk SPP.
- **Direct Editable WhatsApp Bubble**:
  - Mengubah pratinjau pesan WhatsApp pada `AdminScheduleWhatsAppShare.tsx` dan `AdminAssignmentWhatsAppShare.tsx` menjadi `<textarea>` yang dapat langsung diketik dan diedit.
  - Menghapus kolom input catatan terpisah yang sebelumnya memboroskan ruang kolom.
  - Menambahkan tombol *"Reset Draf"* untuk mengembalikan teks ke template standar otomatis.

---

### [2026-10-28]
#### Ditambahkan (Added)
- **WhatsApp Reminder Generator untuk Jadwal KBM & Tugas Santri**:
  - Pembuatan draf pesan WhatsApp terjadwal per kelas dengan format baku Sahil.
  - Integrasi link absensi santri dan pengumpulan tugas.
  - Tombol aksi cepat: *Salin Teks* dan *Bagikan Langsung ke WhatsApp*.
