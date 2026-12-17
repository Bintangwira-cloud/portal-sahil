"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { PageHeader, StatusBadge, SurfaceCard } from "@/components/ui";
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
  UserMinus,
  Camera,
  SlidersHorizontal
} from "lucide-react";
import { createUserAction, deleteUserAction } from "@/app/actions/user-actions";
import { getCachedReferenceDataAction } from "@/app/actions/cached-data-actions";
import { KaldikJournalExemptEventLike, resolveActiveAcademicPeriod } from "@/lib/utils/kaldik";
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
import { getWIBDateString, formatIndonesianDate, resolveTKReportDate } from "@/lib/utils/date";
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
  birthDate?: string;
}

const DEFAULT_ASPECT_ITEM: TKAspectItem = {
  rating: "M",
  notes: ""
};

const INITIAL_REPORT_FORM: Omit<TKReport, "id"> = {
  studentId: "",
  studentName: "",
  studentNis: "",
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
  teacherNip: "",
  headmasterName: "Catur Krissetiyana, S.Pd.",
  headmasterNip: "0103280397100723",
  reportDate: getWIBDateString(),
  biodata: {
    pasPhotoUrl: "",
    gender: "",
    birthDate: "",
    religion: "Islam",
    childOrder: "",
    familyStatus: "Anak Kandung",
    address: "",
    acceptedDate: "",
    previousSchool: "",
    previousSchoolAddress: "",
    fatherName: "",
    motherName: "",
    fatherJob: "",
    motherJob: "",
    parentAddress: "",
    guardianName: "-",
    guardianAddress: "-"
  },
  parentingSessions: Array.from({ length: 7 }, () => ({ date: "", note: "" }))
};

