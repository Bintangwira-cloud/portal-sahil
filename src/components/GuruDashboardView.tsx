"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  orderBy,
  limit,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { CopyMorph } from "@/components/ui/CopyMorph";
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  ClipboardList,
  Plus,
  UserCheck,
  Search,
  BookMarked,
  Eye,
  CheckSquare,
  Award,
  ChevronRight,
  X,
  Loader2,
  CalendarDays,
  FileText,
  PenTool,
  Edit3,
  Trash2,
  ExternalLink,
  Info,
  Check,
  GraduationCap,
  BarChart3,
  Lock,
  Unlock,
  Video,
  Radio,
  Headphones,
  Copy,
  Share2,
} from "lucide-react";
import {
  getEmbedMediaInfo,
  normalizeMediaLinks,
  getShortRecordingUrl,
  getShortAssignmentUrl,
} from "@/lib/utils/media";
import {
  MATA_PELAJARAN,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  getSubjectListForCategory,
  getClassId,
  getCategoryFromClassName,
  HARI,
  getScheduleSlots,
  ScheduleSlot,
  normalizeClassName,
  normalizeTeacherName,
  getEquivalentClasses,
  TAHFIZH_PREDIKAT,
  SCHEDULE_TEMPLATES,
  matchSlotsToJournals,
  MatchableSlotItem,
  isTeacherAssignedToSlot,
} from "@/lib/constants";
import {
  getWIBDate,
  getWIBDateString,
  getWIBDayName,
  formatIndonesianDate,
  formatIndonesianDateWithDay,
  compareScheduleSlots,
} from "@/lib/utils/date";
import { Syllabus, SyllabusTopic } from "@/types";
import { DEFAULT_SEED_SYLLABI, SEED_KASYFU_SYUBHAT_TOPICS, findMatchingSyllabus } from "@/lib/syllabus";
import KasyfuSyubhatJournalShortcut from "@/components/syllabus/KasyfuSyubhatJournalShortcut";
import MuqorrorJournalShortcut from "@/components/syllabus/MuqorrorJournalShortcut";
import { findMuqorrorForSubject } from "@/lib/muqorror-catalog";
import MtiJournalAttendanceSection, { MtiJournalDraftRecord } from "@/components/MtiJournalAttendanceSection";
import { saveMtiTeacherAttendanceAction } from "@/app/actions/mti-attendance-actions";
import { isMtiOrMarwahClass } from "@/lib/utils/mti-attendance";
import {
  findJournalExemptKaldikEvent,
  getKaldikExemptLabel,
  KaldikJournalExemptEventLike,
} from "@/lib/utils/kaldik";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import {
  GuruJournalCalendarWidget,
  GuruCalendarAttendanceRecord,
  GuruCalendarSlotInput,
} from "@/components/GuruJournalCalendarWidget";

interface TodaySlotItem {
  slotId: string;
  slotName: string;
  timeStr: string;
  subject: string;
  className: string;
  canonicalClass: string;
  category: string;
  isLiveNow: boolean;
  isFinished: boolean;
  hasJournal: boolean;
  journalData?: any;
}

interface KaldikItem {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  type: string;
  description?: string;
  targetLevel?: string;
  exemptJournal?: boolean;
}

