"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  Send,
  Loader2,
  Info,
} from "lucide-react";
import { submitScheduleRequestAction } from "@/app/actions/action-center-actions";
import { useToast } from "@/context/ToastContext";
import { HARI } from "@/lib/constants";

interface ScheduleChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultClass?: string;
  defaultSubject?: string;
  defaultDay?: string;
  defaultTime?: string;
  teacherClasses?: string[];
}

export function ScheduleChangeRequestModal({
  isOpen,
  onClose,
  onSuccess,
  defaultClass = "",
  defaultSubject = "",
  defaultDay = "",
  defaultTime = "",
  teacherClasses = [],
}: ScheduleChangeRequestModalProps) {
  const toast = useToast();

  const [type, setType] = useState<"muqorror_selesai" | "ganti_jadwal" | "inhal">("muqorror_selesai");
  const [className, setClassName] = useState(defaultClass);
  const [subject, setSubject] = useState(defaultSubject);
  const [day, setDay] = useState(defaultDay || "Senin");
  const [slotTime, setSlotTime] = useState(defaultTime);
  const [proposedKitab, setProposedKitab] = useState("");
  const [proposedSchedule, setProposedSchedule] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      toast.error("Silakan pilih atau isi nama kelas.");
      return;
    }
    if (!subject.trim()) {
      toast.error("Mata pelajaran / Kitab saat ini wajib diisi.");
      return;
    }
    if (type === "muqorror_selesai" && !proposedKitab.trim()) {
      toast.error("Silakan isi usulan kitab baru / muqorror lanjutan.");
      return;
    }
    if ((type === "ganti_jadwal" || type === "inhal") && !proposedSchedule.trim()) {
      toast.error("Silakan isi usulan hari / jam pengganti.");
      return;
    }
    if (notes.trim().length < 3) {
      toast.error("Mohon berikan catatan atau alasan minimal 3 karakter.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitScheduleRequestAction({
        type,
        className: className.trim(),
        subject: subject.trim(),
        day,
        slotTime: slotTime.trim(),
        proposedKitab: proposedKitab.trim(),
        proposedSchedule: proposedSchedule.trim(),
        notes: notes.trim(),
      });

      if (res.success) {
        toast.success(res.message || "Pengajuan berhasil dikirimkan ke Admin.");
        if (onSuccess) onSuccess();
        onClose();
      } else {
        toast.error(res.error || "Gagal mengirimkan pengajuan.");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan koneksi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-m3-background/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-change-modal-title"
    >
      <div
        className="fixed inset-0"
        onClick={() => !isSubmitting && onClose()}
      />

      <div className="relative w-full max-w-lg bg-m3-surface border border-m3-outline rounded-2xl shadow-m3-3 overflow-hidden flex flex-col max-h-[90vh] z-10">
        {/* Modal Header */}
        <div className="px-6 py-5 bg-mti-navy text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 id="schedule-change-modal-title" className="font-bold text-base sm:text-lg leading-tight">
                Pengajuan Jadwal &amp; Muqorror
              </h3>
              <p className="text-xs text-white/80 font-medium">
                Khatam Muqorror, Inhal, atau Usulan Jadwal Baru
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup modal pengajuan jadwal"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-m3-onSurface">
          {/* Tipe Pengajuan Tabs */}
          <div>
            <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-2">
              Jenis Pengajuan
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-m3-surfaceContainer rounded-xl border border-m3-outline">
              <button
                type="button"
                onClick={() => setType("muqorror_selesai")}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors text-center flex flex-col items-center gap-1 cursor-pointer ${
                  type === "muqorror_selesai"
                    ? "bg-m3-surface text-m3-secondary shadow-m3-1 border border-m3-outline/60"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Muqorror Khatam</span>
              </button>
              <button
                type="button"
                onClick={() => setType("ganti_jadwal")}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors text-center flex flex-col items-center gap-1 cursor-pointer ${
                  type === "ganti_jadwal"
                    ? "bg-m3-surface text-m3-primary shadow-m3-1 border border-m3-outline/60"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Ganti Hari/Jam</span>
              </button>
              <button
                type="button"
                onClick={() => setType("inhal")}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors text-center flex flex-col items-center gap-1 cursor-pointer ${
                  type === "inhal"
                    ? "bg-m3-surface text-m3-tertiary shadow-m3-1 border border-m3-outline/60"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Inhal Pengganti</span>
              </button>
            </div>
          </div>

          {/* Info Banner Sesuai Jenis */}
          <div className="p-3 bg-m3-secondaryContainer/50 border border-m3-outline rounded-xl text-xs text-m3-onSurface flex items-start gap-2.5">
            <Info className="w-4 h-4 text-m3-secondary shrink-0 mt-0.5" />
            <div>
              {type === "muqorror_selesai" && (
                <span>
                  Gunakan opsi ini jika <strong>kitab/materi saat ini telah khatam/selesai</strong> dan Ustadz mengusulkan kitab baru atau penyesuaian kurikulum lanjutan.
                </span>
              )}
              {type === "ganti_jadwal" && (
                <span>
                  Gunakan opsi ini untuk <strong>perubahan jadwal permanen atau jangka panjang</strong> antar hari/jam mengajar.
                </span>
              )}
              {type === "inhal" && (
                <span>
                  Gunakan opsi ini untuk <strong>jadwal kelas pengganti (inhal)</strong> karena berhalangan hadir pada sesi sebelumnya.
                </span>
              )}
            </div>
          </div>

          {/* Kelas & Hari */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Kelas / Rombel <span className="text-m3-error">*</span>
              </label>
              {teacherClasses.length > 0 ? (
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
                >
                  <option value="">-- Pilih Kelas --</option>
                  {teacherClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Contoh: MTI 1, SMA Kelas 2"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Hari KBM Saat Ini
              </label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
              >
                {HARI.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mata Pelajaran / Kitab Saat Ini & Waktu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Mata Pelajaran / Kitab Saat Ini <span className="text-m3-error">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Fiqh 03 (Syarh Manhajus)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Jam KBM Saat Ini (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: 08.15 - 09.45 WIB"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
              />
            </div>
          </div>

          {/* Kolom Usulan Dinamis Sesuai Jenis */}
          {type === "muqorror_selesai" ? (
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Usulan Kitab / Muqorror Baru <span className="text-m3-error">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Bulughul Maram (Kitabus Shalah), Durusul Lughah Jilid 2"
                value={proposedKitab}
                onChange={(e) => setProposedKitab(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Usulan Hari &amp; Jam Pengganti <span className="text-m3-error">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Hari Sabtu, 10.15 - 11.45 WIB (Tukar dengan Ust. Abdullah)"
                value={proposedSchedule}
                onChange={(e) => setProposedSchedule(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-semibold text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none"
              />
            </div>
          )}

          {/* Catatan / Keterangan */}
          <div>
            <label className="block text-xs font-semibold text-m3-onSurface mb-1">
              Catatan / Alasan Pengajuan <span className="text-m3-error">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Berikan keterangan singkat atau rincian muqorror yang telah selesai dipelajari..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-medium text-m3-onSurface focus:ring-2 focus:ring-m3-secondary outline-none resize-none"
            />
          </div>

          {/* Footer Submit Buttons */}
          <div className="pt-3 border-t border-m3-outline flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceContainer transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-m3-secondary hover:bg-m3-secondary/90 text-white shadow-m3-1 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Kirim Pengajuan ke Admin</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