export default function RapotTKPage() {
  const { user } = useAuth();
  const toast = useToast();

  // Filter State
  const [selectedClass, setSelectedClass] = useState<string>("TK A");
  const [academicYear, setAcademicYear] = useState<string>(() => resolveActiveAcademicPeriod([], "TK").academicYear);
  const [semester, setSemester] = useState<1 | 2>(() => resolveActiveAcademicPeriod([], "TK").semesterNumber);
  const [hasManualPeriodOverride, setHasManualPeriodOverride] = useState(false);

  useEffect(() => {
    getCachedReferenceDataAction(["kaldik"]).then((res) => {
      if (res.success && res.data?.kaldik && !hasManualPeriodOverride) {
        const period = resolveActiveAcademicPeriod(res.data.kaldik as KaldikJournalExemptEventLike[], "TK");
        setAcademicYear(period.academicYear);
        setSemester(period.semesterNumber);
      }
    });
  }, [hasManualPeriodOverride]);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Data State
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [reportsMap, setReportsMap] = useState<Record<string, TKReport>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"aspects" | "memorization" | "physical" | "notes" | "biodata">("aspects");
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
  const [showPrintSettings, setShowPrintSettings] = useState<boolean>(false);
  const [printReport, setPrintReport] = useState<TKReport | null>(null);
  const [savingPrintMeta, setSavingPrintMeta] = useState<boolean>(false);
  const [printMetaDirty, setPrintMetaDirty] = useState<boolean>(false);
  const [showAttendanceInPrint, setShowAttendanceInPrint] = useState<boolean>(true);
  const [printSections, setPrintSections] = useState({
    cover: true,
    biodata: true,
    capaian: true,
    penutup: true,
  });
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
        if (isPrintOpen) void handleClosePrintModal();
        else if (isEditorOpen) setIsEditorOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditorOpen, isPrintOpen, isKopModalOpen, printMetaDirty, printReport]);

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
              gender: d.gender,
              birthDate: typeof d.birthDate === "string" ? d.birthDate : ""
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
          const prev = map[rep.studentId];
          if (!prev || (rep.updatedAt || 0) >= (prev.updatedAt || 0)) {
            map[rep.studentId] = rep;
          }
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
        studentNis: existing.studentNis?.trim() || student.nomorInduk?.trim() || "",
        className: selectedClass,
        academicYear,
        semester,
        teacherName: existing.teacherName || user?.name || "Ustadzah TK Sahil",
        reportDate: resolveTKReportDate(existing.reportDate, kopSettings?.tk?.signatureDate)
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
        studentNis: student.nomorInduk?.trim() || "",
        className: selectedClass,
        academicYear,
        semester,
        aspects: defaultAspects,
        aspectRows: defaultRows,
        attendanceSummary: attCount,
        teacherName: user?.name || "Ustadzah TK Sahil",
        reportDate: resolveTKReportDate("", kopSettings?.tk?.signatureDate)
      });
      setAspectRows(defaultRows);
    }

    setActiveTab("aspects");
    setIsEditorOpen(true);
  };

  // Update dynamic aspect / mapel row in TK Editor
  const handleAspectRowChange = (
    idx: number,
    field: "title" | "subtitle" | "rating" | "notes" | "photoUrl",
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

  const handleAspectPhotoUpload = (idx: number, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.warning("Pilih file gambar (JPG/PNG/WebP).");
      return;
    }
    const existingCount = aspectRows.filter((r) => Boolean(r.photoUrl)).length;
    if (!aspectRows[idx]?.photoUrl && existingCount >= 8) {
      toast.warning("Maksimal 8 foto dokumentasi per rapot untuk menjaga performa server.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 360;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.72);
        handleAspectRowChange(idx, "photoUrl", compressed);
        toast.success("Foto dokumentasi berhasil dikompresi & ditambahkan.");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const handlePasPhotoUpload = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.warning("Pilih file gambar (JPG/PNG/WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 260;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.72);
        setFormData((prev) => ({
          ...prev,
          biodata: {
            ...(prev.biodata || {}),
            pasPhotoUrl: compressed
          }
        }));
        toast.success("Pas photo 3x4 berhasil ditambahkan.");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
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
        notes: r.notes,
        photoUrl: r.photoUrl || ""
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
        const syncedNis = (payload.studentNis || "").trim();
        if (syncedNis) {
          setStudents((prev) =>
            prev.map((s) => (s.id === formData.studentId ? { ...s, nomorInduk: syncedNis } : s))
          );
        }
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
    setPrintReport({
      ...report,
      reportDate: resolveTKReportDate(report.reportDate, kopSettings?.tk?.signatureDate),
    });
    setPrintMetaDirty(false);
    setShowPrintSettings(false);
    setIsPrintOpen(true);
  };

  const handleSavePrintReportMeta = async (silent = false) => {
    if (!printReport || savingPrintMeta) return;
    setSavingPrintMeta(true);
    try {
      const payload: TKReport = {
        ...printReport,
        academicYear: printReport.academicYear || academicYear,
        semester: printReport.semester || semester,
        teacherName: (printReport.teacherName || "").trim() || user?.name || "Ustadzah TK Sahil",
        headmasterName: (printReport.headmasterName || "").trim() || "Catur Krissetiyana, S.Pd.",
        updatedAt: Date.now(),
      };
      const res = await saveTKReportAction(payload);
      if (!res.success) {
        if (!silent) toast.error(res.error || "Gagal menyimpan pengaturan cetak rapot TK.");
        return;
      }
      const savedDoc: TKReport = {
        ...payload,
        id: res.id || payload.id,
      };
      setPrintReport((prev) =>
        prev && prev.studentId === savedDoc.studentId
          ? { ...prev, id: savedDoc.id, updatedAt: savedDoc.updatedAt }
          : prev
      );
      setReportsMap((prev) => ({
        ...prev,
        [savedDoc.studentId]: savedDoc,
      }));
      setPrintMetaDirty(false);
      if (!silent) {
        toast.success("Pengaturan cetak rapot TK berhasil disimpan ke Firebase.");
      }
    } catch (err: unknown) {
      if (!silent) {
        toast.error(err instanceof Error ? err.message : "Gagal menyimpan pengaturan cetak rapot TK.");
      }
    } finally {
      setSavingPrintMeta(false);
    }
  };

  const handleClosePrintModal = async () => {
    if (printMetaDirty && printReport) {
      await handleSavePrintReportMeta(true);
    }
    setIsPrintOpen(false);
  };

  // Auto-save TK print settings edits to Firebase after 900ms idle
  useEffect(() => {
    if (!isPrintOpen || !printReport || !printMetaDirty || savingPrintMeta) return;
    const timer = setTimeout(() => {
      void handleSavePrintReportMeta(true);
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPrintOpen, printMetaDirty, savingPrintMeta, printReport?.teacherName, printReport?.headmasterName, printReport?.reportDate, printReport?.teacherNotes]);

  const handleExecutePrint = async () => {
    if (printMetaDirty && printReport) {
      await handleSavePrintReportMeta(true);
    }
    window.print();
  };

  const handleDirectDownloadTKPDF = async () => {
    if (!printReport) return;
    if (printMetaDirty) {
      await handleSavePrintReportMeta(true);
    }
    const sectionIds = [
      printSections.cover ? "rapot-tk-sec-cover" : null,
      printSections.biodata ? "rapot-tk-sec-biodata" : null,
      printSections.capaian ? "rapot-tk-sec-capaian" : null,
      printSections.penutup ? "rapot-tk-sec-penutup" : null,
    ].filter(Boolean) as string[];

    if (sectionIds.length === 0) {
      toast.warning("Centang minimal 1 bagian halaman untuk diunduh.");
      return;
    }

    setIsDownloadingPDF(true);
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true
      });

      let pageAdded = false;
      for (const secId of sectionIds) {
        const el = document.getElementById(secId);
        if (!el) continue;
        const canvas = await captureA4SheetCanvas(el);
        addCanvasToPdfA4Fit(pdf, canvas, pageAdded);
        pageAdded = true;
      }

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
      <SurfaceCard padding="md">
        <PageHeader
          title="Buku Rapot Tumbuh Kembang (TK Sahil)"
          subtitle="Evaluasi holistik 7 aspek tumbuh kembang & adab santri usia dini PAUD/TK."
          icon={<Baby className="w-5 h-5" />}
          badge={<StatusBadge variant="neutral">Rapot Perkembangan PAUD / TK Islam</StatusBadge>}
          actions={
            <>
              <button
                onClick={loadData}
                disabled={loading}
                className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface rounded-m3-md font-semibold text-xs sm:text-sm flex items-center gap-2 transition motion-reduce:transition-none border border-m3-outline shadow-m3-1 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className={`w-4 h-4 text-m3-onSurfaceVariant ${loading ? "animate-spin" : ""}`} />
                Segarkan Data
              </button>
              <div className="text-xs bg-m3-surfaceLow text-m3-onSurfaceVariant px-3.5 py-2.5 rounded-m3-md border border-m3-outline font-semibold flex items-center gap-2">
                <span>Ustadzah:</span>
                <span className="text-m3-onSurface">{user?.name || "Pengajar TK"}</span>
              </div>
            </>
          }
        />
      </SurfaceCard>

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
                onChange={(e) => {
                  setHasManualPeriodOverride(true);
                  setAcademicYear(e.target.value);
                }}
                className="px-3.5 py-2 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:border-m3-primary cursor-pointer"
              >
                <option value="2024/2025">2024/2025</option>
                <option value="2025/2026">2025/2026</option>
                <option value="2026/2027">2026/2027</option>
                <option value="2027/2028">2027/2028</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-m3-onSurface">Semester:</label>
              <select
                value={semester}
                onChange={(e) => {
                  setHasManualPeriodOverride(true);
                  setSemester(Number(e.target.value) as 1 | 2);
                }}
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
          <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
            <div className="px-6 py-4 border-b border-m3-outline flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-m3-onSurface text-sm">Daftar Rapot Santri TK</h3>
                <p className="text-xs text-m3-onSurfaceVariant">
                  Menampilkan {filteredStudents.length} santri terdaftar ({selectedClass})
                </p>
              </div>
              <span className="px-3 py-1 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-full text-xs font-medium">
                PAUD / TK Sahabat Ilmu
              </span>
            </div>

            {/* Mobile List */}
            <div className="lg:hidden divide-y divide-m3-outline">
              {filteredStudents.map((student, idx) => {
                const report = reportsMap[student.id];
                const hasReport = !!report;
                const isPublished = report?.status === "published";
                const openPreview = () => {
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
                };

                return (
                  <div key={student.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-semibold text-m3-onSurfaceVariant w-5 tabular-nums">{idx + 1}</span>
                      <div className="w-10 h-10 rounded-full bg-mti-navy text-white font-semibold text-sm flex items-center justify-center shrink-0">
                        {student.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-m3-onSurface text-sm truncate">{student.name}</p>
                        <p className="text-xs text-m3-onSurfaceVariant truncate tabular-nums">
                          NIS: {report?.studentNis?.trim() || resolveStudentNomorInduk(student, student.id.slice(0, 8))} &bull; {isPublished ? "Terbit" : hasReport ? "Draf" : "Belum Diisi"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditor(student)}
                        title={hasReport ? "Edit Nilai & Aspek" : "Isi Nilai & Aspek"}
                        className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer cursor-pointer flex items-center justify-center"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={openPreview}
                        title="Pratinjau & Cetak A4"
                        className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-mti-navy text-white shadow-m3-1 cursor-pointer flex items-center justify-center"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (Identik dengan Diniyyah & SD) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold border-b border-m3-outline">
                    <th className="py-3.5 px-4 text-center w-12">No</th>
                    <th className="py-3.5 px-4">Santri</th>
                    <th className="py-3.5 px-4">Kelas</th>
                    <th className="py-3.5 px-4">Fisik &amp; Hafalan</th>
                    <th className="py-3.5 px-4 text-center">Kehadiran</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline text-xs sm:text-sm">
                  {filteredStudents.map((student, idx) => {
                    const report = reportsMap[student.id];
                    const hasReport = !!report;
                    const isPublished = report?.status === "published";
                    const openPreview = () => {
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
                    };

                    return (
                      <tr key={student.id} className="hover:bg-m3-surfaceLow transition-colors">
                        <td className="py-3.5 px-4 text-center font-semibold text-m3-onSurfaceVariant tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-mti-navy text-white font-semibold flex items-center justify-center text-xs shrink-0">
                              {student.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-m3-onSurface leading-tight">{student.name}</p>
                              <span className="text-xs font-mono text-m3-onSurfaceVariant tabular-nums">
                                NIS: {report?.studentNis?.trim() || resolveStudentNomorInduk(student, student.id.slice(0, 8))}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-lg bg-m3-surfaceLow border border-m3-outline text-xs font-medium text-m3-onSurface">
                            {student.className}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums">
                          {report ? (
                            <div>
                              <span className="font-semibold text-m3-onSurface block">
                                {report.physicalGrowth.weightKg} kg / {report.physicalGrowth.heightCm} cm
                              </span>
                              <span className="text-m3-secondary font-medium">
                                {report.memorization.suratList.length} Surat &bull; {report.memorization.doaList.length} Doa
                              </span>
                            </div>
                          ) : (
                            <span className="text-m3-onSurfaceVariant">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center text-xs tabular-nums">
                          {report ? (
                            <span className="text-m3-onSurface font-medium">
                              {report.attendanceSummary.hadir}H / {report.attendanceSummary.sakit + report.attendanceSummary.izin} I-S
                            </span>
                          ) : (
                            <span className="text-m3-onSurfaceVariant">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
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
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditor(student)}
                              title={hasReport ? "Edit Nilai & Aspek" : "Isi Nilai & Aspek"}
                              className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer transition-colors cursor-pointer flex items-center justify-center"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={openPreview}
                              title="Pratinjau & Cetak Format A4"
                              className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-mti-navy hover:bg-mti-navy/90 text-white transition-colors cursor-pointer shadow-m3-1 flex items-center justify-center"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            {hasReport && (
                              <button
                                type="button"
                                onClick={() => handleDeleteReport(report)}
                                  title="Hapus Rapot"
                                  className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-m3-surfaceLow hover:bg-m3-errorContainer border border-m3-outline text-m3-error transition-colors cursor-pointer flex items-center justify-center"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                            )}
                            {user?.role === "admin" && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTKStudent(student)}
                                title={`Hapus Peserta Didik (${student.name})`}
                                className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-m3-surfaceLow hover:bg-m3-errorContainer border border-m3-outline text-m3-onSurfaceVariant hover:text-m3-onErrorContainer transition-colors cursor-pointer flex items-center justify-center"
                              >
                                <UserMinus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* ========================================================================= */}
      {/* RAPOT EDITOR MODAL / DRAWER */}
      {/* ========================================================================= */}
      {isEditorOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-3 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-editor-tk-title"
          onClick={() => setIsEditorOpen(false)}
        >
          <div
            className="bg-m3-surface w-full max-w-5xl max-h-[92dvh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-m3-outline flex items-center justify-between gap-3 bg-m3-surfaceLow shrink-0">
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
            <div className="flex flex-wrap shrink-0 border-b border-m3-outline px-3 sm:px-6 py-1.5 sm:py-0 bg-m3-surfaceLow gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("aspects")}
                className={`px-3 py-2 sm:py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer rounded-t-lg ${
                  activeTab === "aspects"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                1. 7 Aspek Perkembangan PAUD
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("memorization")}
                className={`px-3 py-2 sm:py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer rounded-t-lg ${
                  activeTab === "memorization"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                2. Hafalan Surat &amp; Doa
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("physical")}
                className={`px-3 py-2 sm:py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer rounded-t-lg ${
                  activeTab === "physical"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Activity className="w-3.5 h-3.5 shrink-0" />
                3. Pertumbuhan Fisik
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("notes")}
                className={`px-3 py-2 sm:py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer rounded-t-lg ${
                  activeTab === "notes"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Heart className="w-3.5 h-3.5 shrink-0" />
                4. Kehadiran &amp; Catatan Ustadzah
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("biodata")}
                className={`px-3 py-2 sm:py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 -mb-[1px] cursor-pointer rounded-t-lg ${
                  activeTab === "biodata"
                    ? "border-m3-secondary text-m3-secondary bg-m3-surface"
                    : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                5. Biodata &amp; Parenting
              </button>
            </div>

            {/* Modal Body - Tab Contents */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-6 pb-14">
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

                        {/* Textarea for Narration + Foto Dokumentasi Anak */}
                        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-3 items-start">
                          <div className="bg-m3-surface border border-m3-outline rounded-xl p-2 flex flex-col items-center gap-2">
                            {row.photoUrl ? (
                              <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={row.photoUrl}
                                  alt={`Dokumentasi ${row.title}`}
                                  className="w-full h-24 object-cover rounded-lg border border-m3-outline"
                                />
                                <div className="flex items-center gap-1.5 w-full">
                                  <label className="flex-1 text-center py-1 px-2 rounded-lg text-[11px] font-medium bg-m3-surfaceLow hover:bg-m3-outline/20 text-m3-onSurface border border-m3-outline cursor-pointer">
                                    Ganti
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => handleAspectPhotoUpload(idx, e.target.files?.[0] || null)}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => handleAspectRowChange(idx, "photoUrl", "")}
                                    className="py-1 px-2 rounded-lg text-[11px] font-medium bg-m3-errorContainer text-m3-onErrorContainer cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </>
                            ) : (
                              <label className="w-full h-24 border border-dashed border-m3-outline rounded-lg flex flex-col items-center justify-center gap-1 text-m3-onSurfaceVariant hover:text-m3-onSurface hover:border-m3-primary cursor-pointer p-2 text-center">
                                <Camera className="w-5 h-5" />
                                <span className="text-[11px] font-medium">Upload Foto Anak</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => handleAspectPhotoUpload(idx, e.target.files?.[0] || null)}
                                />
                              </label>
                            )}
                          </div>

                          <textarea
                            rows={4}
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

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">Mata</label>
                        <input
                          type="text"
                          value={formData.physicalGrowth.mata || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: { ...prev.physicalGrowth, mata: e.target.value }
                            }))
                          }
                          placeholder="cth: Bersih / Sehat"
                          className="w-full px-3 py-2 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">Gigi</label>
                        <input
                          type="text"
                          value={formData.physicalGrowth.gigi || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: { ...prev.physicalGrowth, gigi: e.target.value }
                            }))
                          }
                          placeholder="cth: Bersih"
                          className="w-full px-3 py-2 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">Telinga</label>
                        <input
                          type="text"
                          value={formData.physicalGrowth.telinga || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: { ...prev.physicalGrowth, telinga: e.target.value }
                            }))
                          }
                          placeholder="cth: Bersih"
                          className="w-full px-3 py-2 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">Kuku</label>
                        <input
                          type="text"
                          value={formData.physicalGrowth.kuku || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              physicalGrowth: { ...prev.physicalGrowth, kuku: e.target.value }
                            }))
                          }
                          placeholder="cth: Pendek & Bersih"
                          className="w-full px-3 py-2 text-base sm:text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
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

              {/* ============================================================= */}
              {/* TAB 5: BIODATA ANAK, NIP & KEGIATAN PARENTING */}
              {/* ============================================================= */}
              {activeTab === "biodata" && (
                <div className="space-y-6">
                  <div className="bg-m3-secondaryContainer/60 p-3.5 rounded-xl border border-m3-outline text-xs text-m3-onSecondaryContainer flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-m3-secondary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <strong className="font-semibold">Isian Manual Lengkap:</strong> Seluruh kolom Biodata (Halaman 2), NIP Penandatangan, Pas Photo 3x4, serta 7 kolom Tanggal &amp; Keterangan Kegiatan Parenting (Halaman 6) dapat diisi manual. Gambar otomatis dikompresi ringan (maksimal 8 foto dokumentasi + 1 pas photo per rapot).
                    </div>
                  </div>

                  {/* Pas Photo 3x4 & NIP */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-4">
                    <h4 className="font-bold text-m3-onSurface text-sm flex items-center gap-2">
                      <Camera className="w-4 h-4 text-m3-secondary" />
                      Pas Photo 3x4 &amp; NIP Penandatangan
                    </h4>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="w-24 h-32 rounded-xl border border-m3-outline bg-m3-surface flex items-center justify-center overflow-hidden shrink-0">
                        {formData.biodata?.pasPhotoUrl ? (
                          <img
                            src={formData.biodata.pasPhotoUrl}
                            alt="Pas Photo 3x4"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] text-m3-onSurfaceVariant text-center px-2">
                            Pas Photo 3x4
                          </span>
                        )}
                      </div>

                      <div className="flex-1 space-y-2 w-full">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline hover:border-m3-secondary text-m3-onSurface rounded-xl cursor-pointer transition-colors">
                            <Camera className="w-3.5 h-3.5 text-m3-secondary" />
                            <span>{formData.biodata?.pasPhotoUrl ? "Ganti Pas Photo" : "Upload Pas Photo 3x4"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                handlePasPhotoUpload(e.target.files?.[0] || null);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {formData.biodata?.pasPhotoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  biodata: { ...(prev.biodata || {}), pasPhotoUrl: "" }
                                }))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-m3-error bg-m3-surface border border-m3-outline rounded-xl cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Hapus
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-xs font-medium text-m3-onSurface mb-1">
                              NIP Guru Kelas (Opsional)
                            </label>
                            <input
                              type="text"
                              value={formData.teacherNip || ""}
                              onChange={(e) =>
                                setFormData((prev) => ({ ...prev, teacherNip: e.target.value }))
                              }
                              placeholder="cth: 0103280397100724"
                              className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-m3-onSurface mb-1">
                              NIP Kepala Sekolah
                            </label>
                            <input
                              type="text"
                              value={formData.headmasterNip ?? "0103280397100723"}
                              onChange={(e) =>
                                setFormData((prev) => ({ ...prev, headmasterNip: e.target.value }))
                              }
                              placeholder="0103280397100723"
                              className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Biodata Peserta Didik */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-4">
                    <h4 className="font-bold text-m3-onSurface text-sm">
                      Biodata Peserta Didik (Halaman 2)
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">
                          2. Nomor Induk / NIS (Tersimpan Otomatis ke Database Utama)
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={formData.studentNis || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              studentNis: e.target.value
                            }))
                          }
                          placeholder={`Default: ${currentEditingStudent?.username || "-"}`}
                          className="w-full px-3 py-2 text-base sm:text-sm font-mono bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                        <p className="text-[11px] text-m3-onSurfaceVariant mt-1">
                          NIS yang diisi manual di rapot TK otomatis disimpan ke database utama siswa dan memprioritaskannya di atas default sistem.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">3. Jenis Kelamin</label>
                        <input
                          type="text"
                          value={formData.biodata?.gender || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), gender: e.target.value }
                            }))
                          }
                          placeholder="Laki-laki / Perempuan"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">4. Tempat, Tanggal Lahir</label>
                        <input
                          type="text"
                          value={formData.biodata?.birthDate || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), birthDate: e.target.value }
                            }))
                          }
                          placeholder="cth: Semarang, 12 Mei 2020"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">5. Agama</label>
                        <input
                          type="text"
                          value={formData.biodata?.religion ?? "Islam"}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), religion: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">6. Anak Ke</label>
                        <input
                          type="text"
                          value={formData.biodata?.childOrder || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), childOrder: e.target.value }
                            }))
                          }
                          placeholder="cth: 1 (Satu)"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">7. Status Dalam Keluarga</label>
                        <input
                          type="text"
                          value={formData.biodata?.familyStatus ?? "Anak Kandung"}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), familyStatus: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">9b. Diterima Pada Tanggal</label>
                        <input
                          type="text"
                          value={formData.biodata?.acceptedDate || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), acceptedDate: e.target.value }
                            }))
                          }
                          placeholder="cth: 15 Juli 2024"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">8. Alamat Tinggal</label>
                        <input
                          type="text"
                          value={formData.biodata?.address || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), address: e.target.value }
                            }))
                          }
                          placeholder="Alamat tempat tinggal santri"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">10. Sekolah Asal</label>
                        <input
                          type="text"
                          value={formData.biodata?.previousSchool || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), previousSchool: e.target.value }
                            }))
                          }
                          placeholder="cth: Kelompok Bermain ..."
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">11. Alamat Sekolah Asal</label>
                        <input
                          type="text"
                          value={formData.biodata?.previousSchoolAddress || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), previousSchoolAddress: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">12a. Nama Bapak</label>
                        <input
                          type="text"
                          value={formData.biodata?.fatherName || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), fatherName: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">12b. Nama Ibu</label>
                        <input
                          type="text"
                          value={formData.biodata?.motherName || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), motherName: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">13a. Pekerjaan Bapak</label>
                        <input
                          type="text"
                          value={formData.biodata?.fatherJob || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), fatherJob: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">13b. Pekerjaan Ibu</label>
                        <input
                          type="text"
                          value={formData.biodata?.motherJob || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), motherJob: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">14. Alamat Orang Tua</label>
                        <input
                          type="text"
                          value={formData.biodata?.parentAddress || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), parentAddress: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">15. Nama Wali</label>
                        <input
                          type="text"
                          value={formData.biodata?.guardianName ?? "-"}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), guardianName: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-m3-onSurface mb-1">16. Alamat Wali</label>
                        <input
                          type="text"
                          value={formData.biodata?.guardianAddress ?? "-"}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              biodata: { ...(prev.biodata || {}), guardianAddress: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Kegiatan Parenting (7 Kolom) */}
                  <div className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline space-y-3">
                    <h4 className="font-bold text-m3-onSurface text-sm">
                      Tabel Tanggal &amp; Keterangan Kegiatan Parenting (Halaman 6)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Array.from({ length: 7 }, (_, i) => {
                        const row = formData.parentingSessions?.[i] || { date: "", note: "" };
                        return (
                          <div key={i} className="p-3 rounded-xl bg-m3-surface border border-m3-outline space-y-2">
                            <p className="text-[11px] font-semibold text-m3-secondary">Pertemuan #{i + 1}</p>
                            <input
                              type="text"
                              value={row.date}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => {
                                  const next = Array.from({ length: 7 }, (_, idx) =>
                                    prev.parentingSessions?.[idx] || { date: "", note: "" }
                                  );
                                  next[i] = { ...next[i], date: val };
                                  return { ...prev, parentingSessions: next };
                                });
                              }}
                              placeholder="Tanggal (cth: 12/08)"
                              className="w-full px-2.5 py-1.5 text-xs bg-m3-surfaceLow border border-m3-outline rounded-lg text-m3-onSurface"
                            />
                            <input
                              type="text"
                              value={row.note}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => {
                                  const next = Array.from({ length: 7 }, (_, idx) =>
                                    prev.parentingSessions?.[idx] || { date: "", note: "" }
                                  );
                                  next[i] = { ...next[i], note: val };
                                  return { ...prev, parentingSessions: next };
                                });
                              }}
                              placeholder="Ket. (Hadir / Izin)"
                              className="w-full px-2.5 py-1.5 text-xs bg-m3-surfaceLow border border-m3-outline rounded-lg text-m3-onSurface"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3.5 border-t border-m3-outline bg-m3-surfaceLow flex flex-wrap items-center justify-between gap-3 shrink-0">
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
                  onClick={() => handleSaveReport("draft", true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Simpan &amp; Pratinjau
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveReport("draft")}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-mti-navy hover:opacity-90 text-white rounded-xl shadow-m3-1 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Simpan Perubahan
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
          className="fixed inset-0 z-[60] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 print:p-0 print:bg-white print:backdrop-blur-none print:static print:inset-auto print:block print:overflow-visible"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-print-tk-title"
          onClick={() => void handleClosePrintModal()}
        >
          <div
            className="bg-m3-surface print:bg-white w-full h-[100dvh] sm:h-auto sm:max-w-4xl sm:max-h-[94dvh] print:h-auto print:max-h-none rounded-none sm:rounded-2xl border-0 sm:border border-m3-outline print:border-none shadow-m3-3 flex flex-col overflow-hidden print:block print:overflow-visible print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Action Bar (Hidden on Print) */}
            <div className="shrink-0 px-3 py-2.5 sm:px-6 sm:py-3.5 border-b border-m3-outline bg-m3-surfaceLow text-m3-onSurface print:hidden space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-m3-surface border border-m3-outline shadow-m3-1 flex items-center justify-center shrink-0">
                    <Printer className="w-4 h-4 text-m3-secondary" />
                  </div>
                  <div className="min-w-0">
                    <span id="modal-print-tk-title" className="font-semibold text-xs sm:text-sm text-m3-onSurface block truncate">
                      Pratinjau Cetak Rapot TK
                    </span>
                    <span className="text-[11px] text-m3-onSurfaceVariant block truncate">
                      {printReport.studentName} ({printReport.className})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClosePrintModal()}
                  aria-label="Tutup pratinjau cetak rapot TK"
                  className="sm:hidden min-w-[44px] min-h-[44px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface cursor-pointer flex items-center justify-center shrink-0"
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
                    const targetStudent = students.find((s) => s.id === printReport.studentId);
                    await handleClosePrintModal();
                    if (targetStudent) {
                      await handleOpenEditor(targetStudent);
                    }
                  }}
                  className="min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold bg-m3-surface border border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-m3-secondary" />
                  <span>Edit Nilai</span>
                </button>
                <button
                  type="button"
                  onClick={handleDirectDownloadTKPDF}
                  disabled={isDownloadingPDF}
                  className="min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold bg-m3-surface border border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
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
                  onClick={() => void handleExecutePrint()}
                  className="min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold bg-mti-navy hover:opacity-90 text-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Cetak</span>
                  <span className="hidden sm:inline">(Ctrl+P)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleClosePrintModal()}
                  aria-label="Tutup pratinjau cetak rapot TK"
                  className="hidden sm:flex min-w-[40px] min-h-[40px] p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface cursor-pointer items-center justify-center shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Area Scroll Gabungan: Pengaturan Opsional + Pratinjau A4 Penuh */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-m3-surfaceLow print:overflow-visible print:bg-white print:block">
              {showPrintSettings && (
                <div className="px-3 py-3 sm:px-6 bg-m3-surfaceLow border-b border-m3-outline grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs print:hidden">
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Nama Ustadzah / Wali Kelas
                </label>
                <input
                  type="text"
                  value={printReport.teacherName || ""}
                  onChange={(e) => {
                    setPrintReport((prev) => (prev ? { ...prev, teacherName: e.target.value } : prev));
                    setPrintMetaDirty(true);
                  }}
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
                  onChange={(e) => {
                    setPrintReport((prev) => (prev ? { ...prev, headmasterName: e.target.value } : prev));
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Tanggal Rapot
                </label>
                <input
                  type="date"
                  value={printReport.reportDate || getWIBDateString()}
                  onChange={(e) => {
                    setPrintReport((prev) => (prev ? { ...prev, reportDate: e.target.value } : prev));
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs tabular-nums"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Catatan Ustadzah
                </label>
                <input
                  type="text"
                  value={printReport.teacherNotes || ""}
                  onChange={(e) => {
                    setPrintReport((prev) => (prev ? { ...prev, teacherNotes: e.target.value } : prev));
                    setPrintMetaDirty(true);
                  }}
                  className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-m3-outline/60">
                <span className={`text-xs font-medium ${printMetaDirty ? "text-m3-tertiary font-semibold" : "text-m3-onSurfaceVariant"}`}>
                  {savingPrintMeta
                    ? "Menyimpan otomatis ke database Firebase..."
                    : printMetaDirty
                      ? "Menunggu simpan otomatis ke Firebase..."
                      : "Pengaturan cetak tersimpan di database Firebase."}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSavePrintReportMeta(false)}
                  disabled={savingPrintMeta}
                  className="min-h-[40px] px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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

              <div className="sm:col-span-3 space-y-2">
                <p className="text-xs font-semibold text-m3-onSurface">
                  Pilih Bagian Halaman yang Dicetak / Diunduh:
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurface cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={printSections.cover}
                      onChange={(e) => setPrintSections((p) => ({ ...p, cover: e.target.checked }))}
                      className="w-4 h-4 rounded border-m3-outline text-m3-secondary cursor-pointer"
                    />
                    <span>Cover (Hal. 1)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurface cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={printSections.biodata}
                      onChange={(e) => setPrintSections((p) => ({ ...p, biodata: e.target.checked }))}
                      className="w-4 h-4 rounded border-m3-outline text-m3-secondary cursor-pointer"
                    />
                    <span>Data Diri Siswa (Hal. 2)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurface cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={printSections.capaian}
                      onChange={(e) => setPrintSections((p) => ({ ...p, capaian: e.target.checked }))}
                      className="w-4 h-4 rounded border-m3-outline text-m3-secondary cursor-pointer"
                    />
                    <span>Hasil Capaian &amp; Foto (Hal. 3–5)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurface cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={printSections.penutup}
                      onChange={(e) => setPrintSections((p) => ({ ...p, penutup: e.target.checked }))}
                      className="w-4 h-4 rounded border-m3-outline text-m3-secondary cursor-pointer"
                    />
                    <span>Hafalan, Kehadiran, Parenting &amp; TTD (Hal. 6)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-m3-onSurfaceVariant cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showAttendanceInPrint}
                      onChange={(e) => setShowAttendanceInPrint(e.target.checked)}
                      className="w-4 h-4 rounded border-m3-outline text-m3-secondary cursor-pointer"
                    />
                    <span>Sertakan Rekap Kehadiran</span>
                  </label>
                </div>
              </div>

              {(() => {
                const targetStudent = students.find((s) => s.id === printReport.studentId);
                return (
                  <RapotPrintIdentityEditor
                    isAdmin={Boolean(user && (user.role === "admin" || user.role === "guru" || user.role === "wali_kelas"))}
                    student={{
                      studentId: printReport.studentId,
                      name: printReport.studentName,
                      username: targetStudent?.username || printReport.studentId,
                      nomorInduk: printReport.studentNis?.trim() || targetStudent?.nomorInduk || "",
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
                          ? { ...prev, studentName: draft.name, studentNis: draft.nomorInduk }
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
                          ? { ...prev, studentName: saved.name, studentNis: saved.nomorInduk }
                          : prev
                      );
                    }}
                  />
                );
              })()}
            </div>
              )}

            {/* Printable Area */}
            <div
              ref={printAreaRef}
              className="p-2 sm:p-6 flex justify-center print:p-0 print:bg-white print:block"
            >
              <ResponsiveA4Preview disableScale={isDownloadingPDF}>
                <div id="printable-rapot-container" className="w-full max-w-[210mm] mx-auto print:w-[210mm]">
                {(() => {
                  const tkPrintRows = resolveTKAspectRows(printReport);
                  const tkKop = resolveRapotKopUnit(kopSettings, "tk");
                  const targetStudent = students.find((s) => s.id === printReport.studentId);
                  const studentNis = printReport.studentNis?.trim() || resolveStudentNomorInduk(targetStudent, printReport.studentId);
                  const semLabel = printReport.semester === 1 ? "I (Ganjil)" : "II (Genap)";

                  return (
                    <div id="rapot-tk-print-sheet" className="space-y-6 print:space-y-0">
                      {/* HALAMAN 1: COVER */}
                      {printSections.cover && (
                        <div
                          id="rapot-tk-sec-cover"
                          className="w-full max-w-[210mm] min-h-[980px] mx-auto box-border bg-white text-slate-900 shadow-sm rounded-xl p-10 flex flex-col items-center justify-between text-center print:shadow-none print:rounded-none print:w-[210mm] print:min-h-[256mm] print:p-[8mm]"
                          style={
                            printSections.biodata || printSections.capaian || printSections.penutup
                              ? { pageBreakAfter: "always", breakAfter: "page" }
                              : undefined
                          }
                        >
                          <div className="pt-10 space-y-6 flex flex-col items-center w-full">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src="/images/logo-tk-cover.png"
                              alt="Logo Taman Kanak-Kanak Islam Sahabat Ilmu"
                              className="w-52 h-auto object-contain"
                            />
                            <h2 className="text-xl font-serif font-bold tracking-wide uppercase text-slate-900 pt-2">
                              LAPORAN PENCAPAIAN SISWA
                            </h2>

                            <div className="w-full max-w-md pt-6 space-y-2">
                              <p className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                NAMA SISWA/I
                              </p>
                              <div className="border-2 border-slate-800 px-4 py-3 text-base font-bold text-slate-900 uppercase">
                                {printReport.studentName}
                              </div>
                              <p className="text-xs font-semibold text-slate-800 pt-1">
                                NIS : <span className="font-bold">{studentNis}</span>
                              </p>
                            </div>
                          </div>

                          <div className="pb-6 space-y-1">
                            <p className="text-sm font-bold uppercase text-slate-900">
                              TAMAN KANAK-KANAK ISLAM SAHABAT ILMU
                            </p>
                            <p className="text-sm font-bold uppercase text-slate-900">
                              YAYASAN ISLAM SAHABAT SUNNAH SEMARANG
                            </p>
                            <p className="text-xs text-rose-700 font-medium">
                              Jl. Tlogosari Raya II No 52 Muktiharjo Kidul, Pedurungan, Kota Semarang - Jawa Tengah
                            </p>
                            <p className="text-xs text-rose-700 font-medium">www.yiss.or.id</p>
                          </div>
                        </div>
                      )}

                      {/* HALAMAN 2: DATA DIRI SISWA (BIODATA) */}
                      {printSections.biodata && (
                        <div
                          id="rapot-tk-sec-biodata"
                          className="w-full max-w-[210mm] min-h-[980px] mx-auto box-border bg-white text-slate-900 shadow-sm rounded-xl p-10 flex flex-col justify-between print:shadow-none print:rounded-none print:w-[210mm] print:min-h-[242mm] print:p-[8mm]"
                          style={
                            printSections.capaian || printSections.penutup
                              ? { pageBreakAfter: "always", breakAfter: "page" }
                              : undefined
                          }
                        >
                          <div className="space-y-5">
                            <h2 className="text-center text-base font-bold uppercase tracking-wider text-slate-900">
                              DATA DIRI SISWA
                            </h2>

                            <table className="w-full text-xs text-slate-800 leading-relaxed">
                              <tbody>
                                <tr><td className="w-56 py-1">1. Nama Siswa</td><td className="w-4">:</td><td className="font-semibold">{printReport.studentName}</td></tr>
                                <tr><td className="py-1">2. NIS</td><td>:</td><td className="font-semibold">{studentNis}</td></tr>
                                <tr><td className="py-1">3. Jenis Kelamin</td><td>:</td><td>{printReport.biodata?.gender || targetStudent?.gender || ""}</td></tr>
                                <tr><td className="py-1">4. Tempat, Tanggal Lahir</td><td>:</td><td>{printReport.biodata?.birthDate || targetStudent?.birthDate || ""}</td></tr>
                                <tr><td className="py-1">5. Agama</td><td>:</td><td>{printReport.biodata?.religion || "Islam"}</td></tr>
                                <tr><td className="py-1">6. Anak Ke</td><td>:</td><td>{printReport.biodata?.childOrder || ""}</td></tr>
                                <tr><td className="py-1">7. Status Dalam Keluarga</td><td>:</td><td>{printReport.biodata?.familyStatus || "Anak Kandung"}</td></tr>
                                <tr><td className="py-1">8. Alamat Tinggal</td><td>:</td><td>{printReport.biodata?.address || targetStudent?.address || ""}</td></tr>
                                <tr><td className="py-1 font-medium">9. Diterima Di TK Islam Sahabat Ilmu</td><td></td><td></td></tr>
                                <tr><td className="py-1 pl-5">a. Kelompok</td><td>:</td><td>{printReport.className}</td></tr>
                                <tr><td className="py-1 pl-5">b. Pada Tanggal</td><td>:</td><td>{printReport.biodata?.acceptedDate || ""}</td></tr>
                                <tr><td className="py-1">10. Sekolah Asal</td><td>:</td><td>{printReport.biodata?.previousSchool || ""}</td></tr>
                                <tr><td className="py-1">11. Alamat Sekolah Asal</td><td>:</td><td>{printReport.biodata?.previousSchoolAddress || ""}</td></tr>
                                <tr><td className="py-1 font-medium">12. Nama Orang Tua</td><td></td><td></td></tr>
                                <tr><td className="py-1 pl-5">a. Bapak</td><td>:</td><td>{printReport.biodata?.fatherName || ""}</td></tr>
                                <tr><td className="py-1 pl-5">b. Ibu</td><td>:</td><td>{printReport.biodata?.motherName || ""}</td></tr>
                                <tr><td className="py-1 font-medium">13. Pekerjaan Orang Tua</td><td></td><td></td></tr>
                                <tr><td className="py-1 pl-5">a. Bapak</td><td>:</td><td>{printReport.biodata?.fatherJob || ""}</td></tr>
                                <tr><td className="py-1 pl-5">b. Ibu</td><td>:</td><td>{printReport.biodata?.motherJob || ""}</td></tr>
                                <tr><td className="py-1">14. Alamat Orang Tua</td><td>:</td><td>{printReport.biodata?.parentAddress || printReport.biodata?.address || targetStudent?.address || ""}</td></tr>
                                <tr><td className="py-1">15. Nama Wali</td><td>:</td><td>{printReport.biodata?.guardianName || "-"}</td></tr>
                                <tr><td className="py-1">16. Alamat Wali</td><td>:</td><td>{printReport.biodata?.guardianAddress || "-"}</td></tr>
                              </tbody>
                            </table>
                          </div>

                          <div className="flex items-end justify-between pt-8 px-4 text-xs">
                            <div className="w-28 h-36 border border-slate-800 flex flex-col items-center justify-center text-slate-600 text-[11px] overflow-hidden">
                              {printReport.biodata?.pasPhotoUrl ? (
                                <img
                                  src={printReport.biodata.pasPhotoUrl}
                                  alt="Pas Photo 3x4"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <>
                                  <span>Pas Photo</span>
                                  <span>3 x 4</span>
                                </>
                              )}
                            </div>

                            <div className="text-left min-w-[220px]">
                              <p className="text-slate-700">{tkKop.city || "Semarang"}, {formatIndonesianDate(printReport.reportDate || getWIBDateString())}</p>
                              <p className="font-semibold text-slate-900 mb-14">Kepala Sekolah</p>
                              <p className="font-bold text-slate-900">{printReport.headmasterName || tkKop.principalName || "Catur Krissetiyana, S.Pd."}</p>
                              <p className="text-[11px] text-slate-700">NIP : {printReport.headmasterNip || "0103280397100723"}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* HALAMAN 3-5: HASIL CAPAIAN & FOTO DOKUMENTASI */}
                      {printSections.capaian && (
                        <div
                          id="rapot-tk-sec-capaian"
                          className="w-full max-w-[210mm] mx-auto box-border bg-white text-slate-900 shadow-sm rounded-xl p-7 sm:p-9 space-y-3 text-xs print:shadow-none print:rounded-none print:w-[210mm] print:p-[8mm]"
                          style={
                            printSections.penutup
                              ? { pageBreakAfter: "always", breakAfter: "page" }
                              : undefined
                          }
                        >
                          <RapotKopHeader
                            kop={tkKop}
                            bannerImageSrc="/images/kop-rapot-tk.png"
                            hideDocumentTitle
                          />

                          <div className="grid grid-cols-2 gap-4 text-xs px-1">
                            <div className="space-y-0.5">
                              <div className="flex"><span className="w-24 text-slate-600">Nama</span><span className="w-3">:</span><span className="font-bold">{printReport.studentName}</span></div>
                              <div className="flex"><span className="w-24 text-slate-600">Kelompok</span><span className="w-3">:</span><span className="font-bold">{printReport.className}</span></div>
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex"><span className="w-28 text-slate-600">Semester</span><span className="w-3">:</span><span className="font-bold">{semLabel}</span></div>
                              <div className="flex"><span className="w-28 text-slate-600">Tahun Ajaran</span><span className="w-3">:</span><span className="font-bold">{printReport.academicYear}</span></div>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {tkPrintRows.map((row, idx) => {
                              const rInfo = TK_RATING_INFO[row.rating] || TK_RATING_INFO.M;
                              const cleanTitle = row.title.replace(/^\d+\.\s*/, "");
                              return (
                                <div
                                  key={row.id || idx}
                                  className="block w-full border border-slate-500 print-avoid-break"
                                  style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
                                >
                                  <div className="bg-[#16345C] text-white px-3.5 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                                    <span>{idx + 1}. {cleanTitle}</span>
                                    <span className="text-[11px] font-normal text-white/90 shrink-0">
                                      {row.rating} ({rInfo.label})
                                    </span>
                                  </div>
                                  <table className="w-full border-collapse">
                                    <tbody>
                                      <tr>
                                        <td className="w-[172px] border-r border-slate-400 p-2.5 align-middle text-center bg-white">
                                          {row.photoUrl ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img
                                              src={row.photoUrl}
                                              alt={`Dokumentasi ${cleanTitle}`}
                                              className="w-36 h-28 object-cover border border-[#16345C] mx-auto block"
                                            />
                                          ) : (
                                            <div className="w-36 h-28 border border-[#16345C] mx-auto flex items-center justify-center text-[10px] text-slate-400">
                                              Foto Dokumentasi
                                            </div>
                                          )}
                                        </td>
                                        <td className="p-3 text-xs text-slate-800 leading-relaxed align-top break-words">
                                          {row.subtitle && (
                                            <p className="text-[11px] font-semibold text-slate-500 mb-1">{row.subtitle}</p>
                                          )}
                                          <p>{row.notes || "-"}</p>
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* HALAMAN 6: HAFALAN, KEHADIRAN, KESEHATAN, PARENTING & TANDA TANGAN */}
                      {printSections.penutup && (
                        <div
                          id="rapot-tk-sec-penutup"
                          className="w-full max-w-[210mm] mx-auto box-border bg-white text-slate-900 shadow-sm rounded-xl p-8 sm:p-10 space-y-3.5 text-xs print:shadow-none print:rounded-none print:w-[210mm] print:p-[8mm]"
                        >
                          {(printReport.memorization.suratList.length > 0 || printReport.memorization.doaList.length > 0 || (printReport.memorization.haditsList?.length || 0) > 0) && (
                            <div className="grid grid-cols-2 gap-3 text-[11px] print-avoid-break">
                              <div className="border border-slate-400 p-2.5">
                                <p className="font-bold text-slate-800 mb-1">Surat-Surat Pendek Terhafal:</p>
                                <p className="text-slate-700 leading-relaxed">
                                  {printReport.memorization.suratList.join(", ") || "-"}
                                </p>
                              </div>
                              <div className="border border-slate-400 p-2.5">
                                <p className="font-bold text-slate-800 mb-1">Doa Harian &amp; Hadits Pilihan:</p>
                                <p className="text-slate-700 leading-relaxed">
                                  {[...printReport.memorization.doaList, ...(printReport.memorization.haditsList || [])].join(", ") || "-"}
                                </p>
                              </div>
                            </div>
                          )}
                          {showAttendanceInPrint && (
                            <div className="grid grid-cols-2 gap-6 text-[11px] print-avoid-break">
                              <div className="space-y-1">
                                <h5 className="font-bold text-slate-900 mb-1.5">Informasi Kehadiran</h5>
                                <div className="flex justify-between max-w-[220px]"><span>1. Izin</span><span>: {printReport.attendanceSummary.izin} Hari</span></div>
                                <div className="flex justify-between max-w-[220px]"><span>2. Sakit</span><span>: {printReport.attendanceSummary.sakit} Hari</span></div>
                                <div className="flex justify-between max-w-[220px]"><span>3. Alfa</span><span>: {printReport.attendanceSummary.alpa} Hari</span></div>
                                <div className="flex justify-between max-w-[220px]"><span>4. Kajian Parenting</span><span>: {printReport.attendanceSummary.kajianParenting ?? 0} Kali</span></div>
                              </div>
                              <div>
                                <h5 className="font-bold text-slate-900 mb-1.5">Informasi Tambahan / Catatan Ustadzah</h5>
                                <p className="text-slate-700 italic leading-relaxed">
                                  {printReport.teacherNotes || "-"}
                                </p>
                              </div>
                            </div>
                          )}

                          {!showAttendanceInPrint && (
                            <div className="text-[11px] print-avoid-break">
                              <h5 className="font-bold text-slate-900 mb-1">Informasi Tambahan / Catatan Ustadzah</h5>
                              <p className="text-slate-700 italic leading-relaxed border-b border-dotted border-slate-400 pb-2">
                                {printReport.teacherNotes || "-"}
                              </p>
                            </div>
                          )}

                          {/* Tabel Catatan Perkembangan dan Kesehatan Anak */}
                          <div className="space-y-1.5 print-avoid-break">
                            <h5 className="text-xs font-bold text-slate-900">
                              Catatan Perkembangan dan Kesehatan Anak
                            </h5>
                            <table className="w-full table-fixed border-collapse border border-slate-700 text-[11px] text-center">
                              <thead>
                                <tr className="font-bold text-slate-900">
                                  <th className="border border-slate-700 py-1.5">BB</th>
                                  <th className="border border-slate-700 py-1.5">TB</th>
                                  <th className="border border-slate-700 py-1.5">Mata</th>
                                  <th className="border border-slate-700 py-1.5">Gigi</th>
                                  <th className="border border-slate-700 py-1.5">Telinga</th>
                                  <th className="border border-slate-700 py-1.5">Kuku</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="border border-slate-700 py-2 font-semibold">{printReport.physicalGrowth.weightKg} kg</td>
                                  <td className="border border-slate-700 py-2 font-semibold">{printReport.physicalGrowth.heightCm} cm</td>
                                  <td className="border border-slate-700 py-2">{printReport.physicalGrowth.mata || "Baik"}</td>
                                  <td className="border border-slate-700 py-2">{printReport.physicalGrowth.gigi || "Baik"}</td>
                                  <td className="border border-slate-700 py-2">{printReport.physicalGrowth.telinga || "Baik"}</td>
                                  <td className="border border-slate-700 py-2">{printReport.physicalGrowth.kuku || "Baik"}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Tabel Tanggal Kegiatan Parenting */}
                          <div className="print-avoid-break">
                            <table className="w-full table-fixed border-collapse border border-slate-700 text-[11px] text-center">
                              <tbody>
                                <tr>
                                  <td className="border border-slate-700 py-2 px-2 font-bold w-36">Tanggal Kegiatan Parenting</td>
                                  {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                                    <td key={idx} className="border border-slate-700 py-2 text-[10px] text-slate-800">
                                      {printReport.parentingSessions?.[idx]?.date || "\u00A0"}
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  <td className="border border-slate-700 py-2 px-2">Keterangan</td>
                                  {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                                    const note = printReport.parentingSessions?.[idx]?.note;
                                    return (
                                      <td key={idx} className="border border-slate-700 py-2 text-[10px] text-slate-600">
                                        {note
                                          ? note
                                          : idx === 0 && (printReport.attendanceSummary.kajianParenting ?? 0) > 0
                                            ? `${printReport.attendanceSummary.kajianParenting}x Hadir`
                                            : "\u00A0"}
                                      </td>
                                    );
                                  })}
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Tanda Tangan */}
                          <div className="grid grid-cols-3 gap-4 text-[11px] text-center pt-3 print-avoid-break">
                            <div>
                              <p className="text-[11px] text-slate-700">&nbsp;</p>
                              <p className="font-semibold text-slate-900 mb-12">Tanda Tangan<br />Orang Tua/Wali</p>
                              <p className="text-slate-500">(Nama Terang)</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-700">&nbsp;</p>
                              <p className="font-semibold text-slate-900 mb-12">Guru Kelas<br />&nbsp;</p>
                              <p className="font-bold underline text-slate-900">{printReport.teacherName}</p>
                              {printReport.teacherNip && (
                                <p className="text-[10px] text-slate-600">NIP. {printReport.teacherNip}</p>
                              )}
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-700">
                                {tkKop.city || "Semarang"}, {formatIndonesianDate(printReport.reportDate || getWIBDateString())}
                              </p>
                              <p className="font-semibold text-slate-900 mb-12">Kepala Sekolah<br />&nbsp;</p>
                              <p className="font-bold text-slate-900">{printReport.headmasterName || tkKop.principalName || "Catur Krissetiyana, S.Pd"}</p>
                              <p className="text-[10px] text-slate-600">NIP. {printReport.headmasterNip || "0103280397100723"}</p>
                            </div>
                          </div>

                          {/* Komentar Orang Tua/Wali Murid */}
                          <div className="pt-2 space-y-3 text-[11px] print-avoid-break">
                            <p className="font-bold italic underline text-slate-900">Komentar Orang Tua/Wali Murid</p>
                            <div className="border-b border-dotted border-slate-500 h-5" />
                            <div className="border-b border-dotted border-slate-500 h-5" />
                            <div className="border-b border-dotted border-slate-500 h-5" />
                            <div className="flex justify-end pt-2">
                              <div className="text-center">
                                <p className="text-[10px] text-slate-600 mb-2">Tanda Tangan &amp; Nama Terang</p>
                                <div className="w-40 h-14 border border-slate-700" />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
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

      <RapotKopEditorModal
        isOpen={isKopModalOpen}
        initialSettings={kopSettings}
        defaultUnit="tk"
        onClose={() => setIsKopModalOpen(false)}
        onSaved={(updated) => {
          setKopSettings(updated);
          setPrintReport((prev) =>
            prev
              ? { ...prev, reportDate: resolveTKReportDate(prev.reportDate, updated.tk.signatureDate) }
              : prev
          );
        }}
      />

      {isAddStudentOpen && (
        <div
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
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
