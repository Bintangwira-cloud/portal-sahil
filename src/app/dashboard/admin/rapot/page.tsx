"use client";

import React, { Suspense, useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getCachedRapotDatasetAction, getCachedReferenceDataAction } from "@/app/actions/cached-data-actions";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  FileText,
  Search,
  Printer,
  Download,
  Award,
  BookOpen,
  AlertTriangle,
  GraduationCap,
  Eye,
  X,
  UserCheck,
  TrendingUp,
  RefreshCw,
  FileCheck,
  FileArchive,
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  Info,
  Edit3,
  SlidersHorizontal,
  Save,
  Loader2
} from "lucide-react";
import * as XLSX from "xlsx";
import { PageHeader, StatusBadge, SurfaceCard } from "@/components/ui";
import {
  KATEGORI_SEKOLAH,
  KELAS_ANGKATAN,
  getEquivalentClasses,
  normalizeClassName,
  isMapelUmum,
  parseSubjectAndBook,
  getDiniyahPredicate
} from "@/lib/constants";
import {
  getWIBDateString,
  getTodayRapotDatePlace,
  resolveRapotDatePlace,
  formatRapotDatePlaceFromISO,
} from "@/lib/utils/date";
import { KaldikJournalExemptEventLike, resolveActiveAcademicPeriod } from "@/lib/utils/kaldik";
import {
  calculateAttendancePercentage,
  aggregateStudentAttendanceByDate,
  addCanvasToPdfA4Fit,
  captureA4SheetCanvas,
  resolveStudentNomorInduk,
  isUjianAssignment,
  extractAnswerScore,
  matchesStudentTargetClass,
  findBestStudentAnswer,
  ScheduleDocLike,
  isSmaStudent,
  isMtiReportStudent,
  isTahfidzOrMutunSubject,
  DEFAULT_MTI_DIRECTOR_NAME,
  DEFAULT_MTI_DIRECTOR_TITLE,
  resolveDiniyahPrincipalName,
  resolveDiniyahProgramLabel,
  getDiniyahCanonicalSubjectKey,
  extractScheduledDiniyahSubjectsForClass
} from "@/lib/utils/rapot";
import { getDiniyahReportsAction, getRapotKopSettingsAction, saveDiniyahPrintMetaAction } from "@/app/actions/rapot-actions";
import { DiniyahReportOverride, RapotKopSettings } from "@/types";
import { resolveRapotKopUnit } from "@/lib/utils/rapot-kop";
import RapotJenjangNav from "@/components/RapotJenjangNav";
import { RapotKopHeader } from "@/components/RapotKopHeader";
import { RapotKopEditorModal } from "@/components/RapotKopEditorModal";
import { RapotPrintIdentityEditor } from "@/components/RapotPrintIdentityEditor";
import { ResponsiveA4Preview } from "@/components/ResponsiveA4Preview";
import AdminManualGradeModal from "@/components/AdminManualGradeModal";
import DiniyahReportEditorModal, {
  DiniyahReportEditorInitialData,
} from "@/components/DiniyahReportEditorModal";



// ============================================================================
// TYPES
// ============================================================================
interface StudentItem {
  id: string;
  name: string;
  username: string;
  nomorInduk?: string;
  className: string;
  category: string;
  gender?: string;
  birthDate?: string;
  address?: string;
}

interface DiniyahGradeRow {
  subjectKey: string;
  lessonName: string;
  bookName: string;
  kehadiranScore: number;
  tugasAvg: number;
  tugasCount: number;
  ujianAvg: number;
  ujianCount: number;
  adabScore?: number;
  ujianScores?: number[];
  score: number;
  predicate: string;
  predicateArabic: string;
  hasGrade: boolean;
  fromSchedule?: boolean;
  isManualScore?: boolean;
  source?: "guru_mapel" | "admin_override";
  gradedByName?: string;
  gradedAt?: number;
}

interface StudentReportSummary {
  student: StudentItem;
  kehadiranScore: number;
  attStats: {
    hadir: number;
    terlambat: number;
    excused: number; // izin + sakit
    sakit: number;
    izin: number;
    alpa: number;
    total: number;
  };
  tugasAvg: number;
  ujianAvg: number;
  rataRataUmum: number;
  predicate: string;
  predicateArabic: string;
  ranking: number;
  diniyahGrades: DiniyahGradeRow[];
  autoDiniyahGrades: DiniyahGradeRow[];
  hasManualOverride: boolean;
  override?: DiniyahReportOverride | null;
}

