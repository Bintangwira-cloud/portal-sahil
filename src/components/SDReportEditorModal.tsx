"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Save,
  RotateCcw,
  BookOpen,
  UserCheck,
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Plus,
  Trash2,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { getTodayRapotDatePlace, resolveRapotDatePlace } from "@/lib/utils/date";
import {
  SDReportOverride,
  SDReportGradeOverride,
  SDHabituationItem,
  RapotAttendanceOverride,
  SDReportPrintMeta,
  SDPredicateScale,
} from "@/types";
import {
  DINIYAH_SD_SUBJECTS,
  UMUM_SD_SUBJECTS,
  getSDPredicate,
  calculateAttendancePercentage,
  clampScore,
  normalizeSDSubjectName,
  resolveSDHabituationRows,
  resolveSDKepsekName,
  resolveSDWaliKelasName,
} from "@/lib/utils/rapot";
import {
  saveSDReportOverrideAction,
  resetSDReportOverrideAction,
} from "@/app/actions/rapot-actions";

export interface SDReportEditorInitialData {
  student: {
    id: string;
    name: string;
    username: string;
    className: string;
  };
  academicYear: string;
  semester: 1 | 2;
  hasManualOverride: boolean;
  attStats: {
    hadir: number;
    terlambat: number;
    sakit: number;
    izin: number;
    alpa: number;
  };
  grades: Array<{
    subject: string;
    group: "A" | "B";
    tugasAvg: number;
    ujianAvg: number;
    finalScore: number;
    achievementNote: string;
  }>;
  printMeta: SDReportPrintMeta;
  existingOverride?: SDReportOverride | null;
}

interface SDReportEditorModalProps {
  isOpen: boolean;
  data: SDReportEditorInitialData | null;
  predicateScale?: SDPredicateScale | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function SDReportEditorModal({
  isOpen,
  data,
  predicateScale,
  onClose,
  onSaved,
}: SDReportEditorModalProps) {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<"grades" | "attendance">("grades");
  const [autoComputeFinal, setAutoComputeFinal] = useState<boolean>(true);
  const [grades, setGrades] = useState<SDReportGradeOverride[]>([]);
  const [habituationRows, setHabituationRows] = useState<SDHabituationItem[]>(() =>
    resolveSDHabituationRows(null)
  );
  const [newSubjectChoice, setNewSubjectChoice] = useState<string>("__custom__");
  const [newSubjectCustom, setNewSubjectCustom] = useState<string>("");
  const [newSubjectGroup, setNewSubjectGroup] = useState<"A" | "B">("A");
  const [attendanceOverride, setAttendanceOverride] = useState<RapotAttendanceOverride>({
    enabled: false,
    hadir: 0,
    terlambat: 0,
    sakit: 0,
    izin: 0,
    alpa: 0,
  });
  const [printMeta, setPrintMeta] = useState<SDReportPrintMeta>({
    datePlace: getTodayRapotDatePlace(),
    waliKelasName: "",
    kepsekName: "",
    catatanWali: "",
  });

  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !data) return;
    setErrorMsg(null);
    setActiveTab("grades");
    setAutoComputeFinal(!data.existingOverride);
    setNewSubjectChoice("__custom__");
    setNewSubjectCustom("");
    setNewSubjectGroup("A");

    setGrades(
      data.grades.map((g) => ({
        subject: normalizeSDSubjectName(g.subject),
        group: g.group,
        tugasAvg: g.tugasAvg,
        ujianAvg: g.ujianAvg,
        finalScore: g.finalScore,
        achievementNote: g.achievementNote || getSDPredicate(g.finalScore).note,
      }))
    );

    setHabituationRows(resolveSDHabituationRows(data.existingOverride?.habituationRows));

