# 🎨 Standar Baku UI/UX & Soft-UI Hybrid (`UI_STANDARDS.md`)
**Portal Belajar Sahil**

Dokumen ini menetapkan aturan baku tampilan antarmuka agar seluruh halaman Admin, Guru, dan Santri terlihat seragam, rapi, dan konsisten di **Light Mode** maupun **Dark Mode**.

---

## 1. Proporsi Warna (Color Scheme & Palette)
- **85–90% Netral (Dominan Putih/Terang di Light Mode, Slate Gelap di Dark Mode):**
  - Canvas utama: `bg-m3-background` (`#EDF1F6` light / `#0A111A` dark)
  - Kartu, tabel, dan modal: `bg-m3-surface` (`#F6F8FC` light / `#0F1722` dark)
  - Kontainer dalam, header tabel, dan tab non-aktif: `bg-m3-surfaceLow` (`#EBF0F5` light / `#131D2B` dark)
  - Garis batas lembut: `border-m3-outline`
  - Teks utama & sekunder: `text-m3-onSurface` & `text-m3-onSurfaceVariant`
- **5–10% Warna Brand Utama (`mti-navy` `#07364B`):**
  - Dikhususkan untuk tombol aksi primer (*CTA* seperti **Cetak (Ctrl+P)**, **Simpan Perubahan**) dan avatar inisial/indikator aktif, **bukan** sebagai latar header tabel atau banner besar.
- **≤ 5% Warna Aksen Semantik:**
  - Sukses / Hadir / Terbit: `m3-secondary` / `m3-secondaryContainer`
  - Peringatan / Draf / Diedit Manual: `m3-tertiary` / `m3-tertiaryContainer`
  - Error / Hapus: `m3-error` / `m3-errorContainer`

---

## 2. Susunan Stack Halaman (Standard Page Stack)
Setiap halaman modul dashboard mengikuti urutan vertikal `space-y-6` yang seragam:
1. **Navigasi Modul / Switcher** (jika ada, memakai `SlidingSegmentedTabs` atau pill switcher putih Soft-UI)
2. **Header Halaman:** Kartu putih Soft-UI (`bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1`) dengan pill kategori + judul di kiri, dan tombol aksi utama di kanan.
3. **Strip Ringkasan KPI:** Grid kartu metrik putih Soft-UI (`rounded-2xl p-4 border border-m3-outline shadow-m3-1`).
4. **Bar Filter & Pencarian:** Kartu putih Soft-UI (`rounded-2xl p-4 border border-m3-outline shadow-m3-1`) dengan input/select `min-h-[42px] rounded-xl`.
5. **Konten Utama / Tabel Data:** Kartu putih Soft-UI (`bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden`) dengan:
   - `<thead>`: `bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold border-b border-m3-outline`
   - Daftar mobile (`lg:hidden divide-y divide-m3-outline`) untuk layar kecil.
   - Tombol aksi baris: `min-w-[40px] min-h-[40px] rounded-xl` (Edit: `bg-m3-tertiaryContainer`, Cetak/Primary: `bg-mti-navy text-white`, Sekunder: `bg-m3-surfaceLow border border-m3-outline`).

---

## 3. Floating Modal & Drawer
- **Backdrop wajib blur Soft-UI (bukan dim hitam pekat):**
  `fixed inset-0 z-[60] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4`
- **Shell Modal:**
  `bg-m3-surface w-full max-w-4xl max-h-[94vh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden`
- **Header Modal:**
  `px-6 py-3.5 border-b border-m3-outline bg-m3-surfaceLow text-m3-onSurface` (seragam putih Soft-UI di semua modal).

---

## 4. Animasi, Efek & Aksesibilitas
- **Transisi Seragam:** `transition-colors duration-150` untuk hover tombol/baris; `cubic-bezier(0.22, 1, 0.36, 1)` untuk *SlidingSegmentedTabs* dan *PullToRefresh*.
- **Reduced Motion:** Wajib menyertakan `motion-reduce:transition-none` atau `motion-reduce:animate-none`.
- **Dokumen Cetak A4:** Seluruh elemen `#printable-rapot-container` wajib memaksa `background: #ffffff !important` dan `color: #0f172a !important` di `@media print` agar tetap bersih meski browser berada pada Dark Mode.
