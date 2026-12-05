"use client";

import { useState, useEffect, useMemo } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, where } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { 
  Users, Search, Download, ChevronLeft, ChevronRight, Calendar, 
  CheckCircle2, Clock, UserX, PieChart as PieChartIcon, 
  Coffee, BookOpen
} from "lucide-react";
import * as XLSX from "xlsx";
import { getWIBDateString } from "@/lib/utils/date";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { normalizeTeacherName, normalizeClassName } from "@/lib/constants";
import Link from "next/link";

/**
 * Structured teacher identity matcher.
 * Prioritizes deterministic ID comparison (teacherId), falling back to exact normalized name equality.
 */
const isTeacherMatch = (
  teacherIdA?: string,
  teacherNameA?: string,
  teacherIdB?: string,
  teacherNameB?: string
): boolean => {
  if (teacherIdA && teacherIdB && teacherIdA === teacherIdB) return true;
  const nA = normalizeTeacherName(teacherNameA || "");
  const nB = normalizeTeacherName(teacherNameB || "");
  return Boolean(nA && nB && nA !== "-" && nA === nB);
};

export default function AdminAbsenGuru() {
  const { user } = useAuth();
  const [attendances, setAttendances] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDate, setFilterDate] = useState(getWIBDateString());
  const [filterSession, setFilterSession] = useState("ALL");
  const [activeTab, setActiveTab] = useState<"ALL" | "HADIR" | "IZIN" | "BELUM">("ALL");
  const [kaldikEvents, setKaldikEvents] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const db = getDb();
      if (!db) return;
      try {
        setLoading(true);
        // 1. Fetch all teachers
        const qTeachers = query(collection(db, "users"), where("role", "==", "guru"));
        const snapTeachers = await getDocs(qTeachers);
        const tList = snapTeachers.docs.map(d => ({ id: d.id, ...d.data() }));
        setTeachers(tList);

        // 2. Fetch all schedules
        const snapSchedules = await getDocs(collection(db, "schedules"));
        const sList = snapSchedules.docs.map(d => ({ id: d.id, ...d.data() }));
        setSchedules(sList);

        // 3. Fetch teacher attendance
        const q = query(collection(db, "teacher_attendance"), orderBy("timestamp", "desc"));
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setAttendances(data);

        // 4. Fetch Kaldik events (to auto-detect official holidays)
        const snapKaldik = await getDocs(collection(db, "kaldik"));
        const kList = snapKaldik.docs.map(d => ({ id: d.id, ...d.data() }));
        setKaldikEvents(kList);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Date Information
  const dateInfo = useMemo(() => {
    if (!filterDate) return { dayName: "Senin", isWeekend: false, formatted: "" };
    const [y, m, d] = filterDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayIdx = dateObj.getDay(); // 0 = Ahad, 6 = Sabtu
    const isWeekend = dayIdx === 0 || dayIdx === 6;
    const HARI_MAP = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const dayName = HARI_MAP[dayIdx] || "Senin";

    const formatted = dateObj.toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });

    return { dayName, isWeekend, formatted };
  }, [filterDate]);

  // Check if selected filterDate is a Kaldik holiday
  const holidayEvent = useMemo(() => {
    if (!filterDate) return null;
    return (
      kaldikEvents.find((e: any) => {
        if (e.type !== "libur") return false;
        const start = e.startDate;
        const end = e.endDate || e.startDate;
        return filterDate >= start && filterDate <= end;
      }) || null
    );
  }, [kaldikEvents, filterDate]);

  // Date Nav Helpers
  const shiftDate = (days: number) => {
    const [y, m, d] = filterDate.split("-").map(Number);
    const date = new Date(y, m - 1, d, 12, 0, 0);
    date.setDate(date.getDate() + days);
    const newStr = getWIBDateString(date);
    setFilterDate(newStr);
  };

  const setDateToday = () => {
    setFilterDate(getWIBDateString());
  };

  // Attendance submitted on the selected date
  const dayAttendances = useMemo(() => {
    return attendances.filter(a => a.date === filterDate);
  }, [attendances, filterDate]);

  // Find all teachers scheduled on this specific day (e.g. "Kamis")
  const scheduledTeachersToday = useMemo(() => {
    if (dateInfo.isWeekend || holidayEvent) return [];

    const map = new Map<string, { teacherId?: string; teacherName: string; classes: string[]; subjects: string[]; slotCount: number }>();
    const seenClassDays = new Set<string>();

    schedules.forEach(sched => {
      if (sched.hari === dateInfo.dayName && sched.slots) {
        const rawClass = (sched.angkatan || sched.className || "") as string;
        const canonClass = normalizeClassName(rawClass);
        const classDayKey = `${canonClass}__${sched.hari}`;
        if (seenClassDays.has(classDayKey)) return;
        seenClassDays.add(classDayKey);

        Object.entries(sched.slots).forEach(([_, slotData]: [string, any]) => {
          if (slotData && (slotData.teacher || slotData.teacherId)) {
            const rawTeacher = (slotData.teacher || "").trim();
            const slotTeacherId = (slotData.teacherId || "").trim();

            // Match with teacher list by structured ID first, then normalized name
            const matched = teachers.find(t => 
              (slotTeacherId && t.id === slotTeacherId) ||
              isTeacherMatch(t.id, t.name, slotTeacherId, rawTeacher)
            );
            const canonicalId = matched?.id || slotTeacherId || undefined;
            const canonicalName = matched?.name || rawTeacher;
            if (!canonicalName) return;

            const mapKey = canonicalId || canonicalName;
            const existing = map.get(mapKey) || {
              teacherId: canonicalId,
              teacherName: canonicalName,
              classes: [] as string[],
              subjects: [] as string[],
              slotCount: 0
            };

            const className = (sched.angkatan || sched.className || "") as string;
            if (className && !existing.classes.includes(className)) {
              existing.classes.push(className);
            }
            if (slotData.subject && !existing.subjects.includes(slotData.subject as string)) {
              existing.subjects.push(slotData.subject as string);
            }
            existing.slotCount += 1;
            map.set(mapKey, existing);
          }
        });
      }
    });

    return Array.from(map.values());
  }, [schedules, dateInfo, teachers, holidayEvent]);

  // Metrics calculation
  const stats = useMemo(() => {
    if (dateInfo.isWeekend || holidayEvent) {
      return {
        totalScheduled: 0,
        hadirCount: 0,
        izinCount: 0,
        belumCount: 0,
        unsubmittedTeachers: []
      };
    }

    const hadirList = dayAttendances.filter(a => (a.status || "").toLowerCase() === "hadir");
    const izinList = dayAttendances.filter(a => {
      const st = (a.status || "").toLowerCase();
      return st === "izin" || st === "sakit";
    });

    // Check which scheduled teachers have not yet submitted attendance using deterministic identity match
    const unsubmittedTeachers = scheduledTeachersToday.filter(sched => {
      const hasAttended = dayAttendances.some(a => 
        isTeacherMatch(a.teacherId || a.userId, a.teacherName, sched.teacherId, sched.teacherName)
      );
      return !hasAttended;
    });

    return {
      totalScheduled: scheduledTeachersToday.length,
      hadirCount: hadirList.length,
      izinCount: izinList.length,
      belumCount: unsubmittedTeachers.length,
      unsubmittedTeachers
    };
  }, [dateInfo.isWeekend, holidayEvent, dayAttendances, scheduledTeachersToday]);

  // Chart Data
  const chartData = useMemo(() => {
    if (dateInfo.isWeekend || holidayEvent || stats.totalScheduled === 0) return [];
    return [
      { name: "Hadir", value: stats.hadirCount, color: "#006B36" },
      { name: "Izin / Sakit", value: stats.izinCount, color: "#785900" },
      { name: "Belum Absen", value: stats.belumCount, color: "#BA1A1A" }
    ].filter(d => d.value > 0);
  }, [dateInfo.isWeekend, holidayEvent, stats]);

  // Filtered rows for the table
  const filteredRows = useMemo(() => {
    if (dateInfo.isWeekend || holidayEvent) return [];

    if (activeTab === "BELUM") {
      return stats.unsubmittedTeachers
        .filter(t => t.teacherName.toLowerCase().includes(searchTerm.toLowerCase()))
        .map(t => ({
          id: `unsub_${t.teacherName}`,
          teacherName: t.teacherName,
          sessionType: "-",
          status: "belum_absen",
          timestamp: null,
          notes: `Jadwal Mengajar: ${t.subjects.join(", ")} (${t.classes.join(", ")})`
        }));
    }

    return dayAttendances.filter(a => {
      const matchSession = filterSession !== "ALL" ? a.sessionType === filterSession : true;
      const matchSearch = (a.teacherName || "").toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchTab = true;
      const st = (a.status || "").toLowerCase();
      if (activeTab === "HADIR") matchTab = st === "hadir";
      if (activeTab === "IZIN") matchTab = st === "izin" || st === "sakit";

      return matchSession && matchSearch && matchTab;
    });
  }, [dateInfo.isWeekend, dayAttendances, activeTab, filterSession, searchTerm, stats.unsubmittedTeachers]);

  const handleExport = () => {
    const exportData = filteredRows.map(a => ({
      "Tanggal": filterDate,
      "Hari": dateInfo.dayName,
      "Nama Ustadz/Guru": a.teacherName,
      "Sesi": a.sessionType,
      "Status Kehadiran": a.status === "belum_absen" ? "BELUM ABSEN" : a.status?.toUpperCase(),
      "Waktu Submit": a.timestamp ? new Date(a.timestamp).toLocaleTimeString("id-ID") : "-",
      "Keterangan / Info Jadwal": a.notes || "-"
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "AbsenGuru");
    XLSX.writeFile(wb, `Rekap_Absen_Guru_${filterDate}.xlsx`);
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="p-4 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer border border-m3-outline text-sm font-medium">
        Akses ditolak.
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-m3-surface p-6 rounded-2xl border border-m3-outline shadow-m3-1">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
            <Link href="/dashboard/admin/data-kehadiran" className="text-m3-primary hover:underline font-medium">
              Pusat Kontrol Data & Kehadiran
            </Link>
            <span>/</span>
            <span>Rekap Absen Asatidzah</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold text-m3-onSurface mb-1 flex items-center gap-3 tracking-tight">
            <Users className="h-7 w-7 text-m3-primary shrink-0" strokeWidth={1.5} />
            <span>Rekap Absen Asatidzah</span>
          </h1>
          <p className="text-m3-onSurfaceVariant text-sm">
            Pemantauan kehadiran asatidzah yang terjadwal mengajar pada hari aktif (Senin - Jumat).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <Link
            href="/dashboard/admin/data-kehadiran"
            className="min-h-[40px] bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline px-4 py-2 rounded-xl text-xs font-medium transition-colors inline-flex items-center gap-1.5"
          >
            Pusat Kontrol Hub
          </Link>
          {!dateInfo.isWeekend && (
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[40px] bg-mti-navy hover:opacity-95 text-white px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 transition-opacity shadow-m3-1 cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={1.5} /> Export Excel
            </button>
          )}
        </div>
      </div>

      {/* Date Navigation Bar */}
      <div className="bg-m3-surface p-4 md:p-5 rounded-2xl shadow-m3-1 border border-m3-outline flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftDate(-1)}
            className="min-h-[40px] px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-xl font-medium transition-colors inline-flex items-center gap-1 text-xs md:text-sm cursor-pointer"
            title="Kemarin"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} /> Kemarin
          </button>
          
          <button
            type="button"
            onClick={setDateToday}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium border transition-colors cursor-pointer ${
              filterDate === getWIBDateString()
                ? "bg-mti-navy border-mti-navy text-white"
                : "bg-m3-surfaceLow border-m3-outline text-m3-onSurfaceVariant hover:bg-m3-outlineVariant"
            }`}
          >
            Hari Ini
          </button>

          <button
            type="button"
            onClick={() => shiftDate(1)}
            className="min-h-[40px] px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-xl font-medium transition-colors inline-flex items-center gap-1 text-xs md:text-sm cursor-pointer"
            title="Besok"
          >
            Besok <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
            dateInfo.isWeekend 
              ? "bg-m3-tertiaryContainer border-m3-outline text-m3-onTertiaryContainer" 
              : holidayEvent
              ? "bg-m3-errorContainer border-m3-outline text-m3-onErrorContainer"
              : "bg-m3-surfaceLow border-m3-outline text-m3-onSurface"
          }`}>
            <Calendar className="w-4 h-4 text-m3-primary shrink-0" strokeWidth={1.5} />
            <span className="font-semibold text-sm tabular-nums">{dateInfo.formatted}</span>
            {dateInfo.isWeekend && (
              <span className="bg-m3-tertiary text-m3-onTertiary text-xs px-2.5 py-0.5 rounded-lg font-medium">
                Libur
              </span>
            )}
            {holidayEvent && !dateInfo.isWeekend && (
              <span className="bg-m3-error text-white text-xs px-2.5 py-0.5 rounded-lg font-medium">
                Libur Resmi
              </span>
            )}
          </div>
          <input 
            type="date"
            aria-label="Pilih tanggal rekap absen asatidzah"
            value={filterDate}
            onChange={e => setFilterDate(e.target.value)}
            className="min-h-[40px] px-3 py-2 border border-m3-outline rounded-xl text-base sm:text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-m3-primary bg-m3-surface text-m3-onSurface"
          />
        </div>
      </div>

      {/* WEEKEND OR KALDIK HOLIDAY NOTICE */}
      {dateInfo.isWeekend ? (
        <div className="bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-outline p-6 rounded-2xl shadow-m3-1 flex flex-col md:flex-row items-center gap-5">
          <div className="w-14 h-14 bg-m3-surface border border-m3-outline rounded-xl flex items-center justify-center shrink-0">
            <Coffee className="w-7 h-7 text-m3-tertiary" strokeWidth={1.5} />
          </div>
          <div className="space-y-1 text-center md:text-left">
            <h2 className="text-xl font-semibold">Hari Libur Akhir Pekan ({dateInfo.dayName})</h2>
            <p className="text-sm max-w-2xl opacity-90">
              Kegiatan Belajar Mengajar (KBM) dan kewajiban absensi asatidzah diliburkan pada hari Sabtu dan Ahad. Rekapitulasi absensi harian hanya aktif pada hari kerja (Senin - Jumat).
            </p>
          </div>
        </div>
      ) : holidayEvent ? (
        <div className="bg-m3-errorContainer text-m3-onErrorContainer border border-m3-outline p-6 rounded-2xl shadow-m3-1 flex flex-col md:flex-row items-center gap-5">
          <div className="w-14 h-14 bg-m3-surface border border-m3-outline rounded-xl flex items-center justify-center shrink-0">
            <Calendar className="w-7 h-7 text-m3-error" strokeWidth={1.5} />
          </div>
          <div className="space-y-1 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-m3-error text-white text-xs font-medium mb-1">
              <span>Hari Libur Resmi ({dateInfo.dayName})</span>
            </div>
            <h2 className="text-xl font-semibold">{holidayEvent.title}</h2>
            <p className="text-sm max-w-2xl opacity-90">
              {holidayEvent.notes || holidayEvent.description || "Kegiatan Belajar Mengajar (KBM) dan kewajiban absensi asatidzah diliburkan sesuai agenda Kalender Akademik Ma'had."}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Stats & Chart Grid (Hari Kerja) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Metric Cards */}
            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-m3-surface p-5 rounded-2xl border border-m3-outline shadow-m3-1 flex flex-col justify-between">
                <div className="flex items-center justify-between text-m3-onSurfaceVariant mb-2">
                  <span className="text-xs font-medium">Ustadz Terjadwal</span>
                  <BookOpen className="w-5 h-5 text-m3-primary shrink-0" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-semibold text-m3-onSurface tabular-nums">{stats.totalScheduled}</div>
                <span className="text-xs text-m3-onSurfaceVariant mt-1">Ada jam mengajar hari ini</span>
              </div>

              <div className="bg-m3-secondaryContainer/50 p-5 rounded-2xl border border-m3-outline shadow-m3-1 flex flex-col justify-between">
                <div className="flex items-center justify-between text-m3-onSecondaryContainer mb-2">
                  <span className="text-xs font-medium">Sudah Hadir</span>
                  <CheckCircle2 className="w-5 h-5 text-m3-secondary shrink-0" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-semibold text-m3-onSecondaryContainer tabular-nums">{stats.hadirCount}</div>
                <span className="text-xs text-m3-secondary font-medium tabular-nums mt-1">
                  {stats.totalScheduled > 0 ? Math.round((stats.hadirCount / stats.totalScheduled) * 100) : 0}% Kehadiran
                </span>
              </div>

              <div className="bg-m3-tertiaryContainer/50 p-5 rounded-2xl border border-m3-outline shadow-m3-1 flex flex-col justify-between">
                <div className="flex items-center justify-between text-m3-onTertiaryContainer mb-2">
                  <span className="text-xs font-medium">Izin / Sakit</span>
                  <Clock className="w-5 h-5 text-m3-tertiary shrink-0" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-semibold text-m3-onTertiaryContainer tabular-nums">{stats.izinCount}</div>
                <span className="text-xs text-m3-tertiary font-medium mt-1">Berhalangan hadir</span>
              </div>

              <div className="bg-m3-errorContainer/50 p-5 rounded-2xl border border-m3-outline shadow-m3-1 flex flex-col justify-between">
                <div className="flex items-center justify-between text-m3-onErrorContainer mb-2">
                  <span className="text-xs font-medium">Belum Absen</span>
                  <UserX className="w-5 h-5 text-m3-error shrink-0" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-semibold text-m3-onErrorContainer tabular-nums">{stats.belumCount}</div>
                <span className="text-xs text-m3-error font-medium mt-1">Dari ustadz terjadwal</span>
              </div>
            </div>

            {/* Attendance Visual Ratio */}
            <div className="bg-m3-surface p-5 rounded-2xl border border-m3-outline shadow-m3-1 flex items-center gap-4">
              <div className="w-28 h-28 shrink-0">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={45}
                        paddingAngle={4}
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid var(--color-outline)",
                          backgroundColor: "var(--color-surface)",
                          color: "var(--color-on-surface)",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-m3-onSurfaceVariant text-xs font-medium text-center">
                    Belum Ada Data
                  </div>
                )}
              </div>
              <div className="space-y-1.5 text-xs flex-1">
                <h4 className="font-semibold text-m3-onSurface text-sm mb-2 flex items-center gap-1.5">
                  <PieChartIcon className="w-4 h-4 text-m3-primary shrink-0" strokeWidth={1.5} />
                  <span>Proporsi Kehadiran</span>
                </h4>
                <div className="flex items-center justify-between text-m3-onSurfaceVariant">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-m3-secondary"></span> Hadir</span>
                  <strong className="text-m3-secondary font-semibold tabular-nums">{stats.hadirCount}</strong>
                </div>
                <div className="flex items-center justify-between text-m3-onSurfaceVariant">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-m3-tertiary"></span> Izin/Sakit</span>
                  <strong className="text-m3-tertiary font-semibold tabular-nums">{stats.izinCount}</strong>
                </div>
                <div className="flex items-center justify-between text-m3-onSurfaceVariant">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-m3-error"></span> Belum Absen</span>
                  <strong className="text-m3-error font-semibold tabular-nums">{stats.belumCount}</strong>
                </div>
              </div>
            </div>

          </div>

          {/* Filter Tabs & Search Bar */}
          <div className="bg-m3-surface p-4 rounded-2xl shadow-m3-1 border border-m3-outline flex flex-col md:flex-row gap-4 items-center justify-between">
            
            {/* Quick Tabs */}
            <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs md:text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                  activeTab === "ALL" 
                    ? "bg-mti-navy text-white shadow-m3-1" 
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outlineVariant"
                }`}
              >
                Sudah Absen ({dayAttendances.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("HADIR")}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs md:text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                  activeTab === "HADIR" 
                    ? "bg-m3-secondary text-m3-onSecondary shadow-m3-1" 
                    : "bg-m3-secondaryContainer/60 text-m3-onSecondaryContainer hover:bg-m3-secondaryContainer"
                }`}
              >
                Hadir ({stats.hadirCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("IZIN")}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs md:text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                  activeTab === "IZIN" 
                    ? "bg-m3-tertiary text-m3-onTertiary shadow-m3-1" 
                    : "bg-m3-tertiaryContainer/60 text-m3-onTertiaryContainer hover:bg-m3-tertiaryContainer"
                }`}
              >
                Izin / Sakit ({stats.izinCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("BELUM")}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs md:text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                  activeTab === "BELUM" 
                    ? "bg-m3-error text-white shadow-m3-1" 
                    : "bg-m3-errorContainer/60 text-m3-onErrorContainer hover:bg-m3-errorContainer"
                }`}
              >
                Belum Absen ({stats.belumCount})
              </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              {activeTab !== "BELUM" && (
                <select 
                  aria-label="Filter sesi mengajar"
                  value={filterSession}
                  onChange={e => setFilterSession(e.target.value)}
                  className="min-h-[40px] px-3 py-2 border border-m3-outline rounded-xl text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-m3-primary bg-m3-surface text-m3-onSurface"
                >
                  <option value="ALL">Semua Sesi</option>
                  <option value="SMA">Sesi Pagi (SMA)</option>
                  <option value="MTI">Sesi Malam (MTI)</option>
                </select>
              )}

              <div className="relative flex-1 md:w-60">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                <input 
                  type="text" 
                  aria-label="Cari nama ustadz"
                  placeholder="Cari nama ustadz..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="min-h-[40px] w-full pl-9 pr-4 py-2 border border-m3-outline bg-m3-surface text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>
            </div>

          </div>

          {/* Table Data */}
          <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold text-xs">Nama Ustadz</th>
                    <th className="px-4 py-3.5 font-semibold text-xs">Sesi Mengajar</th>
                    <th className="px-4 py-3.5 font-semibold text-xs">Status Kehadiran</th>
                    <th className="px-4 py-3.5 font-semibold text-xs">Waktu Submit</th>
                    <th className="px-4 py-3.5 font-semibold text-xs">Keterangan / Jadwal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outlineVariant">
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-m3-onSurfaceVariant text-sm">Memuat data absensi...</td></tr>
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-m3-onSurfaceVariant text-sm">
                        {activeTab === "BELUM" 
                          ? "Semua asatidzah yang terjadwal hari ini telah mengisi absensi." 
                          : "Tidak ada data absensi untuk filter ini."}
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((a: any) => {
                      const statusLower = (a.status || "").toLowerCase();
                      const statusLabel =
                        statusLower === "belum_absen"
                          ? "Belum Absen"
                          : statusLower === "hadir"
                          ? "Hadir"
                          : statusLower === "izin"
                          ? "Izin"
                          : statusLower === "sakit"
                          ? "Sakit"
                          : statusLower === "terlambat"
                          ? "Terlambat"
                          : a.status;

                      return (
                        <tr key={a.id} className="hover:bg-m3-surfaceLow/60 transition-colors">
                          <td className="px-4 py-3.5 font-semibold text-m3-onSurface">
                            Ustadz {a.teacherName}
                          </td>
                          <td className="px-4 py-3.5">
                            {a.sessionType !== "-" ? (
                              <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${a.sessionType === 'SMA' ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer' : 'bg-m3-surfaceLow text-m3-onSurface border border-m3-outline'}`}>
                                {a.sessionType}
                              </span>
                            ) : (
                              <span className="text-m3-onSurfaceVariant text-xs font-medium">Terjadwal</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1.5 ${
                              statusLower === 'hadir' ? 'bg-m3-secondaryContainer text-m3-onSecondaryContainer' :
                              statusLower === 'izin' || statusLower === 'sakit' || statusLower === 'terlambat' ? 'bg-m3-tertiaryContainer text-m3-onTertiaryContainer' :
                              'bg-m3-errorContainer text-m3-onErrorContainer'
                            }`}>
                              {statusLower === 'hadir' ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                              ) : statusLower === 'belum_absen' ? (
                                <UserX className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                              ) : (
                                <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                              )}
                              <span>{statusLabel}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-m3-onSurfaceVariant font-medium tabular-nums">
                            {a.timestamp ? new Date(a.timestamp).toLocaleTimeString("id-ID") : "-"}
                          </td>
                          <td className="px-4 py-3.5 text-m3-onSurfaceVariant max-w-sm truncate">
                            {a.notes || "-"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
