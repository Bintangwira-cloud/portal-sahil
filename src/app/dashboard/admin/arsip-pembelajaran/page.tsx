"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { getCachedReferenceDataAction } from "@/app/actions/cached-data-actions";
import { useToast } from "@/context/ToastContext";
import {
  BookOpen,
  FileArchive,
  Activity,
  ChevronRight,
  ChevronLeft,
  FileText,
  Calendar,
  PenTool,
  ExternalLink,
  CheckCircle2,
  Eye,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  Download,
  RefreshCw,
  Clock,
  Layers,
  GraduationCap,
  Award,
  Upload,
  Library,
  Loader2,
  Check,
  AlertCircle,
  HelpCircle,
  BarChart3,
  UserCheck,
  Lock,
  Unlock,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import * as XLSX from "xlsx";
import {
  MATA_PELAJARAN,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  getSubjectListForCategory,
  getClassId,
  normalizeClassName,
  normalizeTeacherName,
  getCategoryFromClassName,
  DAFTAR_ASATIDZAH_STANDAR,
  TAHFIZH_SEMESTERS,
  TAHFIZH_PREDIKAT,
} from "@/lib/constants";
import { getWIBDate, getWIBDateString, getWIBDayName, formatIndonesianMonthYear } from "@/lib/utils/date";
import { Syllabus } from "@/types";
import AdminSyllabusTab from "@/components/syllabus/AdminSyllabusTab";
import { AdminAssignmentWhatsAppShare } from "@/components/AdminAssignmentWhatsAppShare";
import { AdminWeeklyJournalWhatsAppShare } from "@/components/AdminWeeklyJournalWhatsAppShare";

type TabMode = "overview" | "jurnal" | "tugas" | "mutabaah" | "materi_rapot" | "silabus";

const COMMON_MAPELS = [
  "Tahfidz Al-Qur'an",
  "FIQIH 01",
  "FIQIH 03-04",
  "QOWAID",
  "HADITS 02",
  "TATBIQ QIROATIL KUTUB (PARALEL)",
  "Pengantar Nahwu",
  "Khat - Imla'",
  "Hiwar/Ta'bir",
  "Bahasa Indonesia",
  "Sejarah Indonesia",
  "Matematika",
  "Bahasa Inggris",
];

export default function ArsipPembelajaranCommandCenter() {
  const { user } = useAuth();
  const toast = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabMode>("overview");

  // Global Loading & Refresh State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState("");

  // Master Data Collections
  const [usersList, setUsersList] = useState<any[]>([]);
  const [jurnals, setJurnals] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [studentAnswers, setStudentAnswers] = useState<any[]>([]);
  const [mutabaah, setMutabaah] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [rapotArchives, setRapotArchives] = useState<any[]>([]);
  const [syllabi, setSyllabi] = useState<Syllabus[]>([]);

  // ---------------------------------------------------------------------------
  // TAB 2: JURNAL MENGAJAR FILTERS & MODALS
  // ---------------------------------------------------------------------------
  const [jurnalSearch, setJurnalSearch] = useState("");
  const [jurnalFilterCategory, setJurnalFilterCategory] = useState("all");
  const [jurnalFilterClass, setJurnalFilterClass] = useState("all");
  const [jurnalFilterSubject, setJurnalFilterSubject] = useState("all");
  const [jurnalFilterTeacher, setJurnalFilterTeacher] = useState("all");
  const [jurnalFilterMonth, setJurnalFilterMonth] = useState("all");
  const [jurnalFilterDate, setJurnalFilterDate] = useState("");
  const [selectedJurnalDetail, setSelectedJurnalDetail] = useState<any | null>(null);
  const [isJurnalEditOpen, setIsJurnalEditOpen] = useState(false);
  const [jurnalEditData, setJurnalEditData] = useState({
    id: "",
    teacherName: "",
    category: "SMA",
    className: "SMA Kelas 1",
    subject: "Tahfidz Al-Qur'an",
    topic: "",
    notes: "",
    date: getWIBDateString(),
  });

  // ---------------------------------------------------------------------------
  // TAB 3: TUGAS & EVALUASI NILAI FILTERS & MODALS
  // ---------------------------------------------------------------------------
  const [tugasSearch, setTugasSearch] = useState("");
  const [tugasFilterType, setTugasFilterType] = useState("all");
  const [tugasFilterClass, setTugasFilterClass] = useState("all");
  const [tugasFilterSubject, setTugasFilterSubject] = useState("all");
  const [selectedAssignmentDetail, setSelectedAssignmentDetail] = useState<any | null>(null);

  // ---------------------------------------------------------------------------
  // TAB 4: MUTABAAH TAHFIDZ FILTERS & MODALS
  // ---------------------------------------------------------------------------
  const [mutabaahSearch, setMutabaahSearch] = useState("");
  const [mutabaahFilterClass, setMutabaahFilterClass] = useState("all");
  const [mutabaahFilterPredikat, setMutabaahFilterPredikat] = useState("all");
  const [isMutabaahModalOpen, setIsMutabaahModalOpen] = useState(false);
  const [mutabaahFormData, setMutabaahFormData] = useState({
    id: "",
    studentId: "",
    category: "SMA",
    className: "SMA Kelas 1",
    semester: 1,
    suratAyat: "",
    predikat: "Mumtaz",
    teacherName: user?.name || "Ust. Nur Udin",
    date: getWIBDateString(),
  });

  // ---------------------------------------------------------------------------
  // TAB 5: BANK MATERI & RAPOT MODALS
  // ---------------------------------------------------------------------------
  const [materiRapotSubTab, setMateriRapotSubTab] = useState<"materi" | "rapot">("materi");
  const [isUploadMateriOpen, setIsUploadMateriOpen] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [materiTitle, setMateriTitle] = useState("");
  const [materiSubject, setMateriSubject] = useState(MATA_PELAJARAN[0]);
  const [materiFile, setMateriFile] = useState<File | null>(null);

  const [isRapotModalOpen, setIsRapotModalOpen] = useState(false);
  const [rapotStudentId, setRapotStudentId] = useState("");
  const [rapotSemesterName, setRapotSemesterName] = useState("");
  const [rapotMapelStats, setRapotMapelStats] = useState<{ mapel: string; finalScore: number }[]>([
    { mapel: "FIQIH 01", finalScore: 85 },
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isRapotModalOpen) {
        setIsRapotModalOpen(false);
      } else if (isUploadMateriOpen) {
        setIsUploadMateriOpen(false);
      } else if (isMutabaahModalOpen) {
        setIsMutabaahModalOpen(false);
      } else if (selectedAssignmentDetail) {
        setSelectedAssignmentDetail(null);
      } else if (isJurnalEditOpen) {
        setIsJurnalEditOpen(false);
      } else if (selectedJurnalDetail) {
        setSelectedJurnalDetail(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isRapotModalOpen,
    isUploadMateriOpen,
    isMutabaahModalOpen,
    selectedAssignmentDetail,
    isJurnalEditOpen,
    selectedJurnalDetail,
  ]);

  // ---------------------------------------------------------------------------
  // REALTIME WIB CLOCK & MOUNT
  // ---------------------------------------------------------------------------
  useEffect(() => {
    setIsMounted(true);
    const updateClock = () => {
      const wib = getWIBDate();
      const h = String(wib.getHours()).padStart(2, "0");
      const m = String(wib.getMinutes()).padStart(2, "0");
      const s = String(wib.getSeconds()).padStart(2, "0");
      setCurrentTimeStr(`${h}:${m}:${s} WIB`);
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // ---------------------------------------------------------------------------
  // FETCH ALL DATA (UNIFIED ACADEMIC ARCHIVES)
  // ---------------------------------------------------------------------------
  const fetchAllData = async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      // 1. Fetch Users (bounded)
      const uSnap = await getDocs(query(collection(db, "users"), limit(500)));
      setUsersList(uSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      // 2. Fetch Jurnals (daily_progress)
      const jSnap = await getDocs(query(collection(db, "daily_progress"), limit(1000)));
      const jData = jSnap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          ...raw,
          topic: raw.topic || raw.chapter || "",
          chapter: raw.chapter || raw.topic || "",
          timestamp: raw.timestamp || raw.createdAt || raw.updatedAt || 0,
        };
      });
      jData.sort((a: any, b: any) => {
        const dateComp = (b.date || "").localeCompare(a.date || "");
        if (dateComp !== 0) return dateComp;
        return (b.timestamp || 0) - (a.timestamp || 0);
      });
      setJurnals(jData);

      // 3. Fetch Assignments (Tugas & Kuis Guru)
      const aSnap = await getDocs(
        query(collection(db, "assignments"), orderBy("timestamp", "desc"), limit(300))
      );
      setAssignments(aSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      // 4. Fetch Student Answers (Submissions, bounded)
      const ansSnap = await getDocs(query(collection(db, "student_answers"), limit(500)));
      const answersData = ansSnap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          ...raw,
          timestamp: raw.timestamp || raw.submittedAt || raw.createdAt || 0,
          submittedAt: raw.submittedAt || raw.timestamp || raw.createdAt || 0,
        };
      });
      answersData.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setStudentAnswers(answersData);

      // 5. Fetch Mutabaah Tahfizh
      const mSnap = await getDocs(
        query(collection(db, "mutabaah_tahfizh"), orderBy("timestamp", "desc"), limit(100))
      );
      setMutabaah(mSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      // 7. Fetch Rapot Archives
      const rSnap = await getDocs(
        query(collection(db, "rapot_archives"), orderBy("createdAt", "desc"), limit(100))
      );
      setRapotArchives(rSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      // 6 & 8. Fetch Books (Bank Materi) & Syllabi via Vercel cache
      const refRes = await getCachedReferenceDataAction(["books", "syllabi"]);
      setBooks(refRes.success && refRes.data?.books ? refRes.data.books : []);
      setSyllabi((refRes.success && refRes.data?.syllabi ? refRes.data.syllabi : []) as unknown as Syllabus[]);
    } catch (err) {
      console.error("Gagal memuat arsip pembelajaran:", err);
      toast?.error("Gagal menyinkronkan data arsip pembelajaran.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchAllData();
  };

  // ---------------------------------------------------------------------------
  // COMPUTED: OVERVIEW KPIS & TRENDS
  // ---------------------------------------------------------------------------
  const studentUsers = useMemo(() => usersList.filter((u) => u.role === "siswa"), [usersList]);
  const teacherUsers = useMemo(() => usersList.filter((u) => u.role === "guru"), [usersList]);

  // Activity Trend (Last 7 Days)
  const activityTrendData = useMemo(() => {
    const days: any[] = [];
    const baseDate = getWIBDate();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(d.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${dt}`;
      const dayLabel = `${d.getDate()}/${d.getMonth() + 1}`;

      const jCount = jurnals.filter((j) => j.date === dateStr).length;
      const aCount = assignments.filter((a) => {
        if (!a.timestamp) return false;
        const ad = new Date(a.timestamp);
        const aDateStr = `${ad.getFullYear()}-${String(ad.getMonth() + 1).padStart(2, "0")}-${String(ad.getDate()).padStart(2, "0")}`;
        return aDateStr === dateStr;
      }).length;
      const mCount = mutabaah.filter((m) => {
        if (m.date === dateStr) return true;
        if (m.timestamp) {
          const md = new Date(m.timestamp);
          const mDateStr = `${md.getFullYear()}-${String(md.getMonth() + 1).padStart(2, "0")}-${String(md.getDate()).padStart(2, "0")}`;
          return mDateStr === dateStr;
        }
        return false;
      }).length;

      days.push({
        date: dateStr,
        label: dayLabel,
        Jurnal: jCount,
        Tugas: aCount,
        Tahfidz: mCount,
      });
    }

    return days;
  }, [jurnals, assignments, mutabaah]);

  // Jenjang Breakdown for Learning
  const jenjangLearningStats = useMemo(() => {
    const categories = ["SMA", "MTI", "Marwah", "SD", "TK"];
    return categories.map((cat) => {
      const jCount = jurnals.filter(
        (j) => j.category === cat || getCategoryFromClassName(j.className || "") === cat
      ).length;
      const aCount = assignments.filter(
        (a) => getCategoryFromClassName(a.targetClass || "") === cat
      ).length;
      const mCount = mutabaah.filter(
        (m) => m.category === cat || getCategoryFromClassName(m.className || "") === cat
      ).length;

      return {
        category: cat,
        totalActivity: jCount + aCount + mCount,
        jurnals: jCount,
        tugas: aCount,
        mutabaah: mCount,
      };
    });
  }, [jurnals, assignments, mutabaah]);

  // ---------------------------------------------------------------------------
  // TAB 2 COMPUTED: JURNAL MENGAJAR LIST
  // ---------------------------------------------------------------------------
  const filteredJurnals = useMemo(() => {
    return jurnals.filter((j) => {
      const q = jurnalSearch.toLowerCase();
      const matchSearch =
        !jurnalSearch.trim() ||
        (j.topic || "").toLowerCase().includes(q) ||
        (j.chapter || "").toLowerCase().includes(q) ||
        (j.notes || "").toLowerCase().includes(q) ||
        (j.obstacle || "").toLowerCase().includes(q) ||
        (j.solution || "").toLowerCase().includes(q) ||
        (j.subject || "").toLowerCase().includes(q) ||
        (j.teacherName || "").toLowerCase().includes(q) ||
        (j.className || "").toLowerCase().includes(q);

      const jCat = j.category || getCategoryFromClassName(j.className || "");
      const matchCat = jurnalFilterCategory === "all" || jCat === jurnalFilterCategory;

      const matchClass =
        jurnalFilterClass === "all" ||
        normalizeClassName(j.className || "") === normalizeClassName(jurnalFilterClass);

      const matchSubject = jurnalFilterSubject === "all" || j.subject === jurnalFilterSubject;

      const normTeacher = normalizeTeacherName(j.teacherName || "");
      const filterNorm = normalizeTeacherName(jurnalFilterTeacher);
      const matchTeacher =
        jurnalFilterTeacher === "all" ||
        normTeacher === filterNorm ||
        normTeacher.toLowerCase().includes(filterNorm.toLowerCase()) ||
        (j.teacherName || "").toLowerCase().includes(jurnalFilterTeacher.toLowerCase());

      const matchMonth = jurnalFilterMonth === "all" || (j.date && j.date.startsWith(jurnalFilterMonth));
      const matchDate = (!jurnalFilterDate || j.date === jurnalFilterDate) && matchMonth;

      return matchSearch && matchCat && matchClass && matchSubject && matchTeacher && matchDate;
    });
  }, [
    jurnals,
    jurnalSearch,
    jurnalFilterCategory,
    jurnalFilterClass,
    jurnalFilterSubject,
    jurnalFilterTeacher,
    jurnalFilterDate,
    jurnalFilterMonth,
  ]);

  // Distinct Academic Months from Jurnals for filter
  const availableJournalMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const curMonth = getWIBDateString().slice(0, 7);
    monthSet.add(curMonth);

    jurnals.forEach((j) => {
      if (j.date && j.date.length >= 7) {
        monthSet.add(j.date.slice(0, 7));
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
  }, [jurnals]);

  // Distinct Teachers from Jurnals for filter
  const distinctTeachersInJurnals = useMemo(() => {
    const set = new Set<string>();
    jurnals.forEach((j) => {
      if (j.teacherName) {
        const canonical = normalizeTeacherName(j.teacherName);
        if (canonical !== "-") set.add(canonical);
      }
    });
    return Array.from(set);
  }, [jurnals]);

  // ---------------------------------------------------------------------------
  // TAB 3 COMPUTED: TUGAS & HASIL EVALUASI
  // ---------------------------------------------------------------------------
  const assignmentsWithStats = useMemo(() => {
    return assignments.map((a) => {
      const subs = studentAnswers.filter(
        (ans) =>
          ans.assignmentId === a.id ||
          (a.quizId && (ans.quizId === a.quizId || ans.assignmentId === a.quizId)) ||
          (!ans.assignmentId && !ans.quizId && ans.quizTitle && (a.title === ans.quizTitle || a.quizTitle === ans.quizTitle))
      );
      const totalSubs = subs.length;
      const avgScore =
        totalSubs > 0
          ? Math.round(subs.reduce((acc, curr) => acc + (Number(curr.score) || 0), 0) / totalSubs)
          : 0;

      const targetStudents = studentUsers.filter(
        (s) => normalizeClassName(s.className || "") === normalizeClassName(a.targetClass || "")
      ).length;

      return {
        ...a,
        canonicalTeacher: normalizeTeacherName(a.teacherName || ""),
        submissionsCount: totalSubs,
        targetStudentsCount: targetStudents || 0,
        averageScore: avgScore,
        submissionsList: subs,
      };
    });
  }, [assignments, studentAnswers, studentUsers]);

  const getAssignmentCategoryInfo = (a: any) => {
    const catRaw = (a.category || "").toLowerCase();
    const titleRaw = (a.title || a.quizTitle || "").toLowerCase();
    const typeRaw = (a.type || "").toLowerCase();

    const isUjian =
      catRaw.includes("ujian") ||
      titleRaw.includes("ujian") ||
      titleRaw.includes("uts") ||
      titleRaw.includes("uas") ||
      typeRaw === "ujian";

    if (isUjian) {
      return {
        typeKey: "ujian",
        label: "Ujian",
        fullLabel: "Ujian Semester / Formatif",
        color: "bg-m3-errorContainer text-m3-onErrorContainer border-m3-error/30",
        dotColor: "bg-m3-error",
      };
    }

    return {
      typeKey: "tap",
      label: "Tugas Akhir Pekan (TAP)",
      fullLabel: "Tugas Akhir Pekan (TAP)",
      color: "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-primary/30",
      dotColor: "bg-m3-primary",
    };
  };

  const filteredAssignments = useMemo(() => {
    return assignmentsWithStats.filter((a) => {
      const q = tugasSearch.toLowerCase();
      const matchSearch =
        !tugasSearch.trim() ||
        (a.title || a.quizTitle || "").toLowerCase().includes(q) ||
        (a.subject || "").toLowerCase().includes(q) ||
        (a.canonicalTeacher || "").toLowerCase().includes(q);

      const matchClass =
        tugasFilterClass === "all" ||
        normalizeClassName(a.targetClass || "") === normalizeClassName(tugasFilterClass);

      const matchSubject = tugasFilterSubject === "all" || a.subject === tugasFilterSubject;

      const catInfo = getAssignmentCategoryInfo(a);
      const matchType =
        tugasFilterType === "all" || catInfo.typeKey === tugasFilterType;

      return matchSearch && matchClass && matchSubject && matchType;
    });
  }, [assignmentsWithStats, tugasSearch, tugasFilterClass, tugasFilterSubject, tugasFilterType]);

  // ---------------------------------------------------------------------------
  // TAB 4 COMPUTED: MUTABAAH TAHFIDZ LIST
  // ---------------------------------------------------------------------------
  const filteredMutabaah = useMemo(() => {
    return mutabaah.filter((m) => {
      const q = mutabaahSearch.toLowerCase();
      const matchSearch =
        !mutabaahSearch.trim() ||
        (m.studentName || "").toLowerCase().includes(q) ||
        (m.suratAyat || "").toLowerCase().includes(q) ||
        (m.teacherName || "").toLowerCase().includes(q);

      const matchClass =
        mutabaahFilterClass === "all" ||
        normalizeClassName(m.className || "") === normalizeClassName(mutabaahFilterClass);

      const matchPredikat =
        mutabaahFilterPredikat === "all" ||
        m.predikat === mutabaahFilterPredikat ||
        (m.predikat && TAHFIZH_PREDIKAT.some((p) => p.code === mutabaahFilterPredikat && (m.predikat === p.code || m.predikat === p.label)));

      return matchSearch && matchClass && matchPredikat;
    });
  }, [mutabaah, mutabaahSearch, mutabaahFilterClass, mutabaahFilterPredikat]);

  // ---------------------------------------------------------------------------
  // HANDLERS: JURNAL CRUD
  // ---------------------------------------------------------------------------
  const handleSaveJurnal = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db) return;

    try {
      const canonicalTeacher = normalizeTeacherName(jurnalEditData.teacherName || "");
      const normClass = normalizeClassName(jurnalEditData.className || "SMA Kelas 1");
      const classIdVal = getClassId(normClass);
      const topicVal = (jurnalEditData.topic || "").trim();
      const catVal = jurnalEditData.category || getCategoryFromClassName(normClass);
      const subVal = jurnalEditData.subject || MATA_PELAJARAN[0];

      if (jurnalEditData.id) {
        // Update Existing
        await updateDoc(doc(db, "daily_progress", jurnalEditData.id), {
          teacherName: canonicalTeacher,
          category: catVal,
          className: normClass,
          classId: classIdVal,
          subject: subVal,
          topic: topicVal,
          chapter: topicVal,
          notes: (jurnalEditData.notes || "").trim(),
          date: jurnalEditData.date || getWIBDateString(),
          updatedAt: Date.now(),
        });
        toast?.success("Jurnal KBM berhasil diperbarui!");
      } else {
        // Create New
        await addDoc(collection(db, "daily_progress"), {
          teacherId: "admin_input",
          teacherName: canonicalTeacher,
          category: catVal,
          className: normClass,
          classId: classIdVal,
          subject: subVal,
          topic: topicVal,
          chapter: topicVal,
          notes: (jurnalEditData.notes || "").trim(),
          date: jurnalEditData.date || getWIBDateString(),
          timestamp: Date.now(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
        toast?.success("Jurnal KBM baru berhasil ditambahkan!");
      }
      setIsJurnalEditOpen(false);
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menyimpan jurnal.");
    }
  };

  const handleDeleteJurnal = async (id: string, topic: string) => {
    if (!confirm(`Hapus jurnal pembelajaran "${topic}"?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "daily_progress", id));
      toast?.success("Jurnal berhasil dihapus.");
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menghapus jurnal.");
    }
  };

  const handleToggleAssignmentStatus = async (assignmentId: string, currentStatus?: string) => {
    const db = getDb();
    if (!db) return;
    const newStatus = currentStatus === "ditutup" ? "aktif" : "ditutup";
    try {
      await updateDoc(doc(db, "assignments", assignmentId), { status: newStatus });
      toast?.success(
        newStatus === "ditutup"
          ? "Pengerjaan tugas berhasil ditutup."
          : "Pengerjaan tugas berhasil dibuka kembali."
      );
      if (selectedAssignmentDetail && selectedAssignmentDetail.id === assignmentId) {
        setSelectedAssignmentDetail({ ...selectedAssignmentDetail, status: newStatus });
      }
      fetchAllData();
    } catch (err) {
      console.error("Gagal mengubah status tugas:", err);
      toast?.error("Gagal mengubah status pengerjaan tugas.");
    }
  };

  // ---------------------------------------------------------------------------
  // HANDLERS: MUTABAAH CRUD
  // ---------------------------------------------------------------------------
  const handleSaveMutabaah = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db || !mutabaahFormData.studentId) return;

    const stUser = studentUsers.find((s) => s.id === mutabaahFormData.studentId);
    if (!stUser) {
      toast?.error("Siswa tidak ditemukan.");
      return;
    }

    try {
      const canonicalTeacher = normalizeTeacherName(mutabaahFormData.teacherName);
      if (mutabaahFormData.id) {
        await updateDoc(doc(db, "mutabaah_tahfizh", mutabaahFormData.id), {
          studentName: stUser.name,
          category: mutabaahFormData.category,
          className: mutabaahFormData.className,
          semester: Number(mutabaahFormData.semester),
          suratAyat: mutabaahFormData.suratAyat,
          predikat: mutabaahFormData.predikat,
          teacherName: canonicalTeacher,
          date: mutabaahFormData.date,
        });
        toast?.success("Setoran Tahfidz berhasil diperbarui!");
      } else {
        await addDoc(collection(db, "mutabaah_tahfizh"), {
          studentId: stUser.id,
          studentName: stUser.name,
          category: mutabaahFormData.category,
          className: mutabaahFormData.className,
          semester: Number(mutabaahFormData.semester),
          suratAyat: mutabaahFormData.suratAyat,
          predikat: mutabaahFormData.predikat,
          teacherName: canonicalTeacher,
          date: mutabaahFormData.date,
          timestamp: Date.now(),
        });
        toast?.success("Setoran Tahfidz siswa berhasil dicatat!");
      }

      setIsMutabaahModalOpen(false);
      setMutabaahFormData({
        id: "",
        studentId: "",
        category: "SMA",
        className: "SMA Kelas 1",
        semester: 1,
        suratAyat: "",
        predikat: "Mumtaz",
        teacherName: user?.name || "Ust. Nur Udin",
        date: getWIBDateString(),
      });
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menyimpan setoran mutabaah.");
    }
  };

  const handleDeleteMutabaah = async (id: string, studentName: string) => {
    if (!confirm(`Hapus catatan setoran tahfidz siswa "${studentName}"?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "mutabaah_tahfizh", id));
      toast?.success("Catatan mutabaah berhasil dihapus.");
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menghapus mutabaah.");
    }
  };

  // ---------------------------------------------------------------------------
  // HANDLERS: BANK MATERI AI (UPLOAD TXT & DELETE)
  // ---------------------------------------------------------------------------
  const handleUploadMateri = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materiTitle || !materiSubject || !materiFile) {
      toast?.error("Mohon lengkapi judul, mapel, dan file TXT.");
      return;
    }

    setUploadLoading(true);
    try {
      const db = getDb();
      if (!db) return;

      const text = await materiFile.text();
      const CHUNK_SIZE = 500000;
      const chunks: string[] = [];
      for (let i = 0; i < text.length; i += CHUNK_SIZE) {
        chunks.push(text.slice(i, i + CHUNK_SIZE));
      }

      const bookRef = await addDoc(collection(db, "books"), {
        title: materiTitle,
        subject: materiSubject,
        sizeBytes: materiFile.size,
        totalChunks: chunks.length,
        createdAt: new Date().toISOString(),
        uploadedBy: user?.name || "Admin",
      });

      await setDoc(doc(db, "books_content", bookRef.id), {
        content: chunks[0] || "",
        chunks: chunks,
        totalLength: text.length,
      });

      toast?.success("Materi berhasil diunggah ke Bank Materi AI!");
      setIsUploadMateriOpen(false);
      setMateriTitle("");
      setMateriFile(null);
      fetchAllData();
    } catch (err: any) {
      console.error(err);
      toast?.error("Gagal mengunggah materi: " + err.message);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeleteBook = async (id: string, title: string) => {
    if (!confirm(`Hapus materi "${title}" dari Bank Materi?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "books", id));
      await deleteDoc(doc(db, "books_content", id));
      toast?.success("Materi berhasil dihapus.");
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menghapus materi.");
    }
  };

  // ---------------------------------------------------------------------------
  // HANDLERS: RAPOT ARCHIVES CRUD
  // ---------------------------------------------------------------------------
  const handleSaveRapotArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rapotStudentId || !rapotSemesterName) {
      toast?.error("Mohon pilih siswa dan nama semester!");
      return;
    }

    const stUser = studentUsers.find((s) => s.id === rapotStudentId);
    if (!stUser) return;

    const validStats = rapotMapelStats.filter((m) => m.mapel.trim() !== "");
    if (validStats.length === 0) {
      toast?.error("Minimal masukkan 1 mata pelajaran!");
      return;
    }

    const db = getDb();
    if (!db) return;

    try {
      await addDoc(collection(db, "rapot_archives"), {
        studentId: stUser.id,
        studentName: stUser.name,
        className: stUser.className || "SMA Kelas 1",
        semesterName: rapotSemesterName,
        mapelStats: validStats,
        createdAt: Date.now(),
      });

      toast?.success(`Arsip rapot untuk ${stUser.name} berhasil disimpan!`);
      setIsRapotModalOpen(false);
      setRapotStudentId("");
      setRapotSemesterName("");
      setRapotMapelStats([{ mapel: "FIQIH 01", finalScore: 85 }]);
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menyimpan arsip rapot.");
    }
  };

  const handleDeleteRapot = async (id: string, studentName: string) => {
    if (!confirm(`Hapus arsip rapot siswa "${studentName}"?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "rapot_archives", id));
      toast?.success("Arsip rapot berhasil dihapus.");
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menghapus arsip rapot.");
    }
  };

  // ---------------------------------------------------------------------------
  // EXPORT TO EXCEL HELPERS
  // ---------------------------------------------------------------------------
  const exportJurnalExcel = () => {
    const rows = filteredJurnals.map((j, idx) => ({
      No: idx + 1,
      Tanggal: j.date,
      "Nama Ustadz": normalizeTeacherName(j.teacherName || ""),
      Jenjang: j.category || getCategoryFromClassName(j.className || ""),
      Kelas: j.className,
      "Mata Pelajaran": j.subject,
      "Topik / Materi": j.topic,
      "Catatan KBM": j.notes || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jurnal KBM");
    XLSX.writeFile(wb, `Rekap_Jurnal_Mengajar_${getWIBDateString()}.xlsx`);
    toast?.success("Jurnal KBM berhasil diexport ke Excel.");
  };

  const exportTugasExcel = () => {
    const rows = filteredAssignments.map((a, idx) => ({
      No: idx + 1,
      "Judul Tugas / Kuis": a.title || a.quizTitle,
      "Mata Pelajaran": a.subject,
      "Target Kelas": a.targetClass,
      "Guru Pengampu": a.canonicalTeacher,
      "Jumlah Soal": a.quizData?.length || 0,
      "Sudah Mengerjakan": a.submissionsCount,
      "Rata-rata Nilai": a.averageScore,
      Tenggat: a.dueDate || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Evaluasi Tugas");
    XLSX.writeFile(wb, `Rekap_Tugas_Dan_Nilai_${getWIBDateString()}.xlsx`);
    toast?.success("Rekap Nilai Tugas berhasil diexport ke Excel.");
  };

  const exportMutabaahExcel = () => {
    const rows = filteredMutabaah.map((m, idx) => ({
      No: idx + 1,
      "Nama Siswa": m.studentName,
      Kelas: m.className,
      Jenjang: m.category || getCategoryFromClassName(m.className || ""),
      Semester: `Semester ${m.semester}`,
      "Surat & Ayat": m.suratAyat,
      Predikat: m.predikat,
      "Guru Pembimbing": normalizeTeacherName(m.teacherName || ""),
      Tanggal: m.date || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mutabaah Tahfidz");
    XLSX.writeFile(wb, `Rekap_Mutabaah_Tahfidz_${getWIBDateString()}.xlsx`);
    toast?.success("Rekap Mutabaah Tahfidz berhasil diexport ke Excel.");
  };

  if (!isMounted) return null;

  return (
    <div className="w-full space-y-6 pb-16">
      
      {/* ===================================================================== */}
      {/* 1. EXECUTIVE COMMAND HEADER BAR                                       */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline flex flex-col md:flex-row md:items-center justify-between gap-5 transition-colors">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
              Pusat Arsip Akademik
            </span>
            <span className="text-xs font-medium text-m3-onSurfaceVariant">
              • Ma&apos;had Sahil
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-m3-onSurface flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-mti-navy text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            Arsip Pembelajaran
          </h1>
          <p className="text-m3-onSurfaceVariant font-medium text-xs md:text-sm mt-1 max-w-2xl">
            Jurnal KBM, tugas &amp; kuis siswa, mutabaah tahfidz, bank soal, dan rapot.
          </p>
        </div>

        {/* Live Clock & Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 bg-m3-surfaceLow border border-m3-outline px-3.5 py-2 rounded-xl text-m3-onSurface">
            <Clock className="w-4 h-4 text-m3-primary" />
            <div className="flex flex-col">
              <span className="text-xs font-medium text-m3-onSurfaceVariant">Waktu KBM</span>
              <span className="text-xs font-semibold font-mono tabular-nums text-m3-onSurface">{currentTimeStr || "Memuat..."}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={loading || refreshing}
            className="flex items-center gap-2 px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline rounded-xl font-semibold text-xs text-m3-onSurface transition-colors disabled:opacity-50 cursor-pointer"
            title="Muat ulang seluruh data arsip"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-m3-onSurfaceVariant ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Menyinkronkan..." : "Sinkronkan"}</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. PRIMARY TAB SWITCHER                                               */}
      {/* ===================================================================== */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-m3-outline">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "overview"
              ? "bg-mti-navy text-white"
              : "bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface border border-m3-outline"
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Ringkasan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("jurnal")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "jurnal"
              ? "bg-mti-navy text-white"
              : "bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface border border-m3-outline"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Jurnal KBM</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
            activeTab === "jurnal" ? "bg-white/20 text-white" : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
          }`}>
            {jurnals.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tugas")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "tugas"
              ? "bg-mti-navy text-white"
              : "bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface border border-m3-outline"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Tugas &amp; Kuis</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
            activeTab === "tugas" ? "bg-white/20 text-white" : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
          }`}>
            {assignments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("mutabaah")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "mutabaah"
              ? "bg-mti-navy text-white"
              : "bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface border border-m3-outline"
          }`}
        >
          <PenTool className="w-4 h-4" />
          <span>Tahfidz</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
            activeTab === "mutabaah" ? "bg-white/20 text-white" : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
          }`}>
            {mutabaah.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("materi_rapot")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "materi_rapot"
              ? "bg-mti-navy text-white"
              : "bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface border border-m3-outline"
          }`}
        >
          <Library className="w-4 h-4" />
          <span>Bank Soal &amp; Rapot</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
            activeTab === "materi_rapot" ? "bg-white/20 text-white" : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
          }`}>
            {books.length} Buku • {rapotArchives.length} Rapot
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("silabus")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "silabus"
              ? "bg-mti-navy text-white"
              : "bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface border border-m3-outline"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Silabus &amp; Kurikulum</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
            activeTab === "silabus" ? "bg-white/20 text-white" : "bg-m3-surfaceLow text-m3-onSurface border border-m3-outline"
          }`}>
            {syllabi.length} Silabus
          </span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: OVERVIEW & LIVE ACADEMIC ANALYTICS                             */}
      {/* ===================================================================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Total Jurnal Mengajar
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-onSurface mt-1 tabular-nums">
                  {jurnals.length} <span className="text-xs font-medium text-m3-onSurfaceVariant">Sesi</span>
                </h3>
                <span className="text-xs font-medium text-m3-primary mt-1 block">
                  Terdokumentasi Lengkap
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Tugas &amp; Kuis Diterbitkan
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-primary mt-1 tabular-nums">
                  {assignments.length} <span className="text-xs font-medium text-m3-onSurfaceVariant">Tugas</span>
                </h3>
                <span className="text-xs font-medium text-m3-onSurfaceVariant mt-1 block tabular-nums">
                  {studentAnswers.length} Jawaban Terkumpul
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Setoran Mutabaah Tahfidz
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-secondary mt-1 tabular-nums">
                  {mutabaah.length} <span className="text-xs font-medium text-m3-onSurfaceVariant">Setoran</span>
                </h3>
                <span className="text-xs font-medium text-m3-secondary mt-1 block">
                  Tahfidz Qur&apos;an Siswa
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                <PenTool className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Bank Materi &amp; Arsip Rapot
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-tertiary mt-1 tabular-nums">
                  {books.length + rapotArchives.length}{" "}
                  <span className="text-xs font-medium text-m3-onSurfaceVariant">Berkas</span>
                </h3>
                <span className="text-xs font-medium text-m3-tertiary mt-1 block tabular-nums">
                  {books.length} Buku TXT • {rapotArchives.length} Rapot
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center">
                <Library className="w-6 h-6" />
              </div>
            </div>

          </div>

          {/* Middle Row: Trend Chart + Jenjang Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Cols: 7-Day Academic Trend */}
            <div className="lg:col-span-2 bg-m3-surface rounded-2xl p-6 border border-m3-outline space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
                <div>
                  <h3 className="text-base font-bold text-m3-onSurface flex items-center gap-2">
                    <Activity className="w-4 h-4 text-m3-primary" />
                    Tren Aktivitas Pembelajaran (7 Hari Terakhir)
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                    Frekuensi pencatatan jurnal mengajar, penerbitan tugas kuis, dan setoran mutabaah
                  </p>
                </div>
              </div>

              <div className="w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activityTrendData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE3E8" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #DDE3E8",
                        backgroundColor: "#07364B",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: "10px", fontSize: "12px", fontWeight: "600" }} />
                    <Line
                      name="Jurnal KBM"
                      type="monotone"
                      dataKey="Jurnal"
                      stroke="#07364B"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#07364B" }}
                      activeDot={{ r: 5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      name="Tugas & Kuis"
                      type="monotone"
                      dataKey="Tugas"
                      stroke="#935900"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#935900" }}
                      activeDot={{ r: 5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      name="Setoran Tahfidz"
                      type="monotone"
                      dataKey="Tahfidz"
                      stroke="#006B36"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#006B36" }}
                      activeDot={{ r: 5 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Right 1 Col: Aktivitas per Jenjang */}
            <div className="bg-m3-surface rounded-2xl p-6 border border-m3-outline space-y-4 flex flex-col justify-between transition-colors">
              <div>
                <div className="pb-3 border-b border-m3-outline flex items-center justify-between">
                  <h3 className="text-base font-bold text-m3-onSurface flex items-center gap-2">
                    <Layers className="w-4 h-4 text-m3-primary" />
                    Distribusi per Jenjang
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                    Total Aktivitas
                  </span>
                </div>

                <div className="space-y-3.5 mt-4">
                  {jenjangLearningStats.map((j) => (
                    <div key={j.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-m3-onSurface">{j.category}</span>
                        <span className="text-m3-onSurfaceVariant tabular-nums">
                          {j.jurnals} Jurnal • {j.tugas} Tugas • {j.mutabaah} Tahfidz
                        </span>
                      </div>
                      <div className="w-full h-2 bg-m3-surfaceLow rounded-full overflow-hidden flex">
                        <div
                          className="bg-mti-navy h-full"
                          style={{ width: `${Math.min(100, j.jurnals * 5)}%` }}
                          title={`Jurnal: ${j.jurnals}`}
                        />
                        <div
                          className="bg-m3-tertiary h-full"
                          style={{ width: `${Math.min(100, j.tugas * 5)}%` }}
                          title={`Tugas: ${j.tugas}`}
                        />
                        <div
                          className="bg-m3-secondary h-full"
                          style={{ width: `${Math.min(100, j.mutabaah * 5)}%` }}
                          title={`Tahfidz: ${j.mutabaah}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-m3-outline flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab("jurnal")}
                  className="text-m3-primary font-semibold hover:underline flex items-center gap-1 text-xs cursor-pointer"
                >
                  Buka Jurnal Mengajar <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

          {/* Bottom Navigation Shortcut Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <button
              type="button"
              onClick={() => setActiveTab("jurnal")}
              className="bg-m3-surface p-5 rounded-2xl border border-m3-outline hover:border-m3-primary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3.5 mb-2">
                <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center group-hover:bg-mti-navy group-hover:text-white transition-colors">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-sm">Jurnal KBM Guru</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Log mengajar harian</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-primary mt-2">
                Kelola Jurnal <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tugas")}
              className="bg-m3-surface p-5 rounded-2xl border border-m3-outline hover:border-m3-primary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3.5 mb-2">
                <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center group-hover:bg-mti-navy group-hover:text-white transition-colors">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-sm">Tugas &amp; Evaluasi</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Rekap nilai kuis &amp; ujian</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-primary mt-2">
                Buka Evaluasi <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("mutabaah")}
              className="bg-m3-surface p-5 rounded-2xl border border-m3-outline hover:border-m3-secondary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3.5 mb-2">
                <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center group-hover:bg-m3-secondary group-hover:text-m3-onSecondary transition-colors">
                  <PenTool className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-sm">Mutabaah Tahfidz</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Setoran hafalan Qur&apos;an</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-secondary mt-2">
                Buka Mutabaah <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("materi_rapot")}
              className="bg-m3-surface p-5 rounded-2xl border border-m3-outline hover:border-m3-tertiary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3.5 mb-2">
                <div className="w-10 h-10 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center group-hover:bg-m3-tertiary group-hover:text-white transition-colors">
                  <Library className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-sm">Materi &amp; Rapot</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Bank Soal TXT &amp; Rapot</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-tertiary mt-2">
                Buka Bank Materi <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </button>

          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: JURNAL MENGAJAR ASATIDZAH                                      */}
      {/* ===================================================================== */}
      {activeTab === "jurnal" && (
        <div className="space-y-6">
          {/* SOP Admin: Bagikan Ringkasan Jurnal Mingguan ke Grup WA (Jumat Sore) */}
          <AdminWeeklyJournalWhatsAppShare defaultOpen={true} />

          <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Header Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            <div>
              <h3 className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <FileText className="w-5 h-5 text-m3-primary" />
                Arsip Jurnal Mengajar Asatidzah
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                Pantau seluruh catatan KBM, materi yang diajarkan, dan catatan evaluasi harian guru
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setJurnalEditData({
                    id: "",
                    teacherName: DAFTAR_ASATIDZAH_STANDAR[0],
                    category: "SMA",
                    className: getClassesForCategory("SMA")[0] || "SMA Kelas 1",
                    subject: MATA_PELAJARAN[0],
                    topic: "",
                    notes: "",
                    date: getWIBDateString(),
                  });
                  setIsJurnalEditOpen(true);
                }}
                className="px-3.5 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Input Jurnal Manual
              </button>

              <button
                type="button"
                onClick={exportJurnalExcel}
                className="px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline text-m3-onSurface rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-m3-primary" /> Export Excel
              </button>
            </div>
          </div>

          {/* Multi-Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            
            {/* Filter Jenjang */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Jenjang
              </label>
              <select
                value={jurnalFilterCategory}
                onChange={(e) => {
                  setJurnalFilterCategory(e.target.value);
                  setJurnalFilterClass("all");
                }}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Jenjang</option>
                {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Class */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Rombel / Kelas
              </label>
              <select
                value={jurnalFilterClass}
                onChange={(e) => setJurnalFilterClass(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Kelas</option>
                {getClassesForCategory(jurnalFilterCategory === "all" ? "SMA" : jurnalFilterCategory).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Teacher */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Asatidzah Pengampu
              </label>
              <select
                value={jurnalFilterTeacher}
                onChange={(e) => setJurnalFilterTeacher(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Ustadz</option>
                {distinctTeachersInJurnals.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Month */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Bulan KBM
              </label>
              <select
                value={jurnalFilterMonth}
                onChange={(e) => setJurnalFilterMonth(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary cursor-pointer"
              >
                <option value="all">Semua Bulan</option>
                {availableJournalMonths.map((m) => {
                  const isCurrent = m.value === getWIBDateString().slice(0, 7);
                  return (
                    <option key={m.value} value={m.value}>
                      {m.label} {isCurrent ? "(Bulan Ini)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Filter Date */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Tanggal KBM
              </label>
              <input
                type="date"
                value={jurnalFilterDate}
                onChange={(e) => setJurnalFilterDate(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              />
            </div>

            {/* Search Input */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Cari Materi / Topik
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={jurnalSearch}
                  onChange={(e) => setJurnalSearch(e.target.value)}
                  placeholder="Topik / Mapel..."
                  className="w-full pl-8 pr-2 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>
            </div>

          </div>

          {/* Summary & Reset Filter */}
          <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant px-1">
            <div className="flex items-center gap-2 flex-wrap tabular-nums">
              <span>
                Menampilkan <strong className="text-m3-onSurface">{filteredJurnals.length}</strong> dari <strong className="text-m3-onSurface">{jurnals.length}</strong> catatan jurnal
              </span>
              {jurnalFilterMonth !== "all" && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>Bulan: {formatIndonesianMonthYear(jurnalFilterMonth)}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setJurnalSearch("");
                setJurnalFilterCategory("all");
                setJurnalFilterClass("all");
                setJurnalFilterSubject("all");
                setJurnalFilterTeacher("all");
                setJurnalFilterMonth("all");
                setJurnalFilterDate("");
              }}
              className="text-m3-primary font-semibold hover:underline cursor-pointer"
            >
              Reset Filter
            </button>
          </div>

          {/* Jurnal Records Table */}
          <div className="border border-m3-outline rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                  <tr>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Topik &amp; Pembahasan</th>
                    <th className="py-3 px-4">Rombel Kelas</th>
                    <th className="py-3 px-4">Ustadz Pengampu</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {filteredJurnals.length > 0 ? (
                    filteredJurnals.map((j) => (
                      <tr key={j.id} className="hover:bg-m3-surfaceLow transition-colors">
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-m3-onSurface whitespace-nowrap">
                          {j.date}
                        </td>
                        <td className="py-3 px-4 font-semibold text-m3-onSurface">
                          <span className="px-2 py-0.5 rounded-md bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold">
                            {j.subject}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-m3-onSurface font-medium max-w-xs">
                          <p className="truncate font-semibold">{j.topic || "Pembahasan KBM"}</p>
                          {j.notes && <p className="text-xs text-m3-onSurfaceVariant truncate mt-0.5">{j.notes}</p>}
                        </td>
                        <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium whitespace-nowrap">
                          {j.className}
                        </td>
                        <td className="py-3 px-4 font-semibold text-m3-onSurface whitespace-nowrap">
                          {normalizeTeacherName(j.teacherName || "")}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedJurnalDetail(j)}
                              aria-label="Lihat Detail Jurnal"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary hover:bg-m3-primaryContainer/50 rounded-lg transition-colors cursor-pointer"
                              title="Lihat Detail Jurnal"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setJurnalEditData({
                                  id: j.id,
                                  teacherName: j.teacherName || "",
                                  category: j.category || getCategoryFromClassName(j.className || ""),
                                  className: j.className || "",
                                  subject: j.subject || MATA_PELAJARAN[0],
                                  topic: j.topic || "",
                                  notes: j.notes || "",
                                  date: j.date || getWIBDateString(),
                                });
                                setIsJurnalEditOpen(true);
                              }}
                              aria-label="Edit Jurnal"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary hover:bg-m3-primaryContainer/50 rounded-lg transition-colors cursor-pointer"
                              title="Edit Jurnal"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteJurnal(j.id, j.topic || j.subject)}
                              aria-label="Hapus Jurnal"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer/50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Jurnal"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                        Tidak ada jurnal pembelajaran yang cocok dengan filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: TUGAS, KUIS & EVALUASI NILAI SISWA                            */}
      {/* ===================================================================== */}
      {activeTab === "tugas" && (
        <div className="space-y-6">
          {/* SOP Admin: Bagikan Pengingat Tugas & Ujian Grup WA */}
          <AdminAssignmentWhatsAppShare defaultOpen={true} />

          <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Header Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            <div>
              <h3 className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <Award className="w-5 h-5 text-m3-primary" />
                Arsip Evaluasi, Tugas &amp; Kuis Siswa
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                Rekapitulasi seluruh tugas, kuis, dan ujian dengan statistik rata-rata nilai kelas dan status pengerjaan siswa
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportTugasExcel}
                className="px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline text-m3-onSurface rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-m3-primary" /> Export Rekap Nilai
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Filter Type / Category */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Kategori Evaluasi
              </label>
              <select
                value={tugasFilterType}
                onChange={(e) => setTugasFilterType(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Kategori (TAP &amp; Ujian)</option>
                <option value="tap">Tugas Akhir Pekan (TAP)</option>
                <option value="ujian">Ujian Semester / Formatif</option>
              </select>
            </div>

            {/* Filter Class */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Target Kelas
              </label>
              <select
                value={tugasFilterClass}
                onChange={(e) => setTugasFilterClass(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Kelas</option>
                {getClassesForCategory("SMA").concat(getClassesForCategory("MTI")).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Subject */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Mata Pelajaran
              </label>
              <select
                value={tugasFilterSubject}
                onChange={(e) => setTugasFilterSubject(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Mapel</option>
                {MATA_PELAJARAN.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Cari Judul / Ustadz
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tugasSearch}
                  onChange={(e) => setTugasSearch(e.target.value)}
                  placeholder="Judul / Ustadz..."
                  className="w-full pl-8 pr-2 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>
            </div>

          </div>

          {/* Assignments Grid / Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAssignments.length > 0 ? (
              filteredAssignments.map((a) => {
                const catInfo = getAssignmentCategoryInfo(a);
                return (
                  <div
                    key={a.id}
                    className="p-5 bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline rounded-2xl transition-colors flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${catInfo.color}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${catInfo.dotColor}`} />
                            {catInfo.label}
                          </span>
                          <span className="text-xs font-medium text-m3-onSurfaceVariant bg-m3-surface px-2 py-0.5 rounded-md border border-m3-outline">
                            {a.targetClass || "Semua Siswa"}
                          </span>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1 shrink-0 ${
                          a.status === "ditutup"
                            ? "bg-m3-errorContainer text-m3-onErrorContainer"
                            : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                        }`}>
                          {a.status === "ditutup" ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          {a.status === "ditutup" ? "Ditutup" : "Aktif"}
                        </span>
                      </div>

                      <h4 className="font-bold text-m3-onSurface text-sm sm:text-base leading-snug">
                        {a.title || a.quizTitle || "Tugas & Kuis KBM"}
                      </h4>

                      {a.subject && a.subject !== "Umum" && a.subject !== (a.title || a.quizTitle) && (
                        <p className="text-xs text-m3-primary font-semibold">
                          Mapel: {a.subject}
                        </p>
                      )}

                      <p className="text-xs text-m3-onSurfaceVariant font-medium flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5" />
                        Ustadz: <strong className="text-m3-onSurface">{a.canonicalTeacher}</strong>
                      </p>
                    </div>

                    <div className="pt-3 border-t border-m3-outline flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-3 text-xs">
                        <div>
                          <span className="text-xs text-m3-onSurfaceVariant font-medium block">Terkumpul</span>
                          <span className="font-bold text-m3-onSurface tabular-nums">
                            {a.submissionsCount} / {a.targetStudentsCount || "-"} Siswa
                          </span>
                        </div>
                        <div className="h-6 w-px bg-m3-outline" />
                        <div>
                          <span className="text-xs text-m3-onSurfaceVariant font-medium block">Rata-Rata</span>
                          <span
                            className={`font-bold tabular-nums ${
                              a.averageScore >= 80
                                ? "text-m3-secondary"
                                : a.averageScore >= 60
                                ? "text-m3-primary"
                                : "text-m3-tertiary"
                            }`}
                          >
                            {a.submissionsCount > 0 ? `${a.averageScore} Poin` : "Belum Ada"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAssignmentStatus(a.id, a.status)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                            a.status === "ditutup"
                              ? "bg-m3-secondaryContainer hover:bg-m3-secondaryContainer/80 text-m3-onSecondaryContainer"
                              : "bg-m3-tertiaryContainer hover:bg-m3-tertiaryContainer/80 text-m3-onTertiaryContainer"
                          }`}
                          title={a.status === "ditutup" ? "Buka kembali pengerjaan tugas" : "Tutup pengerjaan tugas"}
                        >
                          {a.status === "ditutup" ? (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Buka</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Tutup</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedAssignmentDetail(a)}
                          className="px-3.5 py-1.5 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Rincian Nilai
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-2 py-12 text-center text-m3-onSurfaceVariant font-medium">
                Tidak ada tugas atau kuis yang cocok dengan filter.
              </div>
            )}
          </div>

        </div>
      </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MUTABAAH TAHFIDZ SISWA                                        */}
      {/* ===================================================================== */}
      {activeTab === "mutabaah" && (
        <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Header Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            <div>
              <h3 className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <PenTool className="w-5 h-5 text-m3-secondary" />
                Arsip Mutabaah &amp; Setoran Tahfidz Siswa
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                Monitoring capaian hafalan Al-Qur&apos;an siswa per semester beserta catatan predikat kelancaran
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMutabaahFormData({
                    id: "",
                    studentId: studentUsers[0]?.id || "",
                    category: "SMA",
                    className: "SMA Kelas 1",
                    semester: 1,
                    suratAyat: "",
                    predikat: "Mumtaz",
                    teacherName: user?.name || "Ust. Nur Udin",
                    date: getWIBDateString(),
                  });
                  setIsMutabaahModalOpen(true);
                }}
                className="px-3.5 py-2 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Input Setoran Tahfidz
              </button>

              <button
                type="button"
                onClick={exportMutabaahExcel}
                className="px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline text-m3-onSurface rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-m3-secondary" /> Export Excel
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            
            {/* Filter Class */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Rombel / Kelas
              </label>
              <select
                value={mutabaahFilterClass}
                onChange={(e) => setMutabaahFilterClass(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Kelas</option>
                {getClassesForCategory("SMA").concat(getClassesForCategory("MTI")).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Predikat */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Predikat Setoran
              </label>
              <select
                value={mutabaahFilterPredikat}
                onChange={(e) => setMutabaahFilterPredikat(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Predikat</option>
                {TAHFIZH_PREDIKAT.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Cari Siswa / Surat
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={mutabaahSearch}
                  onChange={(e) => setMutabaahSearch(e.target.value)}
                  placeholder="Nama siswa / Surat..."
                  className="w-full pl-8 pr-2 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>
            </div>

          </div>

          {/* Mutabaah Table */}
          <div className="border border-m3-outline rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                  <tr>
                    <th className="py-3 px-4">Nama Siswa</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4">Semester</th>
                    <th className="py-3 px-4">Surat &amp; Ayat Yang Disetor</th>
                    <th className="py-3 px-4">Predikat</th>
                    <th className="py-3 px-4">Pembimbing</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {filteredMutabaah.length > 0 ? (
                    filteredMutabaah.map((m) => (
                      <tr key={m.id} className="hover:bg-m3-surfaceLow transition-colors">
                        <td className="py-3 px-4 font-semibold text-m3-onSurface">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer font-bold text-xs flex items-center justify-center">
                              {(m.studentName || "S").charAt(0)}
                            </div>
                            <span>{m.studentName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">{m.className}</td>
                        <td className="py-3 px-4 font-semibold text-m3-onSurface tabular-nums">Semester {m.semester || 1}</td>
                        <td className="py-3 px-4 font-semibold text-m3-secondary">{m.suratAyat}</td>
                        <td className="py-3 px-4">
                          {(() => {
                            const match = TAHFIZH_PREDIKAT.find(
                              (p) => p.code === m.predikat || p.label === m.predikat
                            );
                            if (match) {
                              return (
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-semibold text-xs border ${match.color}`}
                                >
                                  {match.label.split(" ")[0]} ({match.code})
                                </span>
                              );
                            }
                            return (
                              <span className="px-2.5 py-0.5 rounded-full font-semibold text-xs bg-m3-surfaceLow text-m3-onSurface border border-m3-outline">
                                {m.predikat || "-"}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">
                          {normalizeTeacherName(m.teacherName || "")}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setMutabaahFormData({
                                  id: m.id,
                                  studentId: m.studentId || "",
                                  category: m.category || "SMA",
                                  className: m.className || "",
                                  semester: m.semester || 1,
                                  suratAyat: m.suratAyat || "",
                                  predikat: m.predikat || "Mumtaz",
                                  teacherName: m.teacherName || "",
                                  date: m.date || getWIBDateString(),
                                });
                                setIsMutabaahModalOpen(true);
                              }}
                              aria-label="Edit Setoran"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-secondary rounded-lg transition-colors cursor-pointer"
                              title="Edit Setoran"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMutabaah(m.id, m.studentName)}
                              aria-label="Hapus Setoran"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg transition-colors cursor-pointer"
                              title="Hapus Setoran"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                        Tidak ada setoran tahfidz yang cocok dengan filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: BANK MATERI AI & ARSIP RAPOT                                   */}
      {/* ===================================================================== */}
      {activeTab === "materi_rapot" && (
        <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Top Switcher & Action Buttons */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setMateriRapotSubTab("materi")}
                className={`px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer tabular-nums ${
                  materiRapotSubTab === "materi"
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                }`}
              >
                Bank Materi &amp; Soal AI ({books.length} Buku)
              </button>
              <button
                type="button"
                onClick={() => setMateriRapotSubTab("rapot")}
                className={`px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer tabular-nums ${
                  materiRapotSubTab === "rapot"
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                }`}
              >
                Arsip Transkrip Rapot ({rapotArchives.length} Berkas)
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {materiRapotSubTab === "materi" ? (
                <button
                  type="button"
                  onClick={() => setIsUploadMateriOpen(true)}
                  className="px-4 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" /> Unggah Materi TXT
                </button>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href="/dashboard/admin/rapot"
                    className="px-4 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <FileText className="w-4 h-4" /> Buku Nilai Rapot (Otomatis &amp; Cetak)
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIsRapotModalOpen(true)}
                    className="px-4 py-2 bg-m3-tertiary hover:bg-m3-tertiary/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Input Transkrip Manual
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SUB-VIEW 1: BANK MATERI AI LIST */}
          {materiRapotSubTab === "materi" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {books.length > 0 ? (
                books.map((b) => (
                  <div
                    key={b.id}
                    className="p-5 bg-m3-surfaceLow border border-m3-outline rounded-2xl flex flex-col justify-between gap-3 hover:border-m3-primary/50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-m3-onSurface text-sm truncate">{b.title}</h4>
                        <span className="text-xs font-semibold text-m3-primary block">{b.subject}</span>
                        <p className="text-xs text-m3-onSurfaceVariant mt-1 tabular-nums">
                          Ukuran: {Math.round((b.sizeBytes || 0) / 1024)} KB • Pengunggah: {b.uploadedBy || "Admin"}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-m3-outline flex items-center justify-between text-xs">
                      <span className="text-xs text-m3-onSurfaceVariant font-mono tabular-nums">
                        {b.createdAt ? new Date(b.createdAt).toLocaleDateString("id-ID") : "-"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteBook(b.id, b.title)}
                        aria-label="Hapus Materi"
                        className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg transition-colors cursor-pointer"
                        title="Hapus Materi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-3 py-12 text-center text-m3-onSurfaceVariant font-medium">
                  Belum ada bahan ajar atau bank soal TXT yang diunggah.
                </div>
              )}
            </div>
          )}

          {/* SUB-VIEW 2: ARSIP RAPOT LIST */}
          {materiRapotSubTab === "rapot" && (
            <div className="border border-m3-outline rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                    <tr>
                      <th className="py-3 px-4">Nama Siswa</th>
                      <th className="py-3 px-4">Rombel Kelas</th>
                      <th className="py-3 px-4">Semester</th>
                      <th className="py-3 px-4">Jumlah Mapel</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-outline">
                    {rapotArchives.length > 0 ? (
                      rapotArchives.map((arc) => (
                        <tr key={arc.id} className="hover:bg-m3-surfaceLow transition-colors">
                          <td className="py-3 px-4 font-semibold text-m3-onSurface">{arc.studentName}</td>
                          <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">{arc.className}</td>
                          <td className="py-3 px-4 font-semibold text-m3-onSurface">{arc.semesterName}</td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full font-semibold text-xs bg-m3-tertiaryContainer text-m3-onTertiaryContainer tabular-nums">
                              {arc.mapelStats?.length || 0} Mata Pelajaran
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteRapot(arc.id, arc.studentName)}
                              aria-label="Hapus Arsip Rapot"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg transition-colors cursor-pointer"
                              title="Hapus Arsip Rapot"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                          Belum ada arsip rapot masa lalu.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: SILABUS PEMBELAJARAN & MATRIKS KURIKULUM                       */}
      {/* ===================================================================== */}
      {activeTab === "silabus" && (
        <AdminSyllabusTab
          syllabi={syllabi}
          jurnals={jurnals}
          usersList={usersList}
          onRefresh={fetchAllData}
        />
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: DETAIL JURNAL MENGAJAR                                       */}
      {/* ===================================================================== */}
      {selectedJurnalDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arsip-jurnal-detail-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="arsip-jurnal-detail-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <FileText className="w-5 h-5 text-m3-primary" />
                Rincian Jurnal Pembelajaran
              </h3>
              <button
                type="button"
                aria-label="Tutup rincian jurnal"
                onClick={() => setSelectedJurnalDetail(null)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 bg-m3-primaryContainer/40 rounded-xl border border-m3-primary/25 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-m3-primary">{selectedJurnalDetail.subject}</span>
                  <span className="font-mono tabular-nums text-m3-onSurfaceVariant">{selectedJurnalDetail.date}</span>
                </div>
                <h4 className="text-sm font-bold text-m3-onSurface">{selectedJurnalDetail.topic || "Pembahasan KBM"}</h4>
                <p className="text-m3-onSurfaceVariant font-medium leading-relaxed">
                  {selectedJurnalDetail.notes || "Tidak ada catatan khusus."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <span className="text-xs text-m3-onSurfaceVariant font-medium block">Ustadz Pengampu</span>
                  <span className="font-semibold text-m3-onSurface mt-0.5 block">
                    {normalizeTeacherName(selectedJurnalDetail.teacherName || "")}
                  </span>
                </div>
                <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <span className="text-xs text-m3-onSurfaceVariant font-medium block">Rombel Kelas</span>
                  <span className="font-semibold text-m3-onSurface mt-0.5 block">
                    {selectedJurnalDetail.className} ({selectedJurnalDetail.category || "SMA"})
                  </span>
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedJurnalDetail(null)}
                  className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: EDIT / TAMBAH JURNAL MENGAJAR                                */}
      {/* ===================================================================== */}
      {isJurnalEditOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arsip-jurnal-edit-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="arsip-jurnal-edit-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <FileText className="w-5 h-5 text-m3-primary" />
                {jurnalEditData.id ? "Edit Jurnal KBM" : "Input Jurnal KBM Baru"}
              </h3>
              <button
                type="button"
                aria-label="Tutup form jurnal"
                onClick={() => setIsJurnalEditOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJurnal} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Nama Asatidzah</label>
                <input
                  type="text"
                  required
                  list="teachers-jurnal-list"
                  placeholder="Nama ustadz..."
                  value={jurnalEditData.teacherName}
                  onChange={(e) => setJurnalEditData({ ...jurnalEditData, teacherName: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
                <datalist id="teachers-jurnal-list">
                  {DAFTAR_ASATIDZAH_STANDAR.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Jenjang</label>
                  <select
                    value={jurnalEditData.category}
                    onChange={(e) =>
                      setJurnalEditData({
                        ...jurnalEditData,
                        category: e.target.value,
                        className: getClassesForCategory(e.target.value)[0] || "",
                      })
                    }
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                  >
                    {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Rombel Kelas</label>
                  <select
                    value={jurnalEditData.className}
                    onChange={(e) => setJurnalEditData({ ...jurnalEditData, className: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                  >
                    {getClassesForCategory(jurnalEditData.category).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Mata Pelajaran</label>
                  <select
                    value={jurnalEditData.subject}
                    onChange={(e) => setJurnalEditData({ ...jurnalEditData, subject: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                  >
                    {Array.from(
                      new Set([
                        ...(jurnalEditData.subject ? [jurnalEditData.subject] : []),
                        ...getSubjectListForCategory(jurnalEditData.category || "SMA"),
                      ])
                    ).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={jurnalEditData.date}
                    onChange={(e) => setJurnalEditData({ ...jurnalEditData, date: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Topik &amp; Pembahasan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bab Thaharah - Wudhu dan Rukunnya"
                  value={jurnalEditData.topic}
                  onChange={(e) => setJurnalEditData({ ...jurnalEditData, topic: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Catatan KBM</label>
                <textarea
                  rows={3}
                  placeholder="Catatan perkembangan belajar siswa..."
                  value={jurnalEditData.notes}
                  onChange={(e) => setJurnalEditData({ ...jurnalEditData, notes: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div className="pt-4 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsJurnalEditOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Simpan Jurnal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: DETAIL EVALUASI NILAI TUGAS / KUIS                           */}
      {/* ===================================================================== */}
      {selectedAssignmentDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arsip-assignment-detail-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-2xl w-full shadow-m3-3 border border-m3-outline space-y-5 max-h-[90vh] flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 id="arsip-assignment-detail-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                    <Award className="w-5 h-5 text-m3-primary" />
                    Rincian Hasil &amp; Nilai Siswa
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1 ${
                    selectedAssignmentDetail.status === "ditutup"
                      ? "bg-m3-errorContainer text-m3-onErrorContainer"
                      : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                  }`}>
                    {selectedAssignmentDetail.status === "ditutup" ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    {selectedAssignmentDetail.status === "ditutup" ? "Ditutup" : "Aktif"}
                  </span>
                </div>
                <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                  {selectedAssignmentDetail.title || selectedAssignmentDetail.quizTitle} • {selectedAssignmentDetail.targetClass}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian nilai"
                onClick={() => setSelectedAssignmentDetail(null)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs overflow-y-auto pr-1">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-m3-primaryContainer/50 rounded-xl border border-m3-primary/25 text-center">
                  <span className="text-xs text-m3-onSurfaceVariant font-medium block">Rata-Rata Nilai</span>
                  <span className="text-xl font-bold text-m3-primary mt-0.5 block tabular-nums">
                    {selectedAssignmentDetail.averageScore} Poin
                  </span>
                </div>
                <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline text-center">
                  <span className="text-xs text-m3-onSurfaceVariant font-medium block">Terkumpul</span>
                  <span className="text-xl font-bold text-m3-onSurface mt-0.5 block tabular-nums">
                    {selectedAssignmentDetail.submissionsCount} Siswa
                  </span>
                </div>
                <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline text-center">
                  <span className="text-xs text-m3-onSurfaceVariant font-medium block">Jumlah Soal</span>
                  <span className="text-xl font-bold text-m3-onSurface mt-0.5 block tabular-nums">
                    {selectedAssignmentDetail.quizData?.length || 0} Soal
                  </span>
                </div>
              </div>

              {/* Table of Submissions */}
              <div className="border border-m3-outline rounded-xl overflow-hidden mt-3">
                <table className="w-full text-left text-xs">
                  <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Nama Siswa</th>
                      <th className="py-2.5 px-3">Kelas</th>
                      <th className="py-2.5 px-3">Waktu Submit</th>
                      <th className="py-2.5 px-3 text-right">Nilai Akhir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-outline">
                    {selectedAssignmentDetail.submissionsList.length > 0 ? (
                      selectedAssignmentDetail.submissionsList.map((sub: any, sIdx: number) => (
                        <tr key={sIdx} className="hover:bg-m3-surfaceLow">
                          <td className="py-2.5 px-3 font-semibold text-m3-onSurface">{sub.studentName}</td>
                          <td className="py-2.5 px-3 text-m3-onSurfaceVariant font-medium">{sub.className}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-m3-onSurfaceVariant">
                            {sub.timestamp ? new Date(sub.timestamp).toLocaleString("id-ID") : "-"}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-m3-primary tabular-nums">
                            {sub.score || 0} Poin
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-m3-onSurfaceVariant font-medium">
                          Belum ada siswa yang mengumpulkan tugas ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-3 border-t border-m3-outline flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleToggleAssignmentStatus(selectedAssignmentDetail.id, selectedAssignmentDetail.status)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  selectedAssignmentDetail.status === "ditutup"
                    ? "bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary"
                    : "bg-m3-tertiary hover:bg-m3-tertiary/90 text-white"
                }`}
                title={selectedAssignmentDetail.status === "ditutup" ? "Buka kembali pengerjaan tugas" : "Tutup pengerjaan tugas"}
              >
                {selectedAssignmentDetail.status === "ditutup" ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Buka Pengerjaan</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Tutup Pengerjaan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSelectedAssignmentDetail(null)}
                className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: INPUT / EDIT MUTABAAH TAHFIDZ                                */}
      {/* ===================================================================== */}
      {isMutabaahModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arsip-mutabaah-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="arsip-mutabaah-modal-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <PenTool className="w-5 h-5 text-m3-secondary" />
                {mutabaahFormData.id ? "Edit Setoran Tahfidz" : "Input Setoran Tahfidz"}
              </h3>
              <button
                type="button"
                aria-label="Tutup modal setoran tahfidz"
                onClick={() => setIsMutabaahModalOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMutabaah} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Pilih Siswa</label>
                <select
                  required
                  value={mutabaahFormData.studentId}
                  onChange={(e) => {
                    const st = studentUsers.find((s) => s.id === e.target.value);
                    setMutabaahFormData({
                      ...mutabaahFormData,
                      studentId: e.target.value,
                      className: st?.className || "SMA Kelas 1",
                      category: st?.category || getCategoryFromClassName(st?.className || ""),
                    });
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-secondary"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {studentUsers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className || "Tanpa Kelas"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Semester</label>
                  <select
                    value={mutabaahFormData.semester}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, semester: Number(e.target.value) })
                    }
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-secondary"
                  >
                    {TAHFIZH_SEMESTERS.map((sem) => (
                      <option key={sem.id} value={sem.id}>
                        {sem.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Predikat</label>
                  <select
                    value={mutabaahFormData.predikat}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, predikat: e.target.value })
                    }
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-secondary"
                  >
                    {TAHFIZH_PREDIKAT.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Surat &amp; Ayat Yang Disetor</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: QS. Al-Baqarah: 1-50"
                  value={mutabaahFormData.suratAyat}
                  onChange={(e) =>
                    setMutabaahFormData({ ...mutabaahFormData, suratAyat: e.target.value })
                  }
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-secondary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Ustadz Pembimbing</label>
                  <input
                    type="text"
                    required
                    list="teachers-mutabaah-list"
                    value={mutabaahFormData.teacherName}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, teacherName: e.target.value })
                    }
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-secondary"
                  />
                  <datalist id="teachers-mutabaah-list">
                    {DAFTAR_ASATIDZAH_STANDAR.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Tanggal Setor</label>
                  <input
                    type="date"
                    required
                    value={mutabaahFormData.date}
                    onChange={(e) =>
                      setMutabaahFormData({ ...mutabaahFormData, date: e.target.value })
                    }
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-secondary"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMutabaahModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Simpan Setoran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: UNGGAH BANK MATERI TXT                                       */}
      {/* ===================================================================== */}
      {isUploadMateriOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arsip-upload-materi-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="arsip-upload-materi-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <Upload className="w-5 h-5 text-m3-primary" />
                Unggah Materi ke Bank Soal AI
              </h3>
              <button
                type="button"
                aria-label="Tutup modal unggah materi"
                onClick={() => setIsUploadMateriOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadMateri} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Judul Materi / Buku</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bank Soal Nahwu Jilid 1"
                  value={materiTitle}
                  onChange={(e) => setMateriTitle(e.target.value)}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Mata Pelajaran</label>
                <select
                  value={materiSubject}
                  onChange={(e) => setMateriSubject(e.target.value)}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                >
                  {MATA_PELAJARAN.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Pilih Berkas TXT (.txt)</label>
                <input
                  type="file"
                  accept=".txt"
                  required
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setMateriFile(e.target.files[0]);
                    }
                  }}
                  className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-m3-primaryContainer file:text-m3-onPrimaryContainer cursor-pointer"
                />
              </div>

              <div className="pt-4 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUploadMateriOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploadLoading}
                  className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploadLoading ? "Mengunggah..." : "Unggah Berkas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 6: INPUT TRANSKRIP RAPOT MASA LALU                              */}
      {/* ===================================================================== */}
      {isRapotModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arsip-rapot-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-m3-3 border border-m3-outline space-y-5 max-h-[90vh] flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="arsip-rapot-modal-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <FileArchive className="w-5 h-5 text-m3-tertiary" />
                Input Arsip Transkrip Rapot
              </h3>
              <button
                type="button"
                aria-label="Tutup modal arsip rapot"
                onClick={() => setIsRapotModalOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRapotArchive} className="space-y-4 text-xs overflow-y-auto pr-1">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Pilih Siswa</label>
                <select
                  required
                  value={rapotStudentId}
                  onChange={(e) => setRapotStudentId(e.target.value)}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {studentUsers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className || "Tanpa Kelas"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Nama Semester / Tahun Ajaran</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Semester Ganjil 2023/2024"
                  value={rapotSemesterName}
                  onChange={(e) => setRapotSemesterName(e.target.value)}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-m3-outline">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-m3-onSurface">Daftar Nilai Mata Pelajaran</label>
                  <button
                    type="button"
                    onClick={() =>
                      setRapotMapelStats([...rapotMapelStats, { mapel: "", finalScore: 80 }])
                    }
                    className="text-xs font-semibold text-m3-tertiary hover:underline bg-m3-tertiaryContainer px-2.5 py-1 rounded-md cursor-pointer"
                  >
                    + Tambah Mapel
                  </button>
                </div>

                {rapotMapelStats.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-m3-surfaceLow p-2 rounded-xl border border-m3-outline">
                    <input
                      type="text"
                      list="common-mapel-list"
                      required
                      placeholder="Nama Mapel..."
                      value={item.mapel}
                      onChange={(e) => {
                        const copy = [...rapotMapelStats];
                        copy[idx].mapel = e.target.value;
                        setRapotMapelStats(copy);
                      }}
                      className="flex-1 p-2 bg-m3-surface rounded-lg border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant text-base sm:text-xs font-medium outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      required
                      placeholder="Nilai"
                      value={item.finalScore}
                      onChange={(e) => {
                        const copy = [...rapotMapelStats];
                        copy[idx].finalScore = Number(e.target.value);
                        setRapotMapelStats(copy);
                      }}
                      className="w-16 p-2 bg-m3-surface rounded-lg border border-m3-outline text-m3-onSurface text-base sm:text-xs font-bold text-center tabular-nums outline-none"
                    />
                    {rapotMapelStats.length > 1 && (
                      <button
                        type="button"
                        aria-label="Hapus baris mapel"
                        onClick={() => {
                          const copy = [...rapotMapelStats];
                          copy.splice(idx, 1);
                          setRapotMapelStats(copy);
                        }}
                        className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}

                <datalist id="common-mapel-list">
                  {COMMON_MAPELS.map((m, i) => (
                    <option key={i} value={m} />
                  ))}
                </datalist>
              </div>

              <div className="pt-4 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRapotModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-m3-tertiary hover:bg-m3-tertiary/90 text-white rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Simpan Transkrip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
