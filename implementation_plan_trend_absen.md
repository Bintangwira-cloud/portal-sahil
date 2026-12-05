# Implementasi Opsi Tampilan Ketidakhadiran (Trend Chart)

Saat ini, sistem sudah menampilkan total agregat absensi (Hadir, Terlambat, Sakit, Izin, Alpa) dalam bentuk *Pie Chart* dan Kartu Statistik. Untuk menjawab kebutuhan melihat tren "per hari", "per minggu", dan "per bulan", saya mengusulkan penambahan **Grafik Tren (Bar Chart/Line Chart)**.

## Usulan Perubahan UI

Saya akan menambahkan sebuah bagian baru bernama **Tren Ketidakhadiran** tepat di bawah Kartu Statistik saat ini. Bagian ini akan memiliki *toggle* (tombol pilihan) untuk mengubah pengelompokan data:

1. **Harian (Per Hari):**
   - Sumbu X: Tanggal (1, 2, 3, ..., 31) dalam bulan yang dipilih.
   - Sumbu Y: Jumlah santri yang Alpa, Sakit, dan Izin pada tanggal tersebut.
   - *Manfaat:* Anda bisa melihat grafik naik turunnya jumlah ketidakhadiran setiap harinya.

2. **Mingguan (Per Minggu):**
   - Sumbu X: Minggu 1, Minggu 2, Minggu 3, Minggu 4 dalam bulan tersebut.
   - Sumbu Y: Total ketidakhadiran yang digabungkan selama satu minggu.
   - *Manfaat:* Membantu mengevaluasi minggu mana yang tingkat ketidakhadirannya paling tinggi.

3. **Bulanan (Per Bulan):**
   - *Catatan Penting:* Saat ini halaman Rekap Absen hanya memuat (fetch) data untuk **satu bulan spesifik** (berdasarkan dropdown bulan di pojok kanan atas) agar website tidak lambat. 
   - Untuk bisa menampilkan grafik "Per Bulan" (Januari s.d. Desember), kita perlu mengambil data selama 1 tahun penuh. Ini bisa membuat *loading* halaman sedikit lebih lama.
   
## Pertanyaan Terbuka / Open Questions

> [!IMPORTANT]
> **Bagaimana Anda ingin menangani grafik "Per Bulan"?**
> - **Opsi A:** Tampilkan saja grafik **Harian** dan **Mingguan** untuk bulan yang sedang dipilih saat ini. (Lebih cepat dan ringan).
> - **Opsi B:** Saya buatkan opsi **Bulanan** (grafik 12 bulan), namun sistem akan secara otomatis memuat data selama 1 tahun penuh saat tombol "Bulanan" diklik.

Silakan pilih Opsi A atau Opsi B, dan beri tahu saya jika ada tambahan lain, setelah itu saya akan langsung membuatkan grafiknya!
