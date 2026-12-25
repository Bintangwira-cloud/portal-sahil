"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/ui";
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
  username?: string;
  studentName?: string;
  status?: string;
  date?: string;
  timestamp?: number;
}

interface LeaveSummaryRecord {
  id?: string;
  studentId?: string;
  username?: string;
  studentName?: string;
  startDate?: string;
  endDate?: string;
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
  taskScores: Record<string, number | null>;
  tugasScore: number;
  kehadiranScore: number;
  adabScore: number;
  portalExamScores: Record<string, number | null>;
  portalTaskScores: Record<string, number | null>;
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

function computeRowTugasAvg(
  row: Pick<DraftRowState, "taskScores" | "tugasScore" | "portalTugasTotal">,
  taskCols: SubjectGradebookExamColumn[]
): number {
  const values = taskCols.map((c) => row.taskScores[c.id] ?? null);
  const valid = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (valid.length > 0) {
    return calculateAverageExamScore(valid);
  }
  if (taskCols.some((c) => c.isPortal) || row.portalTugasTotal > 0) {
    return 0;
  }
  return clampScore(row.tugasScore);
}

function normalizeSmaClass(rawClass?: string, rawCategory?: string): SmaClassName | null {
  const normalized = normalizeClassName(rawClass || "", rawCategory);
  if (normalized === "SMA Kelas 1" || normalized === "SMA Kelas 2" || normalized === "SMA Kelas 3") {
    return normalized;
  }
  return null;
}

function buildStudentMatchKeys(st: StudentRecord): Set<string> {
  const keys = new Set<string>();
  if (st.id) keys.add(st.id);
  if (st.username) keys.add(st.username);
  if (st.name) keys.add(st.name.toLowerCase().trim());
  return keys;
}

export default function GuruInputNilaiMapelPage() {
  const { user } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const [recentlyAddedColId, setRecentlyAddedColId] = useState<string | null>(null);
  const columnHeaderInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!recentlyAddedColId) return;
    const rafId = window.requestAnimationFrame(() => {
      const el = columnHeaderInputRefs.current[recentlyAddedColId];
      if (el && el.offsetParent !== null) {
        el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        el.focus({ preventScroll: true });
        el.select();
      }
    });
    const timerId = window.setTimeout(() => {
      setRecentlyAddedColId(null);
    }, 1800);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [recentlyAddedColId]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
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
  const [selectedCanonicalKey, setSelectedCanonicalKey] = useState<string>("");

  const [examColumns, setExamColumns] = useState<SubjectGradebookExamColumn[]>([]);
  const [taskColumns, setTaskColumns] = useState<SubjectGradebookExamColumn[]>([]);
  const [rows, setRows] = useState<DraftRowState[]>([]);
  const [bulkAdabValue, setBulkAdabValue] = useState<string>("85");
  const [isDirty, setIsDirty] = useState(false);

  const isAdmin = user?.role === "admin";
  const isStaff = Boolean(
    user && (user.role === "admin" || user.role === "guru" || user.role === "wali_kelas")
  );