function AdminRapotPageContent() {
  const { user } = useAuth();
  const toast = useToast();
  const searchParams = useSearchParams();
  const isSmaMode = (searchParams.get("jenjang") || "").toLowerCase() === "sma";
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Raw Data
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [allAttendance, setAllAttendance] = useState<any[]>([]);
  const [allLeaves, setAllLeaves] = useState<any[]>([]);
  const [allAssignments, setAllAssignments] = useState<any[]>([]);
  const [allAnswers, setAllAnswers] = useState<any[]>([]);
  const [allSchedules, setAllSchedules] = useState<ScheduleDocLike[]>([]);
  const [diniyahOverridesMap, setDiniyahOverridesMap] = useState<Record<string, DiniyahReportOverride>>({});

  // Filter & Search (Dipisah antara tab Rapot SMA dan Rapot Diniyyah MTI & Marwah)
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(isSmaMode ? "SMA" : "MTI_ALL");
  const [selectedClass, setSelectedClass] = useState<string>("all");

  useEffect(() => {
    setSelectedCategory(isSmaMode ? "SMA" : "MTI_ALL");
    setSelectedClass("all");
  }, [isSmaMode]);
  const [sortBy, setSortBy] = useState<"name" | "grade_desc" | "grade_asc" | "att_asc">("grade_desc");

  // Detail & Print Modals
  const [selectedStudentReport, setSelectedStudentReport] = useState<StudentReportSummary | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [isManualGradeModalOpen, setIsManualGradeModalOpen] = useState(false);
  const [isDiniyahEditorOpen, setIsDiniyahEditorOpen] = useState(false);
  const [editingDiniyahReport, setEditingDiniyahReport] = useState<DiniyahReportEditorInitialData | null>(null);
  const [kopSettings, setKopSettings] = useState<RapotKopSettings | null>(null);
  const [isKopModalOpen, setIsKopModalOpen] = useState(false);
  const [kaldikEvents, setKaldikEvents] = useState<KaldikJournalExemptEventLike[]>([]);

  useEffect(() => {
    getRapotKopSettingsAction().then((res) => {
      if (res.success && res.data) setKopSettings(res.data);
    });
    getCachedReferenceDataAction(["kaldik"]).then((res) => {
      if (res.success && res.data?.kaldik) {
        setKaldikEvents(res.data.kaldik as KaldikJournalExemptEventLike[]);
      }
    });
  }, []);

  const [savingPrintMeta, setSavingPrintMeta] = useState(false);
  const [printMetaDirty, setPrintMetaDirty] = useState(false);

  // Keyboard Escape listener & body scroll lock for modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isKopModalOpen) return;
        if (isPrintModalOpen) {
          void handleClosePrintModal();
        } else {
          setIsDetailModalOpen(false);
        }
      }
    };
    if (isPrintModalOpen || isDetailModalOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPrintModalOpen, isDetailModalOpen, isKopModalOpen, printMetaDirty, selectedStudentReport]);

  // Custom Rapot Print State (Editable for Print Out)
  const defaultPeriod = useMemo(() => resolveActiveAcademicPeriod(kaldikEvents), [kaldikEvents]);
  const [showPrintSettings, setShowPrintSettings] = useState(false);
  const [printProgram, setPrintProgram] = useState(() => (isSmaMode ? "SMA" : "MTI"));
  const [printSemester, setPrintSemester] = useState(() => resolveActiveAcademicPeriod([]).shortSemesterLabel);
  const [printAngkatan, setPrintAngkatan] = useState("Angkatan 1");
  const [printAcademicYear, setPrintAcademicYear] = useState(() => resolveActiveAcademicPeriod([]).academicYear);

  useEffect(() => {
    if (!isPrintModalOpen) {
      setPrintSemester(defaultPeriod.shortSemesterLabel);
      setPrintAcademicYear(defaultPeriod.academicYear);
    }
  }, [defaultPeriod, isPrintModalOpen]);
  const [printDatePlace, setPrintDatePlace] = useState(() => getTodayRapotDatePlace());
  const [printPembinaName, setPrintPembinaName] = useState("Ustadz Abu Utsman Arifin");
  const [printMudirName, setPrintMudirName] = useState("Ustadz Ryan R Hakim, S.pd");
  const [printWaliSantriName, setPrintWaliSantriName] = useState("");
  const [printAdabStatus, setPrintAdabStatus] = useState("Baik");
  const [printKedisiplinanStatus, setPrintKedisiplinanStatus] = useState("Baik");

  // Tahfidz Progress Rows (Page 2)
  const [tahfidzQuranRows, setTahfidzQuranRows] = useState<{ desc: string; score: string; predicate: string }[]>([
    { desc: "Ziyadah & Muraja'ah Juz 30 (An-Naba' s/d An-Nas)", score: "88", predicate: "Jayyid Jiddan" },
    { desc: "Tahsin & Tilawah Al-Qur'an (Tajwid Terapan)", score: "92", predicate: "Mumtaz" },
  ]);

  const [tahfidzMutunRows, setTahfidzMutunRows] = useState<{ desc: string; score: string; predicate: string }[]>([]);

  const printRef = useRef<HTMLDivElement>(null);

  // ==========================================================================
  // FETCH DATA
  // ==========================================================================
  const fetchData = async (forceRefresh?: boolean | React.MouseEvent) => {
    setRefreshing(true);
    const shouldForce = forceRefresh === true;
    const timeoutTimer = setTimeout(() => {
      setLoading(false);
      setRefreshing(false);
    }, 6000);

    try {
      const [datasetRes, overridesRes] = await Promise.all([
        getCachedRapotDatasetAction(shouldForce),
        getDiniyahReportsAction()
      ]);

      if (datasetRes.success && datasetRes.data) {
        const siswaOnly = datasetRes.data.students.filter(
          (s: any) => !s.role || s.role === "siswa"
        );
        setStudents(siswaOnly as StudentItem[]);
        setAllAttendance(datasetRes.data.attendance);
        setAllLeaves(datasetRes.data.leaves);
        setAllAssignments(datasetRes.data.assignments);
        setAllAnswers(datasetRes.data.answers);
        setAllSchedules((datasetRes.data.schedules || []) as ScheduleDocLike[]);
      } else if (!datasetRes.success) {
        toast.error(datasetRes.error || "Gagal memuat dataset rapot terbaru.");
      }

      if (overridesRes.success && overridesRes.data) {
        const map: Record<string, DiniyahReportOverride> = {};
        overridesRes.data.forEach(item => {
          map[item.studentId] = item;
        });
        setDiniyahOverridesMap(map);
      } else if (!overridesRes.success) {
        toast.error(overridesRes.error || "Gagal memuat data edit manual rapot Diniyyah.");
      }
    } catch (err) {
      console.error("Gagal memuat data rapot:", err);
      toast.error(err instanceof Error ? err.message : "Gagal memuat data rapot.");
    } finally {
      clearTimeout(timeoutTimer);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ==========================================================================
  // CALCULATE REPORT SUMMARIES PER STUDENT (DINIYAH CURRICULUM FOCUS)
  // ==========================================================================
  const reportsData = useMemo<StudentReportSummary[]>(() => {
    if (students.length === 0) return [];

    // Pre-group answers by studentId, username, and name
    const answersByStudent = new Map<string, any[]>();
    allAnswers.forEach(ans => {
      const keys = new Set<string>();
      if (ans.studentId) keys.add(ans.studentId);
      if (ans.username) keys.add(ans.username);
      if (ans.studentName) keys.add(ans.studentName.toLowerCase().trim());

      keys.forEach(key => {
        if (!answersByStudent.has(key)) answersByStudent.set(key, []);
        answersByStudent.get(key)!.push(ans);
      });
    });

    // Pre-group attendance
    const attByStudent = new Map<string, any[]>();
    allAttendance.forEach(a => {
      const keys = new Set<string>();
      if (a.studentId) keys.add(a.studentId);
      if (a.username) keys.add(a.username);
      if (a.studentName) keys.add(a.studentName.toLowerCase().trim());

      keys.forEach(key => {
        if (!attByStudent.has(key)) attByStudent.set(key, []);
        attByStudent.get(key)!.push(a);
      });
    });

    // Pre-group leaves
    const leavesByStudent = new Map<string, any[]>();
    allLeaves.forEach(l => {
      const keys = new Set<string>();
      if (l.studentId) keys.add(l.studentId);
      if (l.username) keys.add(l.username);
      if (l.studentName) keys.add(l.studentName.toLowerCase().trim());

      keys.forEach(key => {
        if (!leavesByStudent.has(key)) leavesByStudent.set(key, []);
        leavesByStudent.get(key)!.push(l);
      });
    });

    const calculated: StudentReportSummary[] = students.map(student => {
      const studentClass = student.className || "SMA Kelas 1";
      const equivalents = getEquivalentClasses(studentClass);

      // --- 1. Kehadiran ---
      const attMap = new Map<string, any>();
      (attByStudent.get(student.id) || []).forEach(a => attMap.set(a.id || `${a.date}_${a.studentId}`, a));
      (attByStudent.get(student.username) || []).forEach(a => attMap.set(a.id || `${a.date}_${a.studentId}`, a));
      (attByStudent.get(student.name.toLowerCase().trim()) || []).forEach(a => attMap.set(a.id || `${a.date}_${a.studentId}`, a));
      const myAtt = Array.from(attMap.values());

      const leaveMap = new Map<string, any>();
      (leavesByStudent.get(student.id) || []).forEach(l => leaveMap.set(l.id || `${l.startDate}_${l.studentId}`, l));
      (leavesByStudent.get(student.username) || []).forEach(l => leaveMap.set(l.id || `${l.startDate}_${l.studentId}`, l));
      (leavesByStudent.get(student.name.toLowerCase().trim()) || []).forEach(l => leaveMap.set(l.id || `${l.startDate}_${l.studentId}`, l));
      const myLeaves = Array.from(leaveMap.values());

      const attSummary = aggregateStudentAttendanceByDate(myAtt, myLeaves);
      let hadirCount = attSummary.hadir;
      let terlambatCount = attSummary.terlambat;
      let sakitCount = attSummary.sakit;
      let izinCount = attSummary.izin;
      let alpaCount = attSummary.alpa;

      const override = diniyahOverridesMap[student.id];

      if (override?.attendanceOverride?.enabled) {
        hadirCount = override.attendanceOverride.hadir;
        terlambatCount = override.attendanceOverride.terlambat;
        sakitCount = override.attendanceOverride.sakit;
        izinCount = override.attendanceOverride.izin;
        alpaCount = override.attendanceOverride.alpa;
      }

      const excusedCount = sakitCount + izinCount;
      const totalAttCount = hadirCount + terlambatCount + excusedCount + alpaCount;

      const calculatedAttScore = calculateAttendancePercentage({
        hadir: hadirCount,
        terlambat: terlambatCount,
        sakit: sakitCount,
        izin: izinCount,
        alpa: alpaCount,
      });

      // Combine student answers first so any recorded answer also links its assignment
      const ansMap = new Map<string, any>();
      (answersByStudent.get(student.id) || []).forEach(ans => ansMap.set(ans.id || ans.assignmentId, ans));
      (answersByStudent.get(student.username) || []).forEach(ans => ansMap.set(ans.id || ans.assignmentId, ans));
      (answersByStudent.get(student.name.toLowerCase().trim()) || []).forEach(ans => ansMap.set(ans.id || ans.assignmentId, ans));
      const myAnswers = Array.from(ansMap.values());

      // --- 2. Assignments for student's class equivalents (or directly answered by this student) ---
      const canonicalClass = normalizeClassName(studentClass, student.category);
      const myClassAssignments = allAssignments.filter(a => {
        if (matchesStudentTargetClass(a, equivalents, canonicalClass, student.category)) {
          return true;
        }
        return myAnswers.some(
          ans =>
            ans.assignmentId === a.id ||
            (a.quizId && (ans.quizId === a.quizId || ans.assignmentId === a.quizId))
        );
      });

      // Seed default Diniyyah subjects from class schedule (SMA), then merge class assignments cleanly
      const isMtiStudent = isMtiReportStudent(student);
      const subjectMap = new Map<
        string,
        { displaySubject: string; tugas: any[]; ujian: any[]; fromSchedule: boolean }
      >();
      const matchedAnswerIds = new Set<string>();

      if (isSmaStudent(student)) {
        const scheduledSubjects = extractScheduledDiniyahSubjectsForClass(
          allSchedules,
          studentClass,
          student.category
        );
        scheduledSubjects.forEach(schedSubject => {
          const canonicalKey = getDiniyahCanonicalSubjectKey(schedSubject);
          if (!subjectMap.has(canonicalKey)) {
            subjectMap.set(canonicalKey, {
              displaySubject: schedSubject,
              tugas: [],
              ujian: [],
              fromSchedule: true,
            });
          }
        });
      }

      myClassAssignments.forEach(a => {
        const rawSubject = (a.subject || a.quizTitle || "Pelajaran Umum").trim();
        
        // Exclude general school subjects (and Tahfidz/Mutun for MTI/Marwah)
        if (isMapelUmum(rawSubject) || (isMtiStudent && isTahfidzOrMutunSubject(rawSubject))) {
          return;
        }

        const canonicalKey = getDiniyahCanonicalSubjectKey(rawSubject);
        if (!subjectMap.has(canonicalKey)) {
          subjectMap.set(canonicalKey, {
            displaySubject: rawSubject,
            tugas: [],
            ujian: [],
            fromSchedule: false,
          });
        }
        if (isUjianAssignment(a)) {
          subjectMap.get(canonicalKey)!.ujian.push(a);
        } else {
          subjectMap.get(canonicalKey)!.tugas.push(a);
        }
      });

      // Calculate grade per Diniyah subject
      let diniyahGrades: DiniyahGradeRow[] = [];
      let totalScoreSum = 0;
      let gradedSubjectCount = 0;
      let totalTugasSum = 0;
      let totalTugasCount = 0;
      let totalUjianSum = 0;
      let totalUjianCount = 0;

      subjectMap.forEach((assignmentsGroup) => {
        const rawSubject = assignmentsGroup.displaySubject;
        const { tugas, ujian, fromSchedule } = assignmentsGroup;
        const { lessonName, bookName } = parseSubjectAndBook(rawSubject);

        if (tugas.length === 0 && ujian.length === 0) {
          diniyahGrades.push({
            subjectKey: rawSubject,
            lessonName,
            bookName,
            kehadiranScore: calculatedAttScore,
            tugasAvg: 0,
            tugasCount: 0,
            ujianAvg: 0,
            ujianCount: 0,
            score: 0,
            predicate: "-",
            predicateArabic: "-",
            hasGrade: false,
            fromSchedule,
            isManualScore: false,
          });
          return;
        }

        // Tugas Calculation
        let tugasScoreSum = 0;
        let tugasCompleted = 0;
        tugas.forEach(t => {
          const ans = findBestStudentAnswer(myAnswers, t);
          const sc = extractAnswerScore(ans);
          if (ans && sc !== null) {
            if (ans.id) matchedAnswerIds.add(ans.id);
            tugasScoreSum += sc;
            tugasCompleted++;
          }
        });
        const tugasAvg = tugas.length > 0 ? (tugasCompleted > 0 ? Math.round(tugasScoreSum / tugas.length) : 0) : 100;
        if (tugas.length > 0) {
          totalTugasSum += tugasAvg;
          totalTugasCount++;
        }

        // Ujian Calculation
        let ujianScoreSum = 0;
        let ujianCompleted = 0;
        ujian.forEach(u => {
          const ans = findBestStudentAnswer(myAnswers, u);
          const sc = extractAnswerScore(ans);
          if (ans && sc !== null) {
            if (ans.id) matchedAnswerIds.add(ans.id);
            ujianScoreSum += sc;
            ujianCompleted++;
          }
        });
        const ujianAvg = ujian.length > 0 ? (ujianCompleted > 0 ? Math.round(ujianScoreSum / ujian.length) : 0) : 100;
        if (ujian.length > 0) {
          totalUjianSum += ujianAvg;
          totalUjianCount++;
        }

        // Composite Nilai Diniyah
        // Jika ada ujian & tugas: 30% tugas + 50% ujian + 20% kehadiran
        let subjectFinal = 0;
        if (tugas.length > 0 && ujian.length > 0) {
          subjectFinal = Number(((calculatedAttScore * 0.20) + (tugasAvg * 0.30) + (ujianAvg * 0.50)).toFixed(2));
        } else if (tugas.length > 0) {
          subjectFinal = Number(((calculatedAttScore * 0.30) + (tugasAvg * 0.70)).toFixed(2));
        } else if (ujian.length > 0) {
          subjectFinal = Number(((calculatedAttScore * 0.30) + (ujianAvg * 0.70)).toFixed(2));
        } else {
          subjectFinal = calculatedAttScore;
        }

        totalScoreSum += subjectFinal;
        gradedSubjectCount++;
        const pred = getDiniyahPredicate(subjectFinal);

        diniyahGrades.push({
          subjectKey: rawSubject,
          lessonName,
          bookName,
          kehadiranScore: calculatedAttScore,
          tugasAvg,
          tugasCount: tugasCompleted,
          ujianAvg,
          ujianCount: ujianCompleted,
          score: subjectFinal,
          predicate: pred.latin,
          predicateArabic: pred.arabic,
          hasGrade: true,
          fromSchedule,
          isManualScore: false,
        });
      });

      diniyahGrades.sort((a, b) => a.lessonName.localeCompare(b.lessonName));
      const autoDiniyahGrades = diniyahGrades.map((g) => ({ ...g }));

      // Apply manual subject overrides if admin edited this student's report card
      if (override && Array.isArray(override.grades) && override.grades.length > 0) {
        const autoByCanonical = new Map<string, DiniyahGradeRow>();
        autoDiniyahGrades.forEach((g) => {
          autoByCanonical.set(getDiniyahCanonicalSubjectKey(g.subjectKey || g.lessonName), g);
        });
        const hiddenSet = new Set(
          (override.hiddenSubjectKeys || []).map((k) => getDiniyahCanonicalSubjectKey(k))
        );
        const seenCanonicals = new Set<string>();

        const visibleOverrideGrades = isMtiStudent
          ? override.grades.filter((g) => !isTahfidzOrMutunSubject(g.subjectKey || g.lessonName))
          : override.grades;

        const mergedGrades: DiniyahGradeRow[] = visibleOverrideGrades.map((g) => {
          const canonical = getDiniyahCanonicalSubjectKey(g.subjectKey || g.lessonName);
          seenCanonicals.add(canonical);
          const live = autoByCanonical.get(canonical);

          if (g.isManualScore === false && live) {
            return {
              subjectKey: g.subjectKey || live.subjectKey,
              lessonName: g.lessonName || live.lessonName,
              bookName: g.bookName || live.bookName,
              kehadiranScore: calculatedAttScore,
              tugasAvg: live.tugasAvg,
              tugasCount: live.tugasCount,
              ujianAvg: live.ujianAvg,
              ujianCount: live.ujianCount,
              score: live.score,
              predicate: live.predicate,
              predicateArabic: live.predicateArabic,
              hasGrade: live.hasGrade,
              fromSchedule: live.fromSchedule,
              isManualScore: false,
            };
          }

          const numericScore = Number(g.score || 0);
          const hasGrade = numericScore > 0;
          const pred = hasGrade ? getDiniyahPredicate(numericScore) : { latin: "-", arabic: "-" };
          return {
            subjectKey: g.subjectKey,
            lessonName: g.lessonName,
            bookName: g.bookName,
            kehadiranScore: typeof g.kehadiranScore === "number" ? g.kehadiranScore : calculatedAttScore,
            tugasAvg: g.tugasAvg ?? live?.tugasAvg ?? numericScore,
            tugasCount: live?.tugasCount ?? (hasGrade ? 1 : 0),
            ujianAvg: g.ujianAvg ?? live?.ujianAvg ?? numericScore,
            ujianCount: live?.ujianCount ?? (hasGrade ? 1 : 0),
            ...(typeof g.adabScore === "number" ? { adabScore: g.adabScore } : {}),
            ...(Array.isArray(g.ujianScores) ? { ujianScores: g.ujianScores } : {}),
            score: numericScore,
            predicate: pred.latin,
            predicateArabic: pred.arabic,
            hasGrade,
            fromSchedule: live?.fromSchedule,
            isManualScore: g.isManualScore !== false,
            ...(g.source ? { source: g.source } : {}),
            ...(g.gradedByName ? { gradedByName: g.gradedByName } : {}),
            ...(typeof g.gradedAt === "number" ? { gradedAt: g.gradedAt } : {}),
          };
        });

        autoDiniyahGrades.forEach((live) => {
          const canonical = getDiniyahCanonicalSubjectKey(live.subjectKey || live.lessonName);
          if (!seenCanonicals.has(canonical) && !hiddenSet.has(canonical)) {
            mergedGrades.push({ ...live, isManualScore: false });
          }
        });

        mergedGrades.sort((a, b) => a.lessonName.localeCompare(b.lessonName));
        diniyahGrades = mergedGrades;
        const gradedOverrideRows = diniyahGrades.filter(row => row.hasGrade);
        totalScoreSum = gradedOverrideRows.reduce((acc, row) => acc + Number(row.score || 0), 0);
        gradedSubjectCount = gradedOverrideRows.length;
      }

      const gradedRowsForOverall = diniyahGrades.filter(row => row.hasGrade);
      const overallTugas =
        override && diniyahGrades.length > 0
          ? gradedRowsForOverall.length > 0
            ? Math.round(
                gradedRowsForOverall.reduce((acc, row) => acc + Number(row.tugasAvg || 0), 0) /
                  gradedRowsForOverall.length
              )
            : 0
          : totalTugasCount > 0
            ? Math.round(totalTugasSum / totalTugasCount)
            : 100;
      const overallUjian =
        override && diniyahGrades.length > 0
          ? gradedRowsForOverall.length > 0
            ? Math.round(
                gradedRowsForOverall.reduce((acc, row) => acc + Number(row.ujianAvg || 0), 0) /
                  gradedRowsForOverall.length
              )
            : 0
          : totalUjianCount > 0
            ? Math.round(totalUjianSum / totalUjianCount)
            : 100;
      
      const overallGPA = gradedSubjectCount > 0
        ? Number((totalScoreSum / gradedSubjectCount).toFixed(2))
        : override && diniyahGrades.length > 0
          ? 0
          : Number(((calculatedAttScore * 0.25) + (overallTugas * 0.25) + (overallUjian * 0.50)).toFixed(2));

      const overallPred =
        override && diniyahGrades.length > 0 && gradedSubjectCount === 0
          ? { latin: "-", arabic: "-" }
          : getDiniyahPredicate(overallGPA);

      return {
        student,
        kehadiranScore: calculatedAttScore,
        attStats: {
          hadir: hadirCount,
          terlambat: terlambatCount,
          excused: excusedCount,
          sakit: sakitCount,
          izin: izinCount,
          alpa: alpaCount,
          total: totalAttCount,
        },
        tugasAvg: overallTugas,
        ujianAvg: overallUjian,
        rataRataUmum: overallGPA,
        predicate: overallPred.latin,
        predicateArabic: overallPred.arabic,
        ranking: 0,
        diniyahGrades,
        autoDiniyahGrades,
        hasManualOverride: Boolean(override),
        override: override || null,
      };
    });

    // Compute Class Rankings
    const classGroups = new Map<string, StudentReportSummary[]>();
    calculated.forEach(item => {
      const cls = item.student.className || "Umum";
      if (!classGroups.has(cls)) classGroups.set(cls, []);
      classGroups.get(cls)!.push(item);
    });

    classGroups.forEach(group => {
      group.sort((a, b) => b.rataRataUmum - a.rataRataUmum);
      group.forEach((item, idx) => {
        item.ranking = idx + 1;
      });
    });

    return calculated;
  }, [students, allAttendance, allLeaves, allAssignments, allAnswers, allSchedules, diniyahOverridesMap]);

  // ==========================================================================
  // FILTERING & SORTING (FOCUS TO DINIYAH: MTI & SMA)
  // ==========================================================================
  const filteredReports = useMemo(() => {
    let list = [...reportsData];

    // Filter Jenjang
    if (selectedCategory === "MTI_ALL") {
      list = list.filter(item => {
        const cat = (item.student.category || "").toUpperCase();
        const cls = (item.student.className || "").toUpperCase();
        const isSma = cat.includes("SMA") || cls.includes("SMA");
        return !isSma && (cat.includes("MTI") || cls.includes("MTI") || cat.includes("MARWAH") || cls.includes("MARWAH"));
      });
    } else if (selectedCategory === "DINIYAH_ALL") {
      // Fallback: SMA, MTI, Marwah (Ignore TK & SD)
      list = list.filter(item => {
        const cat = (item.student.category || "").toUpperCase();
        const cls = (item.student.className || "").toUpperCase();
        return cat.includes("SMA") || cls.includes("SMA") || cat.includes("MTI") || cls.includes("MTI") || cat.includes("MARWAH") || cls.includes("MARWAH");
      });
    } else if (selectedCategory !== "all") {
      list = list.filter(item => {
        const cat = (item.student.category || "").toUpperCase();
        const cls = (item.student.className || "").toUpperCase();
        if (selectedCategory === "SMA") return cat.includes("SMA") || cls.includes("SMA");
        if (selectedCategory === "MTI") return cat.includes("MTI") || cls.includes("MTI");
        if (selectedCategory === "Marwah") return cat.includes("MARWAH") || cls.includes("MARWAH");
        return true;
      });
    }

    // Filter Class
    if (selectedClass !== "all") {
      list = list.filter(item => item.student.className === selectedClass);
    }

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        item =>
          item.student.name.toLowerCase().includes(q) ||
          item.student.username.toLowerCase().includes(q) ||
          (item.student.className || "").toLowerCase().includes(q)
      );
    }

    // Sort By
    list.sort((a, b) => {
      if (sortBy === "name") return a.student.name.localeCompare(b.student.name);
      if (sortBy === "grade_desc") return b.rataRataUmum - a.rataRataUmum;
      if (sortBy === "grade_asc") return a.rataRataUmum - b.rataRataUmum;
      if (sortBy === "att_asc") return a.kehadiranScore - b.kehadiranScore;
      return 0;
    });

    return list;
  }, [reportsData, selectedCategory, selectedClass, searchQuery, sortBy]);

  // ==========================================================================
  // MACRO STATS
  // ==========================================================================
  const stats = useMemo(() => {
    if (filteredReports.length === 0) {
      return { totalSiswa: 0, avgSekolah: 0, avgKehadiran: 0, avgTugas: 0, avgUjian: 0, mumtazCount: 0 };
    }
    const count = filteredReports.length;
    const sumGPA = filteredReports.reduce((acc, curr) => acc + curr.rataRataUmum, 0);
    const sumAtt = filteredReports.reduce((acc, curr) => acc + curr.kehadiranScore, 0);
    const sumTugas = filteredReports.reduce((acc, curr) => acc + curr.tugasAvg, 0);
    const sumUjian = filteredReports.reduce((acc, curr) => acc + curr.ujianAvg, 0);
    const mumtaz = filteredReports.filter(r => r.rataRataUmum >= 90).length;

    return {
      totalSiswa: count,
      avgSekolah: Number((sumGPA / count).toFixed(2)),
      avgKehadiran: Math.round(sumAtt / count),
      avgTugas: Math.round(sumTugas / count),
      avgUjian: Math.round(sumUjian / count),
      mumtazCount: mumtaz,
    };
  }, [filteredReports]);

  // ==========================================================================
  // EXCEL EXPORT
  // ==========================================================================
  const handleExportExcel = () => {
    if (filteredReports.length === 0) return alert("Tidak ada data untuk diekspor.");

    const exportRows = filteredReports.map((r, index) => ({
      No: index + 1,
      NIS: resolveStudentNomorInduk(r.student),
      "Nama Santri": r.student.name,
      Kelas: r.student.className,
      Jenjang: r.student.category,
      "Kehadiran (%)": r.kehadiranScore,
      "Rata-rata Tugas": r.tugasAvg,
      "Rata-rata Ujian": r.ujianAvg,
      "Total Akhir Rapot": r.rataRataUmum,
      Predikat: r.predicate,
      "Predikat Arab": r.predicateArabic,
      "Ranking Kelas": r.ranking,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rekap Rapot Diniyah Sahil");
    XLSX.writeFile(wb, `Rekap_Rapot_Diniyah_Sahil_${getWIBDateString()}.xlsx`);
  };

  const inferAngkatanFromClass = (className: string): string => {
    const cls = className || "";
    if (cls.includes("Angkatan 1") || cls.includes("Kelas 1")) return "Angkatan 1";
    if (cls.includes("Angkatan 2") || cls.includes("Kelas 2")) return "Angkatan 2";
    if (cls.includes("Angkatan 3") || cls.includes("Kelas 3")) return "Angkatan 3";
    if (cls.includes("Angkatan 4")) return "Angkatan 4";
    if (cls.includes("Angkatan 5")) return "Angkatan 5";
    if (cls.includes("Angkatan 6")) return "Angkatan 6";
    return "Angkatan 1";
  };

  const resolveSmaClassLabel = (className: string, saved?: string): string => {
    const cls = className || "";
    const inferred = cls.includes("Kelas 3")
      ? "Kelas 3"
      : cls.includes("Kelas 2")
        ? "Kelas 2"
        : "Kelas 1";
    const trimmed = (saved || "").trim();
    if (!trimmed || /^angkatan\s+[123]$/i.test(trimmed)) {
      return inferred;
    }
    return trimmed;
  };

  // Open Detail Modal
  const handleOpenDetail = (item: StudentReportSummary) => {
    setSelectedStudentReport(item);
    setIsDetailModalOpen(true);
  };

  // Open Diniyyah Manual Report Editor Modal
  const handleOpenEditDiniyah = (item: StudentReportSummary) => {
    const isMtiStudent = isMtiReportStudent(item.student);
    const defaultAngkatan = inferAngkatanFromClass(item.student.className);
    const meta = item.override?.printMeta;
    const defaultQuranRows = [
      { desc: "Ziyadah & Muraja'ah Juz 30 (An-Naba' s/d An-Nas)", score: "88", predicate: "Jayyid Jiddan" },
      { desc: "Tahsin & Tilawah Al-Qur'an (Tajwid Terapan)", score: "92", predicate: "Mumtaz" },
    ];

    const unitKop = resolveRapotKopUnit(kopSettings, isMtiStudent ? "mti" : "sma");
    setEditingDiniyahReport({
      student: {
        id: item.student.id,
        name: item.student.name,
        username: item.student.username,
        className: item.student.className,
        category: item.student.category,
      },
      hasManualOverride: item.hasManualOverride,
      attStats: {
        hadir: item.attStats.hadir,
        terlambat: item.attStats.terlambat,
        sakit: item.attStats.sakit,
        izin: item.attStats.izin,
        alpa: item.attStats.alpa,
      },
      grades: item.diniyahGrades.map((g) => ({
        subjectKey: g.subjectKey,
        lessonName: g.lessonName,
        bookName: g.bookName,
        tugasAvg: g.tugasAvg,
        ujianAvg: g.ujianAvg,
        ...(typeof g.kehadiranScore === "number" ? { kehadiranScore: g.kehadiranScore } : {}),
        ...(typeof g.adabScore === "number" ? { adabScore: g.adabScore } : {}),
        ...(Array.isArray(g.ujianScores) ? { ujianScores: g.ujianScores } : {}),
        score: g.score,
        isManualScore: g.isManualScore,
        ...(g.source ? { source: g.source } : {}),
        ...(g.gradedByName ? { gradedByName: g.gradedByName } : {}),
        ...(typeof g.gradedAt === "number" ? { gradedAt: g.gradedAt } : {}),
      })),
      autoGrades: item.autoDiniyahGrades.map((g) => ({
        subjectKey: g.subjectKey,
        lessonName: g.lessonName,
        bookName: g.bookName,
        tugasAvg: g.tugasAvg,
        ujianAvg: g.ujianAvg,
        score: g.score,
        isManualScore: false,
      })),
      tahfidzQuranRows: isMtiStudent
        ? []
        : item.override?.tahfidzQuranRows
          ? item.override.tahfidzQuranRows
          : defaultQuranRows,
      tahfidzMutunRows: isMtiStudent
        ? []
        : Array.isArray(item.override?.tahfidzMutunRows)
          ? item.override.tahfidzMutunRows.filter((r) => r.desc.trim())
          : [],
      printMeta: (() => {
        const unitPeriod = resolveActiveAcademicPeriod(kaldikEvents, isMtiStudent ? "MTI" : "SMA");
        return {
          program: resolveDiniyahProgramLabel(item.student, meta?.program),
          semester: meta?.semester || unitPeriod.shortSemesterLabel,
          angkatan: isMtiStudent
            ? meta?.angkatan || defaultAngkatan
            : resolveSmaClassLabel(item.student.className, meta?.angkatan),
          academicYear: meta?.academicYear || unitPeriod.academicYear,
          datePlace: resolveRapotDatePlace(meta?.datePlace, unitKop.city || "Semarang", unitKop.signatureDate),
          pembinaName: meta?.pembinaName || "Ustadz Abu Utsman Arifin",
          mudirName: resolveDiniyahPrincipalName(item.student, meta?.mudirName, unitKop.principalName),
          ...(meta?.waliSantriName ? { waliSantriName: meta.waliSantriName } : {}),
          adabStatus: meta?.adabStatus || "Baik",
          kedisiplinanStatus: meta?.kedisiplinanStatus || "Baik",
        };
      })(),
      existingOverride: item.override || null,
    });
    setIsDiniyahEditorOpen(true);
  };

  // Open Print Modal with Automatic Pre-population & Override Sync
  const handleOpenPrint = (item: StudentReportSummary) => {
    const isMtiStudent = isMtiReportStudent(item.student);
    setSelectedStudentReport(item);
    const defaultAngkatan = inferAngkatanFromClass(item.student.className);
    const meta = item.override?.printMeta;

    const unitKop = resolveRapotKopUnit(kopSettings, isMtiStudent ? "mti" : "sma");
    const unitPeriod = resolveActiveAcademicPeriod(kaldikEvents, isMtiStudent ? "MTI" : "SMA");
    setPrintProgram(resolveDiniyahProgramLabel(item.student, meta?.program));
    setPrintSemester(meta?.semester || unitPeriod.shortSemesterLabel);
    setPrintAngkatan(
      isMtiStudent
        ? meta?.angkatan || defaultAngkatan
        : resolveSmaClassLabel(item.student.className, meta?.angkatan)
    );
    setPrintAcademicYear(meta?.academicYear || unitPeriod.academicYear);
    setPrintDatePlace(resolveRapotDatePlace(meta?.datePlace, unitKop.city || "Semarang", unitKop.signatureDate));
    setPrintPembinaName(meta?.pembinaName || "Ustadz Abu Utsman Arifin");
    setPrintMudirName(resolveDiniyahPrincipalName(item.student, meta?.mudirName, unitKop.principalName));
    setPrintWaliSantriName(meta?.waliSantriName || "");
    setPrintAdabStatus(meta?.adabStatus || "Baik");
    setPrintKedisiplinanStatus(meta?.kedisiplinanStatus || "Baik");
    setPrintMetaDirty(false);

    setTahfidzQuranRows(
      isMtiStudent
        ? []
        : item.override?.tahfidzQuranRows
          ? item.override.tahfidzQuranRows
          : [
              { desc: "Ziyadah & Muraja'ah Juz 30 (An-Naba' s/d An-Nas)", score: "88", predicate: "Jayyid Jiddan" },
              { desc: "Tahsin & Tilawah Al-Qur'an (Tajwid Terapan)", score: "92", predicate: "Mumtaz" },
            ]
    );
    setTahfidzMutunRows(
      isMtiStudent
        ? []
        : Array.isArray(item.override?.tahfidzMutunRows)
          ? item.override.tahfidzMutunRows.filter((r) => r.desc.trim())
          : []
    );

    setShowPrintSettings(false);
    setIsPrintModalOpen(true);
  };

  const handleSavePrintMeta = async (silent = false) => {
    if (!selectedStudentReport || savingPrintMeta) return;
    setSavingPrintMeta(true);
    try {
      const res = await saveDiniyahPrintMetaAction({
        studentId: selectedStudentReport.student.id,
        studentName: selectedStudentReport.student.name,
        className: selectedStudentReport.student.className,
        printMeta: {
          program:
            printProgram.trim() || resolveDiniyahProgramLabel(selectedStudentReport.student, ""),
          semester: printSemester.trim() || "Semester 1",
          angkatan: printAngkatan.trim() || selectedStudentReport.student.className,
          academicYear: printAcademicYear.trim() || "2026/2027",
          datePlace: printDatePlace.trim() || getTodayRapotDatePlace(),
          pembinaName: printPembinaName.trim() || "Ustadz Abu Utsman Arifin",
          mudirName:
            printMudirName.trim() ||
            resolveDiniyahPrincipalName(selectedStudentReport.student, null, null),
          waliSantriName: printWaliSantriName.trim(),
          adabStatus: printAdabStatus.trim() || "Baik",
          kedisiplinanStatus: printKedisiplinanStatus.trim() || "Baik",
        },
        fallbackGrades: selectedStudentReport.diniyahGrades.map((g) => ({
          subjectKey: g.subjectKey,
          lessonName: g.lessonName,
          bookName: g.bookName,
          tugasAvg: g.tugasAvg,
          ujianAvg: g.ujianAvg,
          ...(typeof g.kehadiranScore === "number" ? { kehadiranScore: g.kehadiranScore } : {}),
          ...(typeof g.adabScore === "number" ? { adabScore: g.adabScore } : {}),
          ...(Array.isArray(g.ujianScores) ? { ujianScores: g.ujianScores } : {}),
          score: g.score,
          isManualScore: g.isManualScore ?? false,
          ...(g.source ? { source: g.source } : {}),
          ...(g.gradedByName ? { gradedByName: g.gradedByName } : {}),
          ...(typeof g.gradedAt === "number" ? { gradedAt: g.gradedAt } : {}),
        })),
      });

      if (!res.success || !res.data) {
        if (!silent) toast.error(res.error || "Gagal menyimpan pengaturan cetak ke database.");
        return;
      }

      const savedDoc = res.data;
      setDiniyahOverridesMap((prev) => ({
        ...prev,
        [savedDoc.studentId]: savedDoc,
      }));
      setSelectedStudentReport((prev) =>
        prev && prev.student.id === savedDoc.studentId
          ? { ...prev, override: savedDoc, hasManualOverride: true }
          : prev
      );
      setPrintMetaDirty(false);
      if (!silent) toast.success(res.message || "Pengaturan cetak rapot berhasil disimpan ke database.");
    } catch (err) {
      if (!silent) {
        toast.error(
          err instanceof Error ? err.message : "Terjadi kesalahan jaringan saat menyimpan."
        );
      }
    } finally {
      setSavingPrintMeta(false);
    }
  };

  const handleClosePrintModal = async () => {
    if (printMetaDirty && selectedStudentReport) {
      await handleSavePrintMeta(true);
    }
    setIsPrintModalOpen(false);
  };

  // Auto-save Diniyyah/SMA print settings edits to Firebase after 900ms idle
  useEffect(() => {
    if (!isPrintModalOpen || !selectedStudentReport || !printMetaDirty || savingPrintMeta) return;
    const timer = setTimeout(() => {
      void handleSavePrintMeta(true);
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isPrintModalOpen,
    printMetaDirty,
    savingPrintMeta,
    selectedStudentReport?.student?.id,
    printProgram,
    printSemester,
    printAngkatan,
    printAcademicYear,
    printDatePlace,
    printPembinaName,
    printMudirName,
    printWaliSantriName,
    printAdabStatus,
    printKedisiplinanStatus,
  ]);

  // Keep selectedStudentReport synced when overrides reload
  useEffect(() => {
    if (!selectedStudentReport || printMetaDirty) return;
    const updated = reportsData.find((r) => r.student.id === selectedStudentReport.student.id);
    if (updated) {
      setSelectedStudentReport(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportsData]);

  // Direct PDF Download using html2canvas & jsPDF
  const handleDirectDownloadPDF = async () => {
    if (!selectedStudentReport) return;
    if (printMetaDirty) {
      await handleSavePrintMeta(true);
    }
    setIsDownloadingPDF(true);
    try {
      const { jsPDF } = await import("jspdf");

      const isMtiSinglePage = isMtiReportStudent(selectedStudentReport.student);
      const page1El = document.getElementById("rapot-diniyah-page-1");
      const page2El = document.getElementById("rapot-diniyah-page-2");

      if (!page1El || (!isMtiSinglePage && !page2El)) {
        alert("Elemen dokumen rapot tidak ditemukan di layar.");
        return;
      }

      // Initialize jsPDF for A4 portrait (210mm x 297mm)
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      if (isMtiSinglePage || !page2El) {
        const canvas1 = await captureA4SheetCanvas(page1El);
        addCanvasToPdfA4Fit(pdf, canvas1, false, { fitSinglePage: true });
      } else {
        // 1. Capture Page 1 at full 210mm A4 width
        const canvas1 = await captureA4SheetCanvas(page1El);
        addCanvasToPdfA4Fit(pdf, canvas1, false, { fitSinglePage: true });

        // 2. Capture Page 2 at full 210mm A4 width
        const canvas2 = await captureA4SheetCanvas(page2El);
        addCanvasToPdfA4Fit(pdf, canvas2, true, { fitSinglePage: true });
      }

      const cleanName = (selectedStudentReport.student.name || "Santri").replace(/[^a-zA-Z0-9_-]/g, "_");
      const cleanNIS = resolveStudentNomorInduk(selectedStudentReport.student, "NIS").replace(/[^a-zA-Z0-9_-]/g, "_");
      pdf.save(`Rapot_Diniyah_${cleanName}_${cleanNIS}.pdf`);
    } catch (err) {
      console.error("Gagal mengunduh PDF rapot:", err);
      alert("Terjadi kendala saat memproses file PDF otomatis. Silakan gunakan tombol 'Cetak / Print A4' untuk menyimpan PDF via dialog cetak browser.");
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  // Trigger Native Print
  const handleTriggerPrint = async () => {
    if (printMetaDirty && selectedStudentReport) {
      await handleSavePrintMeta(true);
    }
    window.print();
  };

  const isAuthorized = user && (user.role === "admin" || user.role === "guru" || user.role === "wali_kelas");
  if (!isAuthorized) {
    return (
      <div className="p-8 text-center">
        <AlertTriangle className="w-12 h-12 text-m3-error mx-auto mb-3" />
        <h2 className="text-xl font-bold text-m3-onSurface">Akses Terbatas</h2>
        <p className="text-m3-onSurfaceVariant text-sm mt-1">Halaman ini khusus untuk Pengurus, Pengajar, &amp; Administrator Sahil.</p>
        <Link href="/dashboard" className="mt-4 inline-block px-4 py-2 bg-mti-navy text-white rounded-xl text-sm font-semibold">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* ===================================================================== */}
      {/* JENJANG SWITCHER (TK / SD / SMA / DINIYYAH)                           */}
      {/* ===================================================================== */}
      <RapotJenjangNav
        active={isSmaMode ? "sma" : "diniyah"}
        onEditKop={() => setIsKopModalOpen(true)}
      />

      {/* ===================================================================== */}
      {/* HEADER UTAMA & LINK NAVIGASI CEPAT                                     */}
      {/* ===================================================================== */}
      <SurfaceCard padding="md">
        <PageHeader
          title={isSmaMode ? "Buku Rapot SMA Sahabat Ilmu" : "Buku Rapot Diniyyah (MTI & Marwah)"}
          subtitle={
            isSmaMode
              ? "Evaluasi capaian kurikulum Diniyyah & Tahfidz SMA Sahabat Ilmu."
              : "Evaluasi capaian kurikulum syar'i Ma'had Ta'shil Ilmu & Marwah."
          }
          icon={<FileText className="w-5 h-5" />}
          badge={
            <StatusBadge variant="neutral">
              {isSmaMode ? "Rapot Nilai SMA Sahil" : "Rapot Nilai Diniyyah Sahil"}
            </StatusBadge>
          }
          actions={
            <>
              <Link
                href={isSmaMode ? "/dashboard/guru/nilai-mapel?jenjang=sma" : "/dashboard/guru/nilai-mapel?jenjang=mti"}
                className="px-4 py-2.5 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer border border-m3-outline shadow-m3-1 rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap transition-opacity motion-reduce:transition-none cursor-pointer"
                title={
                  isSmaMode
                    ? "Buka halaman input nilai guru mapel SMA (40% Ujian · 30% Tugas · 20% Kehadiran · 10% Adab)"
                    : "Buka halaman input nilai guru mapel MTI & Marwah (40% Ujian · 30% Tugas · 20% Kehadiran · 10% Adab)"
                }
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{isSmaMode ? "Input Nilai Mapel SMA" : "Input Nilai Mapel MTI"}</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsManualGradeModalOpen(true)}
                className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline shadow-m3-1 rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap transition-colors motion-reduce:transition-none cursor-pointer"
                title="Input nilai manual untuk ujian tulis/lisan atau tugas offline santri"
              >
                <Edit3 className="w-4 h-4 text-m3-onSurfaceVariant" />
                <span>+ Input Nilai Offline</span>
              </button>

              <Link
                href="/dashboard/admin/arsip-rapot"
                className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap transition-colors motion-reduce:transition-none border border-m3-outline shadow-m3-1 cursor-pointer"
              >
                <FileArchive className="w-4 h-4 text-m3-onSurfaceVariant" />
                <span>Arsip Nilai Lampau</span>
              </Link>

              <button
                type="button"
                onClick={() => fetchData(true)}
                disabled={refreshing}
                className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap transition-colors motion-reduce:transition-none border border-m3-outline shadow-m3-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-m3-onSurfaceVariant ${refreshing ? "animate-spin" : ""}`} />
                Segarkan Data
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                className="px-4 py-2.5 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap transition-opacity motion-reduce:transition-none shadow-m3-1 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Excel
              </button>
            </>
          }
        />
      </SurfaceCard>

      {/* ===================================================================== */}
      {/* METRIK STATISTIK SEKOLAH                                              */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Total Santri</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.totalSiswa}</p>
          <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">SMA, MTI &amp; Marwah</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Rata-rata Sekolah</span>
            <div className="p-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgSekolah}</p>
          <span className="text-xs text-m3-secondary font-semibold mt-0.5 block">Total Akhir Kumulatif</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Kehadiran</span>
            <div className="p-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgKehadiran}%</p>
          <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Rata-rata presensi</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Nilai Tugas</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgTugas}</p>
          <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Tugas &amp; Latihan</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Nilai Ujian</span>
            <div className="p-2 bg-m3-surfaceLow text-m3-primary rounded-xl">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgUjian}</p>
          <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Evaluasi &amp; Ujian</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Predikat Mumtaz</span>
            <div className="p-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.mumtazCount}</p>
          <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block tabular-nums">Nilai ≥ 90</span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* FILTER & PENCARIAN                                                    */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface p-5 rounded-2xl border border-m3-outline space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Input Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama santri / NIS..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus:outline-none focus:ring-2 focus:ring-m3-primary"
            />
          </div>

          {/* Filter Jenjang */}
          <div>
            {isSmaMode ? (
              <select
                value={selectedCategory}
                onChange={e => {
                  setSelectedCategory(e.target.value);
                  setSelectedClass("all");
                }}
                className="w-full px-3.5 py-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="SMA">Jenjang SMA Sahabat Ilmu (Kelas 1–3)</option>
              </select>
            ) : (
              <select
                value={selectedCategory}
                onChange={e => {
                  setSelectedCategory(e.target.value);
                  setSelectedClass("all");
                }}
                className="w-full px-3.5 py-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="MTI_ALL">Semua Diniyyah (MTI &amp; Marwah)</option>
                <option value="MTI">Jenjang MTI (Ma&apos;had Ta&apos;shil Ilmu)</option>
                <option value="Marwah">Jenjang Marwah (Kuttab/Paralel)</option>
              </select>
            )}
          </div>

          {/* Filter Kelas / Angkatan */}
          <div>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
            >
              <option value="all">{isSmaMode ? "Semua Kelas SMA" : "Semua Angkatan / Program"}</option>
              {KELAS_ANGKATAN.filter(cls =>
                isSmaMode
                  ? cls.includes("SMA")
                  : !cls.includes("SD") && !cls.includes("TK") && !cls.includes("SMA")
              ).map(cls => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="w-full px-3.5 py-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
            >
              <option value="grade_desc">Total Akhir Tertinggi</option>
              <option value="grade_asc">Total Akhir Terendah</option>
              <option value="name">Nama Santri (A - Z)</option>
              <option value="att_asc">Kehadiran Terendah</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-m3-onSurfaceVariant pt-2 border-t border-m3-outline">
          <span className="tabular-nums">
            Menampilkan <strong className="text-m3-onSurface">{filteredReports.length}</strong> santri program Diniyyah
          </span>
          <div className="flex items-center gap-1.5 flex-wrap tabular-nums">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Skala Predikat:
            </span>
            <span className="px-2 py-0.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-md text-xs font-semibold">
              Mumtaz Murtafi&apos; (97-100)
            </span>
            <span className="px-2 py-0.5 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-md text-xs font-semibold">
              Mumtaz (90-96)
            </span>
            <span className="px-2 py-0.5 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-md text-xs font-semibold">
              Jayyid Jiddan (80-89)
            </span>
            <span className="px-2 py-0.5 bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-md text-xs font-semibold">
              Jayyid (70-79)
            </span>
            <span className="px-2 py-0.5 bg-m3-tertiaryContainer/70 text-m3-onTertiaryContainer rounded-md text-xs font-semibold">
              Maqbul (60-69)
            </span>
            <span className="px-2 py-0.5 bg-m3-errorContainer text-m3-onErrorContainer rounded-md text-xs font-semibold">
              Rasib (≤59)
            </span>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TABEL MASTER NILAI RAPOT SISWA                                        */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <div className="w-10 h-10 border-4 border-m3-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-m3-onSurfaceVariant font-semibold text-sm">Sedang mengakumulasi seluruh nilai diniyah santri...</p>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-16 text-center text-m3-onSurfaceVariant">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-base font-bold text-m3-onSurface">Data santri tidak ditemukan</p>
            <p className="text-xs mt-1">Pastikan santri terdaftar di jenjang SMA atau MTI.</p>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Card List (Zero Horizontal Scroll) */}
            <div className="lg:hidden divide-y divide-m3-outline">
              {filteredReports.map((report, idx) => (
                <div key={report.student.id} className="p-4 space-y-3 hover:bg-m3-surfaceLow/60 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-mti-navy text-white font-bold flex items-center justify-center shrink-0 text-sm">
                        {report.student.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-m3-onSurfaceVariant">#{idx + 1}</span>
                          <span className="font-bold text-sm text-m3-onSurface truncate">{report.student.name}</span>
                          {report.hasManualOverride && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                              Diedit Manual
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                          NIS: {resolveStudentNomorInduk(report.student)} &bull; {report.student.className} ({report.student.category})
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-m3-onSurface tabular-nums block leading-tight">
                        {report.rataRataUmum}
                      </span>
                      <span className="text-[11px] font-semibold text-m3-secondary">
                        Rank #{report.ranking} &bull; {report.predicate}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenPrint(report)}
                      className="flex-1 min-h-[44px] px-3 py-2 bg-m3-secondary hover:opacity-90 text-m3-onSecondary rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Pratinjau &amp; Cetak
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditDiniyah(report)}
                      className="flex-1 min-h-[44px] px-3 py-2 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Nilai
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold border-b border-m3-outline">
                  <th className="py-4 px-4 text-center w-12">No</th>
                  <th className="py-4 px-4 min-w-[200px]">Identitas Santri</th>
                  <th className="py-4 px-4">Kelas &amp; Jenjang</th>
                  <th className="py-4 px-3 text-center">Kehadiran</th>
                  <th className="py-4 px-3 text-center">Mapel Diniyah</th>
                  <th className="py-4 px-3 text-center">Total Akhir</th>
                  <th className="py-4 px-4 text-center">Predikat</th>
                  <th className="py-4 px-4 text-center">Ranking</th>
                  <th className="py-4 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-m3-outline text-xs sm:text-sm">
                {filteredReports.map((report, idx) => (
                  <tr
                    key={report.student.id}
                    className="hover:bg-m3-surfaceLow transition-colors"
                  >
                    {/* No */}
                    <td className="py-4 px-4 text-center font-semibold text-m3-onSurfaceVariant tabular-nums">
                      {idx + 1}
                    </td>

                    {/* Siswa */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold flex items-center justify-center text-xs shrink-0">
                          {report.student.name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-semibold text-m3-onSurface leading-tight">
                              {report.student.name}
                            </p>
                            {report.hasManualOverride && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                Diedit Manual
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono text-m3-onSurfaceVariant tabular-nums">
                            NIS: {resolveStudentNomorInduk(report.student)}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Kelas */}
                    <td className="py-4 px-4">
                      <span className="font-semibold text-m3-onSurface block">
                        {report.student.className}
                      </span>
                      <span className="text-xs font-medium text-m3-onSurfaceVariant">
                        Program Diniyyah
                      </span>
                    </td>

                    {/* Kehadiran */}
                    <td className="py-4 px-3 text-center tabular-nums">
                      <span className={`inline-block px-2.5 py-1 rounded-xl text-xs font-semibold ${
                        report.kehadiranScore >= 85
                          ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                          : report.kehadiranScore >= 70
                          ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          : "bg-m3-errorContainer text-m3-onErrorContainer"
                      }`}>
                        {report.kehadiranScore}%
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                        {report.attStats.hadir}H / {report.attStats.terlambat}T
                      </span>
                    </td>

                    {/* Jumlah Mapel Diniyah */}
                    <td className="py-4 px-3 text-center tabular-nums">
                      {(() => {
                        const gradedCount = report.diniyahGrades.filter(g => g.hasGrade).length;
                        return (
                          <>
                            <span className="inline-flex items-center gap-1 font-semibold text-m3-onSurface">
                              <BookOpen className="w-3.5 h-3.5 text-m3-primary" />
                              {report.diniyahGrades.length} Kitab
                            </span>
                            {gradedCount < report.diniyahGrades.length && (
                              <span className="text-[11px] text-m3-onSurfaceVariant block mt-0.5">
                                {gradedCount} dinilai
                              </span>
                            )}
                          </>
                        );
                      })()}
                    </td>

                    {/* Total Akhir Rapot */}
                    <td className="py-4 px-3 text-center tabular-nums">
                      <span className={`text-base font-bold ${
                        report.rataRataUmum >= 85
                          ? "text-m3-secondary"
                          : report.rataRataUmum >= 70
                          ? "text-m3-primary"
                          : report.rataRataUmum >= 60
                          ? "text-m3-tertiary"
                          : "text-m3-error"
                      }`}>
                        {report.rataRataUmum}
                      </span>
                    </td>

                    {/* Predikat */}
                    <td className="py-4 px-4 text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-semibold text-xs text-m3-onSurface">
                          {report.predicate}
                        </span>
                        <span className="text-xs font-arabic text-m3-onSurfaceVariant" dir="rtl">
                          {report.predicateArabic}
                        </span>
                      </div>
                    </td>

                    {/* Ranking */}
                    <td className="py-4 px-4 text-center tabular-nums">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-m3-surfaceLow border border-m3-outline text-xs font-bold text-m3-onSurface">
                        {report.ranking}
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditDiniyah(report)}
                          className="min-w-[44px] min-h-[44px] p-2 text-m3-onTertiaryContainer bg-m3-tertiaryContainer hover:opacity-90 rounded-xl transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-tertiary"
                          title="Edit Nilai & Rapot Manual"
                          aria-label={`Edit nilai rapot ${report.student.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPrint(report)}
                          className="min-w-[44px] min-h-[44px] p-2 rounded-xl bg-mti-navy hover:bg-mti-navy/90 text-white transition-colors cursor-pointer shadow-m3-1 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-primary"
                          title="Cetak Format Rapot Resmi"
                          aria-label={`Cetak format rapot ${report.student.name}`}
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: RINCIAN NILAI DINIYAH PER MATA PELAJARAN                     */}
      {/* ===================================================================== */}
      {isDetailModalOpen && selectedStudentReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rapot-detail-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsDetailModalOpen(false);
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-m3-background/70 backdrop-blur-md p-4"
        >
          <div className="bg-m3-surface w-full max-w-4xl mx-auto rounded-2xl border border-m3-outline shadow-m3-3 overflow-hidden my-8">
            {/* Header Modal */}
            <div className="flex items-center justify-between p-6 border-b border-m3-outline bg-mti-navy text-white">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/15 text-white font-bold flex items-center justify-center text-lg border border-white/20">
                  {selectedStudentReport.student.name.charAt(0)}
                </div>
                <div>
                  <h3 id="rapot-detail-modal-title" className="text-lg font-bold text-white">
                    {selectedStudentReport.student.name}
                  </h3>
                  <p className="text-xs text-white/80 tabular-nums">
                    NIS: {resolveStudentNomorInduk(selectedStudentReport.student)} &bull; Kelas: {selectedStudentReport.student.className} &bull; Ranking #{selectedStudentReport.ranking}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    handleOpenEditDiniyah(selectedStudentReport);
                  }}
                  className="min-h-[44px] px-4 py-2 bg-m3-tertiary hover:bg-m3-tertiary/90 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" /> Edit Nilai Rapot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    handleOpenPrint(selectedStudentReport);
                  }}
                  className="min-h-[44px] px-4 py-2 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Format Cetak Rapot
                </button>
                <button
                  type="button"
                  onClick={() => setIsDetailModalOpen(false)}
                  aria-label="Tutup rincian nilai"
                  className="min-w-[44px] min-h-[44px] p-2 text-white/80 hover:text-white rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content Modal */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Ringkasan KPI Siswa */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline">
                  <span className="text-xs font-medium text-m3-onSurfaceVariant block">Skor Kehadiran</span>
                  <p className="text-2xl font-bold text-m3-secondary mt-1 tabular-nums">{selectedStudentReport.kehadiranScore}%</p>
                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block tabular-nums">
                    {selectedStudentReport.attStats.hadir} Hadir &bull; {selectedStudentReport.attStats.terlambat} Terlambat
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline">
                  <span className="text-xs font-medium text-m3-onSurfaceVariant block">Rata-rata Tugas</span>
                  <p className="text-2xl font-bold text-m3-primary mt-1 tabular-nums">{selectedStudentReport.tugasAvg}</p>
                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Latihan &amp; Tugas KBM</span>
                </div>

                <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline">
                  <span className="text-xs font-medium text-m3-onSurfaceVariant block">Rata-rata Ujian</span>
                  <p className="text-2xl font-bold text-m3-tertiary mt-1 tabular-nums">{selectedStudentReport.ujianAvg}</p>
                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">UTS &amp; UAS Syar&apos;i</span>
                </div>

                <div className="p-4 rounded-xl bg-m3-primaryContainer/50 border border-m3-primary/30">
                  <span className="text-xs font-semibold text-m3-primary block">Total Akhir Rapot</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <p className="text-2xl font-bold text-m3-primary tabular-nums">{selectedStudentReport.rataRataUmum}</p>
                    <span className="font-semibold text-sm text-m3-onSurface">
                      {selectedStudentReport.predicate}
                    </span>
                  </div>
                  <span className="text-xs font-arabic text-m3-primary block" dir="rtl">
                    {selectedStudentReport.predicateArabic}
                  </span>
                </div>
              </div>

              {/* Tabel Rincian Mapel Diniyah */}
              <div>
                <h4 className="text-sm font-bold text-m3-onSurface mb-3 flex items-center gap-2 tabular-nums">
                  <BookOpen className="w-4 h-4 text-m3-primary" />
                  Mata Pelajaran &amp; Kitab Diniyyah ({selectedStudentReport.diniyahGrades.length} Pelajaran)
                </h4>

                <div className="border border-m3-outline rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold text-xs border-b border-m3-outline">
                        <th className="py-3 px-3 text-center w-8">No</th>
                        <th className="py-3 px-3">Nama Pelajaran</th>
                        <th className="py-3 px-3">Nama Kitab</th>
                        <th className="py-3 px-3 text-center">Nilai</th>
                        <th className="py-3 px-3 text-center">Predikat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-m3-outline">
                      {selectedStudentReport.diniyahGrades.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-m3-onSurfaceVariant">
                            Belum ada mata pelajaran diniyah dengan penugasan untuk kelas ini.
                          </td>
                        </tr>
                      ) : (
                        selectedStudentReport.diniyahGrades.map((sub, sIdx) => (
                          <tr key={sub.subjectKey} className="hover:bg-m3-surfaceLow">
                            <td className="py-3 px-3 text-center font-semibold text-m3-onSurfaceVariant tabular-nums">{sIdx + 1}</td>
                            <td className="py-3 px-3 font-semibold text-m3-onSurface">{sub.lessonName}</td>
                            <td className="py-3 px-3 text-m3-onSurfaceVariant italic">{sub.bookName}</td>
                            <td className="py-3 px-3 text-center font-bold text-sm tabular-nums">
                              {sub.hasGrade ? (
                                <span className="text-m3-primary">{sub.score}</span>
                              ) : (
                                <span className="text-m3-onSurfaceVariant font-medium">-</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center font-semibold text-m3-onSurface">
                              {sub.hasGrade ? (
                                sub.predicate
                              ) : (
                                <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                                  Belum Dinilai
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="p-4 border-t border-m3-outline flex justify-end gap-2 bg-m3-surfaceLow">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-5 py-2.5 bg-m3-surface hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: FORMAT PRINT RAPOT RESMI (1:1 SESUAI CONTOH DOKUMEN PDF)     */}
      {/* ===================================================================== */}
      {isPrintModalOpen && selectedStudentReport && (
        <div
          id="print-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rapot-print-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) void handleClosePrintModal();
          }}
          className="fixed inset-0 z-[60] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 print:static print:inset-auto print:bg-white print:backdrop-blur-none print:p-0 print:block print:overflow-visible"
        >
          <div className="bg-m3-surface print:bg-white text-m3-onSurface print:text-black w-full h-[100dvh] sm:h-auto sm:max-w-4xl sm:max-h-[94dvh] print:h-auto print:max-h-none mx-auto rounded-none sm:rounded-2xl border-0 sm:border border-m3-outline print:border-none shadow-m3-3 print:shadow-none flex flex-col overflow-hidden print:block print:overflow-visible print:w-full print:max-w-none">

            {/* Action Bar (Identik Soft-UI across Diniyyah, SD & TK) */}
            <div className="shrink-0 px-3 py-2.5 sm:px-6 sm:py-3.5 border-b border-m3-outline bg-m3-surfaceLow text-m3-onSurface print:hidden space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-surface border border-m3-outline shadow-m3-1 flex items-center justify-center shrink-0">
                    <Printer className="w-4 h-4 text-m3-secondary" />
                  </div>
                  <div className="min-w-0">
                    <span id="rapot-print-modal-title" className="font-semibold text-xs sm:text-sm text-m3-onSurface block truncate">
                      Pratinjau Rapot Diniyyah ({isMtiReportStudent(selectedStudentReport.student) ? "1 Hal A4" : "2 Hal A4"})
                    </span>
                    <span className="text-[11px] text-m3-onSurfaceVariant tabular-nums block truncate">
                      {selectedStudentReport.student.name} ({resolveStudentNomorInduk(selectedStudentReport.student)})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClosePrintModal()}
                  aria-label="Tutup Pratinjau Rapot"
                  title="Tutup Pratinjau (ESC)"
                  className="sm:hidden min-w-[44px] min-h-[44px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface flex items-center justify-center cursor-pointer transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setShowPrintSettings((v) => !v)}
                  className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    showPrintSettings
                      ? "bg-mti-navy text-white border-mti-navy"
                      : "bg-m3-surface border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow text-m3-onSurface"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Atur Cetak</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const target = selectedStudentReport;
                    await handleClosePrintModal();
                    handleOpenEditDiniyah(target);
                  }}
                  className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-m3-surface border border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  title={
                    isMtiReportStudent(selectedStudentReport.student)
                      ? "Edit nilai mapel, kehadiran, dan pengesahan santri ini"
                      : "Edit nilai mapel, kehadiran, dan data tahfidz santri ini"
                  }
                >
                  <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-m3-secondary" />
                  <span>Edit Nilai</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-m3-surface border border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60"
                  title={
                    isMtiReportStudent(selectedStudentReport.student)
                      ? "Unduh file PDF 1 halaman langsung ke komputer"
                      : "Unduh file PDF 2 halaman langsung ke komputer"
                  }
                >
                  {isDownloadingPDF ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                      <span>Mengunduh...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-m3-primary" />
                      <span>Unduh PDF</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleTriggerPrint()}
                  className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 sm:py-2 bg-mti-navy hover:opacity-90 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  title="Buka dialog cetak browser (bisa simpan ke PDF via printer)"
                >
                  <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Cetak</span>
                  <span className="hidden sm:inline">(Ctrl+P)</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleClosePrintModal()}
                  aria-label="Tutup Pratinjau Rapot"
                  title="Tutup Pratinjau (ESC)"
                  className="hidden sm:flex min-w-[40px] min-h-[40px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface items-center justify-center cursor-pointer transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Area Scroll Gabungan: Pengaturan Opsional + Dokumen Cetak */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-m3-surfaceLow/60 dark:bg-slate-950/60 print:p-0 print:bg-white print:overflow-visible print:block">
              {showPrintSettings && (
                <div className="p-3 sm:p-4 bg-m3-surfaceLow border-b border-m3-outline grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs print:hidden">
              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">Program Santri:</label>
                <input
                  type="text"
                  value={printProgram}
                  onChange={e => {
                    setPrintProgram(e.target.value);
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                />
              </div>

              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">
                  {isMtiReportStudent(selectedStudentReport.student) ? "Semester & Angkatan:" : "Semester & Kelas:"}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={printSemester}
                    onChange={e => {
                      setPrintSemester(e.target.value);
                      setPrintMetaDirty(true);
                    }}
                    className="w-1/2 min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                  />
                  <input
                    type="text"
                    value={printAngkatan}
                    onChange={e => {
                      setPrintAngkatan(e.target.value);
                      setPrintMetaDirty(true);
                    }}
                    className="w-1/2 min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">Tahun Ajaran:</label>
                <input
                  type="text"
                  value={printAcademicYear}
                  onChange={e => {
                    setPrintAcademicYear(e.target.value);
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                />
              </div>

              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">Tempat &amp; Tanggal:</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={printDatePlace}
                    onChange={e => {
                      setPrintDatePlace(e.target.value);
                      setPrintMetaDirty(true);
                    }}
                    className="flex-1 min-w-0 min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                  />
                  <input
                    type="date"
                    aria-label="Pilih tanggal kalender untuk TTD rapot"
                    title="Pilih tanggal TTD dari kalender"
                    onChange={(e) => {
                      const activeUnitKop = resolveRapotKopUnit(
                        kopSettings,
                        isMtiReportStudent(selectedStudentReport.student) ? "mti" : "sma"
                      );
                      const formatted = formatRapotDatePlaceFromISO(
                        e.target.value,
                        activeUnitKop.city || "Semarang"
                      );
                      if (formatted) {
                        setPrintDatePlace(formatted);
                        setPrintMetaDirty(true);
                      }
                    }}
                    className="w-[42px] shrink-0 min-h-[44px] px-1.5 py-1.5 text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">
                  {isMtiReportStudent(selectedStudentReport.student) ? "Nama Direktur MTI:" : "Nama Mudir / Kepala:"}
                </label>
                <input
                  type="text"
                  value={printMudirName}
                  onChange={e => {
                    setPrintMudirName(e.target.value);
                    setPrintMetaDirty(true);
                  }}
                  placeholder={isMtiReportStudent(selectedStudentReport.student) ? "Nama Direktur MTI..." : "Nama Mudir / Kepala..."}
                  className="w-full min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                />
              </div>

              {!isMtiReportStudent(selectedStudentReport.student) && (
                <div>
                  <label className="font-semibold text-m3-onSurface block mb-1">Nama Wali Santri (Opsional):</label>
                  <input
                    type="text"
                    value={printWaliSantriName}
                    onChange={e => {
                      setPrintWaliSantriName(e.target.value);
                      setPrintMetaDirty(true);
                    }}
                    placeholder="Kosong = garis titik-titik"
                    className="w-full min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                  />
                </div>
              )}

              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">Adab Santri:</label>
                <input
                  type="text"
                  value={printAdabStatus}
                  onChange={e => {
                    setPrintAdabStatus(e.target.value);
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                />
              </div>

              <div>
                <label className="font-semibold text-m3-onSurface block mb-1">Kedisiplinan:</label>
                <input
                  type="text"
                  value={printKedisiplinanStatus}
                  onChange={e => {
                    setPrintKedisiplinanStatus(e.target.value);
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface"
                />
              </div>

              <div className="col-span-2 sm:col-span-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-m3-outline/60">
                <span className={`text-xs font-medium ${printMetaDirty ? "text-m3-tertiary font-semibold" : "text-m3-onSurfaceVariant"}`}>
                  {savingPrintMeta
                    ? "Menyimpan otomatis ke Firebase..."
                    : printMetaDirty
                      ? "Menunggu simpan otomatis ke Firebase..."
                      : selectedStudentReport.hasManualOverride
                        ? "Pengaturan cetak tersimpan di database Firebase."
                        : "Perubahan Program, Semester, TTD & Adab otomatis tersimpan ke Firebase."}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSavePrintMeta(false)}
                  disabled={savingPrintMeta}
                  className="min-h-[40px] px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                >
                  {savingPrintMeta ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Pengaturan Cetak</span>
                    </>
                  )}
                </button>
              </div>

              <RapotPrintIdentityEditor
                isAdmin={user?.role === "admin"}
                student={{
                  studentId: selectedStudentReport.student.id,
                  name: selectedStudentReport.student.name,
                  username: selectedStudentReport.student.username,
                  nomorInduk: selectedStudentReport.student.nomorInduk || "",
                  address: selectedStudentReport.student.address || "",
                }}
                onDraftChange={(draft) => {
                  setSelectedStudentReport((prev) =>
                    prev && prev.student.id === draft.studentId
                      ? {
                          ...prev,
                          student: {
                            ...prev.student,
                            name: draft.name,
                            nomorInduk: draft.nomorInduk,
                            address: draft.address,
                          },
                        }
                      : prev
                  );
                }}
                onSaved={(saved) => {
                  setStudents((prev) =>
                    prev.map((s) =>
                      s.id === saved.studentId
                        ? { ...s, name: saved.name, nomorInduk: saved.nomorInduk, address: saved.address }
                        : s
                    )
                  );
                  setSelectedStudentReport((prev) =>
                    prev && prev.student.id === saved.studentId
                      ? {
                          ...prev,
                          student: {
                            ...prev.student,
                            name: saved.name,
                            nomorInduk: saved.nomorInduk,
                            address: saved.address,
                          },
                        }
                      : prev
                  );
                }}
              />
            </div>
              )}

            {/* =============================================================== */}
            {/* DOKUMEN CETAK RAPOT DINIYAH (100% PERSIS CONTOH PDF)            */}
            {/* =============================================================== */}
            <div className="p-2 sm:p-6 print:p-0 print:bg-white print:block">
              <ResponsiveA4Preview disableScale={isDownloadingPDF}>
                <div id="printable-rapot-container" ref={printRef} className="w-full max-w-[210mm] mx-auto bg-white text-slate-900 font-sans print:m-0 box-border">
              
              {/* ============================================================= */}
              {/* HALAMAN 1 (atau 1 HALAMAN PENUH UNTUK MTI / MARWAH)          */}
              {/* ============================================================= */}
              {(() => {
                const isMtiSinglePage = isMtiReportStudent(selectedStudentReport.student);
                const diniyahKop = resolveRapotKopUnit(
                  kopSettings,
                  selectedStudentReport.student.category || selectedCategory
                );

                if (isMtiSinglePage) {
                  const mtiCellPy =
                    selectedStudentReport.diniyahGrades.length > 7 ? "py-1 px-2.5" : "py-1.5 px-3";
                  return (
                    <div
                      id="rapot-diniyah-page-1"
                      className="w-full max-w-[210mm] mx-auto box-border flex flex-col justify-between bg-white pt-5 px-6 pb-2.5 sm:pt-6 sm:px-8 sm:pb-3 print:pt-[4mm] print:px-[7mm] print:pb-[2mm] min-h-[1116px] print:min-h-[282mm] space-y-2.5"
                    >
                      <div className="space-y-2.5">
                        {/* KOP SURAT RESMI + BAR RAPOT NILAI */}
                        <RapotKopHeader
                          kop={diniyahKop}
                          periodLine={`Tahun Ajaran ${printAcademicYear} • ${printSemester}`}
                          compact
                          bannerImageSrc="/images/kop-rapot-sahil.png"
                          hideDocumentTitle
                        />

                        <div className="-mx-6 sm:-mx-8 print:-mx-[7mm] bg-[#0B354B] h-7 flex items-center justify-end pr-8">
                          <span className="bg-white text-[#0B354B] font-serif font-bold text-base tracking-wide px-3 h-full inline-flex items-center leading-normal">
                            RAPOT NILAI
                          </span>
                        </div>

                        {/* IDENTITAS SANTRI */}
                        <div className="grid grid-cols-2 gap-x-8 gap-y-0.5 px-1 py-0.5 text-[11px]">
                          <div className="space-y-0.5">
                            <div className="flex">
                              <span className="w-24 text-slate-500 font-medium">NIS</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold text-slate-900">{resolveStudentNomorInduk(selectedStudentReport.student)}</span>
                            </div>
                            <div className="flex">
                              <span className="w-24 text-slate-500 font-medium">Nama</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold text-slate-900 capitalize">{selectedStudentReport.student.name}</span>
                            </div>
                            <div className="flex">
                              <span className="w-24 text-slate-500 font-medium">Program</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-medium text-slate-900">{printProgram}</span>
                            </div>
                          </div>

                          <div className="space-y-0.5">
                            <div className="flex">
                              <span className="w-28 text-slate-500 font-medium">Semester</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold text-slate-900">{printSemester}</span>
                            </div>
                            <div className="flex">
                              <span className="w-28 text-slate-500 font-medium">Angkatan</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold text-slate-900">{printAngkatan}</span>
                            </div>
                            <div className="flex">
                              <span className="w-28 text-slate-500 font-medium">Tahun Ajaran</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-medium text-slate-900">{printAcademicYear}</span>
                            </div>
                          </div>
                        </div>

                        {/* TABEL NILAI DINIYAH FORMAT RESMI NAVY */}
                        <div>
                          <table className="w-full table-fixed border-collapse text-[11px]">
                            <thead>
                              <tr className="bg-[#0B354B] text-white text-center font-semibold">
                                <th className={`${mtiCellPy} px-2 w-10`}>No</th>
                                <th className={`${mtiCellPy} px-2.5 text-left w-[28%]`}>Nama Pelajaran</th>
                                <th className={`${mtiCellPy} px-2.5 text-left`}>Nama Kitab</th>
                                <th className={`${mtiCellPy} px-2 w-16`}>Nilai</th>
                                <th className={`${mtiCellPy} px-2.5 w-32`}>Predikat</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {selectedStudentReport.diniyahGrades.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="py-5 text-center text-slate-500 italic">
                                    Belum ada nilai pelajaran diniyah untuk semester ini.
                                  </td>
                                </tr>
                              ) : (
                                selectedStudentReport.diniyahGrades.map((grade, idx) => (
                                  <tr key={`${grade.subjectKey}_${idx}`} className="text-slate-900">
                                    <td className={`${mtiCellPy} px-2 text-center font-medium`}>{idx + 1}.</td>
                                    <td className={`${mtiCellPy} px-2.5 font-semibold break-words`}>{grade.lessonName}</td>
                                    <td className={`${mtiCellPy} px-2.5 text-slate-700 break-words`}>{grade.bookName}</td>
                                    <td className={`${mtiCellPy} px-2 text-center font-bold tabular-nums`}>
                                      {grade.hasGrade ? grade.score : "-"}
                                    </td>
                                    <td className={`${mtiCellPy} px-2.5 text-center font-medium break-words`}>
                                      {grade.hasGrade ? grade.predicate : "-"}
                                    </td>
                                  </tr>
                                ))
                              )}

                              {/* TOTAL AKHIR ROW */}
                              <tr className="border-t-2 border-slate-300 font-bold text-slate-900">
                                <td colSpan={3} className={`${mtiCellPy} px-2.5 text-right tracking-wide`}>
                                  Total Akhir :
                                </td>
                                <td className={`${mtiCellPy} px-2 text-center text-xs font-black tabular-nums`}>
                                  {selectedStudentReport.rataRataUmum}
                                </td>
                                <td className={`${mtiCellPy} px-2.5 text-center text-[11px] font-bold`}>
                                  {selectedStudentReport.predicate}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* DUA KOLOM: LAPORAN KEHADIRAN & CATATAN KEADAAN SISWA */}
                        <div className="grid grid-cols-2 gap-3 pt-1 text-[11px] print-avoid-break">
                          <div className="border border-slate-300 p-2.5 rounded-lg space-y-1">
                            <h4 className="font-black text-[10px] uppercase text-slate-800 border-b border-slate-200 pb-0.5">
                              Laporan Kehadiran
                            </h4>
                            <div className="space-y-0.5 text-slate-800">
                              <div className="flex justify-between">
                                <span>1. Izin</span>
                                <span className="font-bold">
                                  {selectedStudentReport.attStats.izin > 0 ? `${selectedStudentReport.attStats.izin} Hari` : "- Hari"}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>2. Sakit</span>
                                <span className="font-bold">
                                  {selectedStudentReport.attStats.sakit > 0 ? `${selectedStudentReport.attStats.sakit} Hari` : "- Hari"}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>3. Alpha</span>
                                <span className="font-bold">
                                  {selectedStudentReport.attStats.alpa > 0 ? `${selectedStudentReport.attStats.alpa} Hari` : "- Hari"}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>4. Terlambat</span>
                                <span className="font-bold">
                                  {selectedStudentReport.attStats.terlambat > 0 ? `${selectedStudentReport.attStats.terlambat} Kali` : "- Kali"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="border border-slate-300 p-2.5 rounded-lg space-y-1">
                            <h4 className="font-black text-[10px] uppercase text-slate-800 border-b border-slate-200 pb-0.5">
                              Catatan Keadaan Siswa
                            </h4>
                            <div className="space-y-0.5 text-slate-800">
                              <div className="flex justify-between">
                                <span>1. Adab</span>
                                <span className="font-bold">{printAdabStatus}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>2. Kedisiplinan</span>
                                <span className="font-bold">{printKedisiplinanStatus}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* PESAN & KETERANGAN PREDIKAT BERDAMPINGAN */}
                        <div className="grid grid-cols-12 gap-3 pt-1 text-[10.5px] items-start print-avoid-break">
                          <div className="col-span-7 space-y-0.5">
                            <p className="font-bold text-slate-900">Pesan — Umar bin Abdul Aziz rahimahullah:</p>
                            <div className="border-t border-b border-dotted border-slate-400 py-1">
                              <p className="italic font-serif text-slate-900 leading-snug">
                                &quot;Seseorang yang beribadah kepada Allah tanpa ilmu, maka apa yang akan dia rusak lebih banyak daripada yang dia perbaiki.&quot;{" "}
                                <span className="font-sans font-medium text-slate-600">(Al-Amru bil Ma&apos;ruf)</span>
                              </p>
                            </div>
                          </div>

                          <div className="col-span-5 text-slate-700 border border-slate-200 rounded-lg p-2 bg-slate-50/60">
                            <p className="font-bold mb-1 text-slate-900">Keterangan Predikat :</p>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-medium text-[10px]">
                              <div className="flex justify-between">
                                <span>Mumtaz Murtafi&apos;</span>
                                <span className="font-mono">97–100</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Jayyid</span>
                                <span className="font-mono">70–79</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Mumtaz</span>
                                <span className="font-mono">90–96</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Maqbul</span>
                                <span className="font-mono">60–69</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Jayyid Jiddan</span>
                                <span className="font-mono">80–89</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Rasib</span>
                                <span className="font-mono">&le; 59</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* TANDA TANGAN */}
                      <div className="pt-2 print-avoid-break">
                        <div className="flex justify-end text-center text-[11px] px-6">
                          <div className="flex flex-col items-center justify-between h-28">
                            <p className="text-slate-500">
                              <span className="font-semibold text-slate-900 block">{printDatePlace}</span>
                              Mengetahui,<br />{diniyahKop.principalTitle || DEFAULT_MTI_DIRECTOR_TITLE}
                            </p>
                            <p className="font-bold underline text-slate-900">({printMudirName || diniyahKop.principalName || DEFAULT_MTI_DIRECTOR_NAME})</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const isCompactDiniyahP1 = selectedStudentReport.diniyahGrades.length > 9;
                const cellPy = isCompactDiniyahP1 ? "py-1.5 px-3" : "py-2 px-4";
                return (
                  <div
                    id="rapot-diniyah-page-1"
                    className={`w-full max-w-[210mm] mx-auto box-border flex flex-col justify-between bg-white print:p-[8mm] print:min-h-[258mm] ${
                      isCompactDiniyahP1 ? "p-6 sm:p-8 space-y-3 min-h-[1000px]" : "p-7 sm:p-10 space-y-4 min-h-[1000px]"
                    }`}
                    style={{ pageBreakAfter: "always", breakAfter: "page" }}
                  >
                    <div className={isCompactDiniyahP1 ? "space-y-3" : "space-y-4"}>
                      {/* KOP SURAT RESMI + BAR RAPOT NILAI */}
                      <RapotKopHeader
                        kop={diniyahKop}
                        periodLine={`Tahun Ajaran ${printAcademicYear} • ${printSemester}`}
                        compact={isCompactDiniyahP1}
                        bannerImageSrc="/images/kop-rapot-sahil.png"
                        hideDocumentTitle
                      />

                      <div className="-mx-7 sm:-mx-10 print:-mx-[8mm] bg-[#0B354B] h-7 flex items-center justify-end pr-8">
                        <span className="bg-white text-[#0B354B] font-serif font-bold text-lg tracking-wide px-3 leading-none py-1">
                          RAPOT NILAI
                        </span>
                      </div>

                      {/* IDENTITAS SANTRI (2 KOLOM BERSIH FORMAT RESMI) */}
                      <div className="grid grid-cols-2 gap-x-8 gap-y-1 px-1 py-1 text-[11px]">
                        <div className="space-y-1">
                          <div className="flex">
                            <span className="w-24 text-slate-500 font-medium">NIS</span>
                            <span className="w-4 text-center">:</span>
                            <span className="font-bold text-slate-900">{resolveStudentNomorInduk(selectedStudentReport.student)}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 text-slate-500 font-medium">Nama</span>
                            <span className="w-4 text-center">:</span>
                            <span className="font-bold text-slate-900 capitalize">{selectedStudentReport.student.name}</span>
                          </div>
                          <div className="flex">
                            <span className="w-24 text-slate-500 font-medium">Program</span>
                            <span className="w-4 text-center">:</span>
                            <span className="font-medium text-slate-900">{printProgram}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex">
                            <span className="w-28 text-slate-500 font-medium">Semester</span>
                            <span className="w-4 text-center">:</span>
                            <span className="font-bold text-slate-900">{printSemester}</span>
                          </div>
                          <div className="flex">
                            <span className="w-28 text-slate-500 font-medium">Kelas</span>
                            <span className="w-4 text-center">:</span>
                            <span className="font-bold text-slate-900">{printAngkatan}</span>
                          </div>
                          <div className="flex">
                            <span className="w-28 text-slate-500 font-medium">Tahun Ajaran</span>
                            <span className="w-4 text-center">:</span>
                            <span className="font-medium text-slate-900">{printAcademicYear}</span>
                          </div>
                        </div>
                      </div>

                      {/* TABEL NILAI DINIYAH FORMAT RESMI NAVY */}
                      <div className="pt-1">
                        <table className={`w-full table-fixed border-collapse ${isCompactDiniyahP1 ? "text-[11px]" : "text-xs"}`}>
                          <thead>
                            <tr className="bg-[#0B354B] text-white text-center font-semibold">
                              <th className={`${cellPy} px-2 w-10`}>No</th>
                              <th className={`${cellPy} px-3 text-left w-[28%]`}>Nama Pelajaran</th>
                              <th className={`${cellPy} px-3 text-left`}>Nama Kitab</th>
                              <th className={`${cellPy} px-2 w-16`}>Nilai</th>
                              <th className={`${cellPy} px-3 w-32`}>Predikat</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {selectedStudentReport.diniyahGrades.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-slate-500 italic">
                                  Belum ada nilai pelajaran diniyah untuk semester ini.
                                </td>
                              </tr>
                            ) : (
                              selectedStudentReport.diniyahGrades.map((grade, idx) => (
                                <tr key={`${grade.subjectKey}_${idx}`} className="text-slate-900">
                                  <td className={`${cellPy} px-2 text-center font-medium`}>{idx + 1}.</td>
                                  <td className={`${cellPy} px-3 font-semibold break-words`}>{grade.lessonName}</td>
                                  <td className={`${cellPy} px-3 text-slate-700 break-words`}>{grade.bookName}</td>
                                  <td className={`${cellPy} px-2 text-center font-bold tabular-nums`}>
                                    {grade.hasGrade ? grade.score : "-"}
                                  </td>
                                  <td className={`${cellPy} px-3 text-center font-medium break-words`}>
                                    {grade.hasGrade ? grade.predicate : "-"}
                                  </td>
                                </tr>
                              ))
                            )}

                            {/* TOTAL AKHIR ROW */}
                            <tr className="border-t-2 border-slate-300 font-bold text-slate-900">
                              <td colSpan={3} className={`${cellPy} px-3 text-right tracking-wide`}>
                                Total Akhir :
                              </td>
                              <td className={`${cellPy} px-2 text-center text-sm font-black tabular-nums`}>
                                {selectedStudentReport.rataRataUmum}
                              </td>
                              <td className={`${cellPy} px-3 text-center text-xs font-bold`}>
                                {selectedStudentReport.predicate}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* PESAN UMAR BIN ABDUL AZIZ RAHIMAHULLAH */}
                      <div className={`${isCompactDiniyahP1 ? "pt-2 text-[11px]" : "pt-4 text-xs sm:text-sm"} space-y-1 print-avoid-break`}>
                        <p className="font-bold text-slate-900">Pesan</p>
                        <p className="italic text-slate-700">Umar bin Abdul Aziz rahimahullah mengatakan :</p>
                        <div className="border-t border-b border-dotted border-slate-400 py-1.5 my-1">
                          <p className="italic font-serif text-slate-900 leading-relaxed">
                            &quot;Seseorang yang beribadah kepada Allah tanpa ilmu, maka apa yang akan dia rusak lebih banyak daripada yang dia perbaiki.&quot; <span className="font-sans font-medium text-slate-600">(Al-Amru bil Ma&apos;ruf)</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* KETERANGAN PREDIKAT DI BAGIAN BAWAH HALAMAN 1 */}
                    <div className={`${isCompactDiniyahP1 ? "pt-2" : "pt-4"} text-xs text-slate-700 flex flex-col items-center print-avoid-break`}>
                      <p className="font-bold mb-1.5 text-center">Keterangan Predikat :</p>
                      <div className="grid grid-cols-2 gap-x-12 gap-y-0.5 font-medium max-w-md w-full">
                        <div className="flex justify-between">
                          <span>Mumtaz Murtafi&apos;</span>
                          <span className="font-mono">: 97 – 100</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Jayyid</span>
                          <span className="font-mono">: 70 - 79</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Mumtaz</span>
                          <span className="font-mono">: 90 - 96</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Maqbul</span>
                          <span className="font-mono">: 60 - 69</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Jayyid Jiddan</span>
                          <span className="font-mono">: 80 - 89</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Rasib</span>
                          <span className="font-mono">: ≤ 59</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ============================================================= */}
              {/* HALAMAN 2 (KHUSUS SMA / NON-MTI)                              */}
              {/* ============================================================= */}
              {!isMtiReportStudent(selectedStudentReport.student) && (() => {
                const diniyahKopP2 = resolveRapotKopUnit(
                  kopSettings,
                  selectedStudentReport.student.category || selectedCategory
                );
                return (
              <div id="rapot-diniyah-page-2" className="w-full max-w-[210mm] mx-auto box-border p-7 sm:p-10 print:p-[8mm] space-y-5 print:space-y-4 min-h-[960px] print:min-h-[244mm] flex flex-col justify-between bg-white">
                <div className="space-y-5 print:space-y-4">
                  {/* HEADER HALAMAN 2 BAR RAPOT NILAI */}
                  <div className="-mx-7 sm:-mx-10 print:-mx-[8mm] bg-[#0B354B] h-7 flex items-center justify-end pr-8">
                    <span className="bg-white text-[#0B354B] font-serif font-bold text-lg tracking-wide px-3 leading-none py-1">
                      RAPOT NILAI
                    </span>
                  </div>

                  {/* 1. LAPORAN PERKEMBANGAN TAHFIDZUL QUR'AN */}
                  <div className="space-y-2 print-avoid-break">
                    <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800">
                      Laporan Perkembangan Tahfidzul Qur’an
                    </h4>
                    <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 text-center font-bold border-b border-slate-300">
                          <th className="border border-slate-300 py-2 px-3 w-12">No</th>
                          <th className="border border-slate-300 py-2 px-4 text-left">Keterangan Tahfidz</th>
                          <th className="border border-slate-300 py-2 px-3 w-24">Nilai</th>
                          <th className="border border-slate-300 py-2 px-4 w-36">Predikat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tahfidzQuranRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="border border-slate-300 py-2 px-3 text-center">{idx + 1}.</td>
                            <td className="border border-slate-300 py-2 px-4 break-words">{row.desc}</td>
                            <td className="border border-slate-300 py-2 px-3 text-center font-bold tabular-nums">{row.score}</td>
                            <td className="border border-slate-300 py-2 px-4 text-center font-semibold break-words">{row.predicate}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* 2. LAPORAN PERKEMBANGAN TAHFIDZ MUTUN THOLABIL ILMI */}
                  {(() => {
                    const validMutunRows = tahfidzMutunRows.filter((row) => row.desc.trim().length > 0);
                    if (validMutunRows.length === 0) return null;
                    return (
                      <div className="space-y-2 pt-2 print-avoid-break">
                        <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800">
                          Laporan Perkembangan Tahfidz Mutun Tholabil Ilmi
                        </h4>
                        <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-800 text-center font-bold border-b border-slate-300">
                              <th className="border border-slate-300 py-2 px-3 w-12">No</th>
                              <th className="border border-slate-300 py-2 px-4 text-left">Keterangan Tahfidz</th>
                              <th className="border border-slate-300 py-2 px-3 w-24">Nilai</th>
                              <th className="border border-slate-300 py-2 px-4 w-36">Predikat</th>
                            </tr>
                          </thead>
                          <tbody>
                            {validMutunRows.map((row, idx) => (
                              <tr key={idx}>
                                <td className="border border-slate-300 py-2 px-3 text-center">{idx + 1}.</td>
                                <td className="border border-slate-300 py-2 px-4 break-words">{row.desc}</td>
                                <td className="border border-slate-300 py-2 px-3 text-center font-bold tabular-nums">{row.score}</td>
                                <td className="border border-slate-300 py-2 px-4 text-center font-semibold break-words">{row.predicate}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}

                  {/* 3. DUA KOLOM: LAPORAN KEHADIRAN & CATATAN KEADAAN SISWA */}
                  <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
                    {/* Laporan Kehadiran */}
                    <div className="border border-slate-300 p-3 rounded-lg space-y-1.5">
                      <h4 className="font-black text-[11px] uppercase text-slate-800 border-b border-slate-200 pb-1">Laporan Kehadiran</h4>
                      <div className="space-y-1 text-slate-800">
                        <div className="flex justify-between">
                          <span>1. Izin</span>
                          <span className="font-bold">{selectedStudentReport.attStats.izin > 0 ? `${selectedStudentReport.attStats.izin} Hari` : "- Hari"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>2. Sakit</span>
                          <span className="font-bold">{selectedStudentReport.attStats.sakit > 0 ? `${selectedStudentReport.attStats.sakit} Hari` : "- Hari"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>3. Alpha</span>
                          <span className="font-bold">{selectedStudentReport.attStats.alpa > 0 ? `${selectedStudentReport.attStats.alpa} Hari` : "- Hari"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>4. Terlambat</span>
                          <span className="font-bold">{selectedStudentReport.attStats.terlambat > 0 ? `${selectedStudentReport.attStats.terlambat} Kali` : "- Kali"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Catatan Keadaan Siswa */}
                    <div className="border border-slate-300 p-3 rounded-lg space-y-1.5">
                      <h4 className="font-black text-[11px] uppercase text-slate-800 border-b border-slate-200 pb-1">Catatan Keadaan Siswa</h4>
                      <div className="space-y-1 text-slate-800">
                        <div className="flex justify-between">
                          <span>1. Adab</span>
                          <span className="font-bold">{printAdabStatus}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>2. Kedisiplinan</span>
                          <span className="font-bold">{printKedisiplinanStatus}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. TANDA TANGAN (MUDIR, WALI SANTRI) */}
                  <div className="pt-8 space-y-3">
                    <div className="text-right text-xs font-semibold text-slate-900 pr-4">
                      {printDatePlace}
                    </div>

                    <div className="grid grid-cols-2 text-center text-xs pt-2 gap-4">
                      <div className="flex flex-col items-center justify-between h-32">
                        <p className="text-slate-500">Mengetahui,<br />{diniyahKopP2.principalTitle || "Mudir Ma'had"}</p>
                        <p className="font-bold underline text-slate-900">({printMudirName || diniyahKopP2.principalName || "Mudir"})</p>
                      </div>

                      <div className="flex flex-col items-center justify-between h-32">
                        <p className="text-slate-500">Mengetahui,<br />Orang Tua / Wali Santri</p>
                        <p className="font-bold underline text-slate-900">
                          {printWaliSantriName.trim() ? `(${printWaliSantriName.trim()})` : "( ............................................ )"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
                );
              })()}

            </div>
              </ResponsiveA4Preview>
            </div>
            </div>

            {/* Bottom Exit Bar (Desktop only, hidden on mobile & during native print) */}
            <div className="hidden sm:flex p-4 bg-m3-surfaceLow border-t border-m3-outline flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="text-xs text-m3-onSurfaceVariant flex items-center gap-2">
                <span>Tip: Tekan tombol</span>
                <kbd className="px-2 py-0.5 bg-m3-surface border border-m3-outline rounded font-mono font-semibold text-m3-onSurface">ESC</kbd>
                <span>atau klik area gelap di luar rapot untuk keluar.</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDirectDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="px-4 py-2.5 bg-m3-primary hover:bg-m3-primary/90 text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <Download className="w-4 h-4" /> {isDownloadingPDF ? "Sedang Mengunduh..." : "Unduh PDF Langsung"}
                </button>
                <button
                  type="button"
                  onClick={handleTriggerPrint}
                  className="px-4 py-2.5 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" /> Cetak / Print A4
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="px-5 py-2.5 bg-m3-error hover:bg-m3-error/90 text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" /> Tutup Pratinjau Rapot
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL INPUT NILAI MANUAL OFFLINE (UJIAN & TUGAS)                      */}
      {/* ===================================================================== */}
      <AdminManualGradeModal
        isOpen={isManualGradeModalOpen}
        onClose={() => setIsManualGradeModalOpen(false)}
        onSaved={() => fetchData(true)}
        initialCategory={selectedCategory === "MTI" ? "MTI" : selectedCategory === "Marwah" ? "Marwah" : "SMA"}
        initialClass={selectedClass !== "all" ? selectedClass : "SMA Kelas 3"}
      />

      <DiniyahReportEditorModal
        isOpen={isDiniyahEditorOpen}
        data={editingDiniyahReport}
        onClose={() => setIsDiniyahEditorOpen(false)}
        onSaved={() => fetchData(true)}
      />

      <RapotKopEditorModal
        isOpen={isKopModalOpen}
        initialSettings={kopSettings}
        defaultUnit={isSmaMode ? "sma" : "mti"}
        onClose={() => setIsKopModalOpen(false)}
        onSaved={(updated) => {
          setKopSettings(updated);
          if (selectedStudentReport) {
            const unitKey = isMtiReportStudent(selectedStudentReport.student) ? "mti" : "sma";
            const unitCfg = updated[unitKey];
            setPrintDatePlace(resolveRapotDatePlace("", unitCfg.city || "Semarang", unitCfg.signatureDate));
          }
        }}
      />
    </div>
  );
}

export default function AdminRapotPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-m3-onSurfaceVariant">Memuat buku rapot...</div>}>
      <AdminRapotPageContent />
    </Suspense>
  );
}
