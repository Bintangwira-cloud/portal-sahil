# 🏛️ MTI CALM ACADEMIC — MATERIAL DESIGN 3
## Official Design System Specification — Portal Belajar Sahil (MTI)

**Status:** ACTIVE / CANONICAL SOURCE OF TRUTH  
**Version:** 3.0.0 (Material Design 3 Architecture)  
**Institusi:** Sahabat Ilmu & Ma'had Ta'shil Ilmu (MTI)  
**Date:** Oktober 2026  

---

## 1. DESIGN PHILOSOPHY & PRINCIPLES

Sistem desain **MTI Calm Academic** dibangun di atas kerangka kerja **Material Design 3 (Material You)** dengan identitas khas institusi pendidikan Islam Ma'had Ta'shil Ilmu:

1. **Calm & Academic (Ketenangan Akademik)**:
   - Antarmuka mengutamakan kenyamanan membaca dalam durasi panjang (*long-form reading* & *deep study*).
   - Menghindari visual bising (*visual clutter*), kartu pelangi (*rainbow cards*), dan saturasi pastel berlebihan.
   - Permukaan netral dominan (*neutral surfaces*) mendominasi 75%+ area pandang.

2. **Structured & Purpose-Driven (Terstruktur & Fungsional)**:
   - Warna memiliki arti semantik baku:
     - **MTI Navy (`#07364B`)**: Struktur, hierarki utama, identitas institusi, dan tombol aksi primer.
     - **MTI Green (`#006B36` / `#009747`)**: Aksi positif, kemajuan (*progress*), kelulusan, dan status tuntas/hadir.
     - **MTI Gold (`#785900` / `#FFB914`)**: Aksen selektif, penanda penting, nilai poin, dan sorotan istimewa.
     - **Neutral Warm (`#FBFAF7`)**: Kanvas latar akademik yang hangat dan lembut di mata.

3. **Accessibility First (WCAG 2.2 AA Compliance)**:
   - Rasio kontras teks di atas permukaan minimal **4.5:1** (teks normal) dan **3.0:1** (teks besar/heading).
   - Dilarang keras menggunakan teks putih di atas latar pastel atau kuning muda.
   - Semua elemen interaktif memiliki status fokus (*focus ring*), target sentuh minimal **44x44px**, dan semantik ARIA.

4. **Responsive & Mobile-Ergonomic**:
   - Skalabilitas dari layar seluler 360px hingga monitor ultra-wide.
   - Bottom navigation yang ergonomis untuk perangkat bergerak dengan safe area padding.

---

## 2. COLOR TOKEN MATRIX (MATERIAL DESIGN 3)

### A. Core Tokens

| Semantic Token | Light Mode Hex | Dark Mode Hex | Semantic Role & Intent |
| :--- | :--- | :--- | :--- |
| `primary` | `#07364B` | `#90CEE9` | MTI Navy: Brand identity, active rail, headers, primary CTA |
| `on-primary` | `#FFFFFF` | `#003549` | Teks/ikon di atas warna primary |
| `primary-container` | `#D8EAF2` | `#004D68` | Wadah aktif berbobot sedang, pill filter terpilih |
| `on-primary-container` | `#10394D` | `#BDE7FF` | Teks kontras tinggi di dalam primary container |
| `secondary` | `#006B36` | `#70DB98` | MTI Green: Status selesai, pembayaran lunas, presensi tepat waktu |
| `on-secondary` | `#FFFFFF` | `#003919` | Teks di atas warna secondary |
| `secondary-container` | `#D6F5E1` | `#005327` | Badge capaian, pill status hadir/lunas |
| `on-secondary-container` | `#00210C` | `#8FF7B2` | Teks di dalam secondary container |
| `tertiary` | `#785900` | `#ECC254` | MTI Gold: Poin santri, bintang evaluasi, sorotan pengumuman |
| `on-tertiary` | `#FFFFFF` | `#3F2E00` | Teks di atas warna tertiary |
| `tertiary-container` | `#FFF0C2` | `#5B4300` | Kartu sorotan prestasi, badge evaluasi |
| `on-tertiary-container` | `#261A00` | `#FFE088` | Teks di dalam tertiary container |
| `background` | `#FBFAF7` | `#0B1120` | Academic Canvas: Latar utama seluruh halaman |
| `surface` | `#FFFFFF` | `#111C24` | Crisp Surface: Kartu materi, formulir, modal, drawer |
| `surface-container-low` | `#F6F7F8` | `#17232D` | Panel sekunder, tabel zebra row, container bersarang |
| `on-surface` | `#172B3A` | `#E1E8EE` | Teks primer, judul bab, nama pengguna |
| `on-surface-variant` | `#586979` | `#8B9BAA` | Teks sekunder, label pembantu, metadata waktu |
| `outline` | `#DDE3E8` | `#2A3A48` | Hairline border untuk kartu dan pembatas tabel |
| `outline-variant` | `#EDF1F4` | `#1E2B35` | Pembatas halus dalam kartu (*dividers*) |
| `error` | `#BA1A1A` | `#FFB4AB` | Peringatan kritis, alpa, tagihan tertunggak |
| `error-container` | `#FFDAD6` | `#93000A` | Wadah pesan kesalahan |
| `on-error-container` | `#410002` | `#FFDAD6` | Teks di dalam error container |

