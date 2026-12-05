/**
 * Centralized Role Standardization Module for Portal Belajar Sahil
 * Menyediakan taksonomi baku penamaan peran, label tampilan, dan badge visual.
 */

export interface RoleOptionItem {
  value: string;
  label: string;
  description?: string;
}

/**
 * Standardized role options for user creation & edit modals
 */
export const STANDARDIZED_ROLE_OPTIONS: RoleOptionItem[] = [
  { value: "guru", label: "Guru / Pendidik", description: "Pengajar jenjang TK, SD, SMA, atau MTI" },
  { value: "wali_kelas", label: "Wali Kelas", description: "Pendidik pembina kelas (SD & TK)" },
  { value: "pengajar_tahsina", label: "Pengajar Tahsina", description: "Pengajar khusus program Tahsina Al-Qur'an" },
  { value: "siswa", label: "Siswa", description: "Santri mandiri jenjang SMA, MTI, atau Marwah" },
  { value: "wali_murid", label: "Wali Murid", description: "Orang tua / wali santri jenjang SD & TK" },
  { value: "admin", label: "Administrator", description: "Pengelola sistem dan operasional portal" }
];

/**
 * Standardized role options for table filters
 */
export const STANDARDIZED_ROLE_FILTER_OPTIONS: RoleOptionItem[] = [
  { value: "all", label: "Semua Peran" },
  { value: "admin", label: "Administrator" },
  { value: "guru", label: "Guru (Semua Jenjang)" },
  { value: "wali_kelas", label: "Wali Kelas" },
  { value: "pengajar_tahsina", label: "Pengajar Tahsina" },
  { value: "siswa", label: "Siswa" },
  { value: "wali_murid", label: "Wali Murid" }
];

/**
 * Returns canonical Indonesian label for any role based on role, category, and class assignment.
 * Examples:
 * - role: "guru", category: "TK" -> "Guru TK"
 * - role: "guru", category: "SD" -> "Guru SD"
 * - role: "guru", category: "SMA" -> "Guru SMA"
 * - role: "wali_kelas", waliKelasFor: "TK A" -> "Wali Kelas TK (TK A)"
 * - role: "wali_kelas", waliKelasFor: "SD Kelas 1" -> "Wali Kelas SD (SD Kelas 1)"
 * - role: "admin" -> "Administrator"
 * - role: "siswa", category: "SMA" -> "Siswa SMA"
 * - role: "wali_murid", category: "TK" -> "Wali Murid TK"
 */
export function getStandardRoleLabel(
  role?: string,
  category?: string,
  isWaliKelas?: boolean,
  waliKelasFor?: string
): string {
  if (!role) return "-";
  const r = role.toLowerCase().trim();
  const cat = (category || "").toUpperCase().trim();
  const waliTarget = (waliKelasFor || "").trim();

  // 1. Administrator
  if (r === "admin") {
    return "Administrator";
  }

  // 2. Wali Kelas
  if (r === "wali_kelas" || isWaliKelas) {
    if (waliTarget) {
      if (waliTarget.toUpperCase().includes("TK")) return `Wali Kelas TK (${waliTarget})`;
      if (waliTarget.toUpperCase().includes("SD")) return `Wali Kelas SD (${waliTarget})`;
      return `Wali Kelas (${waliTarget})`;
    }
    if (cat === "TK") return "Wali Kelas TK";
    if (cat === "SD") return "Wali Kelas SD";
    return "Wali Kelas";
  }

  // 2b. Pengajar Tahsina
  if (r === "pengajar_tahsina") {
    return "Pengajar Tahsina";
  }

  // 3. Guru / Pendidik
  if (r === "guru") {
    if (cat === "TK") return "Guru TK";
    if (cat === "SD") return "Guru SD";
    if (cat === "SMA") return "Guru SMA";
    if (cat === "MTI") return "Guru MTI";
    if (cat === "MARWAH") return "Guru Marwah";
    if (cat === "SEMUA JENJANG" || cat === "LINTAS UNIT") return "Guru (Lintas Jenjang)";
    if (cat) return `Guru ${category}`;
    return "Guru";
  }

  // 4. Siswa / Santri
  if (r === "siswa") {
    if (cat === "SMA") return "Siswa SMA";
    if (cat === "MTI") return "Siswa MTI";
    if (cat === "MARWAH") return "Siswa Marwah";
    if (cat) return `Siswa (${category})`;
    return "Siswa";
  }

  // 5. Wali Murid
  if (r === "wali_murid") {
    if (cat === "TK") return "Wali Murid TK";
    if (cat === "SD") return "Wali Murid SD";
    if (cat) return `Wali Murid (${category})`;
    return "Wali Murid";
  }

  return role;
}

/**
 * Returns short canonical role title without sub-qualifier (for dense UI badges)
 */
export function getShortRoleLabel(role?: string): string {
  if (!role) return "-";
  const r = role.toLowerCase().trim();
  switch (r) {
    case "admin":
      return "Administrator";
    case "guru":
      return "Guru";
    case "wali_kelas":
      return "Wali Kelas";
    case "pengajar_tahsina":
      return "Pengajar Tahsina";
    case "siswa":
      return "Siswa";
    case "wali_murid":
      return "Wali Murid";
    default:
      return role;
  }
}

/**
 * Returns unified Tailwind badge styling for role indicators
 */
export function getRoleBadgeTheme(role?: string): {
  bg: string;
  text: string;
  border: string;
  badgeClass: string;
} {
  const r = (role || "").toLowerCase().trim();
  switch (r) {
    case "admin":
      return {
        bg: "bg-rose-50 dark:bg-rose-950/80",
        text: "text-rose-700 dark:text-rose-300",
        border: "border-rose-200 dark:border-rose-800",
        badgeClass: "bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
      };
    case "wali_kelas":
      return {
        bg: "bg-indigo-50 dark:bg-indigo-950/80",
        text: "text-indigo-700 dark:text-indigo-300",
        border: "border-indigo-200 dark:border-indigo-800",
        badgeClass: "bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
      };
    case "guru":
      return {
        bg: "bg-emerald-50 dark:bg-emerald-950/80",
        text: "text-emerald-700 dark:text-emerald-300",
        border: "border-emerald-200 dark:border-emerald-800",
        badgeClass: "bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
      };
    case "wali_murid":
      return {
        bg: "bg-amber-50 dark:bg-amber-950/80",
        text: "text-amber-700 dark:text-amber-300",
        border: "border-amber-200 dark:border-amber-800",
        badgeClass: "bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
      };
    case "siswa":
    default:
      return {
        bg: "bg-blue-50 dark:bg-blue-950/80",
        text: "text-blue-700 dark:text-blue-300",
        border: "border-blue-200 dark:border-blue-800",
        badgeClass: "bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
      };
  }
}
