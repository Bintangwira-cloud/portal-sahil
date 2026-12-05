export type OfflineAttendanceStatus = "hadir_kelas" | "izin" | "sakit" | "alpa" | "belum";
export type SelfAttendanceStatus = "hadir_mandiri" | "hadir_rekaman" | "belum";
export type TriangulationCode =
  | "terverifikasi"
  | "hadir_kelas"
  | "hadir_online"
  | "izin_sakit"
  | "alpa"
  | "belum";

export function isMtiOrMarwahClass(className?: string | null, category?: string | null): boolean {
  const cls = (className || "").toUpperCase();
  const cat = (category || "").toUpperCase();
  return cat === "MTI" || cat === "MARWAH" || cls.includes("MTI") || cls.includes("MARWAH");
}

export interface ResolvedMtiAttendance {
  offlineStatus: OfflineAttendanceStatus;
  selfStatus: SelfAttendanceStatus;
  triangulation: TriangulationCode;
  unifiedStatus: "hadir" | "hadir_rekaman" | "izin" | "sakit" | "alpa" | "belum";
}

/**
 * Mengurai dokumen kehadiran menjadi status fisik di kelas (guru), status mandiri/online (siswa),
 * dan hasil triangulasi keduanya secara konsisten (mendukung dokumen lama & baru).
 */
export function resolveMtiAttendanceRecord(data?: Record<string, any> | null): ResolvedMtiAttendance {
  if (!data) {
    return {
      offlineStatus: "belum",
      selfStatus: "belum",
      triangulation: "belum",
      unifiedStatus: "belum",
    };
  }

  // 1. Resolve physical classroom attendance (marked by teacher/admin)
  let offlineStatus: OfflineAttendanceStatus = "belum";
  if (
    data.offlineStatus === "hadir_kelas" ||
    data.offlineStatus === "izin" ||
    data.offlineStatus === "sakit" ||
    data.offlineStatus === "alpa"
  ) {
    offlineStatus = data.offlineStatus;
  } else if (data.status === "izin" || data.status === "sakit" || data.status === "alpa") {
    offlineStatus = data.status;
  } else if (
    data.status === "hadir" &&
    (data.markedBy === "admin" ||
      data.recordedBy === "guru_mti_offline" ||
      data.recordedBy === "triangulasi_guru_siswa" ||
      Boolean(data.offlineMarkedBy))
  ) {
    offlineStatus = "hadir_kelas";
  }

  // 2. Resolve student self/online attendance
  let selfStatus: SelfAttendanceStatus = "belum";
  if (data.selfStatus === "hadir_mandiri" || data.selfStatus === "hadir_rekaman") {
    selfStatus = data.selfStatus;
  } else if (data.status === "hadir_rekaman" || data.recordedBy === "online_listening") {
    selfStatus = "hadir_rekaman";
  } else if (
    data.status === "hadir" &&
    !data.offlineStatus &&
    data.markedBy !== "admin" &&
    data.recordedBy !== "guru_mti_offline" &&
    !data.offlineMarkedBy
  ) {
    // Dokumen lama absensi mandiri siswa sebelum kolom selfStatus ditambahkan
    selfStatus = "hadir_mandiri";
  }

  // 3. Triangulasi & unified status
  const isOfflinePresent = offlineStatus === "hadir_kelas";
  const isSelfPresent = selfStatus === "hadir_mandiri" || selfStatus === "hadir_rekaman";

  let triangulation: TriangulationCode = "belum";
  let unifiedStatus: ResolvedMtiAttendance["unifiedStatus"] = "belum";

  if (isOfflinePresent && isSelfPresent) {
    triangulation = "terverifikasi";
    unifiedStatus = "hadir";
  } else if (isOfflinePresent) {
    triangulation = "hadir_kelas";
    unifiedStatus = "hadir";
  } else if (isSelfPresent) {
    triangulation = "hadir_online";
    unifiedStatus = selfStatus === "hadir_rekaman" ? "hadir_rekaman" : "hadir";
  } else if (offlineStatus === "izin" || offlineStatus === "sakit") {
    triangulation = "izin_sakit";
    unifiedStatus = offlineStatus;
  } else if (offlineStatus === "alpa") {
    triangulation = "alpa";
    unifiedStatus = "alpa";
  }

  return {
    offlineStatus,
    selfStatus,
    triangulation,
    unifiedStatus,
  };
}

export function getTriangulationBadgeMeta(triangulation: TriangulationCode, selfStatus?: SelfAttendanceStatus) {
  switch (triangulation) {
    case "terverifikasi":
      return {
        label: "Terverifikasi (Kelas + Mandiri)",
        shortLabel: "Kelas + Mandiri",
        badgeClass:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
      };
    case "hadir_kelas":
      return {
        label: "Hadir di Kelas (Diabsen Ustadz)",
        shortLabel: "Hadir di Kelas",
        badgeClass:
          "bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 border-teal-300 dark:border-teal-800",
      };
    case "hadir_online":
      return {
        label:
          selfStatus === "hadir_rekaman"
            ? "Hadir Online (Simak Rekaman)"
            : "Hadir Online / Mandiri (Tidak di Kelas)",
        shortLabel: selfStatus === "hadir_rekaman" ? "Simak Rekaman" : "Online / Mandiri",
        badgeClass:
          "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-300 dark:border-sky-800",
      };
    case "izin_sakit":
      return {
        label: "Izin / Sakit",
        shortLabel: "Izin / Sakit",
        badgeClass:
          "bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-300 dark:border-blue-800",
      };
    case "alpa":
      return {
        label: "Tidak Hadir (Kelas & Online)",
        shortLabel: "Alpa",
        badgeClass:
          "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300 dark:border-rose-800",
      };
    default:
      return {
        label: "Belum Ada Data",
        shortLabel: "Belum Diabsen",
        badgeClass:
          "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
      };
  }
}
