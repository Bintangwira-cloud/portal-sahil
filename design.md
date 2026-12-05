# 📐 [LEGACY REFERENCE] SPESIFIKASI SISTEM DESAIN BENTO GRID "NEO-PASTEL WARM"

> ⚠️ **STATUS: ARSIP HISTORIS (LEGACY DESIGN REFERENCE)**  
> Desain visual aktif sistem ini telah bermigrasi ke **MTI CALM ACADEMIC — MATERIAL DESIGN 3**.  
> Silakan rujuk spesifikasi resmi aktif pada: [`docs/DESIGN_SYSTEM.md`](file:///c:/Users/DELL/Documents/Terjemah%20Buku/M/portal-sahil/docs/DESIGN_SYSTEM.md).  
> Dokumen ini dipertahankan sebagai referensi riwayat arsitektur informasi dan niat desain (*design intent*).

---

## 🎨 1. EKSTRAKSI PALET WARNA (COLOR PALETTE MATRIX)

Estetika visual ini menggabungkan **latar belakang bernuansa hangat (Warm Cream/Beige)** dengan **warna aksen pastel bertemperatur ramah** dan **kontras elemen hitam/charcoal pekat** untuk teks dan navigasi utama.

```
+----------------------------------------------------------------------------------------------------+
|  WARNA DASAR (SURFACE & BACKGROUND)                                                                |
|  - Canvas Background       : #FDF8EE  (Warm Milk / Intelly Vanilla Cream)                          |
|  - Secondary Canvas        : #F5F0E6  (Oatmeal / Soft Biscuit Tint)                                |
|  - Pure Card Surface       : #FFFFFF  (Crisp White for high-contrast cards)                        |
|  - Border & Stroke Subtle  : #EFEBE0 / #E5E0D4 (Low-contrast 1px natural outline)                  |
+----------------------------------------------------------------------------------------------------+
|  WARNA AKSEN PASTEL BENTO (CARD TILES & CATEGORIES)                                                |
|  - Sunflower Mustard       : #FFE382  | Darker Accent: #F5A623  (Presensi / Fokus / Keuangan)      |
|  - Sky Soft Blue           : #D3E4FF  | Darker Accent: #4A7FD6  (KBM / Jadwal / Pelajaran)         |
|  - Petal Rose Pink         : #FFE4EF  | Darker Accent: #E0568B  (Tugas / Notifikasi / FAB Center)  |
|  - Matcha Mint Green       : #E4F8EB  | Darker Accent: #2E8B57  (Tahfizh / Capaian / Lunas)        |
|  - Terracotta Sunset       : #EE6A49  | Darker Accent: #B83B1C  (Highlight / Saldo / Peringatan)   |
|  - Lavender Mist           : #EAE4FF  | Darker Accent: #7C5CFC  (Kajian / Dauroh / Audio Kitab)    |
|  - Seafoam Aqua            : #85CCBE  | Darker Accent: #248271  (Kitab Kuning / Manuskrip Baru)    |
+----------------------------------------------------------------------------------------------------+
|  TEKS & ELEMEN STRUKTURAL GELAP (HIGH CONTRAST CHARCOAL)                                          |
|  - Primary Text / Dark CTA : #1A1A1A  (Soft Jet Black - tidak 100% #000000 agar mata tidak lelah)  |
|  - Secondary / Muted Text  : #6B7280 / #78716C (Warm Slate Gray)                                   |
|  - Dark Pill Nav Container : #1F1F1F  (Deep Carbon for floating nav & dark buttons)               |
+----------------------------------------------------------------------------------------------------+
```

### Tabel Token Warna Lengkap

| Token Name | Hex Code | RGB | Rekomendasi Penggunaan MTI / Turātsanā |
| :--- | :--- | :--- | :--- |
| `surface-canvas` | `#FDF8EE` | `rgb(253, 248, 238)` | Latar belakang seluruh halaman (*body background*) |
| `surface-card-pure` | `#FFFFFF` | `rgb(255, 255, 255)` | Kartu bacaan naskah, form input, modal |
| `surface-card-subtle`| `#F7F2E7` | `rgb(247, 242, 231)` | Bento container sekunder, tabel sub-header |
| `text-primary` | `#1A1A1A` | `rgb(26, 26, 26)` | Judul bab, kitab, heading h1-h4, nama santri |
| `text-muted` | `#78716C` | `rgb(120, 113, 108)` | Tanggal hijriyah, subjudul, ustadz pengampu |
| `accent-mustard` | `#FFE382` | `rgb(255, 227, 130)` | Kartu ringkasan harian, evaluasi tahfizh |
| `accent-sky` | `#D3E4FF` | `rgb(211, 228, 255)` | Modul nahwu/shorof, jadwal halaqah |
| `accent-rose` | `#FFE4EF` | `rgb(255, 228, 239)` | Tombol aksi cepat (+), FAB tengah, tugas mendesak |
| `accent-mint` | `#E4F8EB` | `rgb(228, 248, 235)` | Indikator mutaba'ah lancar, status lunas SPP |
| `accent-terracotta`| `#EE6A49` | `rgb(238, 106, 73)` | Banner saldo kas, pengumuman penting ma'had |
| `accent-lavender` | `#EAE4FF` | `rgb(234, 228, 255)` | Rekaman audio syarah kitab, kajian dauroh |
| `border-natural` | `#EFEBE0` | `rgb(239, 235, 224)` | Border outline seluruh kartu Bento (1px) |
| `nav-dark` | `#1F1F1F` | `rgb(31, 31, 31)` | Floating bottom navigation bar |

### ⚖️ Aturan Baku Kontras & Tipografi (Color Contrast & Accessibility Rules)

1. **Latar Pastel Lembut (Yellow `#FFE382`, Sky `#D3E4FF`, Rose `#FFE4EF`, Mint `#E4F8EB`, Lavender `#EAE4FF`, Seafoam `#85CCBE`)**:
   - **Warna Teks WAJIB**: Gelap Charcoal `#1A1A1A` atau varian gelap masing-masing aksen (misal: `#F5A623`, `#4A7FD6`, `#2E8B57`, `#7C5CFC`).
   - **LARANGAN KERAS**: Dilarang menggunakan teks putih (`#FFFFFF`) di atas latar pastel karena rasio kontras rendah dan melanggar WCAG 2.2.

2. **Latar Kartu Gelap & Terracotta Solid (Terracotta `#EE6A49`, Dark Charcoal `#1A1A1A`, Dark Nav `#1F1F1F`)**:
   - **Warna Teks WAJIB**: Putih Bersih `#FFFFFF` (rasio kontras > 4.5:1).
   - **Ketahanan Rendering**: Elemen dengan teks putih WAJIB memiliki deklarasi warna latar yang eksplisit dan terproteksi agar tidak terjadi teks putih di atas kanvas krem (*white-on-cream issue*).

3. **Varian Kartu Highlight Lembut (Soft Terracotta Alternative)**:
   - Background: `rgba(238, 106, 73, 0.12)` / `#FFE8E2` (Soft Terracotta Tint).
   - Teks: `#B83B1C` / `#EE6A49` (Deep Terracotta).

---

## 📏 2. SPESIFIKASI METRIK: PADDING, MARGIN, RADIUS & SHADOW

Karakter utama desain ini adalah **Border Radius yang sangat lapang (Large Curvature)**, **Padding dalam yang lega**, dan **Shadow sangat halus atau bahkan flat borderless dengan outline natural**.

### A. Border Radius Matrix (Curvature Scale)

| Elemen UI | Nilai Piksel | Kelas Tailwind | Rasionil Visual |
| :--- | :--- | :--- | :--- |
| **Kartu Bento Utama** | `28px – 32px` | `rounded-[1.75rem]` s.d. `rounded-[2rem]` | Menghasilkan kesan organik, modern, dan sangat bersahabat |
| **Kartu Bento Bersarang (Nested)** | `18px – 22px` | `rounded-2xl` s.d. `rounded-[1.35rem]` | Mengikuti aturan *nested radius* ($R_{outer} - Padding = R_{inner}$) |
| **Pill Selector / Chips** | `9999px` | `rounded-full` | Kategori filter, tab tanggal harian, badge status |
| **Tombol CTA Utama** | `9999px` | `rounded-full` | Tombol *"Ask Intelly / Cari Kitab"*, *"Create Journal"* |
| **Floating Nav Bar** | `32px – 36px` | `rounded-[2.25rem]` | Bilah navigasi melayang di bawah layar |
| **Floating Center Button (FAB)** | `9999px` | `rounded-full` | Tombol tambah data di tengah bilah navigasi (`w-12 h-12`) |

### B. Rasio Padding & Margin (Spacing Scale)

```
[ Layout Screen: 375px - 428px Mobile Canvas ]
  │
  ├── Outer Screen Margin / Container Padding : 16px - 20px (px-4 to px-5)
  │
  ├── Gap antar Bento Tiles                   : 12px - 16px (gap-3 to gap-4)
  │
  ├── Inner Padding Bento Card (Standard)     : 20px - 24px (p-5 to p-6)
  ├── Inner Padding Bento Card (Compact)      : 14px - 16px (p-3.5 to p-4)
  ├── Inner Padding Bento Card (Header Strip) : 12px 18px   (px-4.5 py-3)
  │
  ├── Pill Chip Padding (Filter/Tab)          : px-4 py-2   (teks 12px/13px)
  └── Mini Badge Padding (Sub-tag)            : px-2.5 py-1 (teks 10px/11px)
```

### C. Shadow & Elevation Tokens

Desain ini **menghindari drop shadow gelap yang pekat**. Sebagai gantinya, digunakan sistem *Soft Ambient Glow* dan *1px Organic Hairline Border*:

```css
/* Token Shadow Lembut */
--shadow-bento: 0 4px 20px -2px rgba(138, 124, 104, 0.06), 0 2px 6px -1px rgba(0, 0, 0, 0.02);
--shadow-floating-nav: 0 12px 32px -4px rgba(26, 26, 26, 0.18), 0 4px 12px -2px rgba(0, 0, 0, 0.08);
--shadow-pill-active: 0 2px 8px rgba(0, 0, 0, 0.08);
--shadow-card-deck: -2px 4px 12px rgba(0, 0, 0, 0.05);

/* Border Stroke Standar */
--border-bento: 1px solid #EFEBE0;
```

---

## 🧩 3. STRUKTUR & ANATOMI BENTO GRID

Berdasarkan analisis screenshot 1-4, Bento Grid disusun dengan hierarki dinamis:

### Pola 1: Two-Tone Header & Body Card (Screenshot 1 - Prescriptions)
Kartu terdiri dari **Header Berwarna Pastel** dengan doodle organik di atasnya, disambung dengan **Body Putih/Krem Bersih** berisi informasi tabular:

```
+-------------------------------------------------------------+  <- R = 28px
| [Icon Box]  Judul Kartu / Nama Kitab             [Badge ID] |  <- Header Pastel (#FFE382 / #D3E4FF)
|             Doodle / Watermark Siluet Halus                 |     (p-4, rounded-t-[28px])
+-------------------------------------------------------------+
|  Tipe       : Maktabah / Pelajaran                          |  <- Body Cream/Putih (#FDF8EE)
|  Pengampu   : Ustadz Fulan, Lc.                             |     (p-5, rounded-b-[28px])
|  Waktu      : 08.00 - 09.30 WIB                             |
|                                                             |
|          [ 🔍 Buka Naskah Matan / Barcode ]                 |
+-------------------------------------------------------------+
```

### Pola 2: Stacked Deck Bento Card (Screenshot 2 - New Habits)
Efek tumpukan kartu miring (*stacked deck*) dengan selisih warna pastel bertingkat (Kuning di belakang -> Pink di tengah -> Biru di depan):
- **Card 1 (Back)**: `bg-[#FFE382]`, `rotate-[-4deg]`, `scale-95`
- **Card 2 (Middle)**: `bg-[#FFE4EF]`, `rotate-[-2deg]`, `scale-98`
- **Card 3 (Front)**: `bg-[#D3E4FF]`, `rotate-0`, `shadow-md`, `p-5`, `rounded-3xl`

### Pola 3: Asymmetric Split Bento (Screenshot 3 - Subscriptions / Balance)
- **Top Tile (Full Width)**: Kartu saldo terakota merah bata (`bg-[#EE6A49] text-white p-6 rounded-3xl`).
- **Middle Row (Grid 2 Kolom Asimetris)**:
  - Kolom Kiri: Notifikasi waktu tersisa (`p-4 bg-[#F7F2E7] rounded-2xl`).
  - Kolom Kanan: Kuota penyimpanan / setoran (`p-4 bg-[#F7F2E7] rounded-2xl`).
- **Bottom Stream**: Deretan kartu langganan horizontal beraneka warna pastel (`bg-[#D3E4FF]`, `bg-[#FFE382]`, `bg-[#85CCBE]`).

### Pola 4: Capsule Bar Chart & Media Bento (Screenshot 4 - Mood / Journal)
- **Emotion / Mood Capsule Chart**: 4 kapsul vertikal dengan latar belakang putih berujung bulat (`rounded-full h-44 w-12 bg-white`), diisi progres warna dengan persentase di dalamnya.
- **Audio Matan / Murattal Player**: Gelombang suara (*waveform*) di dalam kartu putih dengan tombol play kuning mustard.

---

## 🧭 4. BILAH NAVIGASI KHUSUS (FLOATING NOTCHED BOTTOM BAR)

Salah satu elemen pembeda terkuat dari screenshot 1 & 2 adalah **Bilah Navigasi Gelap Mengapung dengan Tombol Tengah Menonjol (Notched Floating Nav)**:

```
         ┌───┐
         │ + │  <- Center Circle Action (#FFE4EF / #FFE382) w-12 h-12
   ╭─────┴───┴─────╮
  ╭╯   ♡   📅   💬  👤 ╰╮ <- Dark Capsule Bar (#1F1F1F) h-16 rounded-[2.25rem]
  ╰─────────────────────╯
```

### Spesifikasi Kode Tailwind untuk Navigasi:
- **Container Nav**: `fixed bottom-5 left-4 right-4 max-w-md mx-auto h-16 bg-[#1F1F1F] rounded-[2.25rem] px-6 flex items-center justify-between shadow-2xl z-50 text-white`
- **Center Floating FAB**: `absolute -top-4 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[#FFE4EF] text-[#1A1A1A] flex items-center justify-center font-bold shadow-lg border-4 border-[#FDF8EE]`

---

## 🕌 5. PANDUAN PENERAPAN PADA PORTAL MTI & TURĀTSANĀ

### A. Portal Belajar MTI (Ma'had Ta'shil Ilmu)
1. **Latar Belakang Global**: Ganti background abu-abu standar Next.js menjadi `bg-[#FDF8EE]`.
2. **Kartu Jadwal & KBM**: Gunakan warna aksen:
   - *Nahwu & Shorof*: `bg-[#D3E4FF]` (Sky Blue)
   - *Tahfizh & Mutaba'ah*: `bg-[#E4F8EB]` (Matcha Mint)
   - *Hadits & Fiqih*: `bg-[#FFE382]` (Mustard Yellow)
   - *Tugas Aktif (TAP)*: `bg-[#FFE4EF]` (Rose Pink)
3. **Pill Selector Hari / Jadwal**: Selektor hari (Senin–Ahad) berbentuk pil bundar `rounded-full` dengan lingkaran tanggal aktif berwarna kuning mustard (`#F5A623`).

### B. Platform Khazanah Turātsanā (Koleksi Manuskrip & Kitab)
1. **Kartu Katalog Kitab**: Format *Two-Tone Header* (Kategori Kitab di header pastel, rincian muallif/cetakan/halaman di body putih krem).
2. **Audio Syarah Kitab**: Desain *Audio Waveform Capsule* seperti Screenshot 4 untuk memutar rekaman pengajian ustadz.
3. **Status Verifikasi Naskah**: Badge pill hijau mint `#E4F8EB` bertuliskan *"Naskah Muhaqqaq"* dan terakota `#EE6A49` untuk *"Perlu Tashih"*.

---

## 💻 6. SNIPPET TOKEN TAILWIND CSS SIAP PAKAI

Salin konfigurasi ini ke `tailwind.config.ts` proyek Anda:

```typescript
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  theme: {
    extend: {
      colors: {
        intelly: {
          canvas: "#FDF8EE",
          surface: "#FFFFFF",
          subtle: "#F7F2E7",
          border: "#EFEBE0",
          dark: "#1A1A1A",
          darkNav: "#1F1F1F",
          muted: "#78716C",
          // Pastel Bento Accents
          yellow: "#FFE382",
          yellowDark: "#F5A623",
          blue: "#D3E4FF",
          blueDark: "#4A7FD6",
          pink: "#FFE4EF",
          pinkDark: "#E0568B",
          green: "#E4F8EB",
          greenDark: "#2E8B57",
          terracotta: "#EE6A49",
          lavender: "#EAE4FF",
          seafoam: "#85CCBE",
        }
      },
      borderRadius: {
        'bento-sm': '18px',
        'bento-md': '24px',
        'bento-lg': '30px',
        'bento-xl': '36px',
      },
      boxShadow: {
        'bento': '0 4px 20px -2px rgba(138, 124, 104, 0.06), 0 2px 6px -1px rgba(0, 0, 0, 0.02)',
        'floating': '0 12px 32px -4px rgba(26, 26, 26, 0.18)',
      }
    }
  }
};
export default config;
```

---

## 📦 7. CONTOH IMPLEMENTASI KOMPONEN BENTO REACT / TAILWIND

```tsx
// Contoh Komponen Kartu Bento Two-Tone ala Turātsanā / MTI
export function BentoKitabCard({
  kategori = "FIQIH SYAFI'I",
  judul = "Matan Ghoyah wa Taqrib",
  muallif = "Al-Qadhi Abu Syuja'",
  bab = "Kitab Ath-Thaharah",
  bgHeader = "bg-intelly-yellow"
}) {
  return (
    <div className="bg-intelly-subtle rounded-bento-lg border border-intelly-border overflow-hidden shadow-bento flex flex-col transition-transform hover:-translate-y-1">
      {/* Two-Tone Header */}
      <div className={`${bgHeader} p-5 flex items-center justify-between relative`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/70 backdrop-blur-sm flex items-center justify-center font-bold text-intelly-dark">
            📖
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-intelly-dark/60">
              {kategori}
            </span>
            <h4 className="text-base font-black text-intelly-dark leading-tight">
              {judul}
            </h4>
          </div>
        </div>
        <span className="px-3 py-1 bg-white/60 text-intelly-dark text-[11px] font-extrabold rounded-full">
          Bab 01
        </span>
      </div>

      {/* Body Content */}
      <div className="p-5 bg-white space-y-2 text-xs">
        <div className="flex justify-between text-intelly-muted">
          <span>Muallif / Penyusun:</span>
          <strong className="text-intelly-dark">{muallif}</strong>
        </div>
        <div className="flex justify-between text-intelly-muted">
          <span>Materi Terakhir:</span>
          <strong className="text-intelly-dark">{bab}</strong>
        </div>
        
        <button className="w-full mt-4 py-3 bg-intelly-canvas hover:bg-intelly-subtle text-intelly-dark font-extrabold rounded-full border border-intelly-border transition-colors flex items-center justify-center gap-2">
          <span>Buka Naskah Matan</span>
        </button>
      </div>
    </div>
  );
}
```
