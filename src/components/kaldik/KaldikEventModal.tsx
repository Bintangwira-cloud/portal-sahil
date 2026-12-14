"use client";

import React, { useState, useEffect } from "react";
import { KaldikEvent } from "@/types";
import { X, Save, Calendar, Tag, Users, User, MapPin } from "lucide-react";
import { getWIBDateString } from "@/lib/utils/date";
import { isKaldikEventJournalExempt, isSpecialNonKbmAgendaTitle } from "@/lib/utils/kaldik";

interface KaldikEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (eventData: Omit<KaldikEvent, "id">, editingId?: string | null) => Promise<void>;
  initialEvent?: KaldikEvent | null;
}

const TYPE_CONFIG = {
  kegiatan: { label: "Kegiatan", bg: "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-primary", dot: "bg-m3-primary" },
  ujian: { label: "Ujian", bg: "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-tertiary", dot: "bg-m3-tertiary" },
  libur: { label: "Libur", bg: "bg-m3-errorContainer text-m3-onErrorContainer border-m3-error", dot: "bg-m3-error" },
  lainnya: { label: "Lainnya", bg: "bg-m3-surfaceLow text-m3-onSurface border-m3-outline", dot: "bg-m3-onSurfaceVariant" },
};

const TARGET_LEVELS = ["Semua", "SMA", "MTI", "Marwah", "SD", "TK"];

