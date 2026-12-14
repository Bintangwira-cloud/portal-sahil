/**
 * Shared report card (Buku Rapot) constants and calculation helpers
 * for SD, Diniyyah (SMA / MTI / Marwah), and TK.
 */
import { TKAspectRow, TKReport, SDPredicateScale } from "@/types";
import { TK_ASPECT_DEFINITIONS, normalizeTKDevelopmentRating } from "@/lib/constants-tk";
import { normalizeClassName } from "@/lib/constants";

export const DEFAULT_SD_WALI_KELAS_NAME = "Ustadzah Maryam Dzubyan, S.E";
export const DEFAULT_SD_KEPSEK_NAME = "Ustadzah Nisa Taqina, S.Gz., S.Pd., M.M.";

const LEGACY_SD_WALI_KELAS_NAMES = new Set([
  "ustadz muhammad rizqi, s.pd",
  "muhammad rizqi",
]);

const LEGACY_SD_KEPSEK_NAMES = new Set([
  "ustadz abu hamzah, s.pd.i",
  "abu hamzah",
]);

/**
 * Resolves SD homeroom teacher name, replacing empty or legacy placeholders with the official SD Wali Kelas.
 */
export function resolveSDWaliKelasName(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed || LEGACY_SD_WALI_KELAS_NAMES.has(trimmed.toLowerCase())) {
    return DEFAULT_SD_WALI_KELAS_NAME;
  }
  return trimmed;
}

/**
 * Resolves SD principal name, replacing empty or legacy placeholders with the official SD Kepala Sekolah.
 */
export function resolveSDKepsekName(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed || LEGACY_SD_KEPSEK_NAMES.has(trimmed.toLowerCase())) {
    return DEFAULT_SD_KEPSEK_NAME;
  }
  return trimmed;
}

/**
 * Normalizes legacy SD Diniyyah subject titles (such as "Tahsin & Tilawah (Metode Asy-Syafi'i)")
 * into uniform report card subject names.
 */
export function normalizeSDSubjectName(subject: string): string {
  const trimmed = (subject || "").trim();
  const lower = trimmed.toLowerCase();
  if (lower === "dzikir pagi petang & tahfidz" || lower === "dzikir dan tahfidz") {
    return "Tahfidz";
  }
  if (lower.includes("tahsin") && lower.includes("syafi")) {
    return "Tahsin";
  }
  if (lower === "fiqh ibadah dasar") {
    return "Fiqih";
  }
  if (lower === "bahasa arab sd") {
    return "Bahasa Arab";
  }
  return trimmed;
}

export const DINIYAH_SD_SUBJECTS = [
  "Tahfidz",
  "Tahsin",
  "Aqidah Akhlak",
  "Fiqih",
  "Al-Quran Hadits",
  "Bahasa Arab",
] as const;

export const UMUM_SD_SUBJECTS = [
  "Bahasa Indonesia",
  "Matematika",
  "IPAS (Ilmu Pengetahuan Alam & Sosial)",
  "Pendidikan Pancasila",
  "Bahasa Inggris",
  "Bahasa Jawa",
  "PJOK (Pendidikan Jasmani & Kesehatan)",
  "Seni Rupa & Prakarya",
] as const;

export const DEFAULT_SD_PREDICATE_SCALE: SDPredicateScale = {
  mumtazMurtafiMin: 95,
  mumtazMin: 88,
  jayyidJiddanMin: 80,
  jayyidMin: 72,
  maqbulMin: 60,
};

