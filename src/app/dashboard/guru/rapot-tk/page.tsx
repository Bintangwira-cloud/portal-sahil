"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import {
  FileText,
  Search,
  CheckCircle2,
  Clock,
  Printer,
  Edit3,
  Trash2,
  Award,
  Save,
  Send,
  X,
  Plus,
  Heart,
  Baby,
  Activity,
  Smile,
  BookOpen,
  Calendar,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Check,
  ChevronRight,
  ShieldCheck,
  Loader2,
  Download,
  UserPlus,
  UserMinus
} from "lucide-react";
import { createUserAction, deleteUserAction } from "@/app/actions/user-actions";
import { TKReport, TKDevelopmentRating, TKAspectItem, TKAspectRow } from "@/types";
import {
  TK_RATING_INFO,
  TK_ASPECT_DEFINITIONS,
  TK_SURAT_OPTIONS,
  TK_DOA_OPTIONS,
  TK_HADITS_OPTIONS,
  TKAspectDefinition
} from "@/lib/constants-tk";
import {
  saveTKReportAction,
  deleteTKReportAction,
  togglePublishTKReportAction,
  getTKReportsByClassAction
} from "@/app/actions/tk-report-actions";
import { getWIBDateString } from "@/lib/utils/date";
import { resolveTKAspectRows, addCanvasToPdfA4Fit, captureA4SheetCanvas, resolveStudentNomorInduk } from "@/lib/utils/rapot";
import { getRapotKopSettingsAction } from "@/app/actions/rapot-actions";
import { RapotKopSettings } from "@/types";
import { resolveRapotKopUnit } from "@/lib/utils/rapot-kop";
import RapotJenjangNav from "@/components/RapotJenjangNav";
import { RapotKopHeader } from "@/components/RapotKopHeader";
import { RapotKopEditorModal } from "@/components/RapotKopEditorModal";
import { RapotPrintIdentityEditor } from "@/components/RapotPrintIdentityEditor";
import { ResponsiveA4Preview } from "@/components/ResponsiveA4Preview";

interface StudentItem {
  id: string;
  name: string;
  username: string;
  nomorInduk?: string;
  address?: string;
  className: string;
  category?: string;
  gender?: string;
}

const DEFAULT_ASPECT_ITEM: TKAspectItem = {
  rating: "M",
  notes: ""
};

const INITIAL_REPORT_FORM: Omit<TKReport, "id"> = {
  studentId: "",
  studentName: "",
  className: "TK A",
  category: "TK",
  academicYear: "2024/2025",
  semester: 1,
  status: "draft",
  physicalGrowth: {
    weightKg: 15,
    heightCm: 100,
    headCircumferenceCm: 50,
    healthNotes: "Sehat, ceria, dan aktif mengikuti seluruh kegiatan di sekolah."
  },
  aspects: {
    agamaMoral: { rating: "M", notes: "" },
    motorikKasar: { rating: "M", notes: "" },
    motorikHalus: { rating: "M", notes: "" },
    kognitif: { rating: "M", notes: "" },
    bahasaHijaiyah: { rating: "M", notes: "" },
    sosialEmosional: { rating: "M", notes: "" },
    seniKreativitas: { rating: "M", notes: "" }
  },
  memorization: {
    suratList: ["Al-Fatihah", "An-Nas", "Al-Falaq", "Al-Ikhlas"],
    doaList: ["Doa Sebelum Makan", "Doa Sesudah Makan", "Doa Masuk Kamar Mandi", "Doa Kedua Orang Tua"],
    haditsList: ["Hadits Senyum Adalah Sedekah (Tabassumuka fi wajhi akhika...)", "Hadits Kasih Sayang (Man laa yarham laa yurham)"]
  },
  attendanceSummary: {
    hadir: 0,
    sakit: 0,
    izin: 0,
    alpa: 0,
    kajianParenting: 0
  },
  teacherNotes: "Barakallahu fiikum ananda shalih/shalihah. Semoga terus istiqomah dalam belajar adab islami dan menghafal kalamullah.",
  teacherName: "",
  headmasterName: "Catur Krissetiyana, S.Pd.",
  reportDate: getWIBDateString()
};