---

## 3. SPACING & LAYOUT METRICS

| Kategori | Desktop (≥1024px) | Tablet (768–1023px) | Mobile (<768px) |
| :--- | :--- | :--- | :--- |
| **Page Outer Padding** | `32px` (`p-8`) | `24px` (`p-6`) | `16px – 20px` (`p-4`–`p-5`) |
| **Bento/Section Gap** | `24px` (`gap-6`) | `16px` (`gap-4`) | `12px – 16px` (`gap-3`–`gap-4`) |
| **Card Internal Padding** | `24px` (`p-6`) | `20px` (`p-5`) | `16px` (`p-4`) |
| **Component Spacing** | `16px` (`space-y-4`) | `12px` (`space-y-3`) | `12px` (`space-y-3`) |
| **Interactive Target** | `min 40px` | `min 44px` | `min 48px` |

---

## 4. BORDER RADIUS MATRIX (M3 CURVATURE SCALE)

| Komponen UI | Nilai Radius | Kelas Tailwind |
| :--- | :--- | :--- |
| **Modal / Dialog / Bottom Sheet / Hero** | `24px` | `rounded-3xl` / `rounded-m3-large` |
| **Standard Cards / Content Panels** | `16px` | `rounded-2xl` / `rounded-m3-card` |
| **Form Inputs / Selects / Textareas** | `12px` | `rounded-xl` / `rounded-m3-input` |
| **Buttons (Elevated, Filled, Tonal)** | `12px – 16px` | `rounded-xl` s.d. `rounded-2xl` |
| **Chips / Status Badges / Pill Tabs** | `9999px` | `rounded-full` / `rounded-m3-full` |

---

## 5. TYPOGRAPHY SCALE (NOTO SANS & NOTO ARABIC)

- **Display / Hero Arabic**: `font-arabic text-3xl sm:text-4xl font-black`
- **Page Titles**: `text-2xl sm:text-3xl font-extrabold text-[#172B3A] tracking-tight`
- **Section Headings**: `text-lg sm:text-xl font-bold text-[#172B3A]`
- **Card Titles**: `text-sm sm:text-base font-bold text-[#172B3A]`
- **Body Text**: `text-sm text-[#172B3A] leading-relaxed`
- **Supporting / Metadata**: `text-xs font-medium text-[#586979]`
- **Micro Labels / Badges**: `text-[10px] sm:text-[11px] font-bold uppercase tracking-wider`

---

## 6. ELEVATION & SURFACES

Material Design 3 menerapkan pemisahan ruang melalui **tonal surface separation** dan **outline halus (1px hairline)** daripada bayangan tebal:

- **Surface Level 0 (Background)**: `#FBFAF7`
- **Surface Level 1 (Card Default)**: `#FFFFFF` dengan `border border-[#DDE3E8]` dan `shadow-xs`.
- **Surface Level 2 (Elevated / Dropdown)**: `#FFFFFF` dengan `shadow-md` dan `border border-[#DDE3E8]`.
- **Surface Level 3 (Dialog / Modal)**: `#FFFFFF` dengan `shadow-xl` dan backdrop overlay netral gelap `bg-slate-900/60 backdrop-blur-xs`.