export function normalizeSDPredicateScale(raw?: Partial<SDPredicateScale> | null): SDPredicateScale {
  if (!raw) return { ...DEFAULT_SD_PREDICATE_SCALE };
  const n = (v: unknown, fb: number) => {
    const num = Number(v);
    return Number.isFinite(num) ? Math.round(num) : fb;
  };
  const mumtazMurtafiMin = n(raw.mumtazMurtafiMin, DEFAULT_SD_PREDICATE_SCALE.mumtazMurtafiMin);
  const mumtazMin = n(raw.mumtazMin, DEFAULT_SD_PREDICATE_SCALE.mumtazMin);
  const jayyidJiddanMin = n(raw.jayyidJiddanMin, DEFAULT_SD_PREDICATE_SCALE.jayyidJiddanMin);
  const jayyidMin = n(raw.jayyidMin, DEFAULT_SD_PREDICATE_SCALE.jayyidMin);
  const maqbulMin = n(raw.maqbulMin, DEFAULT_SD_PREDICATE_SCALE.maqbulMin);

  if (
    mumtazMurtafiMin <= 100 &&
    mumtazMurtafiMin > mumtazMin &&
    mumtazMin > jayyidJiddanMin &&
    jayyidJiddanMin > jayyidMin &&
    jayyidMin > maqbulMin &&
    maqbulMin >= 1
  ) {
    return {
      mumtazMurtafiMin,
      mumtazMin,
      jayyidJiddanMin,
      jayyidMin,
      maqbulMin,
      updatedAt: raw.updatedAt,
      updatedBy: raw.updatedBy,
      updatedByName: raw.updatedByName,
    };
  }
  return { ...DEFAULT_SD_PREDICATE_SCALE };
}

export function getSDPredicate(
  score: number,
  scale?: Partial<SDPredicateScale> | null
): {
  predicate: string;
  predicateArabic: string;
  note: string;
} {
  const s = normalizeSDPredicateScale(scale);
  if (score >= s.mumtazMurtafiMin) {
    return {
      predicate: "Mumtaz Murtafi' (A+)",
      predicateArabic: "ممتاز مرتفع",
      note: "Menunjukkan penguasaan kompetensi yang sangat istimewa dan melampaui standar ketuntasan.",
    };
  }
  if (score >= s.mumtazMin) {
    return {
      predicate: "Mumtaz (A)",
      predicateArabic: "ممتاز",
      note: "Menunjukkan penguasaan kompetensi yang amat baik dan konsisten dalam seluruh pembelajaran.",
    };
  }
  if (score >= s.jayyidJiddanMin) {
    return {
      predicate: "Jayyid Jiddan (B+)",
      predicateArabic: "جيد جدا",
      note: "Menunjukkan penguasaan kompetensi yang baik dan tuntas dalam sebagian besar materi.",
    };
  }
  if (score >= s.jayyidMin) {
    return {
      predicate: "Jayyid (B)",
      predicateArabic: "جيد",
      note: "Menunjukkan penguasaan kompetensi yang cukup, disarankan terus mengulang latihan mandiri.",
    };
  }
  if (score >= s.maqbulMin) {
    return {
      predicate: "Maqbul (C)",
      predicateArabic: "مقبول",
      note: "Memerlukan bimbingan tambahan dan pendampingan berkala dalam memahami materi.",
    };
  }
  return {
    predicate: "Rasib (D)",
    predicateArabic: "راسب",
    note: "Belum mencapai standar kompetensi minimal, memerlukan program remedial terstruktur.",
  };
}

export interface AttendanceLikeRecord {
  id?: string;
  date?: string;
  status?: string;
  timestamp?: number | unknown;
}

export interface LeaveLikeRecord {
  id?: string;
  startDate?: string;
  endDate?: string;
  reason?: string;
  type?: string;
  status?: string;
}

export interface AggregatedAttendanceCounts {
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
  excused: number;
  total: number;
}

const VALID_ATTENDANCE_STATUSES = new Set(["hadir", "terlambat", "sakit", "izin", "alpa"]);

function parseUtcDateMs(dateStr?: string): number | null {
  const clean = (dateStr || "").trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const ms = Date.UTC(year, month - 1, day);
  return Number.isFinite(ms) ? ms : null;
}

