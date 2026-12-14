"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileQuestion,
  Loader2,
  PenTool,
  Plus,
  UserCheck,
} from "lucide-react";
import { getWIBDate, getWIBDateString, INDONESIAN_MONTHS } from "@/lib/utils/date";
import { HARI, matchSlotsToJournals, MatchableSlotItem } from "@/lib/constants";
import { isKaldikEventJournalExempt, getKaldikExemptLabel } from "@/lib/utils/kaldik";

export interface GuruCalendarSlotInput extends MatchableSlotItem {
  slotId: string;
  slotKey: string;
  slotName: string;
  timeStr: string;
  subject: string;
  className: string;
  canonicalClass: string;
  category: string;
}

export interface GuruCalendarAttendanceRecord {
  date: string;
  status: string;
  time?: string;
}

export interface GuruCalendarKaldikItem {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  type: string;
  description?: string;
  targetLevel?: string;
  exemptJournal?: boolean;
}

export interface GuruAssignmentDateEntry {
  assignment: Record<string, unknown>;
  roles: Array<"Dibuat" | "Deadline">;
}

type TeacherCalendarFilter = "semua" | "jurnal" | "tugas" | "kaldik" | "tahfidz" | "presensi";

interface GuruJournalCalendarWidgetProps {
  journals: Array<Record<string, unknown>>;
  teacherAttendance: GuruCalendarAttendanceRecord[];
  kaldikEvents: GuruCalendarKaldikItem[];
  assignments: Array<Record<string, unknown>>;
  submissionStats?: Record<string, { count: number; avgScore: number; targetCount: number }>;
  mutabaahRecords: Array<Record<string, unknown>>;
  teacherSchedulesByDay: Record<string, GuruCalendarSlotInput[]>;
  loading: boolean;
  hasAttendedToday: boolean;
  attendanceTime: string;
  markingAttendance: boolean;
  onFastAttendance: () => void;
  onOpenJournalForSlotDate: (slot: {
    className: string;
    category: string;
    slotId: string;
    subject: string;
    date: string;
  }) => void;
  onOpenNewJournalForDate: (date: string) => void;
  onOpenJournalDetail: (journal: Record<string, unknown>) => void;
  onOpenNewMutabaahForDate: (date: string) => void;
  onOpenAssignmentDetail: (assignment: Record<string, unknown>) => void;
}

const WEEKDAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

function shiftWIBDateString(baseDateStr: string, deltaDays: number): string {
  const d = getWIBDate(baseDateStr);
  d.setDate(d.getDate() + deltaDays);
  return getWIBDateString(d);
}

function normalizeDateKey(rawDate?: unknown, fallbackTs?: unknown): string {
  if (typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())) {
    return rawDate.trim();
  }
  if (typeof fallbackTs === "number" && fallbackTs > 0) {
    return getWIBDateString(fallbackTs);
  }
  return "";
}