export function KaldikEventModal({
  isOpen,
  onClose,
  onSave,
  initialEvent,
}: KaldikEventModalProps) {
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [type, setType] = useState<KaldikEvent["type"]>("kegiatan");
  const [targetLevel, setTargetLevel] = useState<string>("Semua");
  const [pic, setPic] = useState("");
  const [location, setLocation] = useState("");
  const [isTentative, setIsTentative] = useState(false);
  const [exemptJournal, setExemptJournal] = useState(false);
  const [userTouchedExempt, setUserTouchedExempt] = useState(false);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAutoLockedExempt = type === "libur" || type === "ujian";

  useEffect(() => {
    if (initialEvent) {
      setTitle(initialEvent.title || "");
      setStartDate(initialEvent.startDate || "");
      setEndDate(initialEvent.endDate || initialEvent.startDate || "");
      setType(initialEvent.type || "kegiatan");
      setTargetLevel(initialEvent.targetLevel || "Semua");
      setPic(initialEvent.pic || "");
      setLocation(initialEvent.location || "");
      setIsTentative(initialEvent.isTentative || false);
      setExemptJournal(isKaldikEventJournalExempt(initialEvent));
      setUserTouchedExempt(typeof initialEvent.exemptJournal === "boolean");
      setNotes(initialEvent.notes || "");
    } else {
      const today = getWIBDateString();
      setTitle("");
      setStartDate(today);
      setEndDate(today);
      setType("kegiatan");
      setTargetLevel("Semua");
      setPic("");
      setLocation("");
      setIsTentative(false);
      setExemptJournal(false);
      setUserTouchedExempt(false);
      setNotes("");
    }
  }, [initialEvent, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Hitung durasi hari
  const calculateDuration = () => {
    if (!startDate || !endDate) return 1;
    const s = new Date(startDate).getTime();
    const e = new Date(endDate).getTime();
    if (isNaN(s) || isNaN(e) || e < s) return 1;
    return Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  };

  const duration = calculateDuration();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) return;

    setIsSubmitting(true);
    try {
      const eventPayload: Omit<KaldikEvent, "id"> = {
        title: title.trim(),
        startDate,
        endDate: endDate && endDate >= startDate ? endDate : startDate,
        type,
        targetLevel,
        pic: pic.trim(),
        location: location.trim(),
        isTentative,
        exemptJournal: isAutoLockedExempt ? true : exemptJournal,
        notes: notes.trim(),
        timestamp: Date.now(),
      };

      await onSave(eventPayload, initialEvent?.id || null);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-m3-background/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={initialEvent ? "Edit Agenda Akademik" : "Tambah Agenda Baru"}
    >
      <div className="bg-m3-surface rounded-2xl shadow-m3-3 w-full max-w-xl overflow-hidden border border-m3-outline flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-m3-outline flex items-center justify-between bg-m3-surfaceLow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-mti-navy text-white flex items-center justify-center">
              <Calendar className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-m3-onSurface leading-tight">
                {initialEvent ? "Edit agenda akademik" : "Tambah agenda baru"}
              </h2>
              <p className="text-xs text-m3-onSurfaceVariant">
                Kalender akademik Portal Sahil
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-8 h-8 rounded-full bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant hover:text-m3-onSurface flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <div>
            <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
              Nama kegiatan / agenda *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (!userTouchedExempt && !isAutoLockedExempt) {
                  setExemptJournal(isSpecialNonKbmAgendaTitle(nextTitle));
                }
              }}
              className="w-full h-10 px-3.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm font-medium text-m3-onSurface focus:border-m3-primary outline-none placeholder:text-m3-onSurfaceVariant"
              placeholder="Contoh: Penilaian Akhir Semester (PAS) Ganjil"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" strokeWidth={1.5} /> Kategori agenda *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(TYPE_CONFIG) as Array<keyof typeof TYPE_CONFIG>).map((tKey) => {
                const conf = TYPE_CONFIG[tKey];
                const isSelected = type === tKey;
                return (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => setType(tKey)}
                    className={`h-9 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? `${conf.bg}`
                        : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline hover:text-m3-onSurface"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${conf.dot}`}></span>
                    {conf.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline">
            <div>
              <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1">
                Tanggal mulai *
              </label>
              <input
                required
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (!endDate || endDate < e.target.value) {
                    setEndDate(e.target.value);
                  }
                }}
                className="w-full h-9 px-3 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1 flex items-center justify-between">
                <span>Tanggal selesai</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-m3-surface border border-m3-outline text-m3-onSurface tabular-nums">
                  {duration} hari
                </span>
              </label>
              <input
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-9 px-3 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" strokeWidth={1.5} /> Target peserta
              </label>
              <select
                value={targetLevel}
                onChange={(e) => setTargetLevel(e.target.value)}
                className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none cursor-pointer"
              >
                {TARGET_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl === "Semua" ? "Semua jenjang / siswa" : `Khusus ${lvl}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" strokeWidth={1.5} /> PIC / penanggung jawab
              </label>
              <input
                type="text"
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                placeholder="Contoh: Ustadz Abdullah"
                className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none placeholder:text-m3-onSurfaceVariant"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} /> Lokasi / ruang (opsional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Contoh: Masjid Utama / Aula Ma'had / Online Zoom"
              className="w-full h-10 px-3.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none placeholder:text-m3-onSurfaceVariant"
            />
          </div>

          <label className={`flex items-start gap-2.5 p-3 bg-m3-primaryContainer/25 border border-m3-outline rounded-xl ${isAutoLockedExempt ? "opacity-80 cursor-not-allowed" : "cursor-pointer"}`}>
            <input
              type="checkbox"
              checked={isAutoLockedExempt || exemptJournal}
              disabled={isAutoLockedExempt}
              onChange={(e) => {
                setExemptJournal(e.target.checked);
                setUserTouchedExempt(true);
              }}
              className="w-4 h-4 mt-0.5 rounded accent-[#07364B]"
            />
            <div className="flex-1 text-xs">
              <span className="font-semibold text-m3-onSurface block">
                Tanpa wajib isi jurnal KBM (agenda khusus / non-KBM)
              </span>
              <span className="text-m3-onSurfaceVariant text-xs">
                {isAutoLockedExempt
                  ? "Kategori Libur dan Ujian otomatis membebaskan guru dari pengisian jurnal KBM."
                  : "Aktifkan untuk acara khusus seperti Classmeeting, Rihlah, Pembagian Rapot, atau Haflah agar guru tidak ditagih mengisi jurnal."}
              </span>
            </div>
          </label>

          <label className="flex items-center gap-2.5 p-3 bg-m3-tertiaryContainer/40 border border-m3-outline rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={isTentative}
              onChange={(e) => setIsTentative(e.target.checked)}
              className="w-4 h-4 rounded accent-[#07364B]"
            />
            <div className="flex-1 text-xs">
              <span className="font-semibold text-m3-onSurface block">Jadwal bersifat tentatif</span>
              <span className="text-m3-onSurfaceVariant text-xs">Tanggal atau waktu masih dapat disesuaikan sewaktu-waktu.</span>
            </div>
          </label>

          <div>
            <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
              Catatan &amp; keterangan rinci
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tuliskan detail teknis, pakaian, atau instruksi untuk siswa dan pengajar..."
              className="w-full px-3.5 py-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface focus:border-m3-primary outline-none resize-none placeholder:text-m3-onSurfaceVariant"
            />
          </div>

          <div className="pt-3 border-t border-m3-outline flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium text-m3-onSurface bg-m3-surfaceLow hover:bg-m3-outline/25 border border-m3-outline rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !startDate}
              className="h-9 px-5 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" strokeWidth={1.5} />
              {isSubmitting ? "Menyimpan..." : initialEvent ? "Perbarui agenda" : "Terbitkan agenda"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
