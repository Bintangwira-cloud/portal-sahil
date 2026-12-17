"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  X,
  Save,
  RotateCcw,
  BookOpen,
  UserCheck,
  Award,
  AlertTriangle,
  Plus,
  Trash2,
  Loader2,
  ScrollText,
  RefreshCw,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { getTodayRapotDatePlace, resolveRapotDatePlace } from "@/lib/utils/date";
import {
  DiniyahReportOverride,
  DiniyahReportGradeOverride,
  DiniyahTahfidzRow,
  DiniyahReportPrintMeta,
  RapotAttendanceOverride,
} from "@/types";
import {
  getDiniyahPredicate,
  getSubjectListForCategory,
  isMapelUmum,
  parseSubjectAndBook,
} from "@/lib/constants";
import {
  calculateAttendancePercentage,
  clampScore,
  getDiniyahCanonicalSubjectKey,
  isMtiReportStudent,
  isTahfidzOrMutunSubject,
} from "@/lib/utils/rapot";
import {
  saveDiniyahReportOverrideAction,
  resetDiniyahReportOverrideAction,
} from "@/app/actions/rapot-actions";

export interface DiniyahReportEditorInitialData {
  student: {
    id: string;
    name: string;
    username: string;
    className: string;
    category: string;
  };
  hasManualOverride: boolean;
  attStats: {
    hadir: number;
    terlambat: number;
    sakit: number;
    izin: number;
    alpa: number;
  };
  grades: DiniyahReportGradeOverride[];
  autoGrades?: DiniyahReportGradeOverride[];
  tahfidzQuranRows: DiniyahTahfidzRow[];
  tahfidzMutunRows: DiniyahTahfidzRow[];
  printMeta: DiniyahReportPrintMeta;
  existingOverride?: DiniyahReportOverride | null;
}

interface DiniyahReportEditorModalProps {
  isOpen: boolean;
  data: DiniyahReportEditorInitialData | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function DiniyahReportEditorModal({
  isOpen,
  data,
  onClose,
  onSaved,
}: DiniyahReportEditorModalProps) {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<"grades" | "tahfidz" | "meta">("grades");
  const [grades, setGrades] = useState<DiniyahReportGradeOverride[]>([]);
  const [hiddenSubjectKeys, setHiddenSubjectKeys] = useState<string[]>([]);
  const [newSubjectChoice, setNewSubjectChoice] = useState<string>("");
  const [customLessonName, setCustomLessonName] = useState<string>("");
  const [customBookName, setCustomBookName] = useState<string>("");
  const [tahfidzQuranRows, setTahfidzQuranRows] = useState<DiniyahTahfidzRow[]>([]);
  const [tahfidzMutunRows, setTahfidzMutunRows] = useState<DiniyahTahfidzRow[]>([]);
  const [attendanceOverride, setAttendanceOverride] = useState<RapotAttendanceOverride>({
    enabled: false,
    hadir: 0,
    terlambat: 0,
    sakit: 0,
    izin: 0,
    alpa: 0,
  });
  const [printMeta, setPrintMeta] = useState<DiniyahReportPrintMeta>({
    program: "Non Reguler",
    semester: "Semester 6",
    angkatan: "Angkatan 1",
    academicYear: "2025/2026",
    datePlace: getTodayRapotDatePlace(),
    pembinaName: "Ustadz Abu Utsman Arifin",
    mudirName: "Ustadz Ryan R Hakim, S.pd",
    adabStatus: "Baik",
    kedisiplinanStatus: "Baik",
  });

  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);

  const reportError = (msg: string) => {
    setErrorMsg(msg);
    toast.error(msg);
    bodyScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!isOpen || !data) return;
    setErrorMsg(null);
    setActiveTab("grades");
    setNewSubjectChoice("");
    setCustomLessonName("");
    setCustomBookName("");

    setGrades(
      data.grades.map((g) => ({
        subjectKey: g.subjectKey,
        lessonName: g.lessonName,
        bookName: g.bookName,
        tugasAvg: g.tugasAvg ?? 0,
        ujianAvg: g.ujianAvg ?? 0,
        ...(typeof g.kehadiranScore === "number" ? { kehadiranScore: g.kehadiranScore } : {}),
        ...(typeof g.adabScore === "number" ? { adabScore: g.adabScore } : {}),
        ...(Array.isArray(g.ujianScores) ? { ujianScores: g.ujianScores } : {}),
        score: g.score,
        isManualScore: g.isManualScore,
        ...(g.source ? { source: g.source } : {}),
        ...(g.gradedByName ? { gradedByName: g.gradedByName } : {}),
        ...(typeof g.gradedAt === "number" ? { gradedAt: g.gradedAt } : {}),
      }))
    );
    setHiddenSubjectKeys(data.existingOverride?.hiddenSubjectKeys || []);

