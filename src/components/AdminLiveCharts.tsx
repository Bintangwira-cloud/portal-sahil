"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Users,
  Wallet,
  GraduationCap,
  ChevronRight,
  ChevronLeft,
  ArrowLeftRight,
  RefreshCw,
  Clock,
  AlertCircle,
  Package,
  Megaphone,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  BookOpen,
  UserCheck,
  CheckCheck,
  Copy,
  MessageSquare,
  Send,
  ExternalLink,
  Filter,
  CheckCircle2,
  Phone,
  Edit3,
  Search,
  Check,
  X,
  TrendingUp,
  Trophy,
  BarChart2,
  Award,
  Activity,
  FileText,
  PieChart as PieChartIcon,
  Coffee,
} from "lucide-react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  limit,
  orderBy,
  updateDoc,
  doc,
} from "firebase/firestore";
import {
  getWIBDate,
  getWIBDateString,
  getWIBDayName,
  formatIndonesianDate,
  getWIBWeekInfo,
  WeekInfo,
  WeekDayInfo,
  formatIndonesianMonthYear,
} from "@/lib/utils/date";
import { normalizeClassName, normalizeTeacherName, matchSlotsToJournals } from "@/lib/constants";
import { updateUserPhoneAction } from "@/app/actions/user-actions";

// =========================================================================
// 📊 INTERFACE DATA REALTIME & ANALITIK BENTO
// =========================================================================
interface AttendanceSummary {
  hadir: number;
  terlambat: number;
  izin: number;
  alpa: number;
  totalSiswa: number;
  guruHadir: number;
  totalGuru: number;
  jurnalCount: number;
  tugasAktif: number;
  tugasSubmitted: number;
  kasTerkumpul: number;
  targetKas: number;
  kasPending: number;
}

export interface MissingJournalItem {
  id: string;
  date: string;
  dayName: string;
  className: string;
  subject: string;
  teacherName: string;
  timeSlot?: string;
}

export interface TeacherJournalStatus {
  teacherId?: string;
  teacherName: string;
  phone?: string;
  totalScheduled: number;
  totalFilled: number;
  missingItems: MissingJournalItem[];
  filledItems: MissingJournalItem[];
  missingByDay: Record<string, MissingJournalItem[]>;
  dayBreakdown: Record<string, { total: number; filled: number; missing: number }>;
}

interface TrendDay {
  day: string;
  tepatWaktu: number;
  terlambat: number;
  izin: number;
}

interface FinanceCategory {
  category: string;
  amount: number;
  target: number;
  color: string;
  count: number;
}

interface ClassPerformanceItem {
  id: string;
  name: string;
  angkatan: string;
  kehadiran: number;
  jurnalSelesai: number;
  rataNilai: number;
  status: "Unggul" | "Optimal" | "Perlu Pantau";
  statusColor: string;
}

interface ActiveTapItem {
  id: string;
  kitab: string;
  bab: string;
  pengampu: string;
  targetClass: string;
  deadline: string;
  color: string;
  totalSoal: number;
  submissions: number;
}

interface RecentActivityItem {
  id: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  timeAgo: string;
  type: "kbm" | "absen" | "keuangan" | "tugas";
  avatarBg: string;
  statusBadge: { text: string; bg: string; textCol: string };
}

const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);
};

/**
 * Resolves teacher string from schedules to registered teacher users in database.
 * Prevents phantom names (like 'Ust. Lc', 'Ust. S') and eliminates duplicate aliases.
 */