function formatLongIndonesianDate(dateStr: string): string {
  const d = getWIBDate(dateStr);
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatShortDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const d = getWIBDate(dateStr);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function getWeekdayName(dateStr: string): string {
  const d = getWIBDate(dateStr);
  const idx = d.getDay();
  if (idx === 0 || idx === 6) return "Libur";
  return HARI[idx - 1] || "Senin";
}

function isHolidayApplicableToSlot(
  kaldikHolidayEvents: GuruCalendarKaldikItem[],
  slotCategory: string
): boolean {
  if (kaldikHolidayEvents.length === 0) return false;
  const normCat = slotCategory.trim().toLowerCase();
  return kaldikHolidayEvents.some((ev) => {
    const level = (ev.targetLevel || "").trim().toLowerCase();
    if (!level || level === "semua") return true;
    return level === normCat || normCat.includes(level) || level.includes(normCat);
  });
}

function getKaldikBadgeStyle(type: string): { label: string; badgeClass: string } {
  const t = type.toLowerCase();
  if (t === "libur") {
    return {
      label: "Libur",
      badgeClass:
        "bg-rose-50/90 text-rose-900 border-white/90 shadow-[3px_3px_8px_rgba(7,54,75,0.06),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800 dark:shadow-none",
    };
  }
  if (t === "ujian" || t.includes("ikhtibar") || t.includes("pts") || t.includes("pas")) {
    return {
      label: "Ujian",
      badgeClass:
        "bg-amber-50/90 text-amber-900 border-white/90 shadow-[3px_3px_8px_rgba(7,54,75,0.06),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800 dark:shadow-none",
    };
  }
  if (t === "rapot" || t.includes("raport")) {
    return {
      label: "Rapot",
      badgeClass:
        "bg-sky-50/90 text-sky-900 border-white/90 shadow-[3px_3px_8px_rgba(7,54,75,0.06),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800 dark:shadow-none",
    };
  }
  return {
    label: "Kegiatan",
    badgeClass:
      "bg-indigo-50/90 text-indigo-900 border-white/90 shadow-[3px_3px_8px_rgba(7,54,75,0.06),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800 dark:shadow-none",
  };
}

function getCellSurfaceStyle(
  status: string,
  isGeneralHoliday: boolean,
  hasNonHolidayKaldik: boolean
): string {
  const s = status.toLowerCase();
  if (isGeneralHoliday || s === "libur") {
    return "bg-rose-50/80 border-white/90 text-rose-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-rose-950/35 dark:border-transparent dark:text-rose-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "terlambat") {
    return "bg-amber-50/80 border-white/90 text-amber-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-amber-950/35 dark:border-transparent dark:text-amber-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "hadir") {
    return "bg-emerald-50/80 border-white/90 text-emerald-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-emerald-950/30 dark:border-transparent dark:text-emerald-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (hasNonHolidayKaldik) {
    return "bg-indigo-50/80 border-white/90 text-indigo-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-indigo-950/30 dark:border-transparent dark:text-indigo-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  return "bg-[#F6F8FC] border-white/90 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-m3-surface dark:border-transparent dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
}

export function GuruJournalCalendarWidget({
  journals,
  teacherAttendance,
  kaldikEvents,
  assignments,
  submissionStats = {},
  mutabaahRecords,
  teacherSchedulesByDay,
  loading,
  hasAttendedToday,
  attendanceTime,
  markingAttendance,
  onFastAttendance,
  onOpenJournalForSlotDate,
  onOpenNewJournalForDate,
  onOpenJournalDetail,
  onOpenNewMutabaahForDate,
  onOpenAssignmentDetail,
}: GuruJournalCalendarWidgetProps) {
  const todayStr = useMemo(() => getWIBDateString(), []);
  const yesterdayStr = useMemo(() => shiftWIBDateString(todayStr, -1), [todayStr]);
  const dayBeforeStr = useMemo(() => shiftWIBDateString(todayStr, -2), [todayStr]);

  const [layerFilter, setLayerFilter] = useState<TeacherCalendarFilter>("semua");
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [viewYear, setViewYear] = useState<number>(() => getWIBDate(todayStr).getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => getWIBDate(todayStr).getMonth());
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  const journalsByDate = useMemo(() => {
    const map = new Map<string, Array<Record<string, unknown>>>();
    for (const j of journals) {
      const key = normalizeDateKey(j.date, j.timestamp || j.createdAt);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(j);
    }
    map.forEach((list) =>
      list.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    );
    return map;
  }, [journals]);

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, GuruCalendarAttendanceRecord>();
    for (const a of teacherAttendance) {
      const key = normalizeDateKey(a.date);
      if (key) map.set(key, a);
    }
    return map;
  }, [teacherAttendance]);

  // Index each assignment on both creation date and deadline date so teacher can verify
  // whether tasks were created or due on any clicked calendar date
  const assignmentsByDate = useMemo(() => {
    const map = new Map<string, Map<string, GuruAssignmentDateEntry>>();

    const addEntry = (dateKey: string, assignment: Record<string, unknown>, role: "Dibuat" | "Deadline") => {
      if (!dateKey) return;
      const id = String(assignment.id || `${assignment.title || ""}_${dateKey}`);
      if (!map.has(dateKey)) map.set(dateKey, new Map());
      const dayMap = map.get(dateKey)!;
      const existing = dayMap.get(id);
      if (existing) {
        if (!existing.roles.includes(role)) existing.roles.push(role);
      } else {
        dayMap.set(id, { assignment, roles: [role] });
      }
    };

    for (const a of assignments) {
      const createdKey = normalizeDateKey(a.date, a.createdAt || a.timestamp);
      const deadlineKey = normalizeDateKey(a.deadline);
      if (createdKey) addEntry(createdKey, a, "Dibuat");
      if (deadlineKey) addEntry(deadlineKey, a, "Deadline");
    }

    const result = new Map<string, GuruAssignmentDateEntry[]>();
    map.forEach((dayMap, dateKey) => {
      result.set(dateKey, Array.from(dayMap.values()));
    });
    return result;
  }, [assignments]);

  const mutabaahByDate = useMemo(() => {
    const map = new Map<string, Array<Record<string, unknown>>>();
    for (const m of mutabaahRecords) {
      const key = normalizeDateKey(m.date, m.updatedAt || m.timestamp);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(m);
    }
    return map;
  }, [mutabaahRecords]);

  const getKaldikForDate = (dateStr: string): GuruCalendarKaldikItem[] => {
    return kaldikEvents.filter((ev) => {
      const st = ev.startDate;
      const en = ev.endDate || ev.startDate;
      return Boolean(st && dateStr >= st && dateStr <= en);
    });
  };

  const monthKaldikEvents = useMemo(() => {
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    const monthStart = `${monthPrefix}-01`;
    const lastDayNum = new Date(viewYear, viewMonth + 1, 0).getDate();
    const monthEnd = `${monthPrefix}-${String(lastDayNum).padStart(2, "0")}`;

    return kaldikEvents
      .filter((ev) => {
        const st = ev.startDate;
        const en = ev.endDate || ev.startDate;
        return Boolean(st && st <= monthEnd && en >= monthStart);
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [kaldikEvents, viewYear, viewMonth]);

  const getDaySlotAudit = (dateStr: string) => {
    const weekday = getWeekdayName(dateStr);
    const kaldik = getKaldikForDate(dateStr);
    const holidayEvents = kaldik.filter((k) => k.type === "libur");
    const journalExemptEvents = kaldik.filter((k) => isKaldikEventJournalExempt(k));
    const isGeneralHoliday =
      weekday === "Libur" ||
      holidayEvents.some(
        (k) => !k.targetLevel || k.targetLevel.trim().toLowerCase() === "semua"
      );
    const isGeneralExempt =
      isGeneralHoliday ||
      journalExemptEvents.some(
        (k) => !k.targetLevel || k.targetLevel.trim().toLowerCase() === "semua"
      );

    const rawSlots = weekday === "Libur" ? [] : teacherSchedulesByDay[weekday] || [];
    const daySlots = rawSlots.filter((slot) => !isHolidayApplicableToSlot(journalExemptEvents, slot.category));
    const nonHolidayExemptEvent = !isGeneralHoliday
      ? journalExemptEvents.find((k) => k.type !== "libur")
      : undefined;
    const isExamWeekExempt =
      !isGeneralHoliday &&
      (journalExemptEvents.some((k) => k.type === "ujian") &&
        (isGeneralExempt || (rawSlots.length > 0 && daySlots.length === 0)));
    const isSpecialAgendaExempt = Boolean(
      nonHolidayExemptEvent &&
        !isExamWeekExempt &&
        (isGeneralExempt || (rawSlots.length > 0 && daySlots.length === 0))
    );
    const isEffectiveHoliday =
      weekday === "Libur" || (rawSlots.length > 0 && daySlots.length === 0) || isGeneralExempt;

    const dayJournals = journalsByDate.get(dateStr) || [];

    const { filledSlots } = matchSlotsToJournals(
      daySlots,
      dayJournals as Array<{ id: string; subject?: string; className?: string; slotId?: string }>
    );

    const matchedJournalIds = new Set<string>();
    filledSlots.forEach((j) => {
      if (j?.id) matchedJournalIds.add(String(j.id));
    });

    const missingCount =
      dateStr <= todayStr ? Math.max(0, daySlots.length - filledSlots.size) : 0;

    return {
      weekday,
      kaldik,
      nonHolidayKaldik: kaldik.filter((k) => k.type !== "libur"),
      isHoliday: isEffectiveHoliday,
      isExamWeekExempt,
      isSpecialAgendaExempt,
      nonHolidayExemptEvent,
      isGeneralHoliday,
      daySlots,
      dayJournals,
      filledSlots,
      extraJournals: dayJournals.filter((j) => !matchedJournalIds.has(String(j.id || ""))),
      missingCount,
    };
  };

  const jumpToDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const d = getWIBDate(dateStr);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleSelectDateCell = (dateStr: string) => {
    setSelectedDate(dateStr);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      detailPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ dateStr: string; dayNum: number } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, "0");
      const dStr = String(d).padStart(2, "0");
      cells.push({ dateStr: `${viewYear}-${mStr}-${dStr}`, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedAudit = getDaySlotAudit(selectedDate);
  const selectedAttendance = attendanceByDate.get(selectedDate);
  const selectedAssignments = assignmentsByDate.get(selectedDate) || [];
  const selectedMutabaah = mutabaahByDate.get(selectedDate) || [];

  const monthMissingAudit = useMemo(() => {
    const missedDates: Array<{
      dateStr: string;
      shortDate: string;
      missingCount: number;
      firstSlot?: GuruCalendarSlotInput;
    }> = [];
    let totalMissing = 0;

    for (let i = calendarCells.length - 1; i >= 0; i--) {
      const cell = calendarCells[i];
      if (!cell || cell.dateStr > todayStr) continue;
      const audit = getDaySlotAudit(cell.dateStr);
      if (audit.missingCount > 0) {
        totalMissing += audit.missingCount;
        const firstMissingSlot = audit.daySlots.find((_, slotIdx) => !audit.filledSlots.has(slotIdx));
        const d = getWIBDate(cell.dateStr);
        const shortDate = d.toLocaleDateString("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
        });
        missedDates.push({
          dateStr: cell.dateStr,
          shortDate,
          missingCount: audit.missingCount,
          firstSlot: firstMissingSlot,
        });
      }
    }

    return { totalMissing, missedDates };
  }, [calendarCells, todayStr, journalsByDate, kaldikEvents, teacherSchedulesByDay]);

  const getRelativeLabel = (dateStr: string): string | null => {
    if (dateStr === todayStr) return "Hari Ini";
    if (dateStr === yesterdayStr) return "Kemarin";
    if (dateStr === dayBeforeStr) return "Kemarin Lusa";
    return null;
  };

  const quickShortcuts = [
    { label: "Hari Ini", dateStr: todayStr, audit: getDaySlotAudit(todayStr) },
    { label: "Kemarin", dateStr: yesterdayStr, audit: getDaySlotAudit(yesterdayStr) },
    { label: "Kemarin Lusa", dateStr: dayBeforeStr, audit: getDaySlotAudit(dayBeforeStr) },
  ];

  const filterChips: Array<{ id: TeacherCalendarFilter; label: string }> = [
    { id: "semua", label: "Semua" },
    { id: "jurnal", label: "Jurnal" },
    { id: "tugas", label: "Tugas" },
    { id: "kaldik", label: "Kaldik" },
    { id: "tahfidz", label: "Tahfidz" },
    { id: "presensi", label: "Presensi" },
  ];

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-11 bg-m3-surfaceLow rounded-xl border border-m3-outline animate-pulse" />
        <div className="h-64 bg-m3-surfaceLow rounded-xl border border-m3-outline animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Inline Calendar Notification for Missing Journals (Single Compact Row) */}
      {monthMissingAudit.totalMissing > 0 ? (
        <div className="px-3 py-2 rounded-xl bg-m3-tertiaryContainer/45 border border-m3-tertiary/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="w-4 h-4 text-m3-tertiary shrink-0" strokeWidth={1.75} />
            <p className="text-xs font-semibold text-m3-onSurface truncate tabular-nums">
              {monthMissingAudit.totalMissing} sesi jurnal belum diisi ({INDONESIAN_MONTHS[viewMonth]})
            </p>
          </div>
          {monthMissingAudit.missedDates[0]?.firstSlot && (
            <button
              type="button"
              onClick={() => {
                const topItem = monthMissingAudit.missedDates[0];
                if (!topItem.firstSlot) return;
                onOpenJournalForSlotDate({
                  className: topItem.firstSlot.className,
                  category: topItem.firstSlot.category,
                  slotId: topItem.firstSlot.slotId,
                  subject: topItem.firstSlot.subject,
                  date: topItem.dateStr,
                });
              }}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-mti-navy hover:opacity-95 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer"
            >
              <PenTool className="w-3 h-3" />
              <span>Isi Sekarang</span>
            </button>
          )}
        </div>
      ) : (
        <div className="px-2.5 py-1.5 rounded-xl bg-m3-secondaryContainer/35 border border-m3-outline flex items-center gap-2 text-xs font-medium text-m3-onSurface">
          <CheckCircle2 className="w-3.5 h-3.5 text-m3-secondary shrink-0" strokeWidth={1.75} />
          <span className="truncate">Semua jurnal terjadwal bulan {INDONESIAN_MONTHS[viewMonth]} telah terisi.</span>
        </div>
      )}

      {/* Top Row: Quick Relative Day Shortcuts + Layer Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5">
          {quickShortcuts.map((item) => {
            const isSelected = selectedDate === item.dateStr;
            const missing = item.audit.missingCount;
            const totalFilled = item.audit.dayJournals.length;
            return (
              <button
                key={item.dateStr}
                type="button"
                onClick={() => jumpToDate(item.dateStr)}
                className={`min-h-[42px] px-2 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-semibold border transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer ${
                  isSelected
                    ? "bg-mti-navy text-white border-mti-navy shadow-m3-1"
                    : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:bg-m3-outlineVariant/50"
                }`}
              >
                <span className="truncate leading-tight">{item.label}</span>
                {missing > 0 ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] leading-none tabular-nums ${
                      isSelected
                        ? "bg-amber-400/25 text-amber-100"
                        : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                    }`}
                  >
                    {missing} belum
                  </span>
                ) : totalFilled > 0 ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] leading-none tabular-nums ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                    }`}
                  >
                    {totalFilled} terisi
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Layer Focus Pills */}
        <div className="flex items-center justify-between sm:justify-start gap-1 overflow-x-auto no-scrollbar">
          {filterChips.map((chip) => {
            const active = layerFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setLayerFilter(chip.id)}
                className={`min-h-[34px] px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-secondary/40 font-semibold"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:text-m3-onSurface"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout: Month Calendar Grid FIRST on Mobile & LEFT on Desktop, Action Panel BELOW on Mobile & RIGHT on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Month Grid Calendar */}
        <div className="lg:col-span-7 bg-m3-surfaceLow rounded-2xl border border-m3-outline p-3 sm:p-4 space-y-2.5">
          {/* Month Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-m3-primary shrink-0" strokeWidth={1.75} />
              <h3 className="font-bold text-sm sm:text-base text-m3-onSurface tabular-nums">
                {INDONESIAN_MONTHS[viewMonth]} {viewYear}
              </h3>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Bulan sebelumnya"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-m3-outline bg-m3-surface hover:bg-m3-outlineVariant/40 text-m3-onSurface flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Bulan berikutnya"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-m3-outline bg-m3-surface hover:bg-m3-outlineVariant/40 text-m3-onSurface flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LABELS.map((day) => (
              <div key={day} className="py-1 text-[11px] font-semibold text-m3-onSurfaceVariant">
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="min-h-[44px] sm:min-h-[54px]" />;
              }

              const dayAudit = getDaySlotAudit(cell.dateStr);
              const dayAtt = attendanceByDate.get(cell.dateStr);
              const dayTasks = assignmentsByDate.get(cell.dateStr) || [];
              const dayMutabaah = mutabaahByDate.get(cell.dateStr) || [];
              const hasNonHolidayKaldik = dayAudit.nonHolidayKaldik.length > 0;

              const showMissingDot =
                (layerFilter === "semua" || layerFilter === "jurnal") && dayAudit.missingCount > 0;
              const showFilledDot =
                (layerFilter === "semua" || layerFilter === "jurnal") &&
                dayAudit.dayJournals.length > 0 &&
                dayAudit.missingCount === 0;
              const showTugasDot =
                (layerFilter === "semua" || layerFilter === "tugas") && dayTasks.length > 0;
              const showKaldikDot =
                (layerFilter === "semua" || layerFilter === "kaldik") && hasNonHolidayKaldik;
              const showTahfidzDot =
                (layerFilter === "semua" || layerFilter === "tahfidz") && dayMutabaah.length > 0;

              const isSelected = selectedDate === cell.dateStr;
              const isToday = cell.dateStr === todayStr;
              const statusStyle =
                layerFilter === "semua" || layerFilter === "presensi" || layerFilter === "kaldik"
                  ? getCellSurfaceStyle(
                      dayAtt?.status || (isToday && hasAttendedToday ? "hadir" : ""),
                      dayAudit.isGeneralHoliday,
                      hasNonHolidayKaldik
                    )
                  : "";

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => handleSelectDateCell(cell.dateStr)}
                  aria-label={`Tanggal ${cell.dayNum} ${INDONESIAN_MONTHS[viewMonth]}`}
                  className={`min-h-[44px] sm:min-h-[54px] p-1 sm:p-1.5 rounded-xl border flex flex-col items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-mti-navy text-white border-mti-navy ring-2 ring-mti-navy/30 shadow-m3-1"
                      : statusStyle ||
                        "bg-m3-surface hover:bg-m3-outlineVariant/40 text-m3-onSurface border-m3-outline/70"
                  }`}
                >
                  <span
                    className={`text-xs font-bold tabular-nums leading-none mt-0.5 ${
                      isToday && !isSelected ? "underline decoration-2" : ""
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  <div className="flex items-center justify-center gap-1 h-2">
                    {showMissingDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-amber-300" : "bg-amber-600 dark:bg-amber-400"
                        }`}
                        title={`${dayAudit.missingCount} sesi belum isi jurnal`}
                      />
                    )}
                    {showFilledDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-white" : "bg-m3-primary"
                        }`}
                        title={`${dayAudit.dayJournals.length} jurnal terisi`}
                      />
                    )}
                    {showKaldikDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-indigo-200" : "bg-indigo-600 dark:bg-indigo-400"
                        }`}
                        title={`${dayAudit.nonHolidayKaldik.length} agenda kaldik lembaga`}
                      />
                    )}
                    {showTugasDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-sky-200" : "bg-sky-600 dark:bg-sky-400"
                        }`}
                        title={`${dayTasks.length} tugas siswa`}
                      />
                    )}
                    {showTahfidzDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-emerald-200" : "bg-m3-secondary"
                        }`}
                        title={`${dayMutabaah.length} setoran tahfidz`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Compact Legend */}
          <div className="pt-2 border-t border-m3-outline flex flex-wrap items-center justify-between gap-2 text-[11px] text-m3-onSurfaceVariant">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-emerald-200 border border-emerald-400" />
                Hadir
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-rose-200 border border-rose-400" />
                Libur
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-indigo-200 border border-indigo-400" />
                Agenda lembaga
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
                Belum jurnal
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-primary" />
                Jurnal terisi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-600 dark:bg-sky-400" />
                Tugas
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                Tahfidz
              </span>
            </div>
          </div>

          {/* Month Kaldik Strip: quick glance at all institutional activities in displayed month */}
          {monthKaldikEvents.length > 0 && (
            <div className="pt-2 border-t border-m3-outline space-y-1.5">
              <p className="text-[11px] font-semibold text-m3-onSurfaceVariant inline-flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Kegiatan Lembaga Bulan {INDONESIAN_MONTHS[viewMonth]} ({monthKaldikEvents.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {monthKaldikEvents.map((ev, idx) => {
                  const style = getKaldikBadgeStyle(ev.type);
                  return (
                    <button
                      key={ev.id || idx}
                      type="button"
                      onClick={() => handleSelectDateCell(ev.startDate)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1.5 cursor-pointer hover:opacity-85 ${style.badgeClass}`}
                    >
                      <span className="font-bold tabular-nums">{formatShortDate(ev.startDate)}</span>
                      <span className="truncate max-w-[180px]">{ev.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Selected Date Unified Agenda, Journal Input, Tasks & Kaldik Panel */}
        <div
          ref={detailPanelRef}
          id="guru-calendar-detail"
          className="lg:col-span-5 bg-m3-surfaceLow rounded-2xl border border-m3-outline p-3.5 sm:p-4 space-y-3"
        >
          {/* Date & Teacher Attendance Header */}
          <div className="border-b border-m3-outline pb-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm text-m3-onSurface">
                    Rincian Tanggal Terpilih
                  </h3>
                  {getRelativeLabel(selectedDate) && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                      {getRelativeLabel(selectedDate)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                  {formatLongIndonesianDate(selectedDate)}
                </p>
              </div>

              {(layerFilter === "semua" || layerFilter === "presensi") && (
                selectedDate === todayStr && !hasAttendedToday && !selectedAudit.isGeneralHoliday ? (
                  <button
                    type="button"
                    onClick={onFastAttendance}
                    disabled={markingAttendance}
                    className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold bg-m3-secondary hover:opacity-95 text-m3-onSecondary flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {markingAttendance ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5" />
                    )}
                    <span>Presensi masuk</span>
                  </button>
                ) : (
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 ${
                      selectedAudit.isGeneralHoliday
                        ? "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800"
                        : selectedAttendance || (selectedDate === todayStr && hasAttendedToday)
                        ? "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800"
                        : "bg-m3-surface text-m3-onSurfaceVariant border-m3-outline"
                    }`}
                  >
                    {selectedAudit.isGeneralHoliday
                      ? "Libur"
                      : selectedAttendance
                      ? `Hadir (${selectedAttendance.time || ""})`.replace(" ()", "")
                      : selectedDate === todayStr && hasAttendedToday
                      ? `Hadir (${attendanceTime || "Hari Ini"})`
                      : "Belum presensi"}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Scrollable Day Details & Direct Actions */}
          <div className="space-y-3.5 max-h-[520px] overflow-y-auto pr-0.5">
            {/* 1. Agenda Kaldik Lembaga pada Tanggal Ini */}
            {(layerFilter === "semua" || layerFilter === "kaldik") && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-m3-onSurface inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Agenda Kaldik Lembaga ({selectedAudit.kaldik.length})
                  </span>
                  <Link
                    href="/dashboard/guru/kaldik"
                    className="text-[11px] font-medium text-m3-primary hover:underline"
                  >
                    Buka kaldik penuh
                  </Link>
                </div>

                {selectedAudit.kaldik.length === 0 ? (
                  <p className="text-xs text-m3-onSurfaceVariant bg-m3-surface px-3 py-2 rounded-xl border border-m3-outline">
                    Tidak ada agenda khusus kaldik lembaga pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedAudit.kaldik.map((ev, idx) => {
                      const style = getKaldikBadgeStyle(ev.type);
                      return (
                        <div
                          key={ev.id || idx}
                          className={`p-2.5 rounded-xl border space-y-1 ${style.badgeClass}`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-bold uppercase tracking-wide">
                              {style.label}
                              {ev.targetLevel ? ` - ${ev.targetLevel}` : ""}
                            </span>
                            <span className="text-[11px] tabular-nums opacity-85">
                              {ev.endDate && ev.endDate !== ev.startDate
                                ? `${formatShortDate(ev.startDate)} s/d ${formatShortDate(ev.endDate)}`
                                : formatShortDate(ev.startDate)}
                            </span>
                          </div>
                          <p className="text-xs font-bold leading-snug">{ev.title}</p>
                          {ev.description && (
                            <p className="text-[11px] opacity-90 leading-snug">{ev.description}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. Jadwal Mengajar & Input Jurnal Langsung */}
            {(layerFilter === "semua" || layerFilter === "jurnal") && (
              <div className="space-y-2 pt-1 border-t border-m3-outline/70">
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-semibold text-m3-onSurface inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-m3-primary" />
                    Jadwal &amp; Jurnal ({selectedAudit.daySlots.length} sesi)
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenNewJournalForDate(selectedDate)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-m3-surface hover:bg-m3-primaryContainer/40 text-m3-primary border border-m3-outline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tulis Manual</span>
                  </button>
                </div>

                {selectedAudit.isHoliday ? (
                  <div className="p-3 rounded-xl bg-m3-surface border border-m3-outline text-xs text-m3-onSurfaceVariant">
                    {selectedAudit.isExamWeekExempt ? (
                      <>
                        Pekan ujian / evaluasi. Pengisian jurnal KBM reguler tidak diwajibkan. Gunakan tombol <strong>Tulis Manual</strong> jika ada catatan khusus.
                      </>
                    ) : selectedAudit.isSpecialAgendaExempt && selectedAudit.nonHolidayExemptEvent ? (
                      <>
                        {getKaldikExemptLabel(selectedAudit.nonHolidayExemptEvent)}: {selectedAudit.nonHolidayExemptEvent.title}. Pengisian jurnal KBM reguler tidak diwajibkan. Gunakan tombol <strong>Tulis Manual</strong> jika ada catatan khusus.
                      </>
                    ) : (
                      <>
                        Hari libur / akhir pekan. Tidak ada jadwal mengajar reguler. Gunakan tombol <strong>Tulis Manual</strong> jika ada kajian atau kelas tambahan.
                      </>
                    )}
                  </div>
                ) : selectedAudit.daySlots.length === 0 && selectedAudit.extraJournals.length === 0 ? (
                  <div className="p-3 rounded-xl bg-m3-surface border border-m3-outline text-xs text-m3-onSurfaceVariant">
                    Tidak ada jadwal mengajar tetap pada hari {selectedAudit.weekday}.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedAudit.daySlots.map((slot, idx) => {
                      const matchedJournal = selectedAudit.filledSlots.get(idx) as
                        | Record<string, unknown>
                        | undefined;
                      return (
                        <div
                          key={`${slot.slotId}_${slot.canonicalClass}_${idx}`}
                          className={`p-3 rounded-xl border space-y-2 transition-colors ${
                            matchedJournal
                              ? "bg-m3-surface border-m3-outline"
                              : "bg-m3-tertiaryContainer/25 border-m3-tertiary/40"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-m3-onSurfaceVariant">
                                <span className="font-semibold text-m3-onSurface tabular-nums">
                                  {slot.timeStr}
                                </span>
                                <span>&bull;</span>
                                <span>{slot.className}</span>
                              </div>
                              <p className="text-xs font-bold text-m3-onSurface mt-0.5 truncate">
                                {slot.subject}
                              </p>
                              {matchedJournal && (
                                <p className="text-[11px] text-m3-onSurfaceVariant line-clamp-1 mt-0.5">
                                  Materi: {String(matchedJournal.topic || matchedJournal.chapter || "-")}
                                </p>
                              )}
                            </div>

                            {matchedJournal ? (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer shrink-0">
                                Terisi
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer shrink-0">
                                Belum diisi
                              </span>
                            )}
                          </div>

                          {matchedJournal ? (
                            <button
                              type="button"
                              onClick={() => onOpenJournalDetail(matchedJournal)}
                              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-surfaceLow hover:bg-m3-outlineVariant/40 text-m3-onSurface border border-m3-outline inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Lihat / Edit Jurnal</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenJournalForSlotDate({
                                  className: slot.className,
                                  category: slot.category,
                                  slotId: slot.slotId,
                                  subject: slot.subject,
                                  date: selectedDate,
                                })
                              }
                              className="w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold bg-mti-navy hover:opacity-95 text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <PenTool className="w-3.5 h-3.5" />
                              <span>Isi Jurnal Sesi Ini</span>
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {/* Extra / Badal Submitted Journals on Selected Date */}
                    {selectedAudit.extraJournals.map((j, jIdx) => (
                      <button
                        key={String(j.id || jIdx)}
                        type="button"
                        onClick={() => onOpenJournalDetail(j)}
                        className="w-full text-left p-2.5 rounded-xl bg-m3-surface hover:bg-m3-primaryContainer/20 border border-m3-outline space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer px-2 py-0.5 rounded-md">
                            <BookOpen className="w-3 h-3" />
                            {String(j.subject || "Jurnal KBM")}
                          </span>
                          <span className="text-[11px] text-m3-onSurfaceVariant">
                            {String(j.className || "")}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-m3-onSurface line-clamp-1">
                          {String(j.topic || j.chapter || "Materi KBM")}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. Tugas & Evaluasi Siswa (Selalu tampil status ada / belum) */}
            {(layerFilter === "semua" || layerFilter === "tugas") && (
              <div className="space-y-2 pt-2 border-t border-m3-outline/70">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-m3-onSurface">
                      <FileQuestion className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      Tugas Siswa
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
                        selectedAssignments.length > 0
                          ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                          : "bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant"
                      }`}
                    >
                      {selectedAssignments.length > 0
                        ? `Sudah ada (${selectedAssignments.length})`
                        : "Belum ada"}
                    </span>
                  </div>

                  <Link
                    href="/dashboard/guru/akademik?tab=tugas"
                    className="text-[11px] font-semibold text-m3-primary hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Buat tugas
                  </Link>
                </div>

                {selectedAssignments.length === 0 ? (
                  <p className="text-xs text-m3-onSurfaceVariant bg-m3-surface px-3 py-2 rounded-xl border border-m3-outline">
                    Belum ada tugas yang dibuat atau jatuh tempo pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedAssignments.map((entry, idx) => {
                      const task = entry.assignment;
                      const taskId = String(task.id || "");
                      const stats = submissionStats[taskId];
                      return (
                        <button
                          key={taskId || idx}
                          type="button"
                          onClick={() => onOpenAssignmentDetail(task)}
                          className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-surface hover:bg-m3-primaryContainer/20 border border-m3-outline cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                              {entry.roles.map((r) => (
                                <span
                                  key={r}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    r === "Deadline"
                                      ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                                      : "bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200"
                                  }`}
                                >
                                  {r}
                                </span>
                              ))}
                              <span className="text-[11px] text-m3-onSurfaceVariant truncate">
                                {String(task.targetClass || "")} &bull; {String(task.subject || "Mapel")}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-m3-onSurface truncate">
                              {String(task.title || task.quizTitle || "Tugas Siswa")}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            {stats ? (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                                {stats.count}
                                {stats.targetCount > 0 ? `/${stats.targetCount}` : ""} kumpul
                              </span>
                            ) : (
                              <Eye className="w-4 h-4 text-m3-primary" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 4. Mutabaah Tahfidz pada Tanggal Ini */}
            {(layerFilter === "semua" || layerFilter === "tahfidz") && (
              <div className="space-y-1.5 pt-2 border-t border-m3-outline/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-m3-onSurface">
                    <span className="w-2 h-2 rounded-full bg-m3-secondary" />
                    Setoran Tahfidz ({selectedMutabaah.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenNewMutabaahForDate(selectedDate)}
                    className="text-[11px] font-semibold text-m3-secondary hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Catat setoran
                  </button>
                </div>

                {selectedMutabaah.length === 0 ? (
                  <p className="text-xs text-m3-onSurfaceVariant bg-m3-surface px-3 py-2 rounded-xl border border-m3-outline">
                    Belum ada setoran tahfidz tercatat pada tanggal ini.
                  </p>
                ) : (
                  selectedMutabaah.slice(0, 4).map((m, idx) => (
                    <div
                      key={String(m.id || idx)}
                      className="p-2 rounded-xl bg-m3-surface border border-m3-outline flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-semibold text-m3-onSurface truncate inline-flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-m3-secondary shrink-0" />
                        {String(m.studentName || "Santri")}: {String(m.suratAyat || m.surah || "-")}
                      </span>
                      {Boolean(m.predikat) && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer shrink-0">
                          {String(m.predikat)}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