function formatUtcDateStr(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Deduplicates attendance records by calendar date (YYYY-MM-DD) and fills in approved
 * leave dates only when no attendance record already exists for that date, preventing
 * double or triple counting in report cards.
 */
export function aggregateStudentAttendanceByDate(
  attendanceRecords: AttendanceLikeRecord[],
  leaveRecords: LeaveLikeRecord[]
): AggregatedAttendanceCounts {
  const byDate = new Map<string, { status: string; timestamp: number; isDeterministicId: boolean }>();

  attendanceRecords.forEach((rec, idx) => {
    const status = String(rec?.status || "").trim().toLowerCase();
    if (!VALID_ATTENDANCE_STATUSES.has(status)) return;

    const rawDate = String(rec?.date || "").trim();
    const dateKey = rawDate || `__nodate_${rec?.id || idx}`;
    const ts = typeof rec?.timestamp === "number" && Number.isFinite(rec.timestamp) ? rec.timestamp : 0;
    const isDet = typeof rec?.id === "string" && rec.id.includes("_");

    const prev = byDate.get(dateKey);
    if (!prev || ts > prev.timestamp || (ts === prev.timestamp && isDet && !prev.isDeterministicId)) {
      byDate.set(dateKey, { status, timestamp: ts, isDeterministicId: isDet });
    }
  });

  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  for (const leave of leaveRecords) {
    const leaveStatus = String(leave?.status || "").trim().toLowerCase();
    if (leaveStatus && leaveStatus !== "approved" && leaveStatus !== "disetujui") {
      continue;
    }
    const reasonText = `${leave?.reason || ""} ${leave?.type || ""}`.toLowerCase();
    const mappedStatus = reasonText.includes("sakit") ? "sakit" : "izin";

    const startMs = parseUtcDateMs(leave?.startDate);
    if (startMs === null) continue;
    const rawEndMs = parseUtcDateMs(leave?.endDate);
    const endMs = rawEndMs !== null && rawEndMs >= startMs ? rawEndMs : startMs;
    const daysCount = Math.min(Math.floor((endMs - startMs) / ONE_DAY_MS) + 1, 30);

    for (let i = 0; i < daysCount; i++) {
      const dateStr = formatUtcDateStr(startMs + i * ONE_DAY_MS);
      if (!byDate.has(dateStr)) {
        byDate.set(dateStr, { status: mappedStatus, timestamp: 0, isDeterministicId: false });
      }
    }
  }

  let hadir = 0;
  let terlambat = 0;
  let sakit = 0;
  let izin = 0;
  let alpa = 0;

  byDate.forEach((entry) => {
    if (entry.status === "hadir") hadir++;
    else if (entry.status === "terlambat") terlambat++;
    else if (entry.status === "sakit") sakit++;
    else if (entry.status === "izin") izin++;
    else if (entry.status === "alpa") alpa++;
  });

  const excused = sakit + izin;
  const total = hadir + terlambat + excused + alpa;
  return { hadir, terlambat, sakit, izin, alpa, excused, total };
}

/**
 * Computes attendance percentage uniformly across SD and Diniyyah reports.
 */
export function calculateAttendancePercentage(stats: {
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
}): number {
  const total = stats.hadir + stats.terlambat + stats.sakit + stats.izin + stats.alpa;
  if (total <= 0) return 100;
  return Math.min(
    100,
    Math.round(((stats.hadir + stats.terlambat * 0.8 + stats.sakit + stats.izin) / total) * 100)
  );
}

/**
 * Builds deterministic Firestore document ID for SD report overrides per period.
 */
export function buildSDReportDocId(studentId: string, academicYear: string, semester: 1 | 2): string {
  const sanitizedYear = academicYear.replace(/[/\\]/g, "-");
  return `${studentId}_${sanitizedYear}_sem${semester}`;
}

/**
 * Clamps and rounds a numeric score into [0, 100].
 */
export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Resolves TK aspect/subject rows from saved `aspectRows` if present,
 * falling back cleanly to legacy `TK_ASPECT_DEFINITIONS` + `aspects`.
 */
export function resolveTKAspectRows(
  report: Pick<TKReport, "aspects" | "aspectRows">
): TKAspectRow[] {
  if (Array.isArray(report.aspectRows) && report.aspectRows.length > 0) {
    return report.aspectRows.map((row, idx) => ({
      id: row.id || `custom_${idx + 1}`,
      title: row.title,
      subtitle: row.subtitle || "",
      rating: normalizeTKDevelopmentRating(row.rating),
      notes: row.notes || "",
      photoUrl: row.photoUrl || "",
    }));
  }

  return TK_ASPECT_DEFINITIONS.map((def) => {
    const legacy = report.aspects?.[def.key];
    return {
      id: def.key,
      title: def.title,
      subtitle: def.subtitle,
      rating: normalizeTKDevelopmentRating(legacy?.rating),
      notes: legacy?.notes || "",
    };
  });
}

import type { jsPDF } from "jspdf";

/**
 * Captures a DOM sheet element at exact A4 width (794px = 210mm at 96dpi)
 * regardless of viewport/modal scaling, waiting 2 animation frames so React
 * commits `disableScale={true}` before html2canvas runs.
 */
export async function captureA4SheetCanvas(
  element: HTMLElement
): Promise<HTMLCanvasElement> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

  const html2canvasModule = await import("html2canvas");
  const html2canvas = html2canvasModule.default;

  return html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
    windowWidth: 794,
    onclone: (_clonedDoc, clonedEl) => {
      clonedEl.style.width = "794px";
      clonedEl.style.maxWidth = "794px";
      clonedEl.style.transform = "none";
      clonedEl.style.boxShadow = "none";
      clonedEl.style.borderRadius = "0";
    },
  });
}

