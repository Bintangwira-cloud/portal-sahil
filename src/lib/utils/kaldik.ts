/**
 * Shared Kalender Akademik (Kaldik) helpers for journal-exemption detection
 * and automatic active semester / academic year resolution.
 */

import { getAcademicYear, getWIBDate, getWIBDateString } from "@/lib/utils/date";

export interface KaldikJournalExemptEventLike {
  id?: string;
  title?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
  targetLevel?: string;
  exemptJournal?: boolean;
  notes?: string;
  description?: string;
}

const SPECIAL_NON_KBM_KEYWORDS = [
  "classmeeting",
  "class meeting",
  "class-meeting",
  "classmet",
  "rihlah",
  "outing",
  "study tour",
  "field trip",
  "pembagian rapot",
  "pembagian raport",
  "penerimaan rapot",
  "ambil rapot",
  "rapotan",
  "haflah",
  "wisuda",
  "pelepasan",
  "perpisahan",
  "lomba",
  "perlombaan",
  "porseni",
  "pekan olahraga",
  "dauroh",
  "daurah",
  "pesantren kilat",
  "sanlat",
  "mpls",
  "matsama",
  "ta'aruf",
  "taaruf",
  "orientasi",
  "mabit",
  "baksos",
  "bakti sosial",
  "rapat guru",
  "rapat kerja",
  "raker",
  "workshop",
  "pelatihan",
  "karantina",
  "mukhayyam",
  "kemah",
  "ekspo",
  "pameran",
  "pelantikan",
  "pengajian akbar",
  "tablig akbar",
  "tabligh akbar",
  "halal bihalal",
  "acara khusus",
] as const;

/**
 * Checks whether an agenda title clearly describes a special non-KBM event
 * (e.g. Classmeeting, Rihlah, Pembagian Rapot, Haflah, Dauroh) where regular KBM journals are not expected.
 */
