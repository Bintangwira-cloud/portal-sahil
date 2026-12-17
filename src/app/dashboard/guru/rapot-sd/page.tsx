"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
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
  GraduationCap,
  Eye,
  X,
  UserCheck,
  TrendingUp,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Info,
  Users,
  Clock,
  ShieldCheck,
  AlertCircle,
  Edit3,
  SlidersHorizontal,
  Save,
  Loader2
} from "lucide-react";
import * as XLSX from "xlsx";
import { PageHeader, StatusBadge, SurfaceCard } from "@/components/ui";
import {
  KELAS_SD,
  getEquivalentClasses,
  normalizeClassName
} from "@/lib/constants";
import {
  getWIBDateString,
  getTodayRapotDatePlace,
  resolveRapotDatePlace,
  formatRapotDatePlaceFromISO,
} from "@/lib/utils/date";
import { KaldikJournalExemptEventLike, resolveActiveAcademicPeriod } from "@/lib/utils/kaldik";
import {
  DEFAULT_SD_WALI_KELAS_NAME,
  DEFAULT_SD_KEPSEK_NAME,
  DINIYAH_SD_SUBJECTS,
  UMUM_SD_SUBJECTS,
  getSDPredicate,
  calculateAttendancePercentage,
  aggregateStudentAttendanceByDate,
  addCanvasToPdfA4Fit,
  captureA4SheetCanvas,
  resolveStudentNomorInduk,
  normalizeSDPredicateScale,
  normalizeSDSubjectName,
  getSDHabituationAutoNote,
  resolveSDHabituationRows,
  resolveSDWaliKelasName,
  resolveSDKepsekName,
  formatSDClassNumber,
} from "@/lib/utils/rapot";
import { getSDReportsByPeriodAction, getRapotKopSettingsAction, getSDPredicateScaleAction, saveSDPrintMetaAction } from "@/app/actions/rapot-actions";
import { SDReportOverride, RapotKopSettings, SDPredicateScale } from "@/types";
import { SDPredicateScaleModal } from "@/components/SDPredicateScaleModal";
import { resolveRapotKopUnit } from "@/lib/utils/rapot-kop";
import RapotJenjangNav from "@/components/RapotJenjangNav";
import { RapotKopHeader } from "@/components/RapotKopHeader";
import { RapotKopEditorModal } from "@/components/RapotKopEditorModal";
import { RapotPrintIdentityEditor } from "@/components/RapotPrintIdentityEditor";
import { ResponsiveA4Preview } from "@/components/ResponsiveA4Preview";
import SDReportEditorModal, { SDReportEditorInitialData } from "@/components/SDReportEditorModal";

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

interface SDGradeRow {
  subject: string;
  group: "A" | "B"; // A = Diniyyah, B = Umum
  tugasAvg: number;
  tugasCount: number;
  ujianAvg: number;
  ujianCount: number;
  finalScore: number;
  predicate: string;
  achievementNote: string;
}

interface SDStudentReportSummary {
  student: StudentItem;
  kehadiranScore: number;
  attStats: {
    hadir: number;
    terlambat: number;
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
  grades: SDGradeRow[];
  hasManualOverride: boolean;
  override?: SDReportOverride | null;
}

export default function RapotSDPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Raw Data
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [allAttendance, setAllAttendance] = useState<any[]>([]);
  const [allLeaves, setAllLeaves] = useState<any[]>([]);
  const [allAssignments, setAllAssignments] = useState<any[]>([]);
  const [allAnswers, setAllAnswers] = useState<any[]>([]);
  const [sdOverridesMap, setSdOverridesMap] = useState<Record<string, SDReportOverride>>({});

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [selectedSemester, setSelectedSemester] = useState<1 | 2>(() => resolveActiveAcademicPeriod([], "SD").semesterNumber);
  const [academicYear, setAcademicYear] = useState(() => resolveActiveAcademicPeriod([], "SD").academicYear);
  const [hasManualPeriodOverride, setHasManualPeriodOverride] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "grade_desc" | "grade_asc" | "att_asc">("grade_desc");

  // Modals State
  const [selectedStudentReport, setSelectedStudentReport] = useState<SDStudentReportSummary | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [showPrintSettings, setShowPrintSettings] = useState(false);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [editorInitialData, setEditorInitialData] = useState<SDReportEditorInitialData | null>(null);
  const [kopSettings, setKopSettings] = useState<RapotKopSettings | null>(null);
  const [isKopModalOpen, setIsKopModalOpen] = useState(false);
  const [predicateScale, setPredicateScale] = useState<SDPredicateScale | null>(null);
  const [isPredicateScaleModalOpen, setIsPredicateScaleModalOpen] = useState(false);

  useEffect(() => {
    getRapotKopSettingsAction().then((res) => {
      if (res.success && res.data) setKopSettings(res.data);
    });
    getSDPredicateScaleAction().then((res) => {
      if (res.success && res.data) setPredicateScale(res.data);
    });
    getCachedReferenceDataAction(["kaldik"]).then((res) => {
      if (res.success && res.data?.kaldik && !hasManualPeriodOverride) {
        const period = resolveActiveAcademicPeriod(res.data.kaldik as KaldikJournalExemptEventLike[], "SD");
        setSelectedSemester(period.semesterNumber);
        setAcademicYear(period.academicYear);
      }
    });
  }, [hasManualPeriodOverride]);

  // Printable Editable Meta
  const [printDatePlace, setPrintDatePlace] = useState(() => getTodayRapotDatePlace());
  const [printWaliKelasName, setPrintWaliKelasName] = useState(DEFAULT_SD_WALI_KELAS_NAME);
  const [printKepsekName, setPrintKepsekName] = useState(DEFAULT_SD_KEPSEK_NAME);
  const [printCatatanWali, setPrintCatatanWali] = useState(
    "Alhamdulillah ananda menunjukkan semangat belajar dan adab yang baik di sekolah. Diharapkan terus istiqomah dalam muroja'ah tahfidz dan sholat berjamaah di rumah."
  );
  const [showAttendanceInPrint, setShowAttendanceInPrint] = useState(true);
  const [savingPrintMeta, setSavingPrintMeta] = useState(false);
  const [printMetaDirty, setPrintMetaDirty] = useState(false);

  // ESC Listener & Scroll Lock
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

  const fetchOverrides = async (year: string, sem: 1 | 2) => {
    try {
      const res = await getSDReportsByPeriodAction(year, sem);
      if (res.success && res.data) {
        const map: Record<string, SDReportOverride> = {};
        res.data.forEach((item) => {
          map[item.studentId] = item;
        });
        setSdOverridesMap(map);
      }
    } catch (err) {
      console.error("Gagal memuat override rapot SD:", err);
    }
  };

