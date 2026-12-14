/**
 * Shared Kalender Akademik (Kaldik) helpers for journal-exemption detection
 * across Admin, Guru, Action Center, and Reminder Cron workflows.
 */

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
