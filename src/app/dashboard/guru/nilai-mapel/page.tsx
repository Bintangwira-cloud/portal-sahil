"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { PageHeader, StatusBadge } from "@/components/ui";
import { getCachedRapotDatasetAction } from "@/app/actions/cached-data-actions";
import {
  getSmaSubjectGradebooksAction,
  saveSubjectGradebookAction,
} from "@/app/actions/subject-gradebook-actions";
import {
  Assignment,
  SubjectGradebookDoc,
  SubjectGradebookExamColumn,
} from "@/types";
import {
  getDiniyahPredicate,
  getEquivalentClasses,
  isMapelUmum,
  isTeacherAssignedToSlot,
  normalizeClassName,
  parseSubjectAndBook,
} from "@/lib/constants";
import {
  aggregateStudentAttendanceByDate,
  buildSubjectGradebookDocId,
  calculateAttendancePercentage,
  calculateAverageExamScore,
  calculateSubjectGradebookFinalScore,
  clampScore,
  extractAnswerScore,
  findBestStudentAnswer,
  getDiniyahCanonicalSubjectKey,
  isNonLessonScheduleSlot,
  isSmaStudent,
  isTahfidzOrMutunSubject,
  isUjianAssignment,
  matchesStudentTargetClass,
  ScheduleDocLike,
} from "@/lib/utils/rapot";

type SmaClassName = "SMA Kelas 1" | "SMA Kelas 2" | "SMA Kelas 3";

const SMA_CLASSES: SmaClassName[] = ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"];

interface StudentRecord {
  id: string;
  name: string;
  username: string;
  className: string;
  category: string;
}

interface AnswerSummaryRecord {
  id?: string;
  studentId?: string;
  username?: string;
  studentName?: string;
  assignmentId?: string;
  quizId?: string;
  quizTitle?: string;
  subject?: string;
  category?: string;
  type?: string;
  score?: number;
  finalScore?: number;
  grade?: number;
  submittedAt?: number;
  timestamp?: number;
}

interface AttendanceSummaryRecord {
  id?: string;
  studentId?: string;
  status?: string;
  date?: string;
  timestamp?: number;
}

interface LeaveSummaryRecord {
  studentId?: string;
  studentName?: string;
  date?: string;
  type?: string;
  reason?: string;
  status?: string;
}

interface SubjectOption {
  canonicalKey: string;
  subjectKey: string;
  lessonName: string;
  bookName: string;
  fromSchedule: boolean;
  isMine: boolean;
  scheduledTeachers: string[];
  portalExamCount: number;
  portalTugasCount: number;
  savedDoc?: SubjectGradebookDoc;
}

interface DraftRowState {
  studentId: string;
  studentName: string;
  examScores: Record<string, number | null>;
  tugasScore: number;
  kehadiranScore: number;
  adabScore: number;
  portalExamScores: Record<string, number | null>;
  portalTugasAvg: number;
  portalTugasDone: number;
  portalTugasTotal: number;
  portalAttendanceScore: number;
  portalAttSummary: {
    hadir: number;
    terlambat: number;
    sakit: number;
    izin: number;
    alpa: number;
  };
}

function normalizeSmaClass(rawClass?: string, rawCategory?: string): SmaClassName | null {
  const normalized = normalizeClassName(rawClass || "", rawCategory);
  if (normalized === "SMA Kelas 1" || normalized === "SMA Kelas 2" || normalized === "SMA Kelas 3") {
    return normalized;
  }
  return null;
}

export default function GuruInputNilaiMapelPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [attendanceList, setAttendanceList] = useState<AttendanceSummaryRecord[]>([]);
  const [leaveList, setLeaveList] = useState<LeaveSummaryRecord[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [answers, setAnswers] = useState<AnswerSummaryRecord[]>([]);
  const [schedules, setSchedules] = useState<ScheduleDocLike[]>([]);
  const [savedGradebooks, setSavedGradebooks] = useState<SubjectGradebookDoc[]>([]);

  const [selectedClass, setSelectedClass] = useState<SmaClassName>("SMA Kelas 1");
  const [subjectScope, setSubjectScope] = useState<"mine" | "all">("mine");
  const [selectedCanonicalKey, setSelectedCanonicalKey] = useState<string>("");

  const [examColumns, setExamColumns] = useState<SubjectGradebookExamColumn[]>([]);
  const [rows, setRows] = useState<DraftRowState[]>([]);
  const [bulkAdabValue, setBulkAdabValue] = useState<string>("85");
  const [isDirty, setIsDirty] = useState(false);

  const isStaff = Boolean(
    user && (user.role === "admin" || user.role === "guru" || user.role === "wali_kelas")
  );

  const loadAllData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [datasetRes, gradebooksRes] = await Promise.all([
          getCachedRapotDatasetAction(forceRefresh),
          getSmaSubjectGradebooksAction(),
        ]);

        if (!datasetRes.success || !datasetRes.data) {
          toast?.error(datasetRes.error || "Gagal memuat data akademik portal.");
          return;
        }

        const rawStudents = (datasetRes.data.students || []) as unknown as StudentRecord[];
        const smaStudents = rawStudents.filter((st) => isSmaStudent(st));
        setStudents(smaStudents);
        setAttendanceList((datasetRes.data.attendance || []) as unknown as AttendanceSummaryRecord[]);
        setLeaveList((datasetRes.data.leaves || []) as unknown as LeaveSummaryRecord[]);
        setAssignments((datasetRes.data.assignments || []) as unknown as Assignment[]);
        setAnswers((datasetRes.data.answers || []) as unknown as AnswerSummaryRecord[]);
        setSchedules((datasetRes.data.schedules || []) as unknown as ScheduleDocLike[]);

        if (gradebooksRes.success && gradebooksRes.data) {
          setSavedGradebooks(gradebooksRes.data);
        } else if (!gradebooksRes.success && gradebooksRes.error) {
          toast?.error(gradebooksRes.error);
        }
      } catch (err) {
        console.error("Load subject gradebook error:", err);
        toast?.error("Terjadi kesalahan saat memuat data nilai mapel.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!isStaff) return;
    loadAllData(false);
  }, [isStaff, loadAllData]);

  // Default scope to "all" for admin; "mine" for teachers when matched
  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") {
      setSubjectScope("all");
    }
  }, [user]);

  const classStudentCounts = useMemo(() => {
    const counts: Record<SmaClassName, number> = {
      "SMA Kelas 1": 0,
      "SMA Kelas 2": 0,
      "SMA Kelas 3": 0,
    };
    students.forEach((st) => {
      const normalized = normalizeSmaClass(st.className, st.category);
      if (normalized) counts[normalized]++;
    });
    return counts;
  }, [students]);

  const classStudents = useMemo(() => {
    return students
      .filter((st) => normalizeSmaClass(st.className, st.category) === selectedClass)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, selectedClass]);

  const savedById = useMemo(() => {
    const map = new Map<string, SubjectGradebookDoc>();
    savedGradebooks.forEach((docItem) => {
      map.set(docItem.id, docItem);
    });
    return map;
  }, [savedGradebooks]);

  const classAssignments = useMemo(() => {
    const equivalents = getEquivalentClasses(selectedClass);
    const studentIdSet = new Set(classStudents.map((s) => s.id));
    const usernameSet = new Set(classStudents.map((s) => s.username));

    return assignments.filter((a) => {
      const rawSubject = (a.subject || a.quizTitle || "").trim();
      if (!rawSubject || isMapelUmum(rawSubject) || isTahfidzOrMutunSubject(rawSubject)) {
        return false;
      }
      if (matchesStudentTargetClass(a, equivalents, selectedClass, "SMA")) {
        return true;
      }
      return answers.some((ans) => {
        const isClassStudent =
          (ans.studentId && studentIdSet.has(ans.studentId)) ||
          (ans.username && usernameSet.has(ans.username));
        if (!isClassStudent) return false;
        return (
          ans.assignmentId === a.id ||
          (Boolean(a.quizId) && (ans.quizId === a.quizId || ans.assignmentId === a.quizId))
        );
      });
    });
  }, [assignments, answers, classStudents, selectedClass]);

  const subjectOptions = useMemo(() => {
    const map = new Map<
      string,
      {
        canonicalKey: string;
        subjectKey: string;
        fromSchedule: boolean;
        teachers: Set<string>;
        isMine: boolean;
        examCount: number;
        tugasCount: number;
      }
    >();

    const equivalentsLower = new Set(
      getEquivalentClasses(selectedClass).map((c) => c.toLowerCase().trim())
    );

    // 1. Seed from class schedules (authoritative schedule + teacher ownership)
    schedules.forEach((sched) => {
      const rawClass = (sched.className || sched.angkatan || sched.kelas || "").trim();
      if (!rawClass) return;
      const schedClass = normalizeSmaClass(rawClass, sched.category || "SMA");
      if (schedClass !== selectedClass && !equivalentsLower.has(rawClass.toLowerCase())) return;

      const slots = sched.slots;
      if (!slots || typeof slots !== "object" || Array.isArray(slots)) return;

      Object.values(slots).forEach((slotVal) => {
        if (!slotVal || typeof slotVal !== "object") return;
        const slotRec = slotVal as Record<string, unknown>;
        const subj = String(slotRec.subject || slotRec.mapel || "").trim();
        if (!subj || isNonLessonScheduleSlot(subj) || isMapelUmum(subj) || isTahfidzOrMutunSubject(subj)) {
          return;
        }
        const teacherName = String(slotRec.teacher || slotRec.teacherName || "").trim();
        const canonicalKey = getDiniyahCanonicalSubjectKey(subj);
        const teacherMatchesUser = Boolean(
          user && teacherName && isTeacherAssignedToSlot(teacherName, user)
        );

        const existing = map.get(canonicalKey);
        if (!existing) {
          map.set(canonicalKey, {
            canonicalKey,
            subjectKey: subj,
            fromSchedule: true,
            teachers: new Set(teacherName ? [teacherName] : []),
            isMine: teacherMatchesUser,
            examCount: 0,
            tugasCount: 0,
          });
        } else {
          existing.fromSchedule = true;
          if (subj.length > existing.subjectKey.length) existing.subjectKey = subj;
          if (teacherName) existing.teachers.add(teacherName);
          if (teacherMatchesUser) existing.isMine = true;
        }
      });
    });

    // 2. Merge subjects appearing in class assignments
    classAssignments.forEach((a) => {
      const rawSubject = (a.subject || a.quizTitle || "").trim();
      if (!rawSubject) return;
      const canonicalKey = getDiniyahCanonicalSubjectKey(rawSubject);
      const isUjian = isUjianAssignment(a);
      const teacherName = (a.teacherName || "").trim();
      const teacherMatchesUser = Boolean(
        user &&
          ((a.teacherId && a.teacherId === user.id) ||
            (teacherName && isTeacherAssignedToSlot(teacherName, user)))
      );

      const existing = map.get(canonicalKey);
      if (!existing) {
        map.set(canonicalKey, {
          canonicalKey,
          subjectKey: rawSubject,
          fromSchedule: false,
          teachers: new Set(teacherName ? [teacherName] : []),
          isMine: teacherMatchesUser,
          examCount: isUjian ? 1 : 0,
          tugasCount: isUjian ? 0 : 1,
        });
      } else {
        if (isUjian) existing.examCount += 1;
        else existing.tugasCount += 1;
        if (!existing.fromSchedule && teacherName) existing.teachers.add(teacherName);
        if (teacherMatchesUser) existing.isMine = true;
      }
    });

    // 3. Merge previously saved gradebook documents for this class
    savedGradebooks.forEach((gb) => {
      if (gb.className !== selectedClass) return;
      if (!map.has(gb.canonicalKey)) {
        map.set(gb.canonicalKey, {
          canonicalKey: gb.canonicalKey,
          subjectKey: gb.subjectKey,
          fromSchedule: false,
          teachers: new Set(gb.updatedByName ? [gb.updatedByName] : []),
          isMine: Boolean(user && gb.updatedBy === user.id),
          examCount: 0,
          tugasCount: 0,
        });
      }
    });

    const options: SubjectOption[] = Array.from(map.values()).map((entry) => {
      const { lessonName, bookName } = parseSubjectAndBook(entry.subjectKey);
      const docId = buildSubjectGradebookDocId(selectedClass, entry.canonicalKey);
      return {
        canonicalKey: entry.canonicalKey,
        subjectKey: entry.subjectKey,
        lessonName,
        bookName,
        fromSchedule: entry.fromSchedule,
        isMine: entry.isMine,
        scheduledTeachers: Array.from(entry.teachers),
        portalExamCount: entry.examCount,
        portalTugasCount: entry.tugasCount,
        savedDoc: savedById.get(docId),
      };
    });

    options.sort((a, b) => {
      if (a.fromSchedule !== b.fromSchedule) return a.fromSchedule ? -1 : 1;
      return a.lessonName.localeCompare(b.lessonName);
    });

    return options;
  }, [selectedClass, schedules, classAssignments, savedGradebooks, savedById, user]);

  const hasMySubjects = useMemo(
    () => subjectOptions.some((opt) => opt.isMine),
    [subjectOptions]
  );

  const visibleSubjectOptions = useMemo(() => {
    if (subjectScope === "mine" && hasMySubjects) {
      return subjectOptions.filter((opt) => opt.isMine);
    }
    return subjectOptions;
  }, [subjectOptions, subjectScope, hasMySubjects]);

  // Keep selectedCanonicalKey valid for current class/scope
  useEffect(() => {
    if (visibleSubjectOptions.length === 0) {
      setSelectedCanonicalKey("");
      return;
    }
    if (!visibleSubjectOptions.some((opt) => opt.canonicalKey === selectedCanonicalKey)) {
      setSelectedCanonicalKey(visibleSubjectOptions[0].canonicalKey);
    }
  }, [visibleSubjectOptions, selectedCanonicalKey]);

  const selectedSubject = useMemo(
    () => subjectOptions.find((opt) => opt.canonicalKey === selectedCanonicalKey) || null,
    [subjectOptions, selectedCanonicalKey]
  );

  // Build live portal metrics & initialize editable state whenever class/subject/dataset changes
  const computePortalSnapshot = useCallback(
    (subjectOpt: SubjectOption) => {
      const matchingAssignments = classAssignments.filter(
        (a) => getDiniyahCanonicalSubjectKey(a.subject || a.quizTitle || "") === subjectOpt.canonicalKey
      );
      const portalExams = matchingAssignments
        .filter((a) => isUjianAssignment(a))
        .sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
      const portalTugas = matchingAssignments.filter((a) => !isUjianAssignment(a));

      const portalExamCols: SubjectGradebookExamColumn[] =
        portalExams.length > 0
          ? portalExams.map((ex, idx) => ({
              id: `portal_${ex.id || idx}`,
              label:
                portalExams.length === 1
                  ? "Ujian 1 (Portal)"
                  : `Ujian ${idx + 1} (${ex.category || "Portal"})`,
              assignmentId: ex.id,
              isPortal: true,
            }))
          : [
              {
                id: "manual_ujian_1",
                label: "Ujian 1",
                isPortal: false,
              },
            ];

      const studentSnapshots = classStudents.map((st) => {
        const myAtt = attendanceList.filter((att) => att.studentId === st.id);
        const myLeaves = leaveList.filter(
          (l) =>
            (l.studentId === st.id ||
              (l.studentName &&
                l.studentName.toLowerCase().trim() === st.name.toLowerCase().trim())) &&
            (l.status === "approved" || l.status === "disetujui")
        );
        const attSummary = aggregateStudentAttendanceByDate(myAtt, myLeaves);
        const attScore = calculateAttendancePercentage(attSummary);

        const stAnswers = answers.filter(
          (ans) =>
            ans.studentId === st.id ||
            ans.username === st.username ||
            (ans.studentName && ans.studentName.toLowerCase().trim() === st.name.toLowerCase().trim())
        );

        let tugasSum = 0;
        let tugasDone = 0;
        portalTugas.forEach((t) => {
          const best = findBestStudentAnswer(stAnswers as never[], t as never);
          const sc = extractAnswerScore(best);
          if (best && sc !== null) {
            tugasSum += sc;
            tugasDone += 1;
          }
        });
        const tugasAvg =
          portalTugas.length > 0
            ? tugasDone > 0
              ? Math.round(tugasSum / portalTugas.length)
              : 0
            : 100;

        const portalExamScores: Record<string, number | null> = {};
        portalExamCols.forEach((col, idx) => {
          const assignment = portalExams[idx];
          if (!assignment) {
            portalExamScores[col.id] = null;
            return;
          }
          const best = findBestStudentAnswer(stAnswers as never[], assignment as never);
          const sc = extractAnswerScore(best);
          portalExamScores[col.id] = sc !== null ? clampScore(sc) : null;
        });

        return {
          student: st,
          attSummary,
          attScore,
          tugasAvg,
          tugasDone,
          tugasTotal: portalTugas.length,
          portalExamScores,
        };
      });

      return { portalExamCols, studentSnapshots };
    },
    [classAssignments, classStudents, attendanceList, leaveList, answers]
  );

  useEffect(() => {
    if (!selectedSubject) {
      setExamColumns([]);
      setRows([]);
      setIsDirty(false);
      return;
    }

    const { portalExamCols, studentSnapshots } = computePortalSnapshot(selectedSubject);
    const saved = selectedSubject.savedDoc;

    const activeCols =
      saved && saved.examColumns.length > 0 ? saved.examColumns : portalExamCols;

    const initialRows: DraftRowState[] = studentSnapshots.map((snap) => {
      const savedEntry = saved?.entries?.[snap.student.id];

      const resolvedExamScores: Record<string, number | null> = {};
      activeCols.forEach((col) => {
        if (savedEntry && col.id in (savedEntry.examScores || {})) {
          resolvedExamScores[col.id] = savedEntry.examScores[col.id];
        } else {
          resolvedExamScores[col.id] = snap.portalExamScores[col.id] ?? null;
        }
      });

      return {
        studentId: snap.student.id,
        studentName: snap.student.name,
        examScores: resolvedExamScores,
        tugasScore: savedEntry ? savedEntry.tugasScore : snap.tugasAvg,
        kehadiranScore: savedEntry ? savedEntry.kehadiranScore : snap.attScore,
        adabScore: savedEntry ? savedEntry.adabScore : 85,
        portalExamScores: snap.portalExamScores,
        portalTugasAvg: snap.tugasAvg,
        portalTugasDone: snap.tugasDone,
        portalTugasTotal: snap.tugasTotal,
        portalAttendanceScore: snap.attScore,
        portalAttSummary: {
          hadir: snap.attSummary.hadir,
          terlambat: snap.attSummary.terlambat,
          sakit: snap.attSummary.sakit,
          izin: snap.attSummary.izin,
          alpa: snap.attSummary.alpa,
        },
      };
    });

    setExamColumns(activeCols);
    setRows(initialRows);
    setIsDirty(false);
  }, [selectedSubject, computePortalSnapshot]);

  const handleAddExamColumn = () => {
    const nextNum = examColumns.length + 1;
    const newColId = `manual_ujian_${Date.now()}`;
    setExamColumns((prev) => [
      ...prev,
      { id: newColId, label: `Ujian ${nextNum}`, isPortal: false },
    ]);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        examScores: { ...row.examScores, [newColId]: null },
      }))
    );
    setIsDirty(true);
  };

  const handleRenameExamColumn = (colId: string, label: string) => {
    setExamColumns((prev) =>
      prev.map((col) => (col.id === colId ? { ...col, label } : col))
    );
    setIsDirty(true);
  };

  const handleRemoveExamColumn = (colId: string) => {
    if (examColumns.length <= 1) {
      toast?.error("Minimal harus ada 1 kolom ujian.");
      return;
    }
    setExamColumns((prev) => prev.filter((col) => col.id !== colId));
    setRows((prev) =>
      prev.map((row) => {
        const nextScores = { ...row.examScores };
        delete nextScores[colId];
        return { ...row, examScores: nextScores };
      })
    );
    setIsDirty(true);
  };

  const handleExamScoreChange = (studentId: string, colId: string, rawVal: string) => {
    const parsedVal: number | null =
      rawVal.trim() === "" ? null : clampScore(Number(rawVal));
    setRows((prev) =>
      prev.map((row) =>
        row.studentId === studentId
          ? {
              ...row,
              examScores: { ...row.examScores, [colId]: parsedVal },
            }
          : row
      )
    );
    setIsDirty(true);
  };

  const handleComponentChange = (
    studentId: string,
    field: "tugasScore" | "kehadiranScore" | "adabScore",
    rawVal: string
  ) => {
    const parsed = rawVal.trim() === "" ? 0 : clampScore(Number(rawVal));
    setRows((prev) =>
      prev.map((row) =>
        row.studentId === studentId ? { ...row, [field]: parsed } : row
      )
    );
    setIsDirty(true);
  };

  const handleApplyBulkAdab = () => {
    const numeric = bulkAdabValue.trim() === "" ? 0 : clampScore(Number(bulkAdabValue));
    setRows((prev) => prev.map((row) => ({ ...row, adabScore: numeric })));
    setIsDirty(true);
    toast?.success(`Nilai Adab (${numeric}) diterapkan ke semua ${rows.length} santri.`);
  };

  const handlePullPortalValues = () => {
    if (!selectedSubject) return;
    const { portalExamCols, studentSnapshots } = computePortalSnapshot(selectedSubject);
    const snapMap = new Map(studentSnapshots.map((s) => [s.student.id, s]));

    // Preserve any extra manual columns the teacher added, alongside fresh portal columns
    const manualExtras = examColumns.filter((col) => !col.isPortal);
    const mergedCols = [...portalExamCols.filter((c) => c.isPortal), ...manualExtras];
    const finalCols = mergedCols.length > 0 ? mergedCols : portalExamCols;

    setExamColumns(finalCols);
    setRows((prev) =>
      prev.map((row) => {
        const snap = snapMap.get(row.studentId);
        if (!snap) return row;
        const nextExamScores: Record<string, number | null> = {};
        finalCols.forEach((col) => {
          if (col.isPortal) {
            nextExamScores[col.id] = snap.portalExamScores[col.id] ?? null;
          } else {
            nextExamScores[col.id] = row.examScores[col.id] ?? null;
          }
        });
        return {
          ...row,
          examScores: nextExamScores,
          tugasScore: snap.tugasAvg,
          kehadiranScore: snap.attScore,
          portalExamScores: snap.portalExamScores,
          portalTugasAvg: snap.tugasAvg,
          portalTugasDone: snap.tugasDone,
          portalTugasTotal: snap.tugasTotal,
          portalAttendanceScore: snap.attScore,
        };
      })
    );
    setIsDirty(true);
    toast?.success("Nilai Ujian, Tugas Pekanan, dan Kehadiran ditarik ulang dari data portal.");
  };

  const handleSave = async () => {
    if (!selectedSubject || rows.length === 0) return;
    const cleanedCols = examColumns.map((col, idx) => ({
      ...col,
      label: col.label.trim() || `Ujian ${idx + 1}`,
    }));

    setSaving(true);
    try {
      const res = await saveSubjectGradebookAction({
        className: selectedClass,
        subjectKey: selectedSubject.subjectKey,
        lessonName: selectedSubject.lessonName,
        bookName: selectedSubject.bookName || selectedSubject.lessonName,
        examColumns: cleanedCols,
        entries: rows.map((row) => ({
          studentId: row.studentId,
          studentName: row.studentName,
          examScores: row.examScores,
          tugasScore: clampScore(row.tugasScore),
          kehadiranScore: clampScore(row.kehadiranScore),
          adabScore: clampScore(row.adabScore),
        })),
      });

      if (!res.success || !res.data) {
        toast?.error(res.error || "Gagal menyimpan nilai mata pelajaran.");
        return;
      }

      const savedDoc = res.data;
      setSavedGradebooks((prev) => {
        const exists = prev.some((item) => item.id === savedDoc.id);
        if (exists) {
          return prev.map((item) => (item.id === savedDoc.id ? savedDoc : item));
        }
        return [...prev, savedDoc];
      });
      setIsDirty(false);
      toast?.success(res.message || "Nilai berhasil disimpan ke rapot SMA.");
    } catch (err) {
      console.error("Save subject gradebook error:", err);
      toast?.error("Terjadi kesalahan jaringan saat menyimpan nilai.");
    } finally {
      setSaving(false);
    }
  };

  const computedSummary = useMemo(() => {
    if (rows.length === 0) {
      return { classAverage: 0, passedCount: 0, remedialCount: 0 };
    }
    let sum = 0;
    let passed = 0;
    let remedial = 0;
    rows.forEach((row) => {
      const examList = examColumns.map((c) => row.examScores[c.id] ?? null);
      const ujianAvg = calculateAverageExamScore(examList);
      const finalScore = calculateSubjectGradebookFinalScore({
        ujianAvg,
        tugasScore: row.tugasScore,
        kehadiranScore: row.kehadiranScore,
        adabScore: row.adabScore,
      });
      sum += finalScore;
      if (finalScore < 60) remedial++;
      else passed++;
    });
    return {
      classAverage: Number((sum / rows.length).toFixed(2)),
      passedCount: passed,
      remedialCount: remedial,
    };
  }, [rows, examColumns]);

  if (!user) return null;

  if (!isStaff) {
    return (
      <div className="p-6 text-center text-m3-onSurfaceVariant">
        Halaman ini hanya tersedia untuk Pengajar, Wali Kelas, dan Admin.
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-5 pb-28">
      <div className="flex items-center">
        <Link
          href={user.role === "admin" ? "/dashboard/admin/akademik" : "/dashboard/guru/akademik"}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Akademik</span>
        </Link>
      </div>
      <PageHeader
        title="Input Nilai Guru Mapel (SMA)"
        subtitle="Kelola rekap nilai transparan sebelum masuk ke Buku Rapot SMA: Ujian (40%) · Tugas Pekanan (30%) · Kehadiran (20%) · Adab (10%)."
        icon={<ClipboardCheck className="w-5 h-5" />}
        badge={<StatusBadge variant="primary">Khusus SMA</StatusBadge>}
        actions={
          <>
            <button
              type="button"
              onClick={() => loadAllData(true)}
              disabled={refreshing}
              className="min-h-[44px] px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Menyegarkan..." : "Segarkan Data Portal"}</span>
            </button>
            <Link
              href="/dashboard/admin/rapot?jenjang=sma"
              className="min-h-[44px] px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2"
            >
              <span>Lihat di Rapot SMA</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          </>
        }
      />

      {/* Class & Subject Selector Panel */}
      <section className="bg-m3-surface rounded-m3-xl border border-m3-outline shadow-m3-1 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Pilih Kelas SMA">
            {SMA_CLASSES.map((cls) => {
              const active = selectedClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedClass(cls)}
                  className={`min-h-[44px] px-4 py-2 rounded-m3-md text-xs sm:text-sm font-semibold border transition-colors cursor-pointer flex items-center gap-2 tabular-nums ${
                    active
                      ? "bg-mti-navy text-white border-mti-navy shadow-m3-1"
                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:text-m3-onSurface"
                  }`}
                >
                  <span>{cls}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outlineVariant"
                    }`}
                  >
                    {classStudentCounts[cls]} santri
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubjectScope("mine")}
              disabled={!hasMySubjects}
              className={`min-h-[44px] px-3.5 py-2 rounded-m3-md text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                subjectScope === "mine" && hasMySubjects
                  ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-outline"
                  : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:text-m3-onSurface"
              }`}
              title={
                hasMySubjects
                  ? "Tampilkan mapel sesuai jadwal mengajar Anda"
                  : "Nama Anda tidak terdeteksi di jadwal kelas ini"
              }
            >
              Mapel Saya
            </button>
            <button
              type="button"
              onClick={() => setSubjectScope("all")}
              className={`min-h-[44px] px-3.5 py-2 rounded-m3-md text-xs font-semibold border transition-colors cursor-pointer ${
                subjectScope === "all" || !hasMySubjects
                  ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-outline"
                  : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:text-m3-onSurface"
              }`}
            >
              Semua Mapel ({subjectOptions.length})
            </button>
          </div>
        </div>

        {/* Subject chips */}
        {loading ? (
          <div className="p-6 text-center text-sm text-m3-onSurfaceVariant flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Memuat daftar mata pelajaran dan nilai portal...</span>
          </div>
        ) : visibleSubjectOptions.length === 0 ? (
          <div className="p-5 rounded-m3-lg bg-m3-surfaceLow border border-m3-outline text-sm text-m3-onSurfaceVariant">
            Belum ada mata pelajaran Diniyyah terdaftar pada jadwal atau tugas {selectedClass}.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleSubjectOptions.map((opt) => {
              const active = opt.canonicalKey === selectedCanonicalKey;
              return (
                <button
                  key={opt.canonicalKey}
                  type="button"
                  onClick={() => setSelectedCanonicalKey(opt.canonicalKey)}
                  className={`min-h-[60px] p-3.5 rounded-m3-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                    active
                      ? "bg-m3-primaryContainer/50 border-m3-primary shadow-m3-1"
                      : "bg-m3-surfaceLow border-m3-outline hover:bg-m3-surfaceContainer/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-m3-onSurface truncate">
                        {opt.lessonName}
                      </div>
                      <div className="text-xs text-m3-onSurfaceVariant truncate">
                        {opt.bookName !== opt.lessonName ? opt.bookName : "Kitab Kurikulum"}
                      </div>
                    </div>
                    {opt.savedDoc ? (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                        <CheckCircle2 className="w-3 h-3" />
                        Tersimpan
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {opt.fromSchedule ? (
                      <span className="px-2 py-0.5 rounded-full bg-m3-surface text-m3-onSurfaceVariant border border-m3-outlineVariant font-medium">
                        Jadwal Kelas
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-m3-tertiaryContainer text-m3-onTertiaryContainer font-semibold">
                        Di Luar Jadwal
                      </span>
                    )}
                    <span className="text-m3-onSurfaceVariant tabular-nums">
                      {opt.portalExamCount} Ujian · {opt.portalTugasCount} TAP
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Non-scheduled subject transparency warning */}
      {selectedSubject && !selectedSubject.fromSchedule && (
        <div
          role="alert"
          className="rounded-m3-xl border border-m3-outline bg-m3-tertiaryContainer/60 text-m3-onTertiaryContainer p-4 flex items-start gap-3 text-xs sm:text-sm"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">
              Mata pelajaran ini terdeteksi dari tugas/kuis, tetapi tidak tercantum di Jadwal {selectedClass}.
            </div>
            <p className="opacity-90 leading-relaxed">
              Periksa apakah soal sebelumnya keliru memilih nama mapel (misalnya Tafsir 01 vs Tafsir 02). Jika mapel ini tidak seharusnya masuk rapot, cukup abaikan (jangan klik Simpan) atau kelola melalui admin rapot.
            </p>
          </div>
        </div>
      )}

      {/* Selected Subject Workspace */}
      {!loading && selectedSubject && (
        <>
          {/* Transparency Formula Bar & Bulk Controls */}
          <section className="bg-m3-surface rounded-m3-xl border border-m3-outline shadow-m3-1 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-m3-outlineVariant pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="w-4 h-4 text-m3-primary shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold text-m3-onSurface">
                    {selectedSubject.lessonName}
                  </h2>
                  {selectedSubject.bookName !== selectedSubject.lessonName && (
                    <span className="text-xs sm:text-sm text-m3-onSurfaceVariant">
                      ({selectedSubject.bookName})
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-m3-onSurfaceVariant">
                  <span>
                    Pengajar Jadwal:{" "}
                    <strong className="text-m3-onSurface">
                      {selectedSubject.scheduledTeachers.length > 0
                        ? selectedSubject.scheduledTeachers.join(", ")
                        : "-"}
                    </strong>
                  </span>
                  {selectedSubject.savedDoc && (
                    <span>
                      Terakhir disinkronkan oleh{" "}
                      <strong className="text-m3-onSurface">
                        {selectedSubject.savedDoc.updatedByName}
                      </strong>{" "}
                      pada{" "}
                      <span className="tabular-nums">
                        {new Date(selectedSubject.savedDoc.updatedAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
                <span className="px-2.5 py-1.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                  Ujian 40%
                </span>
                <span className="px-2.5 py-1.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                  Tugas Pekanan 30%
                </span>
                <span className="px-2.5 py-1.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                  Kehadiran 20%
                </span>
                <span className="px-2.5 py-1.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                  Adab 10%
                </span>
              </div>
            </div>

            {/* Action & Bulk Fill Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddExamColumn}
                  disabled={examColumns.length >= 12}
                  className="min-h-[44px] px-3.5 py-2 rounded-m3-md bg-m3-primaryContainer text-m3-onPrimaryContainer hover:opacity-90 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Kolom Ujian</span>
                </button>
                <button
                  type="button"
                  onClick={handlePullPortalValues}
                  className="min-h-[44px] px-3.5 py-2 rounded-m3-md bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Tarik Ulang dari Portal</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="bulk-adab-input"
                  className="text-xs font-semibold text-m3-onSurfaceVariant"
                >
                  Isi Adab Massal (0-100):
                </label>
                <input
                  id="bulk-adab-input"
                  type="number"
                  min={0}
                  max={100}
                  value={bulkAdabValue}
                  onChange={(e) => setBulkAdabValue(e.target.value)}
                  className="w-20 min-h-[44px] px-2.5 py-1.5 rounded-m3-md border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-sm text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                />
                <button
                  type="button"
                  onClick={handleApplyBulkAdab}
                  className="min-h-[44px] px-3.5 py-2 rounded-m3-md bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline text-xs sm:text-sm font-semibold text-m3-onSurface cursor-pointer"
                >
                  Terapkan ke Semua
                </button>
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-m3-lg bg-m3-surfaceLow border border-m3-outline flex items-center justify-between">
                <div>
                  <div className="text-xs text-m3-onSurfaceVariant">Jumlah Santri</div>
                  <div className="text-lg font-bold text-m3-onSurface tabular-nums">
                    {rows.length} Santri
                  </div>
                </div>
                <Users className="w-5 h-5 text-m3-onSurfaceVariant" />
              </div>
              <div className="p-3.5 rounded-m3-lg bg-m3-surfaceLow border border-m3-outline flex items-center justify-between">
                <div>
                  <div className="text-xs text-m3-onSurfaceVariant">Rata-rata Kelas</div>
                  <div className="text-lg font-bold text-m3-onSurface tabular-nums">
                    {computedSummary.classAverage}
                  </div>
                </div>
                <StatusBadge variant={computedSummary.classAverage >= 60 ? "success" : "warning"}>
                  {getDiniyahPredicate(computedSummary.classAverage).latin}
                </StatusBadge>
              </div>
              <div className="p-3.5 rounded-m3-lg bg-m3-surfaceLow border border-m3-outline flex items-center justify-between">
                <div>
                  <div className="text-xs text-m3-onSurfaceVariant">Ketuntasan (&ge; 60)</div>
                  <div className="text-lg font-bold text-m3-onSurface tabular-nums">
                    {computedSummary.passedCount} Tuntas · {computedSummary.remedialCount} Rasib
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Desktop Matrix Table (lg+) */}
          <section className="hidden lg:block bg-m3-surface rounded-m3-xl border border-m3-outline shadow-m3-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant border-b border-m3-outline">
                  <tr>
                    <th className="p-3.5 font-semibold w-12 text-center">No</th>
                    <th className="p-3.5 font-semibold min-w-[200px]">Nama Santri</th>
                    {examColumns.map((col, colIdx) => (
                      <th key={col.id} className="p-3 font-semibold text-center min-w-[136px]">
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex items-center gap-1 w-full">
                            <input
                              type="text"
                              value={col.label}
                              aria-label={`Nama kolom ujian ${colIdx + 1}`}
                              onChange={(e) => handleRenameExamColumn(col.id, e.target.value)}
                              className="w-full min-h-[32px] px-2 py-1 rounded-m3-sm border border-m3-outline bg-m3-surface text-xs font-semibold text-m3-onSurface text-center outline-none focus:border-m3-primary"
                            />
                            {examColumns.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveExamColumn(col.id)}
                                title="Hapus kolom ujian"
                                aria-label={`Hapus ${col.label}`}
                                className="w-7 h-7 inline-flex items-center justify-center rounded-m3-sm text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <span className="text-[10px] font-medium text-m3-onSurfaceVariant">
                            {col.isPortal ? "Dari Ujian Portal" : "Kolom Tambahan"}
                          </span>
                        </div>
                      </th>
                    ))}
                    <th className="p-3 font-semibold text-center w-28">
                      <div>Rata² Ujian</div>
                      <div className="text-[10px] font-normal">Bobot 40%</div>
                    </th>
                    <th className="p-3 font-semibold text-center w-32">
                      <div>Tugas Pekanan</div>
                      <div className="text-[10px] font-normal">Bobot 30%</div>
                    </th>
                    <th className="p-3 font-semibold text-center w-32">
                      <div>Kehadiran</div>
                      <div className="text-[10px] font-normal">Bobot 20%</div>
                    </th>
                    <th className="p-3 font-semibold text-center w-28">
                      <div>Adab</div>
                      <div className="text-[10px] font-normal">Bobot 10%</div>
                    </th>
                    <th className="p-3 font-semibold text-center w-36 bg-m3-surfaceContainer/60">
                      <div>Nilai Akhir</div>
                      <div className="text-[10px] font-normal">Masuk Rapot</div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outlineVariant">
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={examColumns.length + 7}
                        className="p-8 text-center text-m3-onSurfaceVariant"
                      >
                        Belum ada santri terdaftar pada kelas {selectedClass}.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, idx) => {
                      const ujianAvg = calculateAverageExamScore(
                        examColumns.map((col) => row.examScores[col.id] ?? null)
                      );
                      const finalScore = calculateSubjectGradebookFinalScore({
                        ujianAvg,
                        tugasScore: row.tugasScore,
                        kehadiranScore: row.kehadiranScore,
                        adabScore: row.adabScore,
                      });
                      const pred = getDiniyahPredicate(finalScore);
                      return (
                        <tr key={row.studentId} className="hover:bg-m3-surfaceLow/60 transition-colors">
                          <td className="p-3.5 text-center text-m3-onSurfaceVariant font-medium tabular-nums">
                            {idx + 1}.
                          </td>
                          <td className="p-3.5 font-semibold text-m3-onSurface">
                            {row.studentName}
                          </td>
                          {examColumns.map((col) => {
                            const val = row.examScores[col.id];
                            const portalVal = row.portalExamScores[col.id];
                            return (
                              <td key={col.id} className="p-2.5 text-center align-top">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.01"
                                  placeholder="-"
                                  value={val === null || val === undefined ? "" : val}
                                  onChange={(e) =>
                                    handleExamScoreChange(row.studentId, col.id, e.target.value)
                                  }
                                  aria-label={`${col.label} - ${row.studentName}`}
                                  className="w-24 min-h-[40px] px-2 py-1.5 rounded-m3-md border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                                />
                                {col.isPortal && (
                                  <div className="text-[10px] text-m3-onSurfaceVariant mt-1 tabular-nums">
                                    Portal: {portalVal !== null && portalVal !== undefined ? portalVal : "Kosong"}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="p-3 text-center font-bold text-m3-onSurface tabular-nums">
                            {ujianAvg}
                          </td>
                          <td className="p-2.5 text-center align-top">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={row.tugasScore}
                              onChange={(e) =>
                                handleComponentChange(row.studentId, "tugasScore", e.target.value)
                              }
                              aria-label={`Tugas Pekanan - ${row.studentName}`}
                              className="w-24 min-h-[40px] px-2 py-1.5 rounded-m3-md border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                            />
                            <div className="text-[10px] text-m3-onSurfaceVariant mt-1 tabular-nums">
                              {row.portalTugasTotal > 0
                                ? `Portal: ${row.portalTugasDone}/${row.portalTugasTotal} TAP (${row.portalTugasAvg})`
                                : "Belum ada TAP (100)"}
                            </div>
                          </td>
                          <td className="p-2.5 text-center align-top">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={row.kehadiranScore}
                              onChange={(e) =>
                                handleComponentChange(row.studentId, "kehadiranScore", e.target.value)
                              }
                              aria-label={`Kehadiran - ${row.studentName}`}
                              className="w-24 min-h-[40px] px-2 py-1.5 rounded-m3-md border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                            />
                            <div className="text-[10px] text-m3-onSurfaceVariant mt-1 tabular-nums">
                              Portal: {row.portalAttendanceScore}% ({row.portalAttSummary.hadir}H · {row.portalAttSummary.izin + row.portalAttSummary.sakit}I · {row.portalAttSummary.alpa}A)
                            </div>
                          </td>
                          <td className="p-2.5 text-center align-top">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={row.adabScore}
                              onChange={(e) =>
                                handleComponentChange(row.studentId, "adabScore", e.target.value)
                              }
                              aria-label={`Adab - ${row.studentName}`}
                              className="w-20 min-h-[40px] px-2 py-1.5 rounded-m3-md border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                            />
                          </td>
                          <td className="p-3 text-center bg-m3-surfaceContainer/40">
                            <div
                              className={`inline-flex flex-col items-center px-3 py-1.5 rounded-m3-md tabular-nums ${
                                finalScore < 60
                                  ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                  : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                              }`}
                            >
                              <span className="text-lg font-bold leading-tight">{finalScore}</span>
                              <span className="text-[11px] font-semibold">{pred.latin}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mobile & Tablet Reflow Cards (< lg) */}
          <section className="lg:hidden space-y-3">
            {rows.length === 0 ? (
              <div className="bg-m3-surface rounded-m3-xl border border-m3-outline p-6 text-center text-sm text-m3-onSurfaceVariant">
                Belum ada santri terdaftar pada kelas {selectedClass}.
              </div>
            ) : (
              rows.map((row, idx) => {
                const ujianAvg = calculateAverageExamScore(
                  examColumns.map((col) => row.examScores[col.id] ?? null)
                );
                const finalScore = calculateSubjectGradebookFinalScore({
                  ujianAvg,
                  tugasScore: row.tugasScore,
                  kehadiranScore: row.kehadiranScore,
                  adabScore: row.adabScore,
                });
                const pred = getDiniyahPredicate(finalScore);

                return (
                  <article
                    key={row.studentId}
                    className="bg-m3-surface rounded-m3-xl border border-m3-outline shadow-m3-1 p-4 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-m3-outlineVariant pb-3">
                      <div className="min-w-0">
                        <div className="text-xs text-m3-onSurfaceVariant tabular-nums">
                          Santri #{idx + 1}
                        </div>
                        <h3 className="font-bold text-base text-m3-onSurface truncate">
                          {row.studentName}
                        </h3>
                      </div>
                      <div
                        className={`shrink-0 px-3 py-1.5 rounded-m3-md text-right tabular-nums ${
                          finalScore < 60
                            ? "bg-m3-errorContainer text-m3-onErrorContainer"
                            : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                        }`}
                      >
                        <div className="text-lg font-bold leading-none">{finalScore}</div>
                        <div className="text-[11px] font-semibold mt-0.5">{pred.latin}</div>
                      </div>
                    </div>

                    {/* Multi-exam inputs */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-m3-onSurfaceVariant">
                        <span>Nilai Ujian (40%)</span>
                        <span className="text-m3-onSurface tabular-nums">
                          Rata-rata Ujian: {ujianAvg}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {examColumns.map((col, colIdx) => {
                          const val = row.examScores[col.id];
                          const portalVal = row.portalExamScores[col.id];
                          return (
                            <div
                              key={col.id}
                              className="p-2.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-semibold text-m3-onSurface truncate">
                                  {col.label || `Ujian ${colIdx + 1}`}
                                </span>
                                {examColumns.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveExamColumn(col.id)}
                                    aria-label={`Hapus ${col.label}`}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-m3-sm text-m3-onSurfaceVariant hover:text-m3-error"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step="0.01"
                                placeholder="-"
                                value={val === null || val === undefined ? "" : val}
                                onChange={(e) =>
                                  handleExamScoreChange(row.studentId, col.id, e.target.value)
                                }
                                className="w-full min-h-[44px] px-3 py-2 rounded-m3-sm border border-m3-outline bg-m3-surface text-base font-semibold text-m3-onSurface text-center tabular-nums outline-none focus:border-m3-primary"
                              />
                              {col.isPortal && (
                                <div className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                                  Portal: {portalVal !== null && portalVal !== undefined ? portalVal : "Kosong"}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Tugas, Kehadiran, Adab */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <label className="p-2.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline space-y-1 block">
                        <span className="block text-xs font-semibold text-m3-onSurface">
                          Tugas Pekanan (30%)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={row.tugasScore}
                          onChange={(e) =>
                            handleComponentChange(row.studentId, "tugasScore", e.target.value)
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-m3-sm border border-m3-outline bg-m3-surface text-base font-semibold text-m3-onSurface text-center tabular-nums outline-none focus:border-m3-primary"
                        />
                        <span className="block text-[11px] text-m3-onSurfaceVariant tabular-nums">
                          {row.portalTugasTotal > 0
                            ? `Portal: ${row.portalTugasDone}/${row.portalTugasTotal} TAP (${row.portalTugasAvg})`
                            : "Belum ada TAP (100)"}
                        </span>
                      </label>

                      <label className="p-2.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline space-y-1 block">
                        <span className="block text-xs font-semibold text-m3-onSurface">
                          Kehadiran (20%)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={row.kehadiranScore}
                          onChange={(e) =>
                            handleComponentChange(row.studentId, "kehadiranScore", e.target.value)
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-m3-sm border border-m3-outline bg-m3-surface text-base font-semibold text-m3-onSurface text-center tabular-nums outline-none focus:border-m3-primary"
                        />
                        <span className="block text-[11px] text-m3-onSurfaceVariant tabular-nums">
                          Portal: {row.portalAttendanceScore}% ({row.portalAttSummary.hadir}H · {row.portalAttSummary.izin + row.portalAttSummary.sakit}I · {row.portalAttSummary.alpa}A)
                        </span>
                      </label>

                      <label className="p-2.5 rounded-m3-md bg-m3-surfaceLow border border-m3-outline space-y-1 block">
                        <span className="block text-xs font-semibold text-m3-onSurface">
                          Adab (10%)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={row.adabScore}
                          onChange={(e) =>
                            handleComponentChange(row.studentId, "adabScore", e.target.value)
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-m3-sm border border-m3-outline bg-m3-surface text-base font-semibold text-m3-onSurface text-center tabular-nums outline-none focus:border-m3-primary"
                        />
                        <span className="block text-[11px] text-m3-onSurfaceVariant">
                          Penilaian guru mapel
                        </span>
                      </label>
                    </div>
                  </article>
                );
              })
            )}
          </section>

          {/* Sticky Bottom Save Action Bar */}
          <div className="sticky bottom-20 lg:bottom-4 z-20">
            <div className="bg-m3-surface border border-m3-outline shadow-m3-2 rounded-m3-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-m3-onSurfaceVariant">
                {isDirty ? (
                  <span className="font-semibold text-m3-tertiary">
                    Ada perubahan nilai yang belum disimpan ke Rapot SMA.
                  </span>
                ) : selectedSubject.savedDoc ? (
                  <span className="font-medium text-m3-secondary">
                    Semua nilai mapel ini sudah tersinkron dengan Buku Rapot SMA.
                  </span>
                ) : (
                  <span>
                    Periksa kolom Ujian, Tugas Pekanan, Kehadiran, dan Adab lalu klik Simpan untuk mengirim ke Rapot SMA.
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving || rows.length === 0}
                className="min-h-[44px] px-5 py-2.5 bg-mti-navy hover:opacity-95 text-white rounded-m3-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan &amp; Sinkronisasi...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan &amp; Sinkronkan ke Rapot SMA</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