export default function RapotTKPage() {
  const { user } = useAuth();
  const toast = useToast();

  // Filter State
  const [selectedClass, setSelectedClass] = useState<string>("TK A");
  const [academicYear, setAcademicYear] = useState<string>("2024/2025");
  const [semester, setSemester] = useState<1 | 2>(1);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Data State
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [reportsMap, setReportsMap] = useState<Record<string, TKReport>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"aspects" | "memorization" | "physical" | "notes">("aspects");
  const [currentEditingStudent, setCurrentEditingStudent] = useState<StudentItem | null>(null);
  const [formData, setFormData] = useState<TKReport>(INITIAL_REPORT_FORM as TKReport);
  const [aspectRows, setAspectRows] = useState<TKAspectRow[]>([]);
  const [newAspectTitle, setNewAspectTitle] = useState<string>("");
  const [newAspectSubtitle, setNewAspectSubtitle] = useState<string>("");

  // Custom Input Adders
  const [customSurat, setCustomSurat] = useState("");
  const [customDoa, setCustomDoa] = useState("");
  const [customHadits, setCustomHadits] = useState("");

  // Print Preview Modal State
  const [isPrintOpen, setIsPrintOpen] = useState<boolean>(false);
  const [printReport, setPrintReport] = useState<TKReport | null>(null);
  const [showAttendanceInPrint, setShowAttendanceInPrint] = useState<boolean>(true);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState<boolean>(false);
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [kopSettings, setKopSettings] = useState<RapotKopSettings | null>(null);
  const [isKopModalOpen, setIsKopModalOpen] = useState(false);

  // Add/Delete Student Modal State (Admin)
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentUsername, setNewStudentUsername] = useState("");
  const [newStudentPassword, setNewStudentPassword] = useState("sahil123");
  const [newStudentClass, setNewStudentClass] = useState("TK A1");
  const [isSavingStudent, setIsSavingStudent] = useState(false);

  useEffect(() => {
    getRapotKopSettingsAction().then((res) => {
      if (res.success && res.data) setKopSettings(res.data);
    });
  }, []);

  useEffect(() => {
    if (!isEditorOpen && !isPrintOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isKopModalOpen) return;
        if (isPrintOpen) setIsPrintOpen(false);
        else if (isEditorOpen) setIsEditorOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEditorOpen, isPrintOpen, isKopModalOpen]);

  // Load Students & Existing Reports
  const loadData = async () => {
    setLoading(true);
    const timeoutTimer = setTimeout(() => {
      setLoading(false);
    }, 6000);

    try {
      const db = getDb();
      if (!db) {
        clearTimeout(timeoutTimer);
        setLoading(false);
        return;
      }

      // 1. Fetch TK students matching selectedClass
      const classVariants = [selectedClass, selectedClass.toLowerCase(), selectedClass.replace(/\s+/g, "")];
      const usersRef = collection(db, "users");
      const studentsQuery = query(
        usersRef,
        where("role", "in", ["siswa", "wali_murid"])
      );

      const snap = await getDocs(studentsQuery);
      const fetchedStudents: StudentItem[] = [];

      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const cName = d.className || "";
        const cat = d.category || "";

        // Check if student belongs to TK and matching class
        const isTKClass =
          cName.toUpperCase() === selectedClass.toUpperCase() ||
          (cName.toUpperCase().includes("TK") && (selectedClass === "TK A" ? cName.includes("A") : cName.includes("B")));

        if (cat === "TK" || isTKClass || cName.includes("TK")) {
          if (cName.toUpperCase().includes(selectedClass.toUpperCase()) || (!cName && selectedClass === "TK A")) {
            fetchedStudents.push({
              id: docSnap.id,
              name: d.name || "Santri TK",
              username: d.username || docSnap.id,
              nomorInduk: typeof d.nomorInduk === "string" ? d.nomorInduk : "",
              address: typeof d.address === "string" ? d.address : "",
              className: d.className || selectedClass,
              category: d.category || "TK",
              gender: d.gender
            });
          }
        }
      });

      fetchedStudents.sort((a, b) => a.name.localeCompare(b.name));
      setStudents(fetchedStudents);

      // 2. Fetch existing reports for this class, academic year, semester via Server Action
      const reportRes = await getTKReportsByClassAction(selectedClass, academicYear, semester);
      if (reportRes.success && reportRes.data) {
        const map: Record<string, TKReport> = {};
        reportRes.data.forEach((rep) => {
          map[rep.studentId] = rep;
        });
        setReportsMap(map);
      }
    } catch (error) {
      console.error("Error loading TK report data:", error);
      toast.error("Gagal memuat data santri TK.");
    } finally {
      clearTimeout(timeoutTimer);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedClass, academicYear, semester]);

  // Filtered Students
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.username.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    let total = students.length;
    let published = 0;
    let draft = 0;

    students.forEach((s) => {
      const rep = reportsMap[s.id];
      if (rep) {
        if (rep.status === "published") published++;
        else draft++;
      }
    });

    let notFilled = total - published - draft;
    return { total, published, draft, notFilled };
  }, [students, reportsMap]);

  // Open Editor for Student
  const handleOpenEditor = async (student: StudentItem) => {
    setCurrentEditingStudent(student);
    setNewAspectTitle("");
    setNewAspectSubtitle("");
    const existing = reportsMap[student.id];

    if (existing) {
      setFormData({
        ...existing,
        studentName: student.name,
        className: selectedClass,
        academicYear,
        semester,
        teacherName: existing.teacherName || user?.name || "Ustadzah TK Sahil"
      });
      setAspectRows(resolveTKAspectRows(existing));
    } else {
      // Auto pre-populate narrative templates from M defaults
      const defaultAspects: any = {};
      const defaultRows: TKAspectRow[] = TK_ASPECT_DEFINITIONS.map((def) => {
        defaultAspects[def.key] = {
          rating: "M" as TKDevelopmentRating,
          notes: def.templates.M
        };
        return {
          id: def.key,
          title: def.title,
          subtitle: def.subtitle,
          rating: "M" as TKDevelopmentRating,
          notes: def.templates.M
        };
      });

      // Try to query attendance summary from Firestore
      let attCount = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
      try {
        const db = getDb();
        if (db) {
          const attSnap = await getDocs(
            query(collection(db, "attendance"), where("studentId", "==", student.id))
          );
          attSnap.forEach((d) => {
            const status = d.data()?.status;
            if (status === "hadir") attCount.hadir++;
            else if (status === "sakit") attCount.sakit++;
            else if (status === "izin") attCount.izin++;
            else if (status === "alpa") attCount.alpa++;
          });
        }
      } catch (e) {
        console.warn("Could not prefill attendance:", e);
      }

      setFormData({
        ...(INITIAL_REPORT_FORM as TKReport),
        studentId: student.id,
        studentName: student.name,
        className: selectedClass,
        academicYear,
        semester,
        aspects: defaultAspects,
        aspectRows: defaultRows,
        attendanceSummary: attCount,
        teacherName: user?.name || "Ustadzah TK Sahil",
        reportDate: getWIBDateString()
      });
      setAspectRows(defaultRows);
    }

    setActiveTab("aspects");
    setIsEditorOpen(true);
  };

  // Update dynamic aspect / mapel row in TK Editor
  const handleAspectRowChange = (
    idx: number,
    field: "title" | "subtitle" | "rating" | "notes",
    val: string
  ) => {
    setAspectRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === "rating") {
          const nextRating = val as TKDevelopmentRating;
          const def = TK_ASPECT_DEFINITIONS.find((d) => d.key === row.id);
          const nextNotes =
            !row.notes.trim() && def ? def.templates[nextRating] : row.notes;
          return { ...row, rating: nextRating, notes: nextNotes };
        }
        return { ...row, [field]: val };
      })
    );
  };

  // Apply template text to an aspect / mapel row
  const handleApplyAspectTemplate = (idx: number) => {
    const target = aspectRows[idx];
    if (!target) return;
    const def = TK_ASPECT_DEFINITIONS.find((d) => d.key === target.id);
    const rInfo = TK_RATING_INFO[target.rating];
    const generatedText = def
      ? def.templates[target.rating]
      : `Ananda menunjukkan perkembangan ${rInfo.label.toLowerCase()} pada muatan ${target.title}. Terus bimbing dan motivasi ananda agar istiqomah.`;

    setAspectRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, notes: generatedText } : row))
    );
    toast.info(`Template deskripsi diterapkan untuk ${target.title}`);
  };

  const handleAddAspectRow = () => {
    const title = newAspectTitle.trim();
    if (!title) {
      toast.warning("Isi nama aspek / muatan pelajaran terlebih dahulu.");
      return;
    }
    const exists = aspectRows.some((r) => r.title.trim().toLowerCase() === title.toLowerCase());
    if (exists) {
      toast.warning(`"${title}" sudah ada dalam daftar aspek / mapel rapot.`);
      return;
    }

    setAspectRows((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        title,
        subtitle: newAspectSubtitle.trim(),
        rating: "M",
        notes: ""
      }
    ]);
    setNewAspectTitle("");
    setNewAspectSubtitle("");
  };

  const handleRemoveAspectRow = (idx: number) => {
    if (aspectRows.length <= 1) {
      toast.warning("Minimal 1 aspek / muatan perkembangan wajib tersisa di rapot.");
      return;
    }
    setAspectRows((prev) => prev.filter((_, i) => i !== idx));
  };

  // Toggle item in an array list (surat, doa, hadits)
  const handleToggleList = (listKey: "suratList" | "doaList" | "haditsList", item: string) => {
    setFormData((prev) => {
      const current = prev.memorization[listKey] || [];
      const exists = current.includes(item);
      const updated = exists ? current.filter((x) => x !== item) : [...current, item];
      return {
        ...prev,
        memorization: {
          ...prev.memorization,
          [listKey]: updated
        }
      };
    });
  };

  // Add custom item
  const handleAddCustom = (listKey: "suratList" | "doaList" | "haditsList", value: string, clearFn: (v: string) => void) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setFormData((prev) => {
      const current = prev.memorization[listKey] || [];
      if (current.includes(trimmed)) return prev;
      return {
        ...prev,
        memorization: {
          ...prev.memorization,
          [listKey]: [...current, trimmed]
        }
      };
    });
    clearFn("");
  };

  // Save report (Draft or Published)
  const handleSaveReport = async (status: "draft" | "published", openPreviewAfterSave = false) => {
    if (!formData.studentId || !formData.studentName) {
      toast.error("Data santri tidak lengkap.");
      return;
    }
    if (!formData.teacherName.trim()) {
      toast.warning("Mohon isi nama Guru / Ustadzah pengampu.");
      return;
    }
    if (aspectRows.length === 0 || aspectRows.some((r) => !r.title.trim())) {
      toast.warning("Pastikan minimal 1 aspek / mapel tersedia dan seluruh judul terisi.");
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanRows: TKAspectRow[] = aspectRows.map((r) => ({
        id: r.id,
        title: r.title.trim(),
        subtitle: (r.subtitle || "").trim(),
        rating: r.rating,
        notes: r.notes
      }));

      // Sync legacy `aspects` map so older integrations stay valid
      const syncedAspects = { ...formData.aspects };
      cleanRows.forEach((r) => {
        if (r.id in syncedAspects) {
          syncedAspects[r.id as keyof TKReport["aspects"]] = {
            rating: r.rating,
            notes: r.notes
          };
        }
      });

      const payload: TKReport = {
        ...formData,
        aspects: syncedAspects,
        aspectRows: cleanRows,
        status,
        updatedAt: Date.now()
      };

      const res = await saveTKReportAction(payload);
      if (res.success) {
        const savedReport: TKReport = {
          ...payload,
          id: res.id || payload.id
        };
        toast.success(res.message || "Rapot TK berhasil disimpan!");
        setIsEditorOpen(false);
        // Refresh local reports map
        setReportsMap((prev) => ({
          ...prev,
          [formData.studentId]: savedReport
        }));
        if (openPreviewAfterSave) {
          handleOpenPrint(savedReport);
        }
      } else {
        toast.error(res.error || "Gagal menyimpan rapot.");
      }
    } catch (error: any) {
      toast.error(error.message || "Terjadi kesalahan saat menyimpan rapot.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle publish
  const handleTogglePublish = async (report: TKReport) => {
    if (!report.id) return;
    try {
      const res = await togglePublishTKReportAction(report.id);
      if (res.success && res.status) {
        toast.success(res.message || "Status rapot berhasil diperbarui.");
        setReportsMap((prev) => ({
          ...prev,
          [report.studentId]: {
            ...report,
            status: res.status!
          }
        }));
      } else {
        toast.error(res.error || "Gagal mengubah status rapot.");
      }
    } catch (e: any) {
      toast.error(e.message || "Gagal mengubah status rapot.");
    }
  };

  // Delete report
  const handleDeleteReport = async (report: TKReport) => {
    if (!report.id) return;
    if (!confirm(`Hapus rapot untuk ${report.studentName}? Tindakan ini tidak dapat dibatalkan.`)) return;

    try {
      const res = await deleteTKReportAction(report.id);
      if (res.success) {
        toast.success("Rapot TK berhasil dihapus.");
        setReportsMap((prev) => {
          const next = { ...prev };
          delete next[report.studentId];
          return next;
        });
      } else {
        toast.error(res.error || "Gagal menghapus rapot.");
      }
    } catch (e: any) {
      toast.error(e.message || "Gagal menghapus rapot.");
    }
  };

  const handleCreateTKStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newStudentUsername.trim()) {
      toast.warning("Nama lengkap dan username wajib diisi.");
      return;
    }
    setIsSavingStudent(true);
    try {
      const res = await createUserAction({
        name: newStudentName.trim(),
        username: newStudentUsername.trim(),
        password: newStudentPassword.trim() || "sahil123",
        role: "siswa",
        category: "TK",
        className: newStudentClass,
      });
      if (res.success) {
        toast.success(`Peserta didik ${newStudentName.trim()} berhasil ditambahkan.`);
        setIsAddStudentOpen(false);
        setNewStudentName("");
        setNewStudentUsername("");
        setNewStudentPassword("sahil123");
        await loadData();
      } else {
        toast.error(res.error || "Gagal menambahkan peserta didik.");
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menambahkan peserta didik.");
    } finally {
      setIsSavingStudent(false);
    }
  };

  const handleDeleteTKStudent = async (student: StudentItem) => {
    if (!confirm(`Hapus peserta didik "${student.name}" (${student.className}) dari sistem?`)) return;
    try {
      const res = await deleteUserAction(student.id);
      if (res.success) {
        toast.success(`Peserta didik ${student.name} berhasil dihapus.`);
        await loadData();
      } else {
        toast.error(res.error || "Gagal menghapus peserta didik.");
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus peserta didik.");
    }
  };

  // Open Print Preview
  const handleOpenPrint = (report: TKReport) => {
    setPrintReport(report);
    setIsPrintOpen(true);
  };

  const handleExecutePrint = () => {
    window.print();
  };

  const handleDirectDownloadTKPDF = async () => {
    if (!printReport) return;
    setIsDownloadingPDF(true);
    try {
      const { jsPDF } = await import("jspdf");

      const sheetEl = document.getElementById("rapot-tk-print-sheet");
      if (!sheetEl) {
        toast.error("Elemen dokumen cetak TK tidak ditemukan.");
        return;
      }

      const canvas = await captureA4SheetCanvas(sheetEl);

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true
      });

      addCanvasToPdfA4Fit(pdf, canvas);

      const cleanName = (printReport.studentName || "Santri_TK").replace(/[^a-zA-Z0-9_-]/g, "_");
      pdf.save(`Rapot_TK_${cleanName}_Sem${printReport.semester}.pdf`);
    } catch (err) {
      console.error("Gagal mengunduh PDF rapot TK:", err);
      toast.error("Gagal mengunduh PDF otomatis. Silakan gunakan tombol Cetak (Ctrl+P).");
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* ===================================================================== */}
      {/* JENJANG SWITCHER (DINIYYAH / SD / TK)                                 */}
      {/* ===================================================================== */}
      <RapotJenjangNav
        active="tk"
        onEditKop={() => setIsKopModalOpen(true)}
      />

      {/* ===================================================================== */}
      {/* HEADER UTAMA & LINK NAVIGASI CEPAT                                     */}
      {/* ===================================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-m3-surface text-m3-onSurface p-6 sm:p-8 rounded-2xl shadow-m3-1 border border-m3-outline">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline rounded-full text-xs font-semibold flex items-center gap-1.5">
              <Baby className="w-3.5 h-3.5" /> Rapot Perkembangan PAUD / TK Islam
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-m3-onSurface flex items-center gap-2.5">
            <Baby className="w-5 h-5 text-m3-onSurfaceVariant shrink-0" />
            Buku Rapot Tumbuh Kembang (TK Sahil)
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm max-w-xl leading-relaxed">
            Evaluasi holistik 7 aspek tumbuh kembang &amp; adab santri usia dini PAUD/TK.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-2 transition border border-m3-outline shadow-m3-1 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 text-m3-onSurfaceVariant ${loading ? "animate-spin" : ""}`} />
            Segarkan Data
          </button>
          <div className="text-xs bg-m3-surfaceLow text-m3-onSurfaceVariant px-3.5 py-2.5 rounded-xl border border-m3-outline font-semibold flex items-center gap-2">
            <span>Ustadzah:</span>
            <span className="text-m3-onSurface">{user?.name || "Pengajar TK"}</span>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* METRIK STATISTIK TK                                                   */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Total Santri</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <Baby className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.total}</p>
          <span className="text-[11px] text-m3-onSurfaceVariant mt-0.5 block">{selectedClass}</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Sudah Terbit</span>
            <div className="p-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-secondary mt-2 tabular-nums">{stats.published}</p>
          <span className="text-[11px] text-m3-secondary font-medium mt-0.5 block">Dilihat Wali Murid</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Draf Tersimpan</span>
            <div className="p-2 bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-tertiary mt-2 tabular-nums">{stats.draft}</p>
          <span className="text-[11px] text-m3-tertiary font-medium mt-0.5 block">Belum Dipublikasikan</span>
        </div>

        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Belum Diisi</span>
            <div className="p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant rounded-xl">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-semibold text-m3-onSurface mt-2 tabular-nums">{stats.notFilled}</p>
          <span className="text-[11px] text-m3-onSurfaceVariant mt-0.5 block">Perlu Penilaian</span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* FILTER & PENCARIAN                                                    */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface p-5 sm:p-6 rounded-2xl border border-m3-outline shadow-m3-1 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-m3-onSurface">Kelas:</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-3.5 py-2 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:border-m3-primary cursor-pointer"
              >
                <option value="TK A1">TK A1 (Usia 4-5 Th)</option>
                <option value="TK A2">TK A2 (Usia 4-5 Th)</option>
                <option value="TK A">TK A (Semua)</option>
                <option value="TK B">TK B (Usia 5-6 Th)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-m3-onSurface">Tahun:</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="px-3.5 py-2 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:border-m3-primary cursor-pointer"
              >
                <option value="2024/2025">2024/2025</option>
                <option value="2025/2026">2025/2026</option>
                <option value="2026/2027">2026/2027</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-m3-onSurface">Semester:</label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value) as 1 | 2)}
                className="px-3.5 py-2 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:border-m3-primary cursor-pointer"
              >
                <option value={1}>Semester 1 (Ganjil)</option>
                <option value={2}>Semester 2 (Genap)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari santri berdasarkan nama / ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus:outline-none focus:border-m3-primary"
              />
            </div>
            {user?.role === "admin" && (
              <button
                type="button"
                onClick={() => {
                  setNewStudentClass(selectedClass);
                  setIsAddStudentOpen(true);
                }}
                className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-m3-secondary hover:opacity-90 text-m3-onSecondary shadow-m3-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tambah Santri</span>
              </button>
            )}
          </div>
        </div>
      </div>

        {/* Santri List Cards */}
        {loading ? (
          <div className="bg-m3-surface rounded-2xl border border-m3-outline p-12 text-center">
            <Loader2 className="w-8 h-8 text-m3-secondary animate-spin mx-auto mb-3" />
            <p className="text-sm text-m3-onSurfaceVariant">Memuat data santri dan rapot TK...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="bg-m3-surface rounded-2xl border border-m3-outline p-12 text-center">
            <Baby className="w-12 h-12 text-m3-onSurfaceVariant/50 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-m3-onSurface">Tidak ada santri ditemukan</h3>
            <p className="text-sm text-m3-onSurfaceVariant mt-1">
              Tidak ada data santri yang terdaftar di kelas <span className="font-semibold text-m3-secondary">{selectedClass}</span>.
              Pastikan pengguna di Manajemen User telah diatur dengan Kelas &quot;{selectedClass}&quot; dan Kategori &quot;TK&quot;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudents.map((student, idx) => {
              const report = reportsMap[student.id];
              const hasReport = !!report;
              const isPublished = report?.status === "published";

              return (
                <div
                  key={student.id}
                  className="bg-m3-surface rounded-2xl border border-m3-outline p-5 shadow-m3-1 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-mti-navy text-white font-bold text-lg flex items-center justify-center shrink-0">
                        {student.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-m3-onSurface leading-tight">
                          {student.name}
                        </h4>
                        <p className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                          NIS: {resolveStudentNomorInduk(student, student.id.slice(0, 8))}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    {isPublished ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Terbit
                      </span>
                    ) : hasReport ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-outline">
                        <Clock className="w-3.5 h-3.5" />
                        Draf
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                        Belum Diisi
                      </span>
                    )}
                  </div>

                  {/* Quick Summary Preview if filled */}
                  {report && (
                    <div className="bg-m3-surfaceLow rounded-xl p-3 text-xs space-y-1.5 border border-m3-outline tabular-nums">
                      <div className="flex justify-between text-m3-onSurfaceVariant">
                        <span>Fisik:</span>
                        <span className="font-semibold text-m3-onSurface">
                          {report.physicalGrowth.weightKg} kg / {report.physicalGrowth.heightCm} cm
                        </span>
                      </div>
                      <div className="flex justify-between text-m3-onSurfaceVariant">
                        <span>Hafalan:</span>
                        <span className="font-semibold text-m3-secondary">
                          {report.memorization.suratList.length} Surat • {report.memorization.doaList.length} Doa
                        </span>
                      </div>
                      <div className="flex justify-between text-m3-onSurfaceVariant">
                        <span>Kehadiran:</span>
                        <span className="text-m3-onSurface">
                          {report.attendanceSummary.hadir} Hadir • {report.attendanceSummary.sakit + report.attendanceSummary.izin} Izin/Sakit
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-m3-outline">
                    <button
                      type="button"
                      onClick={() => {
                        if (report) {
                          handleOpenPrint(report);
                          return;
                        }
                        const draftPreview: TKReport = {
                          ...(INITIAL_REPORT_FORM as TKReport),
                          studentId: student.id,
                          studentName: student.name,
                          className: student.className,
                          academicYear,
                          semester,
                          teacherName: user?.name || "Ustadzah Pengampu",
                          aspectRows: TK_ASPECT_DEFINITIONS.map((def) => ({
                            id: def.key,
                            title: def.title,
                            subtitle: def.subtitle,
                            rating: "M",
                            notes: def.templates.M,
                          })),
                        };
                        handleOpenPrint(draftPreview);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-m3-secondary hover:opacity-90 text-m3-onSecondary transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Pratinjau &amp; Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditor(student)}
                      title={hasReport ? "Edit Nilai & Aspek" : "Isi Nilai & Aspek"}
                      className="p-2 rounded-xl bg-m3-surfaceLow hover:bg-m3-outline/20 border border-m3-outline text-m3-onSurface transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {hasReport && (
                      <>
                        <button
                          onClick={() => handleTogglePublish(report)}
                          title={isPublished ? "Batalkan Publikasi (Kembalikan ke Draf)" : "Publikasikan ke Wali Murid"}
                          className={`p-2 rounded-xl transition-colors border border-m3-outline cursor-pointer ${
                            isPublished
                              ? "bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer"
                              : "bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer"
                          }`}
                        >
                          <Send className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDeleteReport(report)}
                          title="Hapus Rapot"
                          className="p-2 rounded-xl bg-m3-errorContainer hover:opacity-90 border border-m3-outline text-m3-onErrorContainer transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}

                    {user?.role === "admin" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTKStudent(student)}
                        title={`Hapus Peserta Didik (${student.name})`}
                        className="p-2 rounded-xl bg-m3-surfaceLow hover:bg-m3-errorContainer hover:text-m3-onErrorContainer border border-m3-outline text-m3-onSurfaceVariant transition-colors cursor-pointer"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      {/* ========================================================================= */}
      {/* RAPOT EDITOR MODAL / DRAWER */}
      {/* ========================================================================= */}
      {isEditorOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-3 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-editor-tk-title"
          onClick={() => setIsEditorOpen(false)}
        >
          <div
            className="bg-m3-surface w-full max-w-5xl max-h-[92vh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-m3-outline flex items-center justify-between bg-m3-surfaceLow">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-m3-secondary text-m3-onSecondary flex items-center justify-center font-bold">
                  <Baby className="w-6 h-6" />
                </div>
                <div>
                  <h3 id="modal-editor-tk-title" className="text-lg font-bold text-m3-onSurface flex flex-wrap items-center gap-2">
                    Rapot: {formData.studentName}
                    <span className="text-xs px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer font-medium tabular-nums">
                      {formData.className} • Sem {formData.semester} ({formData.academicYear})
                    </span>
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Formulir Evaluasi Perkembangan Anak Usia Dini &amp; Capaian Adab Islami
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEditorOpen(false)}
                aria-label="Tutup editor rapot TK"
                className="p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outline/20 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-m3-outline px-4 sm:px-6 bg-m3-surfaceLow overflow-x-auto gap-2 scrollbar-none">
              <button
                type="button"
                onClick={() => setActiveTab("aspects")}
                className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer ${
                  activeTab === "aspects"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                1. 7 Aspek Perkembangan PAUD
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("memorization")}
                className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer ${
                  activeTab === "memorization"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                2. Hafalan Surat &amp; Doa
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("physical")}
                className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer ${
                  activeTab === "physical"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Activity className="w-4 h-4 shrink-0" />
                3. Pertumbuhan Fisik
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("notes")}
                className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer ${
                  activeTab === "notes"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Heart className="w-4 h-4 shrink-0" />
                4. Kehadiran &amp; Catatan Ustadzah
              </button>
            </div>

            {/* Modal Body - Tab Contents */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6 pb-14">
              {/* ============================================================= */}
              {/* TAB 1: ASPEK & MUATAN PERKEMBANGAN PAUD (EDIT / TAMBAH / HAPUS) */}
              {/* ============================================================= */}
              {activeTab === "aspects" && (
                <div className="space-y-6">
                  <div className="bg-m3-secondaryContainer/60 p-3.5 rounded-xl border border-m3-outline text-xs text-m3-onSecondaryContainer flex items-start gap-2.5">
                    <BookOpen className="w-4 h-4 text-m3-secondary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <strong className="font-semibold">Tips Cepat Ustadzah:</strong> Anda dapat mengubah judul aspek atau mapel, menambahkan muatan belajar baru, menghapus baris yang tidak diperlukan, serta memakai tombol <em>&quot;Terapkan Template&quot;</em> untuk ulasan otomatis.
                    </div>
                  </div>

                  {/* Bar Tambah Aspek / Mapel TK Baru */}
                  <div className="p-3.5 rounded-2xl bg-m3-surfaceLow border border-m3-outline space-y-2.5">
                    <div className="text-xs font-bold text-m3-onSurface">
                      Tambah Aspek / Muatan Pelajaran Baru ke Rapot ({aspectRows.length} aktif)
                    </div>
                    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
                      <input
                        type="text"
                        value={newAspectTitle}
                        onChange={(e) => setNewAspectTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddAspectRow();
                          }
                        }}
                        placeholder="Nama Aspek / Mapel TK (misal: Pengenalan Iqro & Adab)"
                        aria-label="Nama aspek atau mapel baru TK"
                        className="flex-1 min-h-[44px] px-3 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:border-m3-secondary"
                      />
                      <input
                        type="text"
                        value={newAspectSubtitle}
                        onChange={(e) => setNewAspectSubtitle(e.target.value)}
                        placeholder="Keterangan singkat (opsional)"
                        aria-label="Keterangan aspek baru TK"
                        className="flex-1 min-h-[44px] px-3 py-2 text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:border-m3-secondary"
                      />
                      <button
                        type="button"
                        onClick={handleAddAspectRow}
                        className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-mti-navy hover:bg-mti-navy/90 text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Baris</span>
                      </button>
                    </div>
                  </div>

                  {aspectRows.map((row, idx) => {
                    const currentRating = row.rating || "M";

                    return (
                      <div
                        key={row.id || idx}
                        className="bg-m3-surfaceLow rounded-2xl p-4 sm:p-5 border border-m3-outline space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant">
                                #{idx + 1}
                              </span>
                              <input
                                type="text"
                                value={row.title}
                                onChange={(e) => handleAspectRowChange(idx, "title", e.target.value)}
                                aria-label={`Judul aspek ${idx + 1}`}
                                placeholder="Nama aspek / muatan belajar..."
                                className="flex-1 min-h-[44px] px-3 py-1.5 font-bold text-m3-onSurface text-sm bg-m3-surface border border-m3-outline rounded-xl focus:outline-none focus:border-m3-secondary"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveAspectRow(idx)}
                                title="Hapus aspek / mapel ini dari rapot"
                                aria-label={`Hapus aspek ${row.title}`}
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-m3-errorContainer/70 hover:bg-m3-errorContainer text-m3-onErrorContainer border border-m3-outline cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={row.subtitle || ""}
                              onChange={(e) => handleAspectRowChange(idx, "subtitle", e.target.value)}
                              aria-label={`Subjudul aspek ${idx + 1}`}
                              placeholder="Sub-keterangan / cakupan materi (opsional)..."
                              className="w-full min-h-[38px] px-3 py-1 text-xs text-m3-onSurfaceVariant bg-m3-surface border border-m3-outline rounded-xl focus:outline-none focus:border-m3-secondary"
                            />
                          </div>

                          {/* Rating Buttons */}
                          <div className="flex items-center gap-1.5 bg-m3-surface p-1.5 rounded-xl border border-m3-outline shrink-0 self-start">
                            {(["BM", "MM", "M"] as TKDevelopmentRating[]).map((rating) => {
                              const rInfo = TK_RATING_INFO[rating];
                              const isSelected = currentRating === rating;

                              return (
                                <button
                                  key={rating}
                                  type="button"
                                  onClick={() => handleAspectRowChange(idx, "rating", rating)}
                                  title={`${rInfo.label}: ${rInfo.desc}`}
                                  className={`min-h-[36px] px-3 py-1 text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                                    isSelected
                                      ? `${rInfo.bg} ${rInfo.color} ring-2 ring-m3-secondary`
                                      : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
                                  }`}
                                >
                                  {rating}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Current Rating Meaning Banner */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs px-3.5 py-2 rounded-xl bg-m3-surface border border-m3-outline">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0 text-m3-onSurfaceVariant">
                            <span>Status:</span>
                            <span className={`font-bold px-2 py-0.5 rounded-md text-[11px] ${TK_RATING_INFO[currentRating].bg} ${TK_RATING_INFO[currentRating].color} border ${TK_RATING_INFO[currentRating].border}`}>
                              {TK_RATING_INFO[currentRating].label} ({currentRating})
                            </span>
                            <span className="text-m3-onSurfaceVariant hidden md:inline text-[11px]">
                              : {TK_RATING_INFO[currentRating].desc}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleApplyAspectTemplate(idx)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-m3-secondary hover:underline shrink-0 self-start sm:self-auto whitespace-nowrap pt-1 sm:pt-0 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            Terapkan Template
                          </button>
                        </div>

                        {/* Textarea for Narration */}
                        <div>
                          <textarea
                            rows={3}
                            value={row.notes}
                            onChange={(e) => handleAspectRowChange(idx, "notes", e.target.value)}
                            placeholder={`Tuliskan narasi capaian ${(row.title || "aspek ini").toLowerCase()} ananda...`}
                            className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus:outline-none focus:border-m3-secondary leading-relaxed"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 2: HAFALAN SURAT & DOA */}
              {/* ============================================================= */}
              {activeTab === "memorization" && (
                <div className="space-y-6">
                  {/* Surat Pendek */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-m3-secondary" />
                          Tahfidz Surat Pendek (Juz &apos;Amma)
                        </h4>
                        <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                          Klik surat yang telah dihafal dan diperdengarkan oleh ananda ({formData.memorization.suratList.length} terpilih)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {Array.from(new Set([...TK_SURAT_OPTIONS, ...(formData.memorization.suratList || [])])).map((surat) => {
                        const isSelected = formData.memorization.suratList.includes(surat);
                        return (
                          <button
                            key={surat}
                            type="button"
                            onClick={() => handleToggleList("suratList", surat)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? "bg-m3-secondary text-m3-onSecondary"
                                : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                            {surat}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Surat Adder */}
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Tambah surat lainnya (cth: Al-Bayyinah)..."
                        value={customSurat}
                        onChange={(e) => setCustomSurat(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustom("suratList", customSurat, setCustomSurat);
                          }
                        }}
                        className="flex-1 px-3 py-1.5 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-lg text-m3-onSurface focus:outline-none focus:border-m3-secondary"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustom("suratList", customSurat, setCustomSurat)}
                        className="px-3 py-1.5 text-xs bg-m3-secondary hover:opacity-90 text-m3-onSecondary font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Tambah
                      </button>
                    </div>
                  </div>

                  {/* Doa Harian */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-3">
                    <div>
                      <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                        <Heart className="w-4 h-4 text-m3-primary" />
                        Doa Harian &amp; Adab
                      </h4>
                      <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                        Pilih doa yang telah dikuasai dan diamalkan ananda ({formData.memorization.doaList.length} terpilih)
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {Array.from(new Set([...TK_DOA_OPTIONS, ...(formData.memorization.doaList || [])])).map((doa) => {
                        const isSelected = formData.memorization.doaList.includes(doa);
                        return (
                          <button
                            key={doa}
                            type="button"
                            onClick={() => handleToggleList("doaList", doa)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? "bg-mti-navy text-white"
                                : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                            {doa}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Doa Adder */}
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Tambah doa lainnya..."
                        value={customDoa}
                        onChange={(e) => setCustomDoa(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustom("doaList", customDoa, setCustomDoa);
                          }
                        }}
                        className="flex-1 px-3 py-1.5 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-lg text-m3-onSurface focus:outline-none focus:border-m3-primary"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustom("doaList", customDoa, setCustomDoa)}
                        className="px-3 py-1.5 text-xs bg-mti-navy hover:bg-mti-navy/90 text-white font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Tambah
                      </button>
                    </div>
                  </div>

                  {/* Hadits Pilihan */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-3">
                    <div>
                      <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                        <Award className="w-4 h-4 text-m3-primary" />
                        Hadits Pendek Pilihan
                      </h4>
                      <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                        Checklist hadits akhlak &amp; ibadah yang dihafal ({formData.memorization.haditsList?.length || 0} terpilih)
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {Array.from(new Set([...TK_HADITS_OPTIONS, ...(formData.memorization.haditsList || [])])).map((hadits) => {
                        const isSelected = formData.memorization.haditsList?.includes(hadits);
                        return (
                          <button
                            key={hadits}
                            type="button"
                            onClick={() => handleToggleList("haditsList", hadits)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? "bg-m3-primary text-m3-onPrimary"
                                : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                            {hadits}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Hadits Adder */}
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Tambah hadits lainnya..."
                        value={customHadits}
                        onChange={(e) => setCustomHadits(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustom("haditsList", customHadits, setCustomHadits);
                          }
                        }}
                        className="flex-1 px-3 py-1.5 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-lg text-m3-onSurface focus:outline-none focus:border-m3-primary"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustom("haditsList", customHadits, setCustomHadits)}
                        className="px-3 py-1.5 text-xs bg-m3-primary hover:opacity-90 text-m3-onPrimary font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Tambah
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 3: PERTUMBUHAN FISIK & KESEHATAN */}
              {/* ============================================================= */}
              {activeTab === "physical" && (
                <div className="space-y-6">
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-4">
                    <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4 text-m3-primary" />
                      Pengukuran Antropometri Semester Ini
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Berat Badan (kg)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.physicalGrowth.weightKg}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: {
                                ...prev.physicalGrowth,
                                weightKg: parseFloat(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums focus:border-m3-primary outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Tinggi Badan (cm)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={formData.physicalGrowth.heightCm}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: {
                                ...prev.physicalGrowth,
                                heightCm: parseFloat(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums focus:border-m3-primary outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Lingkar Kepala (cm) - Opsional
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={formData.physicalGrowth.headCircumferenceCm || 0}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: {
                                ...prev.physicalGrowth,
                                headCircumferenceCm: parseFloat(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums focus:border-m3-primary outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-m3-onSurface mb-1">
                        Catatan Kesehatan &amp; Kebersihan Diri
                      </label>
                      <textarea
                        rows={3}
                        value={formData.physicalGrowth.healthNotes || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            physicalGrowth: {
                              ...prev.physicalGrowth,
                              healthNotes: e.target.value
                            }
                          }))
                        }
                        placeholder="Contoh: Pendengaran dan penglihatan sangat baik, kuku selalu bersih terawat, aktif bergerak..."
                        className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus:border-m3-primary outline-none leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 4: KEHADIRAN & CATATAN USTADZAH */}
              {/* ============================================================= */}
              {activeTab === "notes" && (
                <div className="space-y-6">
                  {/* Attendance Summary */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-4">
                    <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-m3-secondary" />
                      Rekapitulasi Presensi Kehadiran
                    </h4>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Hadir (Hari)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.attendanceSummary.hadir}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              attendanceSummary: {
                                ...prev.attendanceSummary,
                                hadir: parseInt(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface font-semibold tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Sakit (Hari)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.attendanceSummary.sakit}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              attendanceSummary: {
                                ...prev.attendanceSummary,
                                sakit: parseInt(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Izin (Hari)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.attendanceSummary.izin}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              attendanceSummary: {
                                ...prev.attendanceSummary,
                                izin: parseInt(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Alpa / Tanpa Keterangan
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.attendanceSummary.alpa}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              attendanceSummary: {
                                ...prev.attendanceSummary,
                                alpa: parseInt(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Kajian Parenting
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.attendanceSummary.kajianParenting ?? 0}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              attendanceSummary: {
                                ...prev.attendanceSummary,
                                kajianParenting: parseInt(e.target.value) || 0
                              }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Teacher's Notes */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-4">
                    <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                      <Heart className="w-4 h-4 text-m3-error" />
                      Catatan &amp; Nasehat Wali Kelas
                    </h4>

                    <textarea
                      rows={4}
                      value={formData.teacherNotes}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          teacherNotes: e.target.value
                        }))
                      }
                      placeholder="Tuliskan nasehat, apresiasi, dan motivasi untuk santri dan orang tua..."
                      className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus:border-m3-secondary outline-none leading-relaxed"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Nama Guru / Ustadzah Wali Kelas
                        </label>
                        <input
                          type="text"
                          value={formData.teacherName}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              teacherName: e.target.value
                            }))
                          }
                          placeholder="Nama Ustadzah"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          Tanggal Rapot
                        </label>
                        <input
                          type="date"
                          value={formData.reportDate || getWIBDateString()}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              reportDate: e.target.value
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-m3-outline bg-m3-surfaceLow flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                Batal
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveReport("draft")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Draf
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveReport("draft", true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer border border-m3-outline rounded-xl transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Simpan &amp; Pratinjau
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveReport("published")}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-m3-secondary hover:opacity-90 text-m3-onSecondary rounded-xl shadow-m3-1 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Simpan &amp; Terbitkan ke Wali Murid
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINT PREVIEW MODAL */}
      {/* ========================================================================= */}
      {isPrintOpen && printReport && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-3 md:p-6 print:p-0 print:bg-white print:static print:inset-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-print-tk-title"
          onClick={() => setIsPrintOpen(false)}
        >
          <div
            className="bg-m3-surface print:bg-white w-full max-w-4xl max-h-[94vh] print:max-h-none rounded-2xl border border-m3-outline print:border-none shadow-m3-3 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Action Bar (Hidden on Print) */}
            <div className="px-6 py-4 border-b border-m3-outline flex items-center justify-between bg-m3-surfaceLow print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-m3-secondary" />
                <span id="modal-print-tk-title" className="font-bold text-sm text-m3-onSurface">
                  Pratinjau Cetak Rapot TK - {printReport.studentName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const targetStudent = students.find((s) => s.id === printReport.studentId);
                    setIsPrintOpen(false);
                    if (targetStudent) {
                      handleOpenEditor(targetStudent);
                    }
                  }}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer rounded-xl cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Nilai &amp; Aspek
                </button>
                <button
                  type="button"
                  onClick={handleDirectDownloadTKPDF}
                  disabled={isDownloadingPDF}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-primary hover:opacity-90 text-m3-onPrimary rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Mengunduh PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Unduh PDF (A4)
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleExecutePrint}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-secondary hover:opacity-90 text-m3-onSecondary rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF (A4)
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintOpen(false)}
                  aria-label="Tutup pratinjau cetak rapot TK"
                  className="min-w-[44px] min-h-[44px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outline/20 cursor-pointer flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Pengaturan Cepat Khusus Santri Sebelum Cetak */}
            <div className="px-6 py-3 bg-m3-surfaceLow border-b border-m3-outline grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs print:hidden">
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Nama Ustadzah / Wali Kelas
                </label>
                <input
                  type="text"
                  value={printReport.teacherName || ""}
                  onChange={(e) =>
                    setPrintReport((prev) => (prev ? { ...prev, teacherName: e.target.value } : prev))
                  }
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Nama Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={printReport.headmasterName || ""}
                  onChange={(e) =>
                    setPrintReport((prev) => (prev ? { ...prev, headmasterName: e.target.value } : prev))
                  }
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Tanggal Rapot
                </label>
                <input
                  type="text"
                  value={printReport.reportDate || ""}
                  onChange={(e) =>
                    setPrintReport((prev) => (prev ? { ...prev, reportDate: e.target.value } : prev))
                  }
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Catatan Ustadzah
                </label>
                <input
                  type="text"
                  value={printReport.teacherNotes || ""}
                  onChange={(e) =>
                    setPrintReport((prev) => (prev ? { ...prev, teacherNotes: e.target.value } : prev))
                  }
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurface cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showAttendanceInPrint}
                    onChange={(e) => setShowAttendanceInPrint(e.target.checked)}
                    className="w-4 h-4 rounded border-m3-outline text-m3-secondary focus:ring-m3-secondary cursor-pointer"
                  />
                  <span>Tampilkan Rekapitulasi Kehadiran di Cetak/PDF</span>
                </label>
              </div>

              {(() => {
                const targetStudent = students.find((s) => s.id === printReport.studentId);
                return (
                  <RapotPrintIdentityEditor
                    isAdmin={user?.role === "admin"}
                    student={{
                      studentId: printReport.studentId,
                      name: printReport.studentName,
                      username: targetStudent?.username || printReport.studentId,
                      nomorInduk: targetStudent?.nomorInduk || "",
                      address: targetStudent?.address || "",
                    }}
                    onDraftChange={(draft) => {
                      setStudents((prev) =>
                        prev.map((s) =>
                          s.id === draft.studentId
                            ? { ...s, name: draft.name, nomorInduk: draft.nomorInduk, address: draft.address }
                            : s
                        )
                      );
                      setPrintReport((prev) =>
                        prev && prev.studentId === draft.studentId
                          ? { ...prev, studentName: draft.name }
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
                      setPrintReport((prev) =>
                        prev && prev.studentId === saved.studentId
                          ? { ...prev, studentName: saved.name }
                          : prev
                      );
                    }}
                  />
                );
              })()}
            </div>

            {/* Printable Area */}
            <div
              ref={printAreaRef}
              className="p-3 sm:p-6 overflow-y-auto bg-m3-surfaceLow dark:bg-slate-950 flex justify-center print:overflow-visible print:p-0 print:bg-white"
              style={{ minHeight: "100%" }}
            >
              <ResponsiveA4Preview disableScale={isDownloadingPDF}>
                <div id="printable-rapot-container" className="w-full max-w-[210mm] mx-auto print:w-[210mm]">
                {(() => {
                  const tkPrintRows = resolveTKAspectRows(printReport);
                  const isCompactTK = tkPrintRows.length > 7;
                  const cellPad = isCompactTK ? "p-1.5" : "p-2";
                  const tkKop = resolveRapotKopUnit(kopSettings, "tk");
                  return (
                    <div
                      id="rapot-tk-print-sheet"
                      className={`w-full max-w-[210mm] mx-auto box-border bg-white text-slate-900 shadow-sm rounded-xl print:shadow-none print:rounded-none print:w-[210mm] print:p-[10mm] ${
                        isCompactTK ? "p-6 sm:p-7 space-y-3 text-[11px]" : "p-7 sm:p-9 space-y-4 text-xs"
                      }`}
                    >
                      {/* Kop Surat Resmi (Format Seragam SD) */}
                      <RapotKopHeader
                        kop={tkKop}
                        periodLine={`Tahun Ajaran ${printReport.academicYear} • Semester ${printReport.semester === 1 ? "Ganjil (1)" : "Genap (2)"}`}
                        compact={isCompactTK}
                        bannerImageSrc="/images/kop-rapot-tk.png"
                      />

                      {/* Student Bio Grid */}
                      <div className="grid grid-cols-2 gap-4 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div>
                          <table className="w-full">
                            <tbody>
                              <tr>
                                <td className="w-28 py-0.5 text-slate-500">Nama Santri</td>
                                <td className="w-3 text-slate-500">:</td>
                                <td className="font-bold text-slate-900">{printReport.studentName}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-500">Nomor Induk (ID)</td>
                                <td className="text-slate-500">:</td>
                                <td className="font-medium text-slate-800">
                                  {resolveStudentNomorInduk(
                                    students.find((s) => s.id === printReport.studentId),
                                    printReport.studentId
                                  )}
                                </td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-500">Kelompok / Kelas</td>
                                <td className="text-slate-500">:</td>
                                <td className="font-bold text-slate-900">{printReport.className}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div>
                          <table className="w-full">
                            <tbody>
                              <tr>
                                <td className="w-28 py-0.5 text-slate-500">Tahun Ajaran</td>
                                <td className="w-3 text-slate-500">:</td>
                                <td className="font-medium text-slate-800">{printReport.academicYear}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-500">Semester</td>
                                <td className="text-slate-500">:</td>
                                <td className="font-bold text-slate-800">{printReport.semester === 1 ? "1 (Ganjil)" : "2 (Genap)"}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-500">Guru Kelas</td>
                                <td className="text-slate-500">:</td>
                                <td className="font-medium text-slate-800">{printReport.teacherName}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Section I: Pertumbuhan Fisik */}
                      <div className="mb-4 print-avoid-break">
                        <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800 mb-1.5">
                          I. Pertumbuhan Fisik &amp; Kesehatan
                        </h4>
                        <table className="w-full table-fixed text-[11px] border border-slate-300">
                          <thead className="bg-slate-100 text-slate-800">
                            <tr>
                              <th className={`border border-slate-300 ${cellPad} text-center w-1/4`}>Berat Badan</th>
                              <th className={`border border-slate-300 ${cellPad} text-center w-1/4`}>Tinggi Badan</th>
                              <th className={`border border-slate-300 ${cellPad} text-center w-1/4`}>Lingkar Kepala</th>
                              <th className={`border border-slate-300 ${cellPad} text-left w-1/4`}>Catatan Kesehatan</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className={`border border-slate-300 ${cellPad} text-center font-bold`}>{printReport.physicalGrowth.weightKg} kg</td>
                              <td className={`border border-slate-300 ${cellPad} text-center font-bold`}>{printReport.physicalGrowth.heightCm} cm</td>
                              <td className={`border border-slate-300 ${cellPad} text-center font-bold`}>
                                {printReport.physicalGrowth.headCircumferenceCm ? `${printReport.physicalGrowth.headCircumferenceCm} cm` : "-"}
                              </td>
                              <td className={`border border-slate-300 ${cellPad} text-slate-700 break-words`}>
                                {printReport.physicalGrowth.healthNotes || "Sehat dan bugar."}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Section II: Aspek Perkembangan & Muatan Belajar */}
                      <div className="mb-4">
                        <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800 mb-1.5">
                          II. Evaluasi Capaian Aspek Perkembangan
                        </h4>
                        <table className="w-full table-fixed text-[11px] border border-slate-300">
                          <thead className="bg-slate-100 text-slate-800">
                            <tr>
                              <th className={`border border-slate-300 ${cellPad} text-center w-9`}>No</th>
                              <th className={`border border-slate-300 ${cellPad} text-left w-[28%]`}>Lingkup / Muatan Belajar</th>
                              <th className={`border border-slate-300 ${cellPad} text-center w-20`}>Rating</th>
                              <th className={`border border-slate-300 ${cellPad} text-left`}>Deskripsi / Ulasan Guru</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tkPrintRows.map((row, idx) => {
                              const rInfo = TK_RATING_INFO[row.rating] || TK_RATING_INFO.M;
                              return (
                                <tr key={row.id || idx} className={idx % 2 === 1 ? "bg-slate-50/50" : ""}>
                                  <td className={`border border-slate-300 ${cellPad} text-center align-top`}>{idx + 1}</td>
                                  <td className={`border border-slate-300 ${cellPad} align-top break-words`}>
                                    <strong className="text-slate-900">{row.title}</strong>
                                    {row.subtitle && (
                                      <p className="text-[9.5px] text-slate-500 mt-0.5">{row.subtitle}</p>
                                    )}
                                  </td>
                                  <td className={`border border-slate-300 ${cellPad} text-center align-top`}>
                                    <span className="inline-block px-2 py-0.5 rounded text-[10.5px] font-bold border border-slate-300 bg-white">
                                      {row.rating}
                                    </span>
                                    <p className="text-[9.5px] text-slate-500 mt-0.5">{rInfo.label}</p>
                                  </td>
                                  <td className={`border border-slate-300 ${cellPad} align-top text-slate-800 leading-relaxed break-words`}>
                                    {row.notes || "-"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        <p className="text-[10px] text-slate-500 mt-1 italic">
                          * Keterangan Rating: BM (Belum Muncul), MM (Mulai Muncul), M (Muncul)
                        </p>
                      </div>

                      {/* Section III: Hafalan Al-Qur'an & Doa */}
                      <div className="mb-4 print-avoid-break">
                        <h4 className="text-[11px] font-black uppercase tracking-wide text-slate-800 mb-1.5">
                          III. Capaian Hafalan Al-Qur&apos;an &amp; Doa Harian
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-[11px]">
                          <div className="border border-slate-300 p-2.5 rounded-lg">
                            <h5 className="font-bold text-slate-800 mb-1.5 border-b border-slate-200 pb-1">
                              Surat-Surat Pendek Terhafal:
                            </h5>
                            {printReport.memorization.suratList.length > 0 ? (
                              <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                                {printReport.memorization.suratList.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-slate-400 italic">Belum ada data surat.</p>
                            )}
                          </div>

                          <div className="border border-slate-300 p-2.5 rounded-lg">
                            <h5 className="font-bold text-slate-800 mb-1.5 border-b border-slate-200 pb-1">
                              Doa Harian &amp; Hadits Pilihan:
                            </h5>
                            {printReport.memorization.doaList.length > 0 ? (
                              <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                                {printReport.memorization.doaList.map((d, i) => (
                                  <li key={i}>{d}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-slate-400 italic">Belum ada data doa.</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Section IV: Kehadiran & Catatan */}
                      <div className="grid grid-cols-3 gap-3 text-[11px] mb-5 print-avoid-break">
                        {showAttendanceInPrint && (
                          <div className="col-span-1 border border-slate-300 p-2.5 rounded-lg">
                            <h5 className="font-bold text-slate-800 mb-1.5 border-b border-slate-200 pb-1">
                              Rekapitulasi Kehadiran
                            </h5>
                            <table className="w-full text-slate-700">
                              <tbody>
                                <tr>
                                  <td className="py-0.5">Hadir</td>
                                  <td>:</td>
                                  <td className="font-bold text-right">{printReport.attendanceSummary.hadir} hari</td>
                                </tr>
                                <tr>
                                  <td className="py-0.5">Sakit</td>
                                  <td>:</td>
                                  <td className="text-right">{printReport.attendanceSummary.sakit} hari</td>
                                </tr>
                                <tr>
                                  <td className="py-0.5">Izin</td>
                                  <td>:</td>
                                  <td className="text-right">{printReport.attendanceSummary.izin} hari</td>
                                </tr>
                                <tr>
                                  <td className="py-0.5">Alpa</td>
                                  <td>:</td>
                                  <td className="text-right">{printReport.attendanceSummary.alpa} hari</td>
                                </tr>
                                <tr>
                                  <td className="py-0.5">Kajian Parenting</td>
                                  <td>:</td>
                                  <td className="text-right">{printReport.attendanceSummary.kajianParenting ?? 0} kali</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className={`${showAttendanceInPrint ? "col-span-2" : "col-span-3"} border border-slate-300 p-2.5 rounded-lg`}>
                          <h5 className="font-bold text-slate-800 mb-1.5 border-b border-slate-200 pb-1">
                            Catatan &amp; Nasehat Ustadzah
                          </h5>
                          <p className="text-slate-700 leading-relaxed italic">
                            &ldquo;{printReport.teacherNotes || "Semoga ananda menjadi anak shalih/shalihah penyejuk hati orang tua."}&rdquo;
                          </p>
                        </div>
                      </div>

                      {/* Signature Block */}
                      <div className="grid grid-cols-3 gap-4 text-[11px] text-center pt-3 border-t border-slate-200 print-avoid-break">
                        <div>
                          <p className="text-slate-500 mb-12">Mengetahui,<br />Orang Tua / Wali Santri</p>
                          <p className="font-bold text-slate-800 underline">( ............................................ )</p>
                        </div>

                        <div>
                          <p className="text-slate-500 mb-12">
                            {tkKop.principalTitle || "Kepala Sekolah TK Sahil"}<br />
                            {tkKop.schoolName}
                          </p>
                          <p className="font-bold text-slate-800 underline">({printReport.headmasterName || tkKop.principalName || "Ustadz Abu Ahmad"})</p>
                        </div>

                        <div>
                          <p className="text-slate-500 mb-12">
                            {tkKop.city || "Semarang"}, {printReport.reportDate || getWIBDateString()}<br />
                            Guru / Wali Kelas TK
                          </p>
                          <p className="font-bold text-slate-800 underline">({printReport.teacherName})</p>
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
      )}

      <RapotKopEditorModal
        isOpen={isKopModalOpen}
        initialSettings={kopSettings}
        defaultUnit="tk"
        onClose={() => setIsKopModalOpen(false)}
        onSaved={(updated) => setKopSettings(updated)}
      />

      {isAddStudentOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsAddStudentOpen(false)}
        >
          <div
            className="bg-m3-surface w-full max-w-md rounded-2xl border border-m3-outline shadow-m3-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-m3-outline bg-m3-surfaceLow flex items-center justify-between">
              <h3 className="text-sm font-semibold text-m3-onSurface flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-m3-secondary" />
                Tambah Peserta Didik TK
              </h3>
              <button
                type="button"
                onClick={() => setIsAddStudentOpen(false)}
                className="p-1.5 rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTKStudent} className="p-5 space-y-3.5">
              <div>
                <label className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1">
                  Nama Lengkap Peserta Didik
                </label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewStudentName(val);
                    if (!newStudentUsername || newStudentUsername === newStudentName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)) {
                      setNewStudentUsername(val.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12));
                    }
                  }}
                  placeholder="cth: Aqilla Putri Sholihah"
                  className="w-full px-3.5 py-2 text-sm bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1">
                    Username Login
                  </label>
                  <input
                    type="text"
                    required
                    value={newStudentUsername}
                    onChange={(e) => setNewStudentUsername(e.target.value)}
                    placeholder="cth: aqilla638"
                    className="w-full px-3.5 py-2 text-sm bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1">
                    Kelas TK
                  </label>
                  <select
                    value={newStudentClass}
                    onChange={(e) => setNewStudentClass(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface"
                  >
                    <option value="TK A1">TK A1</option>
                    <option value="TK A2">TK A2</option>
                    <option value="TK A">TK A</option>
                    <option value="TK B">TK B</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-m3-onSurfaceVariant mb-1">
                  Password Awal (min. 6 karakter)
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newStudentPassword}
                  onChange={(e) => setNewStudentPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddStudentOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingStudent}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-secondary text-m3-onSecondary rounded-xl shadow-m3-1 cursor-pointer disabled:opacity-60"
                >
                  {isSavingStudent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                  Simpan Santri
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