// Isolated sub-component to prevent 1-second interval from re-rendering the entire 2700-line GuruDashboardView
function LiveWIBClock() {
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const wib = getWIBDate();
      const h = String(wib.getHours()).padStart(2, "0");
      const m = String(wib.getMinutes()).padStart(2, "0");
      const s = String(wib.getSeconds()).padStart(2, "0");
      setTimeStr(`${h}:${m}:${s} WIB`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return <span>{timeStr || "WIB"}</span>;
}

export function GuruDashboardView() {
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);

  // Data states
  const [todaySchedule, setTodaySchedule] = useState<TodaySlotItem[]>([]);
  const [hasAttendedToday, setHasAttendedToday] = useState<boolean>(false);
  const [attendanceTime, setAttendanceTime] = useState<string>("");
  const [markingAttendance, setMarkingAttendance] = useState(false);
  const [teacherAttendanceRecords, setTeacherAttendanceRecords] = useState<GuruCalendarAttendanceRecord[]>([]);

  const [assignments, setAssignments] = useState<any[]>([]);
  const [allAnswers, setAllAnswers] = useState<any[]>([]);
  const [submissionStats, setSubmissionStats] = useState<
    Record<string, { count: number; avgScore: number; targetCount: number }>
  >({});
  const [allStudents, setAllStudents] = useState<any[]>([]);

  const [myAllJournals, setMyAllJournals] = useState<any[]>([]);
  const [totalJournalsCount, setTotalJournalsCount] = useState<number>(0);
  const [monthJournalsCount, setMonthJournalsCount] = useState<number>(0);

  const [myAllMutabaah, setMyAllMutabaah] = useState<any[]>([]);
  const [recentMutabaah, setRecentMutabaah] = useState<any[]>([]);
  const [totalMutabaahCount, setTotalMutabaahCount] = useState<number>(0);

  const [allKaldikEvents, setAllKaldikEvents] = useState<KaldikItem[]>([]);
  const [allSchedules, setAllSchedules] = useState<any[]>([]);
  const [allSyllabi, setAllSyllabi] = useState<Syllabus[]>([]);

  // ---------------------------------------------------------------------------
  // INTERACTIVE MODAL STATES
  // ---------------------------------------------------------------------------
  // 1. Journal Modals
  const [isJournalModalOpen, setIsJournalModalOpen] = useState(false);
  const [submittingJournal, setSubmittingJournal] = useState(false);
  const [journalFormData, setJournalFormData] = useState<{
    id: string;
    category: string;
    className: string;
    classId: string;
    slotId: string;
    subject: string;
    topic: string;
    chapter?: string;
    pageOrAyah?: string;
    attendanceCount?: number | string;
    notes: string;
    obstacle?: string;
    solution?: string;
    date: string;
    syllabusId?: string;
    meetingNo?: number;
    mediaUrl?: string;
    mediaLinks?: Array<{ label: string; url: string }>;
    durationStr?: string;
    mediaType?: string;
  }>({
    id: "",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    slotId: "",
    subject: MATA_PELAJARAN[0],
    topic: "",
    chapter: "",
    pageOrAyah: "",
    attendanceCount: "",
    notes: "",
    obstacle: "",
    solution: "",
    date: getWIBDateString(),
    syllabusId: "",
    meetingNo: undefined,
    mediaUrl: "",
    mediaLinks: [{ label: "Sesi Utama", url: "" }],
    durationStr: "",
    mediaType: "youtube",
  });
  const [selectedJurnalDetail, setSelectedJurnalDetail] = useState<any | null>(null);
  const [isEditingJurnalInDetail, setIsEditingJurnalInDetail] = useState(false);
  const [isAllJournalsModalOpen, setIsAllJournalsModalOpen] = useState(false);
  const [journalSearchQuery, setJournalSearchQuery] = useState("");
  const [mtiAttendanceRecords, setMtiAttendanceRecords] = useState<MtiJournalDraftRecord[]>([]);

  const handleMtiPresentCountSync = useCallback((presentCount: number) => {
    setJournalFormData((prev) => {
      const nextVal = String(presentCount);
      return prev.attendanceCount === nextVal ? prev : { ...prev, attendanceCount: nextVal };
    });
  }, []);

  // 2. Mutabaah Modals
  const [isMutabaahModalOpen, setIsMutabaahModalOpen] = useState(false);
  const [submittingMutabaah, setSubmittingMutabaah] = useState(false);
  const [mutabaahFormData, setMutabaahFormData] = useState({
    id: "",
    category: "SMA",
    className: "SMA Kelas 1",
    studentId: "",
    studentName: "",
    semester: 1,
    pekan: 1,
    suratAyat: "",
    predikat: "Mumtaz",
    date: getWIBDateString(),
  });
  const [selectedMutabaahDetail, setSelectedMutabaahDetail] = useState<any | null>(null);
  const [isEditingMutabaahInDetail, setIsEditingMutabaahInDetail] = useState(false);
  const [isAllMutabaahModalOpen, setIsAllMutabaahModalOpen] = useState(false);
  const [mutabaahSearchQuery, setMutabaahSearchQuery] = useState("");

  // 3. Assignment Detail Modal
  const [selectedAssignmentDetail, setSelectedAssignmentDetail] = useState<any | null>(null);

  // 4. Kaldik Detail Modal
  const [selectedKaldikDetail, setSelectedKaldikDetail] = useState<KaldikItem | null>(null);

  // 5. Presensi Detail Modal
  const [isPresensiDetailOpen, setIsPresensiDetailOpen] = useState(false);

  // 6. Schedule Summary Modal
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  useEffect(() => {
    const hasOpenModal =
      Boolean(selectedJurnalDetail) ||
      Boolean(selectedMutabaahDetail) ||
      Boolean(selectedAssignmentDetail) ||
      Boolean(selectedKaldikDetail) ||
      isPresensiDetailOpen ||
      isScheduleModalOpen ||
      isJournalModalOpen ||
      isMutabaahModalOpen ||
      isAllJournalsModalOpen ||
      isAllMutabaahModalOpen;
    if (!hasOpenModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selectedJurnalDetail) {
        setSelectedJurnalDetail(null);
        setIsEditingJurnalInDetail(false);
      } else if (selectedMutabaahDetail) {
        setSelectedMutabaahDetail(null);
        setIsEditingMutabaahInDetail(false);
      } else if (selectedAssignmentDetail) {
        setSelectedAssignmentDetail(null);
      } else if (selectedKaldikDetail) {
        setSelectedKaldikDetail(null);
      } else if (isPresensiDetailOpen) {
        setIsPresensiDetailOpen(false);
      } else if (isScheduleModalOpen) {
        setIsScheduleModalOpen(false);
      } else if (isJournalModalOpen) {
        setIsJournalModalOpen(false);
      } else if (isMutabaahModalOpen) {
        setIsMutabaahModalOpen(false);
      } else if (isAllJournalsModalOpen) {
        setIsAllJournalsModalOpen(false);
      } else if (isAllMutabaahModalOpen) {
        setIsAllMutabaahModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedJurnalDetail,
    selectedMutabaahDetail,
    selectedAssignmentDetail,
    selectedKaldikDetail,
    isPresensiDetailOpen,
    isScheduleModalOpen,
    isJournalModalOpen,
    isMutabaahModalOpen,
    isAllJournalsModalOpen,
    isAllMutabaahModalOpen,
  ]);

  // Current WIB date & day name
  const todayWIBName = getWIBDayName();
  const todayWIBDateStr = getWIBDateString();
  const canonicalTeacher = useMemo(() => {
    return normalizeTeacherName(user?.name || "");
  }, [user]);

  // Check if a specific date string (YYYY-MM-DD) is marked as holiday in Kaldik (targetLevel-aware)
  const isDateHoliday = (dateStr: string, targetClassOrLevel?: string) => {
    return allKaldikEvents.find((e) => {
      if (e.type !== "libur") return false;
      const start = e.startDate;
      const end = e.endDate || e.startDate;
      if (dateStr < start || dateStr > end) return false;
      if (!e.targetLevel || e.targetLevel === "Semua" || e.targetLevel.toLowerCase() === "semua") return true;
      if (targetClassOrLevel) {
        const checkUpper = targetClassOrLevel.toUpperCase();
        const targetUpper = e.targetLevel.toUpperCase();
        return checkUpper.includes(targetUpper);
      }
      return false;
    });
  };

  // Check if journaling is exempted (holiday, exam week, or special non-KBM agenda in Kaldik)
  const isDateJournalExempt = (dateStr: string, targetClassOrLevel?: string) => {
    return findJournalExemptKaldikEvent(allKaldikEvents, dateStr, targetClassOrLevel);
  };

  const todayHoliday = useMemo(() => {
    return isDateHoliday(todayWIBDateStr);
  }, [allKaldikEvents, todayWIBDateStr]);

  const todayJournalExempt = useMemo(() => {
    return isDateJournalExempt(todayWIBDateStr);
  }, [allKaldikEvents, todayWIBDateStr]);

  // Extract all weekly taught combinations for quick-pick chips
  const myTaughtCombinations = useMemo(() => {
    if (!user || !allSchedules.length) return [];
    const comboMap = new Map<
      string,
      {
        category: string;
        className: string;
        classId: string;
        subject: string;
        days: Set<string>;
      }
    >();
    const userRawLower = (user?.name || "").toLowerCase().trim();
    const canonicalClean = canonicalTeacher.toLowerCase().trim();

    allSchedules.forEach((sData: any) => {
      const angkatan = sData.angkatan || sData.className || "";
      const normClass = normalizeClassName(angkatan);
      const classId = getClassId(normClass);
      const rawHari = sData.hari || sData.day || "";
      let cat = "SMA";
      if (normClass.includes("MTI")) cat = "MTI";
      else if (normClass.includes("Marwah")) cat = "Marwah";
      else if (normClass.includes("SD")) cat = "SD";
      else if (normClass.includes("TK")) cat = "TK";

      if (sData.slots) {
        Object.entries(sData.slots).forEach(([slotId, slotObj]: [string, any]) => {
          if (slotObj && slotObj.teacher) {
            const isMatch = isTeacherAssignedToSlot(slotObj.teacher, user, slotObj.substituteTeacher, slotObj.teacherId);

            if (isMatch) {
              const rawSub = (slotObj.subject || "").trim();
              if (rawSub && rawSub !== "-" && !rawSub.toLowerCase().includes("istirahat")) {
                const comboKey = `${cat}__${normClass}__${rawSub.toLowerCase()}`;
                if (!comboMap.has(comboKey)) {
                  comboMap.set(comboKey, {
                    category: cat,
                    className: angkatan,
                    classId,
                    subject: rawSub,
                    days: new Set<string>(),
                  });
                }
                if (rawHari) comboMap.get(comboKey)!.days.add(rawHari);
              }
            }
          }
        });
      }
    });

    return Array.from(comboMap.values())
      .map((c) => ({
        category: c.category,
        className: c.className,
        classId: c.classId,
        subject: c.subject,
        days: Array.from(c.days),
      }))
      .sort((a, b) => a.className.localeCompare(b.className) || a.subject.localeCompare(b.subject));
  }, [allSchedules, user, canonicalTeacher]);

  // Helper parse time range to minutes
  const parseTimeRange = (timeStr: string) => {
    const matches = timeStr.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);
    if (!matches) return { start: -1, end: -1 };
    const start = parseInt(matches[1]) * 60 + parseInt(matches[2]);
    const end = parseInt(matches[3]) * 60 + parseInt(matches[4]);
    return { start, end };
  };

  // Helper format slot ID into readable name & time
  const getSlotDetails = (slotId: string, className: string, day: string, docSlotDefs?: any[]) => {
    // 1. Prioritize dynamic slotDefs stored in Firestore document by Admin
    if (docSlotDefs && Array.isArray(docSlotDefs) && docSlotDefs.length > 0) {
      const foundInDoc = docSlotDefs.find((s: any) => s.id === slotId);
      if (foundInDoc) {
        return {
          name: foundInDoc.name || slotId,
          time: foundInDoc.time || "08.00 - 09.30 WIB",
        };
      }
    }

    if (slotId === "mti_s5") {
      return {
        name: "Sesi 5 (MTI/Marwah)",
        time: "19.45 - 21.00 WIB",
      };
    }
    const defs = getScheduleSlots(day, className);
    const found = defs.find((d) => d.id === slotId);
    if (found) {
      return {
        name: found.name,
        time: found.time,
      };
    }
    for (const group of Object.values(SCHEDULE_TEMPLATES)) {
      const f = (group as any[]).find((s) => s.id === slotId);
      if (f) return { name: f.name, time: f.time };
    }
    return { name: slotId, time: "08.00 - 09.30 WIB" };
  };

  // Fetch all dashboard data for teacher in parallel
  const fetchDashboardData = async () => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setLoading(true);

      const nowWib = getWIBDate();
      const currentMinutes = nowWib.getHours() * 60 + nowWib.getMinutes();

      // Parallel fetch of all independent queries (Blazing fast ~300ms vs 4000ms waterfall)
      const [
        snapAbsen,
        snapStudents,
        snapJournals,
        snapSched,
        snapAssign,
        snapMutabaah,
        snapKaldik,
      ] = await Promise.all([
        getDocs(query(
          collection(db, "teacher_attendance"),
          where("teacherId", "==", user.id),
          limit(150)
        )),
        getDocs(query(collection(db, "users"), where("role", "in", ["siswa", "wali_murid"]), limit(500))),
        getDocs(query(collection(db, "daily_progress"), where("teacherId", "==", user.id), limit(200))),
        getDocs(query(collection(db, "schedules"), limit(200))),
        getDocs(query(collection(db, "assignments"), where("teacherId", "==", user.id), limit(200))),
        getDocs(query(collection(db, "mutabaah_tahfizh"), where("teacherId", "==", user.id), limit(200))),
        getDocs(query(collection(db, "kaldik"), orderBy("startDate", "desc"), limit(150))),
      ]);

      // 1. Process Attendance (single bounded query feeds today's badge + monthly calendar)
      const mappedAttendance: GuruCalendarAttendanceRecord[] = snapAbsen.docs
        .map((d) => {
          const data = d.data();
          return {
            date: String(data.date || ""),
            status: String(data.status || "hadir"),
            time: data.time ? String(data.time) : undefined,
          };
        })
        .filter((r) => Boolean(r.date));
      setTeacherAttendanceRecords(mappedAttendance);

      const todayAttRecord = mappedAttendance.find((r) => r.date === todayWIBDateStr);
      if (todayAttRecord) {
        setHasAttendedToday(true);
        setAttendanceTime(todayAttRecord.time || "07.30 WIB");
      } else {
        setHasAttendedToday(false);
        setAttendanceTime("");
      }

      // 2. Process Students
      const studentsList = snapStudents.docs.map((d) => ({ id: d.id, ...d.data() }));
      setAllStudents(studentsList);

      // 3. Process Journals
      const allJournals = snapJournals.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          ...raw,
          topic: raw.topic || raw.chapter || "",
          chapter: raw.chapter || raw.topic || "",
          timestamp: raw.timestamp || raw.createdAt || raw.updatedAt || 0,
        };
      });
      allJournals.sort((a: any, b: any) => {
        const dateComp = (b.date || "").localeCompare(a.date || "");
        if (dateComp !== 0) return dateComp;
        return (b.timestamp || 0) - (a.timestamp || 0);
      });

      const myJournals = allJournals.filter((j: any) => {
        const jNorm = normalizeTeacherName(j.teacherName || "");
        return jNorm === canonicalTeacher || j.teacherId === user.id;
      });

      setMyAllJournals(myJournals);
      setTotalJournalsCount(myJournals.length);
      const currentMonthPrefix = todayWIBDateStr.slice(0, 7);
      const thisMonthJournals = myJournals.filter(
        (j: any) => (j.date || "").startsWith(currentMonthPrefix)
      );
      setMonthJournalsCount(thisMonthJournals.length);

      // 4. Process Schedules (Store all for reminder calculations, and filter today for today's schedule)
      const allSchedList = snapSched.docs.map((d) => ({ id: d.id, ...d.data() }));
      setAllSchedules(allSchedList);

      const todaySlotsList: TodaySlotItem[] = [];
      const seenClassDays = new Set<string>();
      const seenSlotKeys = new Set<string>();

      // Check if today is a holiday, exam week, or special non-KBM agenda in Kaldik (targetLevel-aware)
      const rawKaldikEvents: KaldikJournalExemptEventLike[] = snapKaldik.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          startDate: data.startDate,
          endDate: data.endDate || data.startDate,
          type: data.type || "kegiatan",
          targetLevel: data.targetLevel || undefined,
          exemptJournal: typeof data.exemptJournal === "boolean" ? data.exemptJournal : undefined,
        };
      });
      const isTodayGeneralJournalExempt = Boolean(
        findJournalExemptKaldikEvent(rawKaldikEvents, todayWIBDateStr)
      );

      if (!isTodayGeneralJournalExempt) {
        snapSched.forEach((docSnap) => {
          const sData = docSnap.data();
          const schedHari = (sData.hari || sData.day || "").replace(/['`]/g, "").toLowerCase();
          const targetHari = todayWIBName.replace(/['`]/g, "").toLowerCase();
          if (schedHari && schedHari !== targetHari) return;

          const rawClass = sData.angkatan || sData.className || "";
          const canonClass = normalizeClassName(rawClass);
          const classDayKey = `${canonClass}__${todayWIBName}`;
          if (seenClassDays.has(classDayKey)) return;
          seenClassDays.add(classDayKey);

          let cat = "SMA";
          if (canonClass.includes("MTI")) cat = "MTI";
          else if (canonClass.includes("Marwah")) cat = "Marwah";
          else if (canonClass.includes("SD")) cat = "SD";
          else if (canonClass.includes("TK")) cat = "TK";

          if (
            findJournalExemptKaldikEvent(rawKaldikEvents, todayWIBDateStr, canonClass) ||
            findJournalExemptKaldikEvent(rawKaldikEvents, todayWIBDateStr, cat)
          ) {
            return;
          }

          // Check if dynamic slotDefs is configured for this schedule document
          const hasSlotDefs = Array.isArray(sData.slotDefs) && sData.slotDefs.length > 0;
          const validSlotIds = hasSlotDefs ? new Set(sData.slotDefs.map((s: any) => s.id)) : null;

          if (sData.slots) {
            Object.entries(sData.slots).forEach(([slotId, slotObj]: [string, any]) => {
              // If slotDefs is defined for this class schedule, SKIP any slotId not in slotDefs!
              if (validSlotIds && !validSlotIds.has(slotId)) return;

              if (slotObj && slotObj.teacher) {
                const isMatch = isTeacherAssignedToSlot(slotObj.teacher, user, slotObj.substituteTeacher, slotObj.teacherId);
                if (isMatch) {
                  const slotKey = `${canonClass}__${slotId}__${(slotObj.subject || "").toLowerCase()}`;
                  if (seenSlotKeys.has(slotKey)) return;
                  seenSlotKeys.add(slotKey);

                  const details = getSlotDetails(slotId, rawClass, todayWIBName, sData.slotDefs);
                  const { start, end } = parseTimeRange(details.time);

                  const isLive = currentMinutes >= start && currentMinutes <= end && start !== -1;
                  const isFin = currentMinutes > end && end !== -1;

                  todaySlotsList.push({
                    slotId,
                    slotName: details.name,
                    timeStr: details.time,
                    subject: slotObj.subject || "Mata Pelajaran KBM",
                    className: rawClass,
                    canonicalClass: canonClass,
                    category: cat,
                    isLiveNow: isLive,
                    isFinished: isFin,
                    hasJournal: false,
                    journalData: undefined,
                  });
                }
              }
            });
          }
        });

        // Strictly match today's scheduled slots against submitted journals 1-to-1
        const myJournalsToday = myJournals.filter((j: any) => j.date === todayWIBDateStr);
        const { filledSlots } = matchSlotsToJournals(todaySlotsList, myJournalsToday);

        todaySlotsList.forEach((slot, idx) => {
          if (filledSlots.has(idx)) {
            slot.hasJournal = true;
            slot.journalData = filledSlots.get(idx);
          }
        });
      }

      todaySlotsList.sort(compareScheduleSlots);
      setTodaySchedule(todaySlotsList);

      // 5. Process Assignments & Submissions (Accurate multi-identifier targeted matching)
      const rawAssigns = snapAssign.docs.map((d) => ({ id: d.id, ...d.data() }));
      const myAssigns = rawAssigns.filter((a: any) => {
        const aNorm = normalizeTeacherName(a.teacherName || "");
        return aNorm === canonicalTeacher || a.teacherId === user.id;
      });

      const targetQueryIds = Array.from(
        new Set(myAssigns.flatMap((a: any) => [a.id, a.quizId].filter(Boolean) as string[]))
      );

      let answersList: any[] = [];
      if (targetQueryIds.length > 0) {
        const chunks: string[][] = [];
        for (let i = 0; i < targetQueryIds.length; i += 30) {
          chunks.push(targetQueryIds.slice(i, i + 30));
        }
        const [assignSnaps, quizSnaps] = await Promise.all([
          Promise.all(
            chunks.map((chunk) =>
              getDocs(query(collection(db, "student_answers"), where("assignmentId", "in", chunk)))
            )
          ),
          Promise.all(
            chunks.map((chunk) =>
              getDocs(query(collection(db, "student_answers"), where("quizId", "in", chunk)))
            )
          ),
        ]);
        const ansById = new Map<string, any>();
        [...assignSnaps, ...quizSnaps]
          .flatMap((s) => s.docs)
          .forEach((d) => {
            ansById.set(d.id, { id: d.id, ...d.data() });
          });
        answersList = Array.from(ansById.values());
      }
      setAllAnswers(answersList);

      const statsMap: Record<
        string,
        { count: number; avgScore: number; targetCount: number }
      > = {};

      myAssigns.forEach((a: any) => {
        const subs = answersList.filter((ans: any) =>
          ans.assignmentId === a.id ||
          (a.quizId && ans.quizId === a.quizId) ||
          (ans.assignmentId && a.quizId && ans.assignmentId === a.quizId) ||
          (ans.quizTitle && (a.title === ans.quizTitle || a.quizTitle === ans.quizTitle))
        );
        const avg =
          subs.length > 0
            ? Math.round(subs.reduce((acc, curr: any) => acc + (Number(curr.score) || 0), 0) / subs.length)
            : 0;

        const targetCanon = normalizeClassName(a.targetClass || "");
        const targetStudents = studentsList.filter(
          (s: any) => normalizeClassName(s.className || "") === targetCanon
        ).length;

        statsMap[a.id] = {
          count: subs.length,
          avgScore: avg,
          targetCount: targetStudents || 0,
        };
      });

      setAssignments(myAssigns);
      setSubmissionStats(statsMap);

      // 6. Process Mutabaah Tahfidz
      const allMutabaah = snapMutabaah.docs.map((d) => ({ id: d.id, ...d.data() }));
      const myMutabaah = allMutabaah.filter((m: any) => {
        const mNorm = normalizeTeacherName(m.teacherName || "");
        return (
          mNorm === canonicalTeacher ||
          m.teacherId === user.id ||
          canonicalTeacher.toLowerCase().includes("nur udin") ||
          canonicalTeacher.toLowerCase().includes("tahfidz")
        );
      });

      setMyAllMutabaah(myMutabaah);
      setTotalMutabaahCount(myMutabaah.length);
      setRecentMutabaah(myMutabaah.slice(0, 5));

      // 7. Process Kaldik Events
      const allEventsList: KaldikItem[] = [];

      snapKaldik.forEach((d) => {
        const data = d.data();
        const evItem: KaldikItem = {
          id: d.id,
          title: data.title,
          startDate: data.startDate,
          endDate: data.endDate || data.startDate,
          type: data.type || "kegiatan",
          description: data.notes || data.description || "",
          targetLevel: data.targetLevel || undefined,
          exemptJournal: typeof data.exemptJournal === "boolean" ? data.exemptJournal : undefined,
        };
        allEventsList.push(evItem);
      });
      allEventsList.sort((a, b) => a.startDate.localeCompare(b.startDate));
      setAllKaldikEvents(allEventsList);

      // 8. Process Syllabi for Journal Integration
      try {
        const snapSyllabi = await getDocs(query(collection(db, "syllabi"), limit(100)));
        const syllList = snapSyllabi.docs.map((d) => ({ id: d.id, ...d.data() } as Syllabus));
        setAllSyllabi(syllList.length > 0 ? syllList : DEFAULT_SEED_SYLLABI);
      } catch (sErr) {
        setAllSyllabi(DEFAULT_SEED_SYLLABI);
      }
    } catch (err) {
      console.error("Gagal memuat data dashboard guru:", err);
      toast.error("Gagal memuat sebagian data dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  // Handle Fast Attendance Check-in
  const handleFastAttendance = async () => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setMarkingAttendance(true);
      const nowWIB = getWIBDate();
      const timeFormatted = `${String(nowWIB.getHours()).padStart(2, "0")}.${String(
        nowWIB.getMinutes()
      ).padStart(2, "0")} WIB`;

      const isSDTeacher =
        (user as any)?.category === "SD" ||
        (user as any)?.isWaliKelas ||
        user.role === "wali_kelas" ||
        canonicalTeacher.toLowerCase().includes("maryam") ||
        todaySchedule.some((s) => s.category === "SD");

      const defaultSessionName =
        todaySchedule[0]?.slotName ||
        (isSDTeacher
          ? "Sesi Mengajar & Wali Kelas SD"
          : todayWIBName === "Ahad" || todayWIBName === "Minggu"
          ? "Agenda Akhir Pekan / Dauroh"
          : "Sesi Pagi (SMA)");

      const attData = {
        teacherId: user.id,
        teacherName: user.name || canonicalTeacher,
        date: todayWIBDateStr,
        time: timeFormatted,
        status: "hadir",
        session: defaultSessionName,
        type: isSDTeacher ? "SD" : ((user as any)?.category || "SMA"),
        timestamp: Date.now(),
        updatedAt: Date.now(),
      };

      await addDoc(collection(db, "teacher_attendance"), attData);

      setHasAttendedToday(true);
      setAttendanceTime(timeFormatted);
      setTeacherAttendanceRecords((prev) => [
        { date: todayWIBDateStr, status: "hadir", time: timeFormatted },
        ...prev.filter((r) => r.date !== todayWIBDateStr),
      ]);
      toast.success("Alhamdulillah, presensi mengajar berhasil dicatat!");
    } catch (err) {
      console.error("Gagal melakukan presensi:", err);
      toast.error("Gagal mencatat presensi");
    } finally {
      setMarkingAttendance(false);
    }
  };

  const [copiedWaId, setCopiedWaId] = useState<string | null>(null);

  const copyJournalSummary = (j: {
    id?: string;
    date?: string;
    timestamp?: string;
    className?: string;
    subject?: string;
    chapter?: string;
    topic?: string;
    pageOrAyah?: string;
    attendanceCount?: string | number;
    notes?: string;
    durationStr?: string;
    teacherName?: string;
    mediaUrl?: string;
    mediaLinks?: Array<{ label: string; url: string; mediaType?: string }>;
    mediaType?: string;
  }) => {
    const links = normalizeMediaLinks(j);
    const mediaText =
      links.length > 1
        ? links
            .map(
              (m, idx) =>
                `🎥 *Rekaman (${m.label || `Bagian ${idx + 1}`}):* ${getShortRecordingUrl(
                  j.id,
                  idx + 1,
                  links.length,
                  m.url
                )}`
            )
            .join("\n") +
          "\n" +
          (j.durationStr ? `⏱️ *Durasi:* ${j.durationStr}\n` : "")
        : links.length === 1
        ? `🎥 *Rekaman Kajian:* ${getShortRecordingUrl(j.id, 1, 1, links[0].url)}\n${
            j.durationStr ? `⏱️ *Durasi:* ${j.durationStr}\n` : ""
          }`
        : "";

    const text =
      `📋 *LAPORAN JURNAL KBM - SAHIL*\n` +
      `📅 *Tanggal:* ${formatIndonesianDate(j.date || j.timestamp || "")}\n` +
      `🏫 *Kelas:* ${j.className || "-"}\n` +
      `📖 *Mata Pelajaran:* ${j.subject || "-"}\n` +
      `🎯 *Materi / Pembahasan:* ${j.chapter || j.topic || "-"}\n` +
      `📄 *Halaman / Ayat:* ${j.pageOrAyah || "-"}\n` +
      `👥 *Kehadiran:* ${j.attendanceCount ? j.attendanceCount + " Siswa Hadir" : "-"}\n` +
      `📝 *Catatan:* ${j.notes || "-"}\n` +
      mediaText +
      `👨‍🏫 *Pengampu:* ${j.teacherName || user?.name || "Ustadz Pengampu"}`;

    navigator.clipboard.writeText(text);
    setCopiedWaId(j.id || "journal");
    toast.success("Ringkasan jurnal + shortlink rekaman disalin ke clipboard!", "Pesan WA Siap Kirim");
    setTimeout(() => setCopiedWaId(null), 2500);
  };

  const copyAssignmentReminder = (a: {
    id?: string;
    category?: string;
    title?: string;
    quizTitle?: string;
    targetClass?: string;
    subject?: string;
    temaPembahasan?: string;
    deadline?: string;
    status?: string;
  }) => {
    const isExam =
      (a.category || "").toLowerCase().includes("ujian") ||
      (a.title || a.quizTitle || "").toLowerCase().includes("ujian");
    const labelType = isExam ? "UJIAN" : "TUGAS";
    const studentUrl = getShortAssignmentUrl(a.id);
    const statusText = a.status === "ditutup" ? "Ditutup" : "Sedang Dibuka / Aktif";
    const titleStr = a.title || a.quizTitle || "Tugas Belajar";

    let text =
      `📢 *PENGUMUMAN ${labelType} - PORTAL SAHIL*\n\n` +
      `Bismillah,\n` +
      `Diberitahukan kepada santriwan/santriwati kelas *${a.targetClass || "Semua Kelas"}*:\n\n` +
      `📌 *${labelType}:* ${titleStr}\n` +
      `🏫 *Kelas:* ${a.targetClass || "Semua Kelas"}\n`;

    if (a.subject) {
      text += `📖 *Mata Pelajaran:* ${a.subject}\n`;
    }

    if (a.temaPembahasan && a.temaPembahasan !== titleStr) {
      text += `🎯 *Tema:* ${a.temaPembahasan}\n`;
    }

    if (a.deadline) {
      text += `⏳ *Batas Waktu:* ${formatIndonesianDate(a.deadline)}\n`;
    }

    text +=
      `🔒 *Status:* ${statusText}\n\n` +
      `Silakan login dan kerjakan melalui tautan berikut:\n` +
      `🔗 ${studentUrl}\n\n` +
      `_Baarakallahu fiikum. Kerjakan dengan jujur dan sungguh-sungguh._`;

    navigator.clipboard.writeText(text);
    setCopiedWaId(a.id || "assignment");
    toast.success(`Format pengumuman ${labelType.toLowerCase()} berhasil disalin ke clipboard!`, "Pesan WA Siap Kirim");
    setTimeout(() => setCopiedWaId(null), 2500);
  };

  const handleToggleAssignmentStatus = async (assignmentId: string, currentStatus?: string) => {
    const db = getDb();
    if (!db) return;
    const newStatus = currentStatus === "ditutup" ? "aktif" : "ditutup";
    try {
      await updateDoc(doc(db, "assignments", assignmentId), { status: newStatus });
      toast.success(
        newStatus === "ditutup"
          ? "Pengerjaan tugas berhasil ditutup."
          : "Pengerjaan tugas berhasil dibuka kembali."
      );
      if (selectedAssignmentDetail && selectedAssignmentDetail.id === assignmentId) {
        setSelectedAssignmentDetail({ ...selectedAssignmentDetail, status: newStatus });
      }
      fetchDashboardData();
    } catch (err) {
      console.error("Gagal mengubah status tugas:", err);
      toast.error("Gagal mengubah status pengerjaan tugas.");
    }
  };

  // Open Quick Journal Modal prefilled with slot info
  const handleOpenJournalForSlot = (slot: TodaySlotItem) => {
    const normClass = normalizeClassName(slot.className);
    const clsId = getClassId(normClass);
    const autoMatch = findMatchingSyllabus(allSyllabi, slot.className, clsId, slot.subject);
    setJournalFormData({
      id: "",
      category: slot.category,
      className: slot.className,
      classId: clsId,
      slotId: slot.slotId,
      subject: slot.subject,
      topic: "",
      notes: "",
      date: todayWIBDateStr,
      syllabusId: autoMatch ? autoMatch.id : "",
      meetingNo: undefined,
      mediaUrl: "",
      mediaLinks: [{ label: "Sesi Utama", url: "" }],
      durationStr: "",
      mediaType: "youtube",
    });
    setIsJournalModalOpen(true);
  };

  // Open Quick Journal Modal for a specific missed session from reminder widget
  const handleOpenJournalForMissingSession = (session: {
    className: string;
    category: string;
    slotId: string;
    subject: string;
    date: string;
  }) => {
    const normClass = normalizeClassName(session.className);
    const clsId = getClassId(normClass);
    const autoMatch = findMatchingSyllabus(allSyllabi, session.className, clsId, session.subject);
    setJournalFormData({
      id: "",
      category: session.category,
      className: session.className,
      classId: clsId,
      slotId: session.slotId,
      subject: session.subject,
      topic: "",
      notes: "",
      date: session.date,
      syllabusId: autoMatch ? autoMatch.id : "",
      meetingNo: undefined,
      mediaUrl: "",
      mediaLinks: [{ label: "Sesi Utama", url: "" }],
      durationStr: "",
      mediaType: "youtube",
    });
    setIsJournalModalOpen(true);
  };

  // Submit Quick Journal (Create or Edit)
  const handleSubmitJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    const topicVal = (journalFormData.topic || "").trim();
    if (!topicVal) {
      toast.warning("Harap isi topik pembahasan KBM");
      return;
    }
    const db = getDb();
    if (!db || !user) return;

    try {
      setSubmittingJournal(true);
      const normClass = normalizeClassName(journalFormData.className || "SMA Kelas 1");
      const classIdVal = journalFormData.classId || getClassId(normClass);
      const teacherNameVal = normalizeTeacherName(user.name || "");
      const catVal = journalFormData.category || getCategoryFromClassName(normClass);
      const subVal = journalFormData.subject || MATA_PELAJARAN[0];

      // Normalize multi-part mediaLinks + backward-compatible primary mediaUrl
      const rawLinks =
        Array.isArray(journalFormData.mediaLinks) && journalFormData.mediaLinks.length > 0
          ? journalFormData.mediaLinks
          : [{ label: "Sesi Utama", url: journalFormData.mediaUrl || "" }];

      const cleanedLinks = rawLinks
        .map((item, idx) => {
          const cleanUrl = (item.url || "").trim();
          const detected = getEmbedMediaInfo(cleanUrl);
          return {
            label:
              (item.label || "").trim() ||
              (rawLinks.length > 1 ? `Bagian ${idx + 1}` : "Sesi Utama"),
            url: cleanUrl,
            mediaType: detected.type !== "none" ? detected.type : "youtube",
          };
        })
        .filter((item) => item.url.length > 0);

      const primaryUrl =
        cleanedLinks.length > 0
          ? cleanedLinks[0].url
          : (journalFormData.mediaUrl || "").trim();
      const primaryMediaType =
        getEmbedMediaInfo(primaryUrl).type !== "none"
          ? getEmbedMediaInfo(primaryUrl).type
          : "youtube";

      let savedDocId = journalFormData.id;
      if (journalFormData.id) {
        // Update existing
        const ref = doc(db, "daily_progress", journalFormData.id);
        await updateDoc(ref, {
          category: catVal,
          className: normClass,
          classId: classIdVal,
          subject: subVal,
          slotId: journalFormData.slotId || "",
          topic: topicVal,
          chapter: topicVal,
          pageOrAyah: (journalFormData.pageOrAyah || "").trim(),
          attendanceCount: parseInt(journalFormData.attendanceCount as any) || 0,
          notes: (journalFormData.notes || "").trim(),
          obstacle: (journalFormData.obstacle || "").trim(),
          solution: (journalFormData.solution || "").trim(),
          date: journalFormData.date || todayWIBDateStr,
          syllabusId: currentActiveSyllabus ? currentActiveSyllabus.id : "",
          meetingNo: currentActiveSyllabus && journalFormData.meetingNo !== undefined ? journalFormData.meetingNo : null,
          mediaUrl: primaryUrl,
          mediaLinks: cleanedLinks,
          durationStr: (journalFormData.durationStr || "").trim(),
          mediaType: primaryMediaType,
          updatedAt: Date.now(),
          timestamp: selectedJurnalDetail?.timestamp || Date.now(),
        });
      } else {
        // Create new
        const docData = {
          teacherId: user.id,
          teacherName: teacherNameVal,
          category: catVal,
          className: normClass,
          classId: classIdVal,
          slotId: journalFormData.slotId || "",
          subject: subVal,
          topic: topicVal,
          chapter: topicVal,
          pageOrAyah: (journalFormData.pageOrAyah || "").trim(),
          attendanceCount: parseInt(journalFormData.attendanceCount as any) || 0,
          notes: (journalFormData.notes || "").trim(),
          obstacle: (journalFormData.obstacle || "").trim(),
          solution: (journalFormData.solution || "").trim(),
          date: journalFormData.date || todayWIBDateStr,
          syllabusId: currentActiveSyllabus ? currentActiveSyllabus.id : "",
          meetingNo: currentActiveSyllabus && journalFormData.meetingNo !== undefined ? journalFormData.meetingNo : null,
          mediaUrl: primaryUrl,
          mediaLinks: cleanedLinks,
          durationStr: (journalFormData.durationStr || "").trim(),
          mediaType: primaryMediaType,
          timestamp: Date.now(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        const newDocRef = await addDoc(collection(db, "daily_progress"), docData);
        savedDocId = newDocRef.id;
      }

      if (isMtiOrMarwahClass(normClass) && mtiAttendanceRecords.length > 0) {
        const mtiAttRes = await saveMtiTeacherAttendanceAction({
          className: normClass,
          date: journalFormData.date || todayWIBDateStr,
          subject: subVal,
          viaJournal: true,
          records: mtiAttendanceRecords,
        });
        if (mtiAttRes.success) {
          toast.success(
            `Absensi fisik ${normClass} (${mtiAttRes.savedCount} santri) ikut tersimpan & tertriangulasi.`
          );
        } else {
          toast.warning(
            mtiAttRes.error || "Jurnal tersimpan, namun absensi fisik santri MTI gagal disinkronkan."
          );
        }
      }

      copyJournalSummary({
        id: savedDocId,
        date: journalFormData.date || todayWIBDateStr,
        className: normClass,
        subject: subVal,
        chapter: topicVal,
        topic: topicVal,
        pageOrAyah: (journalFormData.pageOrAyah || "").trim(),
        attendanceCount: parseInt(journalFormData.attendanceCount as any) || 0,
        notes: (journalFormData.notes || "").trim(),
        durationStr: (journalFormData.durationStr || "").trim(),
        teacherName: teacherNameVal,
        mediaUrl: primaryUrl,
        mediaLinks: cleanedLinks,
        mediaType: primaryMediaType,
      });

      setIsJournalModalOpen(false);
      setSelectedJurnalDetail(null);
      setMtiAttendanceRecords([]);
      fetchDashboardData();
    } catch (err) {
      console.error("Gagal menyimpan jurnal:", err);
      toast.error("Gagal menyimpan jurnal KBM");
    } finally {
      setSubmittingJournal(false);
    }
  };

  // Delete Journal
  const handleDeleteJournal = async (id: string) => {
    if (!confirm("Apakah antum yakin ingin menghapus arsip jurnal KBM ini?")) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "daily_progress", id));
      toast.success("Jurnal KBM berhasil dihapus");
      setSelectedJurnalDetail(null);
      fetchDashboardData();
    } catch (err) {
      console.error("Gagal menghapus jurnal:", err);
      toast.error("Gagal menghapus jurnal");
    }
  };

  // Submit Quick Mutabaah Tahfidz (Create or Edit)
  const handleSubmitMutabaah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mutabaahFormData.studentId || !mutabaahFormData.suratAyat.trim()) {
      toast.warning("Harap pilih siswa dan tulis surat/ayat yang disetor");
      return;
    }
    const db = getDb();
    if (!db || !user) return;

    try {
      setSubmittingMutabaah(true);
      if (mutabaahFormData.id) {
        // Edit
        const ref = doc(db, "mutabaah_tahfizh", mutabaahFormData.id);
        await updateDoc(ref, {
          category: mutabaahFormData.category,
          className: mutabaahFormData.className,
          semester: Number(mutabaahFormData.semester) || 1,
          pekan: Number(mutabaahFormData.pekan) || 1,
          suratAyat: mutabaahFormData.suratAyat.trim(),
          predikat: mutabaahFormData.predikat,
          date: mutabaahFormData.date,
          updatedAt: Date.now(),
        });
        toast.success("Perubahan setoran tahfidz berhasil disimpan!");
      } else {
        // Create new
        const docData = {
          teacherId: user.id,
          teacherName: user.name || canonicalTeacher,
          studentId: mutabaahFormData.studentId,
          studentName: mutabaahFormData.studentName,
          category: mutabaahFormData.category,
          className: mutabaahFormData.className,
          semester: Number(mutabaahFormData.semester) || 1,
          pekan: Number(mutabaahFormData.pekan) || 1,
          suratAyat: mutabaahFormData.suratAyat.trim(),
          predikat: mutabaahFormData.predikat,
          date: mutabaahFormData.date,
          timestamp: Date.now(),
        };
        await addDoc(collection(db, "mutabaah_tahfizh"), docData);
        toast.success("Setoran Tahfidz siswa berhasil dicatat!");
      }
      setIsMutabaahModalOpen(false);
      setSelectedMutabaahDetail(null);
      fetchDashboardData();
    } catch (err) {
      console.error("Gagal menyimpan setoran mutabaah:", err);
      toast.error("Gagal mencatat mutabaah tahfidz");
    } finally {
      setSubmittingMutabaah(false);
    }
  };

  // Delete Mutabaah Record
  const handleDeleteMutabaah = async (id: string) => {
    if (!confirm("Apakah antum yakin ingin menghapus data setoran tahfidz siswa ini?")) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "mutabaah_tahfizh", id));
      toast.success("Setoran mutabaah berhasil dihapus");
      setSelectedMutabaahDetail(null);
      fetchDashboardData();
    } catch (err) {
      console.error("Gagal menghapus mutabaah:", err);
      toast.error("Gagal menghapus mutabaah");
    }
  };

  interface UnfilledReminderSession {
    id: string;
    date: string;
    dayName: string;
    formattedDate: string;
    className: string;
    canonicalClass: string;
    category: string;
    subject: string;
    timeSlot: string;
    slotId: string;
    rawClass: string;
  }

  // Ringkasan sesi jurnal bulan berjalan (digunakan oleh KPI Jurnal KBM)
  const unfilledReminderData = useMemo(() => {
    const now = getWIBDate();
    const DAY_NAMES = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const targetDays: { dateStr: string; dayName: string }[] = [];
    const monthNames = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const periodLabel = `Bulan ${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    for (let d = 1; d <= now.getDate(); d++) {
      const dateObj = new Date(now.getFullYear(), now.getMonth(), d, 12, 0, 0);
      const dayName = DAY_NAMES[dateObj.getDay()];
      const dStr = getWIBDateString(dateObj);
      if (dayName !== "Ahad" && dayName !== "Sabtu" && !isDateJournalExempt(dStr)) {
        targetDays.push({ dateStr: dStr, dayName });
      }
    }

    const missingSessions: UnfilledReminderSession[] = [];
    let totalScheduled = 0;
    let totalFilled = 0;

    targetDays.forEach(({ dateStr, dayName }) => {
      const journalsOnDate = myAllJournals.filter((j: any) => j.date === dateStr);
      const targetDay = dayName.replace(/['`]/g, "").toLowerCase();

      const scheduledSlotsOnDate: (MatchableSlotItem & {
        canonicalClass: string;
        rawClass: string;
        category: string;
        timeSlot: string;
        dayName: string;
        date: string;
        formattedDate: string;
      })[] = [];

      allSchedules.forEach((sched) => {
        const schedDay = (sched.hari || sched.day || "").replace(/['`]/g, "").toLowerCase();
        const docId = (sched.id || "").toLowerCase();

        if (schedDay === targetDay || docId.includes(targetDay)) {
          const rawClass = sched.angkatan || sched.className || sched.class || sched.id?.split("_")[0] || "Umum";
          const canonClass = normalizeClassName(rawClass);
          if (isDateJournalExempt(dateStr, canonClass)) return;

          let cat = "SMA";
          if (canonClass.includes("MTI")) cat = "MTI";
          else if (canonClass.includes("Marwah")) cat = "Marwah";
          else if (canonClass.includes("SD")) cat = "SD";
          else if (canonClass.includes("TK")) cat = "TK";

          const hasSlotDefs = Array.isArray(sched.slotDefs) && sched.slotDefs.length > 0;
          const validSlotIds = hasSlotDefs ? new Set(sched.slotDefs.map((s: any) => s.id)) : null;

          if (sched.slots && typeof sched.slots === "object") {
            Object.entries(sched.slots).forEach(([slotId, slotObj]: [string, any]) => {
              if (validSlotIds && !validSlotIds.has(slotId)) return;
              if (!slotObj || typeof slotObj !== "object") return;
              const rawTeacher = slotObj.teacher || "";
              const subject = slotObj.subject || "";

              if (
                !rawTeacher ||
                rawTeacher === "-" ||
                rawTeacher.toLowerCase() === "kosong" ||
                rawTeacher.toLowerCase() === "null" ||
                subject.toLowerCase().includes("istirahat") ||
                subject.toLowerCase().includes("pulang")
              ) {
                return;
              }

              const teacherNorm = normalizeTeacherName(rawTeacher);
              const substituteNorm = slotObj.substituteTeacher ? normalizeTeacherName(slotObj.substituteTeacher) : "";
              const rawTeacherLower = rawTeacher.toLowerCase();
              const userRawLower = (user?.name || "").toLowerCase();
              const canonicalClean = canonicalTeacher.toLowerCase().replace(/^(ust\.|ustadz|ustadzah|coach|pak)\s+/i, "").trim();

              const isTeacherMatch = isTeacherAssignedToSlot(rawTeacher, user, slotObj.substituteTeacher, slotObj.teacherId);

              if (isTeacherMatch) {
                const details = getSlotDetails(slotId, rawClass, dayName, sched.slotDefs);
                scheduledSlotsOnDate.push({
                  slotId,
                  slotKey: slotId,
                  className: rawClass,
                  canonicalClass: canonClass,
                  rawClassName: rawClass,
                  rawClass,
                  category: cat,
                  subject: slotObj.subject || "Mata Pelajaran KBM",
                  timeSlot: details.time || slotId,
                  dayName,
                  date: dateStr,
                  formattedDate: formatIndonesianDate(dateStr),
                });
              }
            });
          }
        }
      });

      totalScheduled += scheduledSlotsOnDate.length;

      // Deterministic 1-to-1 matching using centralized algorithm
      const { filledSlots } = matchSlotsToJournals(scheduledSlotsOnDate, journalsOnDate);
      totalFilled += filledSlots.size;

      scheduledSlotsOnDate.forEach((slot, idx) => {
        if (!filledSlots.has(idx)) {
          missingSessions.push({
            id: `${slot.date}_${slot.slotId}_${slot.canonicalClass}_${slot.subject}`,
            date: slot.date,
            dayName: slot.dayName,
            formattedDate: slot.formattedDate,
            className: slot.rawClass || slot.canonicalClass,
            canonicalClass: slot.canonicalClass,
            category: slot.category,
            subject: slot.subject || "Mata Pelajaran KBM",
            timeSlot: slot.timeSlot,
            slotId: slot.slotId || "",
            rawClass: slot.rawClass,
          });
        }
      });
    });

    const complianceRate = totalScheduled > 0 ? Math.round((totalFilled / totalScheduled) * 100) : 100;

    return {
      periodLabel,
      totalScheduled,
      totalFilled,
      missingCount: missingSessions.length,
      missingSessions,
      complianceRate,
    };
  }, [allSchedules, myAllJournals, canonicalTeacher, user, allKaldikEvents]);

  // Helper detect currently live slot (disabled on holiday)
  const currentLiveSlot = useMemo(() => {
    if (todayHoliday) return null;
    return todaySchedule.find((s) => s.isLiveNow) || null;
  }, [todaySchedule, todayHoliday]);

  // Students in selected mutabaah class
  const classStudents = useMemo(() => {
    const normClass = normalizeClassName(mutabaahFormData.className);
    const clsId = getClassId(mutabaahFormData.className);
    return allStudents.filter(
      (s) =>
        normalizeClassName(s.className || "") === normClass ||
        (clsId && s.classId === clsId) ||
        (mutabaahFormData.className.startsWith("SD") && (s.category === "SD" || s.className?.includes("SD")))
    );
  }, [allStudents, mutabaahFormData.className]);

  // Find matching syllabus for the currently opened Quick Journal form
  const syllabiForCurrentClass = useMemo(() => {
    if (!journalFormData.className) return [];
    const normClass = normalizeClassName(journalFormData.className);
    return allSyllabi.filter((s) => {
      const sNorm = normalizeClassName(s.className || "");
      return sNorm === normClass || (journalFormData.classId && s.classId === journalFormData.classId);
    });
  }, [allSyllabi, journalFormData.className, journalFormData.classId]);

  const autoMatchedSyllabus = useMemo(() => {
    return findMatchingSyllabus(
      allSyllabi,
      journalFormData.className,
      journalFormData.classId,
      journalFormData.subject
    );
  }, [allSyllabi, journalFormData.className, journalFormData.classId, journalFormData.subject]);

  const currentActiveSyllabus = useMemo(() => {
    if (journalFormData.syllabusId === "none") return null;
    if (journalFormData.syllabusId) {
      const found = syllabiForCurrentClass.find((s) => s.id === journalFormData.syllabusId);
      if (found) return found;
    }
    return autoMatchedSyllabus;
  }, [journalFormData.syllabusId, syllabiForCurrentClass, autoMatchedSyllabus]);

  const matchingSyllabus = currentActiveSyllabus;

  // Kasyfu Syubhat Shortcut Logic
  const isKasyfuSyubhatSubject = useMemo(() => {
    const sub = (journalFormData.subject || "").toLowerCase();
    return sub.includes("kasyfu") || sub.includes("syubhat") || sub.includes("aqidah 04");
  }, [journalFormData.subject]);

  const coveredKasyfuMeetings = useMemo(() => {
    const set = new Set<number>();
    myAllJournals.forEach((j: any) => {
      const sub = (j.subject || "").toLowerCase();
      if ((sub.includes("kasyfu") || sub.includes("syubhat")) && typeof j.meetingNo === "number") {
        set.add(j.meetingNo);
      }
    });
    return set;
  }, [myAllJournals]);

  const coveredActiveSyllabusMeetings = useMemo(() => {
    const set = new Set<number>();
    if (!currentActiveSyllabus) return set;
    myAllJournals.forEach((j: any) => {
      if (j.syllabusId === currentActiveSyllabus.id && typeof j.meetingNo === "number") {
        set.add(j.meetingNo);
      }
    });
    return set;
  }, [myAllJournals, currentActiveSyllabus]);

  const handleSelectKasyfuTopic = (topic: SyllabusTopic) => {
    setJournalFormData((prev) => {
      const sub = (prev.subject || "").toLowerCase();
      const updatedSubject =
        sub.includes("kasyfu") || sub.includes("syubhat")
          ? prev.subject
          : "Aqidah 04 / Kasyfu Syubhat";

      return {
        ...prev,
        subject: updatedSubject,
        topic: `Pertemuan ${topic.meetingNo}: ${topic.title}`,
        chapter: `Pertemuan ${topic.meetingNo}: ${topic.title}`,
        pageOrAyah: topic.referencePage || prev.pageOrAyah,
        notes: topic.description
          ? `${topic.description}${topic.subTopics?.length ? "\n\nSub-pembahasan:\n" + topic.subTopics.map((st) => "• " + st).join("\n") : ""}`
          : topic.subTopics?.join(", ") || prev.notes || "",
        meetingNo: topic.meetingNo,
        syllabusId:
          prev.syllabusId && prev.syllabusId !== "none"
            ? prev.syllabusId
            : "syllabus_mti_1_aqidah_kasyfu_syubhat",
      };
    });
    toast.success(`Topik Pertemuan ${topic.meetingNo} Kasyfu Syubhat berhasil dimuat!`);
  };

  // Assignment submissions computed detail for modal
  const selectedAssignmentSubmissions = useMemo(() => {
    if (!selectedAssignmentDetail) return [];
    const subs = allAnswers.filter(
      (ans) =>
        ans.assignmentId === selectedAssignmentDetail.id ||
        (selectedAssignmentDetail.quizId && ans.quizId === selectedAssignmentDetail.quizId) ||
        (ans.assignmentId && selectedAssignmentDetail.quizId && ans.assignmentId === selectedAssignmentDetail.quizId) ||
        (ans.quizTitle && (selectedAssignmentDetail.title === ans.quizTitle || selectedAssignmentDetail.quizTitle === ans.quizTitle))
    );
    const targetCanon = normalizeClassName(selectedAssignmentDetail.targetClass || "");
    const classMembers = allStudents.filter(
      (s) => normalizeClassName(s.className || "") === targetCanon
    );

    return classMembers.map((st) => {
      const sub = subs.find((ans) => ans.studentId === st.id);
      return {
        studentId: st.id,
        studentName: st.name,
        hasSubmitted: !!sub,
        score: sub ? sub.score : null,
        submittedAt: sub ? (sub.timestamp || sub.submittedAt) : null,
      };
    });
  }, [selectedAssignmentDetail, allAnswers, allStudents]);

  const renderRecordingLinksEditor = () => {
    const links =
      Array.isArray(journalFormData.mediaLinks) && journalFormData.mediaLinks.length > 0
        ? journalFormData.mediaLinks
        : [{ label: "Sesi Utama", url: journalFormData.mediaUrl || "" }];

    const presetLabels = [
      "Bagian 1 (Ba'da Maghrib)",
      "Bagian 2 (Ba'da Isya)",
      "Bagian 3 (Tanya Jawab)",
    ];

    const handleAddLinkRow = () => {
      const nextIdx = links.length;
      const updatedFirst =
        links.length === 1 && (!links[0].label || links[0].label === "Sesi Utama")
          ? [{ ...links[0], label: "Bagian 1 (Ba'da Maghrib)" }]
          : [...links];
      const defaultLabel = presetLabels[nextIdx] || `Bagian ${nextIdx + 1}`;
      const nextLinks = [...updatedFirst, { label: defaultLabel, url: "" }];
      setJournalFormData((prev) => ({
        ...prev,
        mediaLinks: nextLinks,
        mediaUrl: nextLinks[0]?.url || "",
      }));
    };

    const handleUpdateLinkRow = (idx: number, field: "label" | "url", val: string) => {
      const nextLinks = links.map((item, i) => (i === idx ? { ...item, [field]: val } : item));
      setJournalFormData((prev) => ({
        ...prev,
        mediaLinks: nextLinks,
        mediaUrl: nextLinks[0]?.url || "",
      }));
    };

    const handleRemoveLinkRow = (idx: number) => {
      if (links.length <= 1) {
        setJournalFormData((prev) => ({
          ...prev,
          mediaLinks: [{ label: "Sesi Utama", url: "" }],
          mediaUrl: "",
        }));
        return;
      }
      const nextLinks = links.filter((_, i) => i !== idx);
      setJournalFormData((prev) => ({
        ...prev,
        mediaLinks: nextLinks,
        mediaUrl: nextLinks[0]?.url || "",
      }));
    };

    return (
      <div className="p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-m3-onSurface font-medium text-xs">
            <Radio className="w-4 h-4 text-m3-secondary shrink-0" strokeWidth={1.5} />
            <span>Rekaman pembelajaran online (Google Drive / YouTube)</span>
          </div>
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
            Mendukung multi-sesi
          </span>
        </div>

        <p className="text-xs text-m3-onSurfaceVariant leading-snug">
          Tempelkan tautan rekaman kajian. Jika sesi terpotong jeda sholat atau jaringan, klik{" "}
          <strong className="text-m3-onSurface">Tambah link sesi kedua</strong> untuk menambahkan bagian lanjutan.
        </p>

        <div className="space-y-2.5">
          {links.map((item, idx) => {
            const media = getEmbedMediaInfo(item.url);
            return (
              <div
                key={idx}
                className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
                      {links.length > 1 ? `Sesi ${idx + 1}` : "Tautan rekaman"}
                    </span>
                    {links.length > 1 && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {presetLabels.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleUpdateLinkRow(idx, "label", preset)}
                            className={`text-xs font-medium px-2 py-0.5 rounded cursor-pointer ${
                              item.label === preset
                                ? "bg-mti-navy text-white"
                                : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:text-m3-onSurface"
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {(links.length > 1 || item.url) && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLinkRow(idx)}
                      className="text-xs font-medium text-m3-error px-1.5 py-0.5 rounded hover:bg-m3-errorContainer cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{links.length > 1 ? "Hapus sesi" : "Bersihkan"}</span>
                    </button>
                  )}
                </div>

                <div className={`grid grid-cols-1 ${links.length > 1 ? "sm:grid-cols-3" : ""} gap-2`}>
                  {links.length > 1 && (
                    <div>
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Label bagian / sesi
                      </label>
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => handleUpdateLinkRow(idx, "label", e.target.value)}
                        placeholder={`Contoh: Bagian ${idx + 1} (Ba'da Isya)`}
                        className="w-full h-9 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                      />
                    </div>
                  )}
                  <div className={links.length > 1 ? "sm:col-span-2" : ""}>
                    {links.length > 1 && (
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Tautan Google Drive / YouTube (Sesi {idx + 1})
                      </label>
                    )}
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) => handleUpdateLinkRow(idx, "url", e.target.value)}
                      placeholder="https://drive.google.com/file/d/... atau https://youtube.com/watch?v=..."
                      className="w-full h-9 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    />
                  </div>
                </div>

                {item.url.trim() !== "" && (
                  media.isValid ? (
                    <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-m3-secondary font-medium truncate">
                        {media.type === "youtube" ? (
                          <Video className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                        ) : (
                          <Headphones className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                        )}
                        <span className="truncate">
                          Terdeteksi:{" "}
                          {media.type === "youtube"
                            ? "Video YouTube"
                            : media.type === "gdrive"
                            ? "Google Drive"
                            : "Audio / tautan"}
                        </span>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-0.5 text-xs font-medium text-m3-secondary bg-m3-secondaryContainer rounded-md hover:opacity-90 inline-flex items-center gap-1 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                        <span>Cek tautan</span>
                      </a>
                    </div>
                  ) : (
                    <p className="text-xs text-m3-tertiary font-medium flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      <span>Pastikan URL diawali https:// (Google Drive atau YouTube).</span>
                    </p>
                  )
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleAddLinkRow}
            className="h-9 px-3 bg-m3-surface hover:bg-m3-secondaryContainer/40 text-m3-secondary border border-dashed border-m3-outline rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>
              {links.length === 1
                ? "Tambah link sesi kedua"
                : `Tambah link sesi ke-${links.length + 1}`}
            </span>
          </button>

          <div className="flex items-center gap-2 sm:w-52">
            <span className="text-xs font-medium text-m3-onSurfaceVariant shrink-0">
              Total durasi:
            </span>
            <input
              type="text"
              value={journalFormData.durationStr || ""}
              onChange={(e) =>
                setJournalFormData({ ...journalFormData, durationStr: e.target.value })
              }
              placeholder="Contoh: 2 Sesi (75 Menit)"
              className="w-full h-9 px-2.5 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
            />
          </div>
        </div>
      </div>
    );
  };

  const teacherSchedulesByDay = useMemo<Record<string, GuruCalendarSlotInput[]>>(() => {
    const grouped: Record<string, GuruCalendarSlotInput[]> = {};
    if (!user || allSchedules.length === 0) return grouped;

    const seenByDayClass = new Set<string>();
    const seenSlotByDay = new Set<string>();

    allSchedules.forEach((sData: any) => {
      const rawHari = String(sData.hari || sData.day || "")
        .replace(/['`]/g, "")
        .trim()
        .toLowerCase();
      const matchedDay = HARI.find((h) => h.toLowerCase() === rawHari);
      if (!matchedDay) return;

      const rawClass = String(sData.angkatan || sData.className || "");
      const canonClass = normalizeClassName(rawClass);
      const classDayKey = `${matchedDay}__${canonClass}`;
      if (seenByDayClass.has(classDayKey)) return;
      seenByDayClass.add(classDayKey);

      let cat = "SMA";
      if (canonClass.includes("MTI")) cat = "MTI";
      else if (canonClass.includes("Marwah")) cat = "Marwah";
      else if (canonClass.includes("SD")) cat = "SD";
      else if (canonClass.includes("TK")) cat = "TK";

      const hasSlotDefs = Array.isArray(sData.slotDefs) && sData.slotDefs.length > 0;
      const validSlotIds = hasSlotDefs ? new Set(sData.slotDefs.map((s: any) => s.id)) : null;

      if (!sData.slots) return;
      Object.entries(sData.slots).forEach(([slotId, slotObj]: [string, any]) => {
        if (validSlotIds && !validSlotIds.has(slotId)) return;
        if (!slotObj || !slotObj.teacher) return;
        if (!isTeacherAssignedToSlot(slotObj.teacher, user, slotObj.substituteTeacher, slotObj.teacherId)) {
          return;
        }

        const slotKey = `${matchedDay}__${canonClass}__${slotId}__${String(slotObj.subject || "").toLowerCase()}`;
        if (seenSlotByDay.has(slotKey)) return;
        seenSlotByDay.add(slotKey);

        const details = getSlotDetails(slotId, rawClass, matchedDay, sData.slotDefs);
        if (!grouped[matchedDay]) grouped[matchedDay] = [];
        grouped[matchedDay].push({
          slotId,
          slotKey,
          slotName: details.name,
          timeStr: details.time,
          subject: String(slotObj.subject || "Mata Pelajaran KBM"),
          className: rawClass,
          canonicalClass: canonClass,
          category: cat,
        });
      });
    });

    Object.keys(grouped).forEach((dayKey) => {
      grouped[dayKey].sort(compareScheduleSlots);
    });
    return grouped;
  }, [allSchedules, user]);

  const handleOpenNewJournalForDate = (targetDate: string) => {
    setJournalFormData({
      id: "",
      category: "SMA",
      className: "SMA Kelas 1",
      classId: "SMA-1",
      slotId: "",
      subject: MATA_PELAJARAN[0],
      topic: "",
      notes: "",
      date: targetDate || todayWIBDateStr,
      syllabusId: "",
      meetingNo: undefined,
      mediaUrl: "",
      mediaLinks: [{ label: "Sesi Utama", url: "" }],
      durationStr: "",
      mediaType: "youtube",
    });
    setIsJournalModalOpen(true);
  };

  const handleOpenNewMutabaahForDate = (targetDate: string) => {
    setMutabaahFormData({
      id: "",
      category: "SMA",
      className: "SMA Kelas 1",
      studentId: "",
      studentName: "",
      semester: 1,
      pekan: 1,
      suratAyat: "",
      predikat: "Mumtaz",
      date: targetDate || todayWIBDateStr,
    });
    setIsMutabaahModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 p-8">
        <Loader2 className="w-8 h-8 text-m3-primary animate-spin mb-3" strokeWidth={1.5} />
        <p className="text-sm font-medium text-m3-onSurface">Memuat data KBM asatidzah</p>
        <span className="text-xs text-m3-onSurfaceVariant mt-1">Menyiapkan jadwal dan jurnal pengajaran</span>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-5">
      {/* ----------------------------------------------------------------- */}
      {/* 1. HEADER ASATIDZAH & LIVE CLOCK (Soft-UI Light Card)             */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 lg:p-7 text-m3-onSurface border border-m3-outline shadow-m3-1 flex flex-col justify-between">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center flex-wrap gap-2.5 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer">
                Portal asatidzah
              </span>
              <span className="text-xs font-medium text-m3-onSurfaceVariant">
                {todayWIBName}, {todayWIBDateStr}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-mti-navy dark:text-white">
              {canonicalTeacher}
            </h2>

            <p className="hidden sm:block text-xs sm:text-sm text-m3-onSurfaceVariant mt-1">
              Kelola jadwal KBM harian, jurnal pengajaran, tugas siswa, dan mutabaah tahfidz.
            </p>
          </div>

          {/* Desktop Clock & Attendance Card */}
          <div className="hidden md:flex bg-m3-surfaceLow rounded-2xl p-4 border border-m3-outline shrink-0 flex-col items-end justify-center text-right min-w-[205px]">
            <div className="flex items-center gap-2 text-mti-navy dark:text-[#ECC254] font-semibold text-sm mb-1.5 tabular-nums">
              <Clock className="w-4 h-4" strokeWidth={1.5} />
              <LiveWIBClock />
            </div>

            {todayHoliday ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface text-xs font-medium">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Libur: {todayHoliday.title.length > 20 ? todayHoliday.title.slice(0, 18) + "..." : todayHoliday.title}</span>
              </div>
            ) : hasAttendedToday ? (
              <button
                type="button"
                onClick={() => setIsPresensiDetailOpen(true)}
                className="flex items-center gap-1.5 h-9 px-3 bg-m3-surface hover:bg-white border border-m3-outline rounded-xl text-m3-onSurface text-xs font-medium cursor-pointer"
                title="Lihat status presensi hari ini"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-m3-secondary" strokeWidth={1.5} />
                <span>Hadir ({attendanceTime || "Hari Ini"})</span>
                <Info className="w-3.5 h-3.5 opacity-80" strokeWidth={1.5} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFastAttendance}
                disabled={markingAttendance}
                className="w-full mt-1 h-9 px-4 bg-[#006B36] hover:opacity-95 text-white font-medium text-xs rounded-xl shadow-[0_6px_14px_rgba(0,107,54,0.22)] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {markingAttendance ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                ) : (
                  <UserCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>Presensi masuk</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Clock & Attendance Strip */}
        <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-m3-outline/70 md:hidden">
          <div className="flex items-center gap-1.5 text-mti-navy dark:text-[#ECC254] font-semibold text-xs bg-m3-surfaceLow px-2.5 py-1.5 rounded-xl border border-m3-outline tabular-nums">
            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
            <LiveWIBClock />
          </div>
          {todayHoliday ? (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface text-xs font-medium">
              <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Libur: {todayHoliday.title.length > 15 ? todayHoliday.title.slice(0, 13) + "..." : todayHoliday.title}</span>
            </div>
          ) : hasAttendedToday ? (
            <button
              type="button"
              onClick={() => setIsPresensiDetailOpen(true)}
              className="flex items-center gap-1.5 h-9 px-3 bg-m3-surface hover:bg-white border border-m3-outline rounded-xl text-m3-onSurface text-xs font-medium cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-m3-secondary" strokeWidth={1.5} />
              <span>Hadir ({attendanceTime || "Hari Ini"})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFastAttendance}
              disabled={markingAttendance}
              className="h-9 px-3.5 bg-[#006B36] hover:opacity-95 text-white font-medium text-xs rounded-xl shadow-[0_6px_14px_rgba(0,107,54,0.22)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {markingAttendance ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} /> : <UserCheck className="w-3.5 h-3.5" strokeWidth={1.5} />}
              <span>Presensi masuk</span>
            </button>
          )}
        </div>

        {/* Hadith Footer (Desktop only) */}
        <div className="hidden sm:flex mt-5 bg-m3-surfaceLow rounded-xl p-3 border border-m3-outline/70 items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-m3-onSurfaceVariant leading-relaxed">
            &quot;Sebaik-baik kalian adalah yang mempelajari Al-Qur&apos;an dan mengajarkannya.&quot;
          </p>
          <span className="text-xs font-semibold text-m3-tertiary dark:text-[#ECC254] shrink-0">
            HR. Al-Bukhari
          </span>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 1.5 KHUSUS WALI KELAS SD: PUSAT ABSENSI & KEPULANGAN KELAS BINAAN  */}
      {/* ----------------------------------------------------------------- */}
      {(user?.role === "wali_kelas" || user?.isWaliKelas) && user?.category !== "Tahsina" && (
        <div className="bg-m3-surface text-m3-onSurface rounded-2xl p-4 sm:p-5 shadow-m3-1 border border-m3-outline flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  Wali kelas SD Sahabat Ilmu
                </span>
                <span className="text-xs text-m3-onSurfaceVariant">
                  Binaan: <strong className="text-m3-onSurface font-semibold">{user.waliKelasFor || user.className || "SD Kelas 1"}</strong>
                </span>
              </div>
              <h3 className="text-base font-semibold mt-1 text-m3-onSurface">
                Pusat presensi kehadiran &amp; kepulangan siswa
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                Catat kehadiran pagi dan status kepulangan siang/sore untuk kelas {user.waliKelasFor || user.className || "binaan Antum"}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
            <Link
              href="/dashboard/guru/absen?tab=students&session=masuk"
              className="flex-1 sm:flex-initial h-10 px-4 bg-mti-navy hover:opacity-95 text-white font-medium text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Presensi masuk</span>
            </Link>
            <Link
              href="/dashboard/guru/absen?tab=students&session=pulang"
              className="flex-1 sm:flex-initial h-10 px-4 bg-m3-secondary hover:opacity-95 text-m3-onSecondary font-medium text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Presensi pulang</span>
            </Link>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 1.6 KHUSUS PENGAJAR TAHSINA: DAFTAR ABSEN PRA I'DAD A & B          */}
      {/* ----------------------------------------------------------------- */}
      {user?.category === "Tahsina" && (
        <div className="bg-m3-surface text-m3-onSurface rounded-2xl p-4 sm:p-5 shadow-m3-1 border border-m3-outline flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  Program Tahsina Al-Qur&apos;an
                </span>
                <span className="text-xs text-m3-onSurfaceVariant">
                  Usia Umum &bull; Sesi Pagi (09.00) &amp; Sore (15.30)
                </span>
              </div>
              <h3 className="text-base font-semibold mt-1 text-m3-onSurface">
                Daftar Absen Peserta Tahsina
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                Pra I&apos;dad A (Senin &amp; Jumat) &bull; Pra I&apos;dad B (Rabu &amp; Kamis).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
            <Link
              href="/dashboard/guru/absen?tab=students&class=Tahsina%20-%20Pra%20I'dad%20A"
              className="flex-1 sm:flex-initial h-10 px-4 bg-mti-navy hover:opacity-95 text-white font-medium text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Absen Pra I&apos;dad A</span>
            </Link>
            <Link
              href="/dashboard/guru/absen?tab=students&class=Tahsina%20-%20Pra%20I'dad%20B"
              className="flex-1 sm:flex-initial h-10 px-4 bg-m3-secondary hover:opacity-95 text-m3-onSecondary font-medium text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Absen Pra I&apos;dad B</span>
            </Link>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 2. LIVE ACTIVE KBM SESSION BANNER (OR HOLIDAY BANNER)              */}
      {/* ----------------------------------------------------------------- */}
      {todayHoliday ? (
        <div className="bg-m3-errorContainer text-m3-onErrorContainer rounded-2xl p-4 sm:p-5 border border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-m3-surface flex items-center justify-center shrink-0 text-m3-error">
              <CalendarDays className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-m3-surface text-m3-onErrorContainer">
                  Hari libur resmi
                </span>
                <span className="text-xs font-medium">{todayWIBName}, {todayWIBDateStr}</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold mt-1">
                {todayHoliday.title}
              </h3>
              <p className="text-xs opacity-90">
                {todayHoliday.description || "Kegiatan Belajar Mengajar (KBM) hari ini diliburkan sesuai agenda Kalender Akademik."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 w-full sm:w-auto justify-end">
            <Link
              href="/dashboard/guru/jadwal?tab=kaldik"
              className="w-full sm:w-auto justify-center h-9 px-4 bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface text-xs font-medium rounded-xl border border-m3-outline flex items-center gap-1.5 cursor-pointer"
            >
              <span>Buka kalender akademik</span>
            </Link>
          </div>
        </div>
      ) : currentLiveSlot ? (
        <div className="bg-m3-secondaryContainer/60 text-m3-onSurface rounded-2xl p-4 sm:p-5 border border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-m3-secondary text-m3-onSecondary flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-m3-secondary text-m3-onSecondary">
                  Sesi KBM berlangsung
                </span>
                <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">{currentLiveSlot.timeStr}</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold mt-1 text-m3-onSurface">
                {currentLiveSlot.slotName}: {currentLiveSlot.subject}
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant">
                Rombel: <strong className="text-m3-onSurface">{currentLiveSlot.className}</strong> ({currentLiveSlot.category})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 w-full sm:w-auto justify-end">
            {currentLiveSlot.hasJournal ? (
              <button
                type="button"
                onClick={() => setSelectedJurnalDetail(currentLiveSlot.journalData)}
                className="w-full sm:w-auto justify-center h-9 px-3.5 bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface text-xs font-medium rounded-xl border border-m3-outline flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={1.5} /> Lihat &amp; edit jurnal sesi
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenJournalForSlot(currentLiveSlot)}
                className="w-full sm:w-auto justify-center h-9 px-4 bg-m3-secondary hover:opacity-95 text-m3-onSecondary text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Tulis jurnal sesi ini</span>
              </button>
            )}
          </div>
        </div>
      ) : null}

      {/* ----------------------------------------------------------------- */}
      {/* 3. BENTO KPI METRIC CARDS (SWIPEABLE ON MOBILE)                   */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex md:grid md:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5 -mx-1 px-1 md:mx-0 md:px-0">
        {/* Card 1: Sesi Hari Ini */}
        <button
          type="button"
          onClick={() => setIsScheduleModalOpen(true)}
          className="min-w-[156px] w-[44vw] max-w-[190px] md:w-auto md:max-w-none snap-start shrink-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between text-left hover:bg-m3-surfaceLow cursor-pointer min-h-[92px] sm:min-h-[116px]"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-medium text-m3-onSurfaceVariant truncate">
              Jadwal {todayWIBName}
            </span>
            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 ${
              todayHoliday
                ? "bg-m3-errorContainer text-m3-onErrorContainer"
                : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
            }`}>
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-2">
            <h3 className="text-lg sm:text-2xl font-semibold text-m3-onSurface tabular-nums">
              {todayHoliday ? (
                <span className="text-base sm:text-lg text-m3-error">Libur</span>
              ) : (
                <>
                  {todaySchedule.length} <span className="text-xs font-normal text-m3-onSurfaceVariant">sesi</span>
                </>
              )}
            </h3>
            <span className="text-[11px] sm:text-xs font-medium text-m3-primary mt-0.5 block truncate">
              {todayHoliday ? (todayHoliday.title.length > 25 ? todayHoliday.title.slice(0, 23) + "..." : todayHoliday.title) : todaySchedule.length > 0 ? "Lihat rincian sesi" : "Tidak ada sesi"}
            </span>
          </div>
        </button>

        {/* Card 2: Jurnal Bulan Ini */}
        <Link
          href="/dashboard/guru/akademik?tab=jurnal"
          className="min-w-[156px] w-[44vw] max-w-[190px] md:w-auto md:max-w-none snap-start shrink-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between hover:bg-m3-surfaceLow cursor-pointer min-h-[92px] sm:min-h-[116px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-m3-onSurfaceVariant truncate">
              Jurnal KBM
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-2">
            <h3 className="text-lg sm:text-2xl font-semibold text-m3-onSurface tabular-nums">
              {monthJournalsCount} <span className="text-xs font-normal text-m3-onSurfaceVariant">bulan ini</span>
            </h3>
            {unfilledReminderData.missingCount > 0 ? (
              <span className="text-[11px] sm:text-xs font-medium text-m3-tertiary mt-0.5 block truncate tabular-nums">
                {unfilledReminderData.missingCount} sesi belum diisi
              </span>
            ) : (
              <span className="text-[11px] sm:text-xs font-medium text-m3-secondary mt-0.5 block truncate tabular-nums">
                Lengkap ({totalJournalsCount} total)
              </span>
            )}
          </div>
        </Link>

        {/* Card 3: Tugas & Evaluasi */}
        <Link
          href="/dashboard/guru/akademik?tab=tugas"
          className="min-w-[156px] w-[44vw] max-w-[190px] md:w-auto md:max-w-none snap-start shrink-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between hover:bg-m3-surfaceLow cursor-pointer min-h-[92px] sm:min-h-[116px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-m3-onSurfaceVariant truncate">
              Tugas &amp; ujian
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center shrink-0">
              <ClipboardList className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-2">
            <h3 className="text-lg sm:text-2xl font-semibold text-m3-onSurface tabular-nums">
              {assignments.length} <span className="text-xs font-normal text-m3-onSurfaceVariant">terbit</span>
            </h3>
            <span className="text-[11px] sm:text-xs font-medium text-m3-tertiary mt-0.5 block truncate tabular-nums">
              {Object.values(submissionStats).reduce((a, b) => a + b.count, 0)} jawaban siswa
            </span>
          </div>
        </Link>

        {/* Card 4: Setoran Tahfidz */}
        <button
          type="button"
          onClick={() => setIsAllMutabaahModalOpen(true)}
          className="min-w-[156px] w-[44vw] max-w-[190px] md:w-auto md:max-w-none snap-start shrink-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between text-left hover:bg-m3-surfaceLow cursor-pointer min-h-[92px] sm:min-h-[116px]"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-medium text-m3-onSurfaceVariant truncate">
              Tahfidz siswa
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="mt-1.5 sm:mt-2">
            <h3 className="text-lg sm:text-2xl font-semibold text-m3-onSurface tabular-nums">
              {totalMutabaahCount} <span className="text-xs font-normal text-m3-onSurfaceVariant">setoran</span>
            </h3>
            <span className="text-[11px] sm:text-xs font-medium text-m3-secondary mt-0.5 block truncate">
              Lihat riwayat setoran
            </span>
          </div>
        </button>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 4. FAST ACTION BUTTONS (SWIPEABLE PILL BAR ON MOBILE)             */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex sm:grid sm:grid-cols-4 gap-2 sm:gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5 -mx-1 px-1 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => handleOpenNewJournalForDate(todayWIBDateStr)}
          className="shrink-0 snap-start px-3.5 py-2 sm:p-3.5 bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline rounded-2xl shadow-m3-1 flex items-center gap-2.5 sm:gap-3 text-left cursor-pointer min-h-[48px] sm:min-h-[60px]"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <PenTool className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-m3-onSurface text-xs sm:text-sm leading-tight whitespace-nowrap sm:truncate">Tulis jurnal</h4>
            <span className="text-[11px] sm:text-xs text-m3-onSurfaceVariant whitespace-nowrap sm:truncate block">KBM harian</span>
          </div>
        </button>

        <Link
          href="/dashboard/guru/akademik?tab=tugas"
          className="shrink-0 snap-start px-3.5 py-2 sm:p-3.5 bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline rounded-2xl shadow-m3-1 flex items-center gap-2.5 sm:gap-3 text-left min-h-[48px] sm:min-h-[60px]"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-m3-onSurface text-xs sm:text-sm leading-tight whitespace-nowrap sm:truncate">Tugas &amp; kuis</h4>
            <span className="text-[11px] sm:text-xs text-m3-onSurfaceVariant whitespace-nowrap sm:truncate block">Evaluasi siswa</span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => handleOpenNewMutabaahForDate(todayWIBDateStr)}
          className="shrink-0 snap-start px-3.5 py-2 sm:p-3.5 bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline rounded-2xl shadow-m3-1 flex items-center gap-2.5 sm:gap-3 text-left cursor-pointer min-h-[48px] sm:min-h-[60px]"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center shrink-0">
            <BookMarked className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-m3-onSurface text-xs sm:text-sm leading-tight whitespace-nowrap sm:truncate">Setoran tahfidz</h4>
            <span className="text-[11px] sm:text-xs text-m3-onSurfaceVariant whitespace-nowrap sm:truncate block">Mutabaah</span>
          </div>
        </button>

        <Link
          href="/dashboard/guru/jadwal"
          className="shrink-0 snap-start px-3.5 py-2 sm:p-3.5 bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline rounded-2xl shadow-m3-1 flex items-center gap-2.5 sm:gap-3 text-left min-h-[48px] sm:min-h-[60px]"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-m3-onSurface text-xs sm:text-sm leading-tight whitespace-nowrap sm:truncate">Jadwal mengajar</h4>
            <span className="text-[11px] sm:text-xs text-m3-onSurfaceVariant whitespace-nowrap sm:truncate block">Jadwal pekanan</span>
          </div>
        </Link>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 4.2. KALENDER MENGAJAR & JURNAL TERINTEGRASI (DEFAULT UTAMA)     */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-m3-surface rounded-2xl p-3 sm:p-5 border border-m3-outline shadow-m3-1 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-m3-outline">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-m3-onSurface truncate">
                Kalender mengajar &amp; jurnal
              </h2>
              <p className="text-[11px] sm:text-xs text-m3-onSurfaceVariant truncate">
                Klik tanggal untuk jadwal, jurnal, tugas &amp; kaldik
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/guru/akademik?tab=jurnal"
            className="text-[11px] sm:text-xs font-semibold text-m3-primary hover:underline shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg bg-m3-primaryContainer/40"
          >
            Arsip &rarr;
          </Link>
        </div>

        {unfilledReminderData.missingCount > 0 && (
          <div className="rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                Pengingat Jurnal Belum Diisi ({unfilledReminderData.missingCount} sesi di {unfilledReminderData.periodLabel})
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              {[...unfilledReminderData.missingSessions]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 3)
                .map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2.5 bg-m3-surface border border-m3-outline/70 rounded-lg px-2.5 py-1.5 text-[11px] flex-1 min-w-[220px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-m3-onSurface truncate">
                        {s.subject} &bull; {s.className}
                      </p>
                      <p className="text-[10.5px] text-m3-onSurfaceVariant truncate">
                        {s.dayName}, {s.formattedDate} ({s.timeSlot})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenJournalForMissingSession(s)}
                      className="shrink-0 px-2.5 py-1 rounded-md bg-mti-navy text-white text-[10.5px] font-semibold hover:opacity-90 cursor-pointer"
                    >
                      Isi
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        <GuruJournalCalendarWidget
          journals={myAllJournals}
          teacherAttendance={teacherAttendanceRecords}
          kaldikEvents={allKaldikEvents}
          assignments={assignments}
          submissionStats={submissionStats}
          mutabaahRecords={myAllMutabaah}
          teacherSchedulesByDay={teacherSchedulesByDay}
          loading={loading}
          hasAttendedToday={hasAttendedToday}
          attendanceTime={attendanceTime}
          markingAttendance={markingAttendance}
          onFastAttendance={handleFastAttendance}
          onOpenJournalForSlotDate={handleOpenJournalForMissingSession}
          onOpenNewJournalForDate={handleOpenNewJournalForDate}
          onOpenJournalDetail={(j) => setSelectedJurnalDetail(j)}
          onOpenNewMutabaahForDate={handleOpenNewMutabaahForDate}
          onOpenAssignmentDetail={(a) => setSelectedAssignmentDetail(a)}
        />
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 5. MUTABAAH TAHFIDZ SISWA TERKINI                                 */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
            <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Setoran tahfidz terbaru</h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsAllMutabaahModalOpen(true)}
              className="text-xs font-medium text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
            >
              Semua ({totalMutabaahCount})
            </button>
            <button
              type="button"
              onClick={() => handleOpenNewMutabaahForDate(todayWIBDateStr)}
              className="text-xs font-medium text-m3-secondary hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} /> Setor
            </button>
          </div>
        </div>

        {recentMutabaah.length === 0 ? (
          <p className="text-xs text-m3-onSurfaceVariant text-center py-4">
            Belum ada setoran mutabaah tahfidz tercatat.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {recentMutabaah.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => setSelectedMutabaahDetail(m)}
                className="w-full text-left p-3 rounded-xl bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-m3-onSurface text-xs truncate">
                    {m.studentName || "Siswa"}
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-secondaryContainer text-m3-onSecondaryContainer shrink-0">
                    {m.predikat || "Mumtaz"}
                  </span>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant font-medium truncate">
                  {m.suratAyat || "Surat & Ayat"}
                </p>
                <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant tabular-nums">
                  <span>{m.className}</span>
                  <span>{m.date || "-"}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: RINCIAN & EDIT JURNAL KBM                                    */}
      {/* ===================================================================== */}
      {selectedJurnalDetail && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Rincian Jurnal KBM"
        >
          <div className="bg-m3-surface rounded-2xl max-w-lg w-full shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4 border-b border-m3-outline shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <BookOpen className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Rincian jurnal KBM</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Dokumentasi kegiatan belajar mengajar</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedJurnalDetail(null);
                  setIsEditingJurnalInDetail(false);
                }}
                aria-label="Tutup rincian jurnal"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3 sm:pt-4 overflow-y-auto flex-1">
              {isEditingJurnalInDetail ? (
                <form onSubmit={handleSubmitJournal} className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Materi / bab pembahasan *
                    </label>
                    <input
                      type="text"
                      required
                      value={journalFormData.topic}
                      onChange={(e) =>
                        setJournalFormData({ ...journalFormData, topic: e.target.value })
                      }
                      placeholder="Contoh: Bab 2 - Tanda I'rab Isim"
                      className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    />
                  </div>

                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-7">
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1 truncate">
                        Halaman / capaian ayat
                      </label>
                      <input
                        type="text"
                        value={journalFormData.pageOrAyah || ""}
                        onChange={(e) =>
                          setJournalFormData({ ...journalFormData, pageOrAyah: e.target.value })
                        }
                        placeholder="Hal 12-18 / Ayat 1-10"
                        className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                      />
                    </div>

                    <div className="col-span-5">
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1 truncate">
                        Siswa hadir
                      </label>
                      <input
                        type="number"
                        value={journalFormData.attendanceCount || ""}
                        onChange={(e) =>
                          setJournalFormData({ ...journalFormData, attendanceCount: e.target.value })
                        }
                        placeholder="Contoh: 18"
                        className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Absensi Fisik Santri MTI langsung di dalam Edit Jurnal */}
                  <MtiJournalAttendanceSection
                    className={journalFormData.className}
                    date={journalFormData.date || todayWIBDateStr}
                    onRecordsChange={setMtiAttendanceRecords}
                    onPresentCountChange={handleMtiPresentCountSync}
                  />

                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Catatan progres siswa
                    </label>
                    <textarea
                      rows={2}
                      value={journalFormData.notes}
                      onChange={(e) =>
                        setJournalFormData({ ...journalFormData, notes: e.target.value })
                      }
                      placeholder="Contoh: Siswa antusias, latihan dikerjakan di kelas."
                      className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Kendala KBM (jika ada)
                      </label>
                      <input
                        type="text"
                        value={journalFormData.obstacle || ""}
                        onChange={(e) =>
                          setJournalFormData({ ...journalFormData, obstacle: e.target.value })
                        }
                        placeholder="Contoh: Sebagian siswa terlambat"
                        className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Solusi / tindak lanjut
                      </label>
                      <input
                        type="text"
                        value={journalFormData.solution || ""}
                        onChange={(e) =>
                          setJournalFormData({ ...journalFormData, solution: e.target.value })
                        }
                        placeholder="Contoh: Diberi teguran & latihan tambahan"
                        className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Mata pelajaran
                      </label>
                      <select
                        value={journalFormData.subject}
                        onChange={(e) =>
                          setJournalFormData({ ...journalFormData, subject: e.target.value })
                        }
                        className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                      >
                        {getSubjectListForCategory(journalFormData.category || "SMA").map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={journalFormData.date}
                        onChange={(e) =>
                          setJournalFormData({ ...journalFormData, date: e.target.value })
                        }
                        className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  {renderRecordingLinksEditor()}

                  <div className="flex justify-between items-center pt-3 border-t border-m3-outline">
                    <button
                      type="button"
                      onClick={() => handleDeleteJournal(selectedJurnalDetail.id)}
                      className="h-9 px-3.5 bg-m3-errorContainer hover:opacity-90 text-m3-onErrorContainer text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Hapus
                    </button>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingJurnalInDetail(false)}
                        className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={submittingJournal}
                        className="h-9 px-5 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {submittingJournal && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
                        <span>Simpan perubahan</span>
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                /* VIEW RINCIAN JURNAL */
                <div className="space-y-4">
                  <div className="p-4 bg-m3-surfaceLow rounded-xl space-y-2.5 border border-m3-outline">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
                        {selectedJurnalDetail.className}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-m3-surface border border-m3-outline text-m3-onSurface">
                          {getWIBDayName(selectedJurnalDetail.date || selectedJurnalDetail.timestamp)}
                        </span>
                        <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                          {formatIndonesianDate(selectedJurnalDetail.date || selectedJurnalDetail.timestamp)}
                        </span>
                      </div>
                    </div>

                    <h4 className="font-semibold text-m3-onSurface text-base">
                      {selectedJurnalDetail.subject}
                    </h4>

                    <div className="pt-2 border-t border-m3-outline">
                      <span className="text-xs text-m3-onSurfaceVariant block">Topik pembahasan:</span>
                      <p className="font-medium text-m3-onSurface text-sm mt-0.5">
                        {selectedJurnalDetail.topic}
                      </p>
                    </div>

                    {selectedJurnalDetail.pageOrAyah && (
                      <div className="pt-2 border-t border-m3-outline flex justify-between items-center">
                        <span className="text-xs text-m3-onSurfaceVariant">Halaman / ayat:</span>
                        <span className="text-xs font-medium text-m3-onSurface">
                          {selectedJurnalDetail.pageOrAyah}
                        </span>
                      </div>
                    )}

                    {selectedJurnalDetail.attendanceCount ? (
                      <div className="pt-2 border-t border-m3-outline flex justify-between items-center">
                        <span className="text-xs text-m3-onSurfaceVariant">Siswa hadir:</span>
                        <span className="text-xs font-semibold text-m3-secondary tabular-nums">
                          {selectedJurnalDetail.attendanceCount} siswa
                        </span>
                      </div>
                    ) : null}

                    {selectedJurnalDetail.notes && (
                      <div className="pt-2 border-t border-m3-outline">
                        <span className="text-xs text-m3-onSurfaceVariant block">Catatan tambahan:</span>
                        <p className="text-xs text-m3-onSurface mt-0.5">
                          {selectedJurnalDetail.notes}
                        </p>
                      </div>
                    )}

                    {selectedJurnalDetail.obstacle && (
                      <div className="pt-2 border-t border-m3-outline">
                        <span className="text-xs font-medium text-m3-error block">Kendala KBM:</span>
                        <div className="text-xs text-m3-onErrorContainer bg-m3-errorContainer p-2.5 rounded-xl mt-1">
                          <p>{selectedJurnalDetail.obstacle}</p>
                          {selectedJurnalDetail.solution && (
                            <p className="mt-1 pt-1 border-t border-m3-outline/40 text-m3-onSurface">
                              <strong>Solusi:</strong> {selectedJurnalDetail.solution}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {(() => {
                      const normalizedLinks = normalizeMediaLinks(selectedJurnalDetail);
                      if (normalizedLinks.length === 0) return null;
                      return (
                        <div className="pt-2 border-t border-m3-outline space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-m3-secondary">
                              Rekaman pembelajaran ({normalizedLinks.length} sesi):
                            </span>
                            {selectedJurnalDetail.durationStr && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer font-medium inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3" strokeWidth={1.5} />
                                {selectedJurnalDetail.durationStr}
                              </span>
                            )}
                          </div>
                          {normalizedLinks.map((linkItem, idx) => {
                            const media = linkItem.parsed;
                            return (
                              <div
                                key={idx}
                                className="p-3 bg-m3-surface rounded-xl border border-m3-outline space-y-2"
                              >
                                <div className="flex items-center justify-between text-xs font-medium text-m3-onSurface">
                                  <span className="flex items-center gap-1.5">
                                    {media.type === "youtube" ? (
                                      <Video className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
                                    ) : (
                                      <Headphones className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
                                    )}
                                    <span>
                                      {normalizedLinks.length > 1 ? `${linkItem.label}` : media.type === "youtube" ? "Video YouTube" : "Audio / Video Google Drive"}
                                    </span>
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const shortUrl = getShortRecordingUrl(
                                          selectedJurnalDetail.id,
                                          idx + 1,
                                          normalizedLinks.length,
                                          linkItem.url
                                        );
                                        navigator.clipboard.writeText(shortUrl);
                                        toast.success(`Shortlink (${shortUrl}) berhasil disalin`, "Shortlink tersalin");
                                      }}
                                      className="h-7 px-2 rounded-md bg-m3-surfaceLow border border-m3-outline text-xs font-medium text-m3-secondary inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Copy className="w-3 h-3" strokeWidth={1.5} />
                                      <span>Salin shortlink</span>
                                    </button>
                                    <a
                                      href={linkItem.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs font-medium text-m3-primary hover:underline inline-flex items-center gap-1"
                                    >
                                      <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                                      <span>Buka tab baru</span>
                                    </a>
                                  </div>
                                </div>

                                {media.isValid && (
                                  <div className="rounded-lg overflow-hidden border border-m3-outline bg-black">
                                    {media.type === "youtube" ? (
                                      <iframe
                                        src={media.embedUrl}
                                        className="w-full h-44 rounded-lg"
                                        title={linkItem.label || "Rekaman Pembelajaran"}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                      />
                                    ) : (
                                      <iframe
                                        src={media.embedUrl}
                                        className="w-full h-36 rounded-lg bg-black"
                                        title={linkItem.label || "Google Drive Rekaman"}
                                        allow="autoplay"
                                      />
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteJournal(selectedJurnalDetail.id)}
                        className="h-9 px-3.5 bg-m3-errorContainer hover:opacity-90 text-m3-onErrorContainer text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Hapus
                      </button>

                      <button
                        type="button"
                        onClick={() => copyJournalSummary(selectedJurnalDetail)}
                        className={`h-9 px-3.5 text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer border ${
                          copiedWaId === selectedJurnalDetail.id
                            ? "bg-m3-secondary text-m3-onSecondary border-m3-secondary"
                            : "bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer border-m3-outline"
                        }`}
                      >
                        {copiedWaId === selectedJurnalDetail.id ? (
                          <CopyMorph copied={true} label="Copas WA" copiedLabel="Tersalin" strokeWidth={1.5} />
                        ) : (
                          <CopyMorph copied={false} label="Copas WA" copiedLabel="Tersalin" strokeWidth={1.5} />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const existingLinks = normalizeMediaLinks(selectedJurnalDetail);
                        setJournalFormData({
                          id: selectedJurnalDetail.id,
                          category: selectedJurnalDetail.category || "SMA",
                          className: selectedJurnalDetail.className,
                          classId: selectedJurnalDetail.classId || getClassId(selectedJurnalDetail.className),
                          slotId: selectedJurnalDetail.slotId || "",
                          subject: selectedJurnalDetail.subject,
                          topic: selectedJurnalDetail.topic || selectedJurnalDetail.chapter || "",
                          chapter: selectedJurnalDetail.chapter || selectedJurnalDetail.topic || "",
                          pageOrAyah: selectedJurnalDetail.pageOrAyah || "",
                          attendanceCount: selectedJurnalDetail.attendanceCount || "",
                          notes: selectedJurnalDetail.notes || "",
                          obstacle: selectedJurnalDetail.obstacle || "",
                          solution: selectedJurnalDetail.solution || "",
                          date: selectedJurnalDetail.date || getWIBDateString(),
                          syllabusId: selectedJurnalDetail.syllabusId || "",
                          meetingNo: selectedJurnalDetail.meetingNo,
                          mediaUrl: selectedJurnalDetail.mediaUrl || "",
                          mediaLinks:
                            existingLinks.length > 0
                              ? existingLinks.map((m) => ({ label: m.label, url: m.url }))
                              : [{ label: "Sesi Utama", url: selectedJurnalDetail.mediaUrl || "" }],
                          durationStr: selectedJurnalDetail.durationStr || "",
                          mediaType: selectedJurnalDetail.mediaType || "youtube",
                        });
                        setIsEditingJurnalInDetail(true);
                      }}
                      className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} /> Edit jurnal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: RINCIAN & EDIT MUTABAAH TAHFIDZ                              */}
      {/* ===================================================================== */}
      {selectedMutabaahDetail && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Rincian Setoran Tahfidz"
        >
          <div className="bg-m3-surface rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Rincian setoran tahfidz</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Hafalan Al-Qur&apos;an siswa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedMutabaahDetail(null);
                  setIsEditingMutabaahInDetail(false);
                }}
                aria-label="Tutup rincian mutabaah"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            {isEditingMutabaahInDetail ? (
              <form onSubmit={handleSubmitMutabaah} className="space-y-4 pt-4">
                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Surat &amp; ayat yang disetor *
                  </label>
                  <input
                    type="text"
                    required
                    value={mutabaahFormData.suratAyat}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, suratAyat: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Semester
                    </label>
                    <select
                      value={mutabaahFormData.semester}
                      onChange={(e) =>
                        setMutabaahFormData({ ...mutabaahFormData, semester: Number(e.target.value) })
                      }
                      className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                    >
                      <option value={1}>Semester 1 (Ganjil)</option>
                      <option value={2}>Semester 2 (Genap)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Pekan pertemuan
                    </label>
                    <select
                      value={mutabaahFormData.pekan}
                      onChange={(e) =>
                        setMutabaahFormData({ ...mutabaahFormData, pekan: Number(e.target.value) })
                      }
                      className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                    >
                      {Array.from({ length: 20 }, (_, i) => i + 1).map((p) => (
                        <option key={p} value={p}>
                          Pekan ke-{p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Predikat
                    </label>
                    <select
                      value={mutabaahFormData.predikat}
                      onChange={(e) =>
                        setMutabaahFormData({ ...mutabaahFormData, predikat: e.target.value })
                      }
                      className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                    >
                      {TAHFIZH_PREDIKAT.filter((p) => p.code !== "-").map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={mutabaahFormData.date}
                      onChange={(e) =>
                        setMutabaahFormData({ ...mutabaahFormData, date: e.target.value })
                      }
                      className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-m3-outline">
                  <button
                    type="button"
                    onClick={() => handleDeleteMutabaah(selectedMutabaahDetail.id)}
                    className="h-9 px-3.5 bg-m3-errorContainer hover:opacity-90 text-m3-onErrorContainer text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Hapus
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingMutabaahInDetail(false)}
                      className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submittingMutabaah}
                      className="h-9 px-5 bg-m3-secondary hover:opacity-95 text-m3-onSecondary text-xs font-medium rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {submittingMutabaah && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
                      <span>Simpan perubahan</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* VIEW RINCIAN MUTABAAH */
              <div className="space-y-4 pt-4">
                <div className="p-4 bg-m3-surfaceLow rounded-xl space-y-2.5 border border-m3-outline">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-m3-onSurface text-sm">
                      {selectedMutabaahDetail.studentName || "Siswa"}
                    </span>
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                      {selectedMutabaahDetail.predikat || "Mumtaz"}
                    </span>
                  </div>

                  <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                    Kelas: <strong className="text-m3-onSurface">{selectedMutabaahDetail.className}</strong> • Semester {selectedMutabaahDetail.semester || 1}{selectedMutabaahDetail.pekan ? ` • Pekan ke-${selectedMutabaahDetail.pekan}` : ""}
                  </p>

                  <div className="pt-2 border-t border-m3-outline">
                    <span className="text-xs text-m3-onSurfaceVariant block">Hafalan yang disetorkan:</span>
                    <p className="font-semibold text-m3-secondary text-sm mt-0.5">
                      {selectedMutabaahDetail.suratAyat}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-m3-outline flex justify-between text-xs text-m3-onSurfaceVariant tabular-nums">
                    <span>Pembimbing: <strong className="text-m3-onSurface">{selectedMutabaahDetail.teacherName || canonicalTeacher}</strong></span>
                    <span>Tanggal: <strong className="text-m3-onSurface">{selectedMutabaahDetail.date || "-"}</strong></span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => handleDeleteMutabaah(selectedMutabaahDetail.id)}
                    className="h-9 px-3.5 bg-m3-errorContainer hover:opacity-90 text-m3-onErrorContainer text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Hapus
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMutabaahFormData({
                        id: selectedMutabaahDetail.id,
                        category: selectedMutabaahDetail.category || "SMA",
                        className: selectedMutabaahDetail.className,
                        studentId: selectedMutabaahDetail.studentId,
                        studentName: selectedMutabaahDetail.studentName,
                        semester: selectedMutabaahDetail.semester || 1,
                        pekan: selectedMutabaahDetail.pekan || 1,
                        suratAyat: selectedMutabaahDetail.suratAyat,
                        predikat: selectedMutabaahDetail.predikat || "Mumtaz",
                        date: selectedMutabaahDetail.date || getWIBDateString(),
                      });
                      setIsEditingMutabaahInDetail(true);
                    }}
                    className="h-9 px-4 bg-m3-secondary hover:opacity-95 text-m3-onSecondary text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} /> Edit setoran
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: EVALUASI JAWABAN & NILAI SISWA                              */}
      {/* ===================================================================== */}
      {selectedAssignmentDetail && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Evaluasi Jawaban dan Nilai Siswa"
        >
          <div className="bg-m3-surface rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  <ClipboardList className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Evaluasi jawaban &amp; nilai siswa</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Monitoring penyelesaian tugas dan kuis</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAssignmentDetail(null)}
                aria-label="Tutup evaluasi tugas"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  {selectedAssignmentDetail.targetClass || "Semua kelas"}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1 ${
                    selectedAssignmentDetail.status === "ditutup"
                      ? "bg-m3-errorContainer text-m3-onErrorContainer"
                      : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                  }`}>
                    {selectedAssignmentDetail.status === "ditutup" ? <Lock className="w-3 h-3" strokeWidth={1.5} /> : <Unlock className="w-3 h-3" strokeWidth={1.5} />}
                    {selectedAssignmentDetail.status === "ditutup" ? "Ditutup" : "Aktif"}
                  </span>
                  <span className="text-xs font-medium text-m3-onSurfaceVariant">
                    Mapel: {selectedAssignmentDetail.subject || "Materi Pelajaran"}
                  </span>
                </div>
              </div>

              <h4 className="font-semibold text-m3-onSurface text-base">
                {selectedAssignmentDetail.title || selectedAssignmentDetail.quizTitle || "Tugas KBM"}
              </h4>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-m3-outline text-center">
                <div className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline">
                  <span className="text-xs text-m3-onSurfaceVariant block">Terkumpul</span>
                  <span className="font-semibold text-m3-onSurface text-sm tabular-nums">
                    {selectedAssignmentSubmissions.filter((s) => s.hasSubmitted).length} / {selectedAssignmentSubmissions.length} siswa
                  </span>
                </div>
                <div className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline">
                  <span className="text-xs text-m3-onSurfaceVariant block">Rata-rata</span>
                  <span className="font-semibold text-m3-secondary text-sm tabular-nums">
                    {submissionStats[selectedAssignmentDetail.id]?.avgScore || 0} poin
                  </span>
                </div>
                <div className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline">
                  <span className="text-xs text-m3-onSurfaceVariant block">Tipe</span>
                  <span className="font-semibold text-m3-onSurface text-xs truncate">
                    {selectedAssignmentDetail.category || "Tugas (TAP)"}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h5 className="font-semibold text-m3-onSurface text-xs mb-2">
                Daftar nilai siswa kelas {selectedAssignmentDetail.targetClass}
              </h5>

              <div className="max-h-[300px] overflow-y-auto divide-y divide-m3-outline border border-m3-outline rounded-xl bg-m3-surface">
                {selectedAssignmentSubmissions.length === 0 ? (
                  <p className="p-4 text-xs text-m3-onSurfaceVariant text-center">
                    Tidak ditemukan data siswa pada kelas target ini.
                  </p>
                ) : (
                  selectedAssignmentSubmissions.map((st, i) => (
                    <div key={st.studentId || i} className="p-3 flex items-center justify-between text-xs hover:bg-m3-surfaceLow">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant font-medium flex items-center justify-center text-xs tabular-nums">
                          {i + 1}
                        </span>
                        <div>
                          <p className="font-medium text-m3-onSurface">{st.studentName}</p>
                          <span className="text-xs text-m3-onSurfaceVariant">
                            {st.hasSubmitted ? "Sudah mengerjakan" : "Belum mengerjakan"}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        {st.hasSubmitted ? (
                          <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold tabular-nums ${
                            (st.score || 0) >= 80
                              ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                              : (st.score || 0) >= 60
                              ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          }`}>
                            {st.score} poin
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-xl text-xs font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                            Belum submit
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-m3-outline">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleToggleAssignmentStatus(selectedAssignmentDetail.id, selectedAssignmentDetail.status)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                    selectedAssignmentDetail.status === "ditutup"
                      ? "bg-m3-secondary hover:opacity-95 text-m3-onSecondary"
                      : "bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer"
                  }`}
                  title={selectedAssignmentDetail.status === "ditutup" ? "Buka kembali pengerjaan tugas" : "Tutup pengerjaan tugas"}
                >
                  {selectedAssignmentDetail.status === "ditutup" ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Buka pengerjaan</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Tutup pengerjaan</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => copyAssignmentReminder(selectedAssignmentDetail)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer border ${
                    copiedWaId === selectedAssignmentDetail.id
                      ? "bg-m3-secondary text-m3-onSecondary border-m3-secondary"
                      : "bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer border-m3-outline"
                  }`}
                >
                  <CopyMorph
                    copied={copiedWaId === selectedAssignmentDetail.id}
                    label="Copas WA"
                    copiedLabel="Tersalin"
                    strokeWidth={1.5}
                  />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAssignmentDetail(null)}
                  className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
                >
                  Tutup
                </button>
                <Link
                  href={`/dashboard/guru/tugas/${selectedAssignmentDetail.id}`}
                  className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} /> Periksa &amp; koreksi pengerjaan
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: RINCIAN AGENDA KALDIK                                        */}
      {/* ===================================================================== */}
      {selectedKaldikDetail && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Rincian Agenda Ma'had"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <CalendarDays className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Agenda Ma&apos;had</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Kalender pendidikan &amp; jadwal kegiatan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKaldikDetail(null)}
                aria-label="Tutup agenda"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-4 bg-m3-surfaceLow rounded-xl space-y-2.5 border border-m3-outline">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer capitalize">
                  {selectedKaldikDetail.type}
                </span>
                <span className="text-xs font-medium text-m3-onSurfaceVariant">
                  {new Date(selectedKaldikDetail.startDate).toLocaleDateString("id-ID", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>

              <h4 className="font-semibold text-m3-onSurface text-base">
                {selectedKaldikDetail.title}
              </h4>

              {selectedKaldikDetail.description && (
                <p className="text-xs text-m3-onSurface leading-relaxed bg-m3-surface p-3 rounded-xl border border-m3-outline">
                  {selectedKaldikDetail.description}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedKaldikDetail(null)}
                className="h-9 px-5 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: RINCIAN PRESENSI HARI INI                                    */}
      {/* ===================================================================== */}
      {isPresensiDetailOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Rincian Presensi Mengajar"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  <UserCheck className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Rincian presensi mengajar</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Catatan kehadiran asatidzah</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPresensiDetailOpen(false)}
                aria-label="Tutup rincian presensi"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-4 bg-m3-secondaryContainer/35 border border-m3-outline rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-m3-secondary font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                <span>Presensi tercatat di sistem</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-m3-outline">
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Nama ustadz</span>
                  <span className="font-semibold text-m3-onSurface">{canonicalTeacher}</span>
                </div>
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Waktu presensi</span>
                  <span className="font-semibold text-m3-secondary tabular-nums">{attendanceTime || "07.30 WIB"}</span>
                </div>
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Tanggal</span>
                  <span className="font-semibold text-m3-onSurface tabular-nums">{todayWIBName}, {todayWIBDateStr}</span>
                </div>
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Status</span>
                  <span className="font-semibold text-m3-secondary">Hadir mengajar</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsPresensiDetailOpen(false)}
                className="h-9 px-5 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 6: DAFTAR SELURUH SESI MENGAJAR HARI INI                        */}
      {/* ===================================================================== */}
      {isScheduleModalOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Jadwal Mengajar Hari Ini"
        >
          <div className="bg-m3-surface rounded-2xl max-w-xl w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <Clock className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Jadwal mengajar hari ini ({todayWIBName})</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Daftar seluruh sesi KBM yang diampu</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                aria-label="Tutup jadwal mengajar"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-3">
              {todaySchedule.length === 0 ? (
                <div className="text-center py-6 space-y-1.5">
                  {todayHoliday || todayJournalExempt ? (() => {
                    const activeExempt = todayHoliday || todayJournalExempt!;
                    return activeExempt.type === "libur" ? (
                      <>
                        <p className="text-xs font-semibold text-m3-error">
                          Hari libur: {activeExempt.title}
                        </p>
                        <p className="text-xs text-m3-onSurfaceVariant">
                          KBM diliburkan berdasarkan Kalender Akademik Ma&apos;had.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-m3-primary">
                          {getKaldikExemptLabel(activeExempt)}: {activeExempt.title}
                        </p>
                        <p className="text-xs text-m3-onSurfaceVariant">
                          Pengisian jurnal KBM reguler ditiadakan sesuai Kalender Akademik.
                        </p>
                      </>
                    );
                  })() : (
                    <p className="text-xs text-m3-onSurfaceVariant">
                      Tidak ada jadwal mengajar pada hari {todayWIBName}.
                    </p>
                  )}
                </div>
              ) : (
                todaySchedule.map((slot, i) => (
                  <div key={i} className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium px-2 py-0.5 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-md">
                          {slot.slotName}
                        </span>
                        <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">{slot.timeStr}</span>
                      </div>
                      <h4 className="font-semibold text-m3-onSurface text-xs sm:text-sm">{slot.subject}</h4>
                      <p className="text-xs text-m3-onSurfaceVariant">
                        Kelas: <strong className="text-m3-onSurface">{slot.className}</strong> ({slot.category})
                      </p>
                    </div>

                    <div>
                      {slot.hasJournal ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsScheduleModalOpen(false);
                            setSelectedJurnalDetail(slot.journalData);
                          }}
                          className="h-8 px-3 bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-medium rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Jurnal terisi
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setIsScheduleModalOpen(false);
                            handleOpenJournalForSlot(slot);
                          }}
                          className="h-8 px-3.5 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} /> Tulis jurnal
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-m3-outline">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 7: SELURUH ARSIP JURNAL KBM USTADZ                              */}
      {/* ===================================================================== */}
      {isAllJournalsModalOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Arsip Jurnal Mengajar"
        >
          <div className="bg-m3-surface rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <BookOpen className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base tabular-nums">Arsip jurnal mengajar ({totalJournalsCount})</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Seluruh riwayat KBM yang telah didokumentasikan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAllJournalsModalOpen(false)}
                aria-label="Tutup arsip jurnal"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Cari topik, mata pelajaran, atau kelas..."
                value={journalSearchQuery}
                onChange={(e) => setJournalSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
              />
            </div>

            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
              {myAllJournals
                .filter(
                  (j) =>
                    !journalSearchQuery ||
                    j.topic?.toLowerCase().includes(journalSearchQuery.toLowerCase()) ||
                    j.subject?.toLowerCase().includes(journalSearchQuery.toLowerCase()) ||
                    j.className?.toLowerCase().includes(journalSearchQuery.toLowerCase())
                )
                .map((j) => (
                  <div
                    key={j.id}
                    onClick={() => {
                      setSelectedJurnalDetail(j);
                    }}
                    className="p-3.5 bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline rounded-xl flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
                          {j.className}
                        </span>
                        <span className="text-xs font-medium text-m3-onSurface">{j.subject}</span>
                      </div>
                      <h4 className="font-semibold text-m3-onSurface text-xs mt-1">
                        {j.topic}
                      </h4>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <span className="text-xs text-m3-onSurfaceVariant block tabular-nums">
                        <span className="text-m3-primary font-medium">{getWIBDayName(j.date || j.timestamp)}</span>, {formatIndonesianDate(j.date || j.timestamp)}
                      </span>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyJournalSummary(j);
                          }}
                          className={`h-7 px-2 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer border ${
                            copiedWaId === j.id
                              ? "bg-m3-secondary text-m3-onSecondary border-m3-secondary"
                              : "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-outline"
                          }`}
                        >
                          <CopyMorph
                            copied={copiedWaId === j.id}
                            label="Copas WA"
                            copiedLabel="Tersalin"
                            iconClassName="w-3 h-3"
                            strokeWidth={1.5}
                          />
                        </button>
                        <span className="text-xs font-medium text-m3-primary">Lihat</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-m3-outline">
              <button
                type="button"
                onClick={() => {
                  setJournalFormData({
                    id: "",
                    category: "SMA",
                    className: "SMA Kelas 1",
                    classId: "SMA-1",
                    slotId: "",
                    subject: MATA_PELAJARAN[0],
                    topic: "",
                    notes: "",
                    date: todayWIBDateStr,
                    mediaUrl: "",
                    mediaLinks: [{ label: "Sesi Utama", url: "" }],
                    durationStr: "",
                    mediaType: "youtube",
                  });
                  setIsJournalModalOpen(true);
                }}
                className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} /> Tulis jurnal baru
              </button>

              <button
                type="button"
                onClick={() => setIsAllJournalsModalOpen(false)}
                className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 8: SELURUH MUTABAAH TAHFIDZ USTADZ                              */}
      {/* ===================================================================== */}
      {isAllMutabaahModalOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Arsip Mutabaah Tahfidz"
        >
          <div className="bg-m3-surface rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  <BookMarked className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base tabular-nums">Arsip mutabaah tahfidz ({totalMutabaahCount})</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Seluruh catatan setoran hafalan siswa yang dibimbing</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAllMutabaahModalOpen(false)}
                aria-label="Tutup arsip mutabaah"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Cari siswa, surat ayat, atau kelas..."
                value={mutabaahSearchQuery}
                onChange={(e) => setMutabaahSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
              />
            </div>

            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
              {myAllMutabaah
                .filter(
                  (m) =>
                    !mutabaahSearchQuery ||
                    m.studentName?.toLowerCase().includes(mutabaahSearchQuery.toLowerCase()) ||
                    m.suratAyat?.toLowerCase().includes(mutabaahSearchQuery.toLowerCase()) ||
                    m.className?.toLowerCase().includes(mutabaahSearchQuery.toLowerCase())
                )
                .map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setSelectedMutabaahDetail(m)}
                    className="w-full text-left p-3.5 bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline rounded-xl flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-m3-onSurface text-xs">
                          {m.studentName}
                        </span>
                        <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                          {m.predikat || "Mumtaz"}
                        </span>
                      </div>
                      <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                        {m.suratAyat}
                      </p>
                      <span className="text-xs text-m3-onSurfaceVariant">Kelas: {m.className}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs text-m3-onSurfaceVariant block tabular-nums">{m.date}</span>
                      <span className="text-xs font-medium text-m3-secondary">Lihat</span>
                    </div>
                  </button>
                ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-m3-outline">
              <button
                type="button"
                onClick={() => {
                  setMutabaahFormData({
                    id: "",
                    category: "SMA",
                    className: "SMA Kelas 1",
                    studentId: "",
                    studentName: "",
                    semester: 1,
                    pekan: 1,
                    suratAyat: "",
                    predikat: "Mumtaz",
                    date: todayWIBDateStr,
                  });
                  setIsMutabaahModalOpen(true);
                }}
                className="h-9 px-4 bg-m3-secondary hover:opacity-95 text-m3-onSecondary text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} /> Catat setoran baru
              </button>

              <button
                type="button"
                onClick={() => setIsAllMutabaahModalOpen(false)}
                className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 9: FORM TULIS JURNAL BARU                                       */}
      {/* ===================================================================== */}
      {isJournalModalOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[200] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tulis Jurnal Mengajar"
        >
          <div className="bg-m3-surface rounded-2xl max-w-lg w-full shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4 border-b border-m3-outline shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <PenTool className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Tulis jurnal mengajar</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Dokumentasikan progres KBM kelas hari ini</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsJournalModalOpen(false)}
                aria-label="Tutup form jurnal"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitJournal}
              className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3 sm:pt-4 overflow-y-auto flex-1 space-y-4"
            >
              {/* Quick Pick Jadwal yang Diampu Antum */}
              {myTaughtCombinations.length > 0 && (
                <div className="space-y-1.5 pb-2 border-b border-m3-outline">
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block">
                    Pilih cepat jadwal yang diampu:
                  </label>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                    {/* Kasyfu Syubhat Quick Shortcut */}
                    <button
                      type="button"
                      onClick={() => {
                        const nextMeeting =
                          SEED_KASYFU_SYUBHAT_TOPICS.find((t) => !coveredKasyfuMeetings.has(t.meetingNo)) ||
                          SEED_KASYFU_SYUBHAT_TOPICS[0];
                        setJournalFormData((prev) => ({
                          ...prev,
                          category: prev.category === "MTI" ? "MTI" : "MTI",
                          className: prev.className.includes("MTI") ? prev.className : "MTI - Angkatan 1",
                          classId: "MTI-1",
                          subject: "Aqidah 04 / Kasyfu Syubhat",
                          topic: `Pertemuan ${nextMeeting.meetingNo}: ${nextMeeting.title}`,
                          chapter: `Pertemuan ${nextMeeting.meetingNo}: ${nextMeeting.title}`,
                          pageOrAyah: nextMeeting.referencePage || "Hal. 583-585",
                          notes: nextMeeting.description
                            ? `${nextMeeting.description}${nextMeeting.subTopics?.length ? "\n\nSub-pembahasan:\n" + nextMeeting.subTopics.map((st) => "• " + st).join("\n") : ""}`
                            : "",
                          meetingNo: nextMeeting.meetingNo,
                          syllabusId: "syllabus_mti_1_aqidah_kasyfu_syubhat",
                        }));
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer border ${
                        isKasyfuSyubhatSubject
                          ? "bg-mti-navy text-white border-mti-navy"
                          : "bg-m3-surface text-m3-onSurface border-m3-outline hover:bg-m3-primaryContainer"
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Kasyfu Syubhat</span>
                      <span className="text-xs px-1.5 rounded bg-black/15 tabular-nums">
                        21 sesi
                      </span>
                    </button>

                    {myTaughtCombinations.map((combo, idx) => {
                      const isSelected =
                        journalFormData.className === combo.className &&
                        journalFormData.subject === combo.subject;
                      return (
                        <button
                          key={`quick-${idx}`}
                          type="button"
                          onClick={() => {
                            const autoMatch = findMatchingSyllabus(
                              allSyllabi,
                              combo.className,
                              combo.classId,
                              combo.subject
                            );
                            setJournalFormData({
                              ...journalFormData,
                              category: combo.category,
                              className: combo.className,
                              classId: combo.classId,
                              subject: combo.subject,
                              syllabusId: autoMatch ? autoMatch.id : "",
                              meetingNo: undefined,
                            });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer border ${
                            isSelected
                              ? "bg-mti-navy text-white border-mti-navy"
                              : "bg-m3-surface text-m3-onSurface border-m3-outline hover:bg-m3-surfaceLow"
                          }`}
                        >
                          <span>{combo.subject}</span>
                          <span
                            className={`text-xs px-1 rounded ${
                              isSelected ? "bg-white/20 text-white" : "text-m3-onSurfaceVariant"
                            }`}
                          >
                            {combo.className}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Jenjang
                  </label>
                  <select
                    value={journalFormData.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      const newClasses = getClassesForCategory(newCat);
                      const newSubs = getSubjectListForCategory(newCat);
                      setJournalFormData({
                        ...journalFormData,
                        category: newCat,
                        className: newClasses[0] || "",
                        subject: newSubs[0] || MATA_PELAJARAN[0],
                        syllabusId: "",
                        meetingNo: undefined,
                      });
                    }}
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                  >
                    {KATEGORI_SEKOLAH.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Kelas
                  </label>
                  <select
                    value={journalFormData.className}
                    onChange={(e) =>
                      setJournalFormData({
                        ...journalFormData,
                        className: e.target.value,
                        syllabusId: "",
                        meetingNo: undefined,
                      })
                    }
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                  >
                    {getClassesForCategory(journalFormData.category).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Mata pelajaran
                </label>
                <select
                  value={journalFormData.subject}
                  onChange={(e) =>
                    setJournalFormData({
                      ...journalFormData,
                      subject: e.target.value,
                      syllabusId: "",
                      meetingNo: undefined,
                    })
                  }
                  className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                >
                  {Array.from(
                    new Set([
                      ...(journalFormData.subject ? [journalFormData.subject] : []),
                      ...getSubjectListForCategory(journalFormData.category || "SMA"),
                    ])
                  ).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Syllabus Quick Picker & Kitab Selector */}
              {syllabiForCurrentClass.length > 0 && (
                <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-m3-onSurface font-medium text-xs">
                      <BookOpen className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                      <span>Integrasi silabus &amp; kitab rujukan</span>
                    </div>
                    {currentActiveSyllabus ? (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                        {currentActiveSyllabus.topics.length} pertemuan terstruktur
                      </span>
                    ) : (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline">
                        Opsional / mandiri
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                      Pilih silabus / kitab rujukan:
                    </label>
                    <select
                      value={currentActiveSyllabus ? currentActiveSyllabus.id : "none"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "none") {
                          setJournalFormData((prev) => ({
                            ...prev,
                            syllabusId: "none",
                            meetingNo: undefined,
                          }));
                        } else {
                          setJournalFormData((prev) => ({
                            ...prev,
                            syllabusId: val,
                            meetingNo: undefined,
                          }));
                        }
                      }}
                      className="w-full h-9 px-2.5 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                    >
                      <option value="none">Tanpa silabus (materi bebas / umum)</option>
                      {autoMatchedSyllabus && (
                        <optgroup label="Silabus sesuai mata pelajaran">
                          <option value={autoMatchedSyllabus.id}>
                            {autoMatchedSyllabus.kitabRujukan || autoMatchedSyllabus.subject}
                          </option>
                        </optgroup>
                      )}
                      <optgroup
                        label={
                          autoMatchedSyllabus
                            ? "Silabus kitab lain di kelas ini"
                            : "Daftar silabus kitab di kelas ini"
                        }
                      >
                        {syllabiForCurrentClass
                          .filter((s) => !autoMatchedSyllabus || s.id !== autoMatchedSyllabus.id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.kitabRujukan || s.subject}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>

                  {currentActiveSyllabus && (
                    <div>
                      <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                        Ambil topik pertemuan dari silabus:
                      </label>
                      <select
                        value={journalFormData.meetingNo || ""}
                        onChange={(e) => {
                          const mNo = Number(e.target.value);
                          if (!mNo) {
                            setJournalFormData((prev) => ({ ...prev, meetingNo: undefined }));
                            return;
                          }
                          const selectedTop = currentActiveSyllabus.topics.find((t) => t.meetingNo === mNo);
                          if (selectedTop) {
                            setJournalFormData((prev) => ({
                              ...prev,
                              topic: `Pertemuan ${selectedTop.meetingNo}: ${selectedTop.title}`,
                              pageOrAyah: selectedTop.referencePage || prev.pageOrAyah,
                              notes:
                                prev.notes ||
                                selectedTop.description ||
                                selectedTop.subTopics?.join(", ") ||
                                "",
                              syllabusId: currentActiveSyllabus.id,
                              meetingNo: selectedTop.meetingNo,
                            }));
                          }
                        }}
                        className="w-full h-9 px-2.5 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                      >
                        <option value="">Pilih topik pertemuan dari silabus</option>
                        {currentActiveSyllabus.topics.map((t) => (
                          <option key={t.meetingNo} value={t.meetingNo}>
                            Pertemuan {t.meetingNo}: {t.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {(journalFormData.category === "MTI" ||
                journalFormData.category === "SMA" ||
                journalFormData.category === "Marwah" ||
                Boolean(findMuqorrorForSubject(journalFormData.subject))) && (
                <MuqorrorJournalShortcut
                  subject={journalFormData.subject}
                  category={journalFormData.category}
                  activeSyllabus={currentActiveSyllabus}
                  coveredMeetingNos={coveredActiveSyllabusMeetings}
                  currentMeetingNo={journalFormData.meetingNo}
                  onApplyTopic={(payload) => {
                    setJournalFormData((prev) => ({
                      ...prev,
                      subject: payload.subject || prev.subject,
                      topic: payload.topic,
                      chapter: payload.chapter || payload.topic,
                      pageOrAyah: payload.pageOrAyah || prev.pageOrAyah,
                      notes: payload.notes ? payload.notes : prev.notes,
                      meetingNo: payload.meetingNo ?? prev.meetingNo,
                      syllabusId: payload.syllabusId || prev.syllabusId,
                    }));
                    toast.success("Capaian materi muqorror dimuat ke form jurnal!");
                  }}
                />
              )}

              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Topik / materi pembahasan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bab 3 - Isim Isyarah & Latihan Soal"
                  value={journalFormData.topic}
                  onChange={(e) =>
                    setJournalFormData({ ...journalFormData, topic: e.target.value })
                  }
                  className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-7">
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1 truncate">
                    Halaman / capaian ayat
                  </label>
                  <input
                    type="text"
                    placeholder="Hal 12-18 / Ayat 1-10"
                    value={journalFormData.pageOrAyah || ""}
                    onChange={(e) =>
                      setJournalFormData({ ...journalFormData, pageOrAyah: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  />
                </div>

                <div className="col-span-5">
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1 truncate">
                    Siswa hadir
                  </label>
                  <input
                    type="number"
                    placeholder="Contoh: 18"
                    value={journalFormData.attendanceCount || ""}
                    onChange={(e) =>
                      setJournalFormData({ ...journalFormData, attendanceCount: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary tabular-nums"
                  />
                </div>
              </div>

              <MtiJournalAttendanceSection
                className={journalFormData.className}
                date={journalFormData.date || todayWIBDateStr}
                onRecordsChange={setMtiAttendanceRecords}
                onPresentCountChange={handleMtiPresentCountSync}
              />

              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Catatan progres siswa (opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Siswa antusias, tugas halaman 24 dikerjakan di kelas."
                  value={journalFormData.notes}
                  onChange={(e) =>
                    setJournalFormData({ ...journalFormData, notes: e.target.value })
                  }
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Kendala KBM (jika ada)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Beberapa siswa terlambat"
                    value={journalFormData.obstacle || ""}
                    onChange={(e) =>
                      setJournalFormData({ ...journalFormData, obstacle: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Solusi / tindak lanjut
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Diberikan teguran & review ringkas"
                    value={journalFormData.solution || ""}
                    onChange={(e) =>
                      setJournalFormData({ ...journalFormData, solution: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Tanggal KBM
                </label>
                <input
                  type="date"
                  value={journalFormData.date}
                  onChange={(e) =>
                    setJournalFormData({ ...journalFormData, date: e.target.value })
                  }
                  className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface tabular-nums"
                />
              </div>

              {renderRecordingLinksEditor()}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJournalModalOpen(false)}
                  className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingJournal}
                  className="h-9 px-5 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {submittingJournal && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
                  <span>Simpan jurnal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 10: FORM INPUT MUTABAAH TAHFIDZ BARU                             */}
      {/* ===================================================================== */}
      {isMutabaahModalOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[200] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Catat Mutabaah Tahfidz"
        >
          <div className="bg-m3-surface rounded-2xl max-w-lg w-full shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4 border-b border-m3-outline shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">Catat mutabaah tahfidz</h3>
                  <p className="text-xs text-m3-onSurfaceVariant">Input setoran hafalan Al-Qur&apos;an siswa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMutabaahModalOpen(false)}
                aria-label="Tutup form mutabaah"
                className="p-2 hover:bg-m3-surfaceLow rounded-full text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitMutabaah}
              className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3 sm:pt-4 overflow-y-auto flex-1 space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Jenjang
                  </label>
                  <select
                    value={mutabaahFormData.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      const newClasses = getClassesForCategory(newCat);
                      setMutabaahFormData({
                        ...mutabaahFormData,
                        category: newCat,
                        className: newClasses[0] || "",
                        studentId: "",
                        studentName: "",
                      });
                    }}
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                  >
                    {KATEGORI_SEKOLAH.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Kelas
                  </label>
                  <select
                    value={mutabaahFormData.className}
                    onChange={(e) =>
                      setMutabaahFormData({
                        ...mutabaahFormData,
                        className: e.target.value,
                        studentId: "",
                        studentName: "",
                      })
                    }
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                  >
                    {getClassesForCategory(mutabaahFormData.category).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Nama siswa *
                </label>
                <select
                  required
                  value={mutabaahFormData.studentId}
                  onChange={(e) => {
                    const stId = e.target.value;
                    const found = classStudents.find((s) => s.id === stId);
                    setMutabaahFormData({
                      ...mutabaahFormData,
                      studentId: stId,
                      studentName: found ? found.name : "",
                    });
                  }}
                  className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                >
                  <option value="">Pilih siswa</option>
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Semester
                  </label>
                  <select
                    value={mutabaahFormData.semester}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, semester: Number(e.target.value) })
                    }
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  >
                    <option value={1}>Semester 1 (Ganjil)</option>
                    <option value={2}>Semester 2 (Genap)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Pekan pertemuan
                  </label>
                  <select
                    value={mutabaahFormData.pekan}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, pekan: Number(e.target.value) })
                    }
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  >
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((p) => (
                      <option key={p} value={p}>
                        Pekan ke-{p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Surat &amp; ayat yang disetor *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: An-Naba' 1-20 (Halaman 582)"
                  value={mutabaahFormData.suratAyat}
                  onChange={(e) =>
                    setMutabaahFormData({ ...mutabaahFormData, suratAyat: e.target.value })
                  }
                  className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Predikat kelancaran
                  </label>
                  <select
                    value={mutabaahFormData.predikat}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, predikat: e.target.value })
                    }
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface"
                  >
                    {TAHFIZH_PREDIKAT.filter((p) => p.code !== "-").map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                    Tanggal setoran
                  </label>
                  <input
                    type="date"
                    value={mutabaahFormData.date}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, date: e.target.value })
                    }
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsMutabaahModalOpen(false)}
                  className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingMutabaah}
                  className="h-9 px-5 bg-m3-secondary hover:opacity-95 text-m3-onSecondary text-xs font-medium rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {submittingMutabaah && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
                  <span>Simpan setoran</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