  const loadAllData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);

      try {
        const [datasetRes, gradebooksRes] = await Promise.all([
          getCachedRapotDatasetAction(forceRefresh),
          getSmaSubjectGradebooksAction(),
        ]);

        if (!datasetRes.success || !datasetRes.data) {
          const msg = datasetRes.error || "Gagal memuat data akademik portal.";
          setLoadError(msg);
          toastRef.current?.error(msg);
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
          toastRef.current?.error(gradebooksRes.error);
        }
      } catch (err) {
        console.error("Load subject gradebook error:", err);
        const msg = "Terjadi kesalahan saat memuat data nilai mapel. Klik Segarkan untuk mencoba lagi.";
        setLoadError(msg);
        toastRef.current?.error(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isStaff) return;
    loadAllData(false);
  }, [isStaff, loadAllData]);

  const studentsByClass = useMemo(() => {
    const grouped: Record<SmaClassName, StudentRecord[]> = {
      "SMA Kelas 1": [],
      "SMA Kelas 2": [],
      "SMA Kelas 3": [],
    };
    students.forEach((st) => {
      const normalized = normalizeSmaClass(st.className, st.category);
      if (normalized) grouped[normalized].push(st);
    });
    SMA_CLASSES.forEach((cls) => {
      grouped[cls].sort((a, b) => a.name.localeCompare(b.name));
    });
    return grouped;
  }, [students]);

  const savedById = useMemo(() => {
    const map = new Map<string, SubjectGradebookDoc>();
    savedGradebooks.forEach((docItem) => {
      map.set(docItem.id, docItem);
    });
    return map;
  }, [savedGradebooks]);

  const classAssignmentsByClass = useMemo(() => {
    const grouped: Record<SmaClassName, Assignment[]> = {
      "SMA Kelas 1": [],
      "SMA Kelas 2": [],
      "SMA Kelas 3": [],
    };

    SMA_CLASSES.forEach((cls) => {
      const equivalents = getEquivalentClasses(cls);
      const clsStudents = studentsByClass[cls];
      const studentIdSet = new Set(clsStudents.map((s) => s.id));
      const usernameSet = new Set(clsStudents.map((s) => s.username));

      grouped[cls] = assignments.filter((a) => {
        const rawSubject = (a.subject || a.quizTitle || "").trim();
        if (!rawSubject || isMapelUmum(rawSubject) || isTahfidzOrMutunSubject(rawSubject)) {
          return false;
        }
        if (matchesStudentTargetClass(a, equivalents, cls, "SMA")) {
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
    });

    return grouped;
  }, [assignments, answers, studentsByClass]);

  const subjectsByClass = useMemo(() => {
    const result: Record<SmaClassName, SubjectOption[]> = {
      "SMA Kelas 1": [],
      "SMA Kelas 2": [],
      "SMA Kelas 3": [],
    };

    SMA_CLASSES.forEach((cls) => {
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

      const upsertScheduleEntry = (
        canonicalKey: string,
        subjectKey: string,
        teacherName: string,
        teacherMatchesUser: boolean
      ) => {
        const existing = map.get(canonicalKey);
        if (!existing) {
          map.set(canonicalKey, {
            canonicalKey,
            subjectKey,
            fromSchedule: true,
            teachers: new Set(teacherName ? [teacherName] : []),
            isMine: teacherMatchesUser,
            examCount: 0,
            tugasCount: 0,
          });
        } else {
          existing.fromSchedule = true;
          if (subjectKey.length > existing.subjectKey.length) existing.subjectKey = subjectKey;
          if (teacherName) existing.teachers.add(teacherName);
          if (teacherMatchesUser) existing.isMine = true;
        }
      };

      const equivalentsLower = new Set(
        getEquivalentClasses(cls).map((c) => c.toLowerCase().trim())
      );

      // 1. Seed from weekly class schedules (authoritative subject & teacher ownership)
      schedules.forEach((sched) => {
        const rawClass = (sched.className || sched.angkatan || sched.kelas || "").trim();
        if (!rawClass) return;
        const schedClass = normalizeSmaClass(rawClass, sched.category || "SMA");
        if (schedClass !== cls && !equivalentsLower.has(rawClass.toLowerCase())) return;

        const slots = sched.slots;
        if (!slots || typeof slots !== "object" || Array.isArray(slots)) return;

        Object.values(slots).forEach((slotVal) => {
          if (!slotVal || typeof slotVal !== "object") return;
          const slotRec = slotVal as Record<string, unknown>;
          const subj = String(slotRec.subject || slotRec.mapel || "").trim();
          if (
            !subj ||
            isNonLessonScheduleSlot(subj) ||
            isMapelUmum(subj) ||
            isTahfidzOrMutunSubject(subj)
          ) {
            return;
          }

          const teacherName = String(slotRec.teacher || slotRec.teacherName || "").trim();
          const slotTeacherId = String(slotRec.teacherId || "").trim();
          const canonicalKey = getDiniyahCanonicalSubjectKey(subj);
          const teacherMatchesUser = Boolean(
            user &&
              ((slotTeacherId && slotTeacherId === user.id) ||
                (teacherName && isTeacherAssignedToSlot(teacherName, user, undefined, slotTeacherId)))
          );

          if (cls === "SMA Kelas 1" && canonicalKey === "khat-imla") {
            upsertScheduleEntry("khat", "Khat", teacherName, teacherMatchesUser);
            upsertScheduleEntry("imla", "Imla'", teacherName, teacherMatchesUser);
            return;
          }

          upsertScheduleEntry(canonicalKey, subj, teacherName, teacherMatchesUser);
        });
      });

      // 2. Merge subjects appearing in class assignments
      classAssignmentsByClass[cls].forEach((a) => {
        const rawSubject = (a.subject || a.quizTitle || "").trim();
        if (!rawSubject) return;
        const canonicalKey = getDiniyahCanonicalSubjectKey(rawSubject);
        const isUjian = isUjianAssignment(a);
        const teacherName = (a.teacherName || "").trim();
        const teacherMatchesUser = Boolean(
          user &&
            ((a.teacherId && a.teacherId === user.id) ||
              (teacherName && isTeacherAssignedToSlot(teacherName, user, undefined, a.teacherId)))
        );

        const targetKeys =
          cls === "SMA Kelas 1" && canonicalKey === "khat-imla"
            ? [
                { key: "khat", label: "Khat" },
                { key: "imla", label: "Imla'" },
              ]
            : [{ key: canonicalKey, label: rawSubject }];

        targetKeys.forEach(({ key, label }) => {
          const existing = map.get(key);
          if (!existing) {
            map.set(key, {
              canonicalKey: key,
              subjectKey: label,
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
      });

      // 3. Merge previously saved gradebook documents for this class
      savedGradebooks.forEach((gb) => {
        if (gb.className !== cls) return;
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
        const docId = buildSubjectGradebookDocId(cls, entry.canonicalKey);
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

      result[cls] = options;
    });

    return result;
  }, [schedules, classAssignmentsByClass, savedGradebooks, savedById, user]);

  // Teachers/wali kelas only see classes & subjects they actually teach.
  // Admin sees all 3 SMA classes and all Diniyyah subjects.
  const visibleSubjectsByClass = useMemo(() => {
    if (isAdmin) return subjectsByClass;
    return {
      "SMA Kelas 1": subjectsByClass["SMA Kelas 1"].filter((opt) => opt.isMine),
      "SMA Kelas 2": subjectsByClass["SMA Kelas 2"].filter((opt) => opt.isMine),
      "SMA Kelas 3": subjectsByClass["SMA Kelas 3"].filter((opt) => opt.isMine),
    };
  }, [isAdmin, subjectsByClass]);

  const availableClasses = useMemo(() => {
    if (isAdmin) return SMA_CLASSES;
    return SMA_CLASSES.filter((cls) => visibleSubjectsByClass[cls].length > 0);
  }, [isAdmin, visibleSubjectsByClass]);

  // Keep selectedClass valid for user's accessible classes
  useEffect(() => {
    if (availableClasses.length === 0) return;
    if (!availableClasses.includes(selectedClass)) {
      setSelectedClass(availableClasses[0]);
    }
  }, [availableClasses, selectedClass]);

  const visibleSubjectOptions = useMemo(
    () => visibleSubjectsByClass[selectedClass] || [],
    [visibleSubjectsByClass, selectedClass]
  );

  // Keep selectedCanonicalKey valid for current class
  useEffect(() => {
    if (visibleSubjectOptions.length === 0) {
      setSelectedCanonicalKey("");
      return;
    }
    if (!visibleSubjectOptions.some((opt) => opt.canonicalKey === selectedCanonicalKey)) {
      setSelectedCanonicalKey(visibleSubjectOptions[0].canonicalKey);
    }
  }, [visibleSubjectOptions, selectedCanonicalKey]);

  const classStudents = useMemo(
    () => studentsByClass[selectedClass] || [],
    [studentsByClass, selectedClass]
  );

  const classAssignments = useMemo(
    () => classAssignmentsByClass[selectedClass] || [],
    [classAssignmentsByClass, selectedClass]
  );

  const selectedSubject = useMemo(
    () => visibleSubjectOptions.find((opt) => opt.canonicalKey === selectedCanonicalKey) || null,
    [visibleSubjectOptions, selectedCanonicalKey]
  );

  // Pre-index attendance & leaves by id, username, and normalized name (matching admin/rapot)
  const attByStudentKey = useMemo(() => {
    const map = new Map<string, AttendanceSummaryRecord[]>();
    attendanceList.forEach((a) => {
      const keys = new Set<string>();
      if (a.studentId) keys.add(a.studentId);
      if (a.username) keys.add(a.username);
      if (a.studentName) keys.add(a.studentName.toLowerCase().trim());
      keys.forEach((k) => {
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(a);
      });
    });
    return map;
  }, [attendanceList]);

  const leavesByStudentKey = useMemo(() => {
    const map = new Map<string, LeaveSummaryRecord[]>();
    leaveList.forEach((l) => {
      const keys = new Set<string>();
      if (l.studentId) keys.add(l.studentId);
      if (l.username) keys.add(l.username);
      if (l.studentName) keys.add(l.studentName.toLowerCase().trim());
      keys.forEach((k) => {
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(l);
      });
    });
    return map;
  }, [leaveList]);

  const answersByStudentKey = useMemo(() => {
    const map = new Map<string, AnswerSummaryRecord[]>();
    answers.forEach((ans) => {
      const keys = new Set<string>();
      if (ans.studentId) keys.add(ans.studentId);
      if (ans.username) keys.add(ans.username);
      if (ans.studentName) keys.add(ans.studentName.toLowerCase().trim());
      keys.forEach((k) => {
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(ans);
      });
    });
    return map;
  }, [answers]);

  // Build live portal metrics & initialize editable state whenever class/subject/dataset changes
  const computePortalSnapshot = useCallback(
    (subjectOpt: SubjectOption) => {
      const matchingAssignments = classAssignments.filter((a) => {
        const assignCanonical = getDiniyahCanonicalSubjectKey(a.subject || a.quizTitle || "");
        if (assignCanonical === subjectOpt.canonicalKey) return true;
        if (
          selectedClass === "SMA Kelas 1" &&
          assignCanonical === "khat-imla" &&
          (subjectOpt.canonicalKey === "khat" || subjectOpt.canonicalKey === "imla")
        ) {
          return true;
        }
        return false;
      });

      const portalExams = matchingAssignments
        .filter((a) => isUjianAssignment(a))
        .sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
      const portalTugas = matchingAssignments
        .filter((a) => !isUjianAssignment(a))
        .sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));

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

      const portalTaskCols: SubjectGradebookExamColumn[] =
        portalTugas.length > 0
          ? portalTugas.map((t, idx) => ({
              id: `portal_tugas_${t.id || idx}`,
              label:
                portalTugas.length === 1
                  ? "Tugas 1 (Portal)"
                  : `Tugas ${idx + 1} (Portal)`,
              assignmentId: t.id,
              isPortal: true,
            }))
          : [
              {
                id: "manual_tugas_1",
                label: "Tugas 1",
                isPortal: false,
              },
            ];

      const studentSnapshots = classStudents.map((st) => {
        const matchKeys = buildStudentMatchKeys(st);

        const attMap = new Map<string, AttendanceSummaryRecord>();
        matchKeys.forEach((k) => {
          (attByStudentKey.get(k) || []).forEach((a) => {
            attMap.set(a.id || `${a.date || ""}_${a.studentId || ""}`, a);
          });
        });
        const myAtt = Array.from(attMap.values());

        const leaveMap = new Map<string, LeaveSummaryRecord>();
        matchKeys.forEach((k) => {
          (leavesByStudentKey.get(k) || []).forEach((l) => {
            leaveMap.set(l.id || `${l.startDate || l.date || ""}_${l.studentId || ""}`, l);
          });
        });
        const myLeaves = Array.from(leaveMap.values()).filter(
          (l) => !l.status || l.status === "approved" || l.status === "disetujui"
        );

        const attSummary = aggregateStudentAttendanceByDate(myAtt, myLeaves);
        const attScore = calculateAttendancePercentage(attSummary);

        const ansMap = new Map<string, AnswerSummaryRecord>();
        matchKeys.forEach((k) => {
          (answersByStudentKey.get(k) || []).forEach((ans) => {
            ansMap.set(ans.id || ans.assignmentId || `${ans.quizId || ""}_${st.id}`, ans);
          });
        });
        const stAnswers = Array.from(ansMap.values());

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

        const portalTaskScores: Record<string, number | null> = {};
        portalTaskCols.forEach((col, idx) => {
          const assignment = portalTugas[idx];
          if (!assignment) {
            portalTaskScores[col.id] = null;
            return;
          }
          const best = findBestStudentAnswer(stAnswers as never[], assignment as never);
          const sc = extractAnswerScore(best);
          portalTaskScores[col.id] = sc !== null ? clampScore(sc) : null;
        });

        return {
          student: st,
          attSummary,
          attScore,
          tugasAvg,
          tugasDone,
          tugasTotal: portalTugas.length,
          portalExamScores,
          portalTaskScores,
        };
      });

      return { portalExamCols, portalTaskCols, studentSnapshots };
    },
    [
      classAssignments,
      classStudents,
      selectedClass,
      attByStudentKey,
      leavesByStudentKey,
      answersByStudentKey,
    ]
  );

  const portalSnapshot = useMemo(
    () => (selectedSubject ? computePortalSnapshot(selectedSubject) : null),
    [selectedSubject, computePortalSnapshot]
  );

  const untrackedPortalExams = useMemo(() => {
    if (!portalSnapshot) return [] as SubjectGradebookExamColumn[];
    const trackedAssignmentIds = new Set(
      examColumns
        .filter((col) => col.isPortal && col.assignmentId)
        .map((col) => col.assignmentId as string)
    );
    return portalSnapshot.portalExamCols.filter(
      (col) => Boolean(col.isPortal && col.assignmentId && !trackedAssignmentIds.has(col.assignmentId))
    );
  }, [portalSnapshot, examColumns]);

  const untrackedPortalTasks = useMemo(() => {
    if (!portalSnapshot) return [] as SubjectGradebookExamColumn[];
    const trackedAssignmentIds = new Set(
      taskColumns
        .filter((col) => col.isPortal && col.assignmentId)
        .map((col) => col.assignmentId as string)
    );
    return portalSnapshot.portalTaskCols.filter(
      (col) => Boolean(col.isPortal && col.assignmentId && !trackedAssignmentIds.has(col.assignmentId))
    );
  }, [portalSnapshot, taskColumns]);

  useEffect(() => {
    if (!selectedSubject || !portalSnapshot) {
      setExamColumns([]);
      setTaskColumns([]);
      setRows([]);
      setIsDirty(false);
      return;
    }

    const { portalExamCols, portalTaskCols, studentSnapshots } = portalSnapshot;
    const saved = selectedSubject.savedDoc;

    const activeCols =
      saved && saved.examColumns.length > 0 ? saved.examColumns : portalExamCols;
    const activeTaskCols =
      saved && Array.isArray(saved.taskColumns) && saved.taskColumns.length > 0
        ? saved.taskColumns
        : portalTaskCols;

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

      const resolvedTaskScores: Record<string, number | null> = {};
      activeTaskCols.forEach((col, idx) => {
        if (savedEntry?.taskScores && col.id in savedEntry.taskScores) {
          resolvedTaskScores[col.id] = savedEntry.taskScores[col.id];
        } else if (
          savedEntry &&
          !savedEntry.taskScores &&
          !col.isPortal &&
          activeTaskCols.length === 1 &&
          idx === 0
        ) {
          resolvedTaskScores[col.id] = savedEntry.tugasScore;
        } else {
          resolvedTaskScores[col.id] = snap.portalTaskScores[col.id] ?? null;
        }
      });

      return {
        studentId: snap.student.id,
        studentName: snap.student.name,
        examScores: resolvedExamScores,
        taskScores: resolvedTaskScores,
        tugasScore: savedEntry ? savedEntry.tugasScore : snap.tugasAvg,
        kehadiranScore: savedEntry ? savedEntry.kehadiranScore : snap.attScore,
        adabScore: savedEntry ? savedEntry.adabScore : 85,
        portalExamScores: snap.portalExamScores,
        portalTaskScores: snap.portalTaskScores,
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
    setTaskColumns(activeTaskCols);
    setRows(initialRows);
    setIsDirty(false);
  }, [selectedSubject, portalSnapshot]);

  const handleSelectClass = (cls: SmaClassName) => {
    if (cls === selectedClass) return;
    if (isDirty && !confirm("Perubahan nilai belum disimpan. Yakin ingin pindah tanpa menyimpan?")) {
      return;
    }
    setSelectedClass(cls);
  };

  const handleSelectSubject = (canonicalKey: string) => {
    if (canonicalKey === selectedCanonicalKey) return;
    if (isDirty && !confirm("Perubahan nilai belum disimpan. Yakin ingin pindah tanpa menyimpan?")) {
      return;
    }
    setSelectedCanonicalKey(canonicalKey);
  };

  const handleAddExamColumn = () => {
    if (examColumns.length >= 12) {
      toast?.error("Maksimal 12 kolom ujian.");
      return;
    }
    const nextNum = examColumns.length + 1;
    const label = `Ujian ${nextNum}`;
    const newColId = `manual_ujian_${Date.now()}`;
    setExamColumns((prev) => [
      ...prev,
      { id: newColId, label, isPortal: false },
    ]);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        examScores: { ...row.examScores, [newColId]: null },
      }))
    );
    setIsDirty(true);
    setRecentlyAddedColId(newColId);
    toast?.success(`Kolom ${label} ditambahkan.`);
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

  const handleAddTaskColumn = () => {
    if (taskColumns.length >= 12) {
      toast?.error("Maksimal 12 kolom tugas.");
      return;
    }
    const nextNum = taskColumns.length + 1;
    const label = `Tugas ${nextNum}`;
    const newColId = `manual_tugas_${Date.now()}`;
    setTaskColumns((prev) => [
      ...prev,
      { id: newColId, label, isPortal: false },
    ]);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        taskScores: { ...row.taskScores, [newColId]: null },
      }))
    );
    setIsDirty(true);
    setRecentlyAddedColId(newColId);
    toast?.success(`Kolom ${label} ditambahkan.`);
  };

  const handleRenameTaskColumn = (colId: string, label: string) => {
    setTaskColumns((prev) =>
      prev.map((col) => (col.id === colId ? { ...col, label } : col))
    );
    setIsDirty(true);
  };

  const handleRemoveTaskColumn = (colId: string) => {
    if (taskColumns.length <= 1) {
      toast?.error("Minimal harus ada 1 kolom tugas.");
      return;
    }
    setTaskColumns((prev) => prev.filter((col) => col.id !== colId));
    setRows((prev) =>
      prev.map((row) => {
        const nextScores = { ...row.taskScores };
        delete nextScores[colId];
        return { ...row, taskScores: nextScores };
      })
    );
    setIsDirty(true);
  };

  const handleTaskScoreChange = (studentId: string, colId: string, rawVal: string) => {
    const parsedVal: number | null =
      rawVal.trim() === "" ? null : clampScore(Number(rawVal));
    setRows((prev) =>
      prev.map((row) =>
        row.studentId === studentId
          ? {
              ...row,
              taskScores: { ...row.taskScores, [colId]: parsedVal },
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
    toast?.success(`Nilai Adab ${numeric} diterapkan ke ${rows.length} santri.`);
  };

  const handlePullPortalValues = () => {
    if (!selectedSubject || !portalSnapshot) return;
    const { portalExamCols, portalTaskCols, studentSnapshots } = portalSnapshot;
    const snapMap = new Map(studentSnapshots.map((s) => [s.student.id, s]));

    // Preserve extra manual columns the teacher added, alongside fresh portal columns
    const manualExamExtras = examColumns.filter((col) => !col.isPortal);
    const mergedExamCols = [...portalExamCols.filter((c) => c.isPortal), ...manualExamExtras];
    const finalExamCols = mergedExamCols.length > 0 ? mergedExamCols : portalExamCols;

    const manualTaskExtras = taskColumns.filter((col) => !col.isPortal);
    const mergedTaskCols = [...portalTaskCols.filter((c) => c.isPortal), ...manualTaskExtras];
    const finalTaskCols = mergedTaskCols.length > 0 ? mergedTaskCols : portalTaskCols;

    setExamColumns(finalExamCols);
    setTaskColumns(finalTaskCols);
    setRows((prev) =>
      prev.map((row) => {
        const snap = snapMap.get(row.studentId);
        if (!snap) return row;
        const nextExamScores: Record<string, number | null> = {};
        finalExamCols.forEach((col) => {
          if (col.isPortal) {
            nextExamScores[col.id] = snap.portalExamScores[col.id] ?? null;
          } else {
            nextExamScores[col.id] = row.examScores[col.id] ?? null;
          }
        });
        const nextTaskScores: Record<string, number | null> = {};
        finalTaskCols.forEach((col) => {
          if (col.isPortal) {
            nextTaskScores[col.id] = snap.portalTaskScores[col.id] ?? null;
          } else {
            nextTaskScores[col.id] = row.taskScores[col.id] ?? null;
          }
        });
        return {
          ...row,
          examScores: nextExamScores,
          taskScores: nextTaskScores,
          tugasScore: snap.tugasAvg,
          kehadiranScore: snap.attScore,
          portalExamScores: snap.portalExamScores,
          portalTaskScores: snap.portalTaskScores,
          portalTugasAvg: snap.tugasAvg,
          portalTugasDone: snap.tugasDone,
          portalTugasTotal: snap.tugasTotal,
          portalAttendanceScore: snap.attScore,
        };
      })
    );
    setIsDirty(true);
    toast?.success("Nilai Ujian, Tugas Pekanan, dan Kehadiran ditarik ulang dari portal.");
  };

  const handlePullNewPortalItems = () => {
    if (!portalSnapshot || (untrackedPortalExams.length === 0 && untrackedPortalTasks.length === 0)) return;
    const snapMap = new Map(portalSnapshot.studentSnapshots.map((s) => [s.student.id, s]));

    // Keep existing manual & tracked columns, remove untouched empty placeholder manual columns
    const hasOnlyExamPlaceholder =
      untrackedPortalExams.length > 0 &&
      examColumns.length === 1 &&
      examColumns[0].id === "manual_ujian_1" &&
      rows.every((r) => r.examScores["manual_ujian_1"] === null || r.examScores["manual_ujian_1"] === undefined);

    const hasOnlyTaskPlaceholder =
      untrackedPortalTasks.length > 0 &&
      taskColumns.length === 1 &&
      taskColumns[0].id === "manual_tugas_1" &&
      rows.every((r) => r.taskScores["manual_tugas_1"] === null || r.taskScores["manual_tugas_1"] === undefined);

    const updatedExamCols = untrackedPortalExams.length > 0
      ? [...(hasOnlyExamPlaceholder ? [] : examColumns), ...untrackedPortalExams]
      : examColumns;

    const updatedTaskCols = untrackedPortalTasks.length > 0
      ? [...(hasOnlyTaskPlaceholder ? [] : taskColumns), ...untrackedPortalTasks]
      : taskColumns;

    setExamColumns(updatedExamCols);
    setTaskColumns(updatedTaskCols);
    setRows((prev) =>
      prev.map((row) => {
        const snap = snapMap.get(row.studentId);
        if (!snap) return row;

        const nextExamScores: Record<string, number | null> = hasOnlyExamPlaceholder ? {} : { ...row.examScores };
        untrackedPortalExams.forEach((col) => {
          nextExamScores[col.id] = snap.portalExamScores[col.id] ?? null;
        });

        const nextTaskScores: Record<string, number | null> = hasOnlyTaskPlaceholder ? {} : { ...row.taskScores };
        untrackedPortalTasks.forEach((col) => {
          nextTaskScores[col.id] = snap.portalTaskScores[col.id] ?? null;
        });

        return {
          ...row,
          examScores: nextExamScores,
          taskScores: nextTaskScores,
          portalExamScores: snap.portalExamScores,
          portalTaskScores: snap.portalTaskScores,
        };
      })
    );
    setIsDirty(true);
    toast?.success(
      `${untrackedPortalExams.length + untrackedPortalTasks.length} penilaian portal baru ditambahkan.`
    );
  };

  const handleSave = async () => {
    if (!selectedSubject || rows.length === 0) return;
    const cleanedCols = examColumns.map((col, idx) => ({
      ...col,
      label: col.label.trim() || `Ujian ${idx + 1}`,
    }));
    const cleanedTaskCols = taskColumns.map((col, idx) => ({
      ...col,
      label: col.label.trim() || `Tugas ${idx + 1}`,
    }));

    setSaving(true);
    try {
      const res = await saveSubjectGradebookAction({
        className: selectedClass,
        subjectKey: selectedSubject.subjectKey,
        lessonName: selectedSubject.lessonName,
        bookName: selectedSubject.bookName || selectedSubject.lessonName,
        examColumns: cleanedCols,
        taskColumns: cleanedTaskCols,
        entries: rows.map((row) => ({
          studentId: row.studentId,
          studentName: row.studentName,
          examScores: row.examScores,
          taskScores: row.taskScores,
          tugasScore: computeRowTugasAvg(row, cleanedTaskCols),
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
      const tugasAvg = computeRowTugasAvg(row, taskColumns);
      const finalScore = calculateSubjectGradebookFinalScore({
        ujianAvg,
        tugasScore: tugasAvg,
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
  }, [rows, examColumns, taskColumns]);

  if (!user) return null;

  if (!isStaff) {
    return (
      <div className="p-6 text-center text-sm text-m3-onSurfaceVariant">
        Halaman ini hanya tersedia untuk Pengajar, Wali Kelas, dan Admin.
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 flex flex-col gap-4 pb-36 md:pb-16">
      <div className="flex items-center">
        <Link
          href={isAdmin ? "/dashboard/admin/akademik" : "/dashboard/guru/akademik"}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy rounded-md px-1 py-1 min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Akademik</span>
        </Link>
      </div>

      <PageHeader
        title="Input Nilai Mapel SMA"
        subtitle="Bobot nilai rapot: Ujian 40% · Tugas 30% · Kehadiran 20% · Adab 10%."
        icon={<ClipboardCheck className="w-5 h-5" />}
        actions={
          <>
            <button
              type="button"
              onClick={() => loadAllData(true)}
              disabled={refreshing}
              className="min-h-[40px] px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Menyegarkan..." : "Segarkan"}</span>
            </button>
            <Link
              href="/dashboard/admin/rapot?jenjang=sma"
              className="min-h-[40px] px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
            >
              <span>Rapot SMA</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="bg-m3-surface rounded-m3-lg border border-m3-outline p-6 text-sm text-m3-onSurfaceVariant flex items-center gap-2.5">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>Memuat jadwal mengajar SMA, data santri, dan nilai portal...</span>
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="bg-m3-surface rounded-m3-lg border border-m3-error p-5 space-y-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-m3-error font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadAllData(true)}
            className="min-h-[40px] px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline rounded-m3-md text-xs sm:text-sm font-semibold text-m3-onSurface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
          >
            Coba Muat Ulang
          </button>
        </div>
      ) : availableClasses.length === 0 ? (
        <section className="bg-m3-surface rounded-m3-lg border border-m3-outline p-6 space-y-3">
          <h2 className="text-base font-semibold text-m3-onSurface">
            Belum ada mata pelajaran SMA yang terhubung ke akun Anda
          </h2>
          <p className="text-sm text-m3-onSurfaceVariant leading-relaxed">
            Halaman ini menampilkan mata pelajaran Diniyyah SMA sesuai jadwal mengajar dan tugas atas nama Anda ({user.name}). Jika jadwal atau tugas baru saja diperbarui, klik Segarkan atau hubungi Admin agar nama pengajar pada Jadwal SMA disamakan.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => loadAllData(true)}
              className="min-h-[40px] px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline rounded-m3-md text-xs sm:text-sm font-semibold text-m3-onSurface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
            >
              Segarkan Data
            </button>
            <Link
              href="/dashboard/guru/akademik"
              className="min-h-[40px] px-4 py-2 bg-mti-navy text-white rounded-m3-md text-xs sm:text-sm font-semibold inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
            >
              Kembali ke Akademik
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Compact Class & Subject Selector */}
          <section className="bg-m3-surface rounded-m3-lg border border-m3-outline p-3.5 sm:p-4 space-y-3">
            {availableClasses.length > 1 ? (
              <div
                className="flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Pilih Kelas SMA"
              >
                {availableClasses.map((cls) => {
                  const active = selectedClass === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectClass(cls)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-m3-md text-xs sm:text-sm font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy ${
                        active
                          ? "bg-mti-navy text-white border-mti-navy"
                          : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:text-m3-onSurface"
                      }`}
                    >
                      <span>{cls}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          active ? "text-white/80" : "text-m3-onSurfaceVariant"
                        }`}
                      >
                        · {studentsByClass[cls].length} santri
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs sm:text-sm font-semibold text-m3-onSurface tabular-nums">
                {selectedClass} · {classStudents.length} santri
              </div>
            )}

            {visibleSubjectOptions.length === 0 ? (
              <div className="p-4 rounded-m3-md bg-m3-surfaceLow border border-m3-outline text-xs sm:text-sm text-m3-onSurfaceVariant">
                Belum ada mata pelajaran Diniyyah terdaftar untuk {selectedClass}. Tambahkan jadwal atau tugas kelas terlebih dahulu agar daftar mapel muncul di sini.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih Mata Pelajaran">
                {visibleSubjectOptions.map((opt) => {
                  const active = opt.canonicalKey === selectedCanonicalKey;
                  return (
                    <button
                      key={opt.canonicalKey}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectSubject(opt.canonicalKey)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-m3-md border text-xs sm:text-sm font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy ${
                        active
                          ? "bg-mti-navy text-white border-mti-navy"
                          : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:bg-m3-surfaceContainer/70"
                      }`}
                    >
                      <span>{opt.lessonName}</span>
                      {!opt.fromSchedule && (
                        <span
                          className={`text-[11px] ${
                            active ? "text-white/80" : "text-m3-onSurfaceVariant"
                          }`}
                        >
                          (Non-jadwal)
                        </span>
                      )}
                      {opt.savedDoc && (
                        <CheckCircle2
                          aria-label="Sudah tersimpan di rapot"
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? "text-white" : "text-m3-secondary"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Selected Subject Workspace */}
          {selectedSubject && (
            <section className="bg-m3-surface rounded-m3-lg border border-m3-outline p-3.5 sm:p-4 space-y-3.5">
              {/* Subject Meta + Inline Summary */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-m3-outlineVariant pb-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <BookOpen className="w-4 h-4 text-mti-navy dark:text-blue-400 shrink-0" />
                    <h2 className="text-base sm:text-lg font-bold text-m3-onSurface break-words">
                      {selectedSubject.lessonName}
                    </h2>
                    {selectedSubject.bookName !== selectedSubject.lessonName && (
                      <span className="text-xs sm:text-sm text-m3-onSurfaceVariant">
                        ({selectedSubject.bookName})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-m3-onSurfaceVariant">
                    {isAdmin && (
                      <span>
                        Pengajar:{" "}
                        <strong className="text-m3-onSurface">
                          {selectedSubject.scheduledTeachers.length > 0
                            ? selectedSubject.scheduledTeachers.join(", ")
                            : "-"}
                        </strong>
                      </span>
                    )}
                    {selectedSubject.savedDoc ? (
                      <span className="text-m3-secondary font-medium tabular-nums">
                        Tersimpan{" "}
                        {new Date(selectedSubject.savedDoc.updatedAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        oleh {selectedSubject.savedDoc.updatedByName}
                      </span>
                    ) : (
                      <span>Belum disimpan ke rapot</span>
                    )}
                  </div>
                </div>

                <div className="text-xs sm:text-sm font-medium text-m3-onSurfaceVariant tabular-nums">
                  <span className="text-m3-onSurface font-semibold">{rows.length} santri</span>
                  <span> · Rata-rata </span>
                  <span className="text-m3-onSurface font-semibold">
                    {computedSummary.classAverage} ({getDiniyahPredicate(computedSummary.classAverage).latin})
                  </span>
                  <span> · {computedSummary.passedCount} tuntas</span>
                </div>
              </div>

              {/* Polite non-schedule subject note */}
              {!selectedSubject.fromSchedule && (
                <div
                  role="note"
                  className="rounded-m3-md border border-m3-outline bg-m3-tertiaryContainer/45 text-m3-onTertiaryContainer px-3 py-2 flex items-start gap-2 text-xs"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Mapel ini berasal dari tugas atau ujian kelas (belum ada di jadwal mingguan). Pastikan nama mapel sudah sesuai sebelum menyimpan.
                  </span>
                </div>
              )}

              {/* New portal exams/tasks alert after gradebook save */}
              {(untrackedPortalExams.length > 0 || untrackedPortalTasks.length > 0) && (
                <div
                  role="status"
                  className="rounded-m3-md border border-m3-outline bg-m3-primaryContainer/40 text-m3-onPrimaryContainer px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span>
                    Terdeteksi{" "}
                    {untrackedPortalExams.length > 0 ? `${untrackedPortalExams.length} ujian` : ""}
                    {untrackedPortalExams.length > 0 && untrackedPortalTasks.length > 0 ? " dan " : ""}
                    {untrackedPortalTasks.length > 0 ? `${untrackedPortalTasks.length} tugas` : ""}{" "}
                    portal baru yang belum masuk tabel nilai ini.
                  </span>
                  <button
                    type="button"
                    onClick={handlePullNewPortalItems}
                    className="min-h-[34px] px-3 py-1 rounded-m3-sm bg-mti-navy text-white font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                  >
                    Tarik Data Baru
                  </button>
                </div>
              )}

              {/* Single-row Action Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddExamColumn}
                    disabled={examColumns.length >= 12}
                    className="min-h-[40px] px-3 py-1.5 rounded-m3-md bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Ujian</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddTaskColumn}
                    disabled={taskColumns.length >= 12}
                    className="min-h-[40px] px-3 py-1.5 rounded-m3-md bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Tugas</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePullPortalValues}
                    className="min-h-[40px] px-3 py-1.5 rounded-m3-md bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Tarik Ulang Portal</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="bulk-adab-input"
                    className="text-xs font-semibold text-m3-onSurfaceVariant"
                  >
                    Adab semua:
                  </label>
                  <input
                    id="bulk-adab-input"
                    type="number"
                    min={0}
                    max={100}
                    value={bulkAdabValue}
                    onChange={(e) => setBulkAdabValue(e.target.value)}
                    className="w-16 min-h-[40px] px-2 py-1 rounded-m3-md border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-sm text-m3-onSurface tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                  />
                  <button
                    type="button"
                    onClick={handleApplyBulkAdab}
                    className="min-h-[40px] px-3 py-1.5 rounded-m3-md bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline text-xs sm:text-sm font-semibold text-m3-onSurface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                  >
                    Terapkan
                  </button>
                </div>
              </div>

              {/* Desktop Matrix Table (lg+) */}
              <div className="hidden lg:block rounded-m3-md border border-m3-outline overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant border-b border-m3-outline">
                      <tr>
                        <th className="p-3 font-semibold w-12 text-center">No</th>
                        <th className="p-3 font-semibold min-w-[190px]">Nama Santri</th>
                        {examColumns.map((col, colIdx) => (
                          <th key={col.id} className="p-2.5 font-semibold text-center min-w-[132px]">
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-1 w-full">
                                <input
                                  ref={(el) => {
                                    columnHeaderInputRefs.current[col.id] = el;
                                  }}
                                  type="text"
                                  value={col.label}
                                  aria-label={`Nama kolom ujian ${colIdx + 1}`}
                                  onChange={(e) => handleRenameExamColumn(col.id, e.target.value)}
                                  className={`w-full min-h-[32px] px-2 py-1 rounded-m3-sm border border-m3-outline text-xs font-semibold text-m3-onSurface text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy ${
                                    recentlyAddedColId === col.id
                                      ? "ring-2 ring-mti-navy bg-m3-primaryContainer/30"
                                      : "bg-m3-surface"
                                  }`}
                                />
                                {examColumns.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveExamColumn(col.id)}
                                    title="Hapus kolom ujian"
                                    aria-label={`Hapus ${col.label}`}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-m3-sm text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <span className="text-[10px] font-medium text-m3-onSurfaceVariant">
                                {col.isPortal ? "Ujian Portal" : "Manual"}
                              </span>
                            </div>
                          </th>
                        ))}
                        <th className="p-2.5 font-semibold text-center w-28">
                          <div className="inline-flex items-center justify-center gap-1">
                            <span>Rata² Ujian</span>
                            <button
                              type="button"
                              onClick={handleAddExamColumn}
                              disabled={examColumns.length >= 12}
                              title="Tambah kolom ujian"
                              aria-label="Tambah kolom ujian"
                              className="w-6 h-6 inline-flex items-center justify-center rounded-m3-sm border border-m3-outline bg-m3-surface hover:bg-m3-outlineVariant text-m3-onSurface cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] font-normal">40%</div>
                        </th>
                        {taskColumns.map((col, colIdx) => (
                          <th key={col.id} className="p-2.5 font-semibold text-center min-w-[132px]">
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-1 w-full">
                                <input
                                  ref={(el) => {
                                    columnHeaderInputRefs.current[col.id] = el;
                                  }}
                                  type="text"
                                  value={col.label}
                                  aria-label={`Nama kolom tugas ${colIdx + 1}`}
                                  onChange={(e) => handleRenameTaskColumn(col.id, e.target.value)}
                                  className={`w-full min-h-[32px] px-2 py-1 rounded-m3-sm border border-m3-outline text-xs font-semibold text-m3-onSurface text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy ${
                                    recentlyAddedColId === col.id
                                      ? "ring-2 ring-mti-navy bg-m3-primaryContainer/30"
                                      : "bg-m3-surface"
                                  }`}
                                />
                                {taskColumns.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTaskColumn(col.id)}
                                    title="Hapus kolom tugas"
                                    aria-label={`Hapus ${col.label}`}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-m3-sm text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <span className="text-[10px] font-medium text-m3-onSurfaceVariant">
                                {col.isPortal ? "Tugas Portal" : "Manual"}
                              </span>
                            </div>
                          </th>
                        ))}
                        <th className="p-2.5 font-semibold text-center w-28">
                          <div className="inline-flex items-center justify-center gap-1">
                            <span>Rata² Tugas</span>
                            <button
                              type="button"
                              onClick={handleAddTaskColumn}
                              disabled={taskColumns.length >= 12}
                              title="Tambah kolom tugas"
                              aria-label="Tambah kolom tugas"
                              className="w-6 h-6 inline-flex items-center justify-center rounded-m3-sm border border-m3-outline bg-m3-surface hover:bg-m3-outlineVariant text-m3-onSurface cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] font-normal">30%</div>
                        </th>
                        <th className="p-2.5 font-semibold text-center w-28">
                          <div>Kehadiran</div>
                          <div className="text-[10px] font-normal">20%</div>
                        </th>
                        <th className="p-2.5 font-semibold text-center w-24">
                          <div>Adab</div>
                          <div className="text-[10px] font-normal">10%</div>
                        </th>
                        <th className="p-2.5 font-semibold text-center w-32 bg-m3-surfaceContainer/60">
                          <div>Nilai Akhir</div>
                          <div className="text-[10px] font-normal">Rapot</div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-m3-outlineVariant">
                      {rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={examColumns.length + taskColumns.length + 7}
                            className="p-6 text-center text-sm text-m3-onSurfaceVariant"
                          >
                            Belum ada santri aktif pada {selectedClass}. Tambahkan data santri di menu Pengguna jika kelas ini seharusnya memiliki santri.
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, idx) => {
                          const ujianAvg = calculateAverageExamScore(
                            examColumns.map((col) => row.examScores[col.id] ?? null)
                          );
                          const tugasAvg = computeRowTugasAvg(row, taskColumns);
                          const finalScore = calculateSubjectGradebookFinalScore({
                            ujianAvg,
                            tugasScore: tugasAvg,
                            kehadiranScore: row.kehadiranScore,
                            adabScore: row.adabScore,
                          });
                          const pred = getDiniyahPredicate(finalScore);
                          return (
                            <tr key={row.studentId} className="hover:bg-m3-surfaceLow/60 transition-colors">
                              <td className="p-3 text-center text-m3-onSurfaceVariant font-medium tabular-nums">
                                {idx + 1}.
                              </td>
                              <td className="p-3 font-semibold text-m3-onSurface">
                                {row.studentName}
                              </td>
                              {examColumns.map((col) => {
                                const val = row.examScores[col.id];
                                const portalVal = row.portalExamScores[col.id];
                                return (
                                  <td key={col.id} className="p-2 text-center align-top">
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
                                      className="w-20 min-h-[38px] px-2 py-1 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                                    />
                                    {col.isPortal && (
                                      <div className="text-[10px] text-m3-onSurfaceVariant mt-1 tabular-nums">
                                        Portal: {portalVal !== null && portalVal !== undefined ? portalVal : "Kosong"}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="p-2.5 text-center font-bold text-m3-onSurface tabular-nums">
                                {ujianAvg}
                              </td>
                              {taskColumns.map((col) => {
                                const val = row.taskScores[col.id];
                                const portalVal = row.portalTaskScores[col.id];
                                return (
                                  <td key={col.id} className="p-2 text-center align-top">
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      step="0.01"
                                      placeholder={!col.isPortal && row.portalTugasTotal === 0 ? "100" : "-"}
                                      value={val === null || val === undefined ? "" : val}
                                      onChange={(e) =>
                                        handleTaskScoreChange(row.studentId, col.id, e.target.value)
                                      }
                                      aria-label={`${col.label} - ${row.studentName}`}
                                      className="w-20 min-h-[38px] px-2 py-1 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                                    />
                                    {col.isPortal && (
                                      <div className="text-[10px] text-m3-onSurfaceVariant mt-1 tabular-nums">
                                        Portal: {portalVal !== null && portalVal !== undefined ? portalVal : "Kosong"}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="p-2.5 text-center font-bold text-m3-onSurface tabular-nums">
                                {tugasAvg}
                              </td>
                              <td className="p-2 text-center align-top">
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
                                  className="w-20 min-h-[38px] px-2 py-1 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                                />
                                <div className="text-[10px] text-m3-onSurfaceVariant mt-1 tabular-nums">
                                  {row.portalAttendanceScore}% ({row.portalAttSummary.hadir}H · {row.portalAttSummary.izin + row.portalAttSummary.sakit}I · {row.portalAttSummary.alpa}A)
                                </div>
                              </td>
                              <td className="p-2 text-center align-top">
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
                                  className="w-20 min-h-[38px] px-2 py-1 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-center font-semibold text-m3-onSurface tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                                />
                              </td>
                              <td className="p-2.5 text-center bg-m3-surfaceContainer/40">
                                <div
                                  className={`inline-flex flex-col items-center px-2.5 py-1 rounded-m3-sm tabular-nums ${
                                    finalScore < 60
                                      ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                      : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                  }`}
                                >
                                  <span className="text-base font-bold leading-tight">{finalScore}</span>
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
              </div>

              {/* Mobile & Tablet Reflow Cards (< lg) */}
              <div className="lg:hidden space-y-2.5">
                {rows.length === 0 ? (
                  <div className="rounded-m3-md border border-m3-outline p-5 text-center text-sm text-m3-onSurfaceVariant">
                    Belum ada santri aktif pada {selectedClass}.
                  </div>
                ) : (
                  rows.map((row, idx) => {
                    const ujianAvg = calculateAverageExamScore(
                      examColumns.map((col) => row.examScores[col.id] ?? null)
                    );
                    const tugasAvg = computeRowTugasAvg(row, taskColumns);
                    const finalScore = calculateSubjectGradebookFinalScore({
                      ujianAvg,
                      tugasScore: tugasAvg,
                      kehadiranScore: row.kehadiranScore,
                      adabScore: row.adabScore,
                    });
                    const pred = getDiniyahPredicate(finalScore);

                    return (
                      <article
                        key={row.studentId}
                        className="rounded-m3-md border border-m3-outline bg-m3-surfaceLow/40 p-3.5 space-y-3 min-w-0"
                      >
                        <div className="flex items-center justify-between gap-2.5 border-b border-m3-outlineVariant pb-2.5">
                          <div className="min-w-0">
                            <h3 className="font-semibold text-sm text-m3-onSurface truncate">
                              {idx + 1}. {row.studentName}
                            </h3>
                            <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                              Ujian {ujianAvg} · Tugas {tugasAvg}
                            </p>
                          </div>
                          <div
                            className={`shrink-0 px-2.5 py-1 rounded-m3-sm text-right tabular-nums ${
                              finalScore < 60
                                ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                            }`}
                          >
                            <div className="text-base font-bold leading-tight">{finalScore}</div>
                            <div className="text-[11px] font-semibold">{pred.latin}</div>
                          </div>
                        </div>

                        {/* Multi-exam section */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-m3-onSurface tabular-nums">
                              Ujian (40%) · Rata² {ujianAvg}
                            </span>
                            <button
                              type="button"
                              onClick={handleAddExamColumn}
                              disabled={examColumns.length >= 12}
                              className="min-h-[30px] px-2 py-1 rounded-m3-sm bg-m3-surface border border-m3-outline text-[11px] font-semibold text-m3-onSurface inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Ujian</span>
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {examColumns.map((col, colIdx) => {
                              const val = row.examScores[col.id];
                              const portalVal = row.portalExamScores[col.id];
                              return (
                                <div
                                  key={col.id}
                                  className={`p-2 rounded-m3-sm border border-m3-outline space-y-1 min-w-0 ${
                                    recentlyAddedColId === col.id
                                      ? "ring-2 ring-mti-navy bg-m3-primaryContainer/30"
                                      : "bg-m3-surface"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-medium text-m3-onSurface truncate">
                                      {col.label || `Ujian ${colIdx + 1}`}
                                    </span>
                                    {examColumns.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveExamColumn(col.id)}
                                        aria-label={`Hapus ${col.label}`}
                                        className="w-7 h-7 inline-flex items-center justify-center rounded-m3-sm text-m3-onSurfaceVariant hover:text-m3-error shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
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
                                    aria-label={`${col.label} - ${row.studentName}`}
                                    className="w-full min-h-[44px] px-2.5 py-1.5 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-base font-semibold text-m3-onSurface text-center tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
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

                        {/* Multi-task section */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-m3-onSurface tabular-nums">
                              Tugas (30%) · Rata² {tugasAvg}
                            </span>
                            <button
                              type="button"
                              onClick={handleAddTaskColumn}
                              disabled={taskColumns.length >= 12}
                              className="min-h-[30px] px-2 py-1 rounded-m3-sm bg-m3-surface border border-m3-outline text-[11px] font-semibold text-m3-onSurface inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Tugas</span>
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {taskColumns.map((col, colIdx) => {
                              const val = row.taskScores[col.id];
                              const portalVal = row.portalTaskScores[col.id];
                              return (
                                <div
                                  key={col.id}
                                  className={`p-2 rounded-m3-sm border border-m3-outline space-y-1 min-w-0 ${
                                    recentlyAddedColId === col.id
                                      ? "ring-2 ring-mti-navy bg-m3-primaryContainer/30"
                                      : "bg-m3-surface"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-medium text-m3-onSurface truncate">
                                      {col.label || `Tugas ${colIdx + 1}`}
                                    </span>
                                    {taskColumns.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveTaskColumn(col.id)}
                                        aria-label={`Hapus ${col.label}`}
                                        className="w-7 h-7 inline-flex items-center justify-center rounded-m3-sm text-m3-onSurfaceVariant hover:text-m3-error shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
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
                                    placeholder={!col.isPortal && row.portalTugasTotal === 0 ? "100" : "-"}
                                    value={val === null || val === undefined ? "" : val}
                                    onChange={(e) =>
                                      handleTaskScoreChange(row.studentId, col.id, e.target.value)
                                    }
                                    aria-label={`${col.label} - ${row.studentName}`}
                                    className="w-full min-h-[44px] px-2.5 py-1.5 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-base font-semibold text-m3-onSurface text-center tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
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

                        {/* Hadir & Adab */}
                        <div className="grid grid-cols-2 gap-2">
                          <label className="p-2 rounded-m3-sm bg-m3-surface border border-m3-outline space-y-1 block min-w-0">
                            <span className="block text-[11px] font-semibold text-m3-onSurface truncate">
                              Hadir (20%)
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
                              className="w-full min-h-[44px] px-2 py-1.5 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-base font-semibold text-m3-onSurface text-center tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                            />
                            <span className="block text-[10px] text-m3-onSurfaceVariant tabular-nums truncate">
                              {row.portalAttendanceScore}% ({row.portalAttSummary.hadir}H)
                            </span>
                          </label>

                          <label className="p-2 rounded-m3-sm bg-m3-surface border border-m3-outline space-y-1 block min-w-0">
                            <span className="block text-[11px] font-semibold text-m3-onSurface truncate">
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
                              className="w-full min-h-[44px] px-2 py-1.5 rounded-m3-sm border border-m3-outline bg-m3-surfaceLow text-base font-semibold text-m3-onSurface text-center tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                            />
                            <span className="block text-[10px] text-m3-onSurfaceVariant truncate">
                              Guru mapel
                            </span>
                          </label>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* Sticky Bottom Save Action Bar */}
          {selectedSubject && (
            <div className="sticky bottom-16 md:bottom-4 z-30">
              <div className="bg-m3-surface border border-m3-outline shadow-m3-2 rounded-m3-lg p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="text-xs sm:text-sm text-m3-onSurfaceVariant">
                  {isDirty ? (
                    <span className="font-semibold text-m3-tertiary">
                      Ada perubahan nilai yang belum disimpan ke Rapot SMA.
                    </span>
                  ) : selectedSubject.savedDoc ? (
                    <span className="font-medium text-m3-secondary">
                      Nilai mapel ini sudah tersinkron dengan Rapot SMA.
                    </span>
                  ) : (
                    <span>
                      Simpan agar nilai mapel ini masuk ke Buku Rapot SMA.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || rows.length === 0}
                  className="min-h-[44px] px-5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-m3-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mti-navy"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Simpan ke Rapot SMA</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
