/**
 * Utilitas dan Logika Bisnis Kedisiplinan Keterlambatan Siswa SMA
 * Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)
 */

import { TausiyahAssignment, SMALateDisciplineStatus } from "@/types";
import { getWIBWeekInfo, formatIndonesianDate } from "./date";

export const MAX_SMA_LATE_TOLERANCE = 2; // Batas toleransi maksimal per minggu (2x)

export const TAUSIYAH_SESSIONS = [
  "Ba'da Dzuhur"
] as const;

export const RECOMMENDED_TAUSIYAH_TOPICS = [
  "Menjaga Waktu Sebagai Amanah Penuntut Ilmu Syar'i",
  "Adab-Adab Penuntut Ilmu Menurut Ulama Salaf",
  "Keutamaan Disiplin & Sholat Berjamaah Tepat Waktu",
  "Bahaya Menyia-nyiakan Waktu dalam Pandangan Islam",
  "Keutamaan Istiqomah dalam Menuntut Ilmu & Beramal",
  "Urgensi Menepati Janji dan Menjaga Amanah Waktu",
  "Meneladani Semangat Belajar Para Shahabat Nabi ﷺ"
];

/**
 * Menentukan apakah seorang pengguna adalah santri jenjang SMA
 */
export function isSMAUser(user?: { category?: string; className?: string; role?: string } | null): boolean {
  if (!user) return false;
  const category = (user.category || "").toUpperCase();
  const className = (user.className || "").toUpperCase();

  if (category === "SMA") return true;
  if (className.includes("SMA") || className.startsWith("SMA-")) return true;
  return false;
}

export interface DisciplineLevelDetails {
  level: "safe" | "warning" | "danger" | "action_required" | "completed";
  title: string;
  badgeLabel: string;
  message: string;
  shortDesc: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  cardBorder: string;
  cardBg: string;
  iconColor: string;
  progressPercent: number;
}

/**
 * Menghitung status kedisiplinan dan tema visual berdasarkan jumlah keterlambatan pekan ini
 */
export function evaluateSMALateStatus(lateCount: number, reminderDismissed = false): DisciplineLevelDetails {
  if (reminderDismissed) {
    return {
      level: "completed",
      title: "Amanah Tausiyah Tuntas ✓",
      badgeLabel: "Sudah Maju Tausiyah (Tuntas)",
      message: "Alhamdulillah, ananda telah menunaikan amanah tausiyah di masjid. Pengingat keterlambatan untuk pekan ini telah dinonaktifkan oleh Admin.",
      shortDesc: "Tugas tausiyah selesai ditunaikan (Reminder Mati)",
      badgeBg: "bg-emerald-50 dark:bg-emerald-950/60",
      badgeText: "text-emerald-700 dark:text-emerald-300",
      badgeBorder: "border-emerald-200 dark:border-emerald-800",
      cardBorder: "border-emerald-300 dark:border-emerald-800",
      cardBg: "bg-emerald-50/50 dark:bg-emerald-950/30",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      progressPercent: 100
    };
  }

  if (lateCount === 0) {
    return {
      level: "safe",
      title: "Kedisiplinan Prima",
      badgeLabel: "Disiplin Tepat Waktu",
      message: "Alhamdulillah, belum ada keterlambatan tercatat pekan ini. Pertahankan ketepatan waktu hadir di kelas!",
      shortDesc: "0x Terlambat (Batas toleransi: 2x)",
      badgeBg: "bg-emerald-50 dark:bg-emerald-950/60",
      badgeText: "text-emerald-700 dark:text-emerald-300",
      badgeBorder: "border-emerald-200 dark:border-emerald-800",
      cardBorder: "border-emerald-200 dark:border-emerald-900/60",
      cardBg: "bg-emerald-50/40 dark:bg-emerald-950/20",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      progressPercent: 0
    };
  }

  if (lateCount === 1) {
    return {
      level: "warning",
      title: "Status Waspada",
      badgeLabel: "1x Terlambat Pekan Ini",
      message: "Ananda telah terlambat 1 kali pekan ini. Sisa batas toleransi: 1 kali lagi sebelum dikenakan sanksi kedisiplinan.",
      shortDesc: "1x Terlambat (Sisa kuota: 1x)",
      badgeBg: "bg-amber-50 dark:bg-amber-950/60",
      badgeText: "text-amber-700 dark:text-amber-300",
      badgeBorder: "border-amber-200 dark:border-amber-800",
      cardBorder: "border-amber-200 dark:border-amber-900/60",
      cardBg: "bg-amber-50/40 dark:bg-amber-950/20",
      iconColor: "text-amber-600 dark:text-amber-400",
      progressPercent: 50
    };
  }

  if (lateCount === 2) {
    return {
      level: "danger",
      title: "Peringatan Kritis!",
      badgeLabel: "2x Terlambat (Batas Maksimal)",
      message: "Perhatian! Ananda sudah 2 kali terlambat pekan ini. Keterlambatan ke-3 akan otomatis dikenakan tugas disiplin mengisi tausiyah di masjid!",
      shortDesc: "2x Terlambat (Kuota Habis! Jangan terlambat lagi)",
      badgeBg: "bg-orange-50 dark:bg-orange-950/60",
      badgeText: "text-orange-700 dark:text-orange-300",
      badgeBorder: "border-orange-200 dark:border-orange-800",
      cardBorder: "border-orange-300 dark:border-orange-800",
      cardBg: "bg-orange-50/50 dark:bg-orange-950/30",
      iconColor: "text-orange-600 dark:text-orange-400",
      progressPercent: 100
    };
  }

  // lateCount >= 3 (Melebihi 2x)
  return {
    level: "action_required",
    title: "Amanah Tugas Tausiyah di Masjid",
    badgeLabel: `${lateCount}x Terlambat (Kena Tugas Tausiyah)`,
    message: `Keterlambatan telah mencapai ${lateCount} kali pekan ini (> 2 kali batas toleransi). Sesuai ketetapan kedisiplinan santri SMA, ananda mendapatkan amanah tugas mengisi tausiyah di Masjid Baitul Muhsinin.`,
    shortDesc: `${lateCount}x Terlambat (Wajib Mengisi Tausiyah)`,
    badgeBg: "bg-rose-50 dark:bg-rose-950/70",
    badgeText: "text-rose-700 dark:text-rose-300",
    badgeBorder: "border-rose-200 dark:border-rose-800",
    cardBorder: "border-rose-300 dark:border-rose-800",
    cardBg: "bg-rose-50/60 dark:bg-rose-950/40",
    iconColor: "text-rose-600 dark:text-rose-400",
    progressPercent: 100
  };
}
