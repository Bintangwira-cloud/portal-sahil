"use client";

import React, { useEffect, useState } from "react";
import { SlidersHorizontal, Loader2, RotateCcw, Save, X } from "lucide-react";
import { SDPredicateScale } from "@/types";
import { DEFAULT_SD_PREDICATE_SCALE, normalizeSDPredicateScale } from "@/lib/utils/rapot";
import { saveSDPredicateScaleAction } from "@/app/actions/rapot-actions";

interface SDPredicateScaleModalProps {
  isOpen: boolean;
  initialScale?: SDPredicateScale | null;
  onClose: () => void;
  onSaved: (updated: SDPredicateScale) => void;
}

export function SDPredicateScaleModal({
  isOpen,
  initialScale,
  onClose,
  onSaved,
}: SDPredicateScaleModalProps) {
  const [form, setForm] = useState<SDPredicateScale>(() =>
    normalizeSDPredicateScale(initialScale)
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setForm(normalizeSDPredicateScale(initialScale));
    setErrorMsg(null);
  }, [isOpen, initialScale]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await saveSDPredicateScaleAction({
        mumtazMurtafiMin: Number(form.mumtazMurtafiMin),
        mumtazMin: Number(form.mumtazMin),
        jayyidJiddanMin: Number(form.jayyidJiddanMin),
        jayyidMin: Number(form.jayyidMin),
        maqbulMin: Number(form.maqbulMin),
      });
      if (!res.success || !res.data) {
        setErrorMsg(res.error || "Gagal menyimpan acuan predikat.");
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

  const rows: Array<{
    key: keyof Pick<
      SDPredicateScale,
      "mumtazMurtafiMin" | "mumtazMin" | "jayyidJiddanMin" | "jayyidMin" | "maqbulMin"
    >;
    label: string;
    arabic: string;
    upperBound: number;
  }> = [
    { key: "mumtazMurtafiMin", label: "Mumtaz Murtafi' (A+)", arabic: "ممتاز مرتفع", upperBound: 100 },
    { key: "mumtazMin", label: "Mumtaz (A)", arabic: "ممتاز", upperBound: form.mumtazMurtafiMin - 1 },
    { key: "jayyidJiddanMin", label: "Jayyid Jiddan (B+)", arabic: "جيد جدا", upperBound: form.mumtazMin - 1 },
    { key: "jayyidMin", label: "Jayyid (B)", arabic: "جيد", upperBound: form.jayyidJiddanMin - 1 },
    { key: "maqbulMin", label: "Maqbul (C)", arabic: "مقبول", upperBound: form.jayyidMin - 1 },
  ];

  return (
    <div
      className="fixed inset-0 z-[220] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-sd-predicate-title"
      onClick={() => !saving && onClose()}
    >
      <div
        className="bg-m3-surface w-full max-w-lg rounded-2xl border border-m3-outline shadow-m3-3 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-m3-outline bg-m3-surfaceLow flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-m3-surface border border-m3-outline text-m3-onSurface">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 id="modal-sd-predicate-title" className="text-sm font-semibold text-m3-onSurface">
                Acuan Rentang Predikat Nilai SD
              </h3>
              <p className="text-[11px] text-m3-onSurfaceVariant">
                Atur batas minimal nilai masing-masing predikat rapot SD (Admin).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            className="p-1.5 rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2.5">
            {rows.map((r) => (
              <div
                key={r.key}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-m3-surfaceLow border border-m3-outline"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-m3-onSurface">{r.label}</p>
                  <p className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                    Rentang: {form[r.key]} – {Math.max(form[r.key], r.upperBound)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-m3-onSurfaceVariant">Min</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={form[r.key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [r.key]: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-20 px-2.5 py-1.5 text-sm font-semibold text-center bg-m3-surface border border-m3-outline rounded-lg text-m3-onSurface tabular-nums"
                  />
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-m3-surface border border-m3-outline">
              <div>
                <p className="text-xs font-semibold text-m3-onSurface">Rasib (D)</p>
                <p className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                  Otomatis di bawah Maqbul (&lt; {form.maqbulMin})
                </p>
              </div>
              <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums px-2.5 py-1 rounded-lg bg-m3-surfaceLow border border-m3-outline">
                0 – {Math.max(0, form.maqbulMin - 1)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setForm({ ...DEFAULT_SD_PREDICATE_SCALE })}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface bg-m3-surfaceLow border border-m3-outline rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-m3-secondary text-m3-onSecondary rounded-xl shadow-m3-1 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Simpan Acuan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
