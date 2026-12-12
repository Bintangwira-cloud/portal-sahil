"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileQuestion,
  FileText,
  PlayCircle,
  User,
  X,
  ArrowRight,
  Award,
} from "lucide-react";
import { getWIBDate, getWIBDateString, INDONESIAN_MONTHS } from "@/lib/utils/date";
import { HARI } from "@/lib/constants";

export interface StudentJournalItem {
  id: string;
  date?: string;
  timestamp?: number;
  subject?: string;
  topic?: string;
  chapter?: string;
  pageOrAyah?: string;
  teacherName?: string;
  notes?: string;
  recordingSummary?: string;
  mediaUrl?: string;
  mediaLinks?: Array<{ label: string; url: string; durationStr?: string }>;
  durationStr?: string;
  meetingNo?: number;
  className?: string;
  category?: string;
}

export interface StudentCalendarAttendance {
  date: string;
  status: string;
  time?: string;
  note?: string;
}

export interface StudentCalendarLeave {
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
}

export interface StudentCalendarKaldik {
  id?: string;
  title: string;
  startDate: string;
  endDate?: string;
  type?: string;
}

export interface StudentCalendarAssignment {
  id: string;
  quizId?: string;
  quizTitle: string;
  subject?: string;
  category?: string;
  deadline?: string;
  date?: string;
  timestamp?: number;
  status?: string;
}

export interface StudentCalendarMutabaah {
  id: string;
  date?: string;
  timestamp?: number;
  updatedAt?: number;
  surah?: string;
  ayah?: string;
  predikat?: string;
  pekan?: number;
  catatan?: string;
}

export interface StudentCalendarScheduleSlot {
  id: string;
  time: string;
  mapel: string;
  guru: string;
  location: string;
}

type CalendarLayerFilter = "semua" | "jurnal" | "tugas" | "hafalan" | "kehadiran";

interface StudentJournalCalendarWidgetProps {
  journals: StudentJournalItem[];
  attendanceRecords?: StudentCalendarAttendance[];
  leaveRequests?: StudentCalendarLeave[];
  kaldikEvents?: StudentCalendarKaldik[];
  assignments?: StudentCalendarAssignment[];
  submittedScoresMap?: Record<string, number>;
  mutabaahRecords?: StudentCalendarMutabaah[];
  schedulesByDay?: Record<string, StudentCalendarScheduleSlot[]>;
  loading: boolean;
}

const WEEKDAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

function shiftWIBDateString(baseDateStr: string, deltaDays: number): string {
  const d = getWIBDate(baseDateStr);
  d.setDate(d.getDate() + deltaDays);
  return getWIBDateString(d);
}

