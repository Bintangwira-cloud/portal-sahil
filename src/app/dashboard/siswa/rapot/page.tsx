"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, where, limit } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { FileText, Award, CheckCircle, Clock, BookOpen, FileArchive, ShieldCheck, ScrollText } from "lucide-react";
import { Assignment, StudentAnswer, SDReportOverride, DiniyahReportOverride } from "@/types";
import { getEquivalentClasses, normalizeClassName, isMapelUmum, parseSubjectAndBook } from "@/lib/constants";
import {
  calculateAttendancePercentage,
  aggregateStudentAttendanceByDate,
  isUjianAssignment,
  extractAnswerScore,
  matchesStudentTargetClass,
  findBestStudentAnswer,
  ScheduleDocLike,
  isSmaStudent,
  isMtiReportStudent,
  isTahfidzOrMutunSubject,
  DEFAULT_MTI_DIRECTOR_NAME,
  getDiniyahCanonicalSubjectKey,
  extractScheduledDiniyahSubjectsForClass
} from "@/lib/utils/rapot";
import { getStudentManualReportAction } from "@/app/actions/rapot-actions";
import { getCachedReferenceDataAction } from "@/app/actions/cached-data-actions";
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import TKStudentReportView from "@/components/TKStudentReportView";
import SDStudentReportView from "@/components/SDStudentReportView";

interface ReportItem {
  id: string;
  quizTitle: string;
  subjectKey?: string;
  category: string;
  teacherName: string;
  timestamp: number;
  score: number;
  predicate: string;
}

interface RapotArchiveMapelStat {
  mapel: string;
  bookName?: string;
  finalScore: number;
  predicate: string;
}

interface RapotArchiveRecord {
  id: string;
  studentId: string;
  studentName: string;
  nis?: string;
  className: string;
  semesterName: string;
  program?: string;
  semesterLabel?: string;
  academicYear?: string;
  mapelStats: RapotArchiveMapelStat[];
  totalScore?: number;
  totalPredicate?: string;
  attendance?: {
    izin?: number;
    sakit?: number;
    alpha?: number;
    terlambat?: number;
  };
  notes?: {
    adab?: string;
    kedisiplinan?: string;
  };
  quote?: string;
  pembinaName?: string;
  mudirName?: string;
  reportDate?: string;
  sourceDocument?: string;
  createdAt: number;
}

const getPredicate = (score: number) => {
  if (score >= 97) return "Mumtaz Murtafi' (ممتاز مرتفع)";
  if (score >= 90) return "Mumtaz (ممتاز)";
  if (score >= 80) return "Jayyid Jiddan (جيد جدا)";
  if (score >= 70) return "Jayyid (جيد)";
  if (score >= 60) return "Maqbul (مقبول)";
  return "Rasib (راسب)";
};

