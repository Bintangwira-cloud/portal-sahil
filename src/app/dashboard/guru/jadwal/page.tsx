"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  query,
  where,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { getCachedReferenceDataAction } from "@/app/actions/cached-data-actions";
import { useToast } from "@/context/ToastContext";
import {
  Calendar,
  Clock,
  BookOpen,
  User,
  Users,
  Search,
  RefreshCw,
  Eye,
  Edit3,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  BookMarked,
  Layers,
  GraduationCap,
  CalendarDays,
  CalendarCheck,
  X,
  Loader2,
  Coffee,
  HelpCircle,
} from "lucide-react";
import {
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  HARI,
  getScheduleSlots,
  ScheduleSlot,
  getClassId,
  normalizeClassName,
  normalizeTeacherName,
  getEquivalentClasses,
  DAFTAR_ASATIDZAH_STANDAR,
  CURRICULUM_SUBJECT_BOOK_MAPPINGS,
  isTeacherAssignedToSlot,
} from "@/lib/constants";
import {
  getWIBDateString,
  getWIBDayName,
  compareScheduleSlots,
} from "@/lib/utils/date";
import * as XLSX from "xlsx";
import YearlyCalendar from "@/components/YearlyCalendar";
import { ScheduleChangeRequestModal } from "@/components/ScheduleChangeRequestModal";
import { KaldikEvent } from "@/types";

interface MyScheduleItem {
  id?: string;
  hari: string;
  angkatan: string;
  classId: string;
  slotId: string;
  slotName: string;
  time: string;
  subject: string;
  teacher: string;
  substituteTeacher?: string;
  note?: string;
  room?: string;
  bookTitle?: string;
  category: string;
}

/**
 * Formats raw slot IDs (like mti_s5, s0, j1) into clean human-friendly Indonesian labels
 */
function formatSlotLabel(slotId: string, rawName?: string): string {
  const id = (slotId || "").toLowerCase();
  if (
    rawName &&
    rawName !== slotId &&
    !rawName.startsWith("mti_") &&
    !rawName.startsWith("s") &&
    !rawName.startsWith("j") &&
    !rawName.startsWith("sd_") &&
    !rawName.startsWith("tk_")
  ) {
    return rawName;
  }
  if (id === "mti_s5" || id.includes("mti")) return "Sesi Malam (Ba'da Maghrib)";
  if (id === "s0") return "Bidayatul Yaum";
  if (id === "s1") return "Sesi 1";
  if (id === "s2") return "Sesi 2";
  if (id === "s3") return "Sesi 3";
  if (id === "s4") return "Sesi 4";
  if (id === "s5") return "Sesi 5";
  if (id === "s6") return "Sesi 6";
  if (id === "j1") return "Sesi 1 (Jumat)";
  if (id === "j2") return "Sesi 2 (Jumat)";
  if (id === "j3") return "Sesi 3 (Jumat)";
  if (id === "j4_sma") return "Sesi 4 (Jumat)";
  if (id === "j5") return "Sesi 5 (Jumat)";
  if (id === "sd_break") return "Istirahat";
  if (id.startsWith("sd_")) return `Jam ${id.replace("sd_", "")}`;
  if (id.startsWith("sd_s")) return `Sesi ${id.replace("sd_s", "")} (SD)`;
  if (id.startsWith("tk_s")) return `Sesi ${id.replace("tk_s", "")} (TK)`;
  return rawName || "Sesi KBM";
}

/**
 * Fallback time formatting for known slot patterns
 */
function formatSessionTimeFallback(slotId: string): string {
  const id = (slotId || "").toLowerCase();
  if (id === "mti_s5" || id.includes("mti")) return "18.30 - 20.00 WIB";
  if (id === "s0") return "07.30 - 08.10 WIB";
  if (id === "s1") return "08.15 - 09.45 WIB";
  if (id === "s2") return "10.15 - 11.45 WIB";
  if (id === "s3") return "12.30 - 14.00 WIB";
  if (id === "s4") return "14.00 - 15.00 WIB";
  if (id === "s5") return "15.30 - 16.30 WIB";
  if (id === "s6") return "16.30 - 17.00 WIB";
  if (id === "j1") return "07.30 - 09.00 WIB";
  if (id === "j2") return "09.30 - 10.30 WIB";
  if (id === "j3") return "10.45 - 11.15 WIB";
  if (id === "j4_sma") return "13.00 - 15.00 WIB";
  if (id === "j5") return "15.30 - 16.00 WIB";
  if (id === "sd_1") return "07.00 - 07.30 WIB";
  if (id === "sd_2") return "07.30 - 08.00 WIB";
  if (id === "sd_3") return "08.00 - 08.35 WIB";
  if (id === "sd_4") return "08.35 - 09.10 WIB";
  if (id === "sd_break") return "09.10 - 09.30 WIB";
  if (id === "sd_5") return "09.30 - 10.05 WIB";
  if (id === "sd_6") return "10.05 - 10.40 WIB";
  if (id === "sd_7") return "10.40 - 11.15 WIB";
  if (id === "sd_8") return "11.15 - 11.50 WIB";
  if (id === "sd_9") return "11.50 - 12.10 WIB";
  return "07.30 - 09.00 WIB";
}

