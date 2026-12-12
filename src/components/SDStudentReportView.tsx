"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Printer,
  UserCheck,
  Award,
  Loader2,
} from "lucide-react";
import { SDReportOverride, SDPredicateScale } from "@/types";
import {
  calculateAttendancePercentage,
  getSDPredicate,
  normalizeSDSubjectName,
  resolveSDKepsekName,
  resolveSDWaliKelasName,
} from "@/lib/utils/rapot";
import { getSDPredicateScaleAction } from "@/app/actions/rapot-actions";

interface AttendanceSummaryInput {
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
}

interface SDStudentReportViewProps {
  studentName: string;
  username?: string;
  className?: string;
  reports: SDReportOverride[];
  loading: boolean;
  liveAttStats?: AttendanceSummaryInput;
}

export default function SDStudentReportView({
  studentName,
  username,
  className,
  reports,
  loading,
  liveAttStats,
}: SDStudentReportViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [predicateScale, setPredicateScale] = useState<SDPredicateScale | null>(null);

  useEffect(() => {
    getSDPredicateScaleAction().then((res) => {
      if (res.success && res.data) setPredicateScale(res.data);
    });
  }, []);

  const activeReport = reports[selectedIndex] || reports[0] || null;

  const effectiveAtt = useMemo(() => {
    if (!activeReport) {
      return (
        liveAttStats || {
          hadir: 0,
          terlambat: 0,
          sakit: 0,
          izin: 0,
          alpa: 0,
        }
      );
    }
    if (activeReport.attendanceOverride?.enabled) {
      return activeReport.attendanceOverride;
    }
    if (liveAttStats) {
      return liveAttStats;
    }
    return (
      activeReport.attendanceOverride || {
        hadir: 0,
        terlambat: 0,
        sakit: 0,
        izin: 0,
        alpa: 0,
      }
    );
  }, [activeReport, liveAttStats]);

  const kehadiranScore = useMemo(
    () => calculateAttendancePercentage(effectiveAtt),
    [effectiveAtt]
  );

  const summary = useMemo(() => {
    if (!activeReport || activeReport.grades.length === 0) {
      return { avg: 0, predicate: getSDPredicate(0, predicateScale) };
    }
    const sum = activeReport.grades.reduce((acc, g) => acc + Number(g.finalScore || 0), 0);
    const avg = Number((sum / activeReport.grades.length).toFixed(2));
    return { avg, predicate: getSDPredicate(avg, predicateScale) };
  }, [activeReport, predicateScale]);

  const groupAGrades = useMemo(
    () =>
      activeReport
        ? activeReport.grades
            .filter((g) => g.group === "A")
            .map((g) => ({ ...g, subject: normalizeSDSubjectName(g.subject) }))
        : [],
    [activeReport]
  );

  const groupBGrades = useMemo(
    () =>
      activeReport
        ? activeReport.grades
            .filter((g) => g.group === "B")
            .map((g) => ({ ...g, subject: normalizeSDSubjectName(g.subject) }))
        : [],
    [activeReport]
  );

  if (loading) {
    return (
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-12 text-center shadow-m3-1">
        <Loader2 className="w-10 h-10 text-m3-secondary animate-spin mx-auto mb-4" />
        <h3 className="text-base font-bold text-m3-onSurface">
          Memuat Rapot SD Ananda...
        </h3>
        <p className="text-xs text-m3-onSurfaceVariant mt-1">
          Mohon tunggu sebentar selagi sistem menyiapkan data rapot resmi.
        </p>
      </div>
    );
  }

  if (!activeReport) {
    return (
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-10 md:p-16 text-center shadow-m3-1 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center mx-auto">
          <BookOpen className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
            Rapot SD Islam Sahabat Ilmu
          </span>
          <h3 className="text-xl font-bold text-m3-onSurface pt-1">
            Belum Ada Rapot yang Diterbitkan
          </h3>
          <p className="text-sm text-m3-onSurfaceVariant leading-relaxed">
            Data nilai rapot untuk ananda <strong className="text-m3-onSurface">{studentName}</strong> ({className || "SD"}) belum dipublikasikan oleh Wali Kelas atau Admin. Nilai dan catatan akan tampil di halaman ini setelah disimpan dan disahkan.
          </p>
        </div>
        <div className="pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-m3-onSurfaceVariant">
            <Clock className="w-3.5 h-3.5" />
            Silakan periksa kembali secara berkala
          </span>
        </div>
      </div>
    );
  }

  const renderSubjectGroup = (
    title: string,
    subtitle: string,
    rows: typeof groupAGrades
  ) => (
    <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
      <div className="p-4 sm:p-5 bg-m3-surfaceLow border-b border-m3-outline flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-m3-onSurface">
            {title}
          </h3>
          <p className="text-xs text-m3-onSurfaceVariant">{subtitle}</p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
          {rows.length} Mapel
        </span>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block print:block overflow-x-auto print:overflow-visible">
        <table className="w-full table-fixed text-left text-sm print:text-[11px]">
          <thead>
            <tr className="bg-m3-surfaceContainer text-m3-onSurfaceVariant border-b border-m3-outline text-xs">
              <th className="py-3 px-3 w-10 text-center font-semibold">No</th>
              <th className="py-3 px-3 font-semibold w-[26%]">Mata Pelajaran</th>
              <th className="py-3 px-2 text-center font-semibold w-14">Tugas</th>
              <th className="py-3 px-2 text-center font-semibold w-14">Ujian</th>
              <th className="py-3 px-2 text-center font-semibold w-16">Akhir</th>
              <th className="py-3 px-2 text-center font-semibold w-28">Predikat</th>
              <th className="py-3 px-3 font-semibold">Capaian Kompetensi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-m3-outline">
            {rows.map((row, idx) => {
              const pred = getSDPredicate(row.finalScore, predicateScale);
              return (
                <tr key={`${row.subject}_${idx}`} className="hover:bg-m3-surfaceLow transition-colors">
                  <td className="py-2.5 px-3 text-center text-xs font-mono text-m3-onSurfaceVariant tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-m3-onSurface break-words">
                    {row.subject}
                  </td>
                  <td className="py-2.5 px-2 text-center text-m3-onSurfaceVariant tabular-nums">
                    {row.tugasAvg}
                  </td>
                  <td className="py-2.5 px-2 text-center text-m3-onSurfaceVariant tabular-nums">
                    {row.ujianAvg}
                  </td>
                  <td className="py-2.5 px-2 text-center font-bold text-base text-m3-onSurface tabular-nums">
                    {row.finalScore}
                  </td>
                  <td className="py-2.5 px-2 text-center break-words">
                    <span className="inline-block px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                      {pred.predicate}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-m3-onSurfaceVariant leading-relaxed break-words">
                    {row.achievementNote || pred.note}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden print:hidden divide-y divide-m3-outline">
        {rows.map((row, idx) => {
          const pred = getSDPredicate(row.finalScore, predicateScale);
          return (
            <div key={`${row.subject}_${idx}`} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-m3-onSurfaceVariant tabular-nums">
                    Mapel {idx + 1}
                  </span>
                  <h4 className="font-semibold text-sm text-m3-onSurface">
                    {row.subject}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-lg font-bold text-m3-onSurface tabular-nums">
                    {row.finalScore}
                  </span>
                  <span className="block text-xs font-semibold text-m3-secondary">
                    {pred.predicate}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-m3-onSurfaceVariant tabular-nums">
                <span>Tugas: <strong className="text-m3-onSurface">{row.tugasAvg}</strong></span>
                <span>Ujian: <strong className="text-m3-onSurface">{row.ujianAvg}</strong></span>
              </div>
              <p className="text-xs text-m3-onSurfaceVariant leading-relaxed bg-m3-surfaceLow p-2.5 rounded-xl border border-m3-outline">
                {row.achievementNote || pred.note}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div id="printable-rapot-container" className="w-full flex flex-col gap-6 pb-12 print:max-w-[210mm] print:mx-auto print:p-[8mm] print:gap-3">
      {/* Header Banner */}
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-6 shadow-m3-1 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-mti-navy text-white flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                Rapot Resmi SD
              </span>
              <span className="text-xs text-m3-onSurfaceVariant font-medium tabular-nums">
                {activeReport.className} · Semester {activeReport.semester === 1 ? "Ganjil (1)" : "Genap (2)"} · {activeReport.academicYear}
              </span>
            </div>
            <h1 className="text-xl font-bold text-m3-onSurface mt-1">
              {activeReport.studentName || studentName}
            </h1>
            {username && (
              <p className="text-xs font-mono text-m3-onSurfaceVariant tabular-nums">
                NIS: {username}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {reports.length > 1 && (
            <select
              aria-label="Pilih periode rapot SD"
              value={selectedIndex}
              onChange={(e) => setSelectedIndex(Number(e.target.value))}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-primary tabular-nums"
            >
              {reports.map((rep, i) => (
                <option key={rep.id} value={i}>
                  TA {rep.academicYear} - Sem {rep.semester}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-mti-navy hover:bg-mti-navy/90 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m3-primary"
          >
            <Printer className="w-4 h-4" />
            Cetak Rapot
          </button>
        </div>
      </div>

      {/* Macro Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-m3-surface p-5 rounded-2xl border border-m3-outline shadow-m3-1 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Rata-rata Nilai Akhir
            </span>
            <Award className="w-5 h-5 text-m3-secondary" />
          </div>
          <div className="text-3xl font-bold text-m3-onSurface tabular-nums">
            {summary.avg}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-semibold">
            <span>{summary.predicate.predicate}</span>
            <span dir="rtl">({summary.predicate.predicateArabic})</span>
          </div>
        </div>

        <div className="md:col-span-2 bg-m3-surface p-5 rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-m3-primary" />
              <span className="text-xs font-semibold text-m3-onSurfaceVariant">
                Rekap Kehadiran Sekolah
              </span>
            </div>
            <span className="text-sm font-bold text-m3-primary tabular-nums">
              {kehadiranScore}%
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-m3-secondaryContainer/60 border border-m3-outline/40">
              <span className="block font-bold text-base text-m3-onSecondaryContainer tabular-nums">
                {effectiveAtt.hadir}
              </span>
              <span className="text-m3-onSurfaceVariant">Hadir</span>
            </div>
            <div className="p-2.5 rounded-xl bg-m3-tertiaryContainer/60 border border-m3-outline/40">
              <span className="block font-bold text-base text-m3-onTertiaryContainer tabular-nums">
                {effectiveAtt.terlambat}
              </span>
              <span className="text-m3-onSurfaceVariant">Telat</span>
            </div>
            <div className="p-2.5 rounded-xl bg-m3-primaryContainer/60 border border-m3-outline/40">
              <span className="block font-bold text-base text-m3-onPrimaryContainer tabular-nums">
                {effectiveAtt.sakit}
              </span>
              <span className="text-m3-onSurfaceVariant">Sakit</span>
            </div>
            <div className="p-2.5 rounded-xl bg-m3-primaryContainer/40 border border-m3-outline/40">
              <span className="block font-bold text-base text-m3-primary tabular-nums">
                {effectiveAtt.izin}
              </span>
              <span className="text-m3-onSurfaceVariant">Izin</span>
            </div>
            <div className="p-2.5 rounded-xl bg-m3-errorContainer/60 border border-m3-outline/40">
              <span className="block font-bold text-base text-m3-onErrorContainer tabular-nums">
                {effectiveAtt.alpa}
              </span>
              <span className="text-m3-onSurfaceVariant">Alpa</span>
            </div>
          </div>
        </div>
      </div>

      {/* Subject Groups */}
      {groupAGrades.length > 0 &&
        renderSubjectGroup(
          "A. Muatan Kurikulum Diniyyah & Pembiasaan Islami",
          "Mata pelajaran diniyyah dan tahfidz SD Sahabat Ilmu",
          groupAGrades
        )}

      {groupBGrades.length > 0 &&
        renderSubjectGroup(
          "B. Muatan Kurikulum Nasional (Diknas)",
          "Mata pelajaran umum dan literasi dasar",
          groupBGrades
        )}

      {/* Catatan Wali & Pengesahan */}
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-6 shadow-m3-1 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-m3-onSurface font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 text-m3-secondary" />
            Catatan Wali Kelas &amp; Perkembangan Karakter
          </div>
          <p className="text-sm text-m3-onSurfaceVariant leading-relaxed bg-m3-surfaceLow p-4 rounded-2xl border border-m3-outline">
            {activeReport.printMeta?.catatanWali ||
              "Alhamdulillah ananda menunjukkan semangat belajar dan adab yang baik di sekolah."}
          </p>
        </div>

        <div className="space-y-2 text-xs sm:text-sm">
          <div className="font-semibold text-m3-onSurface mb-2">
            Keterangan Pengesahan Rapor
          </div>
          <div className="flex justify-between py-2 border-b border-m3-outline">
            <span className="text-m3-onSurfaceVariant">Tempat &amp; Tanggal</span>
            <span className="font-semibold text-m3-onSurface">
              {activeReport.printMeta?.datePlace || "-"}
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-m3-outline">
            <span className="text-m3-onSurfaceVariant">Wali Kelas</span>
            <span className="font-semibold text-m3-onSurface">
              {resolveSDWaliKelasName(activeReport.printMeta?.waliKelasName)}
            </span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-m3-onSurfaceVariant">Kepala Sekolah SD</span>
            <span className="font-semibold text-m3-onSurface">
              {resolveSDKepsekName(activeReport.printMeta?.kepsekName)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