function normalizeDateKey(rawDate?: string, fallbackTs?: number): string {
  if (typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())) {
    return rawDate.trim();
  }
  if (fallbackTs) {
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

function getWeekdayName(dateStr: string): string {
  const d = getWIBDate(dateStr);
  const idx = d.getDay(); // 0=Sun, 1=Mon ... 6=Sat
  if (idx === 0 || idx === 6) return "Libur";
  return HARI[idx - 1] || "Senin";
}

function getAttendanceCellStyle(status: string, isHoliday: boolean): string {
  const s = status.toLowerCase();
  if (isHoliday || s === "libur") {
    return "bg-rose-50/80 border-white/90 text-rose-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-rose-950/35 dark:border-transparent dark:text-rose-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "terlambat") {
    return "bg-amber-50/80 border-white/90 text-amber-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-amber-950/35 dark:border-transparent dark:text-amber-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "sakit") {
    return "bg-blue-50/80 border-white/90 text-blue-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-blue-950/35 dark:border-transparent dark:text-blue-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "izin") {
    return "bg-indigo-50/80 border-white/90 text-indigo-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-indigo-950/35 dark:border-transparent dark:text-indigo-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "alpa") {
    return "bg-m3-errorContainer border-white/90 text-m3-onErrorContainer shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:border-transparent dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  if (s === "hadir" || s === "hadir_rekaman") {
    return "bg-emerald-50/80 border-white/90 text-emerald-900 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-emerald-950/30 dark:border-transparent dark:text-emerald-200 dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
  }
  return "bg-[#F6F8FC] border-white/90 shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.9)] dark:bg-m3-surface dark:border-transparent dark:shadow-[4px_4px_10px_rgba(3,7,14,0.6),-3px_-3px_8px_rgba(44,65,92,0.28)]";
}

function getAttendanceBadgeInfo(status: string, isHoliday: boolean): { label: string; cls: string } {
  const s = status.toLowerCase();
  if (isHoliday || s === "libur") {
    return {
      label: "Libur",
      cls: "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-800",
    };
  }
  if (s === "terlambat") {
    return {
      label: "Terlambat",
      cls: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800",
    };
  }
  if (s === "sakit") {
    return {
      label: "Sakit",
      cls: "bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/70 dark:text-blue-200 dark:border-blue-800",
    };
  }
  if (s === "izin") {
    return {
      label: "Izin",
      cls: "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-800",
    };
  }
  if (s === "alpa") {
    return {
      label: "Alpa",
      cls: "bg-m3-errorContainer text-m3-onErrorContainer border-m3-error/40",
    };
  }
  if (s === "hadir" || s === "hadir_rekaman") {
    return {
      label: s === "hadir_rekaman" ? "Hadir (Rekaman)" : "Hadir",
      cls: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800",
    };
  }
  return {
    label: "Belum ada presensi",
    cls: "bg-m3-surface text-m3-onSurfaceVariant border-m3-outline",
  };
}

export function StudentJournalCalendarWidget({
  journals,
  attendanceRecords = [],
  leaveRequests = [],
  kaldikEvents = [],
  assignments = [],
  submittedScoresMap = {},
  mutabaahRecords = [],
  schedulesByDay = {},
  loading,
}: StudentJournalCalendarWidgetProps) {
  const todayStr = useMemo(() => getWIBDateString(), []);
  const yesterdayStr = useMemo(() => shiftWIBDateString(todayStr, -1), [todayStr]);
  const dayBeforeStr = useMemo(() => shiftWIBDateString(todayStr, -2), [todayStr]);

  const [layerFilter, setLayerFilter] = useState<CalendarLayerFilter>("semua");
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [viewYear, setViewYear] = useState<number>(() => getWIBDate(todayStr).getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => getWIBDate(todayStr).getMonth());
  const [activeJournal, setActiveJournal] = useState<StudentJournalItem | null>(null);

  const journalsByDate = useMemo(() => {
    const map = new Map<string, StudentJournalItem[]>();
    for (const j of journals) {
      const key = normalizeDateKey(j.date, j.timestamp);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(j);
    }
    map.forEach((list) => list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
    return map;
  }, [journals]);

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, StudentCalendarAttendance>();
    for (const a of attendanceRecords) {
      const key = normalizeDateKey(a.date);
      if (key) map.set(key, a);
    }
    for (const lv of leaveRequests) {
      if (lv.status !== "approved" && lv.status !== "disetujui") continue;
      const st = normalizeDateKey(lv.startDate);
      const en = normalizeDateKey(lv.endDate || lv.startDate);
      if (!st || !en) continue;
      let cursor = st;
      let guard = 0;
      while (cursor <= en && guard < 31) {
        if (!map.has(cursor)) {
          map.set(cursor, {
            date: cursor,
            status: (lv.reason || "").toLowerCase().includes("sakit") ? "sakit" : "izin",
            note: "Izin/Sakit disetujui",
          });
        }
        cursor = shiftWIBDateString(cursor, 1);
        guard++;
      }
    }
    return map;
  }, [attendanceRecords, leaveRequests]);

  const assignmentsByDate = useMemo(() => {
    const map = new Map<string, StudentCalendarAssignment[]>();
    for (const a of assignments) {
      const key = normalizeDateKey(a.deadline || a.date, a.timestamp);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    return map;
  }, [assignments]);

  const mutabaahByDate = useMemo(() => {
    const map = new Map<string, StudentCalendarMutabaah[]>();
    for (const m of mutabaahRecords) {
      const key = normalizeDateKey(m.date, m.updatedAt || m.timestamp);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(m);
    }
    return map;
  }, [mutabaahRecords]);

  const getKaldikForDate = (dateStr: string): StudentCalendarKaldik[] => {
    return kaldikEvents.filter((ev) => {
      const st = ev.startDate;
      const en = ev.endDate || ev.startDate;
      return Boolean(st && dateStr >= st && dateStr <= en);
    });
  };

  useEffect(() => {
    if (!activeJournal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveJournal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeJournal]);

  const jumpToDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const d = getWIBDate(dateStr);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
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

  const selectedJournals = journalsByDate.get(selectedDate) || [];
  const selectedAttendance = attendanceByDate.get(selectedDate);
  const selectedKaldik = getKaldikForDate(selectedDate);
  const isSelectedHoliday = selectedKaldik.some((k) => k.type === "libur");
  const selectedAssignments = assignmentsByDate.get(selectedDate) || [];
  const selectedMutabaah = mutabaahByDate.get(selectedDate) || [];
  const selectedWeekday = getWeekdayName(selectedDate);
  const selectedSchedule = isSelectedHoliday ? [] : schedulesByDay[selectedWeekday] || [];

  const getRelativeLabel = (dateStr: string): string | null => {
    if (dateStr === todayStr) return "Hari Ini";
    if (dateStr === yesterdayStr) return "Kemarin";
    if (dateStr === dayBeforeStr) return "Kemarin Lusa";
    return null;
  };

  const quickShortcuts = [
    { label: "Hari Ini", dateStr: todayStr, count: (journalsByDate.get(todayStr) || []).length },
    { label: "Kemarin", dateStr: yesterdayStr, count: (journalsByDate.get(yesterdayStr) || []).length },
    { label: "Kemarin Lusa", dateStr: dayBeforeStr, count: (journalsByDate.get(dayBeforeStr) || []).length },
  ];

  const filterChips: Array<{ id: CalendarLayerFilter; label: string }> = [
    { id: "semua", label: "Semua" },
    { id: "jurnal", label: "Jurnal" },
    { id: "tugas", label: "Tugas" },
    { id: "hafalan", label: "Hafalan" },
    { id: "kehadiran", label: "Kehadiran" },
  ];

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-11 bg-m3-surfaceLow rounded-xl border border-m3-outline" />
        <div className="h-64 bg-m3-surfaceLow rounded-xl border border-m3-outline" />
      </div>
    );
  }

  const attBadge = getAttendanceBadgeInfo(selectedAttendance?.status || "", isSelectedHoliday);

  return (
    <div className="space-y-3.5">
      {/* Top Row: Quick Relative Day Shortcuts + Layer Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {quickShortcuts.map((item) => {
            const isSelected = selectedDate === item.dateStr;
            return (
              <button
                key={item.dateStr}
                type="button"
                onClick={() => jumpToDate(item.dateStr)}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? "bg-m3-primary text-m3-onPrimary border-m3-primary shadow-m3-1"
                    : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:bg-m3-outlineVariant/50"
                }`}
              >
                <span>{item.label}</span>
                {item.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Layer Focus Pills (keeps calendar clean) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {filterChips.map((chip) => {
            const active = layerFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setLayerFilter(chip.id)}
                className={`min-h-[38px] px-2.5 py-1 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer ${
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

      {/* Main Calendar Grid + Selected Date Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Compact Color-Coded Calendar */}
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

          {/* Day Cells (Clean: Color = Status, Dots = Jurnal / Tugas / Hafalan) */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="min-h-[44px] sm:min-h-[54px]" />;
              }

              const dayJournals = journalsByDate.get(cell.dateStr) || [];
              const dayAtt = attendanceByDate.get(cell.dateStr);
              const dayKaldik = getKaldikForDate(cell.dateStr);
              const isDayHoliday = dayKaldik.some((k) => k.type === "libur");
              const dayTasks = assignmentsByDate.get(cell.dateStr) || [];
              const dayHafalan = mutabaahByDate.get(cell.dateStr) || [];

              const showJurnalDot = (layerFilter === "semua" || layerFilter === "jurnal") && dayJournals.length > 0;
              const showTugasDot = (layerFilter === "semua" || layerFilter === "tugas") && dayTasks.length > 0;
              const showHafalanDot = (layerFilter === "semua" || layerFilter === "hafalan") && dayHafalan.length > 0;

              const isSelected = selectedDate === cell.dateStr;
              const isToday = cell.dateStr === todayStr;
              const statusStyle =
                layerFilter === "semua" || layerFilter === "kehadiran"
                  ? getAttendanceCellStyle(dayAtt?.status || "", isDayHoliday)
                  : "";

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  aria-label={`Tanggal ${cell.dayNum} ${INDONESIAN_MONTHS[viewMonth]}`}
                  className={`min-h-[44px] sm:min-h-[54px] p-1 sm:p-1.5 rounded-xl border flex flex-col items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-m3-primary text-m3-onPrimary border-m3-primary ring-2 ring-m3-primary/30 shadow-m3-1"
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

                  {/* Clean Indicator Dots (max 3 dots, zero clutter) */}
                  <div className="flex items-center justify-center gap-1 h-2">
                    {showJurnalDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-white" : "bg-m3-primary"
                        }`}
                        title={`${dayJournals.length} Jurnal`}
                      />
                    )}
                    {showTugasDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-amber-200" : "bg-m3-tertiary"
                        }`}
                        title={`${dayTasks.length} Tugas`}
                      />
                    )}
                    {showHafalanDot && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-emerald-200" : "bg-m3-secondary"
                        }`}
                        title={`${dayHafalan.length} Hafalan`}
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
                <span className="w-2.5 h-2.5 rounded bg-amber-200 border border-amber-400" />
                Terlambat
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-blue-200 border border-blue-400" />
                Sakit
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-indigo-200 border border-indigo-400" />
                Izin
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-rose-200 border border-rose-400" />
                Libur
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-primary" />
                Jurnal
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-tertiary" />
                Tugas
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                Hafalan
              </span>
            </div>
          </div>
        </div>

        {/* Selected Date Unified Agenda & Notes Panel */}
        <div className="lg:col-span-5 bg-m3-surfaceLow rounded-2xl border border-m3-outline p-3.5 sm:p-4 space-y-3">
          {/* Date Header + Attendance & Kaldik Status */}
          <div className="border-b border-m3-outline pb-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm text-m3-onSurface">
                    Agenda &amp; Catatan
                  </h3>
                  {getRelativeLabel(selectedDate) && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                      {getRelativeLabel(selectedDate)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                  {formatLongIndonesianDate(selectedDate)}
                </p>
              </div>

              {(layerFilter === "semua" || layerFilter === "kehadiran") && (
                <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border shrink-0 ${attBadge.cls}`}>
                  {attBadge.label}
                  {selectedAttendance?.time ? ` (${selectedAttendance.time.slice(0, 5)})` : ""}
                </span>
              )}
            </div>

            {/* Kaldik Events Banner */}
            {selectedKaldik.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedKaldik.map((ev, idx) => (
                  <span
                    key={ev.id || idx}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                      ev.type === "libur"
                        ? "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800"
                        : "bg-m3-surface text-m3-onSurface border-m3-outline"
                    }`}
                  >
                    <CalendarDays className="w-3 h-3 shrink-0" />
                    <span>Kaldik: {ev.title}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-0.5">
            {/* 1. Jurnal Materi */}
            {(layerFilter === "semua" || layerFilter === "jurnal") && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-m3-onSurface">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-m3-primary" />
                    Jurnal Materi ({selectedJournals.length})
                  </span>
                  <Link href="/dashboard/siswa/jurnal" className="text-[11px] font-medium text-m3-primary hover:underline">
                    Semua jurnal
                  </Link>
                </div>

                {selectedJournals.length === 0 ? (
                  <p className="text-xs text-m3-onSurfaceVariant bg-m3-surface p-2.5 rounded-xl border border-m3-outline">
                    Belum ada catatan jurnal pada tanggal ini.
                  </p>
                ) : (
                  selectedJournals.map((journal) => {
                    const topicText = journal.topic || journal.chapter || "Materi KBM";
                    const hasMedia = Boolean(
                      journal.mediaUrl || (journal.mediaLinks && journal.mediaLinks.length > 0)
                    );
                    return (
                      <button
                        key={journal.id}
                        type="button"
                        onClick={() => setActiveJournal(journal)}
                        className="w-full text-left p-2.5 rounded-xl bg-m3-surface hover:bg-m3-primaryContainer/25 border border-m3-outline transition-colors space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer px-2 py-0.5 rounded-md">
                            <BookOpen className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                            {journal.subject || "Pelajaran"}
                          </span>
                          {hasMedia && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-m3-secondary">
                              <PlayCircle className="w-3 h-3" />
                              Rekaman
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-m3-onSurface line-clamp-1">{topicText}</p>
                        {journal.notes && (
                          <p className="text-[11px] text-m3-onSurfaceVariant line-clamp-2">{journal.notes}</p>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* 2. Tugas & Evaluasi */}
            {(layerFilter === "semua" || layerFilter === "tugas") && selectedAssignments.length > 0 && (
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-m3-onSurface">
                  <span className="w-2 h-2 rounded-full bg-m3-tertiary" />
                  Tugas &amp; Ujian ({selectedAssignments.length})
                </span>
                {selectedAssignments.map((task) => {
                  const score = submittedScoresMap[task.id] ?? (task.quizId ? submittedScoresMap[task.quizId] : undefined);
                  const isDone = score !== undefined;
                  return (
                    <Link
                      key={task.id}
                      href={isDone ? `/dashboard/siswa/tugas/${task.id}?view=result` : `/dashboard/siswa/tugas/${task.id}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-surface hover:bg-m3-tertiaryContainer/30 border border-m3-outline transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-m3-onSurface truncate">{task.quizTitle}</p>
                        <p className="text-[11px] text-m3-onSurfaceVariant">
                          {task.category || "Tugas"}
                        </p>
                      </div>
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer shrink-0 tabular-nums">
                          <CheckCircle2 className="w-3 h-3" />
                          Nilai {score}
                        </span>
                      ) : task.status === "belum_dibuka" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline shrink-0">
                          <Clock className="w-3 h-3" />
                          Belum Dibuka
                        </span>
                      ) : task.status === "ditutup" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant shrink-0">
                          Ditutup
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer shrink-0">
                          <FileQuestion className="w-3 h-3" />
                          Kerjakan
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}

            {/* 3. Capaian Hafalan (Mutaba'ah) */}
            {(layerFilter === "semua" || layerFilter === "hafalan") && selectedMutabaah.length > 0 && (
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-m3-onSurface">
                  <span className="w-2 h-2 rounded-full bg-m3-secondary" />
                  Capaian Hafalan ({selectedMutabaah.length})
                </span>
                {selectedMutabaah.map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-xl bg-m3-surface border border-m3-outline space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-m3-onSurface inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-m3-secondary" />
                        {m.surah || `Pekan ${m.pekan || "-"}`} {m.ayah ? `(${m.ayah})` : ""}
                      </span>
                      {m.predikat && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                          {m.predikat}
                        </span>
                      )}
                    </div>
                    {m.catatan && (
                      <p className="text-[11px] text-m3-onSurfaceVariant">{m.catatan}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 4. Jadwal Pelajaran Hari Itu */}
            {layerFilter === "semua" && selectedSchedule.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-m3-onSurface block">
                  Jadwal Pelajaran ({selectedWeekday})
                </span>
                <div className="space-y-1">
                  {selectedSchedule.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-m3-surface border border-m3-outline text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-m3-onSurface truncate">{slot.mapel}</p>
                        <p className="text-[11px] text-m3-onSurfaceVariant truncate">{slot.guru}</p>
                      </div>
                      <span className="text-[11px] text-m3-onSurfaceVariant tabular-nums shrink-0">
                        {slot.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Journal Detail Modal */}
      {activeJournal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-journal-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveJournal(null);
          }}
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
        >
          <div className="bg-m3-surface border border-m3-outline rounded-2xl shadow-m3-3 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-mti-navy text-white px-5 py-4 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-white/15 text-white">
                    {activeJournal.subject || "Materi KBM"}
                  </span>
                  {activeJournal.meetingNo && (
                    <span className="text-xs text-white/80 tabular-nums">
                      Pertemuan ke-{activeJournal.meetingNo}
                    </span>
                  )}
                </div>
                <h3 id="student-journal-detail-title" className="text-base sm:text-lg font-bold leading-snug">
                  {activeJournal.topic || activeJournal.chapter || "Ringkasan Jurnal Belajar"}
                </h3>
                <p className="text-xs text-white/80">
                  {formatLongIndonesianDate(normalizeDateKey(activeJournal.date, activeJournal.timestamp) || selectedDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJournal(null)}
                aria-label="Tutup detail jurnal"
                className="min-w-[44px] min-h-[44px] rounded-xl text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeJournal.teacherName && (
                  <div className="p-3 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-center gap-2.5">
                    <User className="w-4 h-4 text-m3-primary shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[11px] text-m3-onSurfaceVariant block">Ustadz Pengajar</span>
                      <span className="font-semibold text-m3-onSurface truncate block">
                        {activeJournal.teacherName}
                      </span>
                    </div>
                  </div>
                )}

                {activeJournal.pageOrAyah && (
                  <div className="p-3 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-m3-secondary shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[11px] text-m3-onSurfaceVariant block">Halaman / Ayat</span>
                      <span className="font-semibold text-m3-onSurface truncate block">
                        {activeJournal.pageOrAyah}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-1.5">
                <span className="text-xs font-bold text-m3-onSurface block">
                  Catatan &amp; Poin Penting Pelajaran
                </span>
                <p className="text-xs sm:text-sm text-m3-onSurfaceVariant leading-relaxed whitespace-pre-line">
                  {activeJournal.notes?.trim() || "Tidak ada catatan tambahan dari pengajar pada pertemuan ini."}
                </p>
              </div>

              {activeJournal.recordingSummary && (
                <div className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-1.5">
                  <span className="text-xs font-bold text-m3-onSurface flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-m3-secondary" />
                    Ringkasan Rekaman
                  </span>
                  <p className="text-xs sm:text-sm text-m3-onSurfaceVariant leading-relaxed whitespace-pre-line">
                    {activeJournal.recordingSummary}
                  </p>
                </div>
              )}

              {(activeJournal.mediaUrl || (activeJournal.mediaLinks && activeJournal.mediaLinks.length > 0)) && (
                <div className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-2">
                  <span className="text-xs font-bold text-m3-onSurface flex items-center gap-1.5">
                    <PlayCircle className="w-4 h-4 text-m3-secondary" />
                    Tautan Rekaman / Materi Kelas
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeJournal.mediaLinks && activeJournal.mediaLinks.length > 0 ? (
                      activeJournal.mediaLinks.map((m, i) => (
                        <a
                          key={i}
                          href={m.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-m3-surface border border-m3-outline hover:bg-m3-primaryContainer/40 text-xs font-semibold text-m3-primary"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{m.label || `Rekaman ${i + 1}`}</span>
                        </a>
                      ))
                    ) : (
                      activeJournal.mediaUrl && (
                        <a
                          href={activeJournal.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-m3-surface border border-m3-outline hover:bg-m3-primaryContainer/40 text-xs font-semibold text-m3-primary"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Buka Tautan Materi</span>
                        </a>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-m3-surfaceLow border-t border-m3-outline flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveJournal(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-m3-outline bg-m3-surface hover:bg-m3-outlineVariant/40 text-xs font-semibold text-m3-onSurface cursor-pointer"
              >
                Tutup
              </button>
              <Link
                href="/dashboard/siswa/jurnal"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-m3-primary hover:opacity-90 text-m3-onPrimary text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Buka Halaman Jurnal &amp; Faedah</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
