"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  BookOpen,
  Layers,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  Edit2,
  Trash2,
  X,
  Award,
  RefreshCw,
  Save,
  Calendar,
} from "lucide-react";
import { getDb } from "@/lib/firebase";
import {
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  updateDoc,
} from "firebase/firestore";
import { useToast } from "@/context/ToastContext";
import { Syllabus, SyllabusTopic, DailyProgress } from "@/types";
import {
  calculateSyllabusProgress,
  DEFAULT_SEED_SYLLABI,
  SEED_NAHWU_TOPICS,
} from "@/lib/syllabus";
import {
  MATA_PELAJARAN_SMA,
  MATA_PELAJARAN_MTI,
  getClassesForCategory,
  normalizeClassName,
  normalizeTeacherName,
} from "@/lib/constants";

interface AdminSyllabusTabProps {
  syllabi: Syllabus[];
  jurnals: DailyProgress[];
  usersList: any[];
  onRefresh: () => void;
}

export default function AdminSyllabusTab({
  syllabi,
  jurnals,
  usersList,
  onRefresh,
}: AdminSyllabusTabProps) {
  const toast = useToast();

  // Filter States
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterClass, setFilterClass] = useState<string>("all");
  const [filterSemester, setFilterSemester] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal States
  const [selectedDetailSyllabus, setSelectedDetailSyllabus] = useState<Syllabus | null>(null);
  const [isEditorModalOpen, setIsEditorModalOpen] = useState<boolean>(false);
  const [editingSyllabus, setEditingSyllabus] = useState<Syllabus | null>(null);
  const [savingSyllabus, setSavingSyllabus] = useState<boolean>(false);

  // Form State for Editor
  const [formData, setFormData] = useState<{
    id?: string;
    category: string;
    className: string;
    subject: string;
    semester: number;
    academicYear: string;
    kitabRujukan: string;
    description: string;
    learningObjectivesStr: string;
    targetMeetings: number;
    topics: SyllabusTopic[];
  }>({
    category: "MTI",
    className: "MTI - Angkatan 1",
    subject: "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "",
    description: "",
    learningObjectivesStr: "",
    targetMeetings: 26,
    topics: [],
  });

  // Calculate Progress for each syllabus
  const computedSyllabi = useMemo(() => {
    return syllabi.map((s) => {
      const progress = calculateSyllabusProgress(s, jurnals);
      return {
        ...s,
        progress,
      };
    });
  }, [syllabi, jurnals]);

  // Filtered Syllabi
  const filteredSyllabi = useMemo(() => {
    return computedSyllabi.filter((s) => {
      if (filterCategory !== "all" && s.category !== filterCategory) return false;
      if (filterClass !== "all" && s.className !== filterClass) return false;
      if (filterSemester !== "all" && String(s.semester) !== filterSemester) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSub = (s.subject || "").toLowerCase().includes(q);
        const matchKitab = (s.kitabRujukan || "").toLowerCase().includes(q);
        const matchClass = (s.className || "").toLowerCase().includes(q);
        if (!matchSub && !matchKitab && !matchClass) return false;
      }
      return true;
    });
  }, [computedSyllabi, filterCategory, filterClass, filterSemester, searchQuery]);

  // KPI Metrics Summary
  const metrics = useMemo(() => {
    const total = computedSyllabi.length;
    let totalTarget = 0;
    let totalCovered = 0;

    computedSyllabi.forEach((s) => {
      totalTarget += s.progress.totalMeetings;
      totalCovered += s.progress.coveredCount;
    });

    const avgRate = totalTarget > 0 ? Math.round((totalCovered / totalTarget) * 100) : 0;
    const onTrackCount = computedSyllabi.filter(
      (s) => s.progress.status === "on_track" || s.progress.status === "tuntas"
    ).length;

    return {
      total,
      totalTarget,
      totalCovered,
      avgRate,
      onTrackCount,
    };
  }, [computedSyllabi]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingSyllabus(null);
    setFormData({
      category: "MTI",
      className: "MTI - Angkatan 1",
      subject: MATA_PELAJARAN_MTI[0] || "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
      semester: 1,
      academicYear: "2025/2026",
      kitabRujukan: "",
      description: "",
      learningObjectivesStr: "",
      targetMeetings: 26,
      topics: [
        {
          meetingNo: 1,
          title: "Muqaddimah & Babul Kalam",
          subTopics: ["Ta'riful Kalam", "Aqsaamul Kalam"],
          description: "Pengenalan materi dan dasar pembagian kalam.",
        },
      ],
    });
    setIsEditorModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (syllabus: Syllabus) => {
    setEditingSyllabus(syllabus);
    setFormData({
      id: syllabus.id,
      category: syllabus.category,
      className: syllabus.className,
      subject: syllabus.subject,
      semester: syllabus.semester,
      academicYear: syllabus.academicYear || "2025/2026",
      kitabRujukan: syllabus.kitabRujukan || "",
      description: syllabus.description || "",
      learningObjectivesStr: (syllabus.learningObjectives || []).join("\n"),
      targetMeetings: syllabus.targetMeetings || syllabus.topics.length || 26,
      topics: JSON.parse(JSON.stringify(syllabus.topics || [])),
    });
    setIsEditorModalOpen(true);
  };

  // Delete Syllabus
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah antum yakin ingin menghapus silabus "${name}"?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "syllabi", id));
      toast.success("Silabus berhasil dihapus.");
      onRefresh();
    } catch (err) {
      console.error(err);
      toast.error("Gagal menghapus silabus.");
    }
  };

  // Save Syllabus (Create or Update)
  const handleSaveSyllabus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject.trim() || !formData.className.trim()) {
      toast.error("Mohon lengkapi mata pelajaran dan kelas.");
      return;
    }

    if (formData.topics.length === 0) {
      toast.error("Silabus minimal harus memiliki 1 pertemuan!");
      return;
    }

    const db = getDb();
    if (!db) return;

    setSavingSyllabus(true);
    try {
      const objectives = formData.learningObjectivesStr
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const targetCount = Math.max(formData.targetMeetings, formData.topics.length);

      const syllabusData: Partial<Syllabus> = {
        category: formData.category,
        className: formData.className,
        classId: formData.className.replace(/\s+/g, "-"),
        subject: formData.subject.trim(),
        semester: Number(formData.semester),
        academicYear: formData.academicYear.trim() || "2025/2026",
        kitabRujukan: formData.kitabRujukan.trim(),
        description: formData.description.trim(),
        learningObjectives: objectives,
        targetMeetings: targetCount,
        topics: formData.topics,
        updatedAt: Date.now(),
      };

      if (formData.id) {
        // Update
        await updateDoc(doc(db, "syllabi", formData.id), syllabusData);
        toast.success("Silabus pembelajaran berhasil diperbarui!");
      } else {
        // Create
        syllabusData.createdAt = Date.now();
        await addDoc(collection(db, "syllabi"), syllabusData);
        toast.success("Silabus baru berhasil diterbitkan!");
      }

      setIsEditorModalOpen(false);
      onRefresh();
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan silabus.");
    } finally {
      setSavingSyllabus(false);
    }
  };

  // Seed default syllabi if missing
  const handleSeedDefaults = async () => {
    if (!confirm("Muat silabus standar (Nahwu Al-Khulashah untuk MTI 1 & SMA 1)?")) return;
    const db = getDb();
    if (!db) return;

    try {
      for (const item of DEFAULT_SEED_SYLLABI) {
        const docRef = doc(db, "syllabi", item.id);
        await setDoc(docRef, item, { merge: true });
      }
      toast.success("Silabus standar Nahwu berhasil dimuat!");
      onRefresh();
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat silabus standar.");
    }
  };

  // Helper Add Topic in Modal
  const handleAddTopic = () => {
    const nextNo = formData.topics.length + 1;
    setFormData({
      ...formData,
      topics: [
        ...formData.topics,
        {
          meetingNo: nextNo,
          title: `Pertemuan ${nextNo}`,
          subTopics: [],
          description: "",
          referencePage: "",
        },
      ],
      targetMeetings: Math.max(formData.targetMeetings, nextNo),
    });
  };

  // Helper Remove Topic
  const handleRemoveTopic = (idx: number) => {
    const updated = formData.topics.filter((_, i) => i !== idx).map((t, newIdx) => ({
      ...t,
      meetingNo: newIdx + 1,
    }));
    setFormData({ ...formData, topics: updated });
  };

  useEffect(() => {
    if (!selectedDetailSyllabus && !isEditorModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isEditorModalOpen) setIsEditorModalOpen(false);
        else if (selectedDetailSyllabus) setSelectedDetailSyllabus(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedDetailSyllabus, isEditorModalOpen]);

  return (
    <div className="space-y-6">
      {/* 1. TOP STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Total silabus aktif
            </span>
            <h3 className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {metrics.total} <span className="text-xs font-normal text-m3-onSurfaceVariant">mapel</span>
            </h3>
            <span className="text-xs font-medium text-m3-primary mt-1 block">
              MTI &amp; SMA terpantau
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Target total pertemuan
            </span>
            <h3 className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {metrics.totalTarget} <span className="text-xs font-normal text-m3-onSurfaceVariant">sesi</span>
            </h3>
            <span className="text-xs font-medium text-m3-primary mt-1 block">
              Alokasi semester 1 &amp; 2
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Realisasi KBM di jurnal
            </span>
            <h3 className="text-2xl font-semibold text-m3-secondary mt-1 tabular-nums">
              {metrics.totalCovered} <span className="text-xs font-normal text-m3-onSurfaceVariant">pertemuan</span>
            </h3>
            <span className="text-xs font-medium text-m3-secondary mt-1 block">
              Terdokumentasi lengkap
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Ketercapaian rata-rata
            </span>
            <h3 className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {metrics.avgRate}%
            </h3>
            <span className="text-xs font-medium text-m3-tertiary mt-1 block tabular-nums">
              {metrics.onTrackCount} dari {metrics.total} mapel sesuai target
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>
      </div>

      {/* 2. ACTION BAR & FILTER CONTROLS */}
      <div className="bg-m3-surface rounded-2xl p-4 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-m3-outline">
          <div>
            <h3 className="text-base font-semibold text-m3-onSurface flex items-center gap-2">
              <Layers className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
              Direktori silabus &amp; ketuntasan kurikulum
            </h3>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              Alur tujuan pembelajaran, rincian bab materi, dan ketepatan laju KBM ustadz
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSeedDefaults}
              className="h-9 px-3.5 bg-m3-surfaceLow hover:bg-m3-outline/25 border border-m3-outline text-m3-onSurface rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              title="Muat ulang template silabus Nahwu dasar"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Muat preset Nahwu</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-medium flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Tambah silabus</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Cari mapel, kitab, atau kelas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface font-medium outline-none focus:border-m3-primary"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setFilterClass("all");
            }}
            className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface font-medium outline-none cursor-pointer"
          >
            <option value="all">Semua jenjang</option>
            <option value="MTI">MTI (Ma&apos;had Ta&apos;shil Ilmu)</option>
            <option value="SMA">SMA Sahil</option>
            <option value="SD">SD Sahil</option>
            <option value="TK">TK Sahil</option>
          </select>

          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface font-medium outline-none cursor-pointer"
          >
            <option value="all">Semua kelas</option>
            {filterCategory !== "all" ? (
              getClassesForCategory(filterCategory).map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))
            ) : (
              <>
                <optgroup label="MTI">
                  {getClassesForCategory("MTI").map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="SMA">
                  {getClassesForCategory("SMA").map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </optgroup>
              </>
            )}
          </select>

          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
            className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface font-medium outline-none cursor-pointer"
          >
            <option value="all">Semua semester</option>
            <option value="1">Semester 1 (Ganjil)</option>
            <option value="2">Semester 2 (Genap)</option>
          </select>
        </div>
      </div>

      {/* 3. SYLLABUS CARD GRID */}
      {filteredSyllabi.length === 0 ? (
        <div className="p-12 text-center bg-m3-surface rounded-2xl border border-dashed border-m3-outline space-y-3">
          <BookOpen className="w-10 h-10 text-m3-onSurfaceVariant mx-auto opacity-60" strokeWidth={1.5} />
          <h4 className="font-semibold text-m3-onSurface text-base">
            Belum ada silabus ditemukan
          </h4>
          <p className="text-xs text-m3-onSurfaceVariant max-w-md mx-auto">
            Buat silabus baru atau klik Muat preset Nahwu untuk mengaktifkan silabus dasar bahasa Arab.
          </p>
          <button
            type="button"
            onClick={handleSeedDefaults}
            className="h-9 px-4 bg-mti-navy text-white font-medium rounded-xl text-xs hover:opacity-95 cursor-pointer"
          >
            Muat preset Nahwu sekarang
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredSyllabi.map((item) => (
            <div
              key={item.id}
              className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer">
                      {item.category}
                    </span>
                    <span className="text-xs font-medium text-m3-onSurfaceVariant">
                      {item.className}
                    </span>
                  </div>

                  <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant tabular-nums">
                    Semester {item.semester}
                  </span>
                </div>

                <div>
                  <h4 className="font-semibold text-m3-onSurface text-base leading-snug">
                    {item.subject}
                  </h4>
                  {item.kitabRujukan && (
                    <p className="text-xs text-m3-onSurfaceVariant flex items-center gap-1.5 mt-1">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                      <span className="truncate">{item.kitabRujukan}</span>
                    </p>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-2">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-medium text-m3-onSurfaceVariant">
                      Ketercapaian:
                    </span>
                    <span className="font-semibold text-m3-onSurface">
                      {item.progress.coveredCount} / {item.progress.totalMeetings} sesi ({item.progress.progressPercentage}%)
                    </span>
                  </div>

                  <div className="w-full bg-m3-outline/40 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.progress.status === "tuntas"
                          ? "bg-m3-secondary"
                          : item.progress.status === "on_track"
                          ? "bg-m3-primary"
                          : item.progress.status === "perlu_percepatan"
                          ? "bg-m3-tertiary"
                          : "bg-m3-onSurfaceVariant"
                      }`}
                      style={{ width: `${Math.min(100, item.progress.progressPercentage)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        item.progress.status === "tuntas"
                          ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                          : item.progress.status === "on_track"
                          ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                          : item.progress.status === "perlu_percepatan"
                          ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          : "bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant"
                      }`}
                    >
                      {item.progress.statusLabel}
                    </span>

                    {item.progress.nextMeeting && (
                      <span className="text-xs text-m3-onSurfaceVariant truncate max-w-[150px] tabular-nums">
                        Selanjutnya: P-{item.progress.nextMeeting.meetingNo}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-m3-outline flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetailSyllabus(item)}
                  className="h-8 px-3 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Rincian silabus</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    aria-label={`Edit ${item.subject}`}
                    className="p-2 rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceLow cursor-pointer"
                    title="Edit silabus"
                  >
                    <Edit2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id, item.subject)}
                    aria-label={`Hapus ${item.subject}`}
                    className="p-2 rounded-lg text-m3-error hover:bg-m3-errorContainer cursor-pointer"
                    title="Hapus silabus"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. MODAL: RINCIAN LENGKAP SILABUS */}
      {selectedDetailSyllabus && (
        <div
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Rincian Silabus"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-7 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-start justify-between pb-4 border-b border-m3-outline">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer">
                    {selectedDetailSyllabus.category} • {selectedDetailSyllabus.className}
                  </span>
                  <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                    Semester {selectedDetailSyllabus.semester} ({selectedDetailSyllabus.academicYear || "2025/2026"})
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-m3-onSurface">
                  {selectedDetailSyllabus.subject}
                </h3>
                {selectedDetailSyllabus.kitabRujukan && (
                  <p className="text-xs text-m3-primary font-medium flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" strokeWidth={1.5} />
                    Kitab: {selectedDetailSyllabus.kitabRujukan}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedDetailSyllabus(null)}
                aria-label="Tutup rincian silabus"
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            {selectedDetailSyllabus.description && (
              <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline text-xs space-y-1.5">
                <h5 className="font-semibold text-m3-onSurfaceVariant text-xs">
                  Deskripsi pelajaran:
                </h5>
                <p className="text-m3-onSurface leading-relaxed">
                  {selectedDetailSyllabus.description}
                </p>
              </div>
            )}

            {selectedDetailSyllabus.learningObjectives &&
              selectedDetailSyllabus.learningObjectives.length > 0 && (
                <div className="p-4 rounded-xl bg-m3-primaryContainer/35 border border-m3-outline text-xs space-y-2">
                  <h5 className="font-semibold text-m3-onSurface text-xs flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                    Capaian pembelajaran (target kompetensi):
                  </h5>
                  <ul className="space-y-1 pl-1">
                    {selectedDetailSyllabus.learningObjectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2 text-m3-onSurface">
                        <span className="text-m3-primary font-semibold">•</span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-m3-onSurface text-sm flex items-center gap-2 tabular-nums">
                  <Calendar className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                  Alokasi pertemuan &amp; pokok bahasan ({selectedDetailSyllabus.topics.length} pertemuan)
                </h4>
                <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                  Target: {selectedDetailSyllabus.targetMeetings} sesi
                </span>
              </div>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {selectedDetailSyllabus.topics.map((top) => {
                  const progress = calculateSyllabusProgress(selectedDetailSyllabus, jurnals);
                  const isCovered = progress.coveredMeetingNos.has(top.meetingNo);

                  return (
                    <div
                      key={top.meetingNo}
                      className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                        isCovered
                          ? "bg-m3-secondaryContainer/30 border-m3-outline"
                          : "bg-m3-surfaceLow border-m3-outline"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-medium tabular-nums ${
                              isCovered
                                ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                : "bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant"
                            }`}
                          >
                            Pertemuan {top.meetingNo}
                          </span>
                          <h5 className="font-semibold text-m3-onSurface text-sm">
                            {top.title}
                          </h5>
                        </div>

                        {top.description && (
                          <p className="text-xs text-m3-onSurfaceVariant">
                            {top.description}
                          </p>
                        )}

                        {top.subTopics && top.subTopics.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {top.subTopics.map((st, sidx) => (
                              <span
                                key={sidx}
                                className="text-xs font-medium px-2 py-0.5 rounded bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant"
                              >
                                {st}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        {isCovered ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-m3-onSecondaryContainer bg-m3-secondaryContainer px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Selesai
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-m3-onSurfaceVariant bg-m3-surface border border-m3-outline px-2.5 py-0.5 rounded-full">
                            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Belum
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-m3-outline flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const s = selectedDetailSyllabus;
                  setSelectedDetailSyllabus(null);
                  handleOpenEdit(s);
                }}
                className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                Edit silabus
              </button>
              <button
                type="button"
                onClick={() => setSelectedDetailSyllabus(null)}
                className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline rounded-xl text-xs font-medium cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL: BUAT / EDIT SILABUS */}
      {isEditorModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingSyllabus ? "Edit Silabus Pembelajaran" : "Tambah Silabus Pembelajaran Baru"}
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-7 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 className="text-lg font-semibold text-m3-onSurface flex items-center gap-2">
                <Layers className="w-5 h-5 text-m3-primary" strokeWidth={1.5} />
                {editingSyllabus ? "Edit silabus pembelajaran" : "Tambah silabus pembelajaran baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditorModalOpen(false)}
                aria-label="Tutup editor silabus"
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSaveSyllabus} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Jenjang sekolah
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const classes = getClassesForCategory(cat);
                      setFormData({
                        ...formData,
                        category: cat,
                        className: classes[0] || "",
                      });
                    }}
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl font-medium outline-none"
                  >
                    <option value="MTI">MTI (Ma&apos;had Ta&apos;shil Ilmu)</option>
                    <option value="SMA">SMA Sahil</option>
                    <option value="SD">SD Sahil</option>
                    <option value="TK">TK Sahil</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Kelas / angkatan
                  </label>
                  <select
                    value={formData.className}
                    onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl font-medium outline-none"
                  >
                    {getClassesForCategory(formData.category).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Mata pelajaran
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Nahwu - Al-Khulashah Nahwiyah"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none focus:border-m3-primary"
                  />
                </div>

                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Kitab / buku rujukan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Al-Khulashah Nahwiyah Min Al-Ajurumiyah"
                    value={formData.kitabRujukan}
                    onChange={(e) => setFormData({ ...formData, kitabRujukan: e.target.value })}
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none focus:border-m3-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Semester
                  </label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })}
                    className="w-full h-10 px-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl font-medium outline-none"
                  >
                    <option value={1}>Semester 1 (Ganjil)</option>
                    <option value={2}>Semester 2 (Genap)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Target pertemuan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={formData.targetMeetings}
                    onChange={(e) => setFormData({ ...formData, targetMeetings: Number(e.target.value) })}
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                    Tahun ajaran
                  </label>
                  <input
                    type="text"
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                  Deskripsi pelajaran
                </label>
                <textarea
                  rows={2}
                  placeholder="Jelaskan ringkasan materi dan tujuan pembelajaran..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs outline-none resize-none"
                />
              </div>

              <div>
                <label className="block font-medium text-m3-onSurfaceVariant mb-1">
                  Capaian pembelajaran (1 baris = 1 poin capaian)
                </label>
                <textarea
                  rows={3}
                  placeholder="Memahami konsep kalam serta pembagian kalam menjadi 3&#10;Memahami ciri dan tanda dari isim, fiil dan huruf"
                  value={formData.learningObjectivesStr}
                  onChange={(e) => setFormData({ ...formData, learningObjectivesStr: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs outline-none resize-none"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-m3-outline">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-m3-onSurface text-xs sm:text-sm tabular-nums">
                    Rincian topik pertemuan ({formData.topics.length} pertemuan)
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddTopic}
                    className="h-8 px-3 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Tambah pertemuan
                  </button>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {formData.topics.map((topic, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline flex items-start gap-2.5"
                    >
                      <span className="w-7 h-7 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {topic.meetingNo}
                      </span>

                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          required
                          placeholder="Judul bab / pokok bahasan (contoh: Baabul Isim)"
                          value={topic.title}
                          onChange={(e) => {
                            const updated = [...formData.topics];
                            updated[idx].title = e.target.value;
                            setFormData({ ...formData, topics: updated });
                          }}
                          className="w-full h-9 px-2.5 bg-m3-surface border border-m3-outline rounded-lg text-m3-onSurface text-base sm:text-xs font-medium outline-none focus:border-m3-primary"
                        />

                        <input
                          type="text"
                          placeholder="Sub-pokok bahasan (pisahkan koma, misal: Ta'rif kalam, Aqsam kalam)"
                          value={(topic.subTopics || []).join(", ")}
                          onChange={(e) => {
                            const updated = [...formData.topics];
                            updated[idx].subTopics = e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            setFormData({ ...formData, topics: updated });
                          }}
                          className="w-full h-8 px-2.5 bg-m3-surface border border-m3-outline rounded-lg text-m3-onSurfaceVariant text-xs outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveTopic(idx)}
                        aria-label={`Hapus pertemuan ${topic.meetingNo}`}
                        className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg hover:bg-m3-errorContainer cursor-pointer"
                        title="Hapus pertemuan ini"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-m3-outline flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditorModalOpen(false)}
                  className="h-9 px-4 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline font-medium rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingSyllabus}
                  className="h-9 px-5 bg-mti-navy hover:opacity-95 text-white font-medium rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" strokeWidth={1.5} />
                  <span>{savingSyllabus ? "Menyimpan..." : "Simpan silabus"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
