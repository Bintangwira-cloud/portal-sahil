"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Megaphone, X, Edit3, Trash2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";

export function MadingBoard({ isAdmin = false }: { isAdmin?: boolean }) {
  const toast = useToast();
  const [mading, setMading] = useState<{ text: string; isActive: boolean; updatedAt: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [hidden, setHidden] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    const fetchMading = async () => {
      try {
        const db = getDb();
        if (!db) return;
        const snap = await getDoc(doc(db, "settings", "mading"));
        if (snap.exists()) {
          const data = snap.data() as any;
          setMading(data);
          setEditValue(data.text || "");

          if (!isAdmin) {
            const hiddenTime = localStorage.getItem("hideMading_" + data.updatedAt);
            if (hiddenTime) {
              setHidden(true);
            }
          }
        } else if (isAdmin) {
          setMading({ text: "", isActive: false, updatedAt: 0 });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMading();
  }, [isAdmin]);

  const handleHide = () => {
    if (mading) {
      localStorage.setItem("hideMading_" + mading.updatedAt, Date.now().toString());
    }
    setHidden(true);
  };

  const handleSave = async (active: boolean) => {
    try {
      setLoading(true);
      const db = getDb();
      if (!db) return;
      const newData = {
        text: editValue,
        isActive: active,
        updatedAt: Date.now()
      };
      await setDoc(doc(db, "settings", "mading"), newData);
      setMading(newData);
      setIsEditing(false);
      setHidden(false);
      toast.success(active ? "Pengumuman berhasil diterbitkan." : "Pengumuman berhasil dinonaktifkan.");
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan data pengumuman.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return null;

  if (isAdmin) {
    return (
      <div className="bg-m3-surface rounded-2xl p-5 shadow-m3-1 border border-m3-outline">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-m3-onSurface text-sm leading-tight truncate">
                Papan pengumuman
              </h3>
              <span className="text-xs text-m3-onSurfaceVariant block truncate">Mading digital Ma&apos;had</span>
            </div>
          </div>

          {!isEditing && (
            <div className="flex items-center gap-1.5 shrink-0">
              {mading?.isActive && mading.text && (
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  title="Tarik pengumuman"
                  className="flex items-center gap-1 h-8 px-2.5 text-m3-error bg-m3-errorContainer/50 hover:bg-m3-errorContainer rounded-lg text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Tarik</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                title="Edit pengumuman"
                className="flex items-center gap-1 h-8 px-2.5 text-m3-onPrimaryContainer bg-m3-primaryContainer/70 hover:bg-m3-primaryContainer rounded-lg text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Edit</span>
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="flex flex-col mt-2">
            <textarea
              aria-label="Isi teks pengumuman mading"
              className="w-full border border-m3-outline rounded-xl p-3 text-xs text-m3-onSurface focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 min-h-[92px] mb-2.5 outline-none bg-m3-surfaceLow"
              placeholder="Tulis pengumuman resmi di sini"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="h-9 px-3 text-m3-onSurfaceVariant text-xs font-medium hover:bg-m3-surfaceLow rounded-lg transition-colors duration-150 ease-academic cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="h-9 px-3.5 bg-mti-navy hover:bg-mti-navyLight text-white text-xs font-medium rounded-lg transition-colors duration-150 ease-academic flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Terbitkan</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            {mading?.isActive && mading.text ? (
              <div className="bg-m3-primaryContainer/35 border border-m3-outline p-3.5 rounded-xl text-m3-onSurface text-xs whitespace-pre-wrap leading-relaxed">
                {mading.text}
              </div>
            ) : (
              <div className="py-4 px-3 text-center text-m3-onSurfaceVariant text-xs border border-dashed border-m3-outline rounded-xl bg-m3-surfaceLow">
                Belum ada pengumuman aktif.
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (!mading?.isActive || hidden || !mading?.text) return null;

  return (
    <div className="bg-m3-surface rounded-2xl p-5 shadow-m3-1 border border-m3-outline relative">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-lg flex items-center justify-center">
            <Megaphone className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <h3 className="font-semibold text-m3-onSurface text-xs">Papan pengumuman</h3>
        </div>
        <button
          type="button"
          onClick={handleHide}
          aria-label="Tutup pengumuman ini"
          className="w-7 h-7 flex items-center justify-center text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceLow rounded-lg transition-colors duration-150 ease-academic cursor-pointer"
          title="Tutup pengumuman ini"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>
      <div className="bg-m3-primaryContainer/30 p-3.5 rounded-xl border border-m3-outline">
        <p className="text-m3-onSurface text-xs leading-relaxed whitespace-pre-wrap">
          {mading.text}
        </p>
      </div>
    </div>
  );
}