/**
 * Finds a clean white horizontal row near `targetY` (scanning upwards up to `maxScanPx`)
 * so multi-page PDF slicing does not cut through text or table borders.
 */
function findCleanBreakY(
  canvas: HTMLCanvasElement,
  targetY: number,
  minY: number,
  maxScanPx: number
): number {
  const ctx = canvas.getContext("2d");
  if (!ctx) return targetY;

  const startY = Math.min(targetY, canvas.height - 1);
  const stopY = Math.max(minY, startY - maxScanPx);
  if (stopY >= startY) return targetY;

  const bandHeight = startY - stopY + 1;
  const imgData = ctx.getImageData(0, stopY, canvas.width, bandHeight).data;
  const stride = canvas.width * 4;
  // Sample every 8px horizontally for fast detection
  const stepX = Math.max(4, Math.floor(canvas.width / 160)) * 4;

  for (let row = bandHeight - 1; row >= 0; row--) {
    const rowOffset = row * stride;
    let isWhiteRow = true;
    for (let x = 0; x < stride; x += stepX) {
      const r = imgData[rowOffset + x];
      const g = imgData[rowOffset + x + 1];
      const b = imgData[rowOffset + x + 2];
      if (r < 246 || g < 246 || b < 246) {
        isWhiteRow = false;
        break;
      }
    }
    if (isWhiteRow) {
      return stopY + row;
    }
  }

  return targetY;
}

/**
 * Adds a captured HTML canvas to a jsPDF A4 portrait document at 100% full A4 width (210mm).
 * Never shrinks width to cram tall content onto 1 page; reserves a 30mm (3 cm) bottom margin
 * on each page and snaps page breaks to white gaps so text is never cut mid-line.
 */
