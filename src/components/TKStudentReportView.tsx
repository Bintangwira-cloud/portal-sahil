"use client";

import React, { useState, useEffect } from "react";
import {
  Baby,
  Printer,
  Clock,
  Loader2,
  AlertCircle
} from "lucide-react";
import { TKReport, TKDevelopmentRating, RapotKopSettings } from "@/types";
import { TK_RATING_INFO } from "@/lib/constants-tk";
import { getTKReportForStudentAction } from "@/app/actions/tk-report-actions";
import { getRapotKopSettingsAction } from "@/app/actions/rapot-actions";
import { getWIBDateString } from "@/lib/utils/date";
import { resolveTKAspectRows } from "@/lib/utils/rapot";
import { resolveRapotKopUnit } from "@/lib/utils/rapot-kop";
import { RapotKopHeader } from "@/components/RapotKopHeader";

interface TKStudentReportViewProps {
  studentId: string;
  studentName: string;
  className?: string;
  nomorInduk?: string;
}

export default function TKStudentReportView({
  studentId,
  studentName,
  className,
  nomorInduk
}: TKStudentReportViewProps) {
  const [reports, setReports] = useState<TKReport[]>([]);
  const [selectedReportIndex, setSelectedReportIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [kopSettings, setKopSettings] = useState<RapotKopSettings | null>(null);

  useEffect(() => {
    getRapotKopSettingsAction().then((res) => {
      if (res.success && res.data) setKopSettings(res.data);
    });
  }, []);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getTKReportForStudentAction(studentId);
        if (res.success && res.data) {
          setReports(res.data);
        } else if (res.error) {
          setError(res.error);
        }
      } catch (err: any) {
        console.error("Error fetching TK student report:", err);
        setError("Gagal memuat rapot TK.");
      } finally {
        setLoading(false);
      }
    };

    if (studentId) {
      fetchReports();
    }
  }, [studentId]);

  const activeReport = reports[selectedReportIndex] || null;

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-12 text-center shadow-m3-1">
        <Loader2 className="w-10 h-10 text-m3-secondary animate-spin mx-auto mb-4" />
        <h3 className="text-base font-bold text-m3-onSurface">
          Memuat Rapot Perkembangan Ananda...
        </h3>
        <p className="text-xs text-m3-onSurfaceVariant mt-1">
          Mohon tunggu sebentar selagi sistem menyiapkan data evaluasi belajar.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-m3-surface rounded-2xl border border-m3-error/60 p-8 text-center shadow-m3-1">
        <AlertCircle className="w-10 h-10 text-m3-error mx-auto mb-3" />
        <h3 className="text-base font-bold text-m3-onSurface">Terjadi Kendala</h3>
        <p className="text-xs text-m3-onSurfaceVariant mt-1">{error}</p>
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-10 md:p-16 text-center shadow-m3-1 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center mx-auto">
          <Baby className="w-9 h-9" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
            Rapot TK Islam Sahabat Ilmu
          </span>
          <h3 className="text-xl font-bold text-m3-onSurface pt-1">
            Belum Ada Rapot yang Diterbitkan
          </h3>
          <p className="text-sm text-m3-onSurfaceVariant leading-relaxed">
            Alhamdulillah, ananda <strong className="text-m3-onSurface">{studentName}</strong> ({className || "TK"}) sedang aktif mengikuti kegiatan belajar dan bermain di sekolah. Ustadzah akan menerbitkan laporan perkembangan ini saat masa pembagian rapot tiba.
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

  return (
    <div className="space-y-6">
      {/* Top Header & Actions (Hidden on Print) */}
      <div className="bg-m3-surface rounded-2xl border border-m3-outline p-6 shadow-m3-1 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-m3-secondary text-white flex items-center justify-center shadow-m3-1">
            <Baby className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40">
                Rapot Resmi TK
              </span>
              <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                {activeReport?.className} · Sem {activeReport?.semester} ({activeReport?.academicYear})
              </span>
            </div>
            <h2 className="text-xl font-bold text-m3-onSurface mt-1">
              {activeReport?.studentName}
            </h2>
            <p className="text-xs text-m3-onSurfaceVariant">
              Ustadzah Pembimbing: <strong className="text-m3-onSurface">{activeReport?.teacherName}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Semester Selector if more than 1 report exists */}
          {reports.length > 1 && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-m3-onSurfaceVariant">Pilih Periode:</label>
              <select
                value={selectedReportIndex}
                onChange={(e) => setSelectedReportIndex(Number(e.target.value))}
                className="px-3 py-1.5 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-secondary tabular-nums"
              >
                {reports.map((rep, idx) => (
                  <option key={rep.id || idx} value={idx}>
                    Sem {rep.semester} ({rep.academicYear})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-m3-secondary hover:bg-m3-secondary/90 text-white rounded-xl shadow-m3-1 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak Rapot (PDF)
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PRINTABLE OFFICIAL REPORT CARD */}
      {/* ========================================================================= */}
      {activeReport && (() => {
        const tkKop = resolveRapotKopUnit(kopSettings, "tk");
        return (
        <div id="printable-rapot-container" className="w-full max-w-[210mm] mx-auto print:w-[210mm]">
          <div id="rapot-tk-print-sheet" className="bg-white text-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-9 shadow-sm space-y-4 print:p-[10mm] print:border-none print:shadow-none box-border">
          {/* Kop Surat TK Resmi (Format Seragam SD) */}
          <RapotKopHeader
            kop={tkKop}
            periodLine={`Tahun Ajaran ${activeReport.academicYear} • Semester ${activeReport.semester === 1 ? "Ganjil (1)" : "Genap (2)"}`}
            bannerImageSrc="/images/kop-rapot-tk.png"
          />

          {/* Student Identitas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <table className="w-full">
                <tbody>
                  <tr>
                    <td className="w-28 py-0.5 text-slate-500">Nama Santri</td>
                    <td className="w-3 text-slate-500">:</td>
                    <td className="font-bold text-slate-900">{activeReport.studentName}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 text-slate-500">Nomor Induk (ID)</td>
                    <td className="text-slate-500">:</td>
                    <td className="font-medium text-slate-800">{activeReport.studentNis?.trim() || nomorInduk?.trim() || activeReport.studentId}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 text-slate-500">Kelompok / Kelas</td>
                    <td className="text-slate-500">:</td>
                    <td className="font-bold text-slate-900">{activeReport.className}</td>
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
                    <td className="font-medium text-slate-800">{activeReport.academicYear}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 text-slate-500">Semester</td>
                    <td className="text-slate-500">:</td>
                    <td className="font-bold text-slate-800">
                      {activeReport.semester === 1 ? "1 (Ganjil)" : "2 (Genap)"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-0.5 text-slate-500">Guru Kelas</td>
                    <td className="text-slate-500">:</td>
                    <td className="font-medium text-slate-800">{activeReport.teacherName}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section I: Pertumbuhan Fisik */}
          <div className="mb-6">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-800 mb-2">
              I. Pertumbuhan Fisik & Kesehatan
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-300">
                <thead className="bg-slate-100 text-slate-800">
                  <tr>
                    <th className="border border-slate-300 p-2 text-center w-1/4">Berat Badan</th>
                    <th className="border border-slate-300 p-2 text-center w-1/4">Tinggi Badan</th>
                    <th className="border border-slate-300 p-2 text-center w-1/4">Lingkar Kepala</th>
                    <th className="border border-slate-300 p-2 text-left w-1/4">Catatan Kesehatan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-2 text-center font-bold">
                      {activeReport.physicalGrowth.weightKg} kg
                    </td>
                    <td className="border border-slate-300 p-2 text-center font-bold">
                      {activeReport.physicalGrowth.heightCm} cm
                    </td>
                    <td className="border border-slate-300 p-2 text-center font-bold">
                      {activeReport.physicalGrowth.headCircumferenceCm
                        ? `${activeReport.physicalGrowth.headCircumferenceCm} cm`
                        : "-"}
                    </td>
                    <td className="border border-slate-300 p-2 text-slate-700">
                      {activeReport.physicalGrowth.healthNotes || "Sehat, aktif, dan ceria."}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section II: Aspek Perkembangan & Muatan Belajar */}
          <div className="mb-5">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-800 mb-2">
              II. Evaluasi Capaian Aspek Perkembangan (PAUD Islam)
            </h4>
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full table-fixed text-[11px] border border-slate-300">
                <thead className="bg-slate-100 text-slate-800">
                  <tr>
                    <th className="border border-slate-300 p-1.5 text-center w-9">No</th>
                    <th className="border border-slate-300 p-1.5 text-left w-[30%]">Lingkup / Muatan Belajar</th>
                    <th className="border border-slate-300 p-1.5 text-center w-20">Rating</th>
                    <th className="border border-slate-300 p-1.5 text-left">Deskripsi / Ulasan Ustadzah</th>
                  </tr>
                </thead>
                <tbody>
                  {resolveTKAspectRows(activeReport).map((row, idx) => {
                    const rInfo = TK_RATING_INFO[row.rating as TKDevelopmentRating] || TK_RATING_INFO.M;
                    return (
                      <tr key={row.id || idx} className={idx % 2 === 1 ? "bg-slate-50/50" : ""}>
                        <td className="border border-slate-300 p-1.5 text-center align-top">{idx + 1}</td>
                        <td className="border border-slate-300 p-1.5 align-top break-words">
                          <strong className="text-slate-900">{row.title}</strong>
                          {row.subtitle && (
                            <p className="text-[10px] text-slate-500 mt-0.5">{row.subtitle}</p>
                          )}
                        </td>
                        <td className="border border-slate-300 p-1.5 text-center align-top">
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold border border-slate-300 bg-white">
                            {row.rating}
                          </span>
                          <p className="text-[9.5px] text-slate-500 mt-0.5">{rInfo.label}</p>
                        </td>
                        <td className="border border-slate-300 p-1.5 align-top text-slate-800 leading-relaxed break-words">
                          {row.notes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 italic">
              * Keterangan Rating: BM (Belum Muncul), MM (Mulai Muncul), M (Muncul)
            </p>
          </div>

          {/* Section III: Hafalan */}
          <div className="mb-6">
            <h4 className="text-xs font-black uppercase tracking-wide text-slate-800 mb-2">
              III. Capaian Hafalan Al-Qur&apos;an & Doa Harian
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-300 p-3 rounded-lg">
                <h5 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1 flex items-center justify-between">
                  <span>Surat-Surat Pendek (Juz &apos;Amma):</span>
                  <span className="text-[11px] font-semibold text-slate-800">
                    {activeReport.memorization.suratList.length} Surat
                  </span>
                </h5>
                {activeReport.memorization.suratList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeReport.memorization.suratList.map((surat, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-slate-50 text-slate-800 rounded border border-slate-300 text-[11px] font-medium"
                      >
                        {surat}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">Belum ada data surat.</p>
                )}
              </div>

              <div className="border border-slate-300 p-3 rounded-lg">
                <h5 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1 flex items-center justify-between">
                  <span>Doa Harian & Hadits Terhafal:</span>
                  <span className="text-[11px] font-semibold text-slate-800">
                    {(activeReport.memorization.doaList?.length || 0) + (activeReport.memorization.haditsList?.length || 0)} Poin
                  </span>
                </h5>
                <div className="space-y-2 pt-1">
                  {activeReport.memorization.doaList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeReport.memorization.doaList.map((doa, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-slate-50 text-slate-800 rounded border border-slate-300 text-[11px] font-medium"
                        >
                          {doa}
                        </span>
                      ))}
                    </div>
                  )}
                  {activeReport.memorization.haditsList && activeReport.memorization.haditsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeReport.memorization.haditsList.map((hadits, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-slate-50 text-slate-800 rounded border border-slate-300 text-[11px] font-medium"
                        >
                          {hadits}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section IV: Kehadiran & Catatan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs mb-8">
            <div className="col-span-1 border border-slate-300 p-3 rounded-lg">
              <h5 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                Rekapitulasi Kehadiran
              </h5>
              <table className="w-full text-slate-700">
                <tbody>
                  <tr>
                    <td className="py-0.5">Hadir</td>
                    <td>:</td>
                    <td className="font-bold text-right">{activeReport.attendanceSummary.hadir} hari</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Sakit</td>
                    <td>:</td>
                    <td className="text-right">{activeReport.attendanceSummary.sakit} hari</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Izin</td>
                    <td>:</td>
                    <td className="text-right">{activeReport.attendanceSummary.izin} hari</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Alpa</td>
                    <td>:</td>
                    <td className="text-right">{activeReport.attendanceSummary.alpa} hari</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Kajian Parenting</td>
                    <td>:</td>
                    <td className="text-right">{activeReport.attendanceSummary.kajianParenting ?? 0} kali</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="col-span-2 border border-slate-300 p-3 rounded-lg">
              <h5 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                Catatan & Nasehat Wali Kelas
              </h5>
              <p className="text-slate-700 leading-relaxed italic">
                &ldquo;{activeReport.teacherNotes || "Semoga ananda terus tumbuh menjadi anak yang shalih dan berbakti kepada orang tua."}&rdquo;
              </p>
            </div>
          </div>

          {/* Signature Block */}
          <div className="grid grid-cols-3 gap-4 text-xs text-center pt-4 border-t border-slate-200 print-avoid-break">
            <div>
              <p className="text-slate-500 mb-14">
                Mengetahui,<br />Orang Tua / Wali Santri
              </p>
              <p className="font-bold text-slate-800 underline">( ............................................ )</p>
            </div>

            <div>
              <p className="text-slate-500 mb-14">
                {tkKop.principalTitle || "Kepala Sekolah TK Sahil"}<br />
                {tkKop.schoolName}
              </p>
              <p className="font-bold text-slate-800 underline">
                ({activeReport.headmasterName || tkKop.principalName || "Ustadz Abu Ahmad"})
              </p>
            </div>

            <div>
              <p className="text-slate-500 mb-14">
                {tkKop.city || "Semarang"}, {activeReport.reportDate || getWIBDateString()}<br />
                Guru / Wali Kelas TK
              </p>
              <p className="font-bold text-slate-800 underline">({activeReport.teacherName})</p>
            </div>
          </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}
