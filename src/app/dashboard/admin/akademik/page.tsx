"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import {
  Calendar,
  Library,
  ChevronRight,
  Activity,
  Clock,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  MapPin,
  User,
  Users,
  Printer,
  Download,
  Search,
  Layers,
  GraduationCap,
  CalendarDays,
  AlertCircle,
  SunMedium,
  Check,
  ClipboardCheck,
  UserCheck,
} from "lucide-react";
import {
  MATA_PELAJARAN,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  HARI,
  getScheduleSlots,
  ScheduleSlot,
  getClassId,
  normalizeClassName,
  normalizeTeacherName,
  getEquivalentClasses,
} from "@/lib/constants";
import { getWIBDate, getWIBDateString, getWIBDayName, compareScheduleSlots } from "@/lib/utils/date";
import { PageHeader, StatusBadge, SurfaceCard } from "@/components/ui";

const DAYS_IN_WEEK = ["Ah", "Sn", "Sl", "Rb", "Km", "Jm", "Sb"];
const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function getTimestampFromDateStr(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return new Date(parseInt(y), parseInt(m) - 1, parseInt(d)).getTime();
}

// Helper untuk cek apakah slot KBM sedang berlangsung saat ini
function isSlotCurrentlyActive(timeRangeStr: string): boolean {
  if (!timeRangeStr) return false;
  try {
    const now = new Date();
    // Gunakan jam & menit lokal WIB
    const nowHours = now.getHours();
    const nowMinutes = now.getMinutes();
    const currentTotalMin = nowHours * 60 + nowMinutes;

    // Normalisasi contoh: "07.30 - 08.10 WIB" atau "08:15 - 09:45"
    const cleaned = timeRangeStr.replace(/WIB/gi, "").trim();
    const parts = cleaned.split("-").map((p) => p.trim());
    if (parts.length < 2) return false;

    const parseTimeToMin = (tStr: string) => {
      const formatted = tStr.replace(".", ":");
      const [h, m] = formatted.split(":").map((v) => parseInt(v.trim()));
      if (isNaN(h)) return null;
      return h * 60 + (isNaN(m) ? 0 : m);
    };

    const startMin = parseTimeToMin(parts[0]);
    const endMin = parseTimeToMin(parts[1]);

    if (startMin !== null && endMin !== null) {
      return currentTotalMin >= startMin && currentTotalMin <= endMin;
    }
  } catch (e) {
    return false;
  }
  return false;
}