export default function RapotNilaiSiswa() {
  const { user } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [sdReports, setSdReports] = useState<SDReportOverride[]>([]);
  const [sdLiveAttStats, setSdLiveAttStats] = useState({ hadir: 0, terlambat: 0, sakit: 0, izin: 0, alpa: 0 });
  const [diniyahOverride, setDiniyahOverride] = useState<DiniyahReportOverride | null>(null);
  
  // Summary States
  const [attendanceScore, setAttendanceScore] = useState(100);
  const [tapScore, setTapScore] = useState(100);
  const [ujianScore, setUjianScore] = useState(100);
  
  const [attStats, setAttStats] = useState({ hadir: 0, terlambat: 0, excused: 0, total: 0 });
  const [tapStats, setTapStats] = useState({ done: 0, total: 0 });
  const [ujianStats, setUjianStats] = useState({ done: 0, total: 0 });
  const [mapelStats, setMapelStats] = useState<{ mapel: string; canonicalKey: string; tapAvg: number; ujianAvg: number; finalScore: number; predicate: string; tapDone: number; tapTotal: number; ujianDone: number; ujianTotal: number; hasGrade: boolean; kehadiranScore?: number; adabScore?: number; source?: "guru_mapel" | "admin_override" }[]>([]);

  // Archives State
  const [archives, setArchives] = useState<RapotArchiveRecord[]>([]);
  const [selectedArchive, setSelectedArchive] = useState<string>("aktif");
  const [selectedMapel, setSelectedMapel] = useState<string>("Semua");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      const db = getDb();
      if (!db) return;
      
      setLoading(true);
      try {
        const isTK = user.category === "TK" || (user.className && user.className.toUpperCase().includes("TK"));
        if (isTK) {
          setLoading(false);
          return;
        }

        const isSD = user.category === "SD" || (user.className && user.className.toUpperCase().includes("SD"));

        // 1. Calculate Attendance (Query ONLY this student's attendance & leaves)
        const [attSnap, leaveSnap, manualRes] = await Promise.all([
          getDocs(query(collection(db, "attendance"), where("studentId", "==", user.id))),
          getDocs(query(collection(db, "leave_requests"), where("studentId", "==", user.id))),
          getStudentManualReportAction(user.id, isSD ? "SD" : "DINIYAH").catch(() => ({
            success: false,
            sdReports: undefined,
            diniyahReport: undefined,
          })),
        ]);

        const myAtt = attSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const leaves = leaveSnap.docs.map(d => d.data()).filter(l => l.status === "approved" || l.status === "disetujui");

        const attSummary = aggregateStudentAttendanceByDate(myAtt, leaves);
        let hadirCount = attSummary.hadir;
        let terlambatCount = attSummary.terlambat;
        let sakitCount = attSummary.sakit;
        let izinCount = attSummary.izin;
        let alpaCount = attSummary.alpa;

        if (isSD) {
          setSdLiveAttStats({
            hadir: hadirCount,
            terlambat: terlambatCount,
            sakit: sakitCount,
            izin: izinCount,
            alpa: alpaCount,
          });
          if (manualRes.success && manualRes.sdReports) {
            setSdReports(manualRes.sdReports);
          } else {
            setSdReports([]);
          }
          setLoading(false);
          return;
        }

        const ovDiniyah = manualRes.success ? (manualRes.diniyahReport || null) : null;
        setDiniyahOverride(ovDiniyah);

        const canonicalClass = normalizeClassName(user.className || "SMA Kelas 1");
        const equivalents = getEquivalentClasses(user.className || "SMA Kelas 1");

        let excusedCount = sakitCount + izinCount;
        let finalAttScore = 100;
        let totalAttCount = hadirCount + terlambatCount + excusedCount + alpaCount;

        if (ovDiniyah?.attendanceOverride?.enabled) {
          hadirCount = ovDiniyah.attendanceOverride.hadir;
          terlambatCount = ovDiniyah.attendanceOverride.terlambat;
          excusedCount = ovDiniyah.attendanceOverride.sakit + ovDiniyah.attendanceOverride.izin;
          alpaCount = ovDiniyah.attendanceOverride.alpa;
          totalAttCount = hadirCount + terlambatCount + excusedCount + alpaCount;
          finalAttScore = calculateAttendancePercentage(ovDiniyah.attendanceOverride);
        } else {
          const nonAlpaAtt = hadirCount + terlambatCount + excusedCount;
          finalAttScore = totalAttCount > 0
            ? Math.min(100, Math.round(((hadirCount + (terlambatCount * 0.8) + excusedCount) / (nonAlpaAtt + alpaCount)) * 100))
            : 100;
        }

        setAttendanceScore(finalAttScore);
        setAttStats({ hadir: hadirCount, terlambat: terlambatCount, excused: excusedCount, total: totalAttCount });

        // 2. Fetch Assignments, Student Answers, & Class Schedules (Hanya Mapel Diniyah)
        const [aSnap, ansSnap, schedRes] = await Promise.all([
          getDocs(query(collection(db, "assignments"), limit(300))),
          getDocs(query(collection(db, "student_answers"), where("studentId", "==", user.id))),
          getCachedReferenceDataAction(["schedules"]).catch(() => ({
            success: false as const,
            data: { schedules: [] as Record<string, unknown>[] },
          })),
        ]);
        const schedules = (
          schedRes.success && schedRes.data?.schedules ? schedRes.data.schedules : []
        ) as ScheduleDocLike[];
        const isMtiStudent = isMtiReportStudent(user);
        const answers = ansSnap.docs.map(d => ({ id: d.id, ...d.data() } as StudentAnswer));
        const rawAssignments = aSnap.docs.map(d => ({ id: d.id, ...d.data() } as Assignment));
        const assignments = rawAssignments.filter(a => {
          const rawSubj = a.subject || a.quizTitle || "";
          if (isMapelUmum(rawSubj)) return false;
          if (isMtiStudent && isTahfidzOrMutunSubject(rawSubj)) return false;
          if (matchesStudentTargetClass(a, equivalents, canonicalClass, user.category)) return true;
          return answers.some(
            ans =>
              ans.assignmentId === a.id ||
              (a.quizId && (ans.quizId === a.quizId || ans.assignmentId === a.quizId))
          );
        });

        const tapAssignments = assignments.filter(a => !isUjianAssignment(a));
        const ujianAssignments = assignments.filter(a => isUjianAssignment(a));
        
        let tapSum = 0;
        let tapDoneCount = 0;
        tapAssignments.forEach(a => {
          const ans = findBestStudentAnswer(answers, a);
          const sc = extractAnswerScore(ans);
          if (ans && sc !== null) {
            tapSum += sc;
            tapDoneCount++;
          }
        });
        const finalTapScore = tapAssignments.length > 0 ? Math.round(tapSum / tapAssignments.length) : 100;
        setTapScore(finalTapScore);
        setTapStats({ done: tapDoneCount, total: tapAssignments.length });

        let ujianSum = 0;
        let ujianDoneCount = 0;
        ujianAssignments.forEach(a => {
          const ans = findBestStudentAnswer(answers, a);
          const sc = extractAnswerScore(ans);
          if (ans && sc !== null) {
            ujianSum += sc;
            ujianDoneCount++;
          }
        });
        const finalUjianScore = ujianAssignments.length > 0 ? Math.round(ujianSum / ujianAssignments.length) : 100;
        setUjianScore(finalUjianScore);
        setUjianStats({ done: ujianDoneCount, total: ujianAssignments.length });

        // 4. Build Report List
        const reportList: ReportItem[] = [];
        answers.forEach(ans => {
          const assignment = assignments.find(a => a.id === ans.assignmentId || (ans.quizId && a.quizId === ans.quizId) || (ans.assignmentId && a.quizId && a.quizId === ans.assignmentId));
          const sc = extractAnswerScore(ans);
          if (assignment && sc !== null) {
            reportList.push({
              id: ans.id!,
              quizTitle: assignment.quizTitle,
              subjectKey: getDiniyahCanonicalSubjectKey(assignment.subject || assignment.quizTitle || ""),
              category: assignment.category || "Tugas Akhir Pekan",
              teacherName: assignment.teacherName,
              timestamp: ans.submittedAt || ans.timestamp || Date.now(),
              score: sc,
              predicate: getPredicate(sc)
            });
          }
        });
        reportList.sort((a, b) => b.timestamp - a.timestamp);
        setReports(reportList);

        // 5. Build Mapel Breakdown (seeded from class schedules for SMA, merged with assignments)
        const subjectMap = new Map<
          string,
          { displaySubject: string; tap: Assignment[]; ujian: Assignment[] }
        >();

        if (isSmaStudent(user)) {
          const scheduledSubjects = extractScheduledDiniyahSubjectsForClass(
            schedules,
            user.className || "SMA Kelas 1",
            user.category
          );
          scheduledSubjects.forEach((schedSubject) => {
            const canonicalKey = getDiniyahCanonicalSubjectKey(schedSubject);
            if (!subjectMap.has(canonicalKey)) {
              subjectMap.set(canonicalKey, {
                displaySubject: schedSubject,
                tap: [],
                ujian: [],
              });
            }
          });
        }

        assignments.forEach((a) => {
          const rawSubject = (a.subject || a.quizTitle || "").trim();
          if (!rawSubject) return;
          const canonicalKey = getDiniyahCanonicalSubjectKey(rawSubject);
          if (!subjectMap.has(canonicalKey)) {
            subjectMap.set(canonicalKey, {
              displaySubject: rawSubject,
              tap: [],
              ujian: [],
            });
          }
          if (isUjianAssignment(a)) {
            subjectMap.get(canonicalKey)!.ujian.push(a);
          } else {
            subjectMap.get(canonicalKey)!.tap.push(a);
          }
        });

        const mapelBreakdown = Array.from(subjectMap.entries()).map(([canonicalKey, group]) => {
          const { displaySubject, tap: mTap, ujian: mUjian } = group;
          const { lessonName, bookName } = parseSubjectAndBook(displaySubject);
          const mapel = bookName && bookName !== lessonName ? `${lessonName} (${bookName})` : lessonName;

          if (mTap.length === 0 && mUjian.length === 0) {
            return {
              mapel,
              canonicalKey,
              tapAvg: 0,
              ujianAvg: 0,
              finalScore: 0,
              predicate: "Belum Dinilai",
              tapDone: 0,
              tapTotal: 0,
              ujianDone: 0,
              ujianTotal: 0,
              hasGrade: false,
            };
          }

          let mTapSum = 0;
          let mTapCount = 0;
          mTap.forEach(a => {
            const ans = findBestStudentAnswer(answers, a);
            const sc = extractAnswerScore(ans);
            if (ans && sc !== null) { mTapSum += sc; mTapCount++; }
          });
          const mTapAvg = mTap.length > 0 ? (mTapCount > 0 ? Math.round(mTapSum / mTap.length) : 0) : 100;

          let mUjianSum = 0;
          let mUjianCount = 0;
          mUjian.forEach(a => {
            const ans = findBestStudentAnswer(answers, a);
            const sc = extractAnswerScore(ans);
            if (ans && sc !== null) { mUjianSum += sc; mUjianCount++; }
          });
          const mUjianAvg = mUjian.length > 0 ? (mUjianCount > 0 ? Math.round(mUjianSum / mUjian.length) : 0) : 100;

          let finalSubjectScore = 0;
          if (mTap.length > 0 && mUjian.length > 0) {
             finalSubjectScore = Math.round((mTapAvg * 0.33) + (mUjianAvg * 0.67));
          } else if (mTap.length > 0) {
             finalSubjectScore = mTapAvg;
          } else if (mUjian.length > 0) {
             finalSubjectScore = mUjianAvg;
          } else {
             finalSubjectScore = 100;
          }

          return { 
            mapel,
            canonicalKey,
            tapAvg: mTapAvg, 
            ujianAvg: mUjianAvg, 
            finalScore: finalSubjectScore,
            predicate: getPredicate(finalSubjectScore),
            tapDone: mTapCount,
            tapTotal: mTap.length,
            ujianDone: mUjianCount,
            ujianTotal: mUjian.length,
            hasGrade: true,
          };
        });

        const validMapels = mapelBreakdown
          .filter((m) => m.mapel)
          .sort((a, b) => a.mapel.localeCompare(b.mapel));

        if (ovDiniyah && Array.isArray(ovDiniyah.grades) && ovDiniyah.grades.length > 0) {
          const hiddenSet = new Set(
            (ovDiniyah.hiddenSubjectKeys || []).map((k) => getDiniyahCanonicalSubjectKey(k))
          );
          const seenCanonicals = new Set<string>();

          const visibleOvGrades = isMtiStudent
            ? ovDiniyah.grades.filter((g) => !isTahfidzOrMutunSubject(g.subjectKey || g.lessonName))
            : ovDiniyah.grades;

          const ovMapels = visibleOvGrades.map((g) => {
            const canonicalKey = getDiniyahCanonicalSubjectKey(g.subjectKey || g.lessonName);
            seenCanonicals.add(canonicalKey);
            const matched = validMapels.find(
              (m) =>
                m.canonicalKey === canonicalKey ||
                m.mapel === g.subjectKey ||
                m.mapel === g.lessonName
            );
            const label =
              g.bookName && g.bookName !== g.lessonName
                ? `${g.lessonName} (${g.bookName})`
                : g.lessonName;

            if (g.isManualScore === false && matched) {
              return {
                mapel: label,
                canonicalKey,
                tapAvg: matched.tapAvg,
                ujianAvg: matched.ujianAvg,
                finalScore: matched.finalScore,
                predicate: matched.predicate,
                tapDone: matched.tapDone,
                tapTotal: matched.tapTotal,
                ujianDone: matched.ujianDone,
                ujianTotal: matched.ujianTotal,
                hasGrade: matched.hasGrade,
              };
            }

            const numericScore = Number(g.score || 0);
            const hasGrade = numericScore > 0;
            const tapAvgVal = typeof g.tugasAvg === "number" ? g.tugasAvg : matched?.tapAvg ?? numericScore;
            const ujianAvgVal = typeof g.ujianAvg === "number" ? g.ujianAvg : matched?.ujianAvg ?? numericScore;
            return {
              mapel: label,
              canonicalKey,
              tapAvg: hasGrade ? tapAvgVal : 0,
              ujianAvg: hasGrade ? ujianAvgVal : 0,
              finalScore: numericScore,
              predicate: hasGrade ? getPredicate(numericScore) : "Belum Dinilai",
              tapDone: matched?.tapDone ?? (hasGrade ? 1 : 0),
              tapTotal: matched?.tapTotal ?? (hasGrade ? 1 : 0),
              ujianDone: matched?.ujianDone ?? (hasGrade ? 1 : 0),
              ujianTotal: matched?.ujianTotal ?? (hasGrade ? 1 : 0),
              hasGrade,
              ...(typeof g.kehadiranScore === "number" ? { kehadiranScore: g.kehadiranScore } : {}),
              ...(typeof g.adabScore === "number" ? { adabScore: g.adabScore } : {}),
              ...(g.source ? { source: g.source } : {}),
            };
          });

          validMapels.forEach((m) => {
            if (!seenCanonicals.has(m.canonicalKey) && !hiddenSet.has(m.canonicalKey)) {
              ovMapels.push(m);
            }
          });

          ovMapels.sort((a, b) => a.mapel.localeCompare(b.mapel));
          setMapelStats(ovMapels);
          const gradedOvMapels = ovMapels.filter((m) => m.hasGrade);
          setTapScore(
            gradedOvMapels.length > 0
              ? Math.round(gradedOvMapels.reduce((acc, m) => acc + m.tapAvg, 0) / gradedOvMapels.length)
              : 0
          );
          setUjianScore(
            gradedOvMapels.length > 0
              ? Math.round(gradedOvMapels.reduce((acc, m) => acc + m.ujianAvg, 0) / gradedOvMapels.length)
              : 0
          );
        } else {
          setMapelStats(validMapels);
        }

        // 6. Fetch Rapot Archives
        const arcSnap = await getDocs(query(collection(db, "rapot_archives"), where("studentId", "==", user.id)));
        setArchives(
          arcSnap.docs
            .map(d => ({ id: d.id, ...(d.data() as Omit<RapotArchiveRecord, "id">) }))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        );

      } catch (error) {
        console.error("Error fetching report:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return <div className="p-4 text-red-500">Akses ditolak.</div>;

  const isTK = user.category === "TK" || (user.className && user.className.toUpperCase().includes("TK"));
  if (isTK) {
    const studentId = user.role === "wali_murid" ? ((user as any).studentId || user.id) : user.id;
    return (
      <TKStudentReportView
        studentId={studentId}
        studentName={user.name}
        className={user.className}
        nomorInduk={user.nomorInduk?.trim() || user.username}
      />
    );
  }

  const isSD = user.category === "SD" || (user.className && user.className.toUpperCase().includes("SD"));
  if (isSD) {
    return (
      <SDStudentReportView
        studentName={user.name}
        username={user.nomorInduk?.trim() || user.username}
        className={user.className}
        reports={sdReports}
        loading={loading}
        liveAttStats={sdLiveAttStats}
      />
    );
  }

  const hasDiniyahManualGrades = Boolean(diniyahOverride?.grades && diniyahOverride.grades.length > 0);
  const selectedStat = selectedMapel === "Semua" ? undefined : mapelStats.find(m => m.mapel === selectedMapel);
  const gradedMapelStats = mapelStats.filter(m => m.hasGrade);
  const displayTapScore = selectedMapel === "Semua" ? tapScore : (selectedStat?.tapAvg || 0);
  const displayUjianScore = selectedMapel === "Semua" ? ujianScore : (selectedStat?.ujianAvg || 0);
  const displayFinalScore = hasDiniyahManualGrades
    ? selectedMapel === "Semua"
      ? gradedMapelStats.length > 0
        ? Math.round(gradedMapelStats.reduce((acc, m) => acc + m.finalScore, 0) / gradedMapelStats.length)
        : 0
      : (selectedStat?.hasGrade ? selectedStat.finalScore : 0)
    : selectedMapel !== "Semua" && selectedStat && !selectedStat.hasGrade
      ? 0
      : Math.round((attendanceScore * 0.25) + (displayTapScore * 0.25) + (displayUjianScore * 0.5));
  
  const displayTapStats = selectedMapel === "Semua" ? tapStats : {
    done: mapelStats.find(m => m.mapel === selectedMapel)?.tapDone || 0,
    total: mapelStats.find(m => m.mapel === selectedMapel)?.tapTotal || 0,
  };
  
  const displayUjianStats = selectedMapel === "Semua" ? ujianStats : {
    done: mapelStats.find(m => m.mapel === selectedMapel)?.ujianDone || 0,
    total: mapelStats.find(m => m.mapel === selectedMapel)?.ujianTotal || 0,
  };

  const chartData = [
    { name: "Kehadiran (25%)", value: Math.round(attendanceScore * 0.25), fill: "#3b82f6" },
    { name: "Tugas Akhir Pekan (25%)", value: Math.round(displayTapScore * 0.25), fill: "#f59e0b" },
    { name: "Ujian (50%)", value: Math.round(displayUjianScore * 0.5), fill: "#10b981" },
    { name: "Kekurangan", value: 100 - displayFinalScore, fill: "#f1f5f9" }
  ];

  const filteredReports =
    selectedMapel === "Semua"
      ? reports
      : reports.filter(
          (r) =>
            (selectedStat?.canonicalKey && r.subjectKey === selectedStat.canonicalKey) ||
            r.quizTitle === selectedMapel
        );

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                <FileText className="h-6 w-6" />
              </div>
              <span>Rapot Belajar</span>
            </h1>
            {diniyahOverride && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40">
                <ShieldCheck className="w-3.5 h-3.5" />
                Telah Diverifikasi Pengurus
              </span>
            )}
          </div>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium mt-1">
            Akumulasi nilai kehadiran, tugas akhir pekan, dan ujian santri.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          {selectedArchive === "aktif" && (
            <div className="bg-m3-surface p-2 rounded-xl shadow-m3-1 border border-m3-outline flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold text-m3-onSurfaceVariant ml-2">Mapel:</span>
              <select 
                value={selectedMapel}
                onChange={(e) => setSelectedMapel(e.target.value)}
                className="p-2 border-none outline-none font-semibold text-m3-onSurface bg-m3-surfaceLow rounded-lg cursor-pointer text-base sm:text-xs"
              >
                <option value="Semua">Semua Mapel</option>
                {mapelStats.map(m => (
                  <option key={m.mapel} value={m.mapel}>{m.mapel}</option>
                ))}
              </select>
            </div>
          )}
          
          {archives.length > 0 && (
            <div className="bg-m3-surface p-2 rounded-xl shadow-m3-1 border border-m3-outline flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold text-m3-onSurfaceVariant ml-2">Periode:</span>
              <select 
                value={selectedArchive}
                onChange={(e) => setSelectedArchive(e.target.value)}
                className="p-2 border-none outline-none font-semibold text-m3-onSurface bg-m3-surfaceLow rounded-lg cursor-pointer text-base sm:text-xs"
              >
                <option value="aktif">Semester Aktif (Berjalan)</option>
                {archives.map(arc => (
                  <option key={arc.id} value={arc.id}>{arc.semesterName}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-m3-onSurfaceVariant bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline text-sm">Memuat kalkulasi rapot...</div>
      ) : selectedArchive !== "aktif" ? (
        (() => {
          const arc = archives.find(a => a.id === selectedArchive);
          if (!arc) return <div className="text-center p-8 text-m3-onSurfaceVariant">Arsip tidak ditemukan.</div>;

          const hasBookNames = arc.mapelStats.some(m => Boolean(m.bookName));
          const computedAvg =
            arc.mapelStats.length > 0
              ? Number(
                  (
                    arc.mapelStats.reduce((sum, m) => sum + Number(m.finalScore || 0), 0) /
                    arc.mapelStats.length
                  ).toFixed(2)
                )
              : 0;
          const displayTotalScore = typeof arc.totalScore === "number" ? arc.totalScore : computedAvg;
          const displayTotalPredicate = arc.totalPredicate || getPredicate(displayTotalScore);
          const formatAttendanceDays = (val?: number) => (val && val > 0 ? `${val} Hari` : "- Hari");

          return (
            <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
              <div className="p-5 bg-mti-navy text-white flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-m3-outline">
                <div className="space-y-1">
                  <h2 className="font-bold text-lg">Arsip Rapot: {arc.semesterName}</h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-white/85">
                    <span>Kelas: {arc.className}</span>
                    {arc.nis && <span className="tabular-nums">• NIS: {arc.nis}</span>}
                    {arc.program && <span>• Program: {arc.program}</span>}
                    {arc.academicYear && <span className="tabular-nums">• TA {arc.academicYear}</span>}
                  </div>
                </div>
                <FileArchive className="h-6 w-6 text-white/80 shrink-0" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[540px]">
                  <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant border-b border-m3-outline">
                    <tr>
                      <th className="p-4 font-semibold text-center w-14">No</th>
                      <th className="p-4 font-semibold">Mata Pelajaran</th>
                      {hasBookNames && <th className="p-4 font-semibold">Nama Kitab</th>}
                      <th className="p-4 font-semibold text-center w-32">Nilai Akhir</th>
                      <th className="p-4 font-semibold text-center w-40">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {arc.mapelStats.map((m, idx) => (
                      <tr key={idx} className="border-b border-m3-outline hover:bg-m3-surfaceLow transition-colors">
                        <td className="p-4 text-center text-m3-onSurfaceVariant font-medium tabular-nums">{idx + 1}.</td>
                        <td className="p-4 font-semibold text-m3-onSurface">{m.mapel}</td>
                        {hasBookNames && (
                          <td className="p-4 text-m3-onSurfaceVariant">{m.bookName || "-"}</td>
                        )}
                        <td className="p-4 text-center">
                          <span className="font-bold text-xl text-m3-onSurface tabular-nums">{m.finalScore}</span>
                        </td>
                        <td className="p-4 text-center">
                          <span
                            className={`px-3 py-1 rounded-lg text-sm font-bold inline-block ${
                              m.finalScore < 60
                                ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                            }`}
                            dir="auto"
                          >
                            {m.predicate}
                          </span>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-m3-surfaceLow font-bold border-b border-m3-outline">
                      <td colSpan={hasBookNames ? 3 : 2} className="p-4 text-right text-m3-onSurface">
                        Total Akhir :
                      </td>
                      <td className="p-4 text-center text-xl text-m3-onSurface tabular-nums">
                        {displayTotalScore}
                      </td>
                      <td className="p-4 text-center">
                        <span
                          className={`px-3 py-1 rounded-lg text-sm font-bold inline-block ${
                            displayTotalScore < 60
                              ? "bg-m3-errorContainer text-m3-onErrorContainer"
                              : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                          }`}
                          dir="auto"
                        >
                          {displayTotalPredicate}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {(arc.attendance || arc.notes || arc.pembinaName || arc.mudirName || arc.quote) && (
                <div className="p-5 space-y-4 bg-m3-surface border-b border-m3-outline">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {arc.attendance && (
                      <div className="p-4 rounded-2xl bg-m3-surfaceLow border border-m3-outline space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-m3-onSurfaceVariant">
                          Laporan Kehadiran
                        </h3>
                        <div className="grid grid-cols-2 gap-y-1.5 text-xs sm:text-sm text-m3-onSurface tabular-nums">
                          <span>1. Izin</span>
                          <span className="font-semibold text-right">{formatAttendanceDays(arc.attendance.izin)}</span>
                          <span>2. Sakit</span>
                          <span className="font-semibold text-right">{formatAttendanceDays(arc.attendance.sakit)}</span>
                          <span>3. Alpha</span>
                          <span className="font-semibold text-right">{formatAttendanceDays(arc.attendance.alpha)}</span>
                          <span>4. Terlambat</span>
                          <span className="font-semibold text-right">{formatAttendanceDays(arc.attendance.terlambat)}</span>
                        </div>
                      </div>
                    )}

                    {arc.notes && (
                      <div className="p-4 rounded-2xl bg-m3-surfaceLow border border-m3-outline space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-m3-onSurfaceVariant">
                          Catatan Keadaan Siswa
                        </h3>
                        <div className="space-y-1.5 text-xs sm:text-sm text-m3-onSurface">
                          <div className="flex justify-between gap-2">
                            <span>1. Adab</span>
                            <span className="font-semibold">{arc.notes.adab || "-"}</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>2. Kedisiplinan</span>
                            <span className="font-semibold">{arc.notes.kedisiplinan || "-"}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {(arc.pembinaName || arc.mudirName || arc.reportDate) && (
                      <div className="p-4 rounded-2xl bg-m3-surfaceLow border border-m3-outline space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-m3-onSurfaceVariant">
                          Pengesahan Rapot
                        </h3>
                        <div className="space-y-1.5 text-xs sm:text-sm text-m3-onSurface">
                          {arc.pembinaName && (
                            <div>
                              <span className="text-m3-onSurfaceVariant block text-xs">Pembina</span>
                              <span className="font-semibold">{arc.pembinaName}</span>
                            </div>
                          )}
                          {arc.mudirName && (
                            <div>
                              <span className="text-m3-onSurfaceVariant block text-xs">Mudir</span>
                              <span className="font-semibold">{arc.mudirName}</span>
                            </div>
                          )}
                          {arc.reportDate && (
                            <div className="text-xs text-m3-onSurfaceVariant pt-1">{arc.reportDate}</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {arc.quote && (
                    <div className="p-4 rounded-2xl bg-m3-surfaceLow border border-m3-outline text-xs sm:text-sm text-m3-onSurface italic">
                      <span className="not-italic font-semibold block text-xs uppercase tracking-wide text-m3-onSurfaceVariant mb-1">
                        Pesan
                      </span>
                      {arc.quote}
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 bg-m3-surfaceLow text-xs text-m3-onSurfaceVariant text-center">
                Catatan: Ini adalah data nilai rapot masa lalu (arsip) yang diinput resmi oleh sekolah.
              </div>
            </div>
          );
        })()
      ) : (
        <>
          {/* Top Section: Radial Chart & Final Score */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline flex flex-col items-center justify-center relative">
              <h3 className="text-m3-onSurfaceVariant font-semibold mb-2">Nilai Akhir</h3>
              <div className="w-[260px] h-[260px] sm:w-[280px] sm:h-[280px] mx-auto">
                {isMounted && !loading ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    cx="50%"
                    cy="50%"
                    innerRadius="80%"
                    outerRadius="100%"
                    barSize={15}
                    startAngle={90} endAngle={-270}
                    data={chartData}
                  >
                    <RadialBar
                      background={{ fill: '#f1f5f9' }}
                      dataKey="value"
                      cornerRadius={15}
                      isAnimationActive={false}
                    />
                    <RechartsTooltip 
                      formatter={(value: any, name: any, props: any) => [Number(value).toFixed(1) + " Poin", props?.payload?.name]}
                      labelFormatter={() => ""}
                      contentStyle={{ borderRadius: '12px', border: '1px solid var(--m3-outline)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
                ) : !isMounted || loading ? (
                  <div className="w-full h-full bg-m3-surfaceLow rounded-full border border-m3-outline"></div>
                ) : (
                  <div className="h-full flex items-center justify-center text-m3-onSurfaceVariant">Belum ada data</div>
                )}
              </div>
              {/* Center Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-4xl font-bold text-m3-onSurface tabular-nums">{displayFinalScore}</span>
              </div>
              <div className="mt-2 text-center">
                <div className="text-xs text-m3-onSurfaceVariant mb-1">Predikat Keseluruhan:</div>
                <div className="bg-m3-secondaryContainer text-m3-onSecondaryContainer px-4 py-1 rounded-full text-lg font-bold mt-1 inline-block" dir="rtl">
                  {getPredicate(displayFinalScore)}
                </div>
              </div>
            </div>

            {/* Component Details */}
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-m3-surface p-5 rounded-2xl shadow-m3-1 border border-m3-outline">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-m3-primary" />
                    <h3 className="font-semibold text-m3-onSurface">Kehadiran</h3>
                  </div>
                  <span className="bg-m3-primaryContainer text-m3-onPrimaryContainer text-xs font-semibold px-2.5 py-1 rounded-lg">Bobot 25%</span>
                </div>
                <div className="text-3xl font-bold text-m3-onSurface mb-1 tabular-nums">{attendanceScore} <span className="text-base font-medium text-m3-onSurfaceVariant">/ 100</span></div>
                <div className="w-full bg-m3-surfaceContainer h-2 rounded-full overflow-hidden mb-2">
                  <div className="bg-m3-primary h-full transition-all duration-300" style={{ width: `${attendanceScore}%` }}></div>
                </div>
                <div className="text-xs text-m3-onSurfaceVariant mt-2 p-2.5 bg-m3-surfaceLow rounded-xl border border-m3-outline flex justify-between tabular-nums">
                  <div className="flex flex-col items-center">
                    <span className="font-bold text-m3-primary">{attStats.hadir}</span>
                    <span>Tepat</span>
                  </div>
                  <div className="flex flex-col items-center border-l border-r border-m3-outline px-3 mx-1">
                    <span className="font-bold text-m3-tertiary">{attStats.terlambat}</span>
                    <span>Telat</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="font-bold text-m3-secondary">{attStats.excused}</span>
                    <span>Izin</span>
                  </div>
                  <div className="flex flex-col items-center pl-3 border-l border-m3-outline ml-1">
                    <span className="font-bold text-m3-onSurface">{attStats.total}</span>
                    <span>Total Hari</span>
                  </div>
                </div>
              </div>

              <div className="bg-m3-surface p-5 rounded-2xl shadow-m3-1 border border-m3-outline">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-m3-tertiary" />
                    <h3 className="font-semibold text-m3-onSurface">Tugas (TAP)</h3>
                  </div>
                  <span className="bg-m3-tertiaryContainer text-m3-onTertiaryContainer text-xs font-semibold px-2.5 py-1 rounded-lg">Bobot 25%</span>
                </div>
                <div className="text-3xl font-bold text-m3-onSurface mb-1 tabular-nums">{displayTapScore} <span className="text-base font-medium text-m3-onSurfaceVariant">/ 100</span></div>
                <div className="w-full bg-m3-surfaceContainer h-2 rounded-full overflow-hidden mb-2">
                  <div className="bg-m3-tertiary h-full transition-all duration-300" style={{ width: `${displayTapScore}%` }}></div>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant tabular-nums">Dikerjakan: <b>{displayTapStats.done}</b> dari {displayTapStats.total} tugas yang ada.</p>
              </div>

              <div className="bg-m3-surface p-5 rounded-2xl shadow-m3-1 border border-m3-outline sm:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-m3-secondary" />
                    <h3 className="font-semibold text-m3-onSurface">Ujian</h3>
                  </div>
                  <span className="bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-semibold px-2.5 py-1 rounded-lg">Bobot 50%</span>
                </div>
                <div className="text-3xl font-bold text-m3-onSurface mb-1 tabular-nums">{displayUjianScore} <span className="text-base font-medium text-m3-onSurfaceVariant">/ 100</span></div>
                <div className="w-full bg-m3-surfaceContainer h-2 rounded-full overflow-hidden mb-2">
                  <div className="bg-m3-secondary h-full transition-all duration-300" style={{ width: `${displayUjianScore}%` }}></div>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant tabular-nums">Dikerjakan: <b>{displayUjianStats.done}</b> dari {displayUjianStats.total} ujian yang ada.</p>
              </div>
            </div>
          </div>

          {/* Mapel Breakdown Section */}
          {mapelStats.length > 0 && (
            <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
              <div className="p-4 sm:p-5 bg-m3-surfaceLow font-semibold text-m3-onSurface flex justify-between items-center border-b border-m3-outline">
                <span>Rincian Nilai per Mata Pelajaran</span>
                <BookOpen className="h-5 w-5 text-m3-primary" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[550px]">
                  <thead className="bg-m3-surfaceContainer text-m3-onSurfaceVariant border-b border-m3-outline">
                    <tr>
                      <th className="p-4 font-semibold">Mata Pelajaran</th>
                      <th className="p-4 font-semibold text-center">Rata-rata TAP (33%)</th>
                      <th className="p-4 font-semibold text-center">Rata-rata Ujian (67%)</th>
                      <th className="p-4 font-semibold text-center">Nilai Akhir Mapel</th>
                      <th className="p-4 font-semibold text-center">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mapelStats.map((item, idx) => (
                      <tr key={item.mapel} className={`border-b border-m3-outline hover:bg-m3-surfaceLow transition-colors ${idx % 2 === 0 ? 'bg-m3-surface' : 'bg-m3-surfaceLow/50'}`}>
                        <td className="p-4 font-semibold text-m3-onSurface text-base">
                          <div>{item.mapel}</div>
                          {item.source === "guru_mapel" && (
                            <div className="text-[11px] font-normal text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                              Ujian 40% · Tugas 30% · Kehadiran {item.kehadiranScore ?? attendanceScore} (20%) · Adab {item.adabScore ?? "-"} (10%)
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-center font-semibold text-m3-tertiary tabular-nums">
                          {item.hasGrade ? item.tapAvg : <span className="text-m3-onSurfaceVariant font-normal">-</span>}
                        </td>
                        <td className="p-4 text-center font-semibold text-m3-secondary tabular-nums">
                          {item.hasGrade ? item.ujianAvg : <span className="text-m3-onSurfaceVariant font-normal">-</span>}
                        </td>
                        <td className="p-4 text-center font-bold text-lg text-m3-onSurface tabular-nums">
                          {item.hasGrade ? item.finalScore : <span className="text-base font-medium text-m3-onSurfaceVariant">-</span>}
                        </td>
                        <td className="p-4 text-center">
                          {item.hasGrade ? (
                            <span className={`px-3 py-1 rounded-lg text-base font-bold ${item.finalScore <= 60 ? 'bg-m3-errorContainer text-m3-onErrorContainer' : 'bg-m3-secondaryContainer text-m3-onSecondaryContainer'}`} dir="rtl">
                              {item.predicate}
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-m3-surfaceContainer text-m3-onSurfaceVariant">
                              Belum Dinilai
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tahfidz Al-Qur'an, Mutun & Catatan Pengurus (from manual report override) */}
          {(() => {
            if (!diniyahOverride) return null;
            const isMtiStudentView = Boolean(user && isMtiReportStudent(user));
            if (isMtiStudentView && !diniyahOverride.printMeta) return null;
            return (
              <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
                <div className="p-4 sm:p-5 bg-m3-surfaceLow font-semibold text-m3-onSurface flex justify-between items-center border-b border-m3-outline">
                  <div className="flex items-center gap-2">
                    <ScrollText className="h-5 w-5 text-m3-secondary" />
                    <span>
                      {isMtiStudentView
                        ? "Catatan Keadaan & Pengesahan Santri"
                        : "Perkembangan Tahfidz & Catatan Keadaan Santri"}
                    </span>
                  </div>
                  {diniyahOverride.printMeta?.academicYear && (
                    <span className="text-xs font-semibold text-m3-onSurfaceVariant tabular-nums">
                      {diniyahOverride.printMeta.semester} ({diniyahOverride.printMeta.academicYear})
                    </span>
                  )}
                </div>

                <div className="p-4 sm:p-6 space-y-6">
                  {!isMtiStudentView &&
                    diniyahOverride.tahfidzQuranRows &&
                    diniyahOverride.tahfidzQuranRows.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-m3-onSurface">
                        Hafalan &amp; Tahsin Al-Qur&apos;an
                      </h3>
                      <div className="overflow-x-auto rounded-2xl border border-m3-outline">
                        <table className="w-full text-left text-xs sm:text-sm min-w-[420px]">
                          <thead className="bg-m3-surfaceContainer text-m3-onSurfaceVariant border-b border-m3-outline">
                            <tr>
                              <th className="p-3 font-semibold">Keterangan</th>
                              <th className="p-3 font-semibold text-center w-24">Nilai</th>
                              <th className="p-3 font-semibold text-center w-36">Predikat</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-m3-outline">
                            {diniyahOverride.tahfidzQuranRows.map((row, idx) => (
                              <tr key={idx}>
                                <td className="p-3 font-medium text-m3-onSurface">{row.desc}</td>
                                <td className="p-3 text-center font-bold text-m3-onSurface tabular-nums">{row.score}</td>
                                <td className="p-3 text-center">
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                                    {row.predicate}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {!isMtiStudentView && (() => {
                    const validMutunRows = (diniyahOverride.tahfidzMutunRows || []).filter((r) =>
                      Boolean(r.desc && r.desc.trim())
                    );
                    if (validMutunRows.length === 0) return null;
                    return (
                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold text-m3-onSurface">
                          Hafalan Mutun Ilmiyyah
                        </h3>
                        <div className="overflow-x-auto rounded-2xl border border-m3-outline">
                          <table className="w-full text-left text-xs sm:text-sm min-w-[420px]">
                            <thead className="bg-m3-surfaceContainer text-m3-onSurfaceVariant border-b border-m3-outline">
                              <tr>
                                <th className="p-3 font-semibold">Keterangan Matan</th>
                                <th className="p-3 font-semibold text-center w-24">Nilai</th>
                                <th className="p-3 font-semibold text-center w-36">Predikat</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-m3-outline">
                              {validMutunRows.map((row, idx) => (
                                <tr key={idx}>
                                  <td className="p-3 font-medium text-m3-onSurface">{row.desc}</td>
                                  <td className="p-3 text-center font-bold text-m3-onSurface tabular-nums">{row.score}</td>
                                  <td className="p-3 text-center">
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                                      {row.predicate}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}

                  {diniyahOverride.printMeta && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 text-xs">
                      <div className="p-3 rounded-2xl bg-m3-surfaceLow border border-m3-outline">
                        <span className="text-m3-onSurfaceVariant block">Adab Santri</span>
                        <span className="font-semibold text-m3-onSurface text-sm">
                          {diniyahOverride.printMeta.adabStatus || "-"}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-m3-surfaceLow border border-m3-outline">
                        <span className="text-m3-onSurfaceVariant block">Kedisiplinan</span>
                        <span className="font-semibold text-m3-onSurface text-sm">
                          {diniyahOverride.printMeta.kedisiplinanStatus || "-"}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-m3-surfaceLow border border-m3-outline">
                        <span className="text-m3-onSurfaceVariant block">Pembina Halaqah</span>
                        <span className="font-semibold text-m3-onSurface text-sm">
                          {diniyahOverride.printMeta.pembinaName || "-"}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-m3-surfaceLow border border-m3-outline">
                        <span className="text-m3-onSurfaceVariant block">
                          {isMtiStudentView ? "Direktur MTI" : "Mudir Ma\u0027had"}
                        </span>
                        <span className="font-semibold text-m3-onSurface text-sm">
                          {diniyahOverride.printMeta.mudirName || (isMtiStudentView ? DEFAULT_MTI_DIRECTOR_NAME : "-")}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Historical Table */}
          <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
            <div className="p-4 sm:p-5 bg-m3-surfaceLow font-semibold text-m3-onSurface flex justify-between items-center border-b border-m3-outline">
              <span>Riwayat Pengerjaan Tugas &amp; Ujian</span>
              <Award className="h-5 w-5 text-m3-tertiary" />
            </div>
            
            {filteredReports.length === 0 ? (
              <div className="p-8 text-center text-m3-onSurfaceVariant text-sm">
                Belum ada nilai yang tercatat. Silakan kerjakan tugas yang ada.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[550px]">
                  <thead className="bg-m3-surfaceContainer text-m3-onSurfaceVariant border-b border-m3-outline">
                    <tr>
                      <th className="p-4 font-semibold">Tgl Dikerjakan</th>
                      <th className="p-4 font-semibold">Tugas / Ujian</th>
                      <th className="p-4 font-semibold">Pengajar</th>
                      <th className="p-4 font-semibold">Kategori</th>
                      <th className="p-4 font-semibold text-center">Nilai Angka</th>
                      <th className="p-4 font-semibold text-center">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.map((item, idx) => (
                      <tr key={item.id} className={`border-b border-m3-outline hover:bg-m3-surfaceLow transition-colors ${idx % 2 === 0 ? 'bg-m3-surface' : 'bg-m3-surfaceLow/50'}`}>
                        <td className="p-4 text-m3-onSurfaceVariant whitespace-nowrap tabular-nums">
                          {new Date(item.timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="p-4 font-semibold text-m3-onSurface">{item.quizTitle}</td>
                        <td className="p-4 text-m3-onSurfaceVariant">Ust. {item.teacherName}</td>
                        <td className="p-4">
                          <span className="bg-m3-primaryContainer text-m3-onPrimaryContainer px-2.5 py-1 rounded-lg text-xs font-semibold">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4 text-center font-bold text-lg text-m3-onSurface tabular-nums">
                          {item.score}
                        </td>
                        <td className="p-4 text-center">
                          <span className="bg-m3-secondaryContainer text-m3-onSecondaryContainer px-3 py-1 rounded-lg text-base font-bold" dir="rtl" title={item.score <= 60 ? "Remedial" : "Lulus"}>
                            {item.predicate}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );


}