    const isMti = isMtiReportStudent(data.student);
    setTahfidzQuranRows(isMti ? [] : data.tahfidzQuranRows.map((r) => ({ ...r })));
    setTahfidzMutunRows(isMti ? [] : data.tahfidzMutunRows.map((r) => ({ ...r })));

    const ovAtt = data.existingOverride?.attendanceOverride;
    setAttendanceOverride({
      enabled: Boolean(ovAtt?.enabled),
      hadir: ovAtt?.enabled ? ovAtt.hadir : data.attStats.hadir,
      terlambat: ovAtt?.enabled ? ovAtt.terlambat : data.attStats.terlambat,
      sakit: ovAtt?.enabled ? ovAtt.sakit : data.attStats.sakit,
      izin: ovAtt?.enabled ? ovAtt.izin : data.attStats.izin,
      alpa: ovAtt?.enabled ? ovAtt.alpa : data.attStats.alpa,
    });

    setPrintMeta({ ...data.printMeta });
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
      const pred = getDiniyahPredicate(liveKehadiranScore);
      return { avg: liveKehadiranScore, pred };
    }
    const gradedRows = grades.filter((g) => Number(g.score || 0) > 0);
    if (gradedRows.length === 0) {
      return { avg: 0, pred: { latin: "Belum Dinilai", arabic: "-" } };
    }
    const sum = gradedRows.reduce((acc, g) => acc + Number(g.score || 0), 0);
    const avg = Number((sum / gradedRows.length).toFixed(2));
    return { avg, pred: getDiniyahPredicate(avg) };
  }, [grades, liveKehadiranScore]);

  const isMtiStudent = Boolean(data && isMtiReportStudent(data.student));

  const subjectCatalogOptions = useMemo(() => {
    if (!data) return [];
    const cat = data.student.category || "SMA";
    return getSubjectListForCategory(cat).filter(
      (s) => !isMapelUmum(s) && s !== "Lainnya" && (!isMtiStudent || !isTahfidzOrMutunSubject(s))
    );
  }, [data, isMtiStudent]);

  const autoByCanonical = useMemo(() => {
    const map = new Map<string, DiniyahReportGradeOverride>();
    (data?.autoGrades || []).forEach((g) => {
      map.set(getDiniyahCanonicalSubjectKey(g.subjectKey || g.lessonName), g);
    });
    return map;
  }, [data]);

  if (!isOpen || !data) return null;

  const handleGradeChange = (
    idx: number,
    field: "lessonName" | "bookName" | "score" | "tugasAvg" | "ujianAvg",
    val: string
  ) => {
    setErrorMsg(null);
    setGrades((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "lessonName" || field === "bookName") {
          return { ...item, [field]: val };
        }
        const parsed = val === "" ? 0 : clampScore(Number(val));
        return { ...item, [field]: parsed, isManualScore: true, source: "admin_override" };
      })
    );
  };

  const handleResetRowToAuto = (idx: number) => {
    const target = grades[idx];
    if (!target) return;
    const live = autoByCanonical.get(
      getDiniyahCanonicalSubjectKey(target.subjectKey || target.lessonName)
    );
    if (!live) return;
    setErrorMsg(null);
    setGrades((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              tugasAvg: live.tugasAvg ?? 0,
              ujianAvg: live.ujianAvg ?? 0,
              score: live.score,
              isManualScore: false,
            }
          : item
      )
    );
  };

  const handleSyncFromLiveExams = () => {
    const autoList = data.autoGrades || [];
    if (autoList.length === 0) return;
    setErrorMsg(null);

    const hiddenSet = new Set(hiddenSubjectKeys.map((k) => getDiniyahCanonicalSubjectKey(k)));
    const seenCanonicals = new Set<string>();
    let syncedAutoCount = 0;
    let preservedManualCount = 0;
    let addedCount = 0;

    const synced = grades.map((item) => {
      const canonical = getDiniyahCanonicalSubjectKey(item.subjectKey || item.lessonName);
      seenCanonicals.add(canonical);
      if (item.isManualScore !== false) {
        preservedManualCount++;
        return item;
      }
      const live = autoByCanonical.get(canonical);
      if (!live) return item;
      syncedAutoCount++;
      return {
        ...item,
        tugasAvg: live.tugasAvg ?? 0,
        ujianAvg: live.ujianAvg ?? 0,
        score: live.score,
        isManualScore: false,
      };
    });

    autoList.forEach((live) => {
      const canonical = getDiniyahCanonicalSubjectKey(live.subjectKey || live.lessonName);
      if (!seenCanonicals.has(canonical) && !hiddenSet.has(canonical)) {
        addedCount++;
        synced.push({
          subjectKey: live.subjectKey,
          lessonName: live.lessonName,
          bookName: live.bookName,
          tugasAvg: live.tugasAvg ?? 0,
          ujianAvg: live.ujianAvg ?? 0,
          score: live.score,
          isManualScore: false,
        });
      }
    });

    synced.sort((a, b) => a.lessonName.localeCompare(b.lessonName));
    setGrades(synced);

    if (syncedAutoCount === 0 && addedCount === 0 && preservedManualCount > 0) {
      toast.info(
        `Seluruh ${preservedManualCount} mapel berstatus Manual/Guru Mapel dan tetap dipertahankan. Gunakan tombol "Reset Auto" pada baris tertentu jika ingin mengembalikannya ke nilai sistem.`
      );
      return;
    }

    const parts: string[] = [];
    if (syncedAutoCount > 0) parts.push(`${syncedAutoCount} mapel Auto diperbarui`);
    if (addedCount > 0) parts.push(`${addedCount} mapel baru ditambahkan`);
    if (preservedManualCount > 0) parts.push(`${preservedManualCount} nilai Manual tetap aman`);

    toast.success(
      parts.length > 0
        ? `Sinkronisasi selesai: ${parts.join(", ")}.`
        : "Nilai sudah sesuai dengan data ujian & tugas terbaru."
    );
  };

  const handleAddSubject = () => {
    const isCustom = newSubjectChoice === "__custom__";
    const raw = newSubjectChoice.trim();

    if (!raw) {
      reportError("Pilih mata pelajaran terlebih dahulu sebelum menambahkan.");
      return;
    }

    let subjectKey = raw;
    let lessonName = raw;
    let bookName = "-";

    if (isCustom) {
      lessonName = customLessonName.trim();
      bookName = customBookName.trim() || "-";
      if (!lessonName) {
        reportError("Ketik nama pelajaran baru terlebih dahulu.");
        return;
      }
      subjectKey = bookName !== "-" ? `${lessonName} - ${bookName}` : lessonName;
    } else {
      const parsed = parseSubjectAndBook(raw);
      lessonName = parsed.lessonName;
      bookName = parsed.bookName;
    }

    const exists = grades.some(
      (g) =>
        g.subjectKey.toLowerCase() === subjectKey.toLowerCase() ||
        (g.lessonName.toLowerCase() === lessonName.toLowerCase() &&
          g.bookName.toLowerCase() === bookName.toLowerCase())
    );
    if (exists) {
      reportError(`Mata pelajaran "${lessonName}" sudah ada di daftar nilai santri ini.`);
      return;
    }

    const addedCanonical = getDiniyahCanonicalSubjectKey(subjectKey || lessonName);
    setHiddenSubjectKeys((prev) =>
      prev.filter((k) => getDiniyahCanonicalSubjectKey(k) !== addedCanonical)
    );

    setGrades((prev) => [
      ...prev,
      {
        subjectKey,
        lessonName,
        bookName,
        tugasAvg: 85,
        ujianAvg: 85,
        score: 85,
        isManualScore: true,
      },
    ]);
    setNewSubjectChoice("");
    setCustomLessonName("");
    setCustomBookName("");
    setErrorMsg(null);
  };

  const handleRemoveSubject = (idx: number) => {
    const removed = grades[idx];
    if (removed) {
      const canonical = getDiniyahCanonicalSubjectKey(removed.subjectKey || removed.lessonName);
      setHiddenSubjectKeys((prev) =>
        Array.from(new Set([...prev.map((k) => getDiniyahCanonicalSubjectKey(k)), canonical]))
      );
    }
    setGrades((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateTahfidzRow = (
    target: "quran" | "mutun",
    idx: number,
    field: keyof DiniyahTahfidzRow,
    val: string
  ) => {
    const updater = (prev: DiniyahTahfidzRow[]) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [field]: val };
        if (field === "score") {
          const num = Number(val);
          if (val.trim() !== "" && Number.isFinite(num) && num >= 0 && num <= 100) {
            next.predicate = getDiniyahPredicate(num).latin;
          }
        }
        return next;
      });
    if (target === "quran") setTahfidzQuranRows(updater);
    else setTahfidzMutunRows(updater);
  };

  const addTahfidzRow = (target: "quran" | "mutun") => {
    const blank: DiniyahTahfidzRow = {
      desc: target === "quran" ? "Capaian Tahfidz Al-Qur'an" : "Matan Ilmiah Pilihan",
      score: "85",
      predicate: "Jayyid Jiddan",
    };
    if (target === "quran") setTahfidzQuranRows((p) => [...p, blank]);
    else setTahfidzMutunRows((p) => [...p, blank]);
  };

  const removeTahfidzRow = (target: "quran" | "mutun", idx: number) => {
    if (target === "quran") setTahfidzQuranRows((p) => p.filter((_, i) => i !== idx));
    else setTahfidzMutunRows((p) => p.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (grades.some((g) => !g.lessonName.trim() || !g.bookName.trim())) {
      reportError("Pastikan semua Nama Pelajaran dan Nama Kitab terisi dengan lengkap.");
      return;
    }

    setSaving(true);
    try {
      const res = await saveDiniyahReportOverrideAction({
        studentId: data.student.id,
        studentName: data.student.name,
        className: data.student.className,
        grades: grades.map((g) => ({
          subjectKey: g.subjectKey.trim() || g.lessonName.trim(),
          lessonName: g.lessonName.trim(),
          bookName: g.bookName.trim(),
          tugasAvg: clampScore(g.tugasAvg ?? 0),
          ujianAvg: clampScore(g.ujianAvg ?? 0),
          ...(typeof g.kehadiranScore === "number" ? { kehadiranScore: clampScore(g.kehadiranScore) } : {}),
          ...(typeof g.adabScore === "number" ? { adabScore: clampScore(g.adabScore) } : {}),
          ...(Array.isArray(g.ujianScores) ? { ujianScores: g.ujianScores } : {}),
          score: Math.max(0, Math.min(100, Number(g.score) || 0)),
          ...(typeof g.isManualScore === "boolean" ? { isManualScore: g.isManualScore } : {}),
          ...(g.source ? { source: g.source } : {}),
          ...(g.gradedByName ? { gradedByName: g.gradedByName } : {}),
          ...(typeof g.gradedAt === "number" ? { gradedAt: g.gradedAt } : {}),
        })),
        hiddenSubjectKeys,
        attendanceOverride: {
          enabled: attendanceOverride.enabled,
          hadir: Math.max(0, Math.round(attendanceOverride.hadir)),
          terlambat: Math.max(0, Math.round(attendanceOverride.terlambat)),
          sakit: Math.max(0, Math.round(attendanceOverride.sakit)),
          izin: Math.max(0, Math.round(attendanceOverride.izin)),
          alpa: Math.max(0, Math.round(attendanceOverride.alpa)),
        },
        tahfidzQuranRows: isMtiStudent ? [] : tahfidzQuranRows.filter((r) => r.desc.trim()),
        tahfidzMutunRows: isMtiStudent ? [] : tahfidzMutunRows.filter((r) => r.desc.trim()),
        printMeta,
      });

      if (!res.success) {
        reportError(res.error || "Gagal menyimpan perubahan Buku Rapot Diniyyah.");
        return;
      }

      toast.success(res.message || "Perubahan rapot Diniyyah berhasil disimpan.");
      onSaved();
      onClose();
    } catch (err: unknown) {
      reportError(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan saat menyimpan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (
      !confirm(
        `Kembalikan Buku Rapot Diniyyah ${data.student.name} ke perhitungan otomatis sistem? Semua edit manual santri ini akan dihapus.`
      )
    ) {
      return;
    }

    setErrorMsg(null);
    setResetting(true);
    try {
      const res = await resetDiniyahReportOverrideAction(data.student.id);
      if (!res.success) {
        reportError(res.error || "Gagal mereset nilai rapot.");
        return;
      }
      toast.success(res.message || "Nilai rapot dikembalikan ke hitungan sistem.");
      onSaved();
      onClose();
    } catch (err: unknown) {
      reportError(err instanceof Error ? err.message : "Gagal mereset data rapot.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !resetting) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-m3-background/70 backdrop-blur-md p-2 sm:p-4 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="diniyah-editor-title"
    >
      <div className="bg-m3-surface w-full max-w-5xl max-h-[94vh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-m3-surfaceLow text-m3-onSurface px-5 py-4 sm:px-6 flex items-start sm:items-center justify-between gap-4 border-b border-m3-outline">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="diniyah-editor-title" className="text-base sm:text-lg font-bold text-m3-onSurface truncate">
                Edit Buku Rapot Diniyyah: {data.student.name}
              </h2>
              {data.hasManualOverride && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  Diedit Manual
                </span>
              )}
            </div>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              {data.student.className} | NIS: {data.student.username}
            </p>
            <p className="text-[11px] text-m3-onSurfaceVariant mt-1">
              {isMtiStudent
                ? "Alur: 1. Edit Nilai Kitab \u2192 2. Kehadiran, Adab & Pengesahan \u2192 Simpan."
                : "Alur: 1. Edit Nilai Kitab \u2192 2. Lengkapi Tahfidz & Mutun \u2192 3. Kehadiran & Pengesahan \u2192 Simpan."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving || resetting}
            aria-label="Tutup modal edit rapot Diniyyah"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs + Live Score Summary */}
        <div className="px-5 py-3 bg-m3-surfaceLow border-b border-m3-outline flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("grades")}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer ${
                activeTab === "grades"
                  ? "bg-mti-navy text-white"
                  : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Nilai Kitab ({grades.length})</span>
            </button>

            {!isMtiStudent && (
              <button
                type="button"
                onClick={() => setActiveTab("tahfidz")}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer ${
                  activeTab === "tahfidz"
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
                }`}
              >
                <ScrollText className="w-4 h-4" />
                <span>Tahfidz Qur&apos;an &amp; Mutun</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab("meta")}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B] cursor-pointer ${
                activeTab === "meta"
                  ? "bg-mti-navy text-white"
                  : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-surfaceLow"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Kehadiran, Adab &amp; Pengesahan</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
            <div className="px-3 py-1.5 rounded-xl bg-m3-surface border border-m3-outline flex items-center gap-2">
              <Award className="w-4 h-4 text-[#07364B] dark:text-blue-400" />
              <span className="text-m3-onSurfaceVariant font-semibold">Total Akhir:</span>
              <span className="font-bold text-sm text-[#07364B] dark:text-white">{liveSummary.avg}</span>
              <span className="font-bold text-[#006B36] dark:text-emerald-400">
                ({liveSummary.pred.latin})
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-m3-surface border border-m3-outline flex items-center gap-1.5">
              <span className="text-m3-onSurfaceVariant font-semibold">Kehadiran:</span>
              <span className="font-bold text-[#006B36] dark:text-emerald-400">{liveKehadiranScore}%</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div ref={bodyScrollRef} className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden space-y-5 flex-1 min-w-0">
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-[#FFDAD6] dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-[#410002] dark:text-rose-200 text-xs font-bold flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {activeTab === "grades" && (
              <div className="space-y-4 min-w-0 w-full">
                {/* Add New Subject Row Bar */}
                <div className="p-3.5 rounded-2xl bg-m3-surfaceLow border border-m3-outline space-y-2.5 min-w-0 w-full overflow-hidden">
                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] items-stretch sm:items-center gap-2.5 w-full min-w-0">
                    <select
                      value={newSubjectChoice}
                      onChange={(e) => setNewSubjectChoice(e.target.value)}
                      aria-label="Pilih mata pelajaran diniyyah untuk ditambahkan"
                      className="w-full min-w-0 max-w-full truncate min-h-[44px] px-3 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary"
                    >
                      <option value="">Pilih Mata Pelajaran Diniyyah untuk ditambahkan...</option>
                      {subjectCatalogOptions.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                      <option value="__custom__">Ketik Nama Mapel / Kitab Baru Secara Manual...</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddSubject}
                      className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-m3-primary hover:opacity-95 text-m3-onPrimary flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary transition-opacity motion-reduce:transition-none cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Mapel / Kitab</span>
                    </button>
                  </div>

                  {newSubjectChoice === "__custom__" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <input
                        type="text"
                        value={customLessonName}
                        onChange={(e) => setCustomLessonName(e.target.value)}
                        placeholder="Nama Pelajaran baru (misal: Tajwid Praktis)"
                        aria-label="Nama pelajaran baru manual"
                        className="w-full min-h-[44px] px-3 py-2 text-xs font-semibold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                      />
                      <input
                        type="text"
                        value={customBookName}
                        onChange={(e) => setCustomBookName(e.target.value)}
                        placeholder="Nama Kitab (misal: Tuhfatul Athfal)"
                        aria-label="Nama kitab baru manual"
                        className="w-full min-h-[44px] px-3 py-2 text-xs bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                      />
                    </div>
                  )}

                  {data.autoGrades && data.autoGrades.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-m3-outline/60">
                      <p className="text-[11px] text-m3-onSurfaceVariant">
                        Baris bertanda <strong className="text-[#006B36] dark:text-emerald-400">Auto</strong> otomatis mengikuti nilai ujian &amp; tugas terbaru; tombol <strong>Sinkronkan Nilai Terbaru</strong> hanya memperbarui baris Auto &amp; mapel baru tanpa mengubah nilai <strong className="text-amber-700 dark:text-amber-300">Manual / Guru Mapel</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={handleSyncFromLiveExams}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer hover:opacity-90 flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Sinkronkan Nilai Terbaru</span>
                      </button>
                    </div>
                  )}
                </div>

                {grades.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-m3-outline space-y-2">
                    <p className="text-sm font-bold text-[#172B3A] dark:text-white">
                      Belum ada daftar pelajaran diniyyah untuk santri ini.
                    </p>
                    <p className="text-xs text-m3-onSurfaceVariant">
                      Pilih mata pelajaran dari daftar di atas lalu klik Tambah Mapel / Kitab.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden md:block rounded-2xl border border-m3-outline overflow-hidden">
                      <table className="w-full table-fixed text-xs text-left border-collapse">
                        <thead className="bg-m3-surfaceLow text-m3-onSurface font-bold border-b border-m3-outline">
                          <tr>
                            <th className="p-3 w-12 text-center">No</th>
                            <th className="p-3">Nama Pelajaran</th>
                            <th className="p-3">Nama Kitab</th>
                            <th className="p-3 text-center w-28">Nilai Rapot</th>
                            <th className="p-3 text-center w-36">Predikat</th>
                            <th className="p-3 text-center w-16">Hapus</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-m3-outline">
                          {grades.map((g, idx) => {
                            const scoreVal = Number(g.score || 0);
                            const isGraded = scoreVal > 0;
                            const pred = isGraded
                              ? getDiniyahPredicate(scoreVal)
                              : { latin: "Belum Dinilai", arabic: "-" };
                            return (
                              <tr key={`${g.subjectKey}_${idx}`} className="hover:bg-m3-surfaceLow/60">
                                <td className="p-3 text-center font-bold text-m3-onSurfaceVariant">
                                  {idx + 1}
                                </td>
                                <td className="p-2">
                                  <input
                                    type="text"
                                    aria-label={`Nama pelajaran baris ${idx + 1}`}
                                    value={g.lessonName}
                                    onChange={(e) => handleGradeChange(idx, "lessonName", e.target.value)}
                                    className="w-full min-h-[44px] px-3 font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                  />
                                </td>
                                <td className="p-2">
                                  <input
                                    type="text"
                                    aria-label={`Nama kitab baris ${idx + 1}`}
                                    value={g.bookName}
                                    onChange={(e) => handleGradeChange(idx, "bookName", e.target.value)}
                                    className="w-full min-h-[44px] px-3 bg-m3-surface border border-m3-outline rounded-xl text-m3-onSurface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                  />
                                </td>
                                <td className="p-2 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.01"
                                    aria-label={`Nilai ${g.lessonName}`}
                                    value={g.score}
                                    onChange={(e) => handleGradeChange(idx, "score", e.target.value)}
                                    className="w-24 min-h-[44px] px-2 text-center font-bold tabular-nums bg-[#D8EAF2]/40 dark:bg-blue-950/40 border border-[#07364B]/40 dark:border-blue-700 rounded-xl text-[#07364B] dark:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07364B]"
                                  />
                                  {(() => {
                                    const hasLiveMatch = autoByCanonical.has(
                                      getDiniyahCanonicalSubjectKey(g.subjectKey || g.lessonName)
                                    );
                                    const isAuto = g.isManualScore === false;
                                    return (
                                      <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px]">
                                        <span
                                          className={
                                            isAuto
                                              ? "font-semibold text-[#006B36] dark:text-emerald-400"
                                              : "font-semibold text-amber-700 dark:text-amber-300"
                                          }
                                        >
                                          {isAuto ? "Auto" : g.source === "guru_mapel" ? "Guru Mapel" : "Manual"}
                                        </span>
                                        {!isAuto && hasLiveMatch && (
                                          <button
                                            type="button"
                                            onClick={() => handleResetRowToAuto(idx)}
                                            className="underline text-m3-primary hover:opacity-80 cursor-pointer"
                                          >
                                            Reset Auto
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </td>
                                <td className="p-3 text-center">
                                  <span
                                    className={
                                      isGraded
                                        ? "font-bold text-[#006B36] dark:text-emerald-400 block"
                                        : "font-semibold text-m3-onSurfaceVariant block"
                                    }
                                  >
                                    {pred.latin}
                                  </span>
                                  {isGraded && (
                                    <span className="text-[11px] font-arabic text-m3-onSurfaceVariant" dir="rtl">
                                      {pred.arabic}
                                    </span>
                                  )}
                                </td>
                                <td className="p-2 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSubject(idx)}
                                    aria-label={`Hapus ${g.lessonName}`}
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
                      {grades.map((g, idx) => {
                        const scoreVal = Number(g.score || 0);
                        const isGraded = scoreVal > 0;
                        const pred = isGraded
                          ? getDiniyahPredicate(scoreVal)
                          : { latin: "Belum Dinilai", arabic: "-" };
                        return (
                          <div
                            key={`${g.subjectKey}_${idx}`}
                            className="p-4 rounded-2xl border border-m3-outline bg-m3-surface/50 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-m3-onSurfaceVariant">
                                Mapel #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveSubject(idx)}
                                aria-label={`Hapus ${g.lessonName}`}
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1">
                                Nama Pelajaran
                              </label>
                              <input
                                type="text"
                                value={g.lessonName}
                                onChange={(e) => handleGradeChange(idx, "lessonName", e.target.value)}
                                className="w-full min-h-[44px] px-3 text-xs font-bold bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1">
                                Nama Kitab
                              </label>
                              <input
                                type="text"
                                value={g.bookName}
                                onChange={(e) => handleGradeChange(idx, "bookName", e.target.value)}
                                className="w-full min-h-[44px] px-3 text-xs bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface"
                              />
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <div className="w-28">
                                <label className="block text-[11px] font-bold text-[#07364B] dark:text-blue-300 mb-1">
                                  Nilai
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.01"
                                  value={g.score}
                                  onChange={(e) => handleGradeChange(idx, "score", e.target.value)}
                                  className="w-full min-h-[44px] px-2 text-center font-bold tabular-nums bg-[#D8EAF2]/50 dark:bg-blue-950/50 border border-[#07364B]/40 dark:border-blue-700 rounded-xl text-[#07364B] dark:text-blue-200"
                                />
                                {(() => {
                                  const hasLiveMatch = autoByCanonical.has(
                                    getDiniyahCanonicalSubjectKey(g.subjectKey || g.lessonName)
                                  );
                                  const isAuto = g.isManualScore === false;
                                  return (
                                    <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px]">
                                      <span
                                        className={
                                          isAuto
                                            ? "font-semibold text-[#006B36] dark:text-emerald-400"
                                            : "font-semibold text-amber-700 dark:text-amber-300"
                                        }
                                      >
                                        {isAuto ? "Auto" : g.source === "guru_mapel" ? "Guru Mapel" : "Manual"}
                                      </span>
                                      {!isAuto && hasLiveMatch && (
                                        <button
                                          type="button"
                                          onClick={() => handleResetRowToAuto(idx)}
                                          className="underline text-m3-primary hover:opacity-80 cursor-pointer"
                                        >
                                          Reset Auto
                                        </button>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>
                              <div className="text-right">
                                <span
                                  className={
                                    isGraded
                                      ? "text-xs font-bold text-[#006B36] dark:text-emerald-400 block"
                                      : "text-xs font-semibold text-m3-onSurfaceVariant block"
                                  }
                                >
                                  {pred.latin}
                                </span>
                                {isGraded && (
                                  <span className="text-xs font-arabic text-m3-onSurfaceVariant" dir="rtl">
                                    {pred.arabic}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {!isMtiStudent && activeTab === "tahfidz" && (
              <div className="space-y-6">
                {/* Tahfidzul Quran */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-[#FBFAF7] dark:bg-slate-900/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#172B3A] dark:text-white">
                      Laporan Perkembangan Tahfidzul Qur&apos;an
                    </h3>
                    <button
                      type="button"
                      onClick={() => addTahfidzRow("quran")}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold bg-[#07364B] hover:bg-[#0A4A66] text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Baris Qur&apos;an</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {tahfidzQuranRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-m3-surface border border-m3-outline grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1 sm:hidden">
                            Keterangan Tahfidz
                          </label>
                          <input
                            type="text"
                            value={row.desc}
                            onChange={(e) => updateTahfidzRow("quran", idx, "desc", e.target.value)}
                            placeholder="Keterangan hafalan atau tahsin"
                            className="w-full min-h-[44px] px-3 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1 sm:hidden">
                            Nilai
                          </label>
                          <input
                            type="text"
                            value={row.score}
                            onChange={(e) => updateTahfidzRow("quran", idx, "score", e.target.value)}
                            placeholder="Nilai"
                            className="w-full min-h-[44px] px-3 text-center text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold text-m3-onSurfaceVariant mb-1 sm:hidden">
                            Predikat
                          </label>
                          <input
                            type="text"
                            value={row.predicate}
                            onChange={(e) => updateTahfidzRow("quran", idx, "predicate", e.target.value)}
                            placeholder="Predikat"
                            className="w-full min-h-[44px] px-3 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeTahfidzRow("quran", idx)}
                            aria-label={`Hapus baris tahfidz quran ${idx + 1}`}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tahfidz Mutun */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-[#FBFAF7] dark:bg-slate-900/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#172B3A] dark:text-white">
                      Laporan Perkembangan Tahfidz Mutun Tholabil Ilmi
                    </h3>
                    <button
                      type="button"
                      onClick={() => addTahfidzRow("mutun")}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold bg-[#07364B] hover:bg-[#0A4A66] text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Baris Mutun</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {tahfidzMutunRows.length === 0 ? (
                      <div className="p-4 rounded-xl bg-m3-surface border border-dashed border-m3-outline text-xs text-m3-onSurfaceVariant text-center">
                        Belum ada data setoran mutun. Jika dibiarkan kosong, bagian Tahfidz Mutun otomatis tidak ditampilkan pada rapot cetak maupun halaman siswa.
                      </div>
                    ) : (
                      tahfidzMutunRows.map((row, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-m3-surface border border-m3-outline grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                        >
                          <div className="sm:col-span-6">
                            <input
                              type="text"
                              value={row.desc}
                              onChange={(e) => updateTahfidzRow("mutun", idx, "desc", e.target.value)}
                              placeholder="Nama Matan Ilmiah"
                              className="w-full min-h-[44px] px-3 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <input
                              type="text"
                              value={row.score}
                              onChange={(e) => updateTahfidzRow("mutun", idx, "score", e.target.value)}
                              placeholder="Nilai"
                              className="w-full min-h-[44px] px-3 text-center text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <input
                              type="text"
                              value={row.predicate}
                              onChange={(e) => updateTahfidzRow("mutun", idx, "predicate", e.target.value)}
                              placeholder="Predikat"
                              className="w-full min-h-[44px] px-3 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => removeTahfidzRow("mutun", idx)}
                              aria-label={`Hapus baris mutun ${idx + 1}`}
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "meta" && (
              <div className="space-y-6">
                {/* Attendance */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-[#FBFAF7] dark:bg-slate-900/50 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#172B3A] dark:text-white">
                        Rekap Kehadiran pada Buku Rapot
                      </h3>
                      <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                        Aktifkan bila ingin menyesuaikan angka Izin, Sakit, Alpha, atau Terlambat di buku rapot santri.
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
                        { key: "terlambat", label: "Terlambat (Kali)" },
                        { key: "izin", label: "Izin (Hari)" },
                        { key: "sakit", label: "Sakit (Hari)" },
                        { key: "alpa", label: "Alpha (Hari)" },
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
                          className="w-full min-h-[44px] px-3 font-bold bg-m3-surface border border-m3-outline rounded-xl text-[#172B3A] dark:text-white disabled:opacity-50"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Adab, Kedisiplinan & Cetak */}
                <div className="p-4 sm:p-5 rounded-2xl border border-m3-outline bg-m3-surface/50 space-y-4 text-xs">
                  <h3 className="text-sm font-extrabold text-[#172B3A] dark:text-white">
                    Catatan Keadaan Santri &amp; Pengesahan Rapot
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Adab
                      </label>
                      <input
                        type="text"
                        value={printMeta.adabStatus}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, adabStatus: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Kedisiplinan
                      </label>
                      <input
                        type="text"
                        value={printMeta.kedisiplinanStatus}
                        onChange={(e) =>
                          setPrintMeta((p) => ({ ...p, kedisiplinanStatus: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Program
                      </label>
                      <input
                        type="text"
                        value={printMeta.program}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, program: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Semester
                      </label>
                      <input
                        type="text"
                        value={printMeta.semester}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, semester: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        {isMtiStudent ? "Angkatan" : "Kelas"}
                      </label>
                      <input
                        type="text"
                        value={printMeta.angkatan}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, angkatan: e.target.value }))}
                        placeholder={isMtiStudent ? "Angkatan 5" : "Kelas 1"}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Tahun Ajaran
                      </label>
                      <input
                        type="text"
                        value={printMeta.academicYear}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, academicYear: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Tempat &amp; Tanggal
                      </label>
                      <input
                        type="text"
                        value={printMeta.datePlace}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, datePlace: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        Nama Pembina
                      </label>
                      <input
                        type="text"
                        value={printMeta.pembinaName}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, pembinaName: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-m3-onSurface mb-1.5">
                        {isMtiStudent ? "Nama Direktur MTI" : "Nama Mudir"}
                      </label>
                      <input
                        type="text"
                        value={printMeta.mudirName}
                        onChange={(e) => setPrintMeta((p) => ({ ...p, mudirName: e.target.value }))}
                        className="w-full min-h-[44px] px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[#172B3A] dark:text-white"
                      />
                    </div>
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