  // Load Data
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
        getSDReportsByPeriodAction(academicYear, selectedSemester)
      ]);

      if (datasetRes.success && datasetRes.data) {
        const rawStudents: StudentItem[] = [];
        datasetRes.data.students.forEach((d: any) => {
          const cName = d.className || "";
          const cat = d.category || "";
          const isSD = cat === "SD" || cName.toUpperCase().includes("SD") || KELAS_SD.includes(cName);
          if (isSD) {
            rawStudents.push({
              id: d.id,
              name: d.name || "Santri SD",
              username: d.username || d.id,
              nomorInduk: typeof d.nomorInduk === "string" ? d.nomorInduk : "",
              className: d.className || "SD Kelas 1",
              category: "SD",
              gender: d.gender,
              birthDate: d.birthDate,
              address: d.address
            });
          }
        });
        setStudents(rawStudents);
        setAllAttendance(datasetRes.data.attendance);
        setAllLeaves(datasetRes.data.leaves);
        setAllAssignments(datasetRes.data.assignments);
        setAllAnswers(datasetRes.data.answers);
      }

      if (overridesRes.success && overridesRes.data) {
        const map: Record<string, SDReportOverride> = {};
        overridesRes.data.forEach((item) => {
          map[item.studentId] = item;
        });
        setSdOverridesMap(map);
      }
    } catch (err) {
      console.error("Gagal memuat data rapot SD:", err);
    } finally {
      clearTimeout(timeoutTimer);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchOverrides(academicYear, selectedSemester);
  }, [academicYear, selectedSemester]);

  // Update default Wali Kelas when user profile is loaded
  useEffect(() => {
    if (user?.name && user.role === "wali_kelas") {
      setPrintWaliKelasName(user.name);
    }
  }, [user]);

  // ==========================================================================
  // CALCULATE REPORT SUMMARIES PER SD STUDENT
  // ==========================================================================
  const reportsData = useMemo<SDStudentReportSummary[]>(() => {
    if (students.length === 0) return [];

    // Pre-group answers
    const answersByStudent = new Map<string, any[]>();
    allAnswers.forEach((ans) => {
      const keys = new Set<string>();
      if (ans.studentId) keys.add(ans.studentId);
      if (ans.username) keys.add(ans.username);
      if (ans.studentName) keys.add(ans.studentName.toLowerCase().trim());

      keys.forEach((key) => {
        if (!answersByStudent.has(key)) answersByStudent.set(key, []);
        answersByStudent.get(key)!.push(ans);
      });
    });

    // Pre-group attendance
    const attByStudent = new Map<string, any[]>();
    allAttendance.forEach((a) => {
      const keys = new Set<string>();
      if (a.studentId) keys.add(a.studentId);
      if (a.username) keys.add(a.username);
      if (a.studentName) keys.add(a.studentName.toLowerCase().trim());

      keys.forEach((key) => {
        if (!attByStudent.has(key)) attByStudent.set(key, []);
        attByStudent.get(key)!.push(a);
      });
    });

    // Pre-group leaves
    const leavesByStudent = new Map<string, any[]>();
    allLeaves.forEach((l) => {
      const keys = new Set<string>();
      if (l.studentId) keys.add(l.studentId);
      if (l.username) keys.add(l.username);
      if (l.studentName) keys.add(l.studentName.toLowerCase().trim());

      keys.forEach((key) => {
        if (!leavesByStudent.has(key)) leavesByStudent.set(key, []);
        leavesByStudent.get(key)!.push(l);
      });
    });

    const calculated: SDStudentReportSummary[] = students.map((student) => {
      const studentClass = student.className || "SD Kelas 1";
      const equivalents = getEquivalentClasses(studentClass);

      // --- 1. Kehadiran ---
      const attMap = new Map<string, any>();
      (attByStudent.get(student.id) || []).forEach((a) => attMap.set(a.id || `${a.date}_${a.studentId}`, a));
      (attByStudent.get(student.username) || []).forEach((a) => attMap.set(a.id || `${a.date}_${a.studentId}`, a));
      (attByStudent.get(student.name.toLowerCase().trim()) || []).forEach((a) => attMap.set(a.id || `${a.date}_${a.studentId}`, a));
      const myAtt = Array.from(attMap.values());

      const leaveMap = new Map<string, any>();
      (leavesByStudent.get(student.id) || []).forEach((l) => leaveMap.set(l.id || `${l.startDate}_${l.studentId}`, l));
      (leavesByStudent.get(student.username) || []).forEach((l) => leaveMap.set(l.id || `${l.startDate}_${l.studentId}`, l));
      (leavesByStudent.get(student.name.toLowerCase().trim()) || []).forEach((l) => leaveMap.set(l.id || `${l.startDate}_${l.studentId}`, l));
      const myLeaves = Array.from(leaveMap.values());

      const attSummary = aggregateStudentAttendanceByDate(myAtt, myLeaves);
      let hadirCount = attSummary.hadir;
      let terlambatCount = attSummary.terlambat;
      let alpaCount = attSummary.alpa;
      let sakitCount = attSummary.sakit;
      let izinCount = attSummary.izin;

      const override = sdOverridesMap[student.id];

      if (override?.attendanceOverride?.enabled) {
        hadirCount = override.attendanceOverride.hadir;
        terlambatCount = override.attendanceOverride.terlambat;
        sakitCount = override.attendanceOverride.sakit;
        izinCount = override.attendanceOverride.izin;
        alpaCount = override.attendanceOverride.alpa;
      }

      const totalAttCount = hadirCount + terlambatCount + sakitCount + izinCount + alpaCount;
      const calculatedAttScore = calculateAttendancePercentage({
        hadir: hadirCount,
        terlambat: terlambatCount,
        sakit: sakitCount,
        izin: izinCount,
        alpa: alpaCount,
      });

      // --- 2. Assignments for student's class equivalents ---
      const myClassAssignments = allAssignments.filter((a) => {
        const target = a.targetClass || "";
        return equivalents.includes(target) || equivalents.includes(normalizeClassName(target));
      });

      // Combine student answers
      const ansMap = new Map<string, any>();
      (answersByStudent.get(student.id) || []).forEach((ans) => ansMap.set(ans.id || ans.assignmentId, ans));
      (answersByStudent.get(student.username) || []).forEach((ans) => ansMap.set(ans.id || ans.assignmentId, ans));
      (answersByStudent.get(student.name.toLowerCase().trim()) || []).forEach((ans) => ansMap.set(ans.id || ans.assignmentId, ans));
      const myAnswers = Array.from(ansMap.values());

      // Subject group calculations for all SD subjects (use saved override subject list if present)
      const grades: SDGradeRow[] = [];

      let cumulativeTugasSum = 0;
      let cumulativeTugasCount = 0;
      let cumulativeUjianSum = 0;
      let cumulativeUjianCount = 0;
      let cumulativeFinalSum = 0;

      const countSubjectCompletions = (subjectName: string) => {
        const canonicalSubj = normalizeSDSubjectName(subjectName);
        const subjLower = canonicalSubj.toLowerCase();
        const aliases = [subjLower];
        if (subjLower === "fiqih") aliases.push("fiqh");
        if (subjLower === "al-quran hadits") aliases.push("hadits");
        const matchingAssigns = myClassAssignments.filter((a) => {
          const assignSubj = (a.subject || a.quizTitle || "").toLowerCase();
          return (
            assignSubj &&
            aliases.some((alias) => assignSubj.includes(alias) || alias.includes(assignSubj))
          );
        });
        const tugasAssigns = matchingAssigns.filter((a) => a.category !== "Ujian");
        const ujianAssigns = matchingAssigns.filter((a) => a.category === "Ujian");

        let tugasSum = 0;
        let tugasDone = 0;
        tugasAssigns.forEach((t) => {
          const ans = myAnswers.find((a) => a.assignmentId === t.id);
          if (ans && typeof ans.score === "number") {
            tugasSum += ans.score;
            tugasDone++;
          }
        });

        let ujianSum = 0;
        let ujianDone = 0;
        ujianAssigns.forEach((u) => {
          const ans = myAnswers.find((a) => a.assignmentId === u.id);
          if (ans && typeof ans.score === "number") {
            ujianSum += ans.score;
            ujianDone++;
          }
        });

        return { tugasSum, tugasDone, ujianSum, ujianDone };
      };

      if (override && Array.isArray(override.grades) && override.grades.length > 0) {
        override.grades.forEach((ovGrade) => {
          const normalizedSubject = normalizeSDSubjectName(ovGrade.subject);
          const counts = countSubjectCompletions(normalizedSubject);
          const pred = getSDPredicate(ovGrade.finalScore, predicateScale);

          cumulativeTugasSum += ovGrade.tugasAvg;
          cumulativeTugasCount++;
          cumulativeUjianSum += ovGrade.ujianAvg;
          cumulativeUjianCount++;
          cumulativeFinalSum += ovGrade.finalScore;

          grades.push({
            subject: normalizedSubject,
            group: ovGrade.group,
            tugasAvg: ovGrade.tugasAvg,
            tugasCount: counts.tugasDone,
            ujianAvg: ovGrade.ujianAvg,
            ujianCount: counts.ujianDone,
            finalScore: ovGrade.finalScore,
            predicate: pred.predicate,
            achievementNote: ovGrade.achievementNote?.trim() || pred.note,
          });
        });
      } else {
        const allSDSubjectNames = [...DINIYAH_SD_SUBJECTS, ...UMUM_SD_SUBJECTS];
        allSDSubjectNames.forEach((subj) => {
          const isDiniyah = (DINIYAH_SD_SUBJECTS as readonly string[]).includes(subj);
          const { tugasSum, tugasDone, ujianSum, ujianDone } = countSubjectCompletions(subj);

          // Baseline score defaults if no assignment recorded yet
          const tugasAvg = tugasDone > 0 ? Math.round(tugasSum / tugasDone) : 85;
          const ujianAvg = ujianDone > 0 ? Math.round(ujianSum / ujianDone) : 85;
          const finalScore = Math.round(tugasAvg * 0.4 + ujianAvg * 0.4 + calculatedAttScore * 0.2);
          const pred = getSDPredicate(finalScore, predicateScale);

          cumulativeTugasSum += tugasAvg;
          cumulativeTugasCount++;
          cumulativeUjianSum += ujianAvg;
          cumulativeUjianCount++;
          cumulativeFinalSum += finalScore;

          grades.push({
            subject: subj,
            group: isDiniyah ? "A" : "B",
            tugasAvg,
            tugasCount: tugasDone,
            ujianAvg,
            ujianCount: ujianDone,
            finalScore,
            predicate: pred.predicate,
            achievementNote: pred.note,
          });
        });
      }

      const rataRataTugas = cumulativeTugasCount > 0 ? Math.round(cumulativeTugasSum / cumulativeTugasCount) : 85;
      const rataRataUjian = cumulativeUjianCount > 0 ? Math.round(cumulativeUjianSum / cumulativeUjianCount) : 85;
      const rataRataUmum = grades.length > 0 ? Math.round(cumulativeFinalSum / grades.length) : 85;
      const finalPred = getSDPredicate(rataRataUmum, predicateScale);

      return {
        student,
        kehadiranScore: calculatedAttScore,
        attStats: {
          hadir: hadirCount,
          terlambat: terlambatCount,
          sakit: sakitCount,
          izin: izinCount,
          alpa: alpaCount,
          total: totalAttCount
        },
        tugasAvg: rataRataTugas,
        ujianAvg: rataRataUjian,
        rataRataUmum,
        predicate: finalPred.predicate,
        predicateArabic: finalPred.predicateArabic,
        ranking: 1,
        grades,
        hasManualOverride: Boolean(override),
        override: override || null
      };
    });

    // Compute Rankings per class
    const classGroups = new Map<string, SDStudentReportSummary[]>();
    calculated.forEach((item) => {
      const cls = item.student.className || "SD Kelas 1";
      if (!classGroups.has(cls)) classGroups.set(cls, []);
      classGroups.get(cls)!.push(item);
    });

    classGroups.forEach((group) => {
      group.sort((a, b) => b.rataRataUmum - a.rataRataUmum);
      group.forEach((item, index) => {
        item.ranking = index + 1;
      });
    });

    return calculated;
  }, [students, allAnswers, allAttendance, allLeaves, allAssignments, sdOverridesMap, predicateScale]);

  // Filtered & Sorted Reports
  const filteredReports = useMemo(() => {
    let list = [...reportsData];

    // Filter Class
    if (selectedClass !== "all") {
      list = list.filter((r) => r.student.className === selectedClass);
    }

    // Filter Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.student.name.toLowerCase().includes(q) ||
          r.student.username.toLowerCase().includes(q) ||
          (r.student.className || "").toLowerCase().includes(q)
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
  }, [reportsData, selectedClass, searchQuery, sortBy]);

  // Macro Statistics
  const stats = useMemo(() => {
    if (filteredReports.length === 0) {
      return { totalSiswa: 0, avgSekolah: 0, avgKehadiran: 0, avgTugas: 0, avgUjian: 0, mumtazCount: 0 };
    }
    const count = filteredReports.length;
    const sumGPA = filteredReports.reduce((acc, curr) => acc + curr.rataRataUmum, 0);
    const sumAtt = filteredReports.reduce((acc, curr) => acc + curr.kehadiranScore, 0);
    const sumTugas = filteredReports.reduce((acc, curr) => acc + curr.tugasAvg, 0);
    const sumUjian = filteredReports.reduce((acc, curr) => acc + curr.ujianAvg, 0);
    const mumtazThreshold = predicateScale?.mumtazMin ?? 88;
    const mumtaz = filteredReports.filter((r) => r.rataRataUmum >= mumtazThreshold).length;

    return {
      totalSiswa: count,
      avgSekolah: Number((sumGPA / count).toFixed(2)),
      avgKehadiran: Math.round(sumAtt / count),
      avgTugas: Math.round(sumTugas / count),
      avgUjian: Math.round(sumUjian / count),
      mumtazCount: mumtaz
    };
  }, [filteredReports, predicateScale]);

  // Export to Excel
  const handleExportExcel = () => {
    if (filteredReports.length === 0) return alert("Tidak ada data santri SD untuk diekspor.");

    const exportRows = filteredReports.map((r, index) => ({
      No: index + 1,
      NIS: resolveStudentNomorInduk(r.student),
      "Nama Santri": r.student.name,
      Kelas: r.student.className,
      Jenjang: "Sekolah Dasar (SD)",
      "Kehadiran (%)": r.kehadiranScore,
      "Sakit (Hari)": r.attStats.sakit,
      "Izin (Hari)": r.attStats.izin,
      "Alpa (Hari)": r.attStats.alpa,
      "Rata-rata Tugas": r.tugasAvg,
      "Rata-rata Ujian": r.ujianAvg,
      "Nilai Akhir Rapot": r.rataRataUmum,
      Predikat: r.predicate,
      "Predikat Arab": r.predicateArabic,
      "Ranking Kelas": r.ranking
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rekap Rapot SD Sahil");
    XLSX.writeFile(wb, `Rekap_Rapot_SD_Sahil_${getWIBDateString()}.xlsx`);
  };

  // Open Detail Modal
  const handleOpenDetail = (item: SDStudentReportSummary) => {
    setSelectedStudentReport(item);
    setIsDetailModalOpen(true);
  };

  // Open Editor Modal
  const handleOpenEditor = (item: SDStudentReportSummary) => {
    const defaultWali = resolveSDWaliKelasName(
      item.override?.printMeta?.waliKelasName ||
        (user?.role === "wali_kelas" ? user.name : printWaliKelasName)
    );
    const defaultKepsek = resolveSDKepsekName(
      item.override?.printMeta?.kepsekName || printKepsekName
    );
    setEditorInitialData({
      student: {
        id: item.student.id,
        name: item.student.name,
        username: item.student.username,
        className: item.student.className,
      },
      academicYear,
      semester: selectedSemester,
      hasManualOverride: item.hasManualOverride,
      attStats: {
        hadir: item.attStats.hadir,
        terlambat: item.attStats.terlambat,
        sakit: item.attStats.sakit,
        izin: item.attStats.izin,
        alpa: item.attStats.alpa,
      },
      grades: item.grades.map((g) => ({
        subject: normalizeSDSubjectName(g.subject),
        group: g.group,
        tugasAvg: g.tugasAvg,
        ujianAvg: g.ujianAvg,
        finalScore: g.finalScore,
        achievementNote: g.achievementNote,
      })),
      printMeta: {
        datePlace: resolveRapotDatePlace(
          item.override?.printMeta?.datePlace,
          kopSettings?.sd?.city || "Semarang",
          kopSettings?.sd?.signatureDate
        ),
        waliKelasName: defaultWali,
        kepsekName: defaultKepsek,
        catatanWali: item.override?.printMeta?.catatanWali || printCatatanWali,
        ...(typeof item.override?.printMeta?.showAttendance === "boolean"
          ? { showAttendance: item.override.printMeta.showAttendance }
          : {}),
      },
      existingOverride: item.override || null,
    });
    setIsEditorModalOpen(true);
  };

  // Sync selectedStudentReport when reportsData updates after editor saves
  useEffect(() => {
    if (!selectedStudentReport || printMetaDirty) return;
    const latest = reportsData.find((r) => r.student.id === selectedStudentReport.student.id);
    if (latest && latest !== selectedStudentReport) {
      setSelectedStudentReport(latest);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportsData]);

  // Open Print Modal
  const handleOpenPrint = (item: SDStudentReportSummary) => {
    setSelectedStudentReport(item);
    const meta = item.override?.printMeta;
    setPrintDatePlace(
      resolveRapotDatePlace(
        meta?.datePlace,
        kopSettings?.sd?.city || "Semarang",
        kopSettings?.sd?.signatureDate
      )
    );
    setPrintWaliKelasName(
      resolveSDWaliKelasName(
        meta?.waliKelasName || (user?.role === "wali_kelas" ? user.name : DEFAULT_SD_WALI_KELAS_NAME)
      )
    );
    setPrintKepsekName(resolveSDKepsekName(meta?.kepsekName || kopSettings?.sd?.principalName));
    setPrintCatatanWali(
      meta?.catatanWali ||
        "Alhamdulillah ananda menunjukkan semangat belajar dan adab yang baik di sekolah. Diharapkan terus istiqomah dalam muroja'ah tahfidz dan sholat berjamaah di rumah."
    );
    setShowAttendanceInPrint(meta?.showAttendance !== false);
    setPrintMetaDirty(false);
    setShowPrintSettings(false);
    setIsPrintModalOpen(true);
  };

  const handleSavePrintMeta = async (silent = false) => {
    if (!selectedStudentReport || savingPrintMeta) return;
    setSavingPrintMeta(true);
    try {
      const res = await saveSDPrintMetaAction({
        studentId: selectedStudentReport.student.id,
        studentName: selectedStudentReport.student.name,
        className: selectedStudentReport.student.className,
        academicYear,
        semester: selectedSemester,
        printMeta: {
          datePlace: printDatePlace.trim() || getTodayRapotDatePlace(),
          waliKelasName: printWaliKelasName.trim() || DEFAULT_SD_WALI_KELAS_NAME,
          kepsekName: printKepsekName.trim() || DEFAULT_SD_KEPSEK_NAME,
          catatanWali: printCatatanWali.trim(),
          showAttendance: showAttendanceInPrint,
        },
        fallbackGrades: selectedStudentReport.grades.map((g) => ({
          subject: g.subject,
          group: g.group,
          tugasAvg: g.tugasAvg,
          ujianAvg: g.ujianAvg,
          finalScore: g.finalScore,
          achievementNote: g.achievementNote,
        })),
      });

      if (!res.success || !res.data) {
        if (!silent) toast.error(res.error || "Gagal menyimpan pengaturan cetak rapot SD.");
        return;
      }

      const savedDoc = res.data;
      setSdOverridesMap((prev) => ({
        ...prev,
        [savedDoc.studentId]: savedDoc,
      }));
      setSelectedStudentReport((prev) =>
        prev && prev.student.id === savedDoc.studentId
          ? { ...prev, override: savedDoc, hasManualOverride: true }
          : prev
      );
      setPrintMetaDirty(false);
      if (!silent) toast.success(res.message || "Pengaturan cetak rapot SD berhasil disimpan ke database.");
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

  // Auto-save SD print settings edits to Firebase after 900ms idle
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
    printDatePlace,
    printWaliKelasName,
    printKepsekName,
    printCatatanWali,
    showAttendanceInPrint,
  ]);

  // Direct PDF Download for SD Report (2 Pages A4)
  const handleDirectDownloadPDF = async () => {
    if (!selectedStudentReport) return;
    if (printMetaDirty) {
      await handleSavePrintMeta(true);
    }
    setIsDownloadingPDF(true);
    try {
      const { jsPDF } = await import("jspdf");

      const page1El = document.getElementById("rapot-sd-page-1");
      const page2El = document.getElementById("rapot-sd-page-2");
      if (!page1El || !page2El) {
        alert("Elemen dokumen rapot tidak ditemukan di layar.");
        return;
      }

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const canvas1 = await captureA4SheetCanvas(page1El);
      addCanvasToPdfA4Fit(pdf, canvas1, false, { fitSinglePage: true });

      const canvas2 = await captureA4SheetCanvas(page2El);
      addCanvasToPdfA4Fit(pdf, canvas2, true, { fitSinglePage: true });

      const cleanName = (selectedStudentReport.student.name || "Santri_SD").replace(/[^a-zA-Z0-9_-]/g, "_");
      pdf.save(`Rapot_SD_${cleanName}_Sem${selectedSemester}.pdf`);
    } catch (err) {
      console.error("Gagal mengunduh PDF rapot SD:", err);
      alert("Gagal mengunduh PDF otomatis. Silakan gunakan tombol Cetak Dokumen (Ctrl+P).");
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  // Sync selectedStudentReport when reportsData refreshes after save
  useEffect(() => {
    if (!selectedStudentReport) return;
    const updated = reportsData.find((r) => r.student.id === selectedStudentReport.student.id);
    if (updated) {
      setSelectedStudentReport(updated);
    }
  }, [reportsData]);

  const isAuthorized = user && (user.role === "admin" || user.role === "guru" || user.role === "wali_kelas");
  if (!isAuthorized) {
    return (
      <div className="p-8 text-center space-y-3">
        <AlertCircle className="w-12 h-12 text-m3-error mx-auto" />
        <h2 className="text-xl font-bold text-m3-onSurface">Akses Terbatas</h2>
        <p className="text-m3-onSurfaceVariant text-sm">Halaman ini khusus untuk Pengurus, Guru, dan Wali Kelas SD Sahil.</p>
        <Link href="/dashboard" className="inline-block px-4 py-2 bg-mti-navy text-white rounded-xl text-sm font-semibold">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* ===================================================================== */}
      {/* JENJANG SWITCHER (DINIYYAH / SD / TK)                                 */}
      {/* ===================================================================== */}
      <RapotJenjangNav
        active="sd"
        onEditKop={() => setIsKopModalOpen(true)}
      />

      {/* ===================================================================== */}
      {/* HEADER UTAMA & LINK NAVIGASI CEPAT                                     */}
      {/* ===================================================================== */}
      <SurfaceCard padding="md">
        <PageHeader
          title="Buku Rapot Sekolah Dasar (SD Sahabat Ilmu)"
          subtitle="Evaluasi terpadu muatan Diniyyah & Kurikulum Nasional Diknas SD Sahabat Ilmu."
          icon={<BookOpen className="w-5 h-5" />}
          badge={<StatusBadge variant="neutral">Rapot Akademik &amp; Karakter SD</StatusBadge>}
          actions={
            <>
              {user?.role === "admin" && (
                <button
                  type="button"
                  onClick={() => setIsPredicateScaleModalOpen(true)}
                  className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 transition motion-reduce:transition-none border border-m3-outline shadow-m3-1 cursor-pointer"
                  title="Ubah rentang nilai Mumtaz, Jayyid Jiddan, dll."
                >
                  <SlidersHorizontal className="w-4 h-4 text-m3-onSurfaceVariant" />
                  Acuan Predikat
                </button>
              )}
              <button
                onClick={fetchData}
                disabled={refreshing}
                className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 transition motion-reduce:transition-none border border-m3-outline shadow-m3-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-m3-onSurfaceVariant ${refreshing ? "animate-spin" : ""}`} />
                Segarkan Data
              </button>
              <button
                onClick={handleExportExcel}
                className="px-4 py-2.5 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 transition-opacity motion-reduce:transition-none shadow-m3-1 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Excel
              </button>
            </>
          }
        />
      </SurfaceCard>

      {/* ===================================================================== */}
      {/* METRIK STATISTIK SD                                                   */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Total Santri</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.totalSiswa}</p>
          <span className="text-[11px] text-m3-onSurfaceVariant mt-0.5 block">Kelas 1 - 6 SD</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Rata-rata Nilai</span>
            <div className="p-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgSekolah}</p>
          <span className="text-[11px] text-m3-secondary font-semibold mt-0.5 block">Kumulatif Gabungan</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Kehadiran</span>
            <div className="p-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgKehadiran}%</p>
          <span className="text-[11px] text-m3-onSurfaceVariant mt-0.5 block">Rata-rata presensi</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Nilai Tugas</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgTugas}</p>
          <span className="text-[11px] text-m3-onSurfaceVariant mt-0.5 block">Tugas Harian</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Nilai Ujian</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.avgUjian}</p>
          <span className="text-[11px] text-m3-onSurfaceVariant mt-0.5 block">PTS &amp; PAS</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Mumtaz (A)</span>
            <div className="p-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.mumtazCount}</p>
          <span className="text-[11px] text-m3-secondary font-semibold mt-0.5 block">Santri Berprestasi</span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* FILTER & PENCARIAN                                                    */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="rapot-sd-kelas" className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1.5">
              Kelas
            </label>
            <select
              id="rapot-sd-kelas"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-sm sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/30 focus-visible:border-m3-primary transition-colors cursor-pointer"
            >
              <option value="all">Semua Kelas</option>
              {KELAS_SD.filter((k) => k !== "Lainnya").map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="rapot-sd-semester" className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1.5">
              Semester
            </label>
            <select
              id="rapot-sd-semester"
              value={selectedSemester}
              onChange={(e) => {
                setHasManualPeriodOverride(true);
                setSelectedSemester(Number(e.target.value) as 1 | 2);
              }}
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-sm sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/30 focus-visible:border-m3-primary transition-colors cursor-pointer"
            >
              <option value={1}>1 (Ganjil)</option>
              <option value={2}>2 (Genap)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="rapot-sd-tahun" className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1.5">
              Tahun Ajaran
            </label>
            <select
              id="rapot-sd-tahun"
              value={academicYear}
              onChange={(e) => {
                setHasManualPeriodOverride(true);
                setAcademicYear(e.target.value);
              }}
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-sm sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/30 focus-visible:border-m3-primary transition-colors cursor-pointer"
            >
              <option value="2026/2027">2026/2027</option>
              <option value="2027/2028">2027/2028</option>
              <option value="2028/2029">2028/2029</option>
              <option value="2029/2030">2029/2030</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="rapot-sd-urutkan" className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1.5">
              Urutkan
            </label>
            <select
              id="rapot-sd-urutkan"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-sm sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/30 focus-visible:border-m3-primary transition-colors cursor-pointer"
            >
              <option value="grade_desc">Nilai Tertinggi</option>
              <option value="grade_asc">Nilai Terendah</option>
              <option value="name">Nama (A-Z)</option>
              <option value="att_asc">Kehadiran Rendah</option>
            </select>
          </div>

          <div className="col-span-2 lg:col-span-3">
            <label htmlFor="rapot-sd-search" className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1.5">
              Pencarian
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="rapot-sd-search"
                type="text"
                placeholder="Cari nama santri / NIS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[40px] pl-10 pr-4 py-2 text-sm sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/30 focus-visible:border-m3-primary transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TABEL DATA SANTRI SD                                                  */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-m3-outline flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-m3-onSurface">
              Daftar Nilai Rapot Santri SD
            </h3>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
              Menampilkan {filteredReports.length} santri terdaftar
            </p>
          </div>
          <div className="text-xs bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold px-3 py-1.5 rounded-xl border border-m3-outline">
            Kurikulum Terpadu SD Sahil
          </div>
        </div>

        {loading ? (
          <div className="p-16 text-center">
            <RefreshCw className="w-8 h-8 text-m3-primary animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-m3-onSurface">
              Memuat data santri dan nilai rapot SD...
            </p>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-16 text-center">
            <GraduationCap className="w-12 h-12 text-m3-onSurfaceVariant/50 mx-auto mb-3" />
            <h3 className="text-base font-bold text-m3-onSurface">
              Tidak ada data santri SD ditemukan
            </h3>
            <p className="text-xs text-m3-onSurfaceVariant mt-1 max-w-md mx-auto">
              Silakan periksa kembali filter kelas atau pastikan siswa di Manajemen User telah diatur dengan Kategori &quot;SD&quot; dan Kelas yang sesuai.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Card List (Zero Horizontal Scroll) */}
            <div className="lg:hidden divide-y divide-m3-outline">
              {filteredReports.map((report) => (
                <div key={report.student.id} className="p-4 space-y-3 hover:bg-m3-surfaceLow/60 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-mti-navy text-white font-bold flex items-center justify-center shrink-0 text-sm">
                        {report.student.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-m3-onSurface truncate">{report.student.name}</span>
                          {report.hasManualOverride && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                              Diedit Manual
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                          NIS: {resolveStudentNomorInduk(report.student, report.student.id.slice(0, 8))} &bull; {report.student.className}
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
                      className="flex-1 min-h-[44px] px-3 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Pratinjau &amp; Cetak
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditor(report)}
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
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-m3-outline bg-m3-surfaceLow text-[11px] font-semibold text-m3-onSurfaceVariant">
                  <th className="py-3.5 px-4 text-center w-12">Rank</th>
                  <th className="py-3.5 px-4">Santri</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4 text-center">Kehadiran</th>
                  <th className="py-3.5 px-4 text-center">Tugas</th>
                  <th className="py-3.5 px-4 text-center">Ujian</th>
                  <th className="py-3.5 px-4 text-center">Nilai Rapot</th>
                  <th className="py-3.5 px-4">Predikat</th>
                  <th className="py-3.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-m3-outline font-medium text-m3-onSurface">
                {filteredReports.map((report) => {
                  const isTopRank = report.ranking <= 3;
                  return (
                    <tr
                      key={report.student.id}
                      className="hover:bg-m3-surfaceLow transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center tabular-nums">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold ${
                            report.ranking === 1
                              ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-outline"
                              : report.ranking === 2
                              ? "bg-m3-surfaceLow text-m3-onSurface border border-m3-outline"
                              : report.ranking === 3
                              ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              : "text-m3-onSurfaceVariant"
                          }`}
                        >
                          {report.ranking}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-mti-navy text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {report.student.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-m3-onSurface leading-tight">
                                {report.student.name}
                              </p>
                              {report.hasManualOverride && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                  Diedit Manual
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                              NIS: {resolveStudentNomorInduk(report.student, report.student.id.slice(0, 8))}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                          {report.student.className}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center tabular-nums">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${
                            report.kehadiranScore >= 85
                              ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                              : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          }`}
                        >
                          {report.kehadiranScore}%
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center font-semibold text-m3-onSurfaceVariant tabular-nums">
                        {report.tugasAvg}
                      </td>

                      <td className="py-3.5 px-4 text-center font-semibold text-m3-onSurfaceVariant tabular-nums">
                        {report.ujianAvg}
                      </td>

                      <td className="py-3.5 px-4 text-center tabular-nums">
                        <span className="text-sm font-bold text-m3-primary">
                          {report.rataRataUmum}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div>
                          <span className="text-xs font-semibold text-m3-onSurface block">
                            {report.predicate}
                          </span>
                          <span className="text-[11px] font-semibold text-m3-secondary">
                            {report.predicateArabic}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditor(report)}
                            title="Edit Nilai & Rapot Manual"
                            aria-label={`Edit nilai rapot ${report.student.name}`}
                            className="min-w-[44px] min-h-[44px] p-2 rounded-xl bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-tertiary"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenPrint(report)}
                            title="Cetak Format Rapor Resmi A4"
                            aria-label={`Cetak rapor A4 ${report.student.name}`}
                            className="min-w-[44px] min-h-[44px] p-2 rounded-xl bg-mti-navy hover:bg-mti-navy/90 text-white transition-colors cursor-pointer shadow-m3-1 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-primary"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL DETAIL RAPOT SD                                                 */}
      {/* ===================================================================== */}
      {isDetailModalOpen && selectedStudentReport && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-3 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detail-sd-title"
          onClick={() => setIsDetailModalOpen(false)}
        >
          <div
            className="bg-m3-surface w-full max-w-4xl max-h-[92vh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-m3-outline flex items-center justify-between bg-m3-surfaceLow">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-mti-navy text-white">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="modal-detail-sd-title" className="font-bold text-m3-onSurface text-base">
                    Rincian Nilai Rapot SD - {selectedStudentReport.student.name}
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                    Kelas: {selectedStudentReport.student.className} • NIS: {resolveStudentNomorInduk(selectedStudentReport.student)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                aria-label="Tutup rincian nilai SD"
                className="min-w-[44px] min-h-[44px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outline/20 transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Macro stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                  <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Nilai Akhir</span>
                  <span className="text-2xl font-bold text-m3-primary tabular-nums">
                    {selectedStudentReport.rataRataUmum}
                  </span>
                  <span className="text-xs font-medium text-m3-onSurfaceVariant block mt-0.5">
                    {selectedStudentReport.predicate}
                  </span>
                </div>
                <div className="p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                  <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Ranking Kelas</span>
                  <span className="text-2xl font-bold text-m3-tertiary tabular-nums">
                    #{selectedStudentReport.ranking}
                  </span>
                  <span className="text-xs text-m3-onSurfaceVariant block mt-0.5 tabular-nums">dari {filteredReports.length} santri</span>
                </div>
                <div className="p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                  <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Kehadiran</span>
                  <span className="text-2xl font-bold text-m3-secondary tabular-nums">
                    {selectedStudentReport.kehadiranScore}%
                  </span>
                  <span className="text-xs text-m3-onSurfaceVariant block mt-0.5 tabular-nums">
                    {selectedStudentReport.attStats.sakit} Sakit • {selectedStudentReport.attStats.izin} Izin • {selectedStudentReport.attStats.alpa} Alpa
                  </span>
                </div>
                <div className="p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                  <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Rata Tugas / Ujian</span>
                  <span className="text-2xl font-bold text-m3-primary tabular-nums">
                    {selectedStudentReport.tugasAvg} / {selectedStudentReport.ujianAvg}
                  </span>
                  <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">Bobot proporsional</span>
                </div>
              </div>

              {/* Table of subjects */}
              <div>
                <h4 className="text-sm font-bold text-m3-onSurface mb-2 flex items-center gap-2">
                  <Award className="w-4 h-4 text-m3-tertiary" />
                  Kelompok A: Muatan Diniyyah &amp; Pembiasaan Islami
                </h4>
                <div className="rounded-2xl border border-m3-outline overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline">
                      <tr>
                        <th className="p-3 text-left">Mata Pelajaran</th>
                        <th className="p-3 text-center">Tugas</th>
                        <th className="p-3 text-center">Ujian</th>
                        <th className="p-3 text-center">Nilai Akhir</th>
                        <th className="p-3 text-left">Predikat &amp; Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-m3-outline">
                      {selectedStudentReport.grades
                        .filter((g) => g.group === "A")
                        .map((row, idx) => (
                          <tr key={idx} className="hover:bg-m3-surfaceLow">
                            <td className="p-3 font-semibold text-m3-onSurface">{row.subject}</td>
                            <td className="p-3 text-center text-m3-onSurfaceVariant tabular-nums">{row.tugasAvg}</td>
                            <td className="p-3 text-center text-m3-onSurfaceVariant tabular-nums">{row.ujianAvg}</td>
                            <td className="p-3 text-center font-bold text-m3-primary tabular-nums">{row.finalScore}</td>
                            <td className="p-3">
                              <span className="font-semibold text-m3-onSurface">{row.predicate}</span>
                              <p className="text-[11px] text-m3-onSurfaceVariant mt-0.5">{row.achievementNote}</p>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-m3-onSurface mb-2 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-m3-primary" />
                  Kelompok B: Muatan Pelajaran Umum (Kurikulum Diknas)
                </h4>
                <div className="rounded-2xl border border-m3-outline overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline">
                      <tr>
                        <th className="p-3 text-left">Mata Pelajaran</th>
                        <th className="p-3 text-center">Tugas</th>
                        <th className="p-3 text-center">Ujian</th>
                        <th className="p-3 text-center">Nilai Akhir</th>
                        <th className="p-3 text-left">Predikat &amp; Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-m3-outline">
                      {selectedStudentReport.grades
                        .filter((g) => g.group === "B")
                        .map((row, idx) => (
                          <tr key={idx} className="hover:bg-m3-surfaceLow">
                            <td className="p-3 font-semibold text-m3-onSurface">{row.subject}</td>
                            <td className="p-3 text-center text-m3-onSurfaceVariant tabular-nums">{row.tugasAvg}</td>
                            <td className="p-3 text-center text-m3-onSurfaceVariant tabular-nums">{row.ujianAvg}</td>
                            <td className="p-3 text-center font-bold text-m3-primary tabular-nums">{row.finalScore}</td>
                            <td className="p-3">
                              <span className="font-semibold text-m3-onSurface">{row.predicate}</span>
                              <p className="text-[11px] text-m3-onSurfaceVariant mt-0.5">{row.achievementNote}</p>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-m3-outline flex justify-end gap-2 bg-m3-surfaceLow">
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-m3-onSurface hover:bg-m3-outline/20 cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenEditor(selectedStudentReport);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                Edit Nilai
              </button>
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenPrint(selectedStudentReport);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-mti-navy hover:bg-mti-navy/90 text-white flex items-center gap-1.5 shadow-m3-1 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak Rapor A4
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL CETAK RAPOR RESMI A4 SD SAHIL                                   */}
      {/* ===================================================================== */}
      {isPrintModalOpen && selectedStudentReport && (
        <div
          className="fixed inset-0 z-[60] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 print:static print:inset-auto print:bg-white print:backdrop-blur-none print:p-0 print:block print:overflow-visible"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-print-sd-title"
          onClick={() => void handleClosePrintModal()}
        >
          <div
            className="bg-m3-surface print:bg-white w-full h-[100dvh] sm:h-auto sm:max-w-4xl sm:max-h-[96dvh] print:h-auto print:max-h-none rounded-none sm:rounded-2xl border-0 sm:border border-m3-outline print:border-none shadow-m3-3 print:shadow-none flex flex-col overflow-hidden print:block print:overflow-visible"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Toolbar Print Control */}
            <div className="shrink-0 px-3 py-2.5 sm:px-6 sm:py-3.5 border-b border-m3-outline bg-m3-surfaceLow text-m3-onSurface print:hidden space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-surface border border-m3-outline shadow-m3-1 flex items-center justify-center shrink-0">
                    <Printer className="w-4 h-4 text-m3-secondary" />
                  </div>
                  <div className="min-w-0">
                    <span id="modal-print-sd-title" className="font-semibold text-xs sm:text-sm block text-m3-onSurface truncate">
                      Pratinjau Cetak Rapor SD
                    </span>
                    <span className="text-[11px] text-m3-onSurfaceVariant block truncate">
                      {selectedStudentReport.student.name} ({selectedStudentReport.student.className})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClosePrintModal()}
                  aria-label="Tutup pratinjau cetak rapor SD"
                  className="sm:hidden min-w-[44px] min-h-[44px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface flex items-center justify-center cursor-pointer shrink-0"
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
                    handleOpenEditor(target);
                  }}
                  className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-m3-surface border border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-m3-secondary" />
                  <span>Edit Nilai</span>
                </button>
                <button
                  type="button"
                  onClick={handleDirectDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-m3-surface border border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow disabled:opacity-60 text-m3-onSurface rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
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
                  onClick={async () => {
                    if (printMetaDirty) await handleSavePrintMeta(true);
                    window.print();
                  }}
                  className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 sm:py-2 bg-mti-navy hover:opacity-90 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Cetak</span>
                  <span className="hidden sm:inline">(Ctrl+P)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleClosePrintModal()}
                  aria-label="Tutup pratinjau cetak rapor SD"
                  className="hidden sm:flex min-w-[40px] min-h-[40px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Area Scroll Gabungan: Pengaturan Opsional + Pratinjau A4 Penuh */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-m3-surfaceLow print:overflow-visible print:bg-white print:block">
              {showPrintSettings && (
                <div className="px-3 py-3 sm:px-6 bg-m3-surfaceLow border-b border-m3-outline grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs print:hidden">
              <div className={`sm:col-span-3 grid grid-cols-1 ${selectedSemester === 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-2.5`}>
                <div>
                  <label className="block text-[11px] font-semibold text-m3-onSurface mb-1">
                    Tempat &amp; Tanggal TTD
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={printDatePlace}
                      onChange={(e) => {
                        setPrintDatePlace(e.target.value);
                        setPrintMetaDirty(true);
                      }}
                      className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                    />
                    <input
                      type="date"
                      aria-label="Pilih tanggal TTD SD dari kalender"
                      title="Pilih tanggal TTD dari kalender"
                      onChange={(e) => {
                        const formatted = formatRapotDatePlaceFromISO(
                          e.target.value,
                          kopSettings?.sd?.city || "Semarang"
                        );
                        if (formatted) {
                          setPrintDatePlace(formatted);
                          setPrintMetaDirty(true);
                        }
                      }}
                      className="w-[40px] shrink-0 min-h-[38px] px-1 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-xs cursor-pointer"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-m3-onSurface mb-1">
                    Nama Wali Kelas
                  </label>
                  <input
                    type="text"
                    value={printWaliKelasName}
                    onChange={(e) => {
                      setPrintWaliKelasName(e.target.value);
                      setPrintMetaDirty(true);
                    }}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                  />
                </div>
                {selectedSemester === 2 && (
                  <div>
                    <label className="block text-[11px] font-semibold text-m3-onSurface mb-1">
                      Nama Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      value={printKepsekName}
                      onChange={(e) => {
                        setPrintKepsekName(e.target.value);
                        setPrintMetaDirty(true);
                      }}
                      className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                    />
                  </div>
                )}
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-m3-onSurface mb-1">
                  Catatan Wali Kelas
                </label>
                <input
                  type="text"
                  value={printCatatanWali}
                  onChange={(e) => {
                    setPrintCatatanWali(e.target.value);
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-m3-outline/60">
                <span className={`text-xs font-medium ${printMetaDirty ? "text-m3-tertiary font-semibold" : "text-m3-onSurfaceVariant"}`}>
                  {savingPrintMeta
                    ? "Menyimpan otomatis ke Firebase..."
                    : printMetaDirty
                      ? "Menunggu simpan otomatis ke Firebase..."
                      : selectedStudentReport.hasManualOverride
                        ? "Pengaturan cetak tersimpan di database Firebase."
                        : "Perubahan TTD, catatan & tampilan kehadiran otomatis tersimpan ke Firebase."}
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

              <div className="sm:col-span-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurface cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showAttendanceInPrint}
                    onChange={(e) => {
                      setShowAttendanceInPrint(e.target.checked);
                      setPrintMetaDirty(true);
                    }}
                    className="w-4 h-4 rounded border-m3-outline text-m3-secondary focus:ring-m3-secondary cursor-pointer"
                  />
                  <span>Tampilkan Rekap Kehadiran (Presensi) di Cetak/PDF</span>
                  <span className="text-[11px] text-m3-onSurfaceVariant hidden sm:inline">
                    (Matikan jika ingin bagian E Catatan Wali Kelas tampil penuh 1 kolom)
                  </span>
                </label>
              </div>
            </div>
              )}

            {/* Printable A4 Document Sheet */}
            <div className="p-2 sm:p-6 flex justify-center print:p-0 print:bg-white print:block">
              <ResponsiveA4Preview disableScale={isDownloadingPDF}>
                <div id="printable-rapot-container" className="w-full max-w-[210mm] mx-auto print:w-full">
                {(() => {
                  const groupARows = selectedStudentReport.grades.filter((g) => g.group === "A");
                  const groupBRows = selectedStudentReport.grades.filter((g) => g.group === "B");
                  const isDenseSD = selectedStudentReport.grades.length >= 11;
                  const cellPad = isDenseSD ? "px-2 pt-[3px] pb-[7px]" : "px-2.5 pt-2 pb-3";
                  const tableText = isDenseSD ? "text-[10px] leading-[1.3]" : "text-[11px] leading-[1.45]";
                  const sdKop = resolveRapotKopUnit(kopSettings, "sd");
                  const habituationRows = resolveSDHabituationRows(
                    selectedStudentReport.override?.habituationRows
                  );
                  const semLabel = selectedSemester === 1 ? "Ganjil (1)" : "Genap (2)";
                  const studentNis = resolveStudentNomorInduk(selectedStudentReport.student);

                  return (
                    <div id="rapot-sd-print-sheet" className="space-y-6 print:space-y-0">
                      {/* ===================================================== */}
                      {/* HALAMAN 1: KOP, IDENTITAS & CAPAIAN NILAI MATA PELAJARAN */}
                      {/* ===================================================== */}
                      <div
                        id="rapot-sd-page-1"
                        className="w-full max-w-[210mm] min-h-[1116px] mx-auto box-border bg-white text-slate-900 shadow-md rounded-xl pt-[5mm] px-[10mm] pb-[3mm] flex flex-col justify-between leading-snug print:shadow-none print:rounded-none print:pt-[1mm] print:px-[10mm] print:pb-[1mm] print:min-h-0 print:m-0 print:w-full"
                        style={{ pageBreakAfter: "always", breakAfter: "page" }}
                      >
                        <div className="space-y-2">
                          {/* Kop Surat Resmi */}
                          <RapotKopHeader
                            kop={sdKop}
                            periodLine={`Tahun Ajaran ${academicYear} • Semester ${semLabel}`}
                            bannerImageSrc="/images/kop-rapot-sd.png?v=2"
                            compact={isDenseSD}
                            insetBanner={true}
                          />

                          {/* Identitas Santri */}
                          <div className="grid grid-cols-2 gap-x-6 gap-y-1 px-3.5 pt-1.5 pb-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] leading-normal">
                            <div className="flex">
                              <span className="w-28 text-slate-500 font-medium">Nama Santri</span>
                              <span className="font-bold text-slate-900">: {selectedStudentReport.student.name}</span>
                            </div>
                            <div className="flex">
                              <span className="w-24 text-slate-500 font-medium">Kelas</span>
                              <span className="font-bold text-slate-900">: {formatSDClassNumber(selectedStudentReport.student.className)}</span>
                            </div>
                            <div className="flex">
                              <span className="w-28 text-slate-500 font-medium">Nomor Induk</span>
                              <span className="font-bold text-slate-900">: {studentNis}</span>
                            </div>
                            <div className="flex">
                              <span className="w-24 text-slate-500 font-medium">Semester</span>
                              <span className="font-bold text-slate-900">: {semLabel}</span>
                            </div>
                          </div>

                          {/* Tabel Capaian Hasil Belajar */}
                          <div className="space-y-2">
                            {groupARows.length > 0 && (
                              <div>
                                <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800 mb-1.5 leading-normal">
                                  A. Muatan Kurikulum Diniyyah
                                </h4>
                                <table className={`w-full table-fixed border-collapse border border-slate-300 text-left ${tableText}`}>
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                                      <th className={`border border-slate-300 ${cellPad} align-middle text-center w-8`}>No</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle w-[25%]`}>Mata Pelajaran</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle text-center w-11`}>Nilai</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle text-center w-24`}>Predikat</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle`}>Capaian Kompetensi</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {groupARows.map((row, idx) => (
                                      <tr key={`${row.subject}_${idx}`} className="border-b border-slate-300">
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-center font-medium`}>{idx + 1}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle font-bold break-words`}>{row.subject}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-center font-black tabular-nums`}>{row.finalScore}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-center font-semibold break-words`}>{row.predicate}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-[9.5px] ${isDenseSD ? "leading-[1.3]" : "leading-[1.4]"} text-slate-600 break-words`}>
                                          {row.achievementNote}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {groupBRows.length > 0 && (
                              <div>
                                <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800 mb-1.5 leading-normal">
                                  {groupARows.length > 0 ? "B." : "A."} Muatan Kurikulum Nasional
                                </h4>
                                <table className={`w-full table-fixed border-collapse border border-slate-300 text-left ${tableText}`}>
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                                      <th className={`border border-slate-300 ${cellPad} align-middle text-center w-8`}>No</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle w-[25%]`}>Mata Pelajaran</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle text-center w-11`}>Nilai</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle text-center w-24`}>Predikat</th>
                                      <th className={`border border-slate-300 ${cellPad} align-middle`}>Capaian Kompetensi</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {groupBRows.map((row, idx) => (
                                      <tr key={`${row.subject}_${idx}`} className="border-b border-slate-300">
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-center font-medium`}>{idx + 1}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle font-bold break-words`}>{row.subject}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-center font-black tabular-nums`}>{row.finalScore}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-center font-semibold break-words`}>{row.predicate}</td>
                                        <td className={`border border-slate-300 ${cellPad} align-middle text-[9.5px] ${isDenseSD ? "leading-[1.3]" : "leading-[1.4]"} text-slate-600 break-words`}>
                                          {row.achievementNote}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Ringkasan Rata-Rata Nilai Akhir (Table layout agar vertikal & horizontal presisi di browser maupun PDF html2canvas) */}
                        <div className="flex-1 flex items-center justify-center py-2">
                          <div className="w-full rounded-xl bg-slate-50 border border-slate-300 px-5 pt-2 pb-3">
                            <table className="mx-auto border-collapse">
                              <tbody>
                                <tr>
                                  <td className="align-middle pr-4 text-[17px] font-bold text-slate-800 leading-snug whitespace-nowrap">
                                    Rata-rata Nilai Akhir:
                                  </td>
                                  <td className="align-middle text-center">
                                    <table className="mx-auto border-separate border-spacing-0">
                                      <tbody>
                                        <tr>
                                          <td className="min-w-[64px] px-4 pt-1.5 pb-2.5 rounded-lg bg-white border-2 border-slate-800 text-center align-middle text-[22px] font-black text-slate-950 tabular-nums leading-snug">
                                            {selectedStudentReport.rataRataUmum}
                                          </td>
                                        </tr>
                                      </tbody>
                                    </table>
                                  </td>
                                  <td className="align-middle pl-4 text-[17px] font-bold text-slate-800 leading-snug whitespace-nowrap">
                                    ({selectedStudentReport.predicate})
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Footer Halaman 1 */}
                        <div className="pt-2 pb-0 border-t border-slate-200 flex items-center justify-between text-[10.5px] text-slate-500">
                          <span>{sdKop.schoolName || "SD Islam Sahabat Ilmu"}</span>
                          <span>Halaman 1 dari 2 • Capaian Nilai Akademik</span>
                        </div>
                      </div>

                      {/* ===================================================== */}
                      {/* HALAMAN 2: KEHADIRAN, CATATAN, SKALA PREDIKAT & TTD    */}
                      {/* ===================================================== */}
                      <div
                        id="rapot-sd-page-2"
                        className="w-full max-w-[210mm] min-h-[1116px] mx-auto box-border bg-white text-slate-900 shadow-md rounded-xl pt-[5mm] px-[10mm] pb-[3mm] flex flex-col justify-between leading-snug print:shadow-none print:rounded-none print:pt-[1mm] print:px-[10mm] print:pb-[1mm] print:min-h-0 print:m-0 print:w-full"
                      >
                        <div className="space-y-4">
                          {/* Header Ringkas Konteks Santri di Halaman 2 */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-slate-800 text-[11px] leading-normal">
                            <div>
                              <p className="font-black uppercase tracking-wide text-slate-900 text-xs">
                                Laporan Hasil Belajar Peserta Didik
                              </p>
                              <p className="text-slate-600">
                                {selectedStudentReport.student.name} ({studentNis}) • Kelas {formatSDClassNumber(selectedStudentReport.student.className)}
                              </p>
                            </div>
                            <div className="text-right text-slate-600">
                              <p className="font-semibold text-slate-800">Tahun Ajaran {academicYear}</p>
                              <p>Semester {semLabel}</p>
                            </div>
                          </div>

                          {/* C. Perkembangan Pembiasaan dan Adab */}
                          <div className="space-y-2 print-avoid-break">
                            <h5 className="font-black text-xs uppercase tracking-wide text-slate-800">
                              C. Perkembangan Pembiasaan dan Adab
                            </h5>
                            <table className="w-full table-fixed border-collapse border border-slate-300 text-left text-[10.5px] leading-[1.4]">
                              <thead>
                                <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                                  <th className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle text-center w-8">No</th>
                                  <th className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle w-[25%]">Aspek Pembiasaan &amp; Adab</th>
                                  <th className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle text-center w-[22%]">Capaian</th>
                                  <th className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle">Keterangan</th>
                                </tr>
                              </thead>
                              <tbody>
                                {habituationRows.map((row, idx) => (
                                  <tr key={`${row.aspect}_${idx}`} className="border-b border-slate-300">
                                    <td className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle text-center font-medium">{idx + 1}</td>
                                    <td className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle font-semibold text-slate-900 break-words">{row.aspect}</td>
                                    <td className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle text-center font-bold text-slate-800 break-words">{row.rating}</td>
                                    <td className="border border-slate-300 px-2.5 pt-2 pb-3 align-middle text-[10px] leading-[1.45] text-slate-600 break-words">
                                      {row.note?.trim() && row.note.trim() !== "-"
                                        ? row.note
                                        : getSDHabituationAutoNote(row.aspect, row.rating)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* D. Rekap Kehadiran & E. Catatan Wali Kelas */}
                          <div className={`grid ${showAttendanceInPrint ? "grid-cols-2" : "grid-cols-1"} gap-4 print-avoid-break`}>
                            {showAttendanceInPrint && (
                              <div className="border border-slate-300 p-4 rounded-xl space-y-2 bg-slate-50/50">
                                <h5 className="font-black text-xs uppercase tracking-wide text-slate-800 border-b border-slate-200 pb-2">
                                  D. Rekap Kehadiran
                                </h5>
                                <div className="flex justify-between text-xs pt-1 pb-1.5 leading-normal">
                                  <span className="text-slate-600">Sakit</span>
                                  <span className="font-bold tabular-nums">{selectedStudentReport.attStats.sakit} hari</span>
                                </div>
                                <div className="flex justify-between text-xs pt-1 pb-1.5 leading-normal">
                                  <span className="text-slate-600">Izin</span>
                                  <span className="font-bold tabular-nums">{selectedStudentReport.attStats.izin} hari</span>
                                </div>
                                <div className="flex justify-between text-xs pt-1 pb-1.5 leading-normal">
                                  <span className="text-slate-600">Tanpa Keterangan (Alpa)</span>
                                  <span className="font-bold tabular-nums">{selectedStudentReport.attStats.alpa} hari</span>
                                </div>
                              </div>
                            )}

                            <div className="border border-slate-300 p-4 rounded-xl bg-slate-50/50">
                              <h5 className="font-black text-xs uppercase tracking-wide text-slate-800 border-b border-slate-200 pb-2">
                                E. Catatan Wali Kelas dan Perkembangan Karakter
                              </h5>
                              <p className="text-xs text-slate-700 italic mt-3 leading-relaxed">
                                &quot;{printCatatanWali}&quot;
                              </p>
                            </div>
                          </div>

                          {/* F. Catatan Orangtua/Wali */}
                          <div className="border border-slate-300 rounded-xl p-4 space-y-3 print-avoid-break">
                            <h5 className="font-black text-xs uppercase tracking-wide text-slate-800 border-b border-slate-200 pb-2">
                              F. Catatan Orangtua/Wali
                            </h5>
                            <div className="border-b border-dotted border-slate-400 h-5" />
                            <div className="border-b border-dotted border-slate-400 h-5" />
                            <div className="border-b border-dotted border-slate-400 h-5" />
                          </div>
                        </div>

                        {/* Kolom Tanda Tangan & Footer Halaman 2 */}
                        <div className="space-y-4 pt-4 print-avoid-break">
                          <div className={`grid ${selectedSemester === 2 ? "grid-cols-3" : "grid-cols-2"} text-center text-xs gap-4`}>
                            <div>
                              <p className="text-slate-600 mb-16">Mengetahui,<br />Orang Tua / Wali Murid</p>
                              <p className="font-bold underline text-slate-900">( ............................................ )</p>
                            </div>

                            {selectedSemester === 2 && (
                              <div>
                                <p className="text-slate-600 mb-16">Mengetahui,<br />{sdKop.principalTitle || "Kepala Sekolah SD Sahil"}</p>
                                <p className="font-bold underline text-slate-900">({resolveSDKepsekName(printKepsekName || sdKop.principalName)})</p>
                              </div>
                            )}

                            <div>
                              <p className="text-slate-600 mb-16">{printDatePlace}<br />Guru / Wali Kelas</p>
                              <p className="font-bold underline text-slate-900">({resolveSDWaliKelasName(printWaliKelasName)})</p>
                            </div>
                          </div>

                          <div className="pt-2 pb-0 border-t border-slate-200 flex items-center justify-between text-[10.5px] text-slate-500">
                            <span>{sdKop.schoolName || "SD Islam Sahabat Ilmu"}</span>
                            <span>Halaman 2 dari 2 • Kehadiran, Catatan &amp; Pengesahan</span>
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
          </div>
        </div>
      )}

      {/* Modal Edit Manual Nilai & Rapot SD */}
      <SDReportEditorModal
        isOpen={isEditorModalOpen}
        data={editorInitialData}
        predicateScale={predicateScale}
        onClose={() => setIsEditorModalOpen(false)}
        onSaved={() => fetchOverrides(academicYear, selectedSemester)}
      />

      <SDPredicateScaleModal
        isOpen={isPredicateScaleModalOpen}
        initialScale={predicateScale}
        onClose={() => setIsPredicateScaleModalOpen(false)}
        onSaved={(updated) => setPredicateScale(updated)}
      />

      <RapotKopEditorModal
        isOpen={isKopModalOpen}
        initialSettings={kopSettings}
        defaultUnit="sd"
        onClose={() => setIsKopModalOpen(false)}
        onSaved={(updated) => {
          setKopSettings(updated);
          setPrintDatePlace(
            resolveRapotDatePlace("", updated.sd.city || "Semarang", updated.sd.signatureDate)
          );
        }}
      />
    </div>
  );
}
