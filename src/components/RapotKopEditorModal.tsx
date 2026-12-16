"use client";

import React, { useEffect, useState } from "react";
import { Building2, Calendar, Copy, Loader2, Save, X } from "lucide-react";
import { RapotKopSettings, RapotKopUnitConfig, RapotKopUnitKey } from "@/types";
import {
  DEFAULT_RAPOT_KOP_SETTINGS,
  RAPOT_KOP_UNITS,
  normalizeRapotKopSettings,
} from "@/lib/utils/rapot-kop";
import { formatRapotDatePlaceFromISO, getTodayRapotDatePlace } from "@/lib/utils/date";
import { saveRapotKopSettingsAction } from "@/app/actions/rapot-actions";

interface RapotKopEditorModalProps {
  isOpen: boolean;
  initialSettings?: RapotKopSettings | null;
  defaultUnit?: RapotKopUnitKey;
  onClose: () => void;
  onSaved: (updated: RapotKopSettings) => void;
}

export function RapotKopEditorModal({
  isOpen,
  initialSettings,
  defaultUnit = "sd",
  onClose,
  onSaved,
}: RapotKopEditorModalProps) {
  const [activeUnit, setActiveUnit] = useState<RapotKopUnitKey>(defaultUnit);
  const [formState, setFormState] = useState<RapotKopSettings>(() =>
    normalizeRapotKopSettings(initialSettings)
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveUnit(defaultUnit);
    setFormState(normalizeRapotKopSettings(initialSettings));
    setErrorMsg(null);
    setInfoMsg(null);
  }, [isOpen, initialSettings, defaultUnit]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const currentUnit: RapotKopUnitConfig = formState[activeUnit];

  const updateField = (field: keyof RapotKopUnitConfig, value: string) => {
    setInfoMsg(null);
    setFormState((prev) => ({
      ...prev,
      [activeUnit]: {
        ...prev[activeUnit],
        [field]: value,
      },
    }));
  };

  const handleApplySharedToAll = () => {
    const src = formState[activeUnit];
    setFormState((prev) => ({
      sd: {
        ...prev.sd,
        foundationName: src.foundationName,
        address: src.address,
        contactLine: src.contactLine,
        city: src.city,
      },
      tk: {
        ...prev.tk,
        foundationName: src.foundationName,
        address: src.address,
        contactLine: src.contactLine,
        city: src.city,
      },
      sma: {
        ...prev.sma,
        foundationName: src.foundationName,
        address: src.address,
        contactLine: src.contactLine,
        city: src.city,
      },
      mti: {
        ...prev.mti,
        foundationName: src.foundationName,
        address: src.address,
        contactLine: src.contactLine,
        city: src.city,
      },
    }));
    setInfoMsg(
      "Nama yayasan, alamat, kontak, dan kota dari tab aktif telah disalin ke seluruh jenjang (SD, TK, SMA, MTI)."
    );
  };

  const handleApplySignatureDateToAll = () => {
    const sharedDate = (formState[activeUnit].signatureDate || "").trim();
    setFormState((prev) => ({
      sd: { ...prev.sd, signatureDate: sharedDate },
      tk: { ...prev.tk, signatureDate: sharedDate },
      sma: { ...prev.sma, signatureDate: sharedDate },
      mti: { ...prev.mti, signatureDate: sharedDate },
    }));
    setInfoMsg(
      sharedDate
        ? "Tanggal TTD rapot dari tab aktif telah disamakan ke seluruh jenjang (SD, TK, SMA, MTI)."
        : "Tanggal TTD rapot di seluruh jenjang (SD, TK, SMA, MTI) diatur otomatis mengikuti hari ini."
    );
  };

  const handleResetUnit = () => {
    setFormState((prev) => ({
      ...prev,
      [activeUnit]: { ...DEFAULT_RAPOT_KOP_SETTINGS[activeUnit] },
    }));
    setInfoMsg("Form jenjang ini dikembalikan ke bawaan awal.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSaving(true);
    try {
      const res = await saveRapotKopSettingsAction({
        sd: formState.sd,
        tk: formState.tk,
        sma: formState.sma,
        mti: formState.mti,
      });
      if (!res.success || !res.data) {
        setErrorMsg(res.error || "Gagal menyimpan pengaturan kop rapot.");
        return;
      }
      onSaved(res.data);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-[90] overflow-y-auto bg-m3-background/70 backdrop-blur-md p-3 sm:p-4 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rapot-kop-editor-title"
    >
      <div className="bg-m3-surface w-full max-w-2xl max-h-[92vh] rounded-2xl border border-m3-outline shadow-m3-3 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-mti-navy text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="rapot-kop-editor-title" className="text-base font-bold truncate">
                Edit Kop, Identitas &amp; Tanggal TTD Rapot
              </h2>
              <p className="text-xs text-white/80 truncate">
                Berlaku untuk cetak &amp; pratinjau rapot SD, TK, SMA, dan MTI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal edit kop rapot"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Jenjang Tabs */}
        <div className="px-5 pt-3 pb-2 bg-m3-surfaceLow border-b border-m3-outline flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {RAPOT_KOP_UNITS.map((unit) => (
              <button
                key={unit.key}
                type="button"
                onClick={() => {
                  setActiveUnit(unit.key);
                  setInfoMsg(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeUnit === unit.key
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:text-m3-onSurface"
                }`}
              >
                {unit.shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleApplySharedToAll}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
            title="Salin nama yayasan, alamat, kontak, dan kota ke SD, TK, SMA, dan MTI"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Samakan Yayasan &amp; Alamat ke Semua</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer font-semibold"
              >
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div
                role="status"
                className="p-3 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer font-medium"
              >
                {infoMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Nama Yayasan / Lembaga Induk
                </label>
                <input
                  type="text"
                  required
                  value={currentUnit.foundationName}
                  onChange={(e) => updateField("foundationName", e.target.value)}
                  placeholder="Contoh: YAYASAN ISLAM SAHABAT SUNNAH"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Nama Sekolah / Ma&apos;had ({RAPOT_KOP_UNITS.find((u) => u.key === activeUnit)?.shortLabel})
                </label>
                <input
                  type="text"
                  required
                  value={currentUnit.schoolName}
                  onChange={(e) => updateField("schoolName", e.target.value)}
                  placeholder="Contoh: SEKOLAH DASAR ISLAM SAHABAT ILMU"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Subjudul / SK / Motto Singkat (Opsional)
                </label>
                <input
                  type="text"
                  value={currentUnit.subtitle || ""}
                  onChange={(e) => updateField("subtitle", e.target.value)}
                  placeholder="Contoh: SK MENTERI NO.AHU-003493.AH.01.04 TAHUN 2019"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Alamat Lengkap Sekolah
                </label>
                <input
                  type="text"
                  required
                  value={currentUnit.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  placeholder="Contoh: Jl. Tlogosari Raya II No. 52, Semarang"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Telepon / Email / Website (Opsional)
                </label>
                <input
                  type="text"
                  value={currentUnit.contactLine || ""}
                  onChange={(e) => updateField("contactLine", e.target.value)}
                  placeholder="Contoh: Telp: (024) 87654321 • Email: info@..."
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  value={currentUnit.city || ""}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder="Contoh: Semarang"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-2.5">
                <label
                  htmlFor={`signature-date-${activeUnit}`}
                  className="font-semibold text-m3-onSurface flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-m3-secondary shrink-0" />
                  <span>
                    Tanggal TTD Rapot ({RAPOT_KOP_UNITS.find((u) => u.key === activeUnit)?.shortLabel})
                  </span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id={`signature-date-${activeUnit}`}
                    type="date"
                    value={currentUnit.signatureDate || ""}
                    onChange={(e) => updateField("signatureDate", e.target.value)}
                    className="min-h-[40px] px-3 py-1.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                  />
                  <button
                    type="button"
                    onClick={() => updateField("signatureDate", "")}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceContainer cursor-pointer"
                  >
                    Otomatis Hari Ini
                  </button>
                  <button
                    type="button"
                    onClick={handleApplySignatureDateToAll}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
                    title="Terapkan tanggal TTD jenjang ini ke SD, TK, SMA, dan MTI"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>Samakan ke Semua Jenjang</span>
                  </button>
                </div>
                <p className="text-[11px] text-m3-onSurfaceVariant">
                  {(currentUnit.signatureDate || "").trim()
                    ? `Tampilan cetak: ${formatRapotDatePlaceFromISO(currentUnit.signatureDate, currentUnit.city || "Semarang")}`
                    : `Kosong = otomatis mengikuti tanggal hari ini (${getTodayRapotDatePlace(currentUnit.city || "Semarang")}).`}
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Judul Dokumen Rapot
                </label>
                <input
                  type="text"
                  required
                  value={currentUnit.documentTitle}
                  onChange={(e) => updateField("documentTitle", e.target.value)}
                  placeholder="Contoh: LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPOR)"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Jabatan Pimpinan Tanda Tangan
                </label>
                <input
                  type="text"
                  value={currentUnit.principalTitle || ""}
                  onChange={(e) => updateField("principalTitle", e.target.value)}
                  placeholder="Contoh: Kepala Sekolah SD Sahil"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Nama Pimpinan Default (Opsional)
                </label>
                <input
                  type="text"
                  value={currentUnit.principalName || ""}
                  onChange={(e) => updateField("principalName", e.target.value)}
                  placeholder="Kosongkan untuk pakai nama di editor rapot"
                  className="w-full px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
                />
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-m3-surfaceLow border-t border-m3-outline flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleResetUnit}
              disabled={saving}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceContainer cursor-pointer"
            >
              Reset Jenjang Ini
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-m3-surface border border-m3-outline text-m3-onSurface hover:bg-m3-surfaceContainer cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-m3-secondary hover:bg-m3-secondary/90 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Simpan Kop Sekolah</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
