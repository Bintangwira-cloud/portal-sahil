/**
 * Standardized Date and Time utilities for Asia/Jakarta (WIB, UTC+7)
 * Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)
 */

export const TIMEZONE_WIB = "Asia/Jakarta";

export const INDONESIAN_DAYS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu"
] as const;

export const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember"
] as const;

/**
 * Returns a new Date object representing the given time in Asia/Jakarta timezone
 */
export function getWIBDate(input?: Date | number | string): Date {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    const [y, m, d] = input.trim().split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }
  const baseDate = input ? new Date(input) : new Date();
  if (isNaN(baseDate.getTime())) {
    return new Date();
  }
  // Convert UTC/Server time to Asia/Jakarta
  const wibString = baseDate.toLocaleString("en-US", { timeZone: TIMEZONE_WIB });
  return new Date(wibString);
}

/**
 * Returns formatted date string "YYYY-MM-DD" in Asia/Jakarta timezone
 * Safe against UTC midnight offset discrepancies
 */
export function getWIBDateString(input?: Date | number | string): string {
  const d = getWIBDate(input);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns formatted time string "HH:mm:ss" in Asia/Jakarta timezone
 */
export function getWIBTimeString(input?: Date | number | string): string {
  const d = getWIBDate(input);
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Returns formatted time string "HH:mm" in Asia/Jakarta timezone
 */
export function getWIBTimeHourMinute(input?: Date | number | string): string {
  const d = getWIBDate(input);
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Returns current day name in Indonesian ("Senin", "Selasa", etc.) in Asia/Jakarta
 */
export function getWIBDayName(input?: Date | number | string): string {
  const d = getWIBDate(input);
  const dayIndex = d.getDay();
  return INDONESIAN_DAYS[dayIndex];
}

/**
 * Returns human-readable Indonesian date format, e.g. "28 Agustus 2026"
 */
export function formatIndonesianDate(input?: Date | number | string): string {
  const d = getWIBDate(input);
  const day = d.getDate();
  const month = INDONESIAN_MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Returns human-readable Indonesian date format with day name, e.g. "Jumat, 28 Agustus 2026"
 */
const LEGACY_RAPOT_DATES = new Set([
  "semarang, 20 desember 2024",
  "semarang, 03 januari 2026",
]);

export function getTodayRapotDatePlace(city = "Semarang"): string {
  const cleanCity = (city || "Semarang").trim() || "Semarang";
  return `${cleanCity}, ${formatIndonesianDate()}`;
}

export function formatRapotDatePlaceFromISO(isoDate?: string, city = "Semarang"): string {
  const trimmed = (isoDate || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return "";
  const cleanCity = (city || "Semarang").trim() || "Semarang";
  return `${cleanCity}, ${formatIndonesianDate(trimmed)}`;
}

export function resolveRapotDatePlace(
  saved?: string,
  city = "Semarang",
  unitSignatureDate?: string
): string {
  const configured = formatRapotDatePlaceFromISO(unitSignatureDate, city);
  if (configured) return configured;

  const trimmed = (saved || "").trim();
  if (!trimmed || LEGACY_RAPOT_DATES.has(trimmed.toLowerCase())) {
    return getTodayRapotDatePlace(city);
  }
  return trimmed;
}

export function resolveTKReportDate(saved?: string, unitSignatureDate?: string): string {
  const unitTrimmed = (unitSignatureDate || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(unitTrimmed)) {
    return unitTrimmed;
  }
  const savedTrimmed = (saved || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(savedTrimmed)) {
    return savedTrimmed;
  }
  return getWIBDateString();
}

export function formatIndonesianDateWithDay(input?: Date | number | string): string {
  if (!input) return "-";
  const d = getWIBDate(input);
  const dayName = INDONESIAN_DAYS[d.getDay()];
  const day = d.getDate();
  const month = INDONESIAN_MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${dayName}, ${day} ${month} ${year}`;
}

export interface WeekDayInfo {
  dateStr: string;
  dayName: "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat";
  isPastOrToday: boolean;
}

export interface WeekInfo {
  startDateStr: string;
  endDateStr: string;
  formattedRange: string;
  days: WeekDayInfo[];
}

/**
 * Returns structured Monday-to-Friday week information for Asia/Jakarta (WIB)
 * offsetWeeks = 0 for current week, -1 for previous week, +1 for next week
 */
export function getWIBWeekInfo(offsetWeeks = 0): WeekInfo {
  const now = getWIBDate();
  const todayStr = getWIBDateString(now);

  const dayOfWeek = now.getDay(); // 0 (Sun) - 6 (Sat)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + (offsetWeeks * 7), 12, 0, 0);

  const schoolDays: ("Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat")[] = [
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat"
  ];

  const days: WeekDayInfo[] = [];
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 12, 0, 0);
    const dStr = getWIBDateString(d);
    days.push({
      dateStr: dStr,
      dayName: schoolDays[i],
      isPastOrToday: dStr <= todayStr
    });
  }

  const startDay = days[0];
  const endDay = days[4];
  const formattedRange = `${formatIndonesianDate(startDay.dateStr)} - ${formatIndonesianDate(endDay.dateStr)}`;

  return {
    startDateStr: startDay.dateStr,
    endDateStr: endDay.dateStr,
    formattedRange,
    days
  };
}

/**
 * Evaluates whether a given time is late based on 07:30 WIB standard cutoff
 */
export function isLateForSchool(timeStr?: string, cutoff = "07:30"): boolean {
  const currentTime = timeStr || getWIBTimeHourMinute();
  const [currH, currM] = currentTime.split(":").map(Number);
  const [cutH, cutM] = cutoff.split(":").map(Number);

  if (currH > cutH) return true;
  if (currH === cutH && currM > cutM) return true;
  return false;
}

/**
 * Returns Academic Year string, e.g., "2025/2026" based on July (month 7) turnover
 */
export function getAcademicYear(input?: Date | number | string): string {
  const d = getWIBDate(input);
  const month = d.getMonth() + 1; // 1-12
  const year = d.getFullYear();
  return month < 7 ? `${year - 1}/${year}` : `${year}/${year + 1}`;
}

/**
 * Parses any schedule session time string or slot identifier into total minutes from midnight (0 - 1440)
 * Handles:
 * - "07.30 - 08.10 WIB", "08:15 - 09:45"
 * - "Ba'da Maghrib - Isya / 19.45 WIB", "18.15 - 19.30"
 * - "Ba'da Subuh - 06.30 WIB"
 * - Slot IDs: "s0", "s1", "s2", "s3", "s4", "s5", "s6", "mti_s5", "sd_s1", "tk_s1", "j1", "j2", "j4_sma"
 * - Keywords: "subuh", "pagi", "bidayatul", "dhuha", "dhuhur", "dzuhur", "siang", "ashar", "maghrib", "isya", "malam"
 */
export function getScheduleSlotStartMinutes(slot: {
  timeStr?: string;
  time?: string;
  slotId?: string;
  id?: string;
  name?: string;
  slotName?: string;
}): number {
  const timeText = (slot.timeStr || slot.time || "").trim();
  const slotId = (slot.slotId || slot.id || "").toLowerCase().trim();
  const nameText = (slot.name || slot.slotName || "").toLowerCase().trim();

  // 1. Try matching explicit time range first, e.g. "07.30 - 08.10" or "07:30"
  if (timeText) {
    const rangeMatch = timeText.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);
    if (rangeMatch) {
      const h = parseInt(rangeMatch[1], 10);
      const m = parseInt(rangeMatch[2], 10);
      if (!isNaN(h) && !isNaN(m)) return h * 60 + m;
    }

    const singleMatch = timeText.match(/(\d{1,2})[.:](\d{2})/);
    if (singleMatch) {
      const h = parseInt(singleMatch[1], 10);
      const m = parseInt(singleMatch[2], 10);
      if (!isNaN(h) && !isNaN(m)) return h * 60 + m;
    }
  }

  // 2. Fallback to Known Slot IDs
  const SLOT_ID_MINUTES: Record<string, number> = {
    s0: 7 * 60 + 30, // 07.30 Bidayatul Yaum
    s1: 8 * 60 + 15, // 08.15 Sesi 1
    s2: 10 * 60 + 15, // 10.15 Sesi 2
    s3: 12 * 60 + 30, // 12.30 Sesi 3
    s4: 14 * 60 + 0,  // 14.00 Sesi 4
    s5: 15 * 60 + 30, // 15.30 Sesi 5
    s6: 16 * 60 + 30, // 16.30 Sesi 6
    j1: 7 * 60 + 30, // 07.30
    j2: 9 * 60 + 30, // 09.30
    j3: 10 * 60 + 45, // 10.45
    j4: 13 * 60 + 0, // 13.00
    j4_sma: 13 * 60 + 0, // 13.00
    j5: 15 * 60 + 30, // 15.30
    sd_1: 7 * 60 + 0, // 07.00
    sd_2: 7 * 60 + 30, // 07.30
    sd_3: 8 * 60 + 0, // 08.00
    sd_4: 8 * 60 + 35, // 08.35
    sd_break: 9 * 60 + 10, // 09.10
    sd_5: 9 * 60 + 30, // 09.30
    sd_6: 10 * 60 + 5, // 10.05
    sd_7: 10 * 60 + 40, // 10.40
    sd_8: 11 * 60 + 15, // 11.15
    sd_9: 11 * 60 + 50, // 11.50
    sd_s1: 7 * 60 + 30,
    sd_s2: 9 * 60 + 30,
    sd_s3: 11 * 60 + 30,
    sd_j1: 7 * 60 + 30,
    sd_j2: 9 * 60 + 30,
    tk_s1: 7 * 60 + 30,
    tk_s2: 8 * 60 + 30,
    tk_s3: 9 * 60 + 30,
    tk_j1: 7 * 60 + 30,
    tk_j2: 8 * 60 + 30,
    mti_s5: 19 * 60 + 45, // 19.45
    mti_s1: 18 * 60 + 15,
    mti_maghrib: 18 * 60 + 15,
    mti_isya: 19 * 60 + 45,
  };

  if (slotId && SLOT_ID_MINUTES[slotId] !== undefined) {
    return SLOT_ID_MINUTES[slotId];
  }

  // 3. Keyword matching in timeText or nameText
  const fullContext = `${timeText} ${nameText} ${slotId}`.toLowerCase();
  if (fullContext.includes("subuh")) return 5 * 60 + 30; // 05.30
  if (fullContext.includes("bidayatul") || fullContext.includes("pagi")) return 7 * 60 + 30; // 07.30
  if (fullContext.includes("sesi 1") || fullContext.includes("slot 1")) return 8 * 60 + 15;
  if (fullContext.includes("sesi 2") || fullContext.includes("slot 2")) return 10 * 60 + 15;
  if (fullContext.includes("sesi 3") || fullContext.includes("dhuhur") || fullContext.includes("dzuhur") || fullContext.includes("siang")) return 12 * 60 + 30;
  if (fullContext.includes("sesi 4")) return 14 * 60 + 0;
  if (fullContext.includes("ashar") || (fullContext.includes("sesi 5") && !fullContext.includes("mti"))) return 15 * 60 + 30;
  if (fullContext.includes("sesi 6")) return 16 * 60 + 30;
  if (fullContext.includes("maghrib")) return 18 * 60 + 15;
  if (fullContext.includes("isya") || fullContext.includes("malam") || fullContext.includes("mti")) return 19 * 60 + 45;

  return 9999;
}

/**
 * Standard comparator to sort any list of schedule items/slots chronologically from morning to evening (WIB)
 */
export function compareScheduleSlots(
  a: { timeStr?: string; time?: string; slotId?: string; id?: string; name?: string; slotName?: string; hari?: string },
  b: { timeStr?: string; time?: string; slotId?: string; id?: string; name?: string; slotName?: string; hari?: string }
): number {
  const dayOrder: Record<string, number> = {
    Senin: 1,
    Selasa: 2,
    Rabu: 3,
    Kamis: 4,
    Jumat: 5,
    Sabtu: 6,
    Minggu: 7,
  };

  if (a.hari && b.hari && a.hari !== b.hari) {
    const dayA = dayOrder[a.hari] || 99;
    const dayB = dayOrder[b.hari] || 99;
    if (dayA !== dayB) return dayA - dayB;
  }

  const minA = getScheduleSlotStartMinutes(a);
  const minB = getScheduleSlotStartMinutes(b);
  return minA - minB;
}

/**
 * Returns human-readable Indonesian month and year, e.g. "Oktober 2026"
 * Supports string "YYYY-MM" or "YYYY-MM-DD", Date object, or timestamp
 */
export function formatIndonesianMonthYear(input?: Date | number | string): string {
  if (!input) return "";
  if (typeof input === "string" && /^\d{4}-\d{2}/.test(input.trim())) {
    const parts = input.trim().split("-");
    const year = parts[0];
    const monthIdx = parseInt(parts[1], 10) - 1;
    const monthName = INDONESIAN_MONTHS[monthIdx] || parts[1];
    return `${monthName} ${year}`;
  }
  const d = getWIBDate(input);
  return `${INDONESIAN_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