export default function GuruJadwalPage() {
  const { user } = useAuth();
  const toast = useToast();

  const searchParams = useSearchParams();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<"saya" | "direktori" | "guru" | "kaldik">("saya");

  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    if (tabParam === "kaldik" || tabParam === "direktori" || tabParam === "guru" || tabParam === "saya") {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  // View Mode for "Jadwal Saya"
  const [myViewMode, setMyViewMode] = useState<"hari" | "semua">("hari");
  const [selectedDayTab, setSelectedDayTab] = useState<string>(getWIBDayName() || "Senin");

  // State: Live Clock
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingDirectory, setLoadingDirectory] = useState<boolean>(false);
  const [savingSlot, setSavingSlot] = useState<boolean>(false);

  // Master Data
  const [allSchedules, setAllSchedules] = useState<any[]>([]);
  const [myWeeklySchedule, setMyWeeklySchedule] = useState<MyScheduleItem[]>([]);
  const [registeredTeachers, setRegisteredTeachers] = useState<string[]>([]);
  const [kaldikEvents, setKaldikEvents] = useState<KaldikEvent[]>([]);

  // State: Direktori Jadwal Tab
  const [dirCategory, setDirCategory] = useState<string>("SMA");
  const [dirClass, setDirClass] = useState<string>("SMA Kelas 1");
  const [dirHari, setDirHari] = useState<string>(getWIBDayName() === "Minggu" ? "Senin" : getWIBDayName());
  const [dirSearch, setDirSearch] = useState<string>("");
  const [dirScheduleData, setDirScheduleData] = useState<Record<string, { subject: string; teacher: string; substituteTeacher?: string; note?: string }>>({});
  const [dirSlotDefs, setDirSlotDefs] = useState<ScheduleSlot[]>([]);

  // State: Tab Jadwal Per Ustadz
  const [selectedTeacherProfile, setSelectedTeacherProfile] = useState<string>("");
  const [teacherDayFilter, setTeacherDayFilter] = useState<string>("all");

  // Modal States
  const [selectedDetailSession, setSelectedDetailSession] = useState<MyScheduleItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isScheduleRequestModalOpen, setIsScheduleRequestModalOpen] = useState<boolean>(false);

  const [editSessionForm, setEditSessionForm] = useState<{
    classId: string;
    className: string;
    hari: string;
    slotId: string;
    slotName: string;
    time: string;
    subject: string;
    teacher: string;
    substituteTeacher: string;
    note: string;
    room: string;
  } | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isDetailModalOpen && !isEditModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isEditModalOpen) setIsEditModalOpen(false);
        else if (isDetailModalOpen) setIsDetailModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDetailModalOpen, isEditModalOpen]);

  const todayWIBName = getWIBDayName();
  const canonicalTeacher = normalizeTeacherName(user?.name || "");

  // Helpers: Match Curriculum Book
  const getBookForSubject = (subjectName: string): string => {
    if (!subjectName) return "Kitab / Modul Panduan Sahil";
    const found = CURRICULUM_SUBJECT_BOOK_MAPPINGS.find(
      (m) =>
        m.subject.toLowerCase() === subjectName.toLowerCase() ||
        subjectName.toLowerCase().includes(m.subject.toLowerCase()) ||
        m.defaultBookTitle.toLowerCase().includes(subjectName.toLowerCase())
    );
    return found ? found.defaultBookTitle : "Kitab Rujukan Kurikulum Sahil";
  };

  /**
   * Helper to resolve accurate time & human slot name
   */
  const resolveSlotInfo = (slotId: string, hari: string, angkatan: string, docSlotDefs?: any[]) => {
    let timeStr = "";
    let slotName = "";

    if (docSlotDefs && Array.isArray(docSlotDefs) && docSlotDefs.length > 0) {
      const def = docSlotDefs.find((s: any) => s.id === slotId);
      if (def) {
        timeStr = def.time || "";
        slotName = def.name || "";
      }
    }

    if (!timeStr || !slotName || slotName === slotId) {
      const fallbackSlots = getScheduleSlots(hari, angkatan);
      const def = fallbackSlots.find((s: ScheduleSlot) => s.id === slotId);
      if (def) {
        timeStr = def.time || timeStr;
        slotName = def.name || slotName;
      }
    }

    if (!slotName || slotName === slotId) {
      slotName = formatSlotLabel(slotId, slotName);
    }
    if (!timeStr) {
      timeStr = formatSessionTimeFallback(slotId);
    }

    return { timeStr, slotName };
  };

  // ---------------------------------------------------------------------------
  // 1. FETCH ALL SCHEDULES & TEACHER LIST
  // ---------------------------------------------------------------------------
  const fetchAllData = async () => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setLoading(true);

      // Parallel fetch Teachers and cached Schedules + Kaldik
      const [snapTeachers, refRes] = await Promise.all([
        getDocs(query(collection(db, "users"), where("role", "==", "guru"))),
        getCachedReferenceDataAction(["schedules", "kaldik"]),
      ]);

      const teacherNames = snapTeachers.docs
        .map((d) => normalizeTeacherName(d.data().name || ""))
        .filter((n) => n !== "-");
      const discoveredTeachers = new Set<string>(DAFTAR_ASATIDZAH_STANDAR);
      teacherNames.forEach((t) => discoveredTeachers.add(t));

      const rawSchedules: any[] = [];
      const myItems: MyScheduleItem[] = [];
      const seenClassDays = new Set<string>();

      (refRes.success && refRes.data?.schedules ? refRes.data.schedules : []).forEach((d: any) => {
        const hari = d.hari || "";
        const angkatan = d.angkatan || d.className || "";
        const normClass = normalizeClassName(angkatan);
        const classDayKey = `${normClass}__${hari}`;
        if (seenClassDays.has(classDayKey)) return;
        seenClassDays.add(classDayKey);

        rawSchedules.push({ id: d.id, ...d });

        // Collect any teacher embedded in schedule slots
        if (d.slots) {
          Object.values(d.slots).forEach((slotData: any) => {
            if (slotData) {
              if (slotData.teacher) {
                const norm = normalizeTeacherName(slotData.teacher);
                if (norm && norm !== "-") discoveredTeachers.add(norm);
              }
              if (slotData.substituteTeacher) {
                const norm = normalizeTeacherName(slotData.substituteTeacher);
                if (norm && norm !== "-") discoveredTeachers.add(norm);
              }
            }
          });
        }

        const classId = d.classId || getClassId(angkatan);
        const category = normClass.includes("MTI")
          ? "MTI"
          : normClass.includes("Marwah")
          ? "Marwah"
          : normClass.includes("SD")
          ? "SD"
          : normClass.includes("TK")
          ? "TK"
          : "SMA";

        if (d.slots) {
          const hasSlotDefs = Array.isArray(d.slotDefs) && d.slotDefs.length > 0;
          const validSlotIds = hasSlotDefs ? new Set(d.slotDefs.map((s: any) => s.id)) : null;

          Object.entries(d.slots).forEach(([slotId, slotData]: [string, any]) => {
            if (validSlotIds && !validSlotIds.has(slotId)) return;
            if (slotData && (slotData.subject || slotData.teacher)) {
              const teacherNorm = normalizeTeacherName(slotData.teacher || "");
              const teacherRawLower = (slotData.teacher || "").toLowerCase();
              const userRawLower = (user.name || "").toLowerCase();
              const canonicalClean = canonicalTeacher.toLowerCase().replace(/^(ust\.|ustadz|ustadzah|coach|pak)\s+/i, '').trim();

              const isMine =
                user.role === "admin" ||
                isTeacherAssignedToSlot(slotData.teacher, user, slotData.substituteTeacher, slotData.teacherId);

              if (isMine) {
                const { timeStr, slotName } = resolveSlotInfo(slotId, hari, angkatan, d.slotDefs);

                myItems.push({
                  id: `${d.id}_${slotId}`,
                  hari,
                  angkatan,
                  classId,
                  slotId,
                  slotName,
                  time: timeStr,
                  subject: slotData.subject || "Mata Pelajaran",
                  teacher: slotData.teacher || teacherNorm,
                  substituteTeacher: slotData.substituteTeacher || "",
                  note: slotData.note || "",
                  room: slotData.room || "Ruang Kelas Utama",
                  bookTitle: getBookForSubject(slotData.subject || ""),
                  category,
                });
              }
            }
          });
        }
      });

      // Sort My Schedules by Day & Time chronologically
      myItems.sort(compareScheduleSlots);

      const allSortedTeachers = Array.from(discoveredTeachers)
        .filter((t) => t && t !== "-")
        .sort((a, b) => a.localeCompare(b));

      setRegisteredTeachers(allSortedTeachers);
      if (!selectedTeacherProfile || !allSortedTeachers.includes(selectedTeacherProfile)) {
        setSelectedTeacherProfile(
          canonicalTeacher !== "-" && allSortedTeachers.includes(canonicalTeacher)
            ? canonicalTeacher
            : allSortedTeachers[0] || ""
        );
      }

      // 3. Kaldik Academic Calendar Events (from Vercel server cache)
      try {
        const rawKaldik: KaldikEvent[] = (
          refRes.success && refRes.data?.kaldik ? refRes.data.kaldik : []
        ) as unknown as KaldikEvent[];
        rawKaldik.sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));
        setKaldikEvents(rawKaldik);
      } catch (kaldikErr) {
        console.error("Gagal memuat agenda kaldik:", kaldikErr);
      }

      setAllSchedules(rawSchedules);
      setMyWeeklySchedule(myItems);
    } catch (err) {
      console.error("Gagal memuat direktori jadwal:", err);
      toast.error("Gagal memuat data jadwal.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [user]);

  // ---------------------------------------------------------------------------
  // 2. FETCH DIRECTORY CLASS SCHEDULE FOR TAB 2
  // ---------------------------------------------------------------------------
  const fetchDirectorySchedule = async () => {
    const db = getDb();
    if (!db || !dirClass || !dirHari) return;

    try {
      setLoadingDirectory(true);
      const canonical = normalizeClassName(dirClass);
      const classId = getClassId(dirClass);
      const equivalents = getEquivalentClasses(dirClass);

      const candidateDocIds = [
        `${classId}_${dirHari}`,
        `${dirClass}_${dirHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
        `${canonical}_${dirHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
      ];

      equivalents.forEach((eq) => {
        candidateDocIds.push(`${eq}_${dirHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""));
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

      if (!foundData) {
        const q = query(collection(db, "schedules"), where("hari", "==", dirHari));
        const snapSched = await getDocs(q);
        snapSched.forEach((d) => {
          const data = d.data();
          const angkatan = data.angkatan || data.className || "";
          const norm = normalizeClassName(angkatan);
          if (
            data.classId === classId ||
            norm === canonical ||
            equivalents.includes(angkatan) ||
            angkatan === dirClass
          ) {
            if (data.slots && Object.keys(data.slots).length > 0) {
              foundData = data;
            }
          }
        });
      }

      if (foundData) {
        setDirScheduleData(foundData.slots || {});
        if (foundData.slotDefs && Array.isArray(foundData.slotDefs) && foundData.slotDefs.length > 0) {
          setDirSlotDefs(foundData.slotDefs);
        } else {
          setDirSlotDefs(getScheduleSlots(dirHari, dirClass));
        }
      } else {
        setDirScheduleData({});
        setDirSlotDefs(getScheduleSlots(dirHari, dirClass));
      }
    } catch (err) {
      console.error("Gagal memuat jadwal direktori kelas:", err);
    } finally {
      setLoadingDirectory(false);
    }
  };

  useEffect(() => {
    if (activeTab === "direktori") {
      fetchDirectorySchedule();
    }
  }, [activeTab, dirClass, dirHari]);

  // ---------------------------------------------------------------------------
  // 3. STATS & KPI CALCULATION
  // ---------------------------------------------------------------------------
  const stats = useMemo(() => {
    const totalSessions = myWeeklySchedule.length;
    const uniqueClasses = Array.from(new Set(myWeeklySchedule.map((s) => s.angkatan)));
    const uniqueSubjects = Array.from(new Set(myWeeklySchedule.map((s) => s.subject)));
    
    const totalEstimatedHours = Math.round(totalSessions * 1.5 * 10) / 10;
    const todaySessionsCount = myWeeklySchedule.filter((s) => s.hari === todayWIBName).length;

    return {
      totalSessions,
      totalEstimatedHours,
      totalClasses: uniqueClasses.length,
      totalSubjects: uniqueSubjects.length,
      todaySessionsCount,
      uniqueClassesList: uniqueClasses,
    };
  }, [myWeeklySchedule, todayWIBName]);

  // Determine Active / Upcoming Session for Today
  const todayActiveSession = useMemo(() => {
    if (todayWIBName === "Minggu") return null;
    const todayList = myWeeklySchedule.filter((s) => s.hari === todayWIBName);
    if (todayList.length === 0) return null;

    const now = currentTime;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    for (const session of todayList) {
      const match = session.time.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);
      if (match) {
        const startMin = parseInt(match[1]) * 60 + parseInt(match[2]);
        const endMin = parseInt(match[3]) * 60 + parseInt(match[4]);
        if (currentMinutes >= startMin && currentMinutes <= endMin) {
          return { ...session, status: "active" as const };
        }
        if (currentMinutes < startMin) {
          return { ...session, status: "upcoming" as const };
        }
      }
    }
    return todayList[0] ? { ...todayList[0], status: "completed" as const } : null;
  }, [myWeeklySchedule, todayWIBName, currentTime]);

  // Filtered Teacher Schedule for Tab 3 (Jadwal Per Ustadz)
  const selectedTeacherWeeklySchedule = useMemo(() => {
    if (!selectedTeacherProfile) return [];
    const items: MyScheduleItem[] = [];

    allSchedules.forEach((d) => {
      const hari = d.hari || "";
      const angkatan = d.angkatan || d.className || "";
      const classId = d.classId || getClassId(angkatan);
      const normClass = normalizeClassName(angkatan);
      const category = normClass.includes("MTI")
        ? "MTI"
        : normClass.includes("Marwah")
        ? "Marwah"
        : normClass.includes("SD")
        ? "SD"
        : normClass.includes("TK")
        ? "TK"
        : "SMA";

      if (d.slots) {
        Object.entries(d.slots).forEach(([slotId, slotData]: [string, any]) => {
          if (slotData && (slotData.teacher || slotData.subject)) {
            const tNorm = normalizeTeacherName(slotData.teacher || "");
            const substituteNorm = slotData.substituteTeacher ? normalizeTeacherName(slotData.substituteTeacher) : "";

            if (isTeacherAssignedToSlot(slotData.teacher, selectedTeacherProfile, slotData.substituteTeacher)) {
              const { timeStr, slotName } = resolveSlotInfo(slotId, hari, angkatan, d.slotDefs);

              items.push({
                id: `${d.id}_${slotId}`,
                hari,
                angkatan,
                classId,
                slotId,
                slotName,
                time: timeStr,
                subject: slotData.subject || "Mata Pelajaran",
                teacher: tNorm,
                substituteTeacher: slotData.substituteTeacher || "",
                note: slotData.note || "",
                room: slotData.room || "Ruang Kelas",
                bookTitle: getBookForSubject(slotData.subject || ""),
                category,
              });
            }
          }
        });
      }
    });

    items.sort(compareScheduleSlots);

    return items;
  }, [allSchedules, selectedTeacherProfile]);

  // ---------------------------------------------------------------------------
  // 4. ACTION HANDLERS (EDIT & SAVE SESSION)
  // ---------------------------------------------------------------------------
  const handleOpenEditSession = (session: MyScheduleItem) => {
    setEditSessionForm({
      classId: session.classId,
      className: session.angkatan,
      hari: session.hari,
      slotId: session.slotId,
      slotName: session.slotName,
      time: session.time,
      subject: session.subject,
      teacher: session.teacher,
      substituteTeacher: session.substituteTeacher || "",
      note: session.note || "",
      room: session.room || "Ruang Kelas Utama",
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEditSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSessionForm || !user) return;
    const db = getDb();
    if (!db) return;

    try {
      setSavingSlot(true);
      const classId = editSessionForm.classId || getClassId(editSessionForm.className);
      const docId = `${classId}_${editSessionForm.hari}`;
      const docRef = doc(db, "schedules", docId);

      const docSnap = await getDoc(docRef);
      let existingSlots: Record<string, any> = {};
      let existingSlotDefs: any[] = [];

      if (docSnap.exists()) {
        const d = docSnap.data();
        existingSlots = d.slots || {};
        existingSlotDefs = d.slotDefs || [];
      }

      existingSlots[editSessionForm.slotId] = {
        ...existingSlots[editSessionForm.slotId],
        subject: editSessionForm.subject,
        teacher: normalizeTeacherName(editSessionForm.teacher),
        substituteTeacher: editSessionForm.substituteTeacher ? normalizeTeacherName(editSessionForm.substituteTeacher) : "",
        note: editSessionForm.note.trim(),
        room: editSessionForm.room.trim(),
        updatedAt: Date.now(),
        updatedBy: user.name,
      };

      await setDoc(
        docRef,
        {
          classId,
          className: normalizeClassName(editSessionForm.className),
          angkatan: normalizeClassName(editSessionForm.className),
          hari: editSessionForm.hari,
          slots: existingSlots,
          slotDefs: existingSlotDefs.length > 0 ? existingSlotDefs : getScheduleSlots(editSessionForm.hari, editSessionForm.className),
          updatedAt: Date.now(),
          updatedBy: user.name,
        },
        { merge: true }
      );

      toast.success("Jadwal sesi mengajar berhasil diperbarui!", "Jadwal Diperbarui");
      setIsEditModalOpen(false);
      if (selectedDetailSession && selectedDetailSession.id?.includes(editSessionForm.slotId)) {
        setSelectedDetailSession((prev) => (prev ? { ...prev, ...editSessionForm } : null));
      }
      fetchAllData();
      if (activeTab === "direktori") {
        fetchDirectorySchedule();
      }
    } catch (err) {
      console.error("Gagal menyimpan pembaruan jadwal:", err);
      toast.error("Gagal menyimpan jadwal.");
    } finally {
      setSavingSlot(false);
    }
  };

  // Export My Schedule to Excel
  const exportMyScheduleExcel = () => {
    if (myWeeklySchedule.length === 0) {
      toast.warning("Belum ada data jadwal mengajar untuk diekspor.");
      return;
    }

    const wsData = myWeeklySchedule.map((item, idx) => ({
      No: idx + 1,
      Hari: item.hari,
      Waktu: item.time,
      "Sesi": item.slotName,
      "Mata Pelajaran": item.subject,
      "Kelas / Angkatan": item.angkatan,
      "Kitab / Modul Rujukan": item.bookTitle || "-",
      "Ustadz Pengampu": item.teacher,
      "Ustadz Badal": item.substituteTeacher || "-",
      "Ruangan": item.room || "Kampus Sahil",
      "Catatan": item.note || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jadwal Mengajar");
    XLSX.writeFile(
      wb,
      `Jadwal_Mengajar_${canonicalTeacher.replace(/\s+/g, "_")}_TA_2026_2027.xlsx`
    );
    toast.success("Jadwal mengajar berhasil diekspor ke Excel!", "Ekspor Selesai");
  };

  // Export Directory Class Schedule to Excel
  const exportDirectoryClassExcel = () => {
    if (dirSlotDefs.length === 0) {
      toast.warning("Belum ada data direktori kelas untuk diekspor.");
      return;
    }

    const wsData = dirSlotDefs.map((slot, idx) => {
      const data = dirScheduleData[slot.id] || { subject: "-", teacher: "-" };
      return {
        No: idx + 1,
        Hari: dirHari,
        Kelas: dirClass,
        "Sesi": formatSlotLabel(slot.id, slot.name),
        "Waktu": slot.time,
        "Mata Pelajaran": data.subject || "Kosong",
        "Ustadz Pengampu": data.teacher || "-",
        "Ustadz Badal": data.substituteTeacher || "-",
        "Catatan": data.note || "-",
      };
    });

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Jadwal ${dirClass}`);
    XLSX.writeFile(
      wb,
      `Direktori_Jadwal_${dirClass.replace(/\s+/g, "_")}_${dirHari}.xlsx`
    );
    toast.success("Direktori jadwal kelas berhasil diekspor!", "Ekspor Selesai");
  };

  const handlePrint = () => {
    window.print();
  };

  if (!user || (user.role !== "guru" && user.role !== "wali_kelas" && user.role !== "admin")) {
    return (
      <div className="p-8 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 max-w-md mx-auto my-12">
        <h2 className="text-lg font-bold text-m3-onSurface">Akses Ditolak</h2>
        <p className="text-xs text-m3-onSurfaceVariant mt-1">
          Halaman ini khusus diperuntukkan bagi Asatidzah & Tenaga Pendidik Sahil.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 w-full">

      {/* ----------------------------------------------------------------- */}
      {/* 1. EXECUTIVE HERO HEADER & LIVE STATUS                            */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
            <BookMarked className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-m3-primary">
                Jadwal KBM
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-[11px] font-mono font-semibold tabular-nums text-m3-onSurfaceVariant border border-m3-outline">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                {todayWIBName}, {currentTime.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour12: false, hour: '2-digit', minute: '2-digit' })} WIB
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-m3-onSurface tracking-tight">
              Jadwal Pelajaran
            </h1>
            <p className="text-xs sm:text-sm text-m3-onSurfaceVariant font-medium">
              Jadwal KBM pribadi, jadwal kelas, dan badal mengajar.
            </p>
          </div>
        </div>

        {/* Action Buttons: Prioritized by Primary Action & Utility */}
        <div className="flex items-center gap-2 shrink-0 self-start lg:self-center flex-wrap sm:flex-nowrap">
          <Link
            href={
              todayActiveSession
                ? `/dashboard/guru/akademik?tab=jurnal&action=new&class=${encodeURIComponent(
                    todayActiveSession.angkatan
                  )}&subject=${encodeURIComponent(
                    todayActiveSession.subject
                  )}&slotId=${encodeURIComponent(todayActiveSession.slotId)}`
                : "/dashboard/guru/akademik?tab=jurnal&action=new"
            }
            className="px-3.5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Isi Jurnal</span>
          </Link>

          <button
            onClick={exportMyScheduleExcel}
            className="px-3 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Ekspor Jadwal ke Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-m3-secondary" />
            <span>Ekspor</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Cetak Jadwal"
          >
            <Printer className="w-3.5 h-3.5 text-m3-onSurfaceVariant" />
            <span className="hidden sm:inline">Cetak</span>
          </button>

          <button
            onClick={fetchAllData}
            disabled={loading}
            className="p-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center justify-center cursor-pointer shrink-0"
            title="Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 2. TOP BENTO KPI STATS GRID                                       */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">

        {/* Card 1: Total Sesi Pekan Ini */}
        <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[110px] transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Total Sesi Mengajar
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.totalSessions}
            </div>
            <span className="text-[11px] font-semibold tabular-nums text-m3-primary">
              {stats.todaySessionsCount} Sesi Hari Ini ({todayWIBName})
            </span>
          </div>
        </div>

        {/* Card 2: Estimasi Jam Mengajar */}
        <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[110px] transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Beban Jam Mengajar
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.totalEstimatedHours} <span className="text-xs font-medium text-m3-onSurfaceVariant">Jam/Pekan</span>
            </div>
            <span className="text-[11px] font-semibold text-m3-secondary">
              Standar Kurikulum Sahil
            </span>
          </div>
        </div>

        {/* Card 3: Kelas yang Diampu */}
        <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[110px] transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Kelas Binaan
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-surfaceLow text-m3-primary border border-m3-outline flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.totalClasses}
            </div>
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant truncate block">
              {stats.uniqueClassesList.slice(0, 2).join(", ")}
              {stats.uniqueClassesList.length > 2 && "..."}
            </span>
          </div>
        </div>

        {/* Card 4: Mata Pelajaran Diampu */}
        <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[110px] transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Mata Pelajaran
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.totalSubjects}
            </div>
            <span className="text-[11px] font-semibold text-m3-tertiary">
              Diniyyah & Akademik
            </span>
          </div>
        </div>

      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 3. MULTI-TAB NAVIGATION BAR                                       */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex items-center gap-2 border-b border-m3-outline overflow-x-auto no-scrollbar pb-2">

        <button
          onClick={() => setActiveTab("saya")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "saya"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Jadwal Saya</span>
        </button>

        <button
          onClick={() => setActiveTab("direktori")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "direktori"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Per Kelas</span>
        </button>

        <button
          onClick={() => setActiveTab("guru")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "guru"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Per Ustadz</span>
        </button>

        <button
          onClick={() => setActiveTab("kaldik")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "kaldik"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Kalender</span>
        </button>

        <button
          type="button"
          onClick={() => setIsScheduleRequestModalOpen(true)}
          className="ml-auto px-3.5 py-2 rounded-xl text-xs font-semibold bg-m3-secondary text-white hover:opacity-95 shadow-m3-1 flex items-center gap-1.5 shrink-0 cursor-pointer transition whitespace-nowrap"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Ajukan Ganti Jadwal / Muqorror</span>
        </button>

      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 4. TAB 1: JADWAL MENGAJAR SAYA                                    */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "saya" && (
        <div className="space-y-5">

          {/* Active Session Callout (if any today) */}
          {todayActiveSession && (
            <div className="bg-mti-navy text-white rounded-2xl p-5 sm:p-6 shadow-m3-2 border border-mti-navy/40 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 z-10">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    todayActiveSession.status === "active"
                      ? "bg-m3-secondary text-white"
                      : todayActiveSession.status === "upcoming"
                      ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                      : "bg-white/15 text-white"
                  }`}>
                    {todayActiveSession.status === "active"
                      ? "Sesi KBM Sedang Berlangsung"
                      : todayActiveSession.status === "upcoming"
                      ? "Sesi Mengajar Berikutnya"
                      : "Sesi Hari Ini Selesai"}
                  </span>
                  <span className="text-xs text-white/80 font-mono tabular-nums">
                    {todayActiveSession.time}
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-bold">
                  {todayActiveSession.subject} &bull; Kelas {todayActiveSession.angkatan}
                </h3>
                <p className="text-xs text-white/80 flex items-center gap-2">
                  <span>Kitab: <strong>{todayActiveSession.bookTitle}</strong></span>
                  <span>&bull;</span>
                  <span>Ruang: <strong>{todayActiveSession.room || "Kampus Sahil"}</strong></span>
                </p>
              </div>

              <div className="flex items-center gap-2 z-10 self-start md:self-center">
                <button
                  onClick={() => {
                    setSelectedDetailSession(todayActiveSession);
                    setIsDetailModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border border-white/25 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Rincian</span>
                </button>

                <Link
                  href={`/dashboard/guru/akademik?tab=jurnal&action=new&class=${encodeURIComponent(
                    todayActiveSession.angkatan
                  )}&subject=${encodeURIComponent(
                    todayActiveSession.subject
                  )}&slotId=${encodeURIComponent(todayActiveSession.slotId)}`}
                  className="px-4 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Isi Jurnal Sesi Ini</span>
                </Link>
              </div>
            </div>
          )}

          {/* Sub Navigation: Filter Hari & View Switcher */}
          <div className="bg-m3-surface rounded-2xl p-3 sm:p-4 border border-m3-outline shadow-m3-1 flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Day Switcher Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                onClick={() => {
                  setMyViewMode("semua");
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  myViewMode === "semua"
                    ? "bg-mti-navy text-white shadow-m3-1"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-surfaceContainer"
                }`}
              >
                Semua Hari
              </button>

              {HARI.map((hari) => {
                const count = myWeeklySchedule.filter((s) => s.hari === hari).length;
                const isSelected = myViewMode === "hari" && selectedDayTab === hari;
                const isToday = todayWIBName === hari;

                return (
                  <button
                    key={hari}
                    onClick={() => {
                      setSelectedDayTab(hari);
                      setMyViewMode("hari");
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? "bg-mti-navy text-white shadow-m3-1"
                        : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-surfaceContainer"
                    }`}
                  >
                    <span>{hari}</span>
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                    )}
                    {count > 0 && (
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums font-semibold ${
                        isSelected ? "bg-white/20 text-white" : "bg-m3-surface text-m3-onSurface border border-m3-outline"
                      }`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-m3-onSurfaceVariant font-medium tabular-nums shrink-0">
              {myViewMode === "semua" ? (
                <span>Total: <strong className="text-m3-onSurface">{myWeeklySchedule.length}</strong> Sesi Mengajar Sepekan</span>
              ) : (
                <span>Hari {selectedDayTab}: <strong className="text-m3-onSurface">{myWeeklySchedule.filter((s) => s.hari === selectedDayTab).length}</strong> Sesi</span>
              )}
            </div>
          </div>

          {/* Schedule Cards / Feed */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-m3-surfaceLow border border-m3-outline rounded-2xl" />
              ))}
            </div>
          ) : myWeeklySchedule.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
              <CalendarDays className="w-12 h-12 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-base">
                Belum Ada Jadwal Mengajar Terdaftar
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Nama antum (<strong>{canonicalTeacher}</strong>) belum terhubung ke slot jadwal KBM aktif. Silakan hubungi bagian kurikulum atau cek tab Direktori Jadwal.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {(myViewMode === "semua" ? HARI : [selectedDayTab]).map((hari) => {
                const daySessions = myWeeklySchedule.filter((s) => s.hari === hari);
                if (daySessions.length === 0 && myViewMode === "semua") return null;

                const isToday = todayWIBName === hari;

                return (
                  <div
                    key={hari}
                    className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden shadow-m3-1"
                  >
                    {/* Day Section Header */}
                    <div className="px-5 py-3.5 bg-m3-surfaceLow border-b border-m3-outline flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          isToday ? "bg-m3-secondary" : "bg-m3-primary"
                        }`} />
                        <h4 className="font-bold text-m3-onSurface text-sm sm:text-base">
                          {hari} {isToday && <span className="text-xs text-m3-secondary font-semibold ml-1">(Hari Ini)</span>}
                        </h4>
                      </div>
                      <span className="text-xs font-semibold tabular-nums px-3 py-1 rounded-full bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline">
                        {daySessions.length} Sesi Terjadwal
                      </span>
                    </div>

                    {/* Sesi List in this Day */}
                    {daySessions.length === 0 ? (
                      <div className="p-8 text-center text-xs text-m3-onSurfaceVariant">
                        {hari === "Minggu" ? (
                          <div className="space-y-1">
                            <Coffee className="w-6 h-6 text-m3-primary mx-auto mb-1" />
                            <p className="font-semibold text-m3-onSurface">Libur Akhir Pekan</p>
                            <p>Tidak ada jadwal KBM formal di hari Ahad.</p>
                          </div>
                        ) : (
                          <p>Tidak ada jadwal mengajar pada hari {hari}.</p>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y divide-m3-outline">
                        {daySessions.map((session, idx) => (
                          <div
                            key={session.id || idx}
                            onClick={() => {
                              setSelectedDetailSession(session);
                              setIsDetailModalOpen(true);
                            }}
                            className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-m3-surfaceLow transition cursor-pointer group"
                          >
                            {/* Left Info */}
                            <div className="flex items-start sm:items-center gap-3.5">
                              <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold tabular-nums text-sm flex items-center justify-center shrink-0">
                                {idx + 1}
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-m3-onSurface text-base group-hover:text-m3-primary transition">
                                    {session.subject}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                                    {session.angkatan}
                                  </span>
                                  {session.substituteTeacher && (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                      Badal: {session.substituteTeacher}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-xs text-m3-onSurfaceVariant flex-wrap font-medium">
                                  <span className="flex items-center gap-1 font-mono tabular-nums font-semibold text-m3-onSurface">
                                    <Clock className="w-3.5 h-3.5 text-m3-primary" />
                                    {session.time}
                                  </span>
                                  <span>&bull;</span>
                                  <span className="font-semibold text-m3-onSurface">{session.slotName}</span>
                                  <span>&bull;</span>
                                  <span className="flex items-center gap-1">
                                    <BookOpen className="w-3.5 h-3.5 text-m3-onSurfaceVariant" />
                                    {session.bookTitle}
                                  </span>
                                </div>

                                {session.note && (
                                  <p className="text-xs text-m3-onSurfaceVariant italic pt-0.5">
                                    Catatan: &quot;{session.note}&quot;
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Actions on Card */}
                            <div
                              className="flex items-center gap-2 self-end lg:self-center shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => {
                                  setSelectedDetailSession(session);
                                  setIsDetailModalOpen(true);
                                }}
                                className="px-3 py-1.5 bg-m3-surfaceLow hover:bg-m3-primaryContainer text-m3-onSurfaceVariant hover:text-m3-onPrimaryContainer border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                                title="Lihat Rincian Sesi"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Detail</span>
                              </button>

                              <button
                                onClick={() => handleOpenEditSession(session)}
                                className="px-3 py-1.5 bg-m3-surfaceLow hover:bg-m3-tertiaryContainer text-m3-onSurfaceVariant hover:text-m3-onTertiaryContainer border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                                title="Edit Sesi Ini"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>

                              <Link
                                href={`/dashboard/guru/akademik?tab=jurnal&action=new&class=${encodeURIComponent(
                                  session.angkatan
                                )}&subject=${encodeURIComponent(
                                  session.subject
                                )}&slotId=${encodeURIComponent(session.slotId)}`}
                                className="px-3 py-1.5 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                                title="Buka Jurnal Belajar"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Jurnal</span>
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 5. TAB 2: DIREKTORI JADWAL KELAS (SELURUH KELAS)                  */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "direktori" && (
        <div className="space-y-4">
          
          {/* Filter Bar */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-m3-outline">
              <div className="space-y-1">
                <h3 className="font-bold text-m3-onSurface text-base sm:text-lg flex items-center gap-2">
                  <Layers className="w-5 h-5 text-m3-primary" />
                  Jadwal Pelajaran Seluruh Kelas
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant">
                  Lihat dan pantau pembagian jadwal mata pelajaran seluruh kelas binaan secara terpadu.
                </p>
              </div>

              {/* Action */}
              <button
                onClick={exportDirectoryClassExcel}
                className="px-3.5 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-m3-1 self-start sm:self-center"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Unduh Excel Jadwal</span>
              </button>
            </div>

            {/* Selectors Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Kategori */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Kategori Jenjang
                </label>
                <select
                  value={dirCategory}
                  onChange={(e) => {
                    const cat = e.target.value;
                    setDirCategory(cat);
                    const classes = getClassesForCategory(cat);
                    if (classes.length > 0) setDirClass(classes[0]);
                  }}
                  className="w-full py-2.5 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kelas */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Pilihan Kelas / Angkatan
                </label>
                <select
                  value={dirClass}
                  onChange={(e) => setDirClass(e.target.value)}
                  className="w-full py-2.5 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  {getClassesForCategory(dirCategory).map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hari */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Hari Pembelajaran
                </label>
                <select
                  value={dirHari}
                  onChange={(e) => setDirHari(e.target.value)}
                  className="w-full py-2.5 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  {HARI.map((h) => (
                    <option key={h} value={h}>
                      Hari {h} {todayWIBName === h ? "(Hari Ini)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick search input inside directory */}
            <div className="relative pt-1">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari mata pelajaran atau nama ustadz di kelas ini..."
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
              />
            </div>
          </div>

          {/* Directory Schedule Table */}
          <div className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden shadow-m3-1">
            <div className="p-4 bg-m3-surfaceLow border-b border-m3-outline flex items-center justify-between flex-wrap gap-2">
              <div className="font-bold text-m3-onSurface text-sm">
                Jadwal: <strong>{dirClass}</strong> &bull; {dirHari}
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-m3-primary">
                  <span className="w-2.5 h-2.5 rounded-full bg-m3-primary" />
                  Jadwal Anda
                </span>
                <span className="flex items-center gap-1.5 text-m3-onSurfaceVariant">
                  <span className="w-2.5 h-2.5 rounded-full bg-m3-outline" />
                  Ustadz Lain
                </span>
              </div>
            </div>

            {loadingDirectory ? (
              <div className="p-12 text-center text-xs text-m3-onSurfaceVariant space-y-2">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-m3-primary" />
                <p>Memuat jadwal kelas...</p>
              </div>
            ) : dirSlotDefs.length === 0 ? (
              <div className="p-12 text-center text-xs text-m3-onSurfaceVariant">
                Belum ada struktur sesi yang didefinisikan untuk hari {dirHari}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold text-xs">
                      <th className="p-4 w-16">No</th>
                      <th className="p-4 w-48">Waktu & Sesi</th>
                      <th className="p-4">Mata Pelajaran</th>
                      <th className="p-4">Ustadz Pengampu</th>
                      <th className="p-4 w-28 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-outline font-medium">
                    {dirSlotDefs
                      .filter((slot) => {
                        if (!dirSearch.trim()) return true;
                        const data = dirScheduleData[slot.id] || { subject: "", teacher: "" };
                        const q = dirSearch.toLowerCase();
                        return (
                          data.subject.toLowerCase().includes(q) ||
                          data.teacher.toLowerCase().includes(q) ||
                          slot.name.toLowerCase().includes(q)
                        );
                      })
                      .map((slot, idx) => {
                        const data = dirScheduleData[slot.id] || { subject: "", teacher: "", substituteTeacher: "", note: "" };
                        const teacherNorm = normalizeTeacherName(data.teacher || "");
                        const isMySlot = user.role === "admin" || isTeacherAssignedToSlot(data.teacher, user, data.substituteTeacher);
                        const cleanSlotName = formatSlotLabel(slot.id, slot.name);

                        return (
                          <tr
                            key={slot.id}
                            className={`transition ${
                              isMySlot
                                ? "bg-m3-primaryContainer/35 hover:bg-m3-primaryContainer/55"
                                : "hover:bg-m3-surfaceLow"
                            }`}
                          >
                            {/* No */}
                            <td className="p-4 font-mono tabular-nums font-semibold text-m3-onSurfaceVariant">
                              {idx + 1}
                            </td>

                            {/* Waktu & Sesi */}
                            <td className="p-4">
                              <span className="font-bold tabular-nums text-m3-onSurface block">
                                {slot.time}
                              </span>
                              <span className="text-[11px] text-m3-primary font-semibold">
                                {cleanSlotName}
                              </span>
                            </td>

                            {/* Mapel */}
                            <td className="p-4">
                              <span className={`font-bold text-sm ${
                                data.subject ? "text-m3-onSurface" : "text-m3-onSurfaceVariant italic"
                              }`}>
                                {data.subject || "Belum ditentukan"}
                              </span>
                              {data.note && (
                                <span className="text-[11px] text-m3-onSurfaceVariant italic block">
                                  Catatan: {data.note}
                                </span>
                              )}
                            </td>

                            {/* Pengampu */}
                            <td className="p-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${
                                    isMySlot
                                      ? "bg-mti-navy text-white shadow-m3-1"
                                      : teacherNorm !== "-"
                                      ? "bg-m3-surfaceLow text-m3-onSurface border border-m3-outline"
                                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant italic"
                                  }`}
                                >
                                  {teacherNorm || "Belum ada pengampu"}
                                </span>
                                {data.substituteTeacher && (
                                  <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                    Badal: {data.substituteTeacher}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Aksi */}
                            <td className="p-4 text-center">
                              <button
                                onClick={() => {
                                  handleOpenEditSession({
                                    classId: getClassId(dirClass),
                                    angkatan: dirClass,
                                    hari: dirHari,
                                    slotId: slot.id,
                                    slotName: cleanSlotName,
                                    time: slot.time,
                                    subject: data.subject || "",
                                    teacher: data.teacher || "",
                                    substituteTeacher: data.substituteTeacher || "",
                                    note: data.note || "",
                                    category: dirCategory,
                                  });
                                }}
                                className="p-2 bg-m3-surfaceLow hover:bg-m3-tertiaryContainer text-m3-onSurfaceVariant hover:text-m3-onTertiaryContainer border border-m3-outline rounded-xl transition cursor-pointer"
                                title="Edit Slot Jadwal Ini"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 6. TAB 3: JADWAL PER USTADZ / GURU                                */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "guru" && (
        <div className="space-y-4">
          
          {/* Header & Teacher Selector */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-m3-onSurface text-base sm:text-lg">
                    Jadwal Mengajar Per Ustadz
                  </h3>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant">
                  Cari dan pantau seluruh agenda mengajar seorang ustadz di semua jenjang & kelas binaan Sahil.
                </p>
              </div>

              {/* Teacher Selector & Day Filter */}
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedTeacherProfile}
                  onChange={(e) => setSelectedTeacherProfile(e.target.value)}
                  className="py-2.5 px-4 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer min-w-[220px]"
                >
                  {registeredTeachers.map((t) => (
                    <option key={t} value={t}>
                      {t} {t === canonicalTeacher ? "(Anda)" : ""}
                    </option>
                  ))}
                </select>

                <select
                  value={teacherDayFilter}
                  onChange={(e) => setTeacherDayFilter(e.target.value)}
                  className="py-2.5 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  <option value="all">Semua Hari (Senin - Ahad)</option>
                  {HARI.map((h) => (
                    <option key={h} value={h}>
                      Hari {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Explanatory Info Card */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-start gap-3 text-xs">
              <HelpCircle className="w-5 h-5 text-m3-primary shrink-0 mt-0.5" />
              <div className="space-y-1 text-m3-onSurfaceVariant">
                <p className="font-semibold text-m3-onSurface">
                  Fungsi & Manfaat Menu Jadwal Per Ustadz:
                </p>
                <p className="leading-relaxed">
                  Fitur ini menampilkan matriks waktu mengajar lengkap dari ustadz yang dipilih. Digunakan untuk mempermudah koordinasi antar asatidzah, mengetahui jam luang/mengajar, mencari <strong>Ustadz Badal (Pengganti)</strong> jika berhalangan hadir, atau menyesuaikan jadwal kajian/dauroh.
                </p>
              </div>
            </div>

            {/* Quick Summary Pill */}
            <div className="flex items-center justify-between gap-3 flex-wrap pt-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-m3-onSurfaceVariant">
                  Ustadz Terpilih: <strong className="text-m3-onSurface">{selectedTeacherProfile}</strong>
                </span>
                <span>&bull;</span>
                <span className="font-semibold tabular-nums text-m3-primary">
                  Total {selectedTeacherWeeklySchedule.length} Sesi Terjadwal
                </span>
              </div>
            </div>
          </div>

          {/* Schedule List for Selected Teacher */}
          {selectedTeacherWeeklySchedule.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-2">
              <Users className="w-10 h-10 text-m3-onSurfaceVariant/40 mx-auto" />
              <h4 className="font-bold text-m3-onSurface text-sm">
                Tidak Ada Jadwal Mengajar Terdaftar
              </h4>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Belum ada slot KBM yang terdaftar atas nama <strong>{selectedTeacherProfile}</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {selectedTeacherWeeklySchedule
                .filter((session) => teacherDayFilter === "all" || session.hari === teacherDayFilter)
                .map((session, idx) => (
                  <div
                    key={idx}
                    className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 space-y-3 flex flex-col justify-between transition"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                          {session.hari}
                        </span>
                        <span className="text-[11px] font-semibold tabular-nums text-m3-primary flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-m3-primary" />
                          {session.time}
                        </span>
                      </div>

                      <h4 className="font-bold text-m3-onSurface text-sm sm:text-base leading-snug">
                        {session.subject}
                      </h4>

                      <div className="space-y-1 text-xs text-m3-onSurfaceVariant font-medium">
                        <p>
                          Kelas: <strong className="text-m3-onSurface">{session.angkatan}</strong> ({session.category})
                        </p>
                        <p className="text-[11px] text-m3-onSurfaceVariant">
                          Sesi: <strong className="text-m3-primary">{session.slotName}</strong>
                        </p>
                        {session.substituteTeacher && (
                          <p className="text-[11px] text-m3-tertiary font-semibold">
                            Badal: {session.substituteTeacher}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-m3-outline flex items-center justify-between text-xs">
                      <span className="text-[11px] text-m3-onSurfaceVariant">{session.room || "Kampus Sahil"}</span>
                      <button
                        onClick={() => {
                          setSelectedDetailSession(session);
                          setIsDetailModalOpen(true);
                        }}
                        className="text-m3-primary font-semibold hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Rincian</span>
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 7. TAB 4: KALENDER AKADEMIK LENGKAP & INTERAKTIF                   */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "kaldik" && (
        <div className="space-y-6">
          <div className="bg-m3-surface rounded-2xl p-4 sm:p-6 border border-m3-outline shadow-m3-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                <CalendarDays className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-m3-onSurface text-base sm:text-lg">
                  Kalender Akademik Sahil TA 2026/2027
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant">
                  Pantau tanggal penting, pekan KBM efektif, jadwal ujian siswa, dan libur ma&apos;had
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs tabular-nums">
              <span className="px-3 py-1.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold">
                {kaldikEvents.filter((e) => e.type === "kegiatan").length} Kegiatan
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer font-semibold">
                {kaldikEvents.filter((e) => e.type === "ujian").length} Ujian
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer font-semibold">
                {kaldikEvents.filter((e) => e.type === "libur").length} Libur
              </span>
            </div>
          </div>

          <div className="w-full">
            {loading ? (
              <div className="py-16 text-center text-m3-onSurfaceVariant">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-m3-secondary mx-auto mb-3"></div>
                <p className="text-xs font-semibold">Memuat agenda akademik...</p>
              </div>
            ) : kaldikEvents.length === 0 ? (
              <div className="py-12 text-center text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline p-6">
                <Calendar className="w-10 h-10 mx-auto mb-2 text-m3-onSurfaceVariant/40" />
                <p className="text-sm font-semibold text-m3-onSurface">Belum ada agenda akademik yang terdaftar di sistem.</p>
              </div>
            ) : (
              <YearlyCalendar events={kaldikEvents} />
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: RINCIAN DETAIL SESI JADWAL                                   */}
      {/* ===================================================================== */}
      {isDetailModalOpen && selectedDetailSession && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jadwal-detail-modal-title"
          className="fixed inset-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <BookMarked className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="jadwal-detail-modal-title" className="font-bold text-m3-onSurface text-base">
                    Rincian Sesi Mengajar
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant">
                    Informasi lengkap jadwal pembelajaran
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian sesi"
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs bg-m3-surfaceLow p-4 rounded-xl border border-m3-outline">
              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Mata Pelajaran</span>
                <span className="font-bold text-m3-onSurface text-sm">
                  {selectedDetailSession.subject}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Kelas / Jenjang</span>
                <span className="font-semibold text-m3-onSurface">
                  {selectedDetailSession.angkatan} ({selectedDetailSession.category})
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Hari & Waktu</span>
                <span className="font-semibold tabular-nums text-m3-primary font-mono">
                  {selectedDetailSession.hari}, {selectedDetailSession.time}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Sesi KBM</span>
                <span className="font-semibold text-m3-primary">
                  {selectedDetailSession.slotName}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Ustadz Pengampu</span>
                <span className="font-semibold text-m3-onSurface">
                  {selectedDetailSession.teacher}
                </span>
              </div>

              {selectedDetailSession.substituteTeacher && (
                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Ustadz Badal</span>
                  <span className="font-semibold text-m3-tertiary">
                    {selectedDetailSession.substituteTeacher}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Kitab Rujukan</span>
                <span className="font-semibold text-m3-onSurface">
                  {selectedDetailSession.bookTitle || "-"}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Ruangan</span>
                <span className="font-semibold text-m3-onSurface">
                  {selectedDetailSession.room || "Kampus Sahil"}
                </span>
              </div>

              {selectedDetailSession.note && (
                <div>
                  <span className="text-m3-onSurfaceVariant font-semibold block mb-1">Catatan Khusus:</span>
                  <p className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline italic text-m3-onSurface">
                    {selectedDetailSession.note}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex justify-between items-center pt-2 border-t border-m3-outline">
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenEditSession(selectedDetailSession);
                }}
                className="px-4 py-2 bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Sesi Ini</span>
              </button>

              <div className="flex items-center gap-2">
                <Link
                  href={
                    selectedDetailSession
                      ? `/dashboard/guru/akademik?tab=jurnal&action=new&class=${encodeURIComponent(
                          selectedDetailSession.angkatan
                        )}&subject=${encodeURIComponent(
                          selectedDetailSession.subject
                        )}&slotId=${encodeURIComponent(selectedDetailSession.slotId)}`
                      : "/dashboard/guru/akademik?tab=jurnal&action=new"
                  }
                  className="px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Jurnal KBM</span>
                </Link>
                <button
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: EDIT SESI JADWAL (INTERACTIVE UPDATE)                        */}
      {/* ===================================================================== */}
      {isEditModalOpen && editSessionForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jadwal-edit-modal-title"
          className="fixed inset-0 z-[260] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4 max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="jadwal-edit-modal-title" className="font-bold text-m3-onSurface text-base">
                    Edit Sesi Jadwal
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                    {editSessionForm.className} &bull; {editSessionForm.hari} ({editSessionForm.time})
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup editor jadwal"
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSession} className="space-y-3.5">
              {/* Mata Pelajaran */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Mata Pelajaran <span className="text-m3-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editSessionForm.subject}
                  onChange={(e) => setEditSessionForm({ ...editSessionForm, subject: e.target.value })}
                  placeholder="Contoh: Nahwu Dasar / Fiqh 01 / Matematika"
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Ustadz Pengampu Utama */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Ustadz Pengampu Utama <span className="text-m3-error">*</span>
                </label>
                <select
                  value={editSessionForm.teacher}
                  onChange={(e) => setEditSessionForm({ ...editSessionForm, teacher: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value="">-- Pilih Ustadz Pengampu --</option>
                  {registeredTeachers.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ustadz Badal / Pengganti */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Ustadz Badal / Pengganti (Opsional)
                </label>
                <select
                  value={editSessionForm.substituteTeacher}
                  onChange={(e) => setEditSessionForm({ ...editSessionForm, substituteTeacher: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value="">Tidak ada badal (Mengajar Mandiri)</option>
                  {registeredTeachers.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ruangan / Lokasi */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Ruang Kelas / Lokasi
                </label>
                <input
                  type="text"
                  value={editSessionForm.room}
                  onChange={(e) => setEditSessionForm({ ...editSessionForm, room: e.target.value })}
                  placeholder="Contoh: Ruang Kelas 1 / Masjid Sahil"
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Catatan Sesi */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Catatan Sesi Pembelajaran
                </label>
                <textarea
                  rows={2}
                  value={editSessionForm.note}
                  onChange={(e) => setEditSessionForm({ ...editSessionForm, note: e.target.value })}
                  placeholder="Contoh: Bawa kitab syarah bab 2 / Latihan soal"
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingSlot}
                  className="px-5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {savingSlot && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pengajuan Pergantian Jadwal / Muqorror Khatam */}
      <ScheduleChangeRequestModal
        isOpen={isScheduleRequestModalOpen}
        onClose={() => setIsScheduleRequestModalOpen(false)}
        teacherClasses={stats.uniqueClassesList}
      />
    </div>
  );
}
