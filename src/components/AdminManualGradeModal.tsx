"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  writeBatch,
  doc,
  deleteDoc,
  orderBy,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { invalidateAllCachesAction } from "@/app/actions/cached-data-actions";
import {
  X,
  Plus,
  Edit3,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  Award,
  BookOpen,
  Calendar,
  User,
  Search,
  Download,
  History,
  FileSpreadsheet,
  Info,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronRight,
  ArrowLeft,
  Check,
  AlertTriangle,
} from "lucide-react";
import * as XLSX from "xlsx";
import {
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  getSubjectListForCategory,
  getEquivalentClasses,
  normalizeClassName,
  DAFTAR_ASATIDZAH_STANDAR,
  getDiniyahPredicate,
} from "@/lib/constants";
import { getWIBDateString } from "@/lib/utils/date";

export interface AdminManualGradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  initialCategory?: string;
  initialClass?: string;
}

interface StudentItem {
  id: string;
  name: string;
  username: string;
  className: string;
  category?: string;
}

interface StudentGradeInput {
  studentId: string;
  name: string;
  username: string;
  className: string;
  category?: string;
  score: number | "";
  feedback: string;
}

interface OfflineAssignmentItem {
  id: string;
  quizId?: string;
  quizTitle: string;
  subject: string;
  category: "Ujian" | "Tugas" | string;
  type: string;
  targetCategory: string;
  targetClass: string;
  teacherId?: string;
  teacherName: string;
  date: string;
  notes?: string;
  totalStudents?: number;
  gradedCount?: number;
  averageScore?: number;
  createdAt?: number;
  updatedAt?: number;
}