export function isSpecialNonKbmAgendaTitle(title?: string): boolean {
  const lower = (title || "").toLowerCase().trim();
  if (!lower) return false;
  return SPECIAL_NON_KBM_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * Determines whether a Kaldik event exempts teachers from mandatory daily KBM journals.
 * Holidays ("libur") and exam weeks ("ujian") are always exempt; other categories respect
 * the explicit `exemptJournal` flag or fall back to matching known special non-KBM titles.
 */
export function isKaldikEventJournalExempt(event: KaldikJournalExemptEventLike): boolean {
  if (event.type === "libur" || event.type === "ujian") return true;
  if (typeof event.exemptJournal === "boolean") return event.exemptJournal;
  return isSpecialNonKbmAgendaTitle(event.title);
}

/**
 * Checks whether a Kaldik `targetLevel` applies globally or matches a specific class/category.
 */
export function doesKaldikTargetMatch(targetLevel?: string, classOrCategory?: string): boolean {
  const level = (targetLevel || "").trim().toLowerCase();
  if (!level || level === "semua") return true;
  if (!classOrCategory) return false;
  const check = classOrCategory.trim().toLowerCase();
  return check === level || check.includes(level);
}

/**
 * Checks whether a Kaldik event spans the given `YYYY-MM-DD` date string.
 */
export function isKaldikEventActiveOnDate(
  event: KaldikJournalExemptEventLike,
  dateStr: string
): boolean {
  const start = (event.startDate || "").trim();
  const end = (event.endDate || start).trim();
  return Boolean(start && dateStr >= start && dateStr <= end);
}

/**
 * Finds the first active journal-exempt Kaldik event on `dateStr` matching `classOrCategory`.
 */
export function findJournalExemptKaldikEvent<T extends KaldikJournalExemptEventLike>(
  events: T[],
  dateStr: string,
  classOrCategory?: string
): T | undefined {
  return events.find(
    (ev) =>
      isKaldikEventJournalExempt(ev) &&
      isKaldikEventActiveOnDate(ev, dateStr) &&
      doesKaldikTargetMatch(ev.targetLevel, classOrCategory)
  );
}

/**
 * Returns a human-readable category label for a journal-exempt Kaldik event.
 */
export function getKaldikExemptLabel(event?: KaldikJournalExemptEventLike | null): string {
  if (event?.type === "libur") return "Hari Libur";
  if (event?.type === "ujian") return "Pekan Ujian";
  return "Agenda Khusus";
}

export interface ActiveAcademicPeriod {
  academicYear: string;
  semesterNumber: 1 | 2;
  semesterName: "Ganjil" | "Genap";
  semesterLabel: string;
  shortSemesterLabel: string;
  source: "kaldik" | "calendar";
  matchedEventTitle?: string;
}

function extractSemesterFromText(text?: string): 1 | 2 | null {
  if (!text) return null;
  const normalized = text.toLowerCase();
  if (/\b(genap|semester\s*2|sem\.?\s*2|pat|akhir\s*tahun)\b/.test(normalized)) {
    return 2;
  }
  if (/\b(ganjil|semester\s*1|sem\.?\s*1|pas)\b/.test(normalized)) {
    return 1;
  }
  return null;
}

function extractAcademicYearFromText(text?: string): string | null {
  if (!text) return null;
  const match = text.match(/\b(20\d{2})\s*\/\s*(20\d{2})\b/);
  if (!match) return null;
  return `${match[1]}/${match[2]}`;
}

/**
 * Automatically determines the active semester (1=Ganjil / 2=Genap) and academic year
 * from Kaldik events for the current WIB month/date, falling back to the standard
 * Indonesian academic calendar (Jul–Dec = Semester 1 Ganjil, Jan–Jun = Semester 2 Genap).
 */
export function resolveActiveAcademicPeriod(
  events: KaldikJournalExemptEventLike[] = [],
  targetLevel?: string,
  referenceDate?: Date | number | string
): ActiveAcademicPeriod {
  const todayStr = getWIBDateString(referenceDate);
  const currentMonth = todayStr.slice(0, 7); // YYYY-MM
  const wibDate = getWIBDate(referenceDate);
  const monthNum = wibDate.getMonth() + 1;
  const defaultAcademicYear = getAcademicYear(referenceDate);
  const defaultSemesterNumber: 1 | 2 = monthNum >= 7 ? 1 : 2;
  const academicStartYear = defaultAcademicYear.split("/")[0];
  const academicWindowStart = `${academicStartYear}-07-01`;

  const scopedEvents = events.filter((ev) => {
    if (!ev.startDate) return false;
    return targetLevel ? doesKaldikTargetMatch(ev.targetLevel, targetLevel) : true;
  });

  const getEventText = (ev: KaldikJournalExemptEventLike) =>
    `${ev.title || ""} ${ev.notes || ""} ${ev.description || ""}`.trim();

  // 1. Active event spanning today with explicit semester signal
  const activeToday = scopedEvents.find(
    (ev) => isKaldikEventActiveOnDate(ev, todayStr) && extractSemesterFromText(getEventText(ev)) !== null
  );

  // 2. Event in the same month (YYYY-MM) with explicit semester signal
  const sameMonthEvents = scopedEvents
    .filter((ev) => {
      const start = ev.startDate || "";
      const end = ev.endDate || start;
      const inSameMonth =
        start.startsWith(currentMonth) ||
        end.startsWith(currentMonth) ||
        (start <= `${currentMonth}-31` && end >= `${currentMonth}-01`);
      return inSameMonth && extractSemesterFromText(getEventText(ev)) !== null;
    })
    .sort((a, b) => (b.startDate || "").localeCompare(a.startDate || ""));

  // 3. Most recent past/started event within the current academic year
  const recentInYear = scopedEvents
    .filter((ev) => {
      const start = ev.startDate || "";
      return (
        start >= academicWindowStart &&
        start <= todayStr &&
        extractSemesterFromText(getEventText(ev)) !== null
      );
    })
    .sort((a, b) => (b.startDate || "").localeCompare(a.startDate || ""));

  const matched = activeToday || sameMonthEvents[0] || recentInYear[0];
  const matchedText = matched ? getEventText(matched) : "";
  const semesterNumber = (matched ? extractSemesterFromText(matchedText) : null) ?? defaultSemesterNumber;
  const academicYear = (matched ? extractAcademicYearFromText(matchedText) : null) ?? defaultAcademicYear;
  const semesterName = semesterNumber === 1 ? "Ganjil" : "Genap";

  return {
    academicYear,
    semesterNumber,
    semesterName,
    semesterLabel: `Semester ${semesterNumber} (${semesterName})`,
    shortSemesterLabel: `Semester ${semesterName}`,
    source: matched ? "kaldik" : "calendar",
    matchedEventTitle: matched?.title,
  };
}
