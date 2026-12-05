"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchMtiClassAttendanceAction,
  MtiTriangulatedStudent,
} from "@/app/actions/mti-attendance-actions";
import {
  getTriangulationBadgeMeta,
  isMtiOrMarwahClass,
  OfflineAttendanceStatus,
  resolveMtiAttendanceRecord,
} from "@/lib/utils/mti-attendance";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from "lucide-react";

export interface MtiJournalDraftRecord {
  studentId: string;
  studentName: string;
  offlineStatus: "hadir_kelas" | "izin" | "sakit" | "alpa";
  note?: string;
}

interface MtiJournalAttendanceSectionProps {
  className: string;
  date: string;
  onRecordsChange: (records: MtiJournalDraftRecord[]) => void;
  onPresentCountChange?: (presentCount: number) => void;
}

type DraftMap = Record<
  string,
  {
    offlineStatus: OfflineAttendanceStatus;
    note: string;
  }
>;

const STATUS_BUTTONS: Array<{
  value: "hadir_kelas" | "izin" | "sakit" | "alpa";
  label: string;
  activeClass: string;
}> = [
  {
    value: "hadir_kelas",
    label: "Hadir",
    activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-xs",
  },
  {
    value: "izin",
    label: "Izin",
    activeClass: "bg-sky-600 text-white border-sky-600 shadow-xs",
  },
  {
    value: "sakit",
    label: "Sakit",
    activeClass: "bg-amber-500 text-white border-amber-500 shadow-xs",
  },
  {
    value: "alpa",
    label: "Alpa",
    activeClass: "bg-rose-600 text-white border-rose-600 shadow-xs",
  },
];

