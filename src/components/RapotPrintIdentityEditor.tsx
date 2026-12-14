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
  const [name, setName] = useState(student.name);
  const [nomorInduk, setNomorInduk] = useState(student.nomorInduk);
  const [address, setAddress] = useState(student.address);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(student.name);
    setNomorInduk(student.nomorInduk);
    setAddress(student.address);
  }, [student.studentId, student.name, student.nomorInduk, student.address]);

  if (!isAdmin) return null;

  const isDirty =
    name.trim() !== student.name.trim() ||
    nomorInduk.trim() !== student.nomorInduk.trim() ||
    address.trim() !== student.address.trim();

  const emitDraft = (nextName: string, nextNis: string, nextAddress: string) => {
    onDraftChange?.({
      ...student,
      name: nextName,
      nomorInduk: nextNis,
      address: nextAddress,
    });
  };

  const handleSave = async () => {
    if (name.trim().length < 2) {
      toast.warning("Nama santri minimal 2 karakter.");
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
        toast.error(res.error || "Gagal menyimpan identitas santri.");
        return;
      }

      onSaved(res.data);
      toast.success(res.message || "Identitas santri berhasil disimpan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="col-span-full pt-3 mt-1 border-t border-m3-outline">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-bold text-m3-onSurface flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-m3-tertiary" />
          Identitas &amp; NIS Santri (Tersimpan ke Database Utama)
        </span>
        <button
          type="button"
          onClick={handleSave}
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