export function addCanvasToPdfA4Fit(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  addPageBefore = false,
  options?: { fitSinglePage?: boolean }
): void {
  if (addPageBefore) {
    pdf.addPage("a4", "portrait");
  }

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const pxPerMm = canvas.width / pageWidthMm;
  const naturalHeightMm = canvas.height / pxPerMm;

  if (options?.fitSinglePage) {
    const marginY = 4;
    const maxUsableHeightMm = pageHeightMm - marginY * 2;
    const scale = naturalHeightMm > maxUsableHeightMm ? maxUsableHeightMm / naturalHeightMm : 1;
    const renderWidthMm = pageWidthMm * scale;
    const renderHeightMm = naturalHeightMm * scale;
    const offsetX = (pageWidthMm - renderWidthMm) / 2;
    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    pdf.addImage(
      imgData,
      "JPEG",
      offsetX,
      scale < 1 ? marginY : 0,
      renderWidthMm,
      Math.min(renderHeightMm, pageHeightMm),
      undefined,
      "FAST"
    );
    return;
  }

  const bottomMarginMm = 30; // 3 cm bottom margin
  const nextPageTopMarginMm = 15; // 1.5 cm top margin on continuation pages
  const firstPageMaxMm = pageHeightMm - bottomMarginMm; // 267mm

  // Fits on a single A4 page with 3cm bottom margin (2mm tolerance)
  if (naturalHeightMm <= firstPageMaxMm + 2) {
    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    pdf.addImage(
      imgData,
      "JPEG",
      0,
      0,
      pageWidthMm,
      Math.min(naturalHeightMm, pageHeightMm),
      undefined,
      "FAST"
    );
    return;
  }

  // Multi-page slice at exact 210mm width with 30mm bottom margin & clean row breaks
  let offsetY = 0;
  let pageIndex = 0;

  while (offsetY < canvas.height) {
    const remainingPx = canvas.height - offsetY;
    if (pageIndex > 0 && remainingPx < 16) break;

    const topMarginMm = pageIndex === 0 ? 0 : nextPageTopMarginMm;
    const usableHeightMm = pageHeightMm - topMarginMm - bottomMarginMm;
    const maxSlicePx = Math.floor(usableHeightMm * pxPerMm);

    let sliceHeightPx = Math.min(maxSlicePx, remainingPx);
    if (remainingPx > maxSlicePx) {
      const idealBreakY = offsetY + maxSlicePx;
      const cleanY = findCleanBreakY(
        canvas,
        idealBreakY,
        offsetY + Math.floor(maxSlicePx * 0.55),
        Math.floor(28 * pxPerMm)
      );
      if (cleanY > offsetY + 40) {
        sliceHeightPx = cleanY - offsetY;
      }
    }

    const sliceCanvas = document.createElement("canvas");
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeightPx;

    const ctx = sliceCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        offsetY,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx
      );
    }

    if (pageIndex > 0) {
      pdf.addPage("a4", "portrait");
    }

    const sliceHeightMm = sliceHeightPx / pxPerMm;
    const sliceImg = sliceCanvas.toDataURL("image/jpeg", 0.95);
    pdf.addImage(
      sliceImg,
      "JPEG",
      0,
      topMarginMm,
      pageWidthMm,
      sliceHeightMm,
      undefined,
      "FAST"
    );

    offsetY += sliceHeightPx;
    pageIndex++;
  }
}

/**
 * Mengembalikan Nomor Induk rapot siswa (prioritas: nomorInduk manual dari Admin, fallback: username, lalu fallback opsional).
 */
export function resolveStudentNomorInduk(
  student?: { nomorInduk?: string; username?: string } | null,
  fallback?: string
): string {
  const manual = student?.nomorInduk?.trim();
  if (manual) return manual;
  const uname = student?.username?.trim();
  if (uname) return uname;
  const fb = fallback?.trim();
  return fb || "-";
}

/**
 * Menentukan apakah sebuah assignment/penugasan termasuk kategori Ujian (termasuk variasi penamaan).
 */
export function isUjianAssignment(a: any): boolean {
  const cat = String(a?.category || "").trim().toLowerCase();
  const typ = String(a?.type || a?.quizType || "").trim().toLowerCase();
  return (
    cat.includes("ujian") ||
    cat.includes("ikhtibar") ||
    cat === "uts" ||
    cat === "uas" ||
    typ === "ujian" ||
    typ === "ikhtibar"
  );
}

/**
 * Mengekstrak nilai numerik dari record student_answers secara aman (mendukung number maupun string angka).
 */
