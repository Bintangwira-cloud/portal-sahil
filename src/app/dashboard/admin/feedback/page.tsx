"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { getDb } from "@/lib/firebase";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import {
  MessageSquare,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Clock,
  Search,
  ExternalLink,
  Trash2,
  Bot,
  User,
  Phone,
  Loader2,
} from "lucide-react";
import Link from "next/link";

interface UserFeedbackItem {
  id: string;
  senderPhone: string;
  senderName: string;
  senderRole: string;
  className?: string;
  category: "keluhan" | "kendala_teknis" | "saran" | "pertanyaan" | "umum" | string;
  message: string;
  aiResponse?: string;
  status: "baru" | "sedang_ditinjau" | "selesai" | string;
  timestamp: number;
  dateStr?: string;
}

export default function AdminFeedbackPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [feedbacks, setFeedbacks] = useState<UserFeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("semua");
  const [selectedStatus, setSelectedStatus] = useState<string>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Guard role admin
  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  // Realtime subscription to Firestore "user_feedback"
  useEffect(() => {
    const db = getDb();
    if (!db) return;

    const q = query(collection(db, "user_feedback"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as UserFeedbackItem[];
        setFeedbacks(items);
        setLoading(false);
      },
      (err) => {
        console.error("Gagal memuat feedback pengguna:", err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Update status feedback
  const handleUpdateStatus = async (
    id: string,
    newStatus: "baru" | "sedang_ditinjau" | "selesai"
  ) => {
    const db = getDb();
    if (!db) return;
    setActionLoadingId(id);
    try {
      await updateDoc(doc(db, "user_feedback", id), {
        status: newStatus,
        updatedAt: Date.now(),
      });
    } catch (err) {
      console.error("Gagal mengupdate status feedback:", err);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Hapus feedback
  const handleDelete = async (id: string) => {
    if (!window.confirm("Apakah antum yakin ingin menghapus catatan masukan ini?")) return;
    const db = getDb();
    if (!db) return;
    setActionLoadingId(id);
    try {
      await deleteDoc(doc(db, "user_feedback", id));
    } catch (err) {
      console.error("Gagal menghapus feedback:", err);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filtered List
  const filteredFeedbacks = feedbacks.filter((item) => {
    const matchCat =
      selectedCategory === "semua" ||
      item.category?.toLowerCase() === selectedCategory.toLowerCase();

    const matchStatus =
      selectedStatus === "semua" ||
      item.status?.toLowerCase() === selectedStatus.toLowerCase();

    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      item.senderName?.toLowerCase().includes(q) ||
      item.message?.toLowerCase().includes(q) ||
      item.senderPhone?.includes(q) ||
      item.senderRole?.toLowerCase().includes(q);

    return matchCat && matchStatus && matchSearch;
  });

  // Metrik Ringkasan
  const countBaru = feedbacks.filter((f) => f.status === "baru").length;
  const countKendala = feedbacks.filter(
    (f) => f.category === "kendala_teknis" || f.category === "keluhan"
  ).length;
  const countSaran = feedbacks.filter((f) => f.category === "saran").length;
  const countSelesai = feedbacks.filter((f) => f.status === "selesai").length;

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-m3-primary" strokeWidth={1.5} />
          <p className="text-sm font-medium text-m3-onSurfaceVariant">
            Memuat pusat masukan &amp; helpdesk
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mti-navy text-white shrink-0">
              <Bot className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-m3-onSurface sm:text-2xl">
                Pusat masukan &amp; helpdesk
              </h1>
              <p className="text-xs text-m3-onSurfaceVariant sm:text-sm">
                Keluhan, kendala teknis, dan saran pengguna yang diterima melalui bot WhatsApp Sahil.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://sahil-wa-bot.onrender.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-m3-outline bg-m3-surface px-3.5 text-xs font-medium text-m3-onSurface shadow-m3-1 hover:bg-m3-surfaceLow"
          >
            <span className="h-2 w-2 rounded-full bg-m3-secondary" />
            Status bot Render
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
          </a>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-m3-outline bg-m3-surface p-4 shadow-m3-1">
          <div className="flex items-center justify-between text-m3-onSurfaceVariant">
            <span className="text-xs font-medium">Antrean baru</span>
            <Clock className="h-4 w-4 text-m3-tertiary" strokeWidth={1.5} />
          </div>
          <div className="mt-2 text-2xl font-semibold text-m3-onSurface tabular-nums">
            {countBaru}
          </div>
          <p className="mt-0.5 text-xs text-m3-tertiary">
            Perlu ditinjau
          </p>
        </div>

        <div className="rounded-2xl border border-m3-outline bg-m3-surface p-4 shadow-m3-1">
          <div className="flex items-center justify-between text-m3-onSurfaceVariant">
            <span className="text-xs font-medium">Kendala / keluhan</span>
            <AlertTriangle className="h-4 w-4 text-m3-error" strokeWidth={1.5} />
          </div>
          <div className="mt-2 text-2xl font-semibold text-m3-onSurface tabular-nums">
            {countKendala}
          </div>
          <p className="mt-0.5 text-xs text-m3-error">
            Isu teknis dilaporkan
          </p>
        </div>

        <div className="rounded-2xl border border-m3-outline bg-m3-surface p-4 shadow-m3-1">
          <div className="flex items-center justify-between text-m3-onSurfaceVariant">
            <span className="text-xs font-medium">Saran &amp; ide fitur</span>
            <Lightbulb className="h-4 w-4 text-m3-primary" strokeWidth={1.5} />
          </div>
          <div className="mt-2 text-2xl font-semibold text-m3-onSurface tabular-nums">
            {countSaran}
          </div>
          <p className="mt-0.5 text-xs text-m3-primary">
            Usulan perbaikan portal
          </p>
        </div>

        <div className="rounded-2xl border border-m3-outline bg-m3-surface p-4 shadow-m3-1">
          <div className="flex items-center justify-between text-m3-onSurfaceVariant">
            <span className="text-xs font-medium">Telah selesai</span>
            <CheckCircle2 className="h-4 w-4 text-m3-secondary" strokeWidth={1.5} />
          </div>
          <div className="mt-2 text-2xl font-semibold text-m3-onSurface tabular-nums">
            {countSelesai}
          </div>
          <p className="mt-0.5 text-xs text-m3-secondary">
            Solusi diterapkan
          </p>
        </div>
      </div>

      {/* Toolbar Filter & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-m3-outline bg-m3-surface p-3.5 shadow-m3-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-m3-surfaceLow border border-m3-outline p-1 overflow-x-auto scrollbar-none max-w-full">
            {[
              { id: "semua", label: "Semua" },
              { id: "permintaan_pengingat", label: "Pengingat" },
              { id: "kendala_teknis", label: "Kendala" },
              { id: "keluhan", label: "Keluhan" },
              { id: "saran", label: "Saran" },
              { id: "pertanyaan", label: "Tanya" },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`h-8 rounded-lg px-2.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                  selectedCategory === tab.id
                    ? "bg-mti-navy text-white"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-m3-surfaceLow border border-m3-outline p-1">
            {[
              { id: "semua", label: "Semua status" },
              { id: "baru", label: "Baru" },
              { id: "sedang_ditinjau", label: "Ditinjau" },
              { id: "selesai", label: "Selesai" },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSelectedStatus(tab.id)}
                className={`h-8 rounded-lg px-2.5 text-xs font-medium cursor-pointer ${
                  selectedStatus === tab.id
                    ? "bg-m3-secondary text-m3-onSecondary"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-onSurfaceVariant" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Cari nama, keluhan, no HP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 rounded-xl border border-m3-outline bg-m3-surfaceLow pl-9 pr-3 text-base sm:text-xs text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus:border-m3-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Feedback Feed List */}
      <div className="space-y-3.5">
        {filteredFeedbacks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-m3-outline bg-m3-surfaceLow py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant">
              <MessageSquare className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-m3-onSurface">
              Belum ada masukan yang sesuai
            </h3>
            <p className="mt-1 text-xs text-m3-onSurfaceVariant">
              Keluhan atau saran baru dari WhatsApp bot otomatis tampil di halaman ini.
            </p>
          </div>
        ) : (
          filteredFeedbacks.map((item) => {
            const isKendala = item.category === "kendala_teknis";
            const isKeluhan = item.category === "keluhan";
            const isSaran = item.category === "saran";

            const catBadgeBg = isKendala
              ? "bg-m3-errorContainer text-m3-onErrorContainer"
              : isKeluhan
              ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
              : isSaran
              ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
              : "bg-m3-surfaceLow text-m3-onSurface border border-m3-outline";

            const statusBadgeBg =
              item.status === "selesai"
                ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                : item.status === "sedang_ditinjau"
                ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer";

            const cleanPhone = (item.senderPhone || "").replace(/[^0-9]/g, "");
            const waLink = cleanPhone ? `https://wa.me/${cleanPhone}` : "";

            const formattedTime = item.timestamp
              ? new Date(item.timestamp).toLocaleString("id-ID", {
                  timeZone: "Asia/Jakarta",
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : item.dateStr || "-";

            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-m3-outline bg-m3-surface p-4 shadow-m3-1 sm:p-5"
              >
                {/* Header Item */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-m3-outline pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant">
                      <User className="h-4 w-4" strokeWidth={1.5} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-m3-onSurface">
                          {item.senderName}
                        </h4>
                        <span className="rounded-md bg-m3-surfaceLow border border-m3-outline px-2 py-0.5 text-xs font-medium text-m3-onSurfaceVariant">
                          {item.senderRole}
                          {item.className && item.className !== "-" ? ` • ${item.className}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-m3-onSurfaceVariant tabular-nums">
                        <span>{formattedTime} WIB</span>
                        {item.senderPhone && (
                          <>
                            <span>•</span>
                            <span className="font-mono">{item.senderPhone}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${catBadgeBg}`}
                    >
                      {item.category.replace(/_/g, " ")}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusBadgeBg}`}
                    >
                      {item.status.replace("_", " ")}
                    </span>
                  </div>
                </div>

                {/* Message Content */}
                <div className="mt-3.5 space-y-3">
                  <div className="rounded-xl bg-m3-surfaceLow border border-m3-outline p-3 text-xs leading-relaxed text-m3-onSurface">
                    <span className="mb-1 block font-semibold text-m3-onSurfaceVariant">
                      Isi pesan / masukan pengguna:
                    </span>
                    <p className="whitespace-pre-wrap">{item.message}</p>
                  </div>

                  {item.aiResponse && (
                    <div className="rounded-xl border border-m3-outline bg-m3-secondaryContainer/35 p-3 text-xs leading-relaxed text-m3-onSurface">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold text-m3-secondary">
                        <Bot className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Jawaban &amp; arahan bot ke pengguna:</span>
                      </div>
                      <p className="whitespace-pre-wrap">{item.aiResponse}</p>
                    </div>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-m3-outline pt-3">
                  <div className="flex items-center gap-1.5">
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-m3-outline bg-m3-surfaceLow px-3 text-xs font-medium text-m3-secondary hover:bg-m3-secondaryContainer"
                      >
                        <Phone className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Hubungi via WA
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {item.status !== "sedang_ditinjau" && (
                      <button
                        type="button"
                        disabled={actionLoadingId === item.id}
                        onClick={() => handleUpdateStatus(item.id, "sedang_ditinjau")}
                        className="h-8 rounded-xl bg-m3-primaryContainer px-3 text-xs font-medium text-m3-onPrimaryContainer hover:opacity-90 cursor-pointer"
                      >
                        Tandai ditinjau
                      </button>
                    )}

                    {item.status !== "selesai" && (
                      <button
                        type="button"
                        disabled={actionLoadingId === item.id}
                        onClick={() => handleUpdateStatus(item.id, "selesai")}
                        className="h-8 rounded-xl bg-m3-secondary px-3 text-xs font-medium text-m3-onSecondary hover:opacity-95 cursor-pointer"
                      >
                        Tandai selesai
                      </button>
                    )}

                    {item.status === "selesai" && (
                      <button
                        type="button"
                        disabled={actionLoadingId === item.id}
                        onClick={() => handleUpdateStatus(item.id, "baru")}
                        className="h-8 rounded-xl border border-m3-outline bg-m3-surfaceLow px-3 text-xs font-medium text-m3-onSurface hover:bg-m3-outline/25 cursor-pointer"
                      >
                        Buka kembali
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={actionLoadingId === item.id}
                      onClick={() => handleDelete(item.id)}
                      aria-label="Hapus masukan"
                      className="rounded-xl p-2 text-m3-onSurfaceVariant hover:bg-m3-errorContainer hover:text-m3-onErrorContainer cursor-pointer"
                      title="Hapus masukan"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
