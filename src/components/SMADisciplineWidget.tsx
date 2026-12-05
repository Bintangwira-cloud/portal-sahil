"use client";

import React, { useState, useEffect } from "react";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  Calendar,
  MapPin,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldCheck,
} from "lucide-react";
import { getStudentSMADisciplineAction } from "@/app/actions/tausiyah-actions";
import { SMALateDisciplineStatus } from "@/types";
import { formatIndonesianDate, formatIndonesianDateWithDay } from "@/lib/utils/date";

export function SMADisciplineWidget() {
  const [loading, setLoading] = useState(true);
  const [isSMA, setIsSMA] = useState(false);
  const [disciplineData, setDisciplineData] = useState<SMALateDisciplineStatus | null>(null);
  const [details, setDetails] = useState<any>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadDiscipline() {
      try {
        const res = await getStudentSMADisciplineAction();
        if (isMounted && res.success && res.data) {
          if (res.data.isSMA && res.data.status && res.data.details) {
            setIsSMA(true);
            setDisciplineData(res.data.status);
            setDetails(res.data.details);
          } else {
            setIsSMA(false);
          }
        }
      } catch (err) {
        console.error("Error loading student discipline widget:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDiscipline();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="bg-m3-surfaceLow rounded-2xl px-4 py-3 border border-m3-outline">
        <div className="h-4 w-48 bg-m3-outlineVariant rounded" />
      </div>
    );
  }

  if (!isSMA || !disciplineData || !details) {
    return null;
  }

  const lateCount = disciplineData.lateCount;
  const assignment = disciplineData.assignment;
  const isCompleted = Boolean(
    disciplineData.reminderDismissed ||
      disciplineData.level === "completed" ||
      (assignment && (assignment.status === "completed" || assignment.reminderDismissed))
  );
  const isScheduled = !isCompleted && Boolean(assignment && assignment.status === "scheduled");

  return (
    <div className="bg-m3-surface rounded-2xl border border-m3-outline px-4 py-3 sm:px-5 sm:py-3.5 shadow-m3-1">
      {/* Compact Single-Row Summary */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isCompleted || disciplineData.level === "completed" || disciplineData.level === "safe"
                ? "bg-m3-secondaryContainer text-m3-secondary"
                : disciplineData.level === "warning"
                ? "bg-m3-tertiaryContainer text-m3-tertiary"
                : "bg-m3-errorContainer text-m3-error"
            }`}
          >
            {isCompleted || disciplineData.level === "completed" ? (
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
            ) : disciplineData.level === "safe" ? (
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
            ) : disciplineData.level === "warning" ? (
              <Clock className="w-4 h-4" strokeWidth={1.75} />
            ) : disciplineData.level === "danger" ? (
              <AlertTriangle className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Megaphone className="w-4 h-4" strokeWidth={1.75} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-semibold text-m3-onSurface">
                Kedisiplinan
              </span>
              <span
                className={`text-xs font-bold tabular-nums ${
                  isCompleted || lateCount === 0
                    ? "text-m3-secondary"
                    : lateCount <= 2
                    ? "text-m3-tertiary"
                    : "text-m3-error"
                }`}
              >
                {lateCount}x / 2x
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-m3-surfaceLow border border-m3-outline text-m3-onSurface truncate max-w-[180px] sm:max-w-none">
                {details.badgeLabel}
              </span>
            </div>

            {isScheduled && assignment ? (
              <p className="text-[11px] text-m3-error font-medium truncate mt-0.5">
                Tausiyah: {formatIndonesianDateWithDay(assignment.scheduledDate)} ({assignment.scheduledSession || "Ba'da Dzuhur"})
              </p>
            ) : (
              <p className="text-[11px] text-m3-onSurfaceVariant truncate mt-0.5">
                Pekan {disciplineData.weekLabel}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          aria-expanded={isExpanded}
          className="min-h-[44px] px-3 py-1.5 rounded-xl bg-m3-surfaceLow hover:bg-m3-outlineVariant/40 border border-m3-outline text-xs font-semibold text-m3-onSurface inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <span>{isExpanded ? "Tutup" : "Rincian"}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-3.5 pt-3.5 border-t border-m3-outline">
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-medium mb-2">
          <div
            className={`py-1.5 px-2 rounded-lg border ${
              lateCount >= 1
                ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-tertiary/30"
                : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
            }`}
          >
            1. Waspada
          </div>
          <div
            className={`py-1.5 px-2 rounded-lg border ${
              lateCount >= 2
                ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-tertiary/40"
                : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
            }`}
          >
            2. Kritis
          </div>
          <div
            className={`py-1.5 px-2 rounded-lg border ${
              isCompleted
                ? "bg-m3-secondary text-white border-m3-secondary"
                : lateCount >= 3 || isScheduled
                ? "bg-m3-error text-white border-m3-error"
                : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
            }`}
          >
            {isCompleted ? "3. Tausiyah tuntas" : "3. Wajib tausiyah"}
          </div>
        </div>

        <p className="text-xs text-m3-onSurface leading-relaxed mt-2">
          {details.message}
        </p>

      {(disciplineData.isThresholdExceeded || assignment || isCompleted) && (
        <div
          className={`mt-4 p-4 sm:p-5 rounded-xl bg-m3-surfaceLow border space-y-3.5 ${
            isCompleted ? "border-m3-secondary/40" : "border-m3-error/40"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-m3-outline pb-2.5">
            <div className="flex items-center gap-2">
              <div
                className={`p-1.5 rounded-lg shrink-0 ${
                  isCompleted
                    ? "bg-m3-secondaryContainer text-m3-secondary"
                    : "bg-m3-errorContainer text-m3-error"
                }`}
              >
                {isCompleted ? <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} /> : <Megaphone className="w-4 h-4" strokeWidth={1.5} />}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-m3-onSurface">
                  {isCompleted ? "Tugas tausiyah selesai ditunaikan" : "Pengingat jadwal tausiyah masjid"}
                </h3>
                <span className={`text-xs ${isCompleted ? "text-m3-secondary font-medium" : "text-m3-error"}`}>
                  {isCompleted
                    ? "Tugas tausiyah telah selesai. Pengingat dinonaktifkan."
                    : `Pembinaan kedisiplinan keterlambatan (${disciplineData.lateCount}x terlambat)`}
                </span>
              </div>
            </div>
            {assignment ? (
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-lg self-start sm:self-center ${
                  isCompleted
                    ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                    : isScheduled
                    ? "bg-m3-error text-white"
                    : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                }`}
              >
                {isCompleted ? "Selesai" : isScheduled ? "Wajib hadir" : "Menunggu jadwal"}
              </span>
            ) : (
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-lg self-start sm:self-center ${
                  isCompleted
                    ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                    : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                }`}
              >
                {isCompleted ? "Selesai" : "Menunggu penjadwalan admin"}
              </span>
            )}
          </div>

          {assignment && isScheduled ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-m3-surface border border-m3-outline">
                <Calendar className="w-4 h-4 text-m3-error mt-0.5 shrink-0" strokeWidth={1.5} />
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Tanggal</span>
                  <strong className="text-m3-onSurface font-medium text-xs sm:text-sm">
                    {formatIndonesianDateWithDay(assignment.scheduledDate)}
                  </strong>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-m3-surface border border-m3-outline">
                <Clock className="w-4 h-4 text-m3-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Waktu</span>
                  <strong className="text-m3-onSurface font-medium text-xs sm:text-sm">
                    {assignment.scheduledSession || "Ba'da Dzuhur"}
                  </strong>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-m3-surface border border-m3-outline">
                <MapPin className="w-4 h-4 text-m3-secondary mt-0.5 shrink-0" strokeWidth={1.5} />
                <div>
                  <span className="text-xs text-m3-onSurfaceVariant block">Tempat</span>
                  <strong className="text-m3-onSurface font-medium">
                    {assignment.location || "Masjid Baitul Muhsinin"}
                  </strong>
                </div>
              </div>

              {assignment.topic && (
                <div className="sm:col-span-3 bg-m3-tertiaryContainer/50 p-3.5 rounded-xl border border-m3-tertiary/20">
                  <span className="text-xs font-medium text-m3-onTertiaryContainer mb-1 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Tema tausiyah</span>
                  </span>
                  <p className="text-sm font-medium text-m3-onSurface">
                    {assignment.topic}
                  </p>
                  {assignment.notes && (
                    <p className="text-xs text-m3-onSurfaceVariant mt-1">
                      Catatan: {assignment.notes}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : isCompleted ? (
            <div className="p-3 bg-m3-secondaryContainer/50 rounded-xl border border-m3-secondary/30 flex items-center gap-2 text-xs text-m3-onSecondaryContainer">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>
                Ananda telah menunaikan tausiyah{assignment?.scheduledDate ? ` pada ${formatIndonesianDate(assignment.scheduledDate)}` : ""}. Pengingat pekan ini telah dinonaktifkan.
              </span>
            </div>
          ) : (
            <div className="p-3 bg-m3-tertiaryContainer/50 rounded-xl border border-m3-tertiary/25 flex items-start gap-2 text-xs text-m3-onTertiaryContainer">
              <Info className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <strong className="font-medium">Jadwal tausiyah sedang dipersiapkan</strong>
                <p className="mt-0.5 leading-relaxed">
                  Asatidzah dan admin sedang menyusun tanggal dan waktu tausiyah. Mohon siapkan materi ringkas seputar adab dan manajemen waktu.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {disciplineData.lateDates.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-m3-outline">
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className="text-xs font-medium text-m3-onSurfaceVariant hover:text-m3-onSurface inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>
              {showHistory ? "Sembunyikan" : "Lihat"} tanggal keterlambatan pekan ini ({disciplineData.lateDates.length} hari)
            </span>
            {showHistory ? <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} /> : <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />}
          </button>

          {showHistory && (
            <div className="mt-2 flex flex-wrap gap-2">
              {disciplineData.lateDates.map((dateStr) => {
                const timeStr = disciplineData.lateTimes[dateStr] || "Melewati 07.30";
                return (
                  <span
                    key={dateStr}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-m3-surfaceLow border border-m3-outline text-m3-onSurface tabular-nums"
                  >
                    <Clock className="w-3 h-3 text-m3-error" strokeWidth={1.5} />
                    <span>{formatIndonesianDateWithDay(dateStr)}</span>
                    <span className="text-m3-onSurfaceVariant">({timeStr} WIB)</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
        </div>
      )}
    </div>
  );
}
