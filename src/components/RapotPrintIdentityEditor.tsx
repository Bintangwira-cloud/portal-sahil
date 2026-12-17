"use client";

import React, { useEffect, useState } from "react";
import { Save, Loader2, UserCheck } from "lucide-react";
import { updateStudentPrintIdentityAction } from "@/app/actions/rapot-actions";
import { useToast } from "@/context/ToastContext";

export interface RapotEditableIdentity {
  studentId: string;
  name: string;
  username: string;
  nomorInduk: string;
  address: string;
}

interface RapotPrintIdentityEditorProps {
  student: RapotEditableIdentity;
  isAdmin: boolean;
  onDraftChange?: (draft: RapotEditableIdentity) => void;
  onSaved: (saved: { studentId: string; name: string; nomorInduk: string; address: string }) => void;
}

export function RapotPrintIdentityEditor({
  student,
  isAdmin,
  onDraftChange,
  onSaved,
}: RapotPrintIdentityEditorProps) {
  const toast = useToast();
  const [savedBaseline, setSavedBaseline] = useState({
    studentId: student.studentId,
    name: student.name,
    nomorInduk: student.nomorInduk,
    address: student.address,
  });
  const [name, setName] = useState(student.name);
  const [nomorInduk, setNomorInduk] = useState(student.nomorInduk);
  const [address, setAddress] = useState(student.address);
  const [saving, setSaving] = useState(false);

  // Sync baseline & fields only when switching to a different student (do not wipe edits echoed via onDraftChange)
  useEffect(() => {
    setSavedBaseline({
      studentId: student.studentId,
      name: student.name,
      nomorInduk: student.nomorInduk,
      address: student.address,
    });
    setName(student.name);
    setNomorInduk(student.nomorInduk);
    setAddress(student.address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student.studentId]);

  const isDirty =
    name.trim() !== savedBaseline.name.trim() ||
    nomorInduk.trim() !== savedBaseline.nomorInduk.trim() ||
    address.trim() !== savedBaseline.address.trim();

  const emitDraft = (nextName: string, nextNis: string, nextAddress: string) => {
    onDraftChange?.({
      ...student,
      name: nextName,
      nomorInduk: nextNis,
      address: nextAddress,
    });
  };

  const handleSave = async (silent = false) => {
    if (name.trim().length < 2) {
      if (!silent) toast.warning("Nama santri minimal 2 karakter.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateStudentPrintIdentityAction({
        studentId: student.studentId,
        name: name.trim(),
        nomorInduk: nomorInduk.trim(),
        address: address.trim(),
      });

      if (!res.success || !res.data) {
        if (!silent) toast.error(res.error || "Gagal menyimpan identitas santri.");
        return;
      }

      setSavedBaseline({
        studentId: res.data.studentId,
        name: res.data.name,
        nomorInduk: res.data.nomorInduk,
        address: res.data.address,
      });
      onSaved(res.data);
      if (!silent) toast.success(res.message || "Identitas santri berhasil disimpan ke Firebase.");
    } finally {
      setSaving(false);
    }
  };

  // Auto-save identity edits to Firebase after 900ms idle typing
  useEffect(() => {
    if (!isAdmin || !isDirty || saving || name.trim().length < 2) return;
    const timer = setTimeout(() => {
      void handleSave(true);
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, isDirty, saving, name, nomorInduk, address, student.studentId]);

  if (!isAdmin) return null;

  return (
    <div className="col-span-full pt-3 mt-1 border-t border-m3-outline">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-m3-onSurface flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-m3-tertiary" />
            Identitas &amp; NIS Santri (Tersimpan ke Database Utama)
          </span>
          <span className="text-[11px] font-medium text-m3-onSurfaceVariant">
            {saving
              ? "• Menyimpan otomatis ke Firebase..."
              : isDirty
                ? "• Menunggu simpan otomatis..."
                : "• Tersimpan di Firebase"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleSave(false)}
          disabled={saving || !isDirty}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-m3-tertiary hover:opacity-90 disabled:opacity-45 text-m3-onTertiary font-semibold text-xs transition cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Simpan Identitas</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
            Nomor Induk / NIS (Kosong = {student.username})
          </label>
          <input
            type="text"
            maxLength={40}
            value={nomorInduk}
            onChange={(e) => {
              const v = e.target.value;
              setNomorInduk(v);
              emitDraft(name, v, address);
            }}
            placeholder={`Default: ${student.username}`}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
            Nama Santri di Rapot
          </label>
          <input
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => {
              const v = e.target.value;
              setName(v);
              emitDraft(v, nomorInduk, address);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
            Alamat Santri (Opsional)
          </label>
          <input
            type="text"
            maxLength={300}
            value={address}
            onChange={(e) => {
              const v = e.target.value;
              setAddress(v);
              emitDraft(name, nomorInduk, v);
            }}
            placeholder="Alamat lengkap santri..."
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-m3-outline bg-m3-surface text-m3-onSurface text-base sm:text-xs"
          />
        </div>
      </div>
    </div>
  );
}