    const ovAtt = data.existingOverride?.attendanceOverride;
    setAttendanceOverride({
      enabled: Boolean(ovAtt?.enabled),
      hadir: ovAtt?.enabled ? ovAtt.hadir : data.attStats.hadir,
      terlambat: ovAtt?.enabled ? ovAtt.terlambat : data.attStats.terlambat,
      sakit: ovAtt?.enabled ? ovAtt.sakit : data.attStats.sakit,
      izin: ovAtt?.enabled ? ovAtt.izin : data.attStats.izin,
      alpa: ovAtt?.enabled ? ovAtt.alpa : data.attStats.alpa,
    });

    setPrintMeta({
      datePlace: resolveRapotDatePlace(data.existingOverride?.printMeta?.datePlace || data.printMeta.datePlace),
      waliKelasName: resolveSDWaliKelasName(
        data.existingOverride?.printMeta?.waliKelasName || data.printMeta.waliKelasName
      ),
      kepsekName: resolveSDKepsekName(
        data.existingOverride?.printMeta?.kepsekName || data.printMeta.kepsekName
      ),
      catatanWali: data.existingOverride?.printMeta?.catatanWali || data.printMeta.catatanWali,
    });
  }, [isOpen, data]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving && !resetting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, saving, resetting, onClose]);

  const effectiveAttStats = useMemo(() => {
    if (!data) return { hadir: 0, terlambat: 0, sakit: 0, izin: 0, alpa: 0 };
    return attendanceOverride.enabled ? attendanceOverride : data.attStats;
  }, [data, attendanceOverride]);

  const liveKehadiranScore = useMemo(
    () => calculateAttendancePercentage(effectiveAttStats),
    [effectiveAttStats]
  );

  const liveSummary = useMemo(() => {
    if (grades.length === 0) {
      return { avg: 0, predicate: getSDPredicate(0, predicateScale) };
    }
    const total = grades.reduce((acc, row) => acc + clampScore(row.finalScore), 0);
    const avg = Math.round(total / grades.length);
    return { avg, predicate: getSDPredicate(avg, predicateScale) };
  }, [grades, predicateScale]);

  const presetOptions = useMemo(() => {
    const existingLower = new Set(grades.map((g) => g.subject.trim().toLowerCase()));
    const diniyah = DINIYAH_SD_SUBJECTS.filter((s) => !existingLower.has(s.toLowerCase())).map(
      (s) => ({ subject: s, group: "A" as const })
    );
    const umum = UMUM_SD_SUBJECTS.filter((s) => !existingLower.has(s.toLowerCase())).map(
      (s) => ({ subject: s, group: "B" as const })
    );
    return [...diniyah, ...umum];
  }, [grades]);

  if (!isOpen || !data) return null;

  const updateGradeRow = (
    index: number,
    field: "subject" | "group" | "tugasAvg" | "ujianAvg" | "finalScore" | "achievementNote",
    rawValue: string
  ) => {
    setErrorMsg(null);
    setGrades((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        if (field === "subject") {
          return { ...row, subject: rawValue };
        }
        if (field === "group") {
          return { ...row, group: rawValue === "B" ? "B" : "A" };
        }
        if (field === "achievementNote") {
          return { ...row, achievementNote: rawValue };
        }

        const num = rawValue === "" ? 0 : clampScore(Number(rawValue));
        const prevTemplateNote = getSDPredicate(row.finalScore, predicateScale).note;
        const wasUsingTemplate =
          !row.achievementNote || row.achievementNote.trim() === prevTemplateNote;

        const nextRow: SDReportGradeOverride = {
          ...row,
          [field]: num,
        };

        if (field === "tugasAvg" || field === "ujianAvg") {
          if (autoComputeFinal) {
            nextRow.finalScore = Math.round(
              nextRow.tugasAvg * 0.4 + nextRow.ujianAvg * 0.4 + liveKehadiranScore * 0.2
            );
          }
        }

        if (wasUsingTemplate) {
          nextRow.achievementNote = getSDPredicate(nextRow.finalScore).note;
        }

        return nextRow;
      })
    );
  };

  const handleAddSubject = () => {
    setErrorMsg(null);
    const isCustom = newSubjectChoice === "__custom__" || !newSubjectChoice;
    const rawName = isCustom ? newSubjectCustom.trim() : newSubjectChoice.trim();
    if (!rawName) {
      setErrorMsg("Isi atau pilih nama mata pelajaran terlebih dahulu.");
      return;
    }

    const exists = grades.some(
      (g) => g.subject.trim().toLowerCase() === rawName.toLowerCase()
    );
    if (exists) {
      setErrorMsg(`Mata pelajaran "${rawName}" sudah ada di daftar nilai siswa ini.`);
      return;
    }

    const baseScore = Math.round(85 * 0.4 + 85 * 0.4 + liveKehadiranScore * 0.2);
    setGrades((prev) => [
      ...prev,
      {
        subject: rawName,
        group: newSubjectGroup,
        tugasAvg: 85,
        ujianAvg: 85,
        finalScore: baseScore,
        achievementNote: getSDPredicate(baseScore).note,
      },
    ]);
    setNewSubjectCustom("");
    if (!isCustom) {
      setNewSubjectChoice("__custom__");
    }
  };

  const handleRemoveSubject = (index: number) => {
    setErrorMsg(null);
    if (grades.length <= 1) {
      setErrorMsg("Minimal 1 mata pelajaran wajib tersisa di Buku Rapot SD.");
      return;
    }
    setGrades((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRecalculateAllFinals = () => {
    setGrades((prev) =>
      prev.map((row) => {
        const finalScore = Math.round(
          row.tugasAvg * 0.4 + row.ujianAvg * 0.4 + liveKehadiranScore * 0.2
        );
        const prevTemplateNote = getSDPredicate(row.finalScore, predicateScale).note;
        const shouldUpdateNote =
          !row.achievementNote || row.achievementNote.trim() === prevTemplateNote;
        return {
          ...row,
          finalScore,
          achievementNote: shouldUpdateNote
            ? getSDPredicate(finalScore).note
            : row.achievementNote,
        };
      })
    );
    toast.info("Seluruh nilai akhir dihitung ulang sesuai bobot 40% Tugas, 40% Ujian, 20% Kehadiran.");
  };

  const handleSyncDefaultNotes = () => {
    setGrades((prev) =>
      prev.map((row) => ({
        ...row,
        achievementNote: getSDPredicate(row.finalScore, predicateScale).note,
      }))
    );
    toast.info("Catatan capaian kompetensi disesuaikan otomatis mengikuti predikat nilai.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (grades.length === 0) {
      setErrorMsg("Minimal 1 mata pelajaran wajib ada di Buku Rapot SD.");
      return;
    }

    if (grades.some((g) => !g.subject.trim())) {
      setErrorMsg("Pastikan seluruh nama mata pelajaran terisi dengan lengkap.");
      return;
    }

    const seenSubjects = new Set<string>();
    for (const g of grades) {
      const normalized = g.subject.trim().toLowerCase();
      if (seenSubjects.has(normalized)) {
        setErrorMsg(`Terdapat nama mata pelajaran ganda ("${g.subject.trim()}"). Gunakan nama unik.`);
        return;
      }
      seenSubjects.add(normalized);
    }

    setSaving(true);

    try {
      const res = await saveSDReportOverrideAction({
        studentId: data.student.id,
        studentName: data.student.name,
        className: data.student.className,
        academicYear: data.academicYear,
        semester: data.semester,
        grades: grades.map((g) => ({
          subject: g.subject.trim(),
          group: g.group,
          tugasAvg: clampScore(g.tugasAvg),
          ujianAvg: clampScore(g.ujianAvg),
          finalScore: clampScore(g.finalScore),
          achievementNote: (g.achievementNote || "").trim(),
        })),
        habituationRows: habituationRows.map((h) => ({
          aspect: h.aspect.trim() || "Pembiasaan",
          rating: h.rating.trim() || "Sangat Baik",
          note: (h.note || "").trim(),
        })),
        attendanceOverride: {
          enabled: attendanceOverride.enabled,
          hadir: Math.max(0, Math.round(attendanceOverride.hadir)),
          terlambat: Math.max(0, Math.round(attendanceOverride.terlambat)),
          sakit: Math.max(0, Math.round(attendanceOverride.sakit)),
          izin: Math.max(0, Math.round(attendanceOverride.izin)),
          alpa: Math.max(0, Math.round(attendanceOverride.alpa)),
        },
        printMeta,
      });

      if (!res.success) {
        setErrorMsg(res.error || "Gagal menyimpan perubahan nilai rapot SD.");
        return;
      }

      toast.success(res.message || "Perubahan rapot SD berhasil disimpan.");
      onSaved();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan saat menyimpan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (
      !confirm(
        `Kembalikan nilai rapot ${data.student.name} (Semester ${data.semester} TA ${data.academicYear}) ke perhitungan otomatis sistem? Semua edit manual pada periode ini akan dihapus.`
      )
    ) {
      return;
    }

    setErrorMsg(null);
    setResetting(true);
    try {
      const res = await resetSDReportOverrideAction(
        data.student.id,
        data.academicYear,
        data.semester
      );
      if (!res.success) {
        setErrorMsg(res.error || "Gagal mereset nilai rapot.");
        return;
      }
      toast.success(res.message || "Nilai rapot dikembalikan ke hitungan sistem.");
      onSaved();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal mereset data rapot.");
    } finally {
      setResetting(false);
    }
  };

  const groupASubjects = grades
    .map((g, idx) => ({ ...g, idx }))
    .filter((g) => g.group === "A");
  const groupBSubjects = grades
    .map((g, idx) => ({ ...g, idx }))
    .filter((g) => g.group === "B");

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !resetting) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-m3-background/70 backdrop-blur-md p-2 sm:p-4 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sd-editor-title"
    >
      <div className="bg-m3-surface w-full max-w-5xl max-h-[94vh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-m3-surfaceLow text-m3-onSurface px-5 py-4 sm:px-6 flex items-start sm:items-center justify-between gap-4 border-b border-m3-outline">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="sd-editor-title" className="text-base sm:text-lg font-bold text-m3-onSurface truncate">
                Edit Buku Rapot SD: {data.student.name}
              </h2>
              {data.hasManualOverride && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  Diedit Manual
                </span>
              )}
            </div>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              {data.student.className} | NIS: {data.student.username} | TA {data.academicYear} (Semester {data.semester})
            </p>
            <p className="text-[11px] text-m3-onSurfaceVariant mt-1">
              Alur: 1. Edit Nilai Mapel &amp; Capaian &rarr; 2. Atur Adab, Kehadiran &amp; Catatan &rarr; Simpan Perubahan.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving || resetting}
            aria-label="Tutup modal edit rapot SD"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Summary Strip + Tabs */}
        <div className="px-5 py-3 bg-m3-surfaceLow border-b border-m3-outline flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("grades")}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400 cursor-pointer ${
                activeTab === "grades"
                  ? "bg-mti-navy text-white"
                  : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Nilai Mapel ({grades.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("attendance")}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400 cursor-pointer ${
                activeTab === "attendance"
                  ? "bg-mti-navy text-white"
                  : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Adab, Kehadiran &amp; Catatan</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-m3-surface border border-m3-outline flex items-center gap-2 tabular-nums">
              <Award className="w-4 h-4 text-[#07364B] dark:text-blue-400" />
              <span className="text-m3-onSurfaceVariant font-semibold">Rata-rata:</span>
              <span className="font-bold text-sm text-[#07364B] dark:text-white">{liveSummary.avg}</span>
              <span className="font-bold text-[#006B36] dark:text-emerald-400">
                ({liveSummary.predicate.predicate})
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-m3-surface border border-m3-outline flex items-center gap-1.5 tabular-nums">
              <span className="text-m3-onSurfaceVariant font-semibold">Kehadiran:</span>
              <span className="font-bold text-[#006B36] dark:text-emerald-400">{liveKehadiranScore}%</span>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-[#FFDAD6] dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-[#410002] dark:text-rose-200 text-xs font-bold flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {activeTab === "grades" ? (
              <div className="space-y-6">
                {/* Helper Toolbar */}
                <div className="p-3.5 rounded-2xl bg-[#FBFAF7] dark:bg-slate-900/60 border border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="flex items-center gap-2.5 text-xs font-bold text-m3-onSurface cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={autoComputeFinal}
                      onChange={(e) => setAutoComputeFinal(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#07364B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                    />
                    <span>
                      Hitung Nilai Akhir otomatis saat ubah Tugas/Ujian (40% Tugas + 40% Ujian + 20% Kehadiran)
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRecalculateAllFinals}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Hitung Ulang Semua</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSyncDefaultNotes}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Sesuaikan Deskripsi Predikat</span>
                    </button>
                  </div>
                </div>

                {/* Tambah Mapel Baru (Dari Daftar SD atau Ketik Manual) */}
                <div className="p-3.5 rounded-2xl bg-[#FBFAF7] dark:bg-slate-900/60 border border-m3-outline space-y-2.5">
                  <div className="text-xs font-bold text-m3-onSurface">
                    Tambah Mata Pelajaran ke Rapot Siswa
                  </div>
                  <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
                    <select
                      value={newSubjectChoice}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewSubjectChoice(val);
                        const match = presetOptions.find((p) => p.subject === val);
                        if (match) setNewSubjectGroup(match.group);
                      }}
                      aria-label="Pilih atau ketik mata pelajaran SD"
                      className="flex-1 min-h-[44px] px-3 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                    >
                      <option value="__custom__">Ketik Nama Mata Pelajaran Baru (Manual)...</option>
                      {presetOptions.map((opt) => (
                        <option key={opt.subject} value={opt.subject}>
                          {opt.subject} (Kelompok {opt.group})
                        </option>
                      ))}
                    </select>

                    {newSubjectChoice === "__custom__" && (
                      <input
                        type="text"
                        value={newSubjectCustom}
                        onChange={(e) => setNewSubjectCustom(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddSubject();
                          }
                        }}
                        placeholder="Nama mapel baru (misal: Komputer / Mulok)..."
                        aria-label="Ketik nama mata pelajaran baru SD"
                        className="flex-1 min-h-[44px] px-3 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                      />
                    )}

                    <select
                      value={newSubjectGroup}
                      onChange={(e) => setNewSubjectGroup(e.target.value === "B" ? "B" : "A")}
                      aria-label="Pilih kelompok mata pelajaran SD"
                      className="min-h-[44px] px-3 py-2 text-xs font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                    >
                      <option value="A">Kelompok A (Diniyyah)</option>
                      <option value="B">Kelompok B (Umum)</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleAddSubject}
                      className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-[#07364B] hover:bg-[#0A4A66] text-white flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Mapel</span>
                    </button>
                  </div>
                </div>

                {grades.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-m3-outline text-xs text-m3-onSurfaceVariant">
                    Belum ada daftar mata pelajaran untuk siswa ini. Tambahkan minimal 1 mata pelajaran di atas.
                  </div>
                ) : (
                  [
                    { title: "Kelompok A: Muatan Diniyyah dan Pembiasaan Islami", rows: groupASubjects },
                    { title: "Kelompok B: Muatan Pelajaran Umum (Kurikulum Diknas)", rows: groupBSubjects },
                  ].map((group) => (
                    <div key={group.title} className="space-y-3">
                      <h3 className="text-xs sm:text-sm font-bold text-[#172B3A] dark:text-white">
                        {group.title} ({group.rows.length})
                      </h3>

                      {group.rows.length === 0 ? (
                        <div className="p-4 rounded-2xl border border-dashed border-m3-outline text-xs text-m3-onSurfaceVariant text-center">
                          Tidak ada mapel di kelompok ini. Anda dapat menambah atau memindahkan mapel ke kelompok ini.
                        </div>
                      ) : (
                        <>
                          {/* Desktop Table */}
                          <div className="hidden md:block rounded-2xl border border-m3-outline overflow-hidden">
                            <table className="w-full text-xs text-left border-collapse">
                              <thead className="bg-[#F6F7F8] dark:bg-slate-800/80 text-m3-onSurface font-bold border-b border-m3-outline">
                                <tr>
                                  <th className="p-3 w-[23%]">Nama Mata Pelajaran</th>
                                  <th className="p-3 text-center w-20">Kelompok</th>
                                  <th className="p-3 text-center w-20">Tugas</th>
                                  <th className="p-3 text-center w-20">Ujian</th>
                                  <th className="p-3 text-center w-20">Akhir</th>
                                  <th className="p-3 w-28">Predikat</th>
                                  <th className="p-3">Catatan Capaian</th>
                                  <th className="p-3 text-center w-14">Hapus</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EDF1F4] dark:divide-slate-800">
                                {group.rows.map((row) => {
                                  const pred = getSDPredicate(row.finalScore, predicateScale);
                                  return (
                                    <tr key={row.idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                      <td className="p-2">
                                        <input
                                          type="text"
                                          aria-label={`Nama mata pelajaran baris ${row.idx + 1}`}
                                          value={row.subject}
                                          onChange={(e) => updateGradeRow(row.idx, "subject", e.target.value)}
                                          className="w-full min-h-[44px] px-2.5 py-2 font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400"
                                        />
                                      </td>
                                      <td className="p-2 text-center">
                                        <select
                                          aria-label={`Kelompok mapel ${row.subject}`}
                                          value={row.group}
                                          onChange={(e) => updateGradeRow(row.idx, "group", e.target.value)}
                                          className="w-16 min-h-[44px] px-1.5 text-center font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                        >
                                          <option value="A">A</option>
                                          <option value="B">B</option>
                                        </select>
                                      </td>
                                      <td className="p-2 text-center">
                                        <input
                                          type="number"
                                          min={0}
                                          max={100}
                                          aria-label={`Nilai tugas ${row.subject}`}
                                          value={row.tugasAvg}
                                          onChange={(e) => updateGradeRow(row.idx, "tugasAvg", e.target.value)}
                                          className="w-16 min-h-[44px] px-1.5 text-center font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400"
                                        />
                                      </td>
                                      <td className="p-2 text-center">
                                        <input
                                          type="number"
                                          min={0}
                                          max={100}
                                          aria-label={`Nilai ujian ${row.subject}`}
                                          value={row.ujianAvg}
                                          onChange={(e) => updateGradeRow(row.idx, "ujianAvg", e.target.value)}
                                          className="w-16 min-h-[44px] px-1.5 text-center font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400"
                                        />
                                      </td>
                                      <td className="p-2 text-center">
                                        <input
                                          type="number"
                                          min={0}
                                          max={100}
                                          aria-label={`Nilai akhir ${row.subject}`}
                                          value={row.finalScore}
                                          onChange={(e) => updateGradeRow(row.idx, "finalScore", e.target.value)}
                                          className="w-16 min-h-[44px] px-1.5 text-center font-bold tabular-nums bg-[#D8EAF2]/40 dark:bg-blue-950/40 border border-[#07364B]/40 dark:border-blue-700 rounded-xl text-[#07364B] dark:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400"
                                        />
                                      </td>
                                      <td className="p-2.5 font-bold text-[#006B36] dark:text-emerald-400">
                                        {pred.predicate}
                                      </td>
                                      <td className="p-2">
                                        <input
                                          type="text"
                                          aria-label={`Catatan capaian ${row.subject}`}
                                          value={row.achievementNote || ""}
                                          onChange={(e) =>
                                            updateGradeRow(row.idx, "achievementNote", e.target.value)
                                          }
                                          className="w-full min-h-[44px] px-2.5 py-2 bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] dark:focus-visible:ring-blue-400"
                                        />
                                      </td>
                                      <td className="p-2 text-center">
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveSubject(row.idx)}
                                          aria-label={`Hapus mata pelajaran ${row.subject}`}
                                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 cursor-pointer"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Mobile Cards */}
                          <div className="md:hidden space-y-3">
                            {group.rows.map((row) => {
                              const pred = getSDPredicate(row.finalScore, predicateScale);
                              return (
                                <div
                                  key={row.idx}
                                  className="p-4 rounded-2xl border border-m3-outline bg-m3-surface/50 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 space-y-1.5">
                                      <label className="block text-[11px] font-bold text-m3-onSurfaceVariant">
                                        Nama Mata Pelajaran
                                      </label>
                                      <input
                                        type="text"
                                        value={row.subject}
                                        onChange={(e) => updateGradeRow(row.idx, "subject", e.target.value)}
                                        className="w-full min-h-[44px] px-3 text-xs font-bold bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveSubject(row.idx)}
                                      aria-label={`Hapus mata pelajaran ${row.subject}`}
                                      className="min-w-[44px] min-h-[44px] mt-5 inline-flex items-center justify-center rounded-xl text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <div className="flex items-center justify-between gap-2">
                                    <select
                                      aria-label={`Kelompok mapel ${row.subject}`}
                                      value={row.group}
                                      onChange={(e) => updateGradeRow(row.idx, "group", e.target.value)}
                                      className="min-h-[44px] px-3 text-xs font-bold bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                                    >
                                      <option value="A">Kelompok A (Diniyyah)</option>
                                      <option value="B">Kelompok B (Umum)</option>
                                    </select>
                                    <span className="text-xs font-bold text-[#006B36] dark:text-emerald-400 shrink-0">
                                      {pred.predicate}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-3 gap-2">
                                    <div>
                                      <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1">
                                        Tugas
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={row.tugasAvg}
                                        onChange={(e) => updateGradeRow(row.idx, "tugasAvg", e.target.value)}
                                        className="w-full min-h-[44px] px-2 text-center font-bold bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1">
                                        Ujian
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={row.ujianAvg}
                                        onChange={(e) => updateGradeRow(row.idx, "ujianAvg", e.target.value)}
                                        className="w-full min-h-[44px] px-2 text-center font-bold bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-bold text-[#07364B] dark:text-blue-300 mb-1">
                                        Akhir
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={row.finalScore}
                                        onChange={(e) => updateGradeRow(row.idx, "finalScore", e.target.value)}
                                        className="w-full min-h-[44px] px-2 text-center font-bold tabular-nums bg-[#D8EAF2]/50 dark:bg-blue-950/50 border border-[#07364B]/40 dark:border-blue-700 rounded-xl text-[#07364B] dark:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1">
                                      Catatan Capaian
                                    </label>
                                    <input
                                      type="text"
                                      value={row.achievementNote || ""}
                                      onChange={(e) =>
                                        updateGradeRow(row.idx, "achievementNote", e.target.value)
                                      }
                                      className="w-full min-h-[44px] px-3 py-2 text-xs bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {/* C. Perkembangan Pembiasaan dan Adab */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-m3-surfaceLow space-y-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-m3-onSurface">
                      C. Perkembangan Pembiasaan dan Adab
                    </h3>
                    <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                      Penilaian 5 aspek pembiasaan harian dan adab santri di sekolah.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {habituationRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-m3-surface border border-m3-outline grid grid-cols-1 sm:grid-cols-[1fr_160px_1fr] gap-2.5 items-center"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-m3-onSurfaceVariant w-5 shrink-0 tabular-nums">
                            {idx + 1}.
                          </span>
                          <input
                            type="text"
                            value={row.aspect}
                            onChange={(e) => {
                              const val = e.target.value;
                              setHabituationRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, aspect: val } : item))
                              );
                            }}
                            className="w-full min-h-[40px] px-2.5 text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-lg text-m3-onSurface"
                          />
                        </div>

                        <select
                          value={row.rating}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHabituationRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, rating: val } : item))
                            );
                          }}
                          className="w-full min-h-[40px] px-2.5 text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-lg text-m3-onSurface"
                        >
                          <option value="Sangat Baik">Sangat Baik</option>
                          <option value="Baik">Baik</option>
                          <option value="Cukup">Cukup</option>
                          <option value="Perlu Bimbingan">Perlu Bimbingan</option>
                        </select>

                        <input
                          type="text"
                          value={row.note || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHabituationRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, note: val } : item))
                            );
                          }}
                          placeholder="Catatan singkat (opsional)..."
                          className="w-full min-h-[40px] px-2.5 text-xs bg-m3-surfaceLow border border-m3-outline rounded-lg text-m3-onSurface"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Attendance Override */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-[#FBFAF7] dark:bg-slate-900/50 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#172B3A] dark:text-white">
                        Rekap Kehadiran pada Buku Rapot SD
                      </h3>
                      <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                        Aktifkan penyesuaian manual apabila rekap presensi fisik berbeda dengan catatan otomatis sistem.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-m3-surface border border-m3-outline text-xs font-bold text-[#172B3A] dark:text-white cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={attendanceOverride.enabled}
                        onChange={(e) =>
                          setAttendanceOverride((prev) => ({
                            ...prev,
                            enabled: e.target.checked,
                            ...(!e.target.checked ? data.attStats : {}),
                          }))
                        }
                        className="w-4 h-4 rounded accent-[#07364B]"
                      />
                      <span>Ubah Kehadiran Manual</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {(
                      [
                        { key: "hadir", label: "Hadir (Hari)" },
                        { key: "terlambat", label: "Terlambat (Hari)" },
                        { key: "sakit", label: "Sakit (Hari)" },
                        { key: "izin", label: "Izin (Hari)" },
                        { key: "alpa", label: "Alpa (Hari)" },
                      ] as const
                    ).map((item) => (
                      <div key={item.key}>
                        <label className="block text-xs font-bold text-[#586979] dark:text-slate-300 mb-1">
                          {item.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={365}
                          disabled={!attendanceOverride.enabled}
                          value={
                            attendanceOverride.enabled
                              ? attendanceOverride[item.key]
                              : data.attStats[item.key]
                          }
                          onChange={(e) =>
                            setAttendanceOverride((prev) => ({
                              ...prev,
                              [item.key]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full min-h-[44px] px-3 font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Print Meta & Catatan Wali */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-m3-surface/50 space-y-4">
                  <h3 className="text-sm font-extrabold text-[#172B3A] dark:text-white">
                    Catatan Wali Kelas &amp; Pengesahan Cetak Rapot
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Tempat &amp; Tanggal Rapot
                      </label>
                      <input
                        type="text"
                        value={printMeta.datePlace}
                        onChange={(e) =>
                          setPrintMeta((prev) => ({ ...prev, datePlace: e.target.value }))
                        }
                        placeholder="Semarang, 20 Desember 2024"
                        className="w-full min-h-[44px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Nama Wali Kelas
                      </label>
                      <input
                        type="text"
                        value={printMeta.waliKelasName}
                        onChange={(e) =>
                          setPrintMeta((prev) => ({ ...prev, waliKelasName: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Nama Kepala Sekolah
                      </label>
                      <input
                        type="text"
                        value={printMeta.kepsekName}
                        onChange={(e) =>
                          setPrintMeta((prev) => ({ ...prev, kepsekName: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-m3-onSurface mb-1.5">
                      Catatan Wali Kelas &amp; Perkembangan Karakter
                    </label>
                    <textarea
                      rows={3}
                      value={printMeta.catatanWali}
                      onChange={(e) =>
                        setPrintMeta((prev) => ({ ...prev, catatanWali: e.target.value }))
                      }
                      className="w-full p-3 text-xs bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-4 bg-m3-surfaceLow border-t border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              {data.hasManualOverride && (
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving || resetting}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-[#FFDAD6] hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-[#410002] dark:text-rose-200 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 cursor-pointer disabled:opacity-50"
                >
                  {resetting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>Reset ke Nilai Sistem</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving || resetting}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || resetting}
                className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#006B36] hover:bg-emerald-800 text-white flex items-center gap-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006B36] cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan Perubahan Rapot</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