export function extractAnswerScore(ans: any): number | null {
  if (!ans || typeof ans !== "object") return null;
  const candidates = [ans.score, ans.finalScore, ans.grade];
  for (const val of candidates) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (typeof val === "string" && val.trim() !== "") {
      const parsed = Number(val.trim());
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

/**
 * Mencocokkan targetClass (termasuk targetClasses array, string multi-kelas seperti "MTI 4 & 5", atau "Semua MTI")
 * dengan kelas santri.
 */
export function matchesStudentTargetClass(
  assignment: any,
  equivalents: string[],
  canonicalClass: string,
  studentCategory?: string
): boolean {
  const targetList: string[] = [];
  if (typeof assignment?.targetClass === "string" && assignment.targetClass.trim()) {
    targetList.push(assignment.targetClass.trim());
  }
  if (Array.isArray(assignment?.targetClasses)) {
    for (const tc of assignment.targetClasses) {
      if (typeof tc === "string" && tc.trim()) targetList.push(tc.trim());
    }
  }
  if (typeof assignment?.className === "string" && assignment.className.trim()) {
    targetList.push(assignment.className.trim());
  }

  const isMTIStudent =
    canonicalClass.toUpperCase().includes("MTI") ||
    (studentCategory || "").toUpperCase() === "MTI";
  const isSMAStudent =
    canonicalClass.toUpperCase().includes("SMA") ||
    (studentCategory || "").toUpperCase() === "SMA";

  for (const rawTarget of targetList) {
    const lower = rawTarget.toLowerCase();
    if (lower === "semua" || lower === "all" || lower === "semua kelas") return true;
    if (isMTIStudent && (lower === "mti" || lower === "semua mti" || lower === "semua kelas mti")) {
      return true;
    }
    if (isSMAStudent && (lower === "sma" || lower === "semua sma" || lower === "semua kelas sma")) {
      return true;
    }

    if (equivalents.includes(rawTarget)) return true;
    const normSingle = normalizeClassName(rawTarget, studentCategory);
    if (equivalents.includes(normSingle) || normSingle === canonicalClass) return true;

    // Handle combined targets like "MTI 4 & 5", "MTI - Angkatan 4, MTI - Angkatan 5", "Angkatan 4/5"
    const parts = rawTarget.split(/[,&/]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      const prefixMatch = rawTarget.match(/^(MTI|SMA|SD|TK|Marwah|Angkatan)\b/i);
      const prefix = prefixMatch ? prefixMatch[1] : "";
      for (const part of parts) {
        const candidate = /^\d+$/.test(part) && prefix ? `${prefix} ${part}` : part;
        const normPart = normalizeClassName(candidate, studentCategory);
        if (equivalents.includes(candidate) || equivalents.includes(normPart) || normPart === canonicalClass) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Mencari jawaban terbaik milik santri untuk sebuah assignment/ujian
 * (mencocokkan assignmentId, quizId, dan fallback judul kuis; memprioritaskan nilai numerik tertinggi/terbaru).
 */
export function findBestStudentAnswer(answers: any[], assignment: any): any | null {
  if (!Array.isArray(answers) || answers.length === 0 || !assignment) return null;

  const aTitle = String(assignment.quizTitle || assignment.title || "").trim().toLowerCase();
  const matches = answers.filter((ans) => {
    if (ans.assignmentId && ans.assignmentId === assignment.id) return true;
    if (assignment.quizId && (ans.quizId === assignment.quizId || ans.assignmentId === assignment.quizId)) {
      return true;
    }
    const ansTitle = String(ans.quizTitle || "").trim().toLowerCase();
    if (aTitle && ansTitle && aTitle === ansTitle) return true;
    return false;
  });

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  return matches.reduce((best, cur) => {
    const bestScore = extractAnswerScore(best);
    const curScore = extractAnswerScore(cur);
    if (curScore !== null && bestScore === null) return cur;
    if (curScore === null && bestScore !== null) return best;
    if (curScore !== null && bestScore !== null && curScore !== bestScore) {
      return curScore > bestScore ? cur : best;
    }
    const curTime = Number(cur.submittedAt || cur.timestamp || 0);
    const bestTime = Number(best.submittedAt || best.timestamp || 0);
    return curTime >= bestTime ? cur : best;
  });
}

export const SD_HABITUATION_RATINGS = [
  "Berkembang dengan Baik",
  "Berkembang Sesuai Harapan",
  "Memerlukan Pendampingan",
] as const;

export const DEFAULT_SD_HABITUATION_ASPECTS = [
  "Adab Islami",
  "Adab kepada Guru dan Teman",
  "Kedisiplinan",
  "Kemandirian",
  "Tanggung Jawab dan Kepedulian",
  "Pengendalian Diri",
] as const;

const SD_HABITUATION_RATING_TEMPLATES: Record<
  string,
  { berkembangBaik: string; sesuaiHarapan: string; perluPendampingan: string }
> = {
  "adab islami": {
    berkembangBaik:
      "Terbiasa mengucapkan salam, membaca doa, mengikuti dzikir pagi, dan melaksanakan pembiasaan ibadah dengan tertib dan mandiri.",
    sesuaiHarapan:
      "Mulai terbiasa mengikuti pembiasaan ibadah dan adab Islami, meskipun terkadang masih perlu diingatkan.",
    perluPendampingan:
      "Masih memerlukan arahan dan pendampingan dalam mengikuti pembiasaan ibadah dan menerapkan adab Islami.",
  },
  "adab kepada guru dan teman": {
    berkembangBaik:
      "Menunjukkan sikap hormat kepada guru, berbicara santun, menghargai teman, mau berbagi, dan tidak mengganggu orang lain.",
    sesuaiHarapan:
      "Mulai menunjukkan sikap santun kepada guru dan teman, meskipun terkadang masih perlu diingatkan.",
    perluPendampingan:
      "Masih memerlukan arahan dalam berbicara santun, menghargai teman, mengikuti arahan guru, dan menjaga sikap dalam pergaulan.",
  },
  kedisiplinan: {
    berkembangBaik:
      "Terbiasa mengikuti aturan sekolah, datang tepat waktu, tertib dalam kegiatan, dan mengikuti instruksi guru.",
    sesuaiHarapan:
      "Mulai terbiasa mengikuti aturan dan kegiatan sekolah, meskipun terkadang masih perlu diingatkan.",
    perluPendampingan:
      "Masih memerlukan arahan secara berulang untuk mengikuti aturan, tertib dalam kegiatan, dan menjalankan instruksi guru.",
  },
  kemandirian: {
    berkembangBaik:
      "Mampu menyiapkan dan merapikan perlengkapan sendiri, menjaga barang pribadi, serta melakukan kegiatan sehari-hari secara mandiri.",
    sesuaiHarapan:
      "Mulai mampu melakukan kegiatan pribadi secara mandiri, meskipun masih membutuhkan bantuan dalam beberapa hal.",
    perluPendampingan:
      "Masih memerlukan bantuan dan arahan dalam menyiapkan perlengkapan, merapikan barang, dan melakukan kegiatan pribadi.",
  },
  "tanggung jawab dan kepedulian": {
    berkembangBaik:
      "Menyelesaikan tugas, menjaga barang pribadi, menjaga kebersihan, dan menunjukkan kepedulian terhadap teman serta lingkungan.",
    sesuaiHarapan:
      "Mulai menunjukkan tanggung jawab terhadap tugas dan barang pribadi, meskipun terkadang masih perlu diingatkan.",
    perluPendampingan:
      "Masih memerlukan arahan untuk menyelesaikan tugas, menjaga barang pribadi, dan membiasakan diri menjaga kebersihan lingkungan.",
  },
  "pengendalian diri": {
    berkembangBaik:
      "Mampu menunggu giliran, mengendalikan emosi, menerima arahan, dan mengikuti kegiatan tanpa mengganggu orang lain.",
    sesuaiHarapan:
      "Mulai mampu menunggu giliran dan mengendalikan emosi, meskipun terkadang masih membutuhkan pengingat.",
    perluPendampingan:
      "Masih memerlukan bantuan untuk mengelola emosi, menunggu giliran, menerima arahan, dan mengendalikan perilaku saat bermain maupun belajar.",
  },
};

const ALL_SD_HABITUATION_AUTO_NOTES = new Set(
  Object.values(SD_HABITUATION_RATING_TEMPLATES).flatMap((item) => [
    item.berkembangBaik,
    item.sesuaiHarapan,
    item.perluPendampingan,
  ])
);

/**
 * Normalizes SD habituation category ratings (including legacy labels) into the 3 official categories.
 */
export function normalizeSDHabituationRating(rating?: string | null): string {
  const r = (rating || "").trim().toLowerCase();
  if (r === "berkembang dengan baik" || r === "sangat baik") {
    return "Berkembang dengan Baik";
  }
  if (r === "berkembang sesuai harapan" || r === "baik") {
    return "Berkembang Sesuai Harapan";
  }
  if (r === "memerlukan pendampingan" || r === "cukup" || r === "perlu bimbingan") {
    return "Memerlukan Pendampingan";
  }
  return "Berkembang dengan Baik";
}

/**
 * Normalizes SD habituation aspect names into the official casing/spelling.
 */
export function normalizeSDHabituationAspect(aspect?: string | null): string {
  const trimmed = (aspect || "").trim();
  const lower = trimmed.toLowerCase();
  if (lower === "adab islami") return "Adab Islami";
  if (lower === "adab kepada guru dan teman") return "Adab kepada Guru dan Teman";
  if (lower === "kedisiplinan") return "Kedisiplinan";
  if (lower === "kemandirian") return "Kemandirian";
  if (lower === "tanggungjawab dan kepedulian" || lower === "tanggung jawab dan kepedulian") {
    return "Tanggung Jawab dan Kepedulian";
  }
  if (lower === "pengendalian diri") return "Pengendalian Diri";
  return trimmed;
}

function getGenericSDHabituationNote(aspect: string, rating: string): string {
  const cleanAspect = (aspect || "pembiasaan harian").trim().toLowerCase();
  const normRating = normalizeSDHabituationRating(rating);
  if (normRating === "Berkembang dengan Baik") {
    return `Terbiasa menunjukkan ${cleanAspect} dengan tertib dan konsisten dalam kegiatan sekolah.`;
  }
  if (normRating === "Berkembang Sesuai Harapan") {
    return `Mulai terbiasa menunjukkan ${cleanAspect}, meskipun terkadang masih perlu diingatkan.`;
  }
  return `Masih memerlukan arahan dan pendampingan dalam membiasakan ${cleanAspect}.`;
}

/**
 * Generates an official Indonesian description matching the SD habituation aspect and category.
 */
export function getSDHabituationAutoNote(aspect: string, rating: string): string {
  const key = normalizeSDHabituationAspect(aspect).toLowerCase();
  const normRating = normalizeSDHabituationRating(rating);
  const template = SD_HABITUATION_RATING_TEMPLATES[key];
  if (!template) {
    return getGenericSDHabituationNote(aspect, normRating);
  }
  if (normRating === "Berkembang dengan Baik") return template.berkembangBaik;
  if (normRating === "Berkembang Sesuai Harapan") return template.sesuaiHarapan;
  return template.perluPendampingan;
}

/**
 * Checks whether a habituation note is empty, "-", or matches a built-in auto-generated template.
 */
export function isAutoGeneratedSDHabituationNote(aspect: string, note?: string | null): boolean {
  const trimmed = (note || "").trim();
  if (!trimmed || trimmed === "-") return true;
  if (ALL_SD_HABITUATION_AUTO_NOTES.has(trimmed)) return true;
  const cleanAspect = (aspect || "pembiasaan harian").trim().toLowerCase();
  return (
    trimmed.startsWith(`Terbiasa menunjukkan ${cleanAspect}`) ||
    trimmed.startsWith(`Mulai terbiasa menunjukkan ${cleanAspect}`) ||
    trimmed.startsWith(`Masih memerlukan arahan dan pendampingan dalam membiasakan ${cleanAspect}`)
  );
}

export function resolveSDHabituationRows(
  existing?: Array<{ aspect: string; rating: string; note?: string }> | null
): Array<{ aspect: string; rating: string; note: string }> {
  if (Array.isArray(existing) && existing.length > 0) {
    const normalizedRows = existing.map((item) => {
      const aspect = normalizeSDHabituationAspect(item.aspect);
      const rating = normalizeSDHabituationRating(item.rating);
      const rawNote = (item.note || "").trim();
      const useAuto = !rawNote || rawNote === "-";
      return {
        aspect,
        rating,
        note: useAuto ? getSDHabituationAutoNote(aspect, rating) : rawNote,
      };
    });

    const hasAdabIslami = normalizedRows.some(
      (r) => r.aspect.toLowerCase() === "adab islami"
    );
    if (!hasAdabIslami) {
      const guruTemanRow = normalizedRows.find(
        (r) => r.aspect.toLowerCase() === "adab kepada guru dan teman"
      );
      const initialRating = guruTemanRow?.rating || "Berkembang dengan Baik";
      normalizedRows.unshift({
        aspect: "Adab Islami",
        rating: initialRating,
        note: getSDHabituationAutoNote("Adab Islami", initialRating),
      });
    }

    return normalizedRows;
  }

  return DEFAULT_SD_HABITUATION_ASPECTS.map((aspect) => ({
    aspect,
    rating: "Berkembang dengan Baik",
    note: getSDHabituationAutoNote(aspect, "Berkembang dengan Baik"),
  }));
}