export default function AdminManualGradeModal({
  isOpen,
  onClose,
  onSaved,
  initialCategory = "SMA",
  initialClass = "SMA Kelas 3",
}: AdminManualGradeModalProps) {
  const { user } = useAuth();
  const toast = useToast();

  // Active Tab: "input" or "history"
  const [activeTab, setActiveTab] = useState<"input" | "history">("input");

  // Form states (Tab 1: Input / Edit)
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [assessmentCategory, setAssessmentCategory] = useState<"Ujian" | "Tugas">("Ujian");
  const [selectedTargetCategory, setSelectedTargetCategory] = useState<string>(initialCategory);
  const [selectedClass, setSelectedClass] = useState<string>(initialClass);
  const [subject, setSubject] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [date, setDate] = useState<string>(getWIBDateString());
  const [teacherName, setTeacherName] = useState<string>(user?.name || "");
  const [notes, setNotes] = useState<string>("");

  // Student inputs
  const [studentGrades, setStudentGrades] = useState<StudentGradeInput[]>([]);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);
  const [studentSearch, setStudentSearch] = useState<string>("");
  const [quickScoreValue, setQuickScoreValue] = useState<string>("");

  // Submitting
  const [saving, setSaving] = useState<boolean>(false);

  // History states (Tab 2)
  const [historyList, setHistoryList] = useState<OfflineAssignmentItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [historySearch, setHistorySearch] = useState<string>("");
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState<string>("all");

  // Registered Teachers
  const [teacherOptions, setTeacherOptions] = useState<string[]>(DAFTAR_ASATIDZAH_STANDAR);

  // All raw students cache
  const [allStudents, setAllStudents] = useState<StudentItem[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // --------------------------------------------------------------------------
  // Fetch Teachers & All Students once when modal is opened
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!isOpen) return;

    const loadInitialData = async () => {
      const db = getDb();
      if (!db) return;

      try {
        // 1. Fetch Students
        const studentsSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "siswa"))
        );
        const list: StudentItem[] = studentsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name || "Tanpa Nama",
            username: data.username || d.id,
            className: data.className || "Umum",
            category: data.category || "SMA",
          };
        });
        setAllStudents(list);

        // 2. Fetch Teachers
        const teachersSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "guru"))
        );
        const guruNames = teachersSnap.docs
          .map((d) => d.data().name || "")
          .filter(Boolean);

        const merged = Array.from(new Set([...DAFTAR_ASATIDZAH_STANDAR, ...guruNames])).sort();
        setTeacherOptions(merged);
      } catch (err) {
        console.error("Gagal memuat data santri/ustadz:", err);
      }
    };

    loadInitialData();
  }, [isOpen]);

  // --------------------------------------------------------------------------
  // Update class options when Target Category changes
  // --------------------------------------------------------------------------
  const availableClasses = useMemo(() => {
    return getClassesForCategory(selectedTargetCategory);
  }, [selectedTargetCategory]);

  const availableSubjects = useMemo(() => {
    return getSubjectListForCategory(selectedTargetCategory);
  }, [selectedTargetCategory]);

  useEffect(() => {
    if (availableClasses.length > 0 && !availableClasses.includes(selectedClass)) {
      setSelectedClass(availableClasses[0]);
    }
  }, [availableClasses, selectedClass]);

  // --------------------------------------------------------------------------
  // Load students for selected class when NOT editing existing assignment
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (editingAssignmentId) return; // Do not overwrite when in edit mode

    if (allStudents.length === 0) return;

    setLoadingStudents(true);
    const equivalents = getEquivalentClasses(selectedClass);

    const classStudents = allStudents.filter((s) => {
      const norm = normalizeClassName(s.className || "");
      return equivalents.includes(s.className) || equivalents.includes(norm);
    });

    // Sort by name
    classStudents.sort((a, b) => a.name.localeCompare(b.name));

    setStudentGrades(
      classStudents.map((s) => ({
        studentId: s.id,
        name: s.name,
        username: s.username,
        className: s.className,
        category: s.category || selectedTargetCategory,
        score: "",
        feedback: "",
      }))
    );
    setLoadingStudents(false);
  }, [selectedClass, allStudents, editingAssignmentId, selectedTargetCategory]);

  // --------------------------------------------------------------------------
  // Load History of Offline Assessments
  // --------------------------------------------------------------------------
  const fetchHistory = async () => {
    const db = getDb();
    if (!db) return;

    setLoadingHistory(true);
    try {
      const q = query(
        collection(db, "assignments"),
        where("type", "==", "offline")
      );
      const snap = await getDocs(q);
      const items: OfflineAssignmentItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          quizId: data.quizId || d.id,
          quizTitle: data.quizTitle || data.title || "Penilaian Offline",
          subject: data.subject || "-",
          category: data.category || "Ujian",
          type: "offline",
          targetCategory: data.targetCategory || "SMA",
          targetClass: data.targetClass || "-",
          teacherId: data.teacherId,
          teacherName: data.teacherName || "-",
          date: data.date || "",
          notes: data.notes || "",
          totalStudents: data.totalStudents || 0,
          gradedCount: data.gradedCount || 0,
          averageScore: data.averageScore || 0,
          createdAt: data.createdAt || 0,
          updatedAt: data.updatedAt || 0,
        };
      });

      // Sort by date / createdAt desc
      items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setHistoryList(items);
    } catch (err) {
      console.error("Gagal memuat riwayat penilaian offline:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === "history") {
      fetchHistory();
    }
  }, [activeTab]);

  // --------------------------------------------------------------------------
  // Handle Edit existing offline assignment
  // --------------------------------------------------------------------------
  const handleEditAssignment = async (item: OfflineAssignmentItem) => {
    const db = getDb();
    if (!db) return;

    setLoadingStudents(true);
    try {
      // 1. Fetch answers for this assignment
      const ansSnap = await getDocs(
        query(
          collection(db, "student_answers"),
          where("assignmentId", "==", item.id)
        )
      );

      const answerMap = new Map<string, any>();
      ansSnap.docs.forEach((d) => {
        const data = d.data();
        answerMap.set(data.studentId || data.username, data);
      });

      // 2. Populate form fields
      setEditingAssignmentId(item.id);
      setAssessmentCategory((item.category as any) || "Ujian");
      setSelectedTargetCategory(item.targetCategory || "SMA");
      setSelectedClass(item.targetClass || "");
      setSubject(item.subject || "");
      setTitle(item.quizTitle || "");
      setDate(item.date || getWIBDateString());
      setTeacherName(item.teacherName || user?.name || "");
      setNotes(item.notes || "");

      // 3. Populate student grades
      const equivalents = getEquivalentClasses(item.targetClass);
      const classStudents = allStudents.filter((s) => {
        const norm = normalizeClassName(s.className || "");
        return (
          equivalents.includes(s.className) ||
          equivalents.includes(norm) ||
          answerMap.has(s.id) ||
          answerMap.has(s.username)
        );
      });

      classStudents.sort((a, b) => a.name.localeCompare(b.name));

      setStudentGrades(
        classStudents.map((s) => {
          const ans = answerMap.get(s.id) || answerMap.get(s.username);
          return {
            studentId: s.id,
            name: s.name,
            username: s.username,
            className: s.className,
            category: s.category || item.targetCategory,
            score: ans && typeof ans.score === "number" ? ans.score : "",
            feedback: ans?.teacherFeedback || ans?.answers?.notes || "",
          };
        })
      );

      // Switch to Input Tab
      setActiveTab("input");
      toast.info(`Memuat data penilaian: ${item.quizTitle}`);
    } catch (err) {
      console.error("Gagal memuat detail penilaian:", err);
      toast.error("Gagal memuat data penilaian untuk diedit.");
    } finally {
      setLoadingStudents(false);
    }
  };

  // --------------------------------------------------------------------------
  // Cancel edit mode
  // --------------------------------------------------------------------------
  const handleCancelEdit = () => {
    setEditingAssignmentId(null);
    setTitle("");
    setSubject("");
    setNotes("");
    setDate(getWIBDateString());

    // reload empty roster for current class
    const equivalents = getEquivalentClasses(selectedClass);
    const classStudents = allStudents.filter((s) => {
      const norm = normalizeClassName(s.className || "");
      return equivalents.includes(s.className) || equivalents.includes(norm);
    });
    classStudents.sort((a, b) => a.name.localeCompare(b.name));
    setStudentGrades(
      classStudents.map((s) => ({
        studentId: s.id,
        name: s.name,
        username: s.username,
        className: s.className,
        category: s.category || selectedTargetCategory,
        score: "",
        feedback: "",
      }))
    );
  };

  // --------------------------------------------------------------------------
  // Handle Delete existing offline assignment
  // --------------------------------------------------------------------------
  const handleDeleteAssignment = async (item: OfflineAssignmentItem) => {
    if (
      !confirm(
        `Apakah Anda yakin ingin menghapus penilaian offline "${item.quizTitle}" (${item.targetClass})?\nSemua nilai santri yang terhubung akan ikut dihapus secara permanen.`
      )
    ) {
      return;
    }

    const db = getDb();
    if (!db) return;

    try {
      const batch = writeBatch(db);

      // Delete assignment doc
      batch.delete(doc(db, "assignments", item.id));

      // Fetch and delete all student_answers for this assignment
      const ansSnap = await getDocs(
        query(
          collection(db, "student_answers"),
          where("assignmentId", "==", item.id)
        )
      );

      ansSnap.docs.forEach((d) => {
        batch.delete(doc(db, "student_answers", d.id));
      });

      await batch.commit();
      await invalidateAllCachesAction().catch(() => undefined);

      toast.success("Penilaian dan seluruh nilai santri berhasil dihapus.");
      fetchHistory();
      if (onSaved) onSaved();
    } catch (err) {
      console.error("Gagal menghapus penilaian offline:", err);
      toast.error("Gagal menghapus data penilaian.");
    }
  };

  // --------------------------------------------------------------------------
  // Quick Batch Fill Score
  // --------------------------------------------------------------------------
  const handleApplyQuickScore = (overwriteAll: boolean = false) => {
    const val = Number(quickScoreValue);
    if (isNaN(val) || val < 0 || val > 100) {
      alert("Masukkan nilai angka yang valid antara 0 sampai 100.");
      return;
    }

    setStudentGrades((prev) =>
      prev.map((s) => {
        if (overwriteAll || s.score === "") {
          return { ...s, score: val };
        }
        return s;
      })
    );
    toast.success(`Berhasil menerapkan nilai ${val} ke santri.`);
  };

  // --------------------------------------------------------------------------
  // Live Score Statistics in Form
  // --------------------------------------------------------------------------
  const liveStats = useMemo(() => {
    const scoredList = studentGrades
      .filter((s) => typeof s.score === "number" && !isNaN(s.score))
      .map((s) => Number(s.score));

    const totalStudents = studentGrades.length;
    const gradedCount = scoredList.length;

    if (gradedCount === 0) {
      return { totalStudents, gradedCount, average: 0, highest: 0, lowest: 0 };
    }

    const sum = scoredList.reduce((acc, curr) => acc + curr, 0);
    const average = Number((sum / gradedCount).toFixed(1));
    const highest = Math.max(...scoredList);
    const lowest = Math.min(...scoredList);

    return { totalStudents, gradedCount, average, highest, lowest };
  }, [studentGrades]);

  // --------------------------------------------------------------------------
  // Handle Save (Create / Update Batch)
  // --------------------------------------------------------------------------
  const handleSaveGrades = async () => {
    if (!title.trim()) {
      alert("Silakan masukkan Judul Penilaian terlebih dahulu.");
      return;
    }
    if (!subject.trim()) {
      alert("Silakan pilih atau masukkan Mata Pelajaran.");
      return;
    }
    if (!selectedClass) {
      alert("Silakan pilih Target Kelas.");
      return;
    }

    const scoredStudents = studentGrades.filter(
      (s) => typeof s.score === "number" && !isNaN(s.score)
    );

    if (scoredStudents.length === 0) {
      alert(
        "Belum ada nilai yang diinput. Masukkan minimal 1 nilai santri sebelum menyimpan."
      );
      return;
    }

    const db = getDb();
    if (!db) return;

    setSaving(true);
    try {
      const batch = writeBatch(db);
      const timestamp = Date.now();
      const assignmentId =
        editingAssignmentId ||
        `offline_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const assignmentRef = doc(db, "assignments", assignmentId);

      const assignmentData: any = {
        id: assignmentId,
        quizId: assignmentId,
        quizTitle: title.trim(),
        subject: subject.trim(),
        category: assessmentCategory, // "Ujian" | "Tugas"
        type: "offline",
        targetCategory: selectedTargetCategory,
        targetClass: selectedClass,
        teacherId: user?.id || "admin",
        teacherName: teacherName.trim() || user?.name || "Pengajar",
        date: date || getWIBDateString(),
        status: "ditutup",
        totalStudents: studentGrades.length,
        gradedCount: scoredStudents.length,
        averageScore: liveStats.average,
        notes: notes.trim(),
        updatedAt: timestamp,
      };

      if (!editingAssignmentId) {
        assignmentData.createdAt = timestamp;
      }

      batch.set(assignmentRef, assignmentData, { merge: true });

      // Save each student's answer
      scoredStudents.forEach((student) => {
        const answerDocId = `offline_${assignmentId}_${student.studentId}`;
        const answerRef = doc(db, "student_answers", answerDocId);

        const answerData: any = {
          id: answerDocId,
          assignmentId: assignmentId,
          quizId: assignmentId,
          studentId: student.studentId,
          studentName: student.name,
          username: student.username,
          category: student.category || selectedTargetCategory,
          className: student.className || selectedClass,
          score: Number(student.score),
          answers: {
            type: "offline",
            notes: student.feedback.trim(),
          },
          status: "graded",
          type: "offline",
          teacherFeedback: student.feedback.trim() || "",
          gradedBy: teacherName.trim() || user?.name || "Admin",
          gradedAt: timestamp,
          submittedAt: timestamp,
          timestamp: timestamp,
        };

        batch.set(answerRef, answerData, { merge: true });
      });

      await batch.commit();
      await invalidateAllCachesAction().catch(() => undefined);

      toast.success(
        editingAssignmentId
          ? `Berhasil memperbarui nilai "${title}" untuk ${scoredStudents.length} santri.`
          : `Berhasil menyimpan nilai offline "${title}" untuk ${scoredStudents.length} santri.`
      );

      if (onSaved) onSaved();

      // Reset editing state and switch to history
      setEditingAssignmentId(null);
      setActiveTab("history");
    } catch (err) {
      console.error("Gagal menyimpan nilai offline:", err);
      toast.error("Terjadi kesalahan saat menyimpan nilai ke server.");
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------------------------------
  // Export Single Assessment to Excel
  // --------------------------------------------------------------------------
  const handleExportAssessmentExcel = async (item: OfflineAssignmentItem) => {
    const db = getDb();
    if (!db) return;

    try {
      const snap = await getDocs(
        query(
          collection(db, "student_answers"),
          where("assignmentId", "==", item.id)
        )
      );

      if (snap.empty) {
        alert("Tidak ada data nilai yang tersimpan untuk penilaian ini.");
        return;
      }

      const rows = snap.docs.map((d, index) => {
        const ans = d.data();
        const pred = getDiniyahPredicate(ans.score || 0);
        return {
          No: index + 1,
          NIS: ans.username || "-",
          "Nama Santri": ans.studentName || "-",
          Kelas: ans.className || item.targetClass,
          MataPelajaran: item.subject,
          Kategori: item.category,
          Nilai: ans.score,
          Predikat: pred.latin,
          "Predikat Arab": pred.arabic,
          Catatan: ans.teacherFeedback || ans.answers?.notes || "-",
          Tanggal: item.date,
          Pengajar: item.teacherName,
        };
      });

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Nilai Offline");
      const safeTitle = item.quizTitle.replace(/[/\\?%*:|"<>]/g, "_");
      XLSX.writeFile(wb, `Nilai_${safeTitle}_${item.targetClass}.xlsx`);
    } catch (err) {
      console.error("Gagal mengekspor excel:", err);
      alert("Gagal mengekspor data ke Excel.");
    }
  };

  // Filtered student list for input view
  const filteredStudentGrades = useMemo(() => {
    if (!studentSearch.trim()) return studentGrades;
    const q = studentSearch.toLowerCase();
    return studentGrades.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q)
    );
  }, [studentGrades, studentSearch]);

  // Filtered history list
  const filteredHistory = useMemo(() => {
    let list = [...historyList];
    if (historyCategoryFilter !== "all") {
      list = list.filter((h) => h.category === historyCategoryFilter);
    }
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      list = list.filter(
        (h) =>
          h.quizTitle.toLowerCase().includes(q) ||
          h.subject.toLowerCase().includes(q) ||
          h.targetClass.toLowerCase().includes(q) ||
          h.teacherName.toLowerCase().includes(q)
      );
    }
    return list;
  }, [historyList, historyCategoryFilter, historySearch]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-m3-background/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-grade-modal-title"
        className="bg-m3-surface w-full max-w-5xl max-h-[92vh] rounded-2xl shadow-m3-3 flex flex-col border border-m3-outline overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================================================================= */}
        {/* HEADER MODAL                                                      */}
        {/* ================================================================= */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-m3-outline bg-m3-surfaceLow">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <Edit3 className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="manual-grade-modal-title" className="text-lg font-semibold text-m3-onSurface">
                  Input Nilai Offline (Ujian &amp; Tugas Tatap Muka)
                </h2>
                {editingAssignmentId && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-tertiary/20">
                    Mode Edit
                  </span>
                )}
              </div>
              <p className="text-xs text-m3-onSurfaceVariant">
                Pencatatan nilai hasil ujian tulis/lisan atau tugas offline ustadz yang langsung masuk ke kalkulasi rapot.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="w-10 h-10 flex items-center justify-center text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outlineVariant rounded-xl transition-colors cursor-pointer"
              title="Tutup Modal"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* TAB NAVIGATION                                                    */}
        {/* ================================================================= */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-m3-outline bg-m3-surface">
          <button
            type="button"
            onClick={() => setActiveTab("input")}
            className={`px-4 h-10 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "input"
                ? "border-mti-navy text-m3-primary font-semibold"
                : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Edit3 className="w-4 h-4" strokeWidth={1.5} />
            <span>{editingAssignmentId ? "Edit Nilai Penilaian" : "Form Input Nilai Baru"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`px-4 h-10 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "history"
                ? "border-mti-navy text-m3-primary font-semibold"
                : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <History className="w-4 h-4" strokeWidth={1.5} />
            <span>Riwayat Nilai Offline</span>
            {historyList.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-m3-surfaceLow text-m3-onSurface tabular-nums">
                {historyList.length}
              </span>
            )}
          </button>
        </div>

        {/* ================================================================= */}
        {/* BODY CONTENT                                                      */}
        {/* ================================================================= */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === "input" ? (
            <>
              {/* Alert jika dalam mode edit */}
              {editingAssignmentId && (
                <div className="p-3.5 bg-m3-tertiaryContainer border border-m3-tertiary/20 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-m3-onTertiaryContainer">
                    <Info className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>
                      Anda sedang mengedit penilaian offline: <strong>{title}</strong>. Nilai yang Anda perbarui akan langsung menyinkronkan data rapot siswa.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="h-9 px-3 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl font-medium hover:bg-m3-surfaceLow transition-colors shrink-0 cursor-pointer"
                  >
                    Batal Edit / Buat Baru
                  </button>
                </div>
              )}

              {/* SECTION 1: METADATA PENILAIAN */}
              <div className="bg-m3-surfaceLow p-5 rounded-2xl border border-m3-outline space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-semibold text-m3-onSurface flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                    Informasi &amp; Jenis Penilaian
                  </h3>

                  {/* Kategori Toggle (Ujian vs Tugas) */}
                  <div className="flex flex-wrap items-center p-1 bg-m3-surface border border-m3-outline rounded-xl gap-1">
                    <button
                      type="button"
                      onClick={() => setAssessmentCategory("Ujian")}
                      className={`px-3 h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                        assessmentCategory === "Ujian"
                          ? "bg-mti-navy text-white shadow-m3-1"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Ujian Offline (UTS / UAS / Bab)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssessmentCategory("Tugas")}
                      className={`px-3 h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                        assessmentCategory === "Tugas"
                          ? "bg-mti-navy text-white shadow-m3-1"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Tugas Offline (PR / Hafalan / Setoran)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {/* Jenjang */}
                  <div>
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                      Jenjang Pendidikan
                    </label>
                    <select
                      value={selectedTargetCategory}
                      onChange={(e) => setSelectedTargetCategory(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    >
                      {KATEGORI_SEKOLAH.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Target Kelas */}
                  <div>
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                      Target Kelas
                    </label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    >
                      {availableClasses.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tanggal Pelaksanaan */}
                  <div>
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                      Tanggal Pelaksanaan
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Mata Pelajaran */}
                  <div>
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                      Mata Pelajaran / Kitab
                    </label>
                    <input
                      type="text"
                      list="subjects-list"
                      placeholder="Pilih atau ketik mapel..."
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary placeholder:text-m3-onSurfaceVariant"
                    />
                    <datalist id="subjects-list">
                      {availableSubjects.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>

                  {/* Judul Penilaian */}
                  <div>
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                      Judul Penilaian / Topik
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Ujian Tulis Bab Khiyar, Tugas Matan..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary placeholder:text-m3-onSurfaceVariant"
                    />
                  </div>

                  {/* Ustadz Pengampu */}
                  <div>
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                      Pengajar / Ustadz Pengampu
                    </label>
                    <input
                      type="text"
                      list="teachers-list"
                      placeholder="Pilih atau ketik nama ustadz..."
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary placeholder:text-m3-onSurfaceVariant"
                    />
                    <datalist id="teachers-list">
                      {teacherOptions.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Catatan / Keterangan Penilaian */}
                <div>
                  <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                    Deskripsi / Catatan Tambahan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Instruksi, lingkup materi, atau catatan ujian offline ini..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary placeholder:text-m3-onSurfaceVariant resize-none"
                  />
                </div>
              </div>

              {/* SECTION 2: ROSTER SANTRI & INPUT NILAI */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-m3-surfaceLow p-4 rounded-2xl border border-m3-outline">
                  <div>
                    <h3 className="text-sm font-semibold text-m3-onSurface flex items-center gap-2">
                      <Users className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                      Daftar Santri Kelas: {selectedClass}
                    </h3>
                    <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                      Masukkan nilai (0-100) dan catatan khusus santri. Kosongkan nilai jika santri tidak mengikuti ujian/tugas.
                    </p>
                  </div>

                  {/* Batch Fill Score */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center bg-m3-surface border border-m3-outline rounded-xl p-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Nilai seragam..."
                        value={quickScoreValue}
                        onChange={(e) => setQuickScoreValue(e.target.value)}
                        className="w-24 h-8 px-2 text-base sm:text-xs outline-none bg-transparent text-m3-onSurface font-semibold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyQuickScore(false)}
                        className="px-3 h-8 bg-mti-navy hover:opacity-95 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                        title="Isi hanya santri yang nilainya masih kosong"
                      >
                        Isi Kosong
                      </button>
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                      <input
                        type="text"
                        placeholder="Cari santri..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className="h-10 pl-8 pr-3 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary w-40 sm:w-44 placeholder:text-m3-onSurfaceVariant"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Stats Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                  <div className="p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl">
                    <span className="text-xs text-m3-onSurfaceVariant block">Total Santri</span>
                    <span className="font-semibold text-m3-onSurface tabular-nums">
                      {liveStats.totalStudents} Orang
                    </span>
                  </div>
                  <div className="p-2.5 bg-m3-primaryContainer rounded-xl border border-m3-primary/20">
                    <span className="text-xs text-m3-onPrimaryContainer block">Sudah Dinilai</span>
                    <span className="font-semibold text-m3-onPrimaryContainer tabular-nums">
                      {liveStats.gradedCount} / {liveStats.totalStudents}
                    </span>
                  </div>
                  <div className="p-2.5 bg-m3-secondaryContainer rounded-xl border border-m3-secondary/20">
                    <span className="text-xs text-m3-onSecondaryContainer block">Rata-rata Kelas</span>
                    <span className="font-semibold text-m3-onSecondaryContainer tabular-nums">
                      {liveStats.average}
                    </span>
                  </div>
                  <div className="p-2.5 bg-m3-tertiaryContainer rounded-xl border border-m3-tertiary/20">
                    <span className="text-xs text-m3-onTertiaryContainer block">Nilai Tertinggi</span>
                    <span className="font-semibold text-m3-onTertiaryContainer tabular-nums">
                      {liveStats.highest}
                    </span>
                  </div>
                  <div className="p-2.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                    <span className="text-xs text-m3-onSurfaceVariant block">Nilai Terendah</span>
                    <span className="font-semibold text-m3-onSurface tabular-nums">
                      {liveStats.lowest}
                    </span>
                  </div>
                </div>

                {/* Table Santri */}
                {loadingStudents ? (
                  <div className="p-8 text-center text-m3-onSurfaceVariant text-xs">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-m3-primary" strokeWidth={1.5} />
                    Memuat daftar santri kelas {selectedClass}...
                  </div>
                ) : filteredStudentGrades.length === 0 ? (
                  <div className="p-8 text-center text-m3-onSurfaceVariant text-xs bg-m3-surfaceLow rounded-2xl border border-dashed border-m3-outline">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" strokeWidth={1.5} />
                    Tidak ada santri yang cocok untuk kelas {selectedClass}. Pastikan santri telah terdaftar di database dengan kelas ini.
                  </div>
                ) : (
                  <div className="border border-m3-outline rounded-2xl overflow-hidden shadow-m3-1 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline">
                        <tr>
                          <th className="py-2.5 px-3 w-12 text-center">No</th>
                          <th className="py-2.5 px-3">Nama Santri &amp; NIS</th>
                          <th className="py-2.5 px-3 w-36 text-center">Nilai (0-100)</th>
                          <th className="py-2.5 px-3 w-36 text-center">Predikat</th>
                          <th className="py-2.5 px-3">Catatan / Feedback Ustadz</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-m3-outlineVariant bg-m3-surface">
                        {filteredStudentGrades.map((student, idx) => {
                          const hasScore =
                            typeof student.score === "number" && !isNaN(student.score);
                          const pred = hasScore
                            ? getDiniyahPredicate(Number(student.score))
                            : null;

                          return (
                            <tr
                              key={student.studentId}
                              className={`hover:bg-m3-surfaceLow transition-colors ${
                                hasScore
                                  ? "bg-m3-surface"
                                  : "bg-m3-surfaceLow/40 text-m3-onSurfaceVariant"
                              }`}
                            >
                              <td className="py-2 px-3 text-center text-m3-onSurfaceVariant font-medium tabular-nums">
                                {idx + 1}
                              </td>

                              <td className="py-2 px-3">
                                <div className="font-semibold text-m3-onSurface">
                                  {student.name}
                                </div>
                                <div className="text-xs text-m3-onSurfaceVariant tabular-nums">
                                  NIS: {student.username}
                                </div>
                              </td>

                              <td className="py-2 px-3 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="0-100"
                                  value={student.score === "" ? "" : student.score}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setStudentGrades((prev) =>
                                      prev.map((s) => {
                                        if (s.studentId === student.studentId) {
                                          if (val === "") return { ...s, score: "" };
                                          const num = Math.min(100, Math.max(0, Number(val)));
                                          return { ...s, score: num };
                                        }
                                        return s;
                                      })
                                    );
                                  }}
                                  className={`w-24 h-9 text-center px-2 border rounded-xl font-semibold text-base sm:text-sm tabular-nums outline-none transition-colors ${
                                    hasScore
                                      ? "bg-m3-tertiaryContainer/40 border-m3-tertiary text-m3-onSurface focus:ring-2 focus:ring-m3-primary/20"
                                      : "border-m3-outline bg-m3-surfaceLow text-m3-onSurface"
                                  }`}
                                />
                              </td>

                              <td className="py-2 px-3 text-center">
                                {pred ? (
                                  <div
                                    className={`inline-block px-2.5 py-1 rounded-lg text-xs font-medium border ${
                                      Number(student.score) >= 90
                                        ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-secondary/30"
                                        : Number(student.score) >= 80
                                        ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-primary/30"
                                        : Number(student.score) >= 70
                                        ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-tertiary/30"
                                        : Number(student.score) >= 60
                                        ? "bg-m3-tertiaryContainer/70 text-m3-onTertiaryContainer border-m3-tertiary/20"
                                        : "bg-m3-errorContainer text-m3-onErrorContainer border-m3-error/30"
                                    }`}
                                  >
                                    <div>{pred.latin}</div>
                                    <div className="font-arabic text-xs leading-[1.8]" dir="rtl">
                                      {pred.arabic}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-xs text-m3-onSurfaceVariant">
                                    Belum dinilai
                                  </span>
                                )}
                              </td>

                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  placeholder="Catatan santri (opsional)..."
                                  value={student.feedback}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setStudentGrades((prev) =>
                                      prev.map((s) =>
                                        s.studentId === student.studentId
                                          ? { ...s, feedback: val }
                                          : s
                                      )
                                    );
                                  }}
                                  className="w-full h-9 px-2.5 text-base sm:text-xs bg-m3-surfaceLow border border-m3-outline rounded-xl outline-none focus:border-m3-primary text-m3-onSurface placeholder:text-m3-onSurfaceVariant"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* =============================================================== */
            /* TAB 2: RIWAYAT PENILAIAN OFFLINE                                */
            /* =============================================================== */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-m3-surfaceLow p-4 rounded-2xl border border-m3-outline">
                <div className="flex items-center gap-2.5">
                  <History className="w-5 h-5 text-m3-primary" strokeWidth={1.5} />
                  <div>
                    <h3 className="text-sm font-semibold text-m3-onSurface">
                      Riwayat Penilaian Offline
                    </h3>
                    <p className="text-xs text-m3-onSurfaceVariant">
                      Seluruh tugas dan ujian offline yang telah diinput ke dalam sistem.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Category Filter */}
                  <select
                    value={historyCategoryFilter}
                    onChange={(e) => setHistoryCategoryFilter(e.target.value)}
                    className="h-9 px-3 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  >
                    <option value="all">Semua Kategori</option>
                    <option value="Ujian">Ujian Offline</option>
                    <option value="Tugas">Tugas Offline</option>
                  </select>

                  {/* Search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                    <input
                      type="text"
                      placeholder="Cari penilaian..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="h-9 pl-8 pr-3 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary w-48 placeholder:text-m3-onSurfaceVariant"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={fetchHistory}
                    disabled={loadingHistory}
                    aria-label="Segarkan riwayat"
                    className="w-9 h-9 flex items-center justify-center bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-xl hover:bg-m3-surfaceLow transition-colors cursor-pointer"
                    title="Segarkan Riwayat"
                  >
                    {loadingHistory ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    ) : (
                      <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              {loadingHistory ? (
                <div className="p-12 text-center text-m3-onSurfaceVariant text-xs">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-m3-primary" strokeWidth={1.5} />
                  Memuat riwayat penilaian offline...
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="p-12 text-center text-m3-onSurfaceVariant text-xs bg-m3-surfaceLow rounded-2xl border border-dashed border-m3-outline">
                  <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 opacity-50" strokeWidth={1.5} />
                  Belum ada catatan penilaian offline yang dibuat. Klik tab &quot;Form Input Nilai Baru&quot; untuk mulai mencatat.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredHistory.map((item) => {
                    const isUjian = item.category === "Ujian";
                    return (
                      <div
                        key={item.id}
                        className="p-4 bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 hover:border-m3-primary/50 transition-colors flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-xs font-medium border ${
                                isUjian
                                  ? "bg-m3-errorContainer text-m3-onErrorContainer border-m3-error/20"
                                  : "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-primary/20"
                              }`}
                            >
                              {isUjian ? "Ujian Offline" : "Tugas Offline"}
                            </span>

                            <span className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1 tabular-nums">
                              <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {item.date || "-"}
                            </span>
                          </div>

                          <h4 className="font-semibold text-sm text-m3-onSurface leading-snug">
                            {item.quizTitle}
                          </h4>

                          <div className="text-xs text-m3-onSurfaceVariant font-medium mt-1">
                            {item.subject}
                          </div>

                          <div className="mt-2.5 flex items-center gap-2 flex-wrap text-xs">
                            <span className="px-2 py-0.5 bg-m3-surfaceLow text-m3-onSurface border border-m3-outlineVariant rounded-lg font-medium">
                              Kelas: {item.targetClass}
                            </span>
                            <span className="px-2 py-0.5 bg-m3-surfaceLow text-m3-onSurface border border-m3-outlineVariant rounded-lg font-medium">
                              Ustadz: {item.teacherName}
                            </span>
                          </div>

                          {/* Stats mini bar */}
                          <div className="mt-3 grid grid-cols-2 gap-2 text-center bg-m3-surfaceLow p-2.5 rounded-xl text-xs">
                            <div>
                              <span className="text-xs text-m3-onSurfaceVariant block">Santri Dinilai</span>
                              <span className="font-semibold text-m3-onSurface tabular-nums">
                                {item.gradedCount || 0} / {item.totalStudents || 0} Santri
                              </span>
                            </div>
                            <div>
                              <span className="text-xs text-m3-onSurfaceVariant block">Rata-rata Kelas</span>
                              <span className="font-semibold text-m3-primary tabular-nums">
                                {item.averageScore || 0}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-2 border-t border-m3-outlineVariant flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleExportAssessmentExcel(item)}
                            className="h-9 px-3 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="Unduh Rekap Nilai Excel"
                          >
                            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Excel</span>
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditAssignment(item)}
                              className="h-9 px-3 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                              title="Edit Nilai Santri"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>Edit Nilai</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteAssignment(item)}
                              aria-label="Hapus penilaian"
                              className="w-9 h-9 flex items-center justify-center text-m3-error hover:bg-m3-errorContainer rounded-xl transition-colors cursor-pointer"
                              title="Hapus Penilaian"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* FOOTER ACTIONS                                                    */}
        {/* ================================================================= */}
        {activeTab === "input" && (
          <div className="px-6 py-4 border-t border-m3-outline bg-m3-surfaceLow flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-m3-onSurfaceVariant">
              {liveStats.gradedCount > 0 ? (
                <span className="text-m3-secondary font-medium flex items-center gap-1.5 tabular-nums">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                  {liveStats.gradedCount} dari {liveStats.totalStudents} santri siap disimpan
                </span>
              ) : (
                <span className="text-m3-onSurfaceVariant">
                  Belum ada nilai yang diinput
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 border border-m3-outline bg-m3-surface text-m3-onSurface rounded-xl text-xs sm:text-sm font-medium hover:bg-m3-surfaceLow transition-colors cursor-pointer"
              >
                Tutup
              </button>

              <button
                type="button"
                onClick={handleSaveGrades}
                disabled={saving || liveStats.gradedCount === 0}
                className="h-10 px-5 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs sm:text-sm font-medium shadow-m3-1 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Menyimpan ke Server...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" strokeWidth={1.5} />
                    <span>
                      {editingAssignmentId
                        ? "Perbarui Nilai Offline"
                        : "Simpan Semua Nilai Offline"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