export function extractOfficialTeachers(rawTeacher: string, registeredTeachers: any[]): any[] {
  if (
    !rawTeacher ||
    rawTeacher === "-" ||
    rawTeacher.toLowerCase() === "kosong" ||
    rawTeacher.toLowerCase() === "null" ||
    rawTeacher.toLowerCase().includes("istirahat") ||
    rawTeacher.toLowerCase().includes("pulang")
  ) {
    return [];
  }

  // Split ONLY on '/' or ' dan ' or '&' (NEVER by comma ',' which separates academic degrees)
  const rawParts = rawTeacher
    .split(/[/]|(?:\s+dan\s+)|(?:&)/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const resolved: any[] = [];

  rawParts.forEach((part) => {
    let clean = part.replace(/dan\s+team.*|dan\s+tim.*|team\s+tahfizh/i, "").trim();
    if (!clean) return;

    // Filter out standalone degrees / initials
    const degreesOnly = /^(lc|s\.pd|s\.t|s\.e|s\.or|s\.ag|m\.pd|m\.ag|b\.a|drs|s|e|t)\.?$/i;
    if (degreesOnly.test(clean)) return;

    const lower = clean.toLowerCase();

    // Match against registered teachers in database
    const matched = registeredTeachers.find((t) => {
      const tName = (t.name || "").toLowerCase();
      if (lower.includes("bintang") && tName.includes("bintang")) return true;
      if ((lower.includes("shamim") || lower.includes("hanif")) && (tName.includes("shamim") || tName.includes("hanif"))) return true;
      if ((lower.includes("nur udin") || lower.includes("nurudin") || lower.includes("nur uddin")) && (tName.includes("nur udin") || tName.includes("nurudin"))) return true;
      if (lower.includes("sujarwoto") && tName.includes("sujarwoto")) return true;
      if ((lower.includes("ryan") || lower.includes("ahnaf")) && (tName.includes("ryan") || tName.includes("ahnaf"))) return true;
      if ((lower.includes("dzulfikar") || lower.includes("zulfikar") || lower.includes("abu ibrahim")) && (tName.includes("dzulfikar") || tName.includes("zulfikar"))) return true;
      // Separate Ust. Uwais Dzubyan (MTI) and Ustadzah Maryam Dzubyan (SD)
      if (lower.includes("uwais") && (tName.includes("uwais") || (t.email && t.email.includes("uwais")))) return true;
      if (lower.includes("maryam") && tName.includes("maryam")) return true;
      if (lower.includes("izzul") && tName.includes("izzul")) return true;
      if (lower.includes("farida") && tName.includes("farida")) return true;
      if ((lower.includes("nisa") || lower.includes("taqina")) && (tName.includes("nisa") || tName.includes("taqina"))) return true;
      if ((lower.includes("ayunda") || lower.includes("risma")) && (tName.includes("ayunda") || tName.includes("risma"))) return true;
      if (lower.includes("faiz") && tName.includes("faiz")) return true;
      if (lower.includes("arifin") && tName.includes("arifin")) return true;
      if (lower.includes("hasyim") && tName.includes("hasyim")) return true;
      if (lower.includes("bayu") && tName.includes("bayu")) return true;
      if (lower.includes("fajar") && tName.includes("fajar")) return true;
      if (lower.includes("rifan") && tName.includes("rifan")) return true;
      if (lower.includes("mohhamad") && tName.includes("mohhamad")) return true;
      return false;
    });

    if (matched) {
      const officialName = normalizeTeacherName(matched.name || clean);
      const matchedTeacherObj = {
        ...matched,
        name: officialName,
      };
      if (!resolved.some((r) => r.name === matchedTeacherObj.name)) {
        resolved.push(matchedTeacherObj);
      }
    } else {
      const norm = normalizeTeacherName(clean);
      if (norm && norm !== "-" && !degreesOnly.test(norm.replace(/^ust(\.|\s+)/i, "").trim())) {
        if (!resolved.some((r) => r.name === norm)) {
          resolved.push({
            id: undefined,
            name: norm,
            phone: "",
            email: "",
          });
        }
      }
    }
  });

  return resolved;
}

// =========================================================================
// 🌐 CONTEXT & PROVIDER UNTUK DASHBOARD ADMIN REALTIME
// =========================================================================
interface AdminDashboardContextType {
  timeframe: "today" | "7days" | "month";
  setTimeframe: (t: "today" | "7days" | "month") => void;
  selectedClassFilter: string;
  setSelectedClassFilter: (c: string) => void;
  loading: boolean;
  isRefreshing: boolean;
  isMounted: boolean;
  allSchedules: any[];
  allTeachers: any[];
  setAllTeachers: React.Dispatch<React.SetStateAction<any[]>>;
  allDailyProgress: any[];
  allKaldikEvents: any[];
  jurnalWidgetTimeframe: "hari_ini" | "minggu_ini" | "bulan_ini";
  setJurnalWidgetTimeframe: (tf: "hari_ini" | "minggu_ini" | "bulan_ini") => void;
  jurnalSelectedMonth: string;
  setJurnalSelectedMonth: (m: string) => void;
  availableJournalMonths: { value: string; label: string }[];
  jurnalWeekOffset: number;
  setJurnalWeekOffset: (offset: number) => void;
  jurnalViewMode: "cards" | "matrix";
  setJurnalViewMode: (mode: "cards" | "matrix") => void;
  jurnalStatusFilter: "semua" | "belum" | "lengkap";
  setJurnalStatusFilter: (st: "semua" | "belum" | "lengkap") => void;
  jurnalSearchTerm: string;
  setJurnalSearchTerm: (s: string) => void;
  editingPhoneTeacher: TeacherJournalStatus | null;
  setEditingPhoneTeacher: (t: TeacherJournalStatus | null) => void;
  phoneInput: string;
  setPhoneInput: (p: string) => void;
  isSavingPhone: boolean;
  toastMsg: string | null;
  setToastMsg: (msg: string | null) => void;
  summary: AttendanceSummary;
  weeklyTrend: TrendDay[];
  financeBreakdown: FinanceCategory[];
  classPerformance: ClassPerformanceItem[];
  activeTaps: ActiveTapItem[];
  recentActivities: RecentActivityItem[];
  handleManualRefresh: () => void;
  handleOpenEditPhone: (t: TeacherJournalStatus) => void;
  handleSaveTeacherPhone: () => Promise<void>;
  handleSendWaReminder: (t: TeacherJournalStatus) => void;
  handleCopyReminder: (t: TeacherJournalStatus) => void;
  handleCopyAllWeeklyDigest: () => void;
  unfilledJournalsData: {
    missingCount: number;
    missingTeachersCount: number;
    completedTeachersCount: number;
    totalScheduledTeachers: number;
    totalScheduledSessions: number;
    totalFilledSessions: number;
    complianceRate: number;
    teacherList: TeacherJournalStatus[];
    allTrackedTeachers: TeacherJournalStatus[];
    targetDates: { dateStr: string; dayName: string }[];
    weekInfo: WeekInfo;
    isTodayHoliday?: boolean;
    todayHoliday?: any;
  };
  filteredTeachers: TeacherJournalStatus[];
  filteredClasses: ClassPerformanceItem[];
  totalPresensi: number;
  onTimePercentage: number;
  kasPercent: number;
  attendanceBreakdown: { name: string; value: number; color: string }[];
}

const AdminDashboardContext = createContext<AdminDashboardContextType | null>(null);

export function useAdminDashboard() {
  const ctx = useContext(AdminDashboardContext);
  if (!ctx) {
    throw new Error("useAdminDashboard must be used within an AdminLiveChartsProvider");
  }
  return ctx;
}

export function AdminLiveChartsProvider({ children }: { children: React.ReactNode }) {
  const [timeframe, setTimeframe] = useState<"today" | "7days" | "month">("today");
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Raw collections for Journal Monitor Widget
  const [allSchedules, setAllSchedules] = useState<any[]>([]);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  const [allDailyProgress, setAllDailyProgress] = useState<any[]>([]);
  const [allKaldikEvents, setAllKaldikEvents] = useState<any[]>([]);
  const [jurnalWidgetTimeframe, setJurnalWidgetTimeframe] = useState<"hari_ini" | "minggu_ini" | "bulan_ini">("hari_ini");
  const [jurnalSelectedMonth, setJurnalSelectedMonth] = useState<string>(() => getWIBDateString().slice(0, 7));
  const [jurnalWeekOffset, setJurnalWeekOffset] = useState<number>(0);
  const [jurnalViewMode, setJurnalViewMode] = useState<"cards" | "matrix">("cards");
  const [jurnalStatusFilter, setJurnalStatusFilter] = useState<"semua" | "belum" | "lengkap">("belum");
  const [jurnalSearchTerm, setJurnalSearchTerm] = useState("");
  const [editingPhoneTeacher, setEditingPhoneTeacher] = useState<TeacherJournalStatus | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Auto-detect timeframe query parameter from URL (e.g. /dashboard?timeframe=minggu_ini)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tf = params.get("timeframe") || params.get("tab");
      if (tf === "minggu_ini" || tf === "pengingat_mingguan") {
        setJurnalWidgetTimeframe("minggu_ini");
      }
    }
  }, []);

  // State Data Firestore Riil
  const [summary, setSummary] = useState<AttendanceSummary>({
    hadir: 0,
    terlambat: 0,
    izin: 0,
    alpa: 0,
    totalSiswa: 0,
    guruHadir: 0,
    totalGuru: 0,
    jurnalCount: 0,
    tugasAktif: 0,
    tugasSubmitted: 0,
    kasTerkumpul: 0,
    targetKas: 0,
    kasPending: 0,
  });

  const [weeklyTrend, setWeeklyTrend] = useState<TrendDay[]>([]);
  const [financeBreakdown, setFinanceBreakdown] = useState<FinanceCategory[]>([]);
  const [classPerformance, setClassPerformance] = useState<ClassPerformanceItem[]>([]);
  const [activeTaps, setActiveTaps] = useState<ActiveTapItem[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivityItem[]>([]);

  const isDateHoliday = useCallback((dateStr: string, targetClassOrLevel?: string) => {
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
  }, [allKaldikEvents]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // =========================================================================
  // 🔄 FETCH SEMUA DATA DARI FIREBASE FIRESTORE SECARA REAL-TIME
  // =========================================================================
  const fetchFirebaseData = useCallback(async () => {
    const db = getDb();
    if (!db) {
      setLoading(false);
      return;
    }

    try {
      const todayStr = getWIBDateString();
      const nowWIB = getWIBDate();

      // Hitung tanggal batas rentang waktu
      const sevenDaysAgoDate = getWIBDate();
      sevenDaysAgoDate.setDate(sevenDaysAgoDate.getDate() - 6);
      const sevenDaysAgoStr = getWIBDateString(sevenDaysAgoDate);

      const monthAgoDate = getWIBDate();
      monthAgoDate.setDate(monthAgoDate.getDate() - 29);
      const monthAgoStr = getWIBDateString(monthAgoDate);

      const targetStartDate =
        timeframe === "today"
          ? todayStr
          : timeframe === "7days"
          ? sevenDaysAgoStr
          : monthAgoStr;

      // ---------------------------------------------------------------------
      // 🚀 HIGH-PERFORMANCE CONCURRENT FETCH (Semua Query Paralel Sekaligus)
      // ---------------------------------------------------------------------
      const [
        snapSiswaRes,
        snapGuruRes,
        snapAbsenRes,
        snapIzinRes,
        snapSchedulesRes,
        snapTeacherAttRes,
        snapMutabaahRes,
        snapJurnalRes,
        snapQuizzesRes,
        snapAnswersRes,
        snapAssignmentsRes,
        snapInvoicesRes,
        snapTrendRes,
        snapKaldikRes,
      ] = await Promise.allSettled([
        getDocs(query(collection(db, "users"), where("role", "==", "siswa"))),
        getDocs(query(collection(db, "users"), where("role", "in", ["guru", "wali_kelas", "admin"]))),
        getDocs(
          timeframe === "today"
            ? query(collection(db, "attendance"), where("date", "==", todayStr))
            : query(collection(db, "attendance"), where("date", ">=", targetStartDate))
        ),
        getDocs(query(collection(db, "leave_requests"), where("status", "in", ["disetujui", "approved", "pending"]), limit(100))),
        getDocs(query(collection(db, "schedules"))),
        getDocs(query(collection(db, "teacher_attendance"), limit(100))),
        getDocs(query(collection(db, "mutabaah_tahfizh"), limit(100))),
        getDocs(query(collection(db, "daily_progress"), orderBy("date", "desc"), limit(300))),
        getDocs(query(collection(db, "quizzes"), limit(30))),
        getDocs(query(collection(db, "student_answers"), limit(100))),
        getDocs(query(collection(db, "assignments"), limit(30))),
        getDocs(query(collection(db, "invoices"), limit(100))),
        getDocs(query(collection(db, "attendance"), where("date", ">=", sevenDaysAgoStr))),
        getDocs(collection(db, "kaldik")),
      ]);

      // 1. DATA PENGGUNA (TOTAL SISWA & TOTAL GURU)
      let totalSiswaCount = 0;
      let totalGuruCount = 0;
      const classMap: Record<string, { hadir: number; total: number; jurnals: number; studentsCount: number }> = {};
      const uniqueClassSet = new Set<string>();

      if (snapSiswaRes.status === "fulfilled") {
        const snapSiswa = snapSiswaRes.value;
        totalSiswaCount = snapSiswa.docs.length;
        snapSiswa.docs.forEach((doc) => {
          const d = doc.data();
          const rawClass = d.className || d.kelas || d.halaqah;
          const rawCat = d.category;
          if (rawClass) {
            const canonical = normalizeClassName(rawClass, rawCat);
            if (canonical && canonical !== "Umum") {
              uniqueClassSet.add(canonical);
              if (!classMap[canonical]) {
                classMap[canonical] = { hadir: 0, total: 0, jurnals: 0, studentsCount: 0 };
              }
              classMap[canonical].studentsCount++;
            }
          }
        });
      }

      if (snapGuruRes.status === "fulfilled") {
        const snapGuru = snapGuruRes.value;
        totalGuruCount = snapGuru.docs.length;
        const teacherMap = new Map<string, any>();
        snapGuru.docs.forEach((d) => {
          const data = { id: d.id, ...d.data() } as any;
          const normName = normalizeTeacherName(data.name || "");
          const currentPhone = data.phone || data.whatsapp || data.noHp || "";
          if (!teacherMap.has(normName)) {
            teacherMap.set(normName, data);
          } else {
            const existing = teacherMap.get(normName);
            const existingPhone = existing.phone || existing.whatsapp || existing.noHp || "";
            if (!existingPhone && currentPhone) {
              teacherMap.set(normName, data);
            }
          }
        });
        setAllTeachers(Array.from(teacherMap.values()));
      }

      // 2. PRESENSI SISWA (HARI INI / RENTANG WAKTU)
      let hadirCount = 0;
      let terlambatCount = 0;
      let izinCount = 0;
      let alpaCount = 0;

      const studentsCountedIzin = new Set<string>();

      if (snapAbsenRes.status === "fulfilled") {
        snapAbsenRes.value.docs.forEach((doc) => {
          const d = doc.data();
          const st = (d.status || "").toLowerCase();
          const rawClass = d.className || d.kelas || d.halaqah;
          const rawCat = d.category;

          if (rawClass) {
            const canonical = normalizeClassName(rawClass, rawCat);
            if (canonical && canonical !== "Umum") {
              uniqueClassSet.add(canonical);

              if (!classMap[canonical]) {
                classMap[canonical] = { hadir: 0, total: 0, jurnals: 0, studentsCount: 0 };
              }
              classMap[canonical].total++;

              if (st === "hadir" || st === "tepat_waktu" || st === "hadir_rekaman") {
                hadirCount++;
                classMap[canonical].hadir++;
              } else if (st === "terlambat") {
                terlambatCount++;
              } else if (st === "izin" || st === "sakit") {
                izinCount++;
                if (d.studentId) studentsCountedIzin.add(d.studentId);
              } else if (st === "alpa") {
                alpaCount++;
              }
            }
          }
        });
      }

      // 3. PERIZINAN AKTIF (LEAVE REQUESTS)
      if (snapIzinRes.status === "fulfilled") {
        snapIzinRes.value.docs.forEach((doc) => {
          const d = doc.data();
          if (d.startDate && d.endDate && todayStr >= d.startDate && todayStr <= d.endDate) {
            if (!d.studentId || !studentsCountedIzin.has(d.studentId)) {
              izinCount++;
              if (d.studentId) studentsCountedIzin.add(d.studentId);
            }
          }
        });
      }

      // 4. KESIAPAN USTADZ & JURNAL KBM HARI INI
      let guruHadirCount = 0;
      let jurnalCount = 0;
      const recentJurnalList: any[] = [];
      const recentTeacherAttList: any[] = [];
      const recentMutabaahList: any[] = [];

      if (snapSchedulesRes.status === "fulfilled") {
        const loadedSchedules: any[] = [];
        snapSchedulesRes.value.docs.forEach((doc) => {
          loadedSchedules.push({ id: doc.id, ...doc.data() });
        });
        setAllSchedules(loadedSchedules);
      }

      if (snapTeacherAttRes.status === "fulfilled") {
        snapTeacherAttRes.value.docs.forEach((doc) => {
          const d = doc.data();
          if (d.date === todayStr && (d.status === "hadir" || d.status === "tepat_waktu")) {
            guruHadirCount++;
          }
          recentTeacherAttList.push({ id: doc.id, ...d });
        });
      }

      if (snapMutabaahRes.status === "fulfilled") {
        snapMutabaahRes.value.docs.forEach((doc) => {
          recentMutabaahList.push({ id: doc.id, ...doc.data() });
        });
      }

      if (snapJurnalRes.status === "fulfilled") {
        const loadedJurnals: any[] = [];
        snapJurnalRes.value.docs.forEach((doc) => {
          const d = doc.data();
          loadedJurnals.push({ id: doc.id, ...d });
          if (d.date === todayStr) {
            jurnalCount++;
          }
          const rawClass = d.className || d.kelas;
          const rawCat = d.category;
          if (rawClass) {
            const canonical = normalizeClassName(rawClass, rawCat);
            if (canonical && canonical !== "Umum") {
              uniqueClassSet.add(canonical);
              if (!classMap[canonical]) {
                classMap[canonical] = { hadir: 0, total: 0, jurnals: 0, studentsCount: 0 };
              }
              classMap[canonical].jurnals++;
            }
          }
          recentJurnalList.push({ id: doc.id, ...d });
        });
        setAllDailyProgress(loadedJurnals);
      }

      // 4.1 KALENDER AKADEMIK (LIBUR RESMI)
      if (snapKaldikRes && snapKaldikRes.status === "fulfilled") {
        const kaldikItems = snapKaldikRes.value.docs.map((doc) => {
          const d = doc.data();
          return {
            id: doc.id,
            title: d.title || "",
            startDate: d.startDate || "",
            endDate: d.endDate || d.startDate || "",
            type: d.type || "kegiatan",
            description: d.notes || d.description || "",
          };
        });
        setAllKaldikEvents(kaldikItems);
      }

      // 5. TUGAS AKTIF & TAP (ASSIGNMENTS, QUIZZES, STUDENT ANSWERS)
      let activeTapList: ActiveTapItem[] = [];
      let totalSubmittedCount = 0;
      let allAssignments: any[] = [];
      const classScores: Record<string, { totalScore: number; count: number }> = {};
      const recentAssignmentList: any[] = [];

      const quizMap: Record<string, any> = {};
      if (snapQuizzesRes.status === "fulfilled") {
        snapQuizzesRes.value.docs.forEach((d) => {
          quizMap[d.id] = d.data();
        });
      }

      const submissionMap: Record<string, number> = {};
      if (snapAnswersRes.status === "fulfilled") {
        snapAnswersRes.value.docs.forEach((doc) => {
          const d = doc.data();
          if (d.assignmentId) {
            submissionMap[d.assignmentId] = (submissionMap[d.assignmentId] || 0) + 1;
          }
          if (d.quizId) {
            submissionMap[d.quizId] = (submissionMap[d.quizId] || 0) + 1;
          }
          const rawClass = d.className || d.kelas;
          const rawCat = d.category;
          if (rawClass) {
            const canonical = normalizeClassName(rawClass, rawCat);
            if (canonical && canonical !== "Umum") {
              if (!classScores[canonical]) classScores[canonical] = { totalScore: 0, count: 0 };
              if (typeof d.score === "number") {
                classScores[canonical].totalScore += d.score;
                classScores[canonical].count++;
              }
            }
          }
        });
      }

      if (snapAssignmentsRes.status === "fulfilled") {
        const colors = [
          "bg-m3-surfaceLow",
          "bg-m3-surfaceLow",
          "bg-m3-surfaceLow",
          "bg-m3-surfaceLow",
        ];

        allAssignments = snapAssignmentsRes.value.docs.map((doc) => {
          const d = doc.data();
          recentAssignmentList.push({ id: doc.id, ...d });
          const quiz = quizMap[d.quizId] || {};

          const questionCount = Array.isArray(d.questions)
            ? d.questions.length
            : Array.isArray(quiz.questions)
            ? quiz.questions.length
            : Number(d.totalSoal) || (quiz.questions ? Object.keys(quiz.questions).length : 10);

          const subs =
            submissionMap[doc.id] ||
            (d.quizId ? submissionMap[d.quizId] : 0) ||
            Number(d.submissionCount) ||
            (Array.isArray(d.submissions) ? d.submissions.length : 0);
          totalSubmittedCount += subs;

          const subjectName = d.quizTitle || d.subject || quiz.subject || "Tugas Belajar";
          const topicName = d.temaPembahasan || quiz.title || d.title || d.bab || d.targetClass || "Asesmen Mandiri";
          const teacher = normalizeTeacherName(d.teacherName || quiz.ustadzName || d.guru || "Ustadz Pengampu");

          let deadlineStr = "Aktif";
          if (d.deadline) {
            deadlineStr = String(d.deadline);
          } else if (d.dueDate) {
            deadlineStr = String(d.dueDate);
          } else if (d.timestamp) {
            const dt = getWIBDate(d.timestamp);
            deadlineStr = `${dt.getDate()}/${dt.getMonth() + 1}`;
          }

          return {
            id: doc.id,
            kitab: subjectName.toUpperCase(),
            bab: topicName,
            pengampu: teacher,
            targetClass: d.targetClass || "Semua Siswa",
            deadline: deadlineStr,
            totalSoal: questionCount,
            submissions: subs,
            status: d.status || "aktif",
            timestamp: d.timestamp || 0,
          };
        });

        activeTapList = allAssignments
          .filter((item) => item.status !== "ditutup")
          .sort((a, b) => b.timestamp - a.timestamp)
          .map((item, idx) => ({
            ...item,
            color: colors[idx % colors.length],
          }));
      }

      // 6. KEUANGAN & INVOICES (SPP, BUKU, SERAGAM, DAUROH)
      let totalKasTerkumpul = 0;
      let totalKasPending = 0;
      let sppAmount = 0;
      let sppCount = 0;
      let kitabAmount = 0;
      let kitabCount = 0;
      let seragamAmount = 0;
      let seragamCount = 0;
      let daurohAmount = 0;
      let daurohCount = 0;
      const recentInvoices: any[] = [];

      if (snapInvoicesRes.status === "fulfilled") {
        snapInvoicesRes.value.docs.forEach((doc) => {
          const inv = doc.data();
          const amt = Number(inv.amount) || 0;
          const status = inv.status || "";
          const type = (inv.type || inv.category || "").toLowerCase();

          if (status === "Lunas" || status === "lunas" || status === "paid") {
            totalKasTerkumpul += amt;
            recentInvoices.push({ id: doc.id, ...inv });
            if (type.includes("spp") || type.includes("syahriyah")) {
              sppAmount += amt;
              sppCount++;
            } else if (type.includes("kitab") || type.includes("buku") || type.includes("modul")) {
              kitabAmount += amt;
              kitabCount++;
            } else if (type.includes("seragam")) {
              seragamAmount += amt;
              seragamCount++;
            } else {
              daurohAmount += amt;
              daurohCount++;
            }
          } else if (status === "Aktif" || status === "Pending" || status === "pending") {
            totalKasPending += amt;
          }
        });
      }

      const targetKas =
        totalKasTerkumpul > 0
          ? Math.round((totalKasTerkumpul + totalKasPending) * 1.1)
          : 50000000;

      setFinanceBreakdown([
        { category: "SPP Syahriyah", amount: sppAmount, target: Math.round(sppAmount * 1.15) || 30000000, color: "#D3E4FF", count: sppCount },
        { category: "Kitab & Modul", amount: kitabAmount, target: Math.round(kitabAmount * 1.1) || 10000000, color: "#E4F8EB", count: kitabCount },
        { category: "Uang Seragam", amount: seragamAmount, target: Math.round(seragamAmount * 1.2) || 8000000, color: "#EAE4FF", count: seragamCount },
        { category: "Dauroh Ilmiah", amount: daurohAmount, target: Math.round(daurohAmount * 1.1) || 5000000, color: "#FFE382", count: daurohCount },
      ]);

      // 7. TREN HISTORIS 7 HARI PRESENSI
      const daysShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
      const trendList: TrendDay[] = [];

      if (snapTrendRes.status === "fulfilled") {
        const dateAgg: Record<string, { hadir: number; terlambat: number; izin: number }> = {};
        snapTrendRes.value.docs.forEach((doc) => {
          const d = doc.data();
          const dt = d.date;
          const st = (d.status || "").toLowerCase();
          if (!dateAgg[dt]) dateAgg[dt] = { hadir: 0, terlambat: 0, izin: 0 };
          if (st === "hadir" || st === "tepat_waktu") dateAgg[dt].hadir++;
          else if (st === "terlambat") dateAgg[dt].terlambat++;
          else if (st === "izin" || st === "sakit") dateAgg[dt].izin++;
        });

        for (let i = 6; i >= 0; i--) {
          const tDate = getWIBDate();
          tDate.setDate(tDate.getDate() - i);
          const tDateStr = getWIBDateString(tDate);
          const dayName = daysShort[tDate.getDay()];

          const agg = dateAgg[tDateStr] || {
            hadir: 0,
            terlambat: 0,
            izin: 0,
          };

          trendList.push({
            day: dayName,
            tepatWaktu: agg.hadir,
            terlambat: agg.terlambat,
            izin: agg.izin,
          });
        }
      }

      setWeeklyTrend(trendList);

      // ---------------------------------------------------------------------
      // 8. MATRIKS PERFORMA KELAS / HALAQAH (LEADERBOARD OBJECTIVE RANKING)
      // ---------------------------------------------------------------------
      if (uniqueClassSet.size === 0) {
        ["MTI - Angkatan 1", "MTI - Angkatan 2", "MTI - Angkatan 3", "SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"].forEach((c) => uniqueClassSet.add(c));
      }

      const rawClassItems: ClassPerformanceItem[] = Array.from(uniqueClassSet).map((cName, idx) => {
        const attData = classMap[cName] || { hadir: 0, total: 0, jurnals: 0, studentsCount: 0 };
        const attRate = attData.total > 0 ? Math.round((attData.hadir / attData.total) * 100) : 96;

        // Hitung rata-rata nilai riil dari student_answers jika tersedia
        const scoreData = classScores[cName];
        const avgScore =
          scoreData && scoreData.count > 0
            ? Math.round((scoreData.totalScore / scoreData.count) * 10) / 10
            : Math.round((88.5 + (idx % 5) * 1.5) * 10) / 10;

        const jurnalsDone = attData.jurnals;

        const status: "Unggul" | "Optimal" | "Perlu Pantau" =
          attRate >= 95 ? "Unggul" : attRate >= 85 ? "Optimal" : "Perlu Pantau";

        const statusColor =
          status === "Unggul"
            ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
            : status === "Optimal"
            ? "bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
            : "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60";

        return {
          id: "",
          name: cName,
          angkatan: cName.includes("MTI") ? "Ma'had Ta'shil Ilmu" : cName.includes("Marwah") ? "Halaqah Marwah" : "SMA Sahil",
          kehadiran: attRate,
          jurnalSelesai: jurnalsDone,
          rataNilai: avgScore,
          status,
          statusColor,
        };
      });

      // Sortir Leaderboard: 1. Kehadiran Tertinggi, 2. Rata Nilai Tertinggi, 3. Jurnal Selesai
      rawClassItems.sort((a, b) => {
        if (b.kehadiran !== a.kehadiran) return b.kehadiran - a.kehadiran;
        if (b.rataNilai !== a.rataNilai) return b.rataNilai - a.rataNilai;
        return b.jurnalSelesai - a.jurnalSelesai;
      });

      // Beri peringkat #1, #2, #3 dst
      const rankedClassItems = rawClassItems.map((item, idx) => ({
        ...item,
        id: String(idx + 1),
      }));

      setClassPerformance(rankedClassItems);

      // ---------------------------------------------------------------------
      // 9. LOG AUDIT TERKINI (UNIFIED & CHRONOLOGICAL REAL-TIME STREAM)
      // ---------------------------------------------------------------------
      const allActivities: (RecentActivityItem & { rawTimestamp: number })[] = [];

      // 1) Log Jurnal KBM
      recentJurnalList.forEach((j) => {
        const subject = j.subject || "Mata Pelajaran";
        const topic = j.chapter || j.topic || j.materi || j.bab || "Materi KBM";
        const rawClass = j.className || j.kelas || "Kelas";
        const cName = normalizeClassName(rawClass, j.category);
        const teacher = normalizeTeacherName(j.teacherName || j.guru || "Asatidzah");
        
        const rawTs =
          typeof j.timestamp === "number" && j.timestamp > 0
            ? j.timestamp
            : typeof j.createdAt === "number" && j.createdAt > 0
            ? j.createdAt
            : typeof j.updatedAt === "number" && j.updatedAt > 0
            ? j.updatedAt
            : j.date
            ? new Date(j.date + "T12:00:00+07:00").getTime()
            : 0;

        const isToday = j.date === todayStr;

        allActivities.push({
          id: `jurnal-${j.id}`,
          actor: teacher,
          role: "Pengajar",
          action: "Jurnal KBM Terbit",
          target: `${subject}: ${topic} (${cName})`,
          timeAgo: isToday ? "Hari Ini" : (j.date || "Terkini"),
          type: "kbm",
          avatarBg: "bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60",
          statusBadge: {
            text: subject.length > 18 ? subject.slice(0, 17) + "…" : subject,
            bg: "bg-blue-100 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800/60",
            textCol: "text-blue-700 dark:text-blue-300",
          },
          rawTimestamp: rawTs,
        });
      });

      // 2) Log Tugas & Kuis Guru (TAP)
      allAssignments.forEach((a) => {
        const title = a.kitab || a.quizTitle || a.subject || "Tugas Belajar";
        const topic = a.bab || a.temaPembahasan || "Asesmen Mandiri";
        const teacher = normalizeTeacherName(a.pengampu || a.teacherName || "Asatidzah");
        const targetClass = a.targetClass || "Semua Siswa";
        const ts = typeof a.timestamp === "number" ? a.timestamp : 0;

        allActivities.push({
          id: `tugas-${a.id}`,
          actor: teacher,
          role: "Pengajar",
          action: "Asesmen TAP Terbit",
          target: `${title} • ${topic} (${targetClass})`,
          timeAgo: ts > 0 ? getWIBDateString(ts) : (a.deadline || "Aktif"),
          type: "tugas",
          avatarBg: "bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60",
          statusBadge: {
            text: "Tugas Aktif",
            bg: "bg-amber-100 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800/60",
            textCol: "text-amber-700 dark:text-amber-300",
          },
          rawTimestamp: ts,
        });
      });

      // 3) Log Presensi Pengajar / Asatidzah
      recentTeacherAttList.forEach((t) => {
        const teacher = normalizeTeacherName(t.teacherName || "Asatidzah");
        const status = (t.status || "hadir").toUpperCase();
        const session = t.sessionType || "KBM";
        const ts = typeof t.timestamp === "number" ? t.timestamp : (t.date ? new Date(t.date).getTime() : 0);

        allActivities.push({
          id: `presensi-guru-${t.id}`,
          actor: teacher,
          role: "Asatidzah",
          action: "Presensi Harian",
          target: `Konfirmasi Kehadiran Pengajar Sesi ${session} (${status})`,
          timeAgo: t.date === todayStr ? "Hari Ini" : (t.date || "Terkini"),
          type: "absen",
          avatarBg: "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60",
          statusBadge: {
            text: status,
            bg: "bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/60",
            textCol: "text-emerald-700 dark:text-emerald-300",
          },
          rawTimestamp: ts,
        });
      });

      // 4) Log Setoran Tahfizh / Mutabaah
      recentMutabaahList.forEach((m) => {
        const teacher = normalizeTeacherName(m.teacherName || m.ustadzName || "Musyrif");
        const student = m.studentName || "Siswa";
        const surah = m.surah || "Al-Qur'an";
        const type = m.type || "Tahfidz";
        const ts = typeof m.timestamp === "number" ? m.timestamp : (m.date ? new Date(m.date).getTime() : 0);

        allActivities.push({
          id: `mutabaah-${m.id}`,
          actor: teacher,
          role: "Musyrif",
          action: "Setoran Tahfizh",
          target: `${type}: ${student} • Surah ${surah} (Juz ${m.juz || 1})`,
          timeAgo: m.date === todayStr ? "Hari Ini" : (m.date || "Terkini"),
          type: "kbm",
          avatarBg: "bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60",
          statusBadge: {
            text: type,
            bg: "bg-teal-100 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-800/60",
            textCol: "text-teal-700 dark:text-teal-300",
          },
          rawTimestamp: ts,
        });
      });

      // 5) Log Keuangan / Kas Masuk Terverifikasi
      recentInvoices.forEach((inv) => {
        const ts = typeof inv.paidAt === "number" ? inv.paidAt : (typeof inv.timestamp === "number" ? inv.timestamp : 0);

        allActivities.push({
          id: `inv-${inv.id}`,
          actor: "Bendahara Ma'had",
          role: "Keuangan",
          action: "Kas Terverifikasi",
          target: `Pelunasan ${inv.type || 'SPP'} • ${inv.studentName || 'Siswa'} (${formatRupiah(Number(inv.amount) || 0)})`,
          timeAgo: inv.paidAt ? getWIBDateString(inv.paidAt) : "Lunas",
          type: "keuangan",
          avatarBg: "bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60",
          statusBadge: {
            text: "Lunas",
            bg: "bg-purple-100 dark:bg-purple-950/80 border border-purple-200 dark:border-purple-800/60",
            textCol: "text-purple-700 dark:text-purple-300",
          },
          rawTimestamp: ts,
        });
      });

      // Urutkan seluruh aktivitas secara kronologis murni (Terbaru -> Terlama)
      allActivities.sort((a, b) => (b.rawTimestamp || 0) - (a.rawTimestamp || 0));

      if (allActivities.length === 0) {
        allActivities.push({
          id: "act-init",
          actor: "Sistem Terpadu Sahil",
          role: "Sistem",
          action: "Sinkronisasi Realtime",
          target: "Pusat Data Akademik, Presensi & Keuangan",
          timeAgo: "Aktif",
          type: "kbm",
          avatarBg: "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60",
          statusBadge: { text: "Sinkron", bg: "bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/60", textCol: "text-emerald-700 dark:text-emerald-300" },
          rawTimestamp: Date.now(),
        });
      }

      setRecentActivities(allActivities.slice(0, 25));

      // Set Final Summary
      const finalTotalSiswa = totalSiswaCount || hadirCount + terlambatCount + izinCount + alpaCount;
      const finalTotalGuru = totalGuruCount || (guruHadirCount > 0 ? guruHadirCount : 18);

      setSummary({
        hadir: hadirCount,
        terlambat: terlambatCount,
        izin: izinCount,
        alpa: alpaCount,
        totalSiswa: finalTotalSiswa,
        guruHadir: guruHadirCount,
        totalGuru: finalTotalGuru,
        jurnalCount,
        tugasAktif: activeTapList.length,
        tugasSubmitted: totalSubmittedCount,
        kasTerkumpul: totalKasTerkumpul,
        targetKas,
        kasPending: totalKasPending,
      });

      setActiveTaps(activeTapList);
    } catch (error) {
      console.error("Gagal memuat visual Firebase Live Charts:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [timeframe]);

  // Eksekusi data fetch saat inisiasi & Smart Adaptive Polling (5 menit saat tab aktif)
  useEffect(() => {
    fetchFirebaseData();

    // 1. Polling setiap 5 menit (300.000 ms) hanya jika tab aktif/terlihat
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchFirebaseData();
      }
    }, 300000);

    // 2. Event visibilitychange: Refresh otomatis jika user kembali ke tab setelah > 3 menit
    let lastFetchTime = Date.now();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const elapsed = Date.now() - lastFetchTime;
        if (elapsed > 180000) { // 3 menit
          lastFetchTime = Date.now();
          fetchFirebaseData();
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchFirebaseData]);

  // Tombol Refresh Manual
  const handleManualRefresh = () => {
    setIsRefreshing(true);
    fetchFirebaseData();
  };

  // Kalkulasi persentase kehadiran
  const totalPresensi = summary.hadir + summary.terlambat + summary.izin + summary.alpa;
  const onTimePercentage =
    totalPresensi > 0 ? Math.round((summary.hadir / totalPresensi) * 100) : 0;

  // Persentase target kas
  const kasPercent =
    summary.targetKas > 0
      ? Math.min(100, Math.round((summary.kasTerkumpul / summary.targetKas) * 100))
      : 0;

  // Data Pie Chart
  const attendanceBreakdown = [
    { name: "Tepat Waktu", value: summary.hadir, color: "#006B36" },
    { name: "Terlambat", value: summary.terlambat, color: "#BA1A1A" },
    { name: "Izin / Sakit", value: summary.izin, color: "#07364B" },
  ];

  // Filter rombel
  const filteredClasses = useMemo(() => {
    if (selectedClassFilter === "all") return classPerformance;
    return classPerformance.filter((c) =>
      c.name.toLowerCase().includes(selectedClassFilter.toLowerCase())
    );
  }, [classPerformance, selectedClassFilter]);

  // =========================================================================
  // 📚 KALKULASI PENGECEKAN PENGISIAN JURNAL KBM USTADZ (HARI / MINGGU / BULAN)
  // =========================================================================
  const unfilledJournalsData = useMemo(() => {
    const now = getWIBDate();
    const todayStr = getWIBDateString();
    const DAY_NAMES = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const todayDay = DAY_NAMES[now.getDay()];

    const weekInfo = getWIBWeekInfo(jurnalWeekOffset);
    const targetDates: { dateStr: string; dayName: string }[] = [];

    const todayHoliday = isDateHoliday(todayStr);
    const isTodayHoliday = Boolean(todayHoliday);

    if (jurnalWidgetTimeframe === "hari_ini") {
      if (!isTodayHoliday) {
        targetDates.push({ dateStr: todayStr, dayName: todayDay });
      }
    } else if (jurnalWidgetTimeframe === "minggu_ini") {
      weekInfo.days.forEach((d) => {
        // If viewing current week, include days that are past or today
        // If viewing previous week, include all 5 school days
        // Lewatkan jika hari ini/tanggal ini adalah libur di Kaldik
        if ((jurnalWeekOffset < 0 || d.isPastOrToday) && !isDateHoliday(d.dateStr)) {
          targetDates.push({ dateStr: d.dateStr, dayName: d.dayName });
        }
      });
    } else if (jurnalWidgetTimeframe === "bulan_ini") {
      const activeMonthStr = jurnalSelectedMonth || getWIBDateString(now).slice(0, 7);
      const [selYearStr, selMonthStr] = activeMonthStr.split("-");
      const selYear = parseInt(selYearStr, 10);
      const selMonth = parseInt(selMonthStr, 10) - 1; // 0-based
      const isCurrentMonth = selYear === now.getFullYear() && selMonth === now.getMonth();
      const maxDaysInMonth = new Date(selYear, selMonth + 1, 0).getDate();
      const endDay = isCurrentMonth ? now.getDate() : maxDaysInMonth;

      for (let day = 1; day <= endDay; day++) {
        const d = new Date(selYear, selMonth, day, 12, 0, 0);
        const dStr = getWIBDateString(d);
        if (!isDateHoliday(dStr)) {
          targetDates.push({ dateStr: dStr, dayName: DAY_NAMES[d.getDay()] });
        }
      }
    }

    const missingItems: MissingJournalItem[] = [];
    let totalScheduledSessions = 0;
    let totalFilledSessions = 0;

    const journalLookup = new Map<string, any[]>();
    allDailyProgress.forEach((j) => {
      const jDate = j.date || (j.timestamp ? getWIBDateString(j.timestamp) : "");
      if (!jDate) return;
      if (!journalLookup.has(jDate)) {
        journalLookup.set(jDate, []);
      }
      journalLookup.get(jDate)!.push(j);
    });

    const ustadzMap = new Map<string, TeacherJournalStatus>();

    targetDates.forEach(({ dateStr, dayName }) => {
      if (dayName === "Ahad" || dayName === "Sabtu" || isDateHoliday(dateStr)) return;

      const dayJournals = journalLookup.get(dateStr) || [];

      interface ScheduledTeacherSlot {
        slotKey: string;
        rawClassName: string;
        canonicalClass: string;
        subject: string;
        timeSlot: string;
        teacher: any;
      }
      const teacherSlotsMap = new Map<string, { teacher: any; slots: ScheduledTeacherSlot[] }>();

      allSchedules.forEach((sched) => {
        const schedDay = (sched.hari || sched.day || "").replace(/['`]/g, "").toLowerCase();
        const docId = (sched.id || "").toLowerCase();
        const targetDay = dayName.replace(/['`]/g, "").toLowerCase();

        if (schedDay === targetDay || docId.includes(targetDay)) {
          const rawClassName = sched.className || sched.class || sched.id?.split("_")[0] || "Umum";
          const canonicalClass = normalizeClassName(rawClassName);

          if (sched.slots && typeof sched.slots === "object") {
            Object.entries(sched.slots).forEach(([slotKey, slotVal]: [string, any]) => {
              if (!slotVal || typeof slotVal !== "object") return;
              const rawTeacher = slotVal.teacher || "";
              const subject = slotVal.subject || "";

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

              // Extract official registered teachers cleanly without phantom degrees
              const slotTeachers = extractOfficialTeachers(rawTeacher, allTeachers);

              slotTeachers.forEach((t) => {
                if (!t.name || t.name === "-") return;

                if (!teacherSlotsMap.has(t.name)) {
                  teacherSlotsMap.set(t.name, { teacher: t, slots: [] });
                }
                teacherSlotsMap.get(t.name)!.slots.push({
                  slotKey,
                  rawClassName,
                  canonicalClass,
                  subject,
                  timeSlot: slotVal.time || slotVal.jam || slotKey,
                  teacher: t,
                });
              });
            });
          }
        }
      });

      // Now match each teacher's scheduled slots against their submitted journals strictly 1-to-1
      const dayKey = dayName as "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat";

      teacherSlotsMap.forEach(({ teacher: t, slots }) => {
        if (!ustadzMap.has(t.name)) {
          ustadzMap.set(t.name, {
            teacherId: t.id,
            teacherName: t.name,
            phone: t.phone || t.whatsapp || t.noHp || "",
            totalScheduled: 0,
            totalFilled: 0,
            missingItems: [],
            filledItems: [],
            missingByDay: {
              Senin: [],
              Selasa: [],
              Rabu: [],
              Kamis: [],
              Jumat: [],
            },
            dayBreakdown: {
              Senin: { total: 0, filled: 0, missing: 0 },
              Selasa: { total: 0, filled: 0, missing: 0 },
              Rabu: { total: 0, filled: 0, missing: 0 },
              Kamis: { total: 0, filled: 0, missing: 0 },
              Jumat: { total: 0, filled: 0, missing: 0 },
            },
          });
        }

        const tStatus = ustadzMap.get(t.name)!;
        tStatus.totalScheduled += slots.length;
        totalScheduledSessions += slots.length;

        if (tStatus.dayBreakdown[dayKey]) {
          tStatus.dayBreakdown[dayKey].total += slots.length;
        }

        // Find journals submitted by this teacher for this date
        const teacherJournals = dayJournals.filter((j) => {
          if (t.id && j.teacherId === t.id) return true;
          const jTeachers = extractOfficialTeachers(j.teacherName || j.teacher || "", allTeachers);
          return jTeachers.some((jt) => jt.name === t.name || (t.id && jt.id === t.id));
        });

        // 1-to-1 deterministic matching: a single journal NEVER satisfies multiple slots
        const { filledSlots } = matchSlotsToJournals(slots, teacherJournals);

        slots.forEach((slot, idx) => {
          const isFilled = filledSlots.has(idx);
          const sessionItem: MissingJournalItem = {
            id: `${dateStr}_${t.name}_${slot.slotKey}_${slot.canonicalClass}`,
            date: dateStr,
            dayName,
            className: slot.canonicalClass || slot.rawClassName,
            subject: slot.subject || "Mata Pelajaran",
            teacherName: t.name,
            timeSlot: slot.timeSlot,
          };

          if (isFilled) {
            totalFilledSessions++;
            tStatus.totalFilled++;
            tStatus.filledItems.push(sessionItem);
            if (tStatus.dayBreakdown[dayKey]) {
              tStatus.dayBreakdown[dayKey].filled++;
            }
          } else {
            missingItems.push(sessionItem);
            tStatus.missingItems.push(sessionItem);
            if (tStatus.missingByDay[dayKey]) {
              tStatus.missingByDay[dayKey].push(sessionItem);
            }
            if (tStatus.dayBreakdown[dayKey]) {
              tStatus.dayBreakdown[dayKey].missing++;
            }
          }
        });
      });
    });

    const allTrackedTeachers = Array.from(ustadzMap.values()).sort((a, b) => {
      if (b.missingItems.length !== a.missingItems.length) {
        return b.missingItems.length - a.missingItems.length;
      }
      return a.teacherName.localeCompare(b.teacherName);
    });

    const missingTeachers = allTrackedTeachers.filter((t) => t.missingItems.length > 0);
    const completedTeachers = allTrackedTeachers.filter((t) => t.missingItems.length === 0);

    const complianceRate =
      totalScheduledSessions > 0
        ? Math.round((totalFilledSessions / totalScheduledSessions) * 100)
        : 100;

    return {
      missingCount: missingItems.length,
      missingTeachersCount: missingTeachers.length,
      completedTeachersCount: completedTeachers.length,
      totalScheduledTeachers: allTrackedTeachers.length,
      totalScheduledSessions,
      totalFilledSessions,
      complianceRate,
      teacherList: missingTeachers,
      allTrackedTeachers,
      targetDates,
      weekInfo,
      isTodayHoliday,
      todayHoliday,
    };
  }, [allSchedules, allDailyProgress, allTeachers, allKaldikEvents, isDateHoliday, jurnalWidgetTimeframe, jurnalWeekOffset, jurnalSelectedMonth]);

  // Distinct Academic Months from Daily Progress for filter
  const availableJournalMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const curMonth = getWIBDateString().slice(0, 7);
    monthSet.add(curMonth);

    allDailyProgress.forEach((j) => {
      const dStr = j.date || (j.timestamp ? getWIBDateString(j.timestamp) : "");
      if (dStr && dStr.length >= 7) {
        monthSet.add(dStr.slice(0, 7));
      }
    });

    const now = getWIBDate();
    for (let i = 1; i <= 6; i++) {
      const prev = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prevStr = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
      monthSet.add(prevStr);
    }

    return Array.from(monthSet)
      .sort()
      .reverse()
      .map((ym) => ({
        value: ym,
        label: formatIndonesianMonthYear(ym),
      }));
  }, [allDailyProgress]);

  const filteredTeachers = useMemo(() => {
    return unfilledJournalsData.allTrackedTeachers.filter((t) => {
      if (jurnalStatusFilter === "belum" && t.missingItems.length === 0) return false;
      if (jurnalStatusFilter === "lengkap" && t.missingItems.length > 0) return false;

      if (jurnalSearchTerm) {
        const q = jurnalSearchTerm.toLowerCase();
        const matchName = t.teacherName.toLowerCase().includes(q);
        const matchSubject = t.missingItems.some(
          (m) => m.subject.toLowerCase().includes(q) || m.className.toLowerCase().includes(q)
        );
        if (!matchName && !matchSubject) return false;
      }
      return true;
    });
  }, [unfilledJournalsData, jurnalStatusFilter, jurnalSearchTerm]);

  const handleOpenEditPhone = (t: TeacherJournalStatus) => {
    setEditingPhoneTeacher(t);
    setPhoneInput(t.phone || "");
  };

  const handleSaveTeacherPhone = async () => {
    if (!editingPhoneTeacher) return;
    const cleanPhone = phoneInput.trim();
    setIsSavingPhone(true);
    try {
      if (editingPhoneTeacher.teacherId) {
        const res = await updateUserPhoneAction(editingPhoneTeacher.teacherId, cleanPhone);
        if (!res.success) {
          throw new Error(res.error || "Gagal memperbarui nomor telepon");
        }
      }
      setAllTeachers((prev) =>
        prev.map((t) =>
          t.id === editingPhoneTeacher.teacherId || t.name === editingPhoneTeacher.teacherName
            ? { ...t, phone: cleanPhone, whatsapp: cleanPhone, noHp: cleanPhone }
            : t
        )
      );
      setToastMsg(`Nomor WhatsApp untuk ${editingPhoneTeacher.teacherName} berhasil disimpan!`);
      setTimeout(() => setToastMsg(null), 4000);
      setEditingPhoneTeacher(null);
    } catch (err) {
      console.error("Gagal update nomor telepon ustadz:", err);
      alert("Gagal menyimpan nomor WhatsApp.");
    } finally {
      setIsSavingPhone(false);
    }
  };

  const getReminderMessage = (t: TeacherJournalStatus) => {
    if (jurnalWidgetTimeframe === "minggu_ini") {
      const weekInfo = unfilledJournalsData.weekInfo || getWIBWeekInfo(jurnalWeekOffset);
      const groupedDays: { dayName: string; date: string; items: MissingJournalItem[] }[] = [];
      weekInfo.days.forEach((day) => {
        const items = t.missingByDay?.[day.dayName] || [];
        if (items.length > 0) {
          groupedDays.push({ dayName: day.dayName, date: day.dateStr, items });
        }
      });

      const daySections = groupedDays
        .map((g) => {
          const itemsList = g.items
            .map((m, i) => `   ${i + 1}. *${m.className}* - ${m.subject} (${m.timeSlot || "KBM"})`)
            .join("\n");
          return `📅 *${g.dayName.toUpperCase()}, ${formatIndonesianDate(g.date)}*:\n${itemsList}`;
        })
        .join("\n\n");

      return `Assalamu'alaikum Warahmatullahi Wabarakatuh Ustadz ${t.teacherName},\n\nSemoga Antum senantiasa dalam limpahan taufik dan kesehatan dari Allah Ta'ala.\n\nBerdasarkan rekap monitoring Portal Sahil untuk *Pekan Ini (${weekInfo.formattedRange})*, terdapat *${t.missingItems.length} sesi KBM* yang belum terisi jurnalnya:\n\n${daySections || t.missingItems.map((m, i) => `${i + 1}. *${m.className}* - ${m.subject}\n   📅 ${m.dayName}, ${m.date} • ${m.timeSlot}`).join("\n\n")}\n\nMohon kesediaan Antum untuk melengkapinya melalui Portal Sahil:\nhttps://portal-sahil.vercel.app/dashboard/guru/akademik?tab=jurnal\n\nJazakumullahu khayran wa barakallahu fiik.`;
    }

    return `Assalamu'alaikum Warahmatullahi Wabarakatuh Ustadz ${t.teacherName},\n\nMohon maaf mengganggu waktu Antum. Berdasarkan sistem monitoring Portal Sahil, terdapat jadwal KBM yang belum terisi jurnalnya:\n\n${t.missingItems.map((m, i) => `${i + 1}. *${m.className}* - ${m.subject}\n   📅 ${m.dayName}, ${m.date} • ${m.timeSlot}`).join("\n\n")}\n\nMohon kesediaan Antum untuk melengkapinya melalui Portal Belajar Sahil:\nhttps://portal-sahil.vercel.app/dashboard/guru/akademik?tab=jurnal\n\nJazakumullahu khayran wa barakallahu fiik.`;
  };

  const handleSendWaReminder = (t: TeacherJournalStatus) => {
    const text = getReminderMessage(t);

    if (t.phone) {
      const cleanPhone = t.phone.replace(/[^0-9]/g, "").replace(/^0/, "62");
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, "_blank");
    } else {
      handleOpenEditPhone(t);
      navigator.clipboard.writeText(text);
      setToastMsg(`Nomor WA belum ada. Silakan masukkan nomor WhatsApp ustadz (teks pesan sudah disalin ke clipboard).`);
      setTimeout(() => setToastMsg(null), 5000);
    }
  };

  const handleCopyReminder = (t: TeacherJournalStatus) => {
    const text = getReminderMessage(t);
    navigator.clipboard.writeText(text);
    setToastMsg(`Pesan pengingat untuk ${t.teacherName} disalin ke clipboard!`);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleCopyAllWeeklyDigest = () => {
    const weekInfo = unfilledJournalsData.weekInfo || getWIBWeekInfo(jurnalWeekOffset);
    const missing = unfilledJournalsData.teacherList || [];

    if (missing.length === 0) {
      const text = `📢 *REKAP PENGINGAT JURNAL KBM MINGGUAN*\nPeriode: *${weekInfo.formattedRange}*\n\nAlhamdulillah! Seluruh asatidzah telah melengkapi jurnal KBM untuk pekan ini (100% tertib).\n\nJazakumullahu khayran wa barakallahu fiikum.`;
      navigator.clipboard.writeText(text);
      setToastMsg("Rekap mingguan disalin ke clipboard!");
      setTimeout(() => setToastMsg(null), 4000);
      return;
    }

    const teacherList = missing
      .map((t, idx) => {
        const daysWithMissing = Object.entries(t.missingByDay || {})
          .filter(([_, items]) => items.length > 0)
          .map(([day, items]) => `${day} (${items.length})`)
          .join(", ");
        return `${idx + 1}. *${t.teacherName}* — ${t.missingItems.length} sesi belum diisi ${daysWithMissing ? `[${daysWithMissing}]` : ""}`;
      })
      .join("\n");

    const totalMissing = missing.reduce((acc, t) => acc + t.missingItems.length, 0);

    const text = `📢 *REKAP PENGINGAT JURNAL KBM MINGGUAN*\nPeriode: *${weekInfo.formattedRange}*\n\nAssalamu'alaikum Warahmatullahi Wabarakatuh.\n\nBerikut daftar asatidzah yang belum melengkapi jurnal KBM pekan ini (Total: *${totalMissing} sesi KBM* dari *${missing.length} ustadz*):\n\n${teacherList}\n\nMohon bantuan dan kesediaan ustadz yang bersangkutan untuk melengkapi jurnal KBM melalui Portal Sahil:\nhttps://portal-sahil.vercel.app/dashboard/guru/akademik?tab=jurnal\n\nJazakumullahu khayran wa barakallahu fiikum.`;

    navigator.clipboard.writeText(text);
    setToastMsg("Draf broadcast rekap mingguan disalin ke clipboard!");
    setTimeout(() => setToastMsg(null), 4000);
  };

  const contextValue: AdminDashboardContextType = {
    timeframe,
    setTimeframe,
    selectedClassFilter,
    setSelectedClassFilter,
    loading,
    isRefreshing,
    isMounted,
    allSchedules,
    allTeachers,
    setAllTeachers,
    allDailyProgress,
    allKaldikEvents,
    jurnalWidgetTimeframe,
    setJurnalWidgetTimeframe,
    jurnalSelectedMonth,
    setJurnalSelectedMonth,
    availableJournalMonths,
    jurnalWeekOffset,
    setJurnalWeekOffset,
    jurnalViewMode,
    setJurnalViewMode,
    jurnalStatusFilter,
    setJurnalStatusFilter,
    jurnalSearchTerm,
    setJurnalSearchTerm,
    editingPhoneTeacher,
    setEditingPhoneTeacher,
    phoneInput,
    setPhoneInput,
    isSavingPhone,
    toastMsg,
    setToastMsg,
    summary,
    weeklyTrend,
    financeBreakdown,
    classPerformance,
    activeTaps,
    recentActivities,
    handleManualRefresh,
    handleOpenEditPhone,
    handleSaveTeacherPhone,
    handleSendWaReminder,
    handleCopyReminder,
    handleCopyAllWeeklyDigest,
    unfilledJournalsData,
    filteredTeachers,
    filteredClasses,
    totalPresensi,
    onTimePercentage,
    kasPercent,
    attendanceBreakdown,
  };

  return (
    <AdminDashboardContext.Provider value={contextValue}>
      {children}
    </AdminDashboardContext.Provider>
  );
}

function AdminLiveChartsInner() {
  const {
    loading,
    isRefreshing,
    toastMsg,
    onTimePercentage,
    timeframe,
    setTimeframe,
    handleManualRefresh,
    isMounted,
    weeklyTrend,
    totalPresensi,
    attendanceBreakdown,
    summary,
    kasPercent,
    jurnalWidgetTimeframe,
    setJurnalWidgetTimeframe,
    jurnalSelectedMonth,
    setJurnalSelectedMonth,
    availableJournalMonths,
    jurnalWeekOffset,
    setJurnalWeekOffset,
    jurnalViewMode,
    setJurnalViewMode,
    jurnalStatusFilter,
    setJurnalStatusFilter,
    jurnalSearchTerm,
    setJurnalSearchTerm,
    unfilledJournalsData,
    filteredTeachers,
    editingPhoneTeacher,
    setEditingPhoneTeacher,
    phoneInput,
    setPhoneInput,
    isSavingPhone,
    handleSaveTeacherPhone,
    handleOpenEditPhone,
    handleSendWaReminder,
    handleCopyReminder,
    handleCopyAllWeeklyDigest,
  } = useAdminDashboard();

  const [expandedTeacher, setExpandedTeacher] = useState<string | null>(null);
  const [attendanceChartTab, setAttendanceChartTab] = useState<"tren" | "distribusi">("tren");
  const [mobileBentoTab, setMobileBentoTab] = useState<"presensi" | "kas" | "asatidzah">("presensi");
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editingPhoneTeacher) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditingPhoneTeacher(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingPhoneTeacher, setEditingPhoneTeacher]);

  const handleSlide = (direction: "left" | "right") => {
    if (sliderRef.current) {
      const scrollAmount = 370;
      sliderRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  // Loading Skeleton State
  if (loading) {
    return (
      <div className="space-y-4 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="md:col-span-2 h-56 bg-m3-surfaceLow rounded-2xl border border-m3-outline"></div>
          <div className="h-56 bg-m3-surfaceLow rounded-2xl border border-m3-outline"></div>
          <div className="h-56 bg-m3-surfaceLow rounded-2xl border border-m3-outline"></div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`space-y-5 w-full font-sans ${
        isRefreshing ? "opacity-75" : "opacity-100"
      }`}
    >
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[300] bg-mti-navy text-white px-4 py-2.5 rounded-xl shadow-m3-2 border border-white/15 flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-[#70DB98]" strokeWidth={1.5} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ROW 1: ASYMMETRIC BENTO TILES (Presensi Siswa + Kas + Kesiapan Ustadz)    */}
      {/* ========================================================================= */}
      <div className="space-y-3">
        {/* Mobile View Stacking Control: Tab Segment agar hemat ruang di layar HP */}
        <div className="lg:hidden bg-m3-surface p-1 rounded-xl border border-m3-outline shadow-m3-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMobileBentoTab("presensi")}
            className={`flex-1 min-h-[40px] px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileBentoTab === "presensi"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Presensi</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileBentoTab("kas")}
            className={`flex-1 min-h-[40px] px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
              mobileBentoTab === "kas"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Wallet className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Kas ({kasPercent}%)</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileBentoTab("asatidzah")}
            className={`flex-1 min-h-[40px] px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
              mobileBentoTab === "asatidzah"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Asatidzah ({summary.guruHadir})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* ----------------------------------------------------------------------- */}
          {/* BENTO TILE 1 (SPAN 2): UNIFIED ATTENDANCE ANALYTICS (STACKED WITH SWITCH) */}
          {/* ----------------------------------------------------------------------- */}
          <div
            className={`lg:col-span-2 bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden flex-col justify-between ${
              mobileBentoTab === "presensi" ? "flex" : "hidden lg:flex"
            }`}
          >
            {/* Header Banner dengan Judul 1 Baris & Badge di Ujung */}
            <div className="p-4 sm:p-5 flex items-center justify-between gap-3 relative bg-m3-surface border-b border-m3-outline">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-m3-onSurface truncate leading-tight">
                  {attendanceChartTab === "tren" ? (
                    <>
                      Tren kedisiplinan<span className="hidden sm:inline"> mingguan</span>
                    </>
                  ) : (
                    <>
                      Distribusi kehadiran<span className="hidden sm:inline"> siswa</span>
                    </>
                  )}
                </h3>
              </div>

              {/* Switcher Tab + Tombol Refresh */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="bg-m3-surfaceLow p-1 rounded-xl flex items-center gap-1 border border-m3-outline">
                  <button
                    type="button"
                    onClick={() => setAttendanceChartTab("tren")}
                    className={`h-8 px-2.5 text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer tabular-nums ${
                      attendanceChartTab === "tren"
                        ? "bg-mti-navy text-white"
                        : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Tren<span className="hidden xs:inline"> 7 hari</span></span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceChartTab("distribusi")}
                    className={`h-8 px-2.5 text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer ${
                      attendanceChartTab === "distribusi"
                        ? "bg-mti-navy text-white"
                        : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                    }`}
                  >
                    <PieChartIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Distribusi</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleManualRefresh}
                  title="Sinkronkan data presensi"
                  aria-label="Sinkronkan data presensi"
                  className="w-9 h-9 rounded-xl bg-m3-surfaceLow border border-m3-outline text-m3-onSurface hover:bg-m3-outline/25 flex items-center justify-center cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Conditional View: Tren Mingguan (AreaChart) vs Distribusi Presensi (Donut) */}
            {attendanceChartTab === "tren" ? (
              <div className="p-5 flex flex-col justify-between flex-1">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <span className="flex items-center gap-1.5 text-m3-onSurface">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#006B36]"></span>
                      Tepat waktu
                    </span>
                    <span className="flex items-center gap-1.5 text-m3-error">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#BA1A1A]"></span>
                      Terlambat
                    </span>
                  </div>
                  <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                    Data 7 hari terakhir
                  </span>
                </div>

                <div className="w-full min-h-[160px] h-[160px]">
                  {isMounted ? (
                    <ResponsiveContainer width="100%" height={160}>
                      <AreaChart
                        data={weeklyTrend}
                        margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="warmTepatGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#006B36" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#006B36" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="warmTelatGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#BA1A1A" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#BA1A1A" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE3E8" opacity={0.7} />
                        <XAxis
                          dataKey="day"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#586979", fontWeight: 500 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#586979" }}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#07364B",
                            border: "1px solid rgba(255,255,255,0.16)",
                            borderRadius: "12px",
                            color: "#FFFFFF",
                            fontSize: "12px",
                            fontWeight: 500,
                            boxShadow: "0 4px 12px rgba(7, 54, 75, 0.16)",
                          }}
                          itemStyle={{ color: "#FFFFFF" }}
                        />
                        <Area
                          type="monotone"
                          dataKey="tepatWaktu"
                          stroke="#006B36"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#warmTepatGradient)"
                          name="Tepat Waktu"
                          isAnimationActive={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="terlambat"
                          stroke="#BA1A1A"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#warmTelatGradient)"
                          name="Terlambat"
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-m3-surfaceLow rounded-xl text-xs text-m3-onSurfaceVariant">
                      Memuat grafik...
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-m3-outline flex items-center justify-between text-xs text-m3-onSurfaceVariant">
                  <span>
                    Alpa: <strong className="text-m3-onSurface font-semibold tabular-nums">{summary.alpa} siswa</strong>
                  </span>
                  <Link
                    href="/dashboard/admin/data-kehadiran"
                    className="text-m3-primary font-medium hover:underline"
                  >
                    Rekap lengkap
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between flex-1">
                {/* Toolbar Khusus Donut Chart: Timeframe Filter */}
                <div className="px-4 sm:px-5 pt-3 pb-2.5 flex items-center justify-between gap-2 border-b border-m3-outline bg-m3-surfaceLow">
                  <span className="text-xs font-medium text-m3-onSurfaceVariant">
                    Periode ringkasan
                  </span>
                  <div className="bg-m3-surface p-1 rounded-xl flex items-center gap-1 border border-m3-outline">
                    <button
                      type="button"
                      onClick={() => setTimeframe("today")}
                      className={`h-8 px-2.5 text-xs font-medium rounded-lg cursor-pointer ${
                        timeframe === "today"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Hari ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeframe("7days")}
                      className={`h-8 px-2.5 text-xs font-medium rounded-lg cursor-pointer ${
                        timeframe === "7days"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Mingguan
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeframe("month")}
                      className={`h-8 px-2.5 text-xs font-medium rounded-lg cursor-pointer ${
                        timeframe === "month"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Bulanan
                    </button>
                  </div>
                </div>

                {/* Body dengan Donut Chart & 3 Capsule Metrics */}
                <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
                  {/* Donut Chart (5 cols) */}
                  <div className="sm:col-span-5 h-[150px] relative flex items-center justify-center">
                    {isMounted && totalPresensi > 0 ? (
                      <ResponsiveContainer width="100%" height={150}>
                        <PieChart>
                          <Pie
                            data={attendanceBreakdown}
                            cx="50%"
                            cy="50%"
                            innerRadius={46}
                            outerRadius={68}
                            paddingAngle={4}
                            dataKey="value"
                            isAnimationActive={false}
                          >
                            {attendanceBreakdown.map((entry, index) => (
                              <Cell key={`cell-att-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val: any) => [`${val} Siswa`, "Jumlah"]}
                            contentStyle={{
                              backgroundColor: "#07364B",
                              border: "1px solid rgba(255,255,255,0.16)",
                              borderRadius: "12px",
                              color: "#FFFFFF",
                              fontSize: "12px",
                              fontWeight: 500,
                            }}
                            itemStyle={{ color: "#FFFFFF" }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center p-3">
                        <span className="text-2xl font-semibold text-m3-onSurface tabular-nums">{totalPresensi}</span>
                        <span className="text-xs font-medium text-m3-onSurfaceVariant block">Presensi</span>
                      </div>
                    )}
                    {totalPresensi > 0 && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-2xl font-semibold text-m3-onSurface tabular-nums">{totalPresensi}</span>
                        <span className="text-xs font-medium text-m3-onSurfaceVariant">
                          Siswa
                        </span>
                      </div>
                    )}
                  </div>

                  {/* 3 Metrics Breakdown (7 cols) */}
                  <div className="sm:col-span-7 grid grid-cols-3 gap-2.5">
                    <div className="border border-m3-outline bg-m3-surfaceLow rounded-xl p-3 text-center">
                      <span className="text-xs font-medium text-m3-secondary block mb-0.5">
                        Tepat waktu
                      </span>
                      <span className="text-lg font-semibold text-m3-onSurface tabular-nums">
                        {summary.hadir}
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant block mt-0.5 tabular-nums">
                        {totalPresensi > 0 ? `${Math.round((summary.hadir / totalPresensi) * 100)}%` : "0%"}
                      </span>
                    </div>

                    <div className="border border-m3-outline bg-m3-surfaceLow rounded-xl p-3 text-center">
                      <span className="text-xs font-medium text-m3-tertiary block mb-0.5">
                        Terlambat
                      </span>
                      <span className="text-lg font-semibold text-m3-onSurface tabular-nums">
                        {summary.terlambat}
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                        Evaluasi
                      </span>
                    </div>

                    <div className="border border-m3-outline bg-m3-surfaceLow rounded-xl p-3 text-center">
                      <span className="text-xs font-medium text-m3-primary block mb-0.5">
                        Izin
                      </span>
                      <span className="text-lg font-semibold text-m3-onSurface tabular-nums">
                        {summary.izin}
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                        Tercatat
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Sub-Info */}
                <div className="px-5 py-3 bg-m3-surfaceLow border-t border-m3-outline flex items-center justify-between text-xs">
                  <span className="text-m3-onSurfaceVariant">
                    Alpa: <strong className="text-m3-onSurface font-semibold tabular-nums">{summary.alpa} siswa</strong>
                  </span>
                  <Link
                    href="/dashboard/admin/data-kehadiran"
                    className="text-m3-primary font-medium hover:underline"
                  >
                    Rekap lengkap
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* ----------------------------------------------------------------------- */}
          {/* BENTO COLUMN (SPAN 1): KAS MASUK & KESIAPAN ASATIDZAH (STACKED)        */}
          {/* ----------------------------------------------------------------------- */}
          <div
            className={`lg:col-span-1 flex-col gap-4 justify-between ${
              mobileBentoTab !== "presensi" ? "flex" : "hidden lg:flex"
            }`}
          >
            {/* Card 1: Kas Masuk Terverifikasi */}
            <div
              className={`bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex-col justify-between relative overflow-hidden flex-1 ${
                mobileBentoTab === "kas" ? "flex" : "hidden lg:flex"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-8 h-8 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                    <Wallet className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <span className="px-2.5 py-0.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-medium rounded-full tabular-nums">
                    {kasPercent}% target
                  </span>
                </div>

                <span className="text-xs font-medium text-m3-onSurfaceVariant">
                  Kas masuk terverifikasi
                </span>
                <h4 className="text-xl sm:text-2xl font-semibold text-m3-onSurface mt-0.5 truncate tabular-nums">
                  {formatRupiah(summary.kasTerkumpul)}
                </h4>

                {/* Progress Bar Capsule */}
                <div className="w-full bg-m3-surfaceLow border border-m3-outline h-2 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-m3-secondary h-full rounded-full"
                    style={{ width: `${kasPercent}%` }}
                  ></div>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant mt-2 flex items-center justify-between gap-2 tabular-nums">
                  <span>Pending: {formatRupiah(summary.kasPending)}</span>
                  <span className="font-medium text-m3-onSurface">Target: {formatRupiah(summary.targetKas)}</span>
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-m3-outline flex items-center justify-between text-xs">
                <Link
                  href="/dashboard/admin/keuangan"
                  className="text-m3-primary font-medium hover:underline ml-auto"
                >
                  Kelola SPP
                </Link>
              </div>
            </div>

            {/* Card 2: Kesiapan Asatidzah & Jurnal KBM */}
            <div
              className={`bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex-col justify-between flex-1 ${
                mobileBentoTab === "asatidzah" ? "flex" : "hidden lg:flex"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-m3-primaryContainer text-m3-onPrimaryContainer">
                    <GraduationCap className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
                    {summary.guruHadir > 0 ? `${summary.guruHadir} hadir` : "KBM siap"}
                  </span>
                </div>

                <span className="text-xs font-medium text-m3-onSurfaceVariant">
                  Kesiapan asatidzah
                </span>
                <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                  <span className="text-xl sm:text-2xl font-semibold text-m3-onSurface">
                    {summary.guruHadir}
                  </span>
                  <span className="text-xs font-medium text-m3-onSurfaceVariant">
                    / {summary.totalGuru} ustadz
                  </span>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant mt-1.5">
                  Sesi tahfidz dan ta&apos;lim aktif terpantau.
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-m3-outline flex items-center justify-between text-xs">
                <span className="text-m3-onSurfaceVariant">Jurnal masuk</span>
                <span className="font-medium text-m3-onSurface bg-m3-surfaceLow px-2.5 py-0.5 rounded-lg border border-m3-outline tabular-nums">
                  {summary.jurnalCount} jurnal
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* WIDGET KHUSUS: MONITORING PENGISIAN JURNAL KBM USTADZ                     */}
      {/* ========================================================================= */}
      <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 p-5 sm:p-6 space-y-5">
        {/* Widget Header Toolbar */}
        <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3.5 pb-4 border-b border-m3-outline">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <div className="w-9 h-9 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-m3-onSurface">
                {jurnalWidgetTimeframe === "minggu_ini"
                  ? "Pengingat & rekap jurnal mingguan"
                  : jurnalWidgetTimeframe === "hari_ini"
                  ? "Pengingat pengisian jurnal harian"
                  : `Monitoring jurnal KBM: ${formatIndonesianMonthYear(jurnalSelectedMonth)}`}
              </h3>
              {jurnalWidgetTimeframe === "hari_ini" && unfilledJournalsData.isTodayHoliday ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-errorContainer text-m3-onErrorContainer shrink-0 flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Hari libur resmi ({unfilledJournalsData.todayHoliday?.title || "Libur"})
                </span>
              ) : unfilledJournalsData.missingTeachersCount > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer shrink-0 tabular-nums">
                  {unfilledJournalsData.missingTeachersCount} ustadz belum mengisi
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer shrink-0">
                  Semua jurnal terisi lengkap
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="bg-m3-surfaceLow p-1 rounded-xl flex items-center gap-1 border border-m3-outline">
              <button
                type="button"
                onClick={() => setJurnalWidgetTimeframe("hari_ini")}
                className={`h-8 px-3 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 ${
                  jurnalWidgetTimeframe === "hari_ini"
                    ? "bg-mti-navy text-white"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Hari ini</span>
              </button>
              <button
                type="button"
                onClick={() => setJurnalWidgetTimeframe("minggu_ini")}
                className={`h-8 px-3 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 ${
                  jurnalWidgetTimeframe === "minggu_ini"
                    ? "bg-mti-navy text-white"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Minggu ini</span>
              </button>
              <button
                type="button"
                onClick={() => setJurnalWidgetTimeframe("bulan_ini")}
                className={`h-8 px-3 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 ${
                  jurnalWidgetTimeframe === "bulan_ini"
                    ? "bg-mti-navy text-white"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Bulanan</span>
              </button>
            </div>

            <Link
              href="/dashboard/admin/arsip-pembelajaran"
              className="h-9 px-3 rounded-xl text-xs font-medium bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline flex items-center gap-1 shrink-0"
              title="Lihat Arsip Seluruh Jurnal KBM"
            >
              <span>Arsip jurnal</span>
            </Link>
          </div>
        </div>

        {/* Sub-bar Kontrol Khusus Mingguan */}
        {jurnalWidgetTimeframe === "minggu_ini" && (
          <div className="bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-m3-onSurface flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                <span>Pilihan pekan:</span>
              </span>
              <div className="bg-m3-surface p-1 rounded-xl border border-m3-outline flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setJurnalWeekOffset(0)}
                  className={`h-7 px-3 text-xs font-medium rounded-lg cursor-pointer ${
                    jurnalWeekOffset === 0
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Pekan ini
                </button>
                <button
                  type="button"
                  onClick={() => setJurnalWeekOffset(-1)}
                  className={`h-7 px-3 text-xs font-medium rounded-lg cursor-pointer ${
                    jurnalWeekOffset === -1
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Pekan lalu
                </button>
              </div>
              <span className="text-xs font-medium text-m3-onSurfaceVariant bg-m3-surface px-2.5 py-1 rounded-lg border border-m3-outline tabular-nums">
                {unfilledJournalsData.weekInfo?.formattedRange}
              </span>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
              <button
                type="button"
                onClick={handleCopyAllWeeklyDigest}
                className="h-9 px-3 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                title="Salin rekap pesan seluruh ustadz yang belum mengisi jurnal untuk dibagikan ke WhatsApp grup"
              >
                <Megaphone className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Salin rekap grup WA</span>
              </button>

              <div className="bg-m3-surface p-1 rounded-xl border border-m3-outline flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setJurnalViewMode("cards")}
                  className={`h-7 px-2.5 text-xs font-medium rounded-lg flex items-center gap-1 cursor-pointer ${
                    jurnalViewMode === "cards"
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                  title="Tampilan kartu bergeser"
                >
                  <ArrowLeftRight className="w-3 h-3" strokeWidth={1.5} />
                  <span>Kartu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setJurnalViewMode("matrix")}
                  className={`h-7 px-2.5 text-xs font-medium rounded-lg flex items-center gap-1 cursor-pointer ${
                    jurnalViewMode === "matrix"
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                  title="Tampilan matriks hari (Senin - Jumat)"
                >
                  <BarChart2 className="w-3 h-3" strokeWidth={1.5} />
                  <span>Matriks hari</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sub-bar Kontrol Khusus Bulanan */}
        {jurnalWidgetTimeframe === "bulan_ini" && (
          <div className="bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-m3-onSurface flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                <span>Pilihan bulan:</span>
              </span>
              <div className="bg-m3-surface p-1 rounded-xl border border-m3-outline flex items-center gap-1">
                {(() => {
                  const nowWib = getWIBDate();
                  const curYm = getWIBDateString(nowWib).slice(0, 7);
                  const lastMonthDate = new Date(nowWib.getFullYear(), nowWib.getMonth() - 1, 1);
                  const lastYm = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => setJurnalSelectedMonth(curYm)}
                        className={`h-7 px-3 text-xs font-medium rounded-lg cursor-pointer ${
                          jurnalSelectedMonth === curYm
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        Bulan ini
                      </button>
                      <button
                        type="button"
                        onClick={() => setJurnalSelectedMonth(lastYm)}
                        className={`h-7 px-3 text-xs font-medium rounded-lg cursor-pointer ${
                          jurnalSelectedMonth === lastYm
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        Bulan lalu
                      </button>
                    </>
                  );
                })()}
              </div>

              <select
                value={jurnalSelectedMonth}
                onChange={(e) => setJurnalSelectedMonth(e.target.value)}
                className="h-9 px-2.5 text-xs font-medium bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface outline-none cursor-pointer"
              >
                {availableJournalMonths.map((m) => {
                  const isCurrent = m.value === getWIBDateString().slice(0, 7);
                  return (
                    <option key={m.value} value={m.value}>
                      {m.label} {isCurrent ? "(Bulan Ini)" : ""}
                    </option>
                  );
                })}
              </select>

              <span className="text-xs font-medium text-m3-onSurfaceVariant bg-m3-surface px-2.5 py-1 rounded-lg border border-m3-outline">
                Periode: {formatIndonesianMonthYear(jurnalSelectedMonth)}
              </span>
            </div>
          </div>
        )}

        {/* Quick KPI Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl">
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              {jurnalWidgetTimeframe === "minggu_ini"
                ? "Ustadz belum lengkap pekan ini"
                : jurnalWidgetTimeframe === "bulan_ini"
                ? `Ustadz belum lengkap (${formatIndonesianMonthYear(jurnalSelectedMonth)})`
                : "Ustadz perlu diingatkan"}
            </span>
            <div className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {unfilledJournalsData.missingTeachersCount}{" "}
              <span className="text-xs font-normal text-m3-onSurfaceVariant">ustadz</span>
            </div>
          </div>

          <div className="p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl">
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              {jurnalWidgetTimeframe === "minggu_ini"
                ? "Sesi belum diisi pekan ini"
                : jurnalWidgetTimeframe === "bulan_ini"
                ? `Sesi belum terisi (${formatIndonesianMonthYear(jurnalSelectedMonth)})`
                : "Sesi KBM belum terisi"}
            </span>
            <div className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {unfilledJournalsData.missingCount}{" "}
              <span className="text-xs font-normal text-m3-onSurfaceVariant">sesi KBM</span>
            </div>
          </div>

          <div className="p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl">
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              {jurnalWidgetTimeframe === "minggu_ini"
                ? "Sesi terisi pekan ini"
                : jurnalWidgetTimeframe === "bulan_ini"
                ? `Sesi terisi (${formatIndonesianMonthYear(jurnalSelectedMonth)})`
                : "Sesi KBM terisi"}
            </span>
            <div className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {unfilledJournalsData.totalFilledSessions}{" "}
              <span className="text-xs font-normal text-m3-onSurfaceVariant">
                / {unfilledJournalsData.totalScheduledSessions} sesi
              </span>
            </div>
          </div>

          <div className="p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl">
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              {jurnalWidgetTimeframe === "minggu_ini"
                ? "Kepatuhan jurnal pekan ini"
                : jurnalWidgetTimeframe === "bulan_ini"
                ? `Kepatuhan (${formatIndonesianMonthYear(jurnalSelectedMonth)})`
                : "Tingkat kepatuhan jurnal"}
            </span>
            <div className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {unfilledJournalsData.complianceRate}%
            </div>
            <div className="w-full bg-m3-outline/40 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-m3-secondary h-full rounded-full"
                style={{ width: `${unfilledJournalsData.complianceRate}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Filter Toolbar & Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outline overflow-x-auto scrollbar-none max-w-full shrink-0">
            <button
              type="button"
              onClick={() => setJurnalStatusFilter("belum")}
              className={`h-8 px-3 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer tabular-nums ${
                jurnalStatusFilter === "belum"
                  ? "bg-mti-navy text-white"
                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
              }`}
            >
              Belum ({unfilledJournalsData.missingTeachersCount})
            </button>
            <button
              type="button"
              onClick={() => setJurnalStatusFilter("semua")}
              className={`h-8 px-3 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer tabular-nums ${
                jurnalStatusFilter === "semua"
                  ? "bg-mti-navy text-white"
                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
              }`}
            >
              Semua ({unfilledJournalsData.totalScheduledTeachers})
            </button>
            <button
              type="button"
              onClick={() => setJurnalStatusFilter("lengkap")}
              className={`h-8 px-3 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer tabular-nums ${
                jurnalStatusFilter === "lengkap"
                  ? "bg-mti-navy text-white"
                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
              }`}
            >
              Lengkap ({unfilledJournalsData.completedTeachersCount})
            </button>
          </div>

          {/* Search Box & Slide Controls */}
          <div className="flex items-center gap-2 flex-1 min-w-[200px] justify-end">
            <div className="relative flex-1 max-w-[240px]">
              <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              <input
                type="text"
                value={jurnalSearchTerm}
                onChange={(e) => setJurnalSearchTerm(e.target.value)}
                placeholder="Cari ustadz atau mapel..."
                className="w-full h-9 pl-8 pr-3 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-base sm:text-xs font-medium focus:border-m3-primary outline-none"
              />
            </div>

            {!(jurnalWidgetTimeframe === "minggu_ini" && jurnalViewMode === "matrix") && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSlide("left")}
                  aria-label="Geser kartu ke kiri"
                  className="w-9 h-9 rounded-xl bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline flex items-center justify-center cursor-pointer"
                  title="Geser ke kiri"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => handleSlide("right")}
                  aria-label="Geser kartu ke kanan"
                  className="w-9 h-9 rounded-xl bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline flex items-center justify-center cursor-pointer"
                  title="Geser ke kanan"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Content Body: Card Slide or Table Matrix */}
        {filteredTeachers.length === 0 ? (
          <div className="p-8 text-center bg-m3-surfaceLow border border-m3-outline rounded-2xl space-y-2.5">
            {jurnalWidgetTimeframe === "hari_ini" && unfilledJournalsData.isTodayHoliday ? (
              <>
                <div className="w-11 h-11 bg-m3-errorContainer text-m3-onErrorContainer rounded-full flex items-center justify-center mx-auto">
                  <Coffee className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h4 className="text-sm font-semibold text-m3-onSurface">
                  Hari libur resmi: {unfilledJournalsData.todayHoliday?.title || "Libur"}
                </h4>
                <p className="text-xs text-m3-onSurfaceVariant max-w-md mx-auto">
                  {unfilledJournalsData.todayHoliday?.description
                    ? `${unfilledJournalsData.todayHoliday.description}. Seluruh jadwal KBM diliburkan sehingga pengingat jurnal tidak dikirim.`
                    : "Seluruh kegiatan KBM diliburkan hari ini sesuai kalender akademik."}
                </p>
              </>
            ) : (
              <>
                <div className="w-11 h-11 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h4 className="text-sm font-semibold text-m3-onSurface">
                  {jurnalStatusFilter === "belum"
                    ? "Semua ustadz sudah mengisi jurnal"
                    : "Tidak ada data ustadz yang sesuai filter"}
                </h4>
                <p className="text-xs text-m3-onSurfaceVariant max-w-md mx-auto">
                  {jurnalStatusFilter === "belum"
                    ? `Seluruh jadwal pada periode ${
                        jurnalWidgetTimeframe === "hari_ini"
                          ? "hari ini"
                          : jurnalWidgetTimeframe === "minggu_ini"
                          ? "pekan ini"
                          : `bulan ${formatIndonesianMonthYear(jurnalSelectedMonth)}`
                      } sudah dilaporkan.`
                    : "Ubah filter status atau kata kunci pencarian."}
                </p>
              </>
            )}
          </div>
        ) : jurnalWidgetTimeframe === "minggu_ini" && jurnalViewMode === "matrix" ? (
          /* TAMPILAN MATRIKS MINGGUAN */
          <div className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant text-xs font-semibold">
                    <th className="py-3 px-4 min-w-[180px]">Ustadz</th>
                    {unfilledJournalsData.weekInfo?.days.map((day) => (
                      <th key={day.dateStr} className="py-3 px-3 text-center min-w-[100px]">
                        <div>{day.dayName}</div>
                        <div className="text-xs font-normal text-m3-onSurfaceVariant tabular-nums">{day.dateStr.slice(5)}</div>
                      </th>
                    ))}
                    <th className="py-3 px-4 text-center min-w-[120px]">Progres pekan</th>
                    <th className="py-3 px-4 text-center min-w-[150px]">Pengingat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline/60">
                  {filteredTeachers.map((t) => {
                    const isComplete = t.missingItems.length === 0;
                    const isExpanded = expandedTeacher === t.teacherName;
                    const weekTotal = t.totalScheduled;
                    const weekFilled = t.totalFilled;
                    const pct = weekTotal > 0 ? Math.round((weekFilled / weekTotal) * 100) : 100;

                    return (
                      <React.Fragment key={t.teacherName}>
                        <tr className={`hover:bg-m3-surfaceLow ${!isComplete ? "bg-m3-errorContainer/20" : ""}`}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-semibold text-xs shrink-0 ${isComplete ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer"}`}>
                                {t.teacherName.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <h5 className="font-semibold text-xs text-m3-onSurface truncate" title={t.teacherName}>
                                  {t.teacherName}
                                </h5>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {t.phone ? (
                                    <span className="text-xs text-m3-secondary font-medium flex items-center gap-1 tabular-nums">
                                      <Phone className="w-3 h-3" strokeWidth={1.5} />
                                      <span className="truncate max-w-[105px]">{t.phone}</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditPhone(t)}
                                      className="text-xs text-m3-tertiary hover:underline font-medium cursor-pointer"
                                    >
                                      + No WA
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditPhone(t)}
                                    className="p-1 hover:bg-m3-outline/25 rounded text-m3-onSurfaceVariant cursor-pointer"
                                    title="Kelola nomor telepon ustadz"
                                    aria-label={`Kelola nomor WhatsApp ${t.teacherName}`}
                                  >
                                    <Edit3 className="w-3 h-3" strokeWidth={1.5} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>

                          {unfilledJournalsData.weekInfo?.days.map((day) => {
                            const stats = t.dayBreakdown?.[day.dayName];

                            if (!stats || stats.total === 0) {
                              return (
                                <td key={day.dateStr} className="py-3 px-3 text-center text-m3-onSurfaceVariant font-medium">
                                  -
                                </td>
                              );
                            }

                            if (stats.missing === 0) {
                              return (
                                <td key={day.dateStr} className="py-3 px-3 text-center">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
                                    <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />
                                    {stats.filled}/{stats.total}
                                  </span>
                                </td>
                              );
                            }

                            return (
                              <td key={day.dateStr} className="py-3 px-3 text-center">
                                <div className="inline-flex flex-col items-center">
                                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-m3-errorContainer text-m3-onErrorContainer flex items-center gap-1 tabular-nums">
                                    <AlertCircle className="w-3 h-3" strokeWidth={1.5} />
                                    {stats.missing} belum
                                  </span>
                                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                                    ({stats.filled}/{stats.total})
                                  </span>
                                </div>
                              </td>
                            );
                          })}

                          <td className="py-3 px-4 text-center">
                            <div className="space-y-1">
                              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-m3-onSurface tabular-nums">
                                <span>{weekFilled}/{weekTotal}</span>
                                <span className="text-xs font-normal text-m3-onSurfaceVariant">({pct}%)</span>
                              </div>
                              <div className="w-20 mx-auto bg-m3-surfaceLow border border-m3-outline h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isComplete ? "bg-m3-secondary" : "bg-m3-error"}`}
                                  style={{ width: `${pct}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {!isComplete ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleSendWaReminder(t)}
                                    className="h-8 px-2.5 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                                    title={t.phone ? "Kirim pengingat mingguan via WhatsApp" : "Input nomor WA ustadz"}
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                                    <span className="hidden sm:inline">WA</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyReminder(t)}
                                    aria-label={`Salin pengingat ${t.teacherName}`}
                                    className="h-8 px-2 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                                    title="Salin pesan pengingat mingguan"
                                  >
                                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedTeacher(isExpanded ? null : t.teacherName)}
                                    aria-label={isExpanded ? "Sembunyikan rincian sesi" : "Tampilkan rincian sesi"}
                                    className={`h-8 px-2 rounded-lg border cursor-pointer ${isExpanded ? "bg-m3-primaryContainer border-m3-primary text-m3-onPrimaryContainer" : "bg-m3-surfaceLow border-m3-outline text-m3-onSurfaceVariant hover:text-m3-onSurface"}`}
                                    title={isExpanded ? "Sembunyikan rincian sesi" : "Tampilkan rincian sesi belum diisi"}
                                  >
                                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} /> : <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />}
                                  </button>
                                </>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center gap-1">
                                  <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  <span>100% tertib</span>
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Accordion Rincian Sesi */}
                        {isExpanded && !isComplete && (
                          <tr className="bg-m3-surfaceLow">
                            <td colSpan={8} className="py-3 px-5 border-t border-m3-outline">
                              <div className="space-y-2">
                                <span className="text-xs font-medium text-m3-error block">
                                  Rincian {t.missingItems.length} sesi belum diisi Ustadz {t.teacherName}:
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                                  {t.missingItems.map((m, idx) => (
                                    <div key={m.id || idx} className="bg-m3-surface border border-m3-outline rounded-xl p-2.5 text-xs space-y-1">
                                      <div className="flex items-center justify-between text-xs font-medium">
                                        <span className="px-1.5 py-0.5 rounded bg-m3-errorContainer text-m3-onErrorContainer">
                                          {m.dayName}
                                        </span>
                                        <span className="text-m3-onSurfaceVariant tabular-nums">{m.date}</span>
                                      </div>
                                      <p className="font-semibold text-m3-onSurface truncate text-xs">
                                        {m.className} • {m.subject}
                                      </p>
                                      <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                                        {m.timeSlot || "Sesi KBM"}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* TAMPILAN KARTU (CARD SLIDER VIEW) */
          <div>
            <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant font-medium mb-2.5 px-1">
              <span className="flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                Geser kartu ke samping untuk meninjau status ustadz
              </span>
              <span className="bg-m3-surfaceLow px-2.5 py-0.5 rounded-full border border-m3-outline text-xs tabular-nums">
                {filteredTeachers.length} ustadz
              </span>
            </div>

            <div
              ref={sliderRef}
              className="flex gap-3.5 overflow-x-auto pb-2 pt-1 px-0.5 custom-scrollbar snap-x snap-mandatory scroll-smooth"
            >
              {filteredTeachers.map((t) => {
                const isComplete = t.missingItems.length === 0;

                return (
                  <div
                    key={t.teacherName}
                    className={`w-[290px] sm:w-[320px] h-[270px] shrink-0 snap-start border rounded-2xl p-3.5 flex flex-col justify-between ${
                      isComplete
                        ? "bg-m3-secondaryContainer/20 border-m3-outline"
                        : "bg-m3-surfaceLow border-m3-outline"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-m3-outline/70">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center font-semibold text-xs shrink-0 ${
                              isComplete
                                ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                : "bg-m3-errorContainer text-m3-onErrorContainer"
                            }`}
                          >
                            {t.teacherName.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <h4
                              className="text-xs font-semibold text-m3-onSurface truncate max-w-[170px]"
                              title={t.teacherName}
                            >
                              {t.teacherName}
                            </h4>
                            <div className="mt-0.5">
                              {isComplete ? (
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer inline-flex items-center gap-1 tabular-nums">
                                  <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />
                                  Lengkap ({t.totalFilled}/{t.totalScheduled})
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-m3-errorContainer text-m3-onErrorContainer inline-block tabular-nums">
                                  {t.missingItems.length} sesi belum diisi
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenEditPhone(t)}
                          aria-label={`Kelola nomor WhatsApp ${t.teacherName}`}
                          className="p-1.5 bg-m3-surface hover:bg-m3-outline/25 text-m3-onSurfaceVariant hover:text-m3-onSurface border border-m3-outline rounded-lg text-xs cursor-pointer shrink-0"
                          title="Kelola nomor telepon / WhatsApp ustadz"
                        >
                          <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>

                      <div className="mt-2">
                        {t.phone ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer max-w-full tabular-nums">
                            <Phone className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                            <span className="truncate">WA: {t.phone}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                            <AlertCircle className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                            <span>Belum ada nomor</span>
                            <button
                              type="button"
                              onClick={() => handleOpenEditPhone(t)}
                              className="underline font-semibold cursor-pointer ml-0.5"
                            >
                              + Input
                            </button>
                          </span>
                        )}
                      </div>

                      <div className="pt-2">
                        {!isComplete ? (
                          <div className="space-y-1.5">
                            <span className="text-xs font-medium text-m3-error block">
                              Sesi belum diisi:
                            </span>
                            <div className="space-y-1 max-h-[90px] overflow-y-auto pr-1 custom-scrollbar">
                              {jurnalWidgetTimeframe === "minggu_ini" && t.missingByDay ? (
                                Object.entries(t.missingByDay).map(([day, items]) => {
                                  if (!items || items.length === 0) return null;
                                  return (
                                    <div key={day} className="space-y-0.5">
                                      <span className="text-xs font-medium text-m3-onPrimaryContainer bg-m3-primaryContainer px-1.5 py-0.5 rounded inline-block tabular-nums">
                                        {day} ({items.length})
                                      </span>
                                      {items.map((m, idx) => (
                                        <div
                                          key={m.id || idx}
                                          className="bg-m3-surface border border-m3-outline rounded-lg p-1.5 text-xs"
                                        >
                                          <p
                                            className="font-medium text-m3-onSurface truncate text-xs"
                                            title={`${m.className} • ${m.subject}`}
                                          >
                                            {m.className} • {m.subject}
                                          </p>
                                          <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                                            {m.timeSlot || "Sesi KBM"}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })
                              ) : (
                                t.missingItems.map((m, idx) => (
                                  <div
                                    key={m.id || idx}
                                    className="bg-m3-surface border border-m3-outline rounded-lg p-1.5 text-xs"
                                  >
                                    <p
                                      className="font-medium text-m3-onSurface truncate text-xs"
                                      title={`${m.className} • ${m.subject}`}
                                    >
                                      {m.className} • {m.subject}
                                    </p>
                                    <p className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                                      {m.dayName}, {m.date} • {m.timeSlot || "Sesi KBM"}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="py-4 text-center text-xs text-m3-secondary flex flex-col items-center justify-center">
                            <CheckCircle2 className="w-5 h-5 mb-1" strokeWidth={1.5} />
                            <span className="font-semibold text-xs">Tertib jurnal</span>
                            <span className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                              Semua {t.totalFilled} sesi telah dilaporkan.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-m3-outline/70 flex items-center justify-between gap-2 mt-auto">
                      {!isComplete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSendWaReminder(t)}
                            className="flex-1 h-8 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                            title={
                              t.phone
                                ? `Kirim pengingat ${jurnalWidgetTimeframe === "minggu_ini" ? "mingguan" : "harian"} resmi ke WhatsApp ustadz`
                                : "Input nomor WhatsApp dan kirim pesan"
                            }
                          >
                            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Ingatkan WA</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyReminder(t)}
                            className="h-8 px-3 bg-m3-surface hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline rounded-xl text-xs font-medium flex items-center justify-center gap-1 cursor-pointer"
                            title="Salin draf teks pesan pengingat ke clipboard"
                          >
                            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Salin</span>
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-medium text-m3-secondary flex items-center justify-center gap-1 mx-auto py-1 tabular-nums">
                          <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Kepatuhan 100%</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Modal: Input / Edit Nomor WhatsApp Ustadz */}
        {editingPhoneTeacher && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Kelola Nomor WhatsApp"
          >
            <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-3 w-full max-w-md p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-m3-outline">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                    <Phone className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-m3-onSurface">
                      Kelola nomor WhatsApp
                    </h4>
                    <p className="text-xs text-m3-onSurfaceVariant">
                      {editingPhoneTeacher.teacherName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPhoneTeacher(null)}
                  aria-label="Tutup dialog nomor WhatsApp"
                  className="p-1.5 rounded-full hover:bg-m3-surfaceLow text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-m3-onSurfaceVariant leading-relaxed">
                  Nomor ini disimpan ke profil ustadz untuk mengaktifkan tombol kirim pengingat WhatsApp.
                </p>

                <div>
                  <label className="block text-xs font-medium text-m3-onSurface mb-1.5">
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Contoh: 081226150800 atau 6281226150800"
                    className="w-full h-10 px-3.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm font-medium text-m3-onSurface focus:border-m3-primary outline-none tabular-nums"
                    autoFocus
                  />
                  <span className="text-xs text-m3-onSurfaceVariant mt-1 block">
                    Awali dengan 08 atau 628. Sistem memformat tautan kirim pesan otomatis.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setEditingPhoneTeacher(null)}
                  className="h-9 px-4 rounded-xl text-xs font-medium bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isSavingPhone}
                  onClick={handleSaveTeacherPhone}
                  className="h-9 px-5 rounded-xl text-xs font-medium bg-mti-navy hover:opacity-95 text-white cursor-pointer disabled:opacity-50"
                >
                  {isSavingPhone ? "Menyimpan..." : "Simpan nomor"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}

// =========================================================================
// SIDEBAR STACKED FEED: LOG AUDIT, TUGAS TAP & RANKING KELAS
// =========================================================================
export function AdminSidebarStackedFeed() {
  const context = useContext(AdminDashboardContext);
  const [activeTab, setActiveTab] = useState<"log" | "tap" | "ranking">("log");

  if (!context) return null;

  const {
    recentActivities,
    activeTaps,
    filteredClasses,
    classPerformance,
    selectedClassFilter,
    setSelectedClassFilter,
  } = context;

  return (
    <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 p-4 sm:p-5 space-y-3.5">
      {/* Header & Tab Switcher */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-m3-secondary"></div>
            <h4 className="text-sm font-semibold text-m3-onSurface">
              Pusat info &amp; audit
            </h4>
          </div>
          <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
            {activeTab === "log"
              ? `${recentActivities.length} log`
              : activeTab === "tap"
              ? `${activeTaps.length} tugas`
              : `${classPerformance.length} rombel`}
          </span>
        </div>

        {/* Segmented Switcher Controls */}
        <div className="grid grid-cols-3 gap-1 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outline text-center">
          <button
            type="button"
            onClick={() => setActiveTab("log")}
            className={`h-8 px-1 rounded-lg text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === "log"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Log</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tap")}
            className={`h-8 px-1 rounded-lg text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === "tap"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Tugas</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ranking")}
            className={`h-8 px-1 rounded-lg text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === "ranking"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Peringkat</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Log Audit Terkini */}
      {activeTab === "log" && (
        <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1 custom-scrollbar">
          {recentActivities.length === 0 ? (
            <div className="p-5 text-center text-xs text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-xl">
              Belum ada log aktivitas hari ini.
            </div>
          ) : (
            recentActivities.map((act) => (
              <div
                key={act.id}
                className="p-2.5 rounded-xl bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline flex items-start justify-between gap-2 text-xs"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-full ${act.avatarBg} font-semibold text-xs flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    {act.actor.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="font-semibold text-m3-onSurface truncate max-w-[120px]" title={act.actor}>
                        {normalizeTeacherName(act.actor)}
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant">
                        ({act.role})
                      </span>
                    </div>
                    <p className="text-xs text-m3-onSurfaceVariant mt-0.5 break-words">
                      <span className="font-medium text-m3-onSurface">
                        {act.action}:
                      </span>{" "}
                      {act.target}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 flex flex-col items-end gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-medium ${act.statusBadge.bg} ${act.statusBadge.textCol} truncate max-w-[115px]`}
                    title={act.statusBadge.text}
                  >
                    {act.statusBadge.text}
                  </span>
                  <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                    {act.timeAgo}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Daftar Tugas TAP */}
      {activeTab === "tap" && (
        <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1 custom-scrollbar">
          {activeTaps.length === 0 ? (
            <div className="p-5 text-center text-xs text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-xl">
              <AlertCircle className="w-5 h-5 mx-auto mb-1 opacity-60" strokeWidth={1.5} />
              <span>Belum ada tugas aktif di sistem.</span>
            </div>
          ) : (
            activeTaps.map((tap) => (
              <div
                key={tap.id}
                className={`${tap.color} rounded-xl p-2.5 border border-m3-outline text-xs space-y-1`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-xs font-medium text-m3-onSurfaceVariant truncate max-w-[150px]">
                    {tap.kitab}
                  </span>
                  <span className="text-xs font-medium bg-m3-surface border border-m3-outline px-2 py-0.5 rounded-md text-m3-onSurface tabular-nums">
                    {tap.totalSoal} soal
                  </span>
                </div>
                <h5 className="text-xs font-semibold text-m3-onSurface line-clamp-1">
                  {tap.bab}
                </h5>
                <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant pt-1 border-t border-m3-outline/60">
                  <span className="truncate max-w-[130px]">
                    {tap.pengampu} • {tap.targetClass}
                  </span>
                  <span className="flex items-center gap-1 shrink-0 tabular-nums">
                    <Clock className="w-3 h-3" strokeWidth={1.5} /> {tap.deadline}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Ranking & Performa Rombel */}
      {activeTab === "ranking" && (
        <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1 custom-scrollbar">
          <div className="mb-2">
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="w-full h-9 text-xs font-medium bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl px-2.5 outline-none cursor-pointer"
            >
              <option value="all">Semua rombel ({classPerformance.length})</option>
              {classPerformance.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {filteredClasses.map((cls, idx) => (
            <div
              key={cls.id}
              className="p-2.5 rounded-xl bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-6 h-6 rounded-lg font-medium text-xs flex items-center justify-center shrink-0 tabular-nums ${
                    idx === 0
                      ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                      : idx === 1
                      ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                      : idx === 2
                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                      : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline"
                  }`}
                >
                  #{idx + 1}
                </div>
                <div className="min-w-0">
                  <h5 className="text-xs font-semibold text-m3-onSurface truncate">
                    {cls.name}
                  </h5>
                  <span className="text-xs text-m3-onSurfaceVariant block tabular-nums">
                    {cls.jurnalSelesai} jurnal • Nilai: {cls.rataNilai}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-right shrink-0">
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">
                    Hadir
                  </span>
                  <span className="text-xs font-semibold text-m3-onSurface tabular-nums">
                    {cls.kehadiran}%
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls.statusColor}`}
                >
                  {cls.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer Navigation Link */}
      <div className="pt-2 border-t border-m3-outline flex items-center justify-between text-xs text-m3-onSurfaceVariant">
        {activeTab === "log" && (
          <span className="text-xs font-medium text-m3-secondary flex items-center gap-1 ml-auto">
            <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> Tercatat sistem
          </span>
        )}
        {activeTab === "tap" && (
          <Link
            href="/dashboard/admin/arsip-pembelajaran"
            className="text-xs font-medium text-m3-primary hover:underline flex items-center gap-1 ml-auto"
          >
            Semua tugas TAP <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        )}
        {activeTab === "ranking" && (
          <Link
            href="/dashboard/admin/akademik"
            className="text-xs font-medium text-m3-primary hover:underline flex items-center gap-1 ml-auto"
          >
            Evaluasi akademik <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 🚀 EXPORT UTAMA ADMIN LIVE CHARTS (AUTO-WRAP PROVIDER JIKA MANDIRI)
// =========================================================================
export function AdminLiveCharts() {
  const ctx = useContext(AdminDashboardContext);
  if (!ctx) {
    return (
      <AdminLiveChartsProvider>
        <AdminLiveChartsInner />
      </AdminLiveChartsProvider>
    );
  }
  return <AdminLiveChartsInner />;
}