export default function MtiJournalAttendanceSection({
  className,
  date,
  onRecordsChange,
  onPresentCountChange,
}: MtiJournalAttendanceSectionProps) {
  const isMti = isMtiOrMarwahClass(className);
  const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(date || "");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [students, setStudents] = useState<MtiTriangulatedStudent[]>([]);
  const [canEditSchedule, setCanEditSchedule] = useState(true);
  const [drafts, setDrafts] = useState<DraftMap>({});
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  const onRecordsChangeRef = useRef(onRecordsChange);
  const onPresentCountChangeRef = useRef(onPresentCountChange);
  onRecordsChangeRef.current = onRecordsChange;
  onPresentCountChangeRef.current = onPresentCountChange;

  useEffect(() => {
    if (!isMti || !isValidDate) {
      setStudents([]);
      setDrafts({});
      setErrorMsg(null);
      onRecordsChangeRef.current([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setHasInteracted(false);

    fetchMtiClassAttendanceAction({ className, date })
      .then((res) => {
        if (cancelled) return;
        if (!res.success || !res.data) {
          setErrorMsg(res.error || "Gagal memuat daftar santri MTI.");
          setStudents([]);
          setDrafts({});
          onRecordsChangeRef.current([]);
          return;
        }

        const list = res.data.students || [];
        setStudents(list);
        setCanEditSchedule(res.data.canEdit);

        const initialDrafts: DraftMap = {};
        list.forEach((s) => {
          initialDrafts[s.id] = {
            offlineStatus: s.offlineStatus || "belum",
            note: s.offlineNote || "",
          };
        });
        setDrafts(initialDrafts);

        const initialRecords: MtiJournalDraftRecord[] = list
          .filter((s) => s.offlineStatus && s.offlineStatus !== "belum")
          .map((s) => ({
            studentId: s.id,
            studentName: s.name,
            offlineStatus: s.offlineStatus as "hadir_kelas" | "izin" | "sakit" | "alpa",
            note: s.offlineNote || "",
          }));

        onRecordsChangeRef.current(initialRecords);
        if (initialRecords.length > 0 && onPresentCountChangeRef.current) {
          const presentCount = initialRecords.filter((r) => r.offlineStatus === "hadir_kelas").length;
          onPresentCountChangeRef.current(presentCount);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[MtiJournalAttendanceSection] Load error:", err);
        setErrorMsg("Terjadi kesalahan saat memuat daftar santri MTI.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isMti, isValidDate, className, date, reloadNonce]);

  const emitUpdates = (nextDrafts: DraftMap) => {
    const records: MtiJournalDraftRecord[] = [];
    let hadirCount = 0;

    students.forEach((s) => {
      const entry = nextDrafts[s.id];
      const st = entry?.offlineStatus || "belum";
      if (st !== "belum") {
        records.push({
          studentId: s.id,
          studentName: s.name,
          offlineStatus: st,
          note: entry?.note || "",
        });
        if (st === "hadir_kelas") hadirCount += 1;
      }
    });

    onRecordsChangeRef.current(records);
    if (onPresentCountChangeRef.current) {
      onPresentCountChangeRef.current(hadirCount);
    }
  };

  const handleSetStudentStatus = (
    studentId: string,
    nextStatus: "hadir_kelas" | "izin" | "sakit" | "alpa"
  ) => {
    setHasInteracted(true);
    setDrafts((prev) => {
      const current = prev[studentId] || { offlineStatus: "belum", note: "" };
      // Toggle kembali ke belum hanya jika diklik ulang status yang sama saat masih baru
      const resolvedStatus =
        current.offlineStatus === nextStatus ? "belum" : nextStatus;
      const next: DraftMap = {
        ...prev,
        [studentId]: {
          ...current,
          offlineStatus: resolvedStatus,
        },
      };
      emitUpdates(next);
      return next;
    });
  };

  const handleSetStudentNote = (studentId: string, note: string) => {
    setHasInteracted(true);
    setDrafts((prev) => {
      const current = prev[studentId] || { offlineStatus: "belum", note: "" };
      const next: DraftMap = {
        ...prev,
        [studentId]: {
          ...current,
          note,
        },
      };
      emitUpdates(next);
      return next;
    });
  };

  const handleMarkAllPresent = () => {
    setHasInteracted(true);
    setDrafts((prev) => {
      const next: DraftMap = { ...prev };
      students.forEach((s) => {
        const cur = next[s.id] || { offlineStatus: "belum", note: "" };
        next[s.id] = { ...cur, offlineStatus: "hadir_kelas" };
      });
      emitUpdates(next);
      return next;
    });
  };

  const handleMarkRemainingAlpa = () => {
    setHasInteracted(true);
    setDrafts((prev) => {
      const next: DraftMap = { ...prev };
      students.forEach((s) => {
        const cur = next[s.id] || { offlineStatus: "belum", note: "" };
        if (cur.offlineStatus === "belum") {
          next[s.id] = { ...cur, offlineStatus: "alpa" };
        }
      });
      emitUpdates(next);
      return next;
    });
  };

  const summary = useMemo(() => {
    let hadirKelas = 0;
    let izin = 0;
    let sakit = 0;
    let alpa = 0;
    let belum = 0;
    let selfAttended = 0;

    students.forEach((s) => {
      const st = drafts[s.id]?.offlineStatus || "belum";
      if (st === "hadir_kelas") hadirKelas += 1;
      else if (st === "izin") izin += 1;
      else if (st === "sakit") sakit += 1;
      else if (st === "alpa") alpa += 1;
      else belum += 1;

      if (s.selfStatus !== "belum") selfAttended += 1;
    });

    return { hadirKelas, izin, sakit, alpa, belum, selfAttended, total: students.length };
  }, [students, drafts]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.username || "").toLowerCase().includes(q)
    );
  }, [students, searchTerm]);

  if (!isMti || !isValidDate) return null;

  return (
    <div className="p-3.5 bg-m3-secondaryContainer/25 rounded-2xl border border-m3-outline space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-m3-secondary text-white flex items-center justify-center shrink-0 mt-0.5 shadow-m3-1">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-m3-onSurface">
                Absensi Fisik Santri MTI di Kelas
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40">
                Triangulasi Real
              </span>
            </div>
            <p className="text-xs text-m3-onSurfaceVariant leading-snug mt-0.5">
              Tandai santri yang benar-benar hadir tatap muka di kelas ({className}). Otomatis tersimpan saat Anda menekan{" "}
              <strong className="text-m3-secondary">Simpan Jurnal</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="Muat ulang daftar & status mandiri santri"
            className="p-1.5 rounded-lg text-m3-secondary hover:bg-m3-surfaceContainer transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="px-2 py-1 rounded-lg bg-m3-surface border border-m3-outline text-xs font-semibold text-m3-secondary flex items-center gap-1 cursor-pointer tabular-nums"
          >
            <span>{isExpanded ? "Ringkas" : `Buka (${summary.total})`}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Stat Pills */}
      {!loading && !errorMsg && students.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold tabular-nums">
          <span className="px-2 py-0.5 rounded-full bg-m3-surface border border-m3-outline text-m3-onSurface">
            Total: {summary.total}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
            Hadir Kelas: {summary.hadirKelas}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
            Izin: {summary.izin}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
            Sakit: {summary.sakit}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-m3-errorContainer text-m3-onErrorContainer">
            Alpa: {summary.alpa}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
            Absen Mandiri/Rekaman: {summary.selfAttended}
          </span>
        </div>
      )}

      {!canEditSchedule && !loading && (
        <div className="flex items-start gap-2 p-2 rounded-xl bg-m3-tertiaryContainer/60 border border-m3-outline text-xs text-m3-onTertiaryContainer tabular-nums">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Mode Guru Pengganti (Badal / Susulan): Antum tidak tercatat di jadwal rutin kelas{" "}
            <strong>{className}</strong> pada tanggal {date}, namun absensi tetap tersimpan bersama Jurnal KBM ini.
          </span>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-5 text-xs font-semibold text-m3-secondary">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Memuat daftar santri &amp; status absensi mandiri...</span>
        </div>
      )}

      {errorMsg && !loading && (
        <div className="p-2.5 rounded-xl bg-m3-errorContainer border border-m3-outline text-xs text-m3-onErrorContainer font-semibold">
          {errorMsg}
        </div>
      )}

      {!loading && !errorMsg && students.length === 0 && (
        <div className="p-3 rounded-xl bg-m3-surface border border-m3-outline text-xs text-m3-onSurfaceVariant flex items-center gap-2">
          <Users className="w-4 h-4 text-m3-secondary shrink-0" />
          <span>Belum ada santri terdaftar di kelas {className}.</span>
        </div>
      )}

      {isExpanded && !loading && !errorMsg && students.length > 0 && (
        <div className="space-y-2.5">
          {/* Quick Actions & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="px-2.5 py-1.5 rounded-lg bg-m3-secondary hover:bg-m3-secondary/90 text-white text-xs font-semibold flex items-center gap-1 shadow-m3-1 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Set Semua Hadir di Kelas</span>
              </button>
              {summary.belum > 0 && (
                <button
                  type="button"
                  onClick={handleMarkRemainingAlpa}
                  className="px-2.5 py-1.5 rounded-lg bg-m3-surface hover:bg-m3-errorContainer/50 text-m3-error border border-m3-outline text-xs font-semibold transition-colors cursor-pointer tabular-nums"
                >
                  Sisa ({summary.belum}) ke Alpa Fisik
                </button>
              )}
            </div>

            {students.length > 6 && (
              <div className="relative w-full sm:w-44">
                <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari nama santri..."
                  className="w-full pl-7 pr-2.5 py-1 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-secondary"
                />
              </div>
            )}
          </div>

          {/* Student Checklist */}
          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
            {filteredStudents.map((student, idx) => {
              const draft = drafts[student.id] || {
                offlineStatus: student.offlineStatus || "belum",
                note: student.offlineNote || "",
              };

              const liveResolved = resolveMtiAttendanceRecord({
                offlineStatus: draft.offlineStatus,
                selfStatus: student.selfStatus,
                offlineMarkedBy: student.offlineMarkedBy || "Guru",
              });
              const badge = getTriangulationBadgeMeta(liveResolved.triangulation);
              const showNoteInput =
                draft.offlineStatus === "izin" ||
                draft.offlineStatus === "sakit" ||
                Boolean(draft.note);

              return (
                <div
                  key={student.id}
                  className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-m3-onSurfaceVariant tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="text-xs font-semibold text-m3-onSurface truncate">
                          {student.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md border ${badge.badgeClass}`}
                        >
                          {badge.shortLabel}
                        </span>
                      </div>
                      <div className="text-xs text-m3-onSurfaceVariant mt-0.5 flex items-center gap-2 flex-wrap tabular-nums">
                        {student.selfStatus === "hadir_mandiri" && (
                          <span className="text-m3-primary font-semibold">
                            Mandiri {student.selfTime ? `(${student.selfTime})` : ""}
                          </span>
                        )}
                        {student.selfStatus === "hadir_rekaman" && (
                          <span className="text-m3-secondary font-semibold">
                            Simak Rekaman {student.selfTime ? `(${student.selfTime})` : ""}
                          </span>
                        )}
                        {student.selfStatus === "belum" && (
                          <span className="text-m3-onSurfaceVariant">
                            Belum absen mandiri/online
                          </span>
                        )}
                        {student.offlineMarkedBy && !hasInteracted && draft.offlineStatus !== "belum" && (
                          <span className="text-m3-secondary">
                            · Diabsen: {student.offlineMarkedBy}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 flex-wrap">
                      {STATUS_BUTTONS.map((btn) => {
                        const isActive = draft.offlineStatus === btn.value;
                        return (
                          <button
                            key={btn.value}
                            type="button"
                            onClick={() => handleSetStudentStatus(student.id, btn.value)}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                              isActive
                                ? btn.activeClass
                                : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:border-m3-secondary"
                            }`}
                          >
                            {btn.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {showNoteInput && (
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) => handleSetStudentNote(student.id, e.target.value)}
                      placeholder="Catatan singkat (misal: Izin urusan keluarga / Demam)..."
                      className="w-full px-2.5 py-1 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-secondary"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