export default function AkademikDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  // Live Current Time
  const [currentTimeStr, setCurrentTimeStr] = useState("");

  // Stats
  const [totalKegiatan, setTotalKegiatan] = useState(0);
  const [kegiatanBulanIni, setKegiatanBulanIni] = useState(0);
  const [kegiatanAktif, setKegiatanAktif] = useState(0);

  // Kaldik Events
  const [events, setEvents] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date>(new Date());

  // Jadwal Controls
  const todayWIBName = getWIBDayName();
  const [selectedHari, setSelectedHari] = useState<string>(
    HARI.includes(todayWIBName) ? todayWIBName : "Senin"
  );
  const [selectedCategory, setSelectedCategory] = useState("SMA");
  const [selectedAngkatan, setSelectedAngkatan] = useState(getClassesForCategory("SMA")[0]);

  // Schedule Slots State
  const [scheduleData, setScheduleData] = useState<
    Record<string, { subject: string; teacher: string; teacherId?: string }>
  >({});
  const [slotDefs, setSlotDefs] = useState<ScheduleSlot[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);

  // All Schedules Cache for Teacher Summary Matrix
  const [allSchedules, setAllSchedules] = useState<any[]>([]);
  const [teacherSearchQuery, setTeacherSearchQuery] = useState("");
  const [teacherCategoryFilter, setTeacherCategoryFilter] = useState<string>("all");

  // Live Clock Effect
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, "0");
      const m = String(now.getMinutes()).padStart(2, "0");
      const s = String(now.getSeconds()).padStart(2, "0");
      setCurrentTimeStr(`${h}:${m}:${s} WIB`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Kaldik and All Schedules
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const db = getDb();
        if (!db) return;

        // 1. Fetch Kaldik
        const kaldikQ = query(collection(db, "kaldik"), orderBy("startDate", "asc"));
        const snapKaldik = await getDocs(kaldikQ);
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const todayStr = getWIBDateString();

        let tKegiatan = 0;
        let bIni = 0;
        let aktif = 0;
        let upcoming: any[] = [];
        let allKaldikEvents: any[] = [];

        snapKaldik.forEach((d) => {
          const data = d.data();
          const ev = { id: d.id, ...data };
          allKaldikEvents.push(ev);
          tKegiatan++;

          const start = new Date(data.startDate);
          if (start.getMonth() === currentMonth && start.getFullYear() === currentYear) {
            bIni++;
          }
          if (todayStr >= data.startDate && todayStr <= (data.endDate || data.startDate)) {
            aktif++;
          }
          if (data.startDate >= todayStr) {
            upcoming.push(ev);
          }
        });

        setEvents(allKaldikEvents);
        setTotalKegiatan(tKegiatan);
        setKegiatanBulanIni(bIni);
        setKegiatanAktif(aktif);

        upcoming = upcoming.sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 5);
        setUpcomingEvents(upcoming);

        // 2. Fetch all schedules for teacher distribution matrix
        const snapAllSchedules = await getDocs(collection(db, "schedules"));
        const rawSchedList: any[] = [];
        snapAllSchedules.forEach((d) => {
          rawSchedList.push({ id: d.id, ...d.data() });
        });
        setAllSchedules(rawSchedList);
      } catch (e) {
        console.error("Gagal memuat data akademik:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch Specific Class Schedule
  useEffect(() => {
    const fetchClassSchedule = async () => {
      const db = getDb();
      if (!db) return;
      setScheduleLoading(true);
      try {
        const canonical = normalizeClassName(selectedAngkatan);
        const classId = getClassId(selectedAngkatan);
        const equivalents = getEquivalentClasses(selectedAngkatan);

        // 1. Candidate IDs
        const candidateDocIds = [
          `${classId}_${selectedHari}`,
          `${selectedAngkatan}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
          `${canonical}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
        ];

        equivalents.forEach((eq) => {
          candidateDocIds.push(`${eq}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""));
        });

        let foundData: any = null;
        for (const cId of candidateDocIds) {
          const snap = await getDoc(doc(db, "schedules", cId));
          if (snap.exists()) {
            const d = snap.data();
            if (d && d.slots && Object.keys(d.slots).length > 0) {
              foundData = d;
              break;
            }
          }
        }

        // 2. Query fallback if not found by direct docId
        if (!foundData) {
          const q = query(collection(db, "schedules"), where("hari", "==", selectedHari));
          const snapSched = await getDocs(q);
          snapSched.forEach((d) => {
            const data = d.data();
            const angkatan = data.angkatan || data.className || "";
            const norm = normalizeClassName(angkatan);
            if (
              data.classId === classId ||
              norm === canonical ||
              equivalents.includes(angkatan) ||
              angkatan === selectedAngkatan
            ) {
              if (data.slots && Object.keys(data.slots).length > 0) {
                foundData = data;
              }
            }
          });
        }

        if (foundData) {
          setScheduleData(foundData.slots || {});
          if (foundData.slotDefs && foundData.slotDefs.length > 0) {
            setSlotDefs([...foundData.slotDefs].sort(compareScheduleSlots));
          } else {
            setSlotDefs(getScheduleSlots(selectedHari, selectedAngkatan).sort(compareScheduleSlots));
          }
        } else {
          setScheduleData({});
          setSlotDefs(getScheduleSlots(selectedHari, selectedAngkatan).sort(compareScheduleSlots));
        }
      } catch (e) {
        console.error("Gagal memuat jadwal spesifik:", e);
      } finally {
        setScheduleLoading(false);
      }
    };

    fetchClassSchedule();
  }, [selectedAngkatan, selectedHari]);

  // Calendar Event Mapping
  const eventMap = useMemo(() => {
    const map = new Map<number, any[]>();
    events.forEach((ev) => {
      const startT = getTimestampFromDateStr(ev.startDate);
      const endT = getTimestampFromDateStr(ev.endDate || ev.startDate);
      for (let t = startT; t <= endT; t += 24 * 60 * 60 * 1000) {
        if (!map.has(t)) map.set(t, []);
        map.get(t)!.push(ev);
      }
    });
    return map;
  }, [events]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // Selected date events in calendar
  const selectedDateEvents = useMemo(() => {
    if (!selectedCalendarDate) return [];
    const t = new Date(
      selectedCalendarDate.getFullYear(),
      selectedCalendarDate.getMonth(),
      selectedCalendarDate.getDate()
    ).getTime();
    return eventMap.get(t) || [];
  }, [selectedCalendarDate, eventMap]);

  // Active slots count today
  const filledSlotsCount = useMemo(() => {
    return Object.values(scheduleData).filter((s) => s.subject && s.subject.trim() !== "").length;
  }, [scheduleData]);

  // Asatidzah on duty on selected day (Deduplicated Canonical Names)
  const teachersOnDuty = useMemo(() => {
    const teacherSet = new Set<string>();
    allSchedules.forEach((sch) => {
      if (sch.hari === selectedHari && sch.slots) {
        Object.values(sch.slots).forEach((s: any) => {
          if (s && s.teacher && s.teacher !== "-" && s.teacher.trim() !== "") {
            const norm = normalizeTeacherName(s.teacher);
            if (norm && norm !== "-") {
              teacherSet.add(norm);
            }
          }
        });
      }
    });
    return Array.from(teacherSet);
  }, [allSchedules, selectedHari]);

  // Count of teachers per category for filter badges
  const categoryTeacherCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0, SD: 0, SMA: 0, MTI: 0, TK: 0 };
    const seen = {
      all: new Set<string>(),
      SD: new Set<string>(),
      SMA: new Set<string>(),
      MTI: new Set<string>(),
      TK: new Set<string>(),
    };

    allSchedules.forEach((sch) => {
      const rawCls = sch.angkatan || sch.className || "Kelas";
      const canonicalClass = normalizeClassName(rawCls);
      let cat = "SMA";
      if (canonicalClass.includes("SD")) cat = "SD";
      else if (canonicalClass.includes("MTI") || canonicalClass.includes("Marwah") || canonicalClass.startsWith("Angkatan")) cat = "MTI";
      else if (canonicalClass.includes("TK")) cat = "TK";
      else if (canonicalClass.includes("Tahsina")) cat = "Tahsina";

      if (sch.slots) {
        Object.values(sch.slots).forEach((s: any) => {
          if (s && s.teacher && s.teacher !== "-" && s.teacher.trim() !== "" && s.teacher !== "Kosong") {
            const rawTeacher = s.teacher;
            const teacherNames = rawTeacher.split(" / ").map((t: string) => t.trim()).filter((t: string) => t && t !== "-");
            teacherNames.forEach((tName: string) => {
              const normTeacher = normalizeTeacherName(tName);
              if (normTeacher !== "-") {
                seen.all.add(normTeacher);
                if (seen[cat as keyof typeof seen]) {
                  seen[cat as keyof typeof seen].add(normTeacher);
                }
              }
            });
          }
        });
      }
    });

    counts.all = seen.all.size;
    counts.SD = seen.SD.size;
    counts.SMA = seen.SMA.size;
    counts.MTI = seen.MTI.size;
    counts.TK = seen.TK.size;

    return counts;
  }, [allSchedules]);

  // Teacher Schedule Distribution Matrix with Parallel Class Deduplication & Jenjang Category Filtering
  const teacherDistributionList = useMemo(() => {
    // Map: canonicalTeacher -> data structure
    const map: Record<
      string,
      {
        teacher: string;
        // sessionKey -> { subject, hari, slotId, category, classes }
        sessions: Record<string, { subject: string; hari: string; slotId: string; category: string; classes: Set<string> }>;
        subjects: Set<string>;
        classes: Set<string>;
        categories: Set<string>;
      }
    > = {};

    const seenClassDays = new Set<string>();

    allSchedules.forEach((sch) => {
      const rawCls = sch.angkatan || sch.className || "Kelas";
      const canonicalClass = normalizeClassName(rawCls);
      const hari = sch.hari || "Senin";
      const classDayKey = `${canonicalClass}__${hari}`;
      if (seenClassDays.has(classDayKey)) return;
      seenClassDays.add(classDayKey);

      // Determine Jenjang Category
      let cat = "SMA";
      if (canonicalClass.includes("SD")) cat = "SD";
      else if (canonicalClass.includes("MTI") || canonicalClass.includes("Marwah") || canonicalClass.startsWith("Angkatan")) cat = "MTI";
      else if (canonicalClass.includes("TK")) cat = "TK";
      else if (canonicalClass.includes("Tahsina")) cat = "Tahsina";

      if (sch.slots) {
        Object.entries(sch.slots).forEach(([slotId, s]: [string, any]) => {
          if (s && s.teacher && s.teacher !== "-" && s.teacher.trim() !== "" && s.teacher !== "Kosong") {
            const rawTeacher = s.teacher;
            // Support multiple teachers separated by " / "
            const teacherNames = rawTeacher.split(" / ").map((t: string) => t.trim()).filter((t: string) => t && t !== "-");

            teacherNames.forEach((tName: string) => {
              const normTeacher = normalizeTeacherName(tName);
              if (normTeacher === "-") return;
              const rawSubject = (s.subject || "").trim();
              if (!rawSubject || rawSubject === "Istirahat") return;

              if (!map[normTeacher]) {
                map[normTeacher] = {
                  teacher: normTeacher,
                  sessions: {},
                  subjects: new Set<string>(),
                  classes: new Set<string>(),
                  categories: new Set<string>(),
                };
              }

              map[normTeacher].subjects.add(rawSubject);
              map[normTeacher].classes.add(canonicalClass);
              map[normTeacher].categories.add(cat);

              // Sesi paralel jika ustadz sama, hari sama, slot/jam sama, dan mata pelajaran sama
              const sessionKey = `${hari}__${slotId}__${rawSubject.toLowerCase()}`;

              if (!map[normTeacher].sessions[sessionKey]) {
                map[normTeacher].sessions[sessionKey] = {
                  subject: rawSubject,
                  hari,
                  slotId,
                  category: cat,
                  classes: new Set<string>(),
                };
              }

              map[normTeacher].sessions[sessionKey].classes.add(canonicalClass);
            });
          }
        });
      }
    });

    return Object.values(map)
      .map((item) => {
        const allSessions = Object.values(item.sessions);
        const filteredSessions =
          teacherCategoryFilter === "all"
            ? allSessions
            : allSessions.filter((s) => s.category === teacherCategoryFilter);

        const totalUniqueSessions = filteredSessions.length;
        const parallelSessionsCount = filteredSessions.filter((s) => s.classes.size > 1).length;

        const filteredSubjects = new Set<string>();
        const filteredClasses = new Set<string>();
        filteredSessions.forEach((s) => {
          filteredSubjects.add(s.subject);
          s.classes.forEach((c) => filteredClasses.add(c));
        });

        return {
          teacher: item.teacher,
          categories: Array.from(item.categories),
          totalSlots: totalUniqueSessions,
          allSlotsCount: allSessions.length,
          parallelSessionsCount,
          subjects: Array.from(filteredSubjects),
          allSubjects: Array.from(item.subjects),
          classes: Array.from(filteredClasses),
          allClasses: Array.from(item.classes),
        };
      })
      .filter((item) => {
        if (teacherCategoryFilter !== "all" && !item.categories.includes(teacherCategoryFilter)) {
          return false;
        }
        if (teacherCategoryFilter !== "all" && item.totalSlots === 0) {
          return false;
        }

        if (!teacherSearchQuery.trim()) return true;
        const q = teacherSearchQuery.toLowerCase();
        return (
          item.teacher.toLowerCase().includes(q) ||
          item.subjects.some((s) => s.toLowerCase().includes(q)) ||
          item.classes.some((c) => c.toLowerCase().includes(q)) ||
          item.categories.some((cat) => cat.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.totalSlots - a.totalSlots);
  }, [allSchedules, teacherSearchQuery, teacherCategoryFilter]);

  // Currently active slot (if any)
  const currentActiveSlot = useMemo(() => {
    const isTodaySelected = selectedHari === todayWIBName;
    if (!isTodaySelected) return null;

    for (const slot of slotDefs) {
      if (isSlotCurrentlyActive(slot.time)) {
        const data = scheduleData[slot.id];
        return {
          slotName: slot.name,
          time: slot.time,
          subject: data?.subject || "Jam Kosong / Istirahat",
          teacher: data?.teacher || "-",
        };
      }
    }
    return null;
  }, [slotDefs, scheduleData, selectedHari, todayWIBName]);

  // Next upcoming major event
  const nextMajorEvent = upcomingEvents[0] || null;

  return (
    <div className="w-full space-y-6 pb-12">
      
      {/* ----------------------------------------------------------------- */}
      {/* EXECUTIVE HEADER: PUSAT AKADEMIK & LIVE CLOCK                     */}
      {/* ----------------------------------------------------------------- */}
      <SurfaceCard padding="md" className="transition-colors motion-reduce:transition-none">
        <PageHeader
          title="Pusat Akademik Ma'had"
          subtitle="Monitoring jadwal KBM, kalender pendidikan, dan persebaran asatidzah."
          icon={<GraduationCap className="w-5 h-5" />}
          badge={<StatusBadge variant="primary">TA 2026/2027 • Semester Ganjil</StatusBadge>}
          actions={
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-m3-md bg-m3-surfaceLow border border-m3-outline text-xs font-semibold text-m3-onSurface tabular-nums">
              <Clock className="w-4 h-4 text-m3-secondary" />
              <span>{currentTimeStr || "WIB"}</span>
            </div>
          }
        />
      </SurfaceCard>

      {/* ----------------------------------------------------------------- */}
      {/* PATH-BASED 2-GROUP NEUMORPHIC NAVIGATION HUB                      */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        {/* Group 1: KBM, Jadwal & Kehadiran */}
        <section
          aria-label="Alur KBM, jadwal, dan kehadiran"
          className="lg:col-span-7 bg-m3-surfaceLow rounded-2xl p-2.5 sm:p-4 border border-m3-outline space-y-2 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-m3-onSurfaceVariant">
              KBM, Jadwal &amp; Kehadiran
            </h2>
            <span className="text-[11px] font-medium text-m3-onSurfaceVariant">
              Operasional harian
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <Link
              href="/dashboard/admin/jadwal"
              className="min-h-[62px] sm:min-h-[68px] p-2.5 sm:p-3.5 rounded-xl bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline shadow-m3-1 transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="hidden sm:inline text-xs font-bold text-m3-onSurface">Kelola Jadwal</span>
                <Clock className="w-4 h-4 text-m3-primary shrink-0" />
              </div>
              <div className="pt-1 sm:pt-0">
                <span className="sm:hidden text-[11px] font-bold text-m3-onSurface block leading-tight truncate">
                  Jadwal
                </span>
                <span className="hidden sm:block text-[11px] text-m3-onSurfaceVariant mt-1 truncate">
                  Atur jam &amp; pengampu
                </span>
              </div>
            </Link>

            <Link
              href="/dashboard/admin/kaldik"
              className="min-h-[62px] sm:min-h-[68px] p-2.5 sm:p-3.5 rounded-xl bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline shadow-m3-1 transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="hidden sm:inline text-xs font-bold text-m3-onSurface">Kelola Kaldik</span>
                <CalendarDays className="w-4 h-4 text-m3-tertiary shrink-0" />
              </div>
              <div className="pt-1 sm:pt-0">
                <span className="sm:hidden text-[11px] font-bold text-m3-onSurface block leading-tight truncate">
                  Kaldik
                </span>
                <span className="hidden sm:block text-[11px] text-m3-onSurfaceVariant mt-1 truncate">
                  Agenda, libur &amp; ujian
                </span>
              </div>
            </Link>

            <Link
              href="/dashboard/admin/data-kehadiran"
              className="min-h-[62px] sm:min-h-[68px] p-2.5 sm:p-3.5 rounded-xl bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline shadow-m3-1 transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="hidden sm:inline text-xs font-bold text-m3-onSurface">Data Kehadiran</span>
                <UserCheck className="w-4 h-4 text-m3-secondary shrink-0" />
              </div>
              <div className="pt-1 sm:pt-0">
                <span className="sm:hidden text-[11px] font-bold text-m3-onSurface block leading-tight truncate">
                  Kehadiran
                </span>
                <span className="hidden sm:block text-[11px] text-m3-onSurfaceVariant mt-1 truncate">
                  Absensi guru &amp; santri
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Group 2: Materi, Evaluasi & Nilai */}
        <section
          aria-label="Alur materi, evaluasi, dan nilai"
          className="lg:col-span-5 bg-m3-surfaceLow rounded-2xl p-2.5 sm:p-4 border border-m3-outline space-y-2 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-m3-onSurfaceVariant">
              Materi, Evaluasi &amp; Nilai
            </h2>
            <span className="text-[11px] font-medium text-m3-onSurfaceVariant">
              Kurikulum &amp; rapot
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            <Link
              href="/dashboard/admin/bank-materi"
              className="min-h-[62px] sm:min-h-[68px] p-2.5 sm:p-3.5 rounded-xl bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline shadow-m3-1 transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="hidden sm:inline text-xs font-bold text-m3-onSurface">Bank Materi</span>
                <Library className="w-4 h-4 text-m3-secondary shrink-0" />
              </div>
              <div className="pt-1 sm:pt-0">
                <span className="sm:hidden text-xs font-bold text-m3-onSurface block leading-tight truncate">
                  Bank Materi
                </span>
                <span className="text-[10px] sm:text-[11px] text-m3-onSurfaceVariant mt-0.5 sm:mt-1 block truncate">
                  Kitab &amp; modul ajar
                </span>
              </div>
            </Link>

            <Link
              href="/dashboard/guru/nilai-mapel"
              className="min-h-[62px] sm:min-h-[68px] p-2.5 sm:p-3.5 rounded-xl bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline shadow-m3-1 transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="hidden sm:inline text-xs font-bold text-m3-onSurface">Input Nilai Mapel SMA &amp; MTI</span>
                <ClipboardCheck className="w-4 h-4 text-m3-primary shrink-0" />
              </div>
              <div className="pt-1 sm:pt-0">
                <span className="sm:hidden text-xs font-bold text-m3-onSurface block leading-tight truncate">
                  Nilai SMA &amp; MTI
                </span>
                <span className="text-[10px] sm:text-[11px] text-m3-onSurfaceVariant mt-0.5 sm:mt-1 block truncate">
                  40 · 30 · 20 · 10 ke Rapot
                </span>
              </div>
            </Link>
          </div>
        </section>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* LIVE ACTIVE PERIOD BANNER (IF KBM IS IN SESSION)                  */}
      {/* ----------------------------------------------------------------- */}
      {currentActiveSlot && (
        <div className="bg-m3-secondary text-m3-onSecondary rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 border border-m3-secondary">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white text-m3-secondary">
                  Sesi KBM Sedang Berlangsung
                </span>
                <span className="text-xs font-semibold opacity-95 tabular-nums">{currentActiveSlot.time}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold mt-0.5">
                {currentActiveSlot.slotName}: {currentActiveSlot.subject}
              </h3>
              <p className="text-xs opacity-90 font-medium">
                Pengampu: {currentActiveSlot.teacher} • Kelas {selectedAngkatan}
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/15">
            <span className="w-2 h-2 rounded-full bg-white"></span>
            <span className="text-xs font-semibold">Live KBM</span>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* KPI METRIC CARDS (BENTO STYLE)                                    */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Slot KBM Terjadwal */}
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Slot KBM {selectedHari}
            </span>
            <h3 className="text-2xl font-bold text-m3-onSurface mt-1 tabular-nums">
              {filledSlotsCount} <span className="text-xs font-medium text-m3-onSurfaceVariant">/ {slotDefs.length} Sesi</span>
            </h3>
            <span className="text-xs font-medium text-m3-primary mt-1 block">
              Kelas {selectedAngkatan}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Asatidzah Bertugas */}
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Asatidzah Bertugas {selectedHari}
            </span>
            <h3 className="text-2xl font-bold text-m3-secondary mt-1 tabular-nums">
              {teachersOnDuty.length} <span className="text-xs font-medium text-m3-onSurfaceVariant">Ustadz</span>
            </h3>
            <span className="text-xs font-medium text-m3-onSurfaceVariant mt-1 block">
              Seluruh Rombel &amp; Jenjang
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Total Agenda Kaldik */}
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Agenda Bulan Ini
            </span>
            <h3 className="text-2xl font-bold text-m3-tertiary mt-1 tabular-nums">
              {kegiatanBulanIni} <span className="text-xs font-medium text-m3-onSurfaceVariant">/ {totalKegiatan} TA</span>
            </h3>
            <span className="text-xs font-medium text-m3-tertiary mt-1 block">
              {MONTH_NAMES[month]} {year}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: Agenda Terdekat */}
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Agenda Terdekat
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-m3-primary border border-m3-outline">
              Kaldik
            </span>
          </div>
          {nextMajorEvent ? (
            <div className="mt-1">
              <h4 className="text-sm font-bold text-m3-onSurface line-clamp-1">
                {nextMajorEvent.title}
              </h4>
              <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5 tabular-nums">
                Mulai: {nextMajorEvent.startDate}
              </p>
            </div>
          ) : (
            <p className="text-xs text-m3-onSurfaceVariant font-medium mt-1">Tidak ada agenda mendatang</p>
          )}
        </div>

      </div>

      {/* ----------------------------------------------------------------- */}
      {/* MAIN 3-COLUMN BENTO INTERACTIVE HUB                               */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* =============================================================== */}
        {/* COLUMN 1: JADWAL PELAJARAN HARIAN (LIVE TIMETABLE)               */}
        {/* =============================================================== */}
        <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline flex flex-col space-y-4 h-full transition-colors">
          
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-m3-onSurface leading-tight">
                  Jadwal KBM Harian
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant font-medium">
                  Sesi Pelajaran &amp; Pengampu
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-m3-surfaceLow text-m3-onSurface border border-m3-outline tabular-nums">
              {filledSlotsCount} Terisi
            </span>
          </div>

          {/* Day Selector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            {HARI.map((h) => {
              const isSelected = selectedHari === h;
              const isToday = h === todayWIBName;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => setSelectedHari(h)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-mti-navy text-white"
                      : isToday
                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                  }`}
                >
                  {isToday && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-m3-secondary"}`}></span>}
                  <span>{h}</span>
                </button>
              );
            })}
          </div>

          {/* Category & Class Selectors */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1">
                Jenjang
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedAngkatan(getClassesForCategory(e.target.value)[0]);
                }}
                className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer focus:ring-2 focus:ring-m3-primary transition-colors"
              >
                {KATEGORI_SEKOLAH.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1">
                Rombel / Kelas
              </label>
              <select
                value={selectedAngkatan}
                onChange={(e) => setSelectedAngkatan(e.target.value)}
                className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer focus:ring-2 focus:ring-m3-primary transition-colors"
              >
                {getClassesForCategory(selectedCategory).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Slots Timeline List */}
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {scheduleLoading ? (
              <div className="py-12 text-center text-m3-onSurfaceVariant text-xs">Memuat sesi KBM...</div>
            ) : slotDefs.length === 0 ? (
              <div className="py-10 text-center text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-xl border border-dashed border-m3-outline text-xs font-medium">
                Tidak ada sesi jadwal di hari {selectedHari} untuk {selectedAngkatan}.
              </div>
            ) : (
              slotDefs.map((slot, idx) => {
                const sData = scheduleData[slot.id];
                const hasSubject = Boolean(sData?.subject && sData.subject.trim() !== "");
                const isCurrentActive = isSlotCurrentlyActive(slot.time) && selectedHari === todayWIBName;

                return (
                  <div
                    key={slot.id || idx}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      isCurrentActive
                        ? "bg-m3-secondaryContainer/45 border-m3-secondary"
                        : hasSubject
                        ? "bg-m3-surface hover:bg-m3-surfaceLow border-m3-outline"
                        : "bg-m3-surfaceLow/60 border-m3-outline opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                          {slot.name}
                        </span>
                        {isCurrentActive && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-m3-secondary text-m3-onSecondary">
                            <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                            Live
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-m3-onSurfaceVariant bg-m3-surfaceLow px-2 py-0.5 rounded-full tabular-nums">
                        {slot.time}
                      </span>
                    </div>

                    <div className="mt-1">
                      <h4
                        className={`text-xs font-bold ${
                          hasSubject ? "text-m3-onSurface" : "text-m3-onSurfaceVariant italic"
                        }`}
                      >
                        {sData?.subject || "Jam Kosong / Mandiri"}
                      </h4>
                      {sData?.teacher && (
                        <p className="text-xs text-m3-onSurfaceVariant font-medium flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3" /> {sData.teacher}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-2 border-t border-m3-outline flex items-center justify-between text-xs">
            <Link
              href="/dashboard/admin/jadwal"
              className="text-m3-primary font-semibold hover:underline flex items-center gap-1 text-xs"
            >
              Ubah Pengampu / Jam KBM <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

        {/* =============================================================== */}
        {/* COLUMN 2: KALENDER PENDIDIKAN INTERAKTIF (MONTH VIEW)            */}
        {/* =============================================================== */}
        <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline flex flex-col space-y-4 h-full transition-colors">
          
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-m3-onSurface leading-tight">
                  Kalender Pendidikan
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant font-medium">
                  {MONTH_NAMES[month]} {year}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outline">
              <button
                type="button"
                onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                aria-label="Bulan Lalu"
                className="p-1 hover:bg-m3-surface rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                aria-label="Bulan Depan"
                className="p-1 hover:bg-m3-surface rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Days of Week */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-m3-onSurfaceVariant">
            {DAYS_IN_WEEK.map((d, i) => (
              <div key={d} className={i === 0 ? "text-m3-error" : ""}>
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {blanks.map((b) => (
              <div key={`blank-${b}`} className="aspect-square"></div>
            ))}
            {days.map((d) => {
              const dateObj = new Date(year, month, d);
              const t = dateObj.getTime();
              const dayEvents = eventMap.get(t) || [];
              const isSelected =
                selectedCalendarDate.getDate() === d &&
                selectedCalendarDate.getMonth() === month &&
                selectedCalendarDate.getFullYear() === year;

              const isToday =
                d === new Date().getDate() &&
                month === new Date().getMonth() &&
                year === new Date().getFullYear();

              const isSunday = dateObj.getDay() === 0;

              let dotColor = "";
              if (dayEvents.length > 0) {
                if (dayEvents.some((e) => e.type === "libur")) dotColor = "bg-m3-error";
                else if (dayEvents.some((e) => e.type === "ujian")) dotColor = "bg-m3-tertiary";
                else if (dayEvents.some((e) => e.type === "lainnya")) dotColor = "bg-m3-onSurfaceVariant";
                else dotColor = "bg-m3-primary";
              }

              return (
                <button
                  key={`day-${d}`}
                  type="button"
                  onClick={() => setSelectedCalendarDate(dateObj)}
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-center font-semibold transition-colors tabular-nums cursor-pointer ${
                    isSelected
                      ? "bg-mti-navy text-white"
                      : isToday
                      ? "bg-m3-secondary text-m3-onSecondary font-bold"
                      : dayEvents.length > 0
                      ? "bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface font-bold"
                      : isSunday
                      ? "text-m3-error hover:bg-m3-surfaceLow"
                      : "text-m3-onSurface hover:bg-m3-surfaceLow"
                  }`}
                >
                  <span>{d}</span>
                  {dotColor && !isSelected && !isToday && (
                    <span className={`w-1.5 h-1.5 rounded-full ${dotColor} absolute bottom-1`}></span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Date Info Panel */}
          <div className="bg-m3-surfaceLow rounded-xl p-3.5 border border-m3-outline space-y-2 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-m3-onSurface">
                {selectedCalendarDate.toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                {selectedDateEvents.length} Agenda
              </span>
            </div>

            {selectedDateEvents.length > 0 ? (
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {selectedDateEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2 rounded-xl bg-m3-surface border border-m3-outline text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-m3-onSurface line-clamp-1">{ev.title}</span>
                      <span
                        className={`text-xs font-semibold capitalize px-1.5 py-0.5 rounded-md ${
                          ev.type === "libur"
                            ? "bg-m3-errorContainer text-m3-onErrorContainer"
                            : ev.type === "ujian"
                            ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                            : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                        }`}
                      >
                        {ev.type}
                      </span>
                    </div>
                    {ev.notes && (
                      <p className="text-xs text-m3-onSurfaceVariant line-clamp-1 mt-0.5">{ev.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-m3-onSurfaceVariant italic py-2 text-center">
                Tidak ada agenda khusus di tanggal ini.
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-m3-outline flex items-center justify-between text-xs">
            <Link
              href="/dashboard/admin/kaldik"
              className="text-m3-primary font-semibold hover:underline flex items-center gap-1 text-xs"
            >
              Buka Kalender Lengkap <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

        {/* =============================================================== */}
        {/* COLUMN 3: AGENDA MENDATANG & TIMELINE                             */}
        {/* =============================================================== */}
        <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline flex flex-col space-y-4 h-full transition-colors">
          
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-m3-onSurface leading-tight">
                  Agenda Mendatang
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant font-medium">
                  Timeline Kegiatan Terdekat
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-m3-tertiaryContainer text-m3-onTertiaryContainer tabular-nums">
              {upcomingEvents.length} Kegiatan
            </span>
          </div>

          {/* Event Cards */}
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[520px] pr-1">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map((ev, i) => {
                const sDate = new Date(ev.startDate);
                const isLibur = ev.type === "libur";
                const isUjian = ev.type === "ujian";

                return (
                  <div
                    key={ev.id || i}
                    className={`p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                      isLibur
                        ? "bg-m3-errorContainer/35 border-m3-error/30"
                        : isUjian
                        ? "bg-m3-tertiaryContainer/45 border-m3-tertiary/30"
                        : "bg-m3-primaryContainer/35 border-m3-primary/25"
                    }`}
                  >
                    {/* Date Block */}
                    <div
                      className={`flex flex-col items-center justify-center rounded-xl p-2 min-w-[50px] tabular-nums ${
                        isLibur
                          ? "bg-m3-error text-white"
                          : isUjian
                          ? "bg-m3-tertiary text-white"
                          : "bg-mti-navy text-white"
                      }`}
                    >
                      <span className="text-xs font-medium">
                        {sDate.toLocaleDateString("id-ID", { month: "short" })}
                      </span>
                      <span className="text-lg font-bold leading-none">{sDate.getDate()}</span>
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold capitalize px-1.5 py-0.5 rounded-md bg-m3-surface text-m3-onSurface border border-m3-outline">
                          {ev.type}
                        </span>
                        {ev.isTentative && (
                          <span className="text-xs font-semibold px-1.5 py-0.5 rounded-md bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                            Tentatif
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-m3-onSurface text-xs mt-1 line-clamp-1 leading-snug">
                        {ev.title}
                      </h4>
                      {ev.notes && (
                        <p className="text-xs text-m3-onSurfaceVariant font-medium line-clamp-1 mt-0.5">
                          {ev.notes}
                        </p>
                      )}
                      {(ev.pic || ev.location) && (
                        <div className="flex items-center gap-2 mt-1 text-xs text-m3-onSurfaceVariant font-medium">
                          {ev.pic && <span>PIC: {ev.pic}</span>}
                          {ev.location && <span>• {ev.location}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-m3-onSurfaceVariant space-y-2">
                <CalendarDays className="w-10 h-10 opacity-30" />
                <p className="text-xs font-medium">Tidak ada agenda mendatang.</p>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-m3-outline flex items-center justify-between text-xs">
            <Link
              href="/dashboard/admin/kaldik"
              className="text-m3-primary font-semibold hover:underline flex items-center gap-1 text-xs"
            >
              Kelola Seluruh Agenda <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

      </div>

      {/* ----------------------------------------------------------------- */}
      {/* SECTION: DISTRIBUSI ASATIDZAH & MATA PELAJARAN (SUPERVISI)        */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline space-y-4 transition-colors">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-m3-outline">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-m3-onSurface flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-m3-primary" />
              Matriks Distribusi Pengajar &amp; Beban KBM
            </h3>
            <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
              Pemetaan beban mengajar asatidzah dan mata pelajaran terpisah per jenjang (SD, SMA, MTI, TK)
            </p>
          </div>

          {/* Live Search Teacher */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={teacherSearchQuery}
              onChange={(e) => setTeacherSearchQuery(e.target.value)}
              placeholder="Cari asatidzah / mapel..."
              className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:ring-2 focus:ring-m3-primary placeholder:text-m3-onSurfaceVariant transition-colors"
            />
          </div>
        </div>

        {/* Jenjang Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: "all", label: "Semua Jenjang", count: categoryTeacherCounts.all },
            { id: "SD", label: "SD (Sekolah Dasar)", count: categoryTeacherCounts.SD },
            { id: "SMA", label: "SMA (Tingkat Atas)", count: categoryTeacherCounts.SMA },
            { id: "MTI", label: "MTI (Ta'shil Ilmu)", count: categoryTeacherCounts.MTI },
            { id: "TK", label: "TK (PAUD)", count: categoryTeacherCounts.TK },
          ].map((tab) => {
            const isActive = teacherCategoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTeacherCategoryFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-semibold tabular-nums ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-m3-surface text-m3-onSurface border border-m3-outline"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Teacher Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {teacherDistributionList.length > 0 ? (
            teacherDistributionList.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline hover:border-m3-primary/40 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-mti-navy text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {item.teacher.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-xs text-m3-onSurface line-clamp-1">
                          {item.teacher}
                        </span>
                        <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                          {item.categories.map((c) => (
                            <span
                              key={c}
                              className={`text-xs font-semibold px-1.5 py-0.5 rounded-md ${
                                c === "SD"
                                  ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                  : c === "MTI"
                                  ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                  : c === "TK"
                                  ? "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline"
                                  : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              }`}
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      {item.parallelSessionsCount > 0 && (
                        <span
                          className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums"
                          title={`${item.parallelSessionsCount} sesi diajarkan secara paralel/gabungan pada waktu yang sama di beberapa rombel`}
                        >
                          {item.parallelSessionsCount} Paralel
                        </span>
                      )}
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                        {item.totalSlots} Sesi {teacherCategoryFilter !== "all" && `(${teacherCategoryFilter})`}
                      </span>
                    </div>
                  </div>

                  {/* Subjects Taught */}
                  <div className="space-y-1 mt-2.5">
                    <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                      Mata Pelajaran {teacherCategoryFilter !== "all" ? `(${teacherCategoryFilter})` : ""}:
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {item.subjects.map((sub, i) => (
                        <span
                          key={i}
                          className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-surface border border-m3-outline text-m3-onSurface"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Target Classes */}
                <div className="mt-3 pt-2.5 border-t border-m3-outline flex items-center justify-between text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                  <span>Rombel: {item.classes.slice(0, 3).join(", ")}</span>
                  {item.classes.length > 3 && <span>+{item.classes.length - 3}</span>}
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-10 text-center text-m3-onSurfaceVariant">
              <p className="text-xs font-medium">Tidak ditemukan pengajar yang cocok untuk filter ini.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
