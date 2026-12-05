"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Bell,
  CheckCircle2,
  Clock,
  BookOpen,
  Calendar,
  UserCheck,
  MessageSquare,
  Send,
  ExternalLink,
  RefreshCw,
  Check,
  Search,
} from "lucide-react";
import Link from "next/link";
import {
  updateLeaveRequestStatusAction,
  updateScheduleRequestStatusAction,
  updateFeedbackStatusAction,
  ActionCenterItem,
  ActionCenterSummary,
  ActionCategory
} from "@/app/actions/action-center-actions";
import { getCachedAdminActionItems, invalidateAdminActionItemsCache } from "@/lib/client/action-center-cache";
import { useToast } from "@/context/ToastContext";

export default function AdminNotifikasiPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ActionCenterSummary | null>(null);
  const [activeCategory, setActiveCategory] = useState<"semua" | ActionCategory>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const loadData = useCallback(async (silent = false, force = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await getCachedAdminActionItems(force);
      if (res.success && res.data) {
        setData(res.data);
      } else {
        toast.error(res.error || "Gagal memuat tugas admin.");
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menghubungi server.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadData(true, true);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  const counts = data?.counts || { total: 0, leaves: 0, journals: 0, scheduleRequests: 0, feedbacks: 0 };
  const items = data?.items || [];

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Category filter
      if (activeCategory !== "semua" && item.category !== activeCategory) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchSub = item.subtitle.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchApplicant = (item.applicantName || "").toLowerCase().includes(q);
        const matchClass = (item.className || "").toLowerCase().includes(q);
        if (!matchTitle && !matchSub && !matchDesc && !matchApplicant && !matchClass) {
          return false;
        }
      }
      return true;
    });
  }, [items, activeCategory, searchQuery]);

  const handleLeaveAction = async (id: string, status: "disetujui" | "ditolak") => {
    setActionInProgress(id);
    try {
      const res = await updateLeaveRequestStatusAction({ id, status });
      if (res.success) {
        toast.success(res.message || `Izin santri telah ${status}.`);
        invalidateAdminActionItemsCache();
        loadData(true, true);
      } else {
        toast.error(res.error || "Gagal memperbarui izin.");
      }
    } finally {
      setActionInProgress(null);
    }
  };

  const handleScheduleRequestAction = async (id: string, status: "disetujui" | "ditolak") => {
    setActionInProgress(id);
    try {
      const res = await updateScheduleRequestStatusAction({ id, status });
      if (res.success) {
        toast.success(res.message || `Pengajuan jadwal telah ${status}.`);
        invalidateAdminActionItemsCache();
        loadData(true, true);
      } else {
        toast.error(res.error || "Gagal memperbarui pengajuan jadwal.");
      }
    } finally {
      setActionInProgress(null);
    }
  };

  const handleFeedbackAction = async (id: string) => {
    setActionInProgress(id);
    try {
      const res = await updateFeedbackStatusAction({ id, status: "sedang_ditinjau" });
      if (res.success) {
        toast.success("Tiket masukan ditandai sedang ditinjau.");
        invalidateAdminActionItemsCache();
        loadData(true, true);
      } else {
        toast.error(res.error || "Gagal memperbarui tiket.");
      }
    } finally {
      setActionInProgress(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header Banner */}
      <div className="bg-mti-navy text-white rounded-2xl p-6 shadow-m3-1 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-m3-outline/20">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/10 text-[#ECC254] border border-white/15 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-semibold leading-tight">
                Pusat tindakan &amp; notifikasi admin
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-m3-error text-white text-xs font-medium tabular-nums">
                {counts.total} perlu tindakan
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              Ringkasan perizinan santri, usulan jadwal ustadz, follow-up jurnal kosong, dan tiket helpdesk.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => loadData(false, true)}
            disabled={loading}
            className="h-9 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-medium flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
            <span>Segarkan data</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveCategory("izin")}
          className={`p-4 rounded-2xl border text-left cursor-pointer ${
            activeCategory === "izin"
              ? "bg-m3-primaryContainer/50 border-m3-primary shadow-m3-1"
              : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">
              Izin santri
            </span>
            <div className="w-7 h-7 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
              <UserCheck className="w-4 h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
            {counts.leaves}
          </div>
          <p className="text-xs text-m3-primary font-medium mt-1.5">
            Menunggu persetujuan
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory("jurnal")}
          className={`p-4 rounded-2xl border text-left cursor-pointer ${
            activeCategory === "jurnal"
              ? "bg-m3-tertiaryContainer/60 border-m3-tertiary shadow-m3-1"
              : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">
              Jurnal kosong
            </span>
            <div className="w-7 h-7 rounded-lg bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center">
              <BookOpen className="w-4 h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
            {counts.journals}
          </div>
          <p className="text-xs text-m3-tertiary font-medium mt-1.5">
            Sesi hari ini belum lapor
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory("jadwal_muqorror")}
          className={`p-4 rounded-2xl border text-left cursor-pointer ${
            activeCategory === "jadwal_muqorror"
              ? "bg-m3-primaryContainer/50 border-m3-primary shadow-m3-1"
              : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">
              Muqorror &amp; jadwal
            </span>
            <div className="w-7 h-7 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
              <Calendar className="w-4 h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
            {counts.scheduleRequests}
          </div>
          <p className="text-xs text-m3-primary font-medium mt-1.5">
            Usulan asatidzah
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory("helpdesk")}
          className={`p-4 rounded-2xl border text-left cursor-pointer ${
            activeCategory === "helpdesk"
              ? "bg-m3-secondaryContainer/60 border-m3-secondary shadow-m3-1"
              : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">
              Helpdesk &amp; kendala
            </span>
            <div className="w-7 h-7 rounded-lg bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
              <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
            </div>
          </div>
          <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
            {counts.feedbacks}
          </div>
          <p className="text-xs text-m3-secondary font-medium mt-1.5">
            Tiket masukan baru
          </p>
        </button>
      </div>

      {/* Filter Toolbar & Search Bar */}
      <div className="bg-m3-surface border border-m3-outline rounded-2xl p-4 shadow-m3-1 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-m3-onSurfaceVariant" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Cari santri, ustadz, mapel, kelas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-4 rounded-xl bg-m3-surfaceLow border border-m3-outline text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto scrollbar-none text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveCategory("semua")}
            className={`h-8 px-3 rounded-xl cursor-pointer whitespace-nowrap ${
              activeCategory === "semua"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            Semua
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("izin")}
            className={`h-8 px-3 rounded-xl cursor-pointer whitespace-nowrap tabular-nums ${
              activeCategory === "izin"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            Izin ({counts.leaves})
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("jurnal")}
            className={`h-8 px-3 rounded-xl cursor-pointer whitespace-nowrap tabular-nums ${
              activeCategory === "jurnal"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            Jurnal ({counts.journals})
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("jadwal_muqorror")}
            className={`h-8 px-3 rounded-xl cursor-pointer whitespace-nowrap tabular-nums ${
              activeCategory === "jadwal_muqorror"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            Muqorror ({counts.scheduleRequests})
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("helpdesk")}
            className={`h-8 px-3 rounded-xl cursor-pointer whitespace-nowrap tabular-nums ${
              activeCategory === "helpdesk"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            Helpdesk ({counts.feedbacks})
          </button>
        </div>
      </div>

      {/* Daftar Kartu Tugas Utama */}
      <div className="space-y-3">
        {loading && !data ? (
          <div className="p-12 text-center text-m3-onSurfaceVariant flex flex-col items-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-m3-primary" strokeWidth={1.5} />
            <span className="text-xs font-medium">Memuat seluruh pengajuan dan rekap KBM...</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center text-m3-onSurfaceVariant bg-m3-surface border border-m3-outline rounded-2xl flex flex-col items-center shadow-m3-1">
            <div className="w-12 h-12 rounded-2xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" strokeWidth={1.5} />
            </div>
            <h4 className="font-semibold text-m3-onSurface text-base">
              Semua tugas sudah tertangani
            </h4>
            <p className="text-xs text-m3-onSurfaceVariant mt-1 max-w-sm">
              {searchQuery
                ? `Tidak ditemukan tugas yang sesuai dengan pencarian "${searchQuery}".`
                : "Seluruh permohonan santri telah ditindaklanjuti dan KBM hari ini tercatat rapi."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isWorking = actionInProgress === item.id;

              return (
                <div
                  key={item.id}
                  className="bg-m3-surface border border-m3-outline rounded-2xl p-5 flex flex-col justify-between shadow-m3-1 gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-medium ${
                          item.category === "izin"
                            ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                            : item.category === "jurnal"
                            ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                            : item.category === "jadwal_muqorror"
                            ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                            : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                        }`}
                      >
                        {item.category === "izin" && <UserCheck className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        {item.category === "jurnal" && <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        {item.category === "jadwal_muqorror" && <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        {item.category === "helpdesk" && <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        <span>
                          {item.category === "izin"
                            ? "Izin santri"
                            : item.category === "jurnal"
                            ? "Jurnal kosong"
                            : item.category === "jadwal_muqorror"
                            ? "Muqorror / jadwal"
                            : "Helpdesk"}
                        </span>
                      </span>

                      {item.priority === "high" && (
                        <span className="px-2.5 py-0.5 rounded-full bg-m3-errorContainer text-m3-onErrorContainer text-xs font-medium">
                          Mendesak
                        </span>
                      )}
                    </div>

                    <h4 className="font-semibold text-m3-onSurface text-sm sm:text-base leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-xs text-m3-onSurfaceVariant mt-1">
                      {item.subtitle}
                    </p>

                    <p className="text-xs text-m3-onSurface bg-m3-surfaceLow p-3 rounded-xl border border-m3-outline mt-3 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Card Footer & Tombol Tindakan */}
                  <div className="pt-3 border-t border-m3-outline flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs text-m3-onSurfaceVariant flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{item.date}</span>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      {item.category === "izin" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleLeaveAction(item.id, "ditolak")}
                            disabled={isWorking}
                            className="h-8 px-3 rounded-xl text-xs font-medium bg-m3-surfaceLow hover:bg-m3-errorContainer text-m3-onSurface hover:text-m3-onErrorContainer border border-m3-outline cursor-pointer"
                          >
                            Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLeaveAction(item.id, "disetujui")}
                            disabled={isWorking}
                            className="h-8 px-3.5 rounded-xl text-xs font-medium bg-m3-secondary hover:opacity-95 text-m3-onSecondary flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Setujui</span>
                          </button>
                        </>
                      )}

                      {item.category === "jurnal" && item.whatsappPhone && (
                        <a
                          href={`https://wa.me/${item.whatsappPhone.replace(/[^0-9]/g, "").replace(/^0/, "62")}?text=${item.whatsappDraft}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3.5 rounded-xl text-xs font-medium bg-m3-secondary hover:opacity-95 text-m3-onSecondary flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Chat WA guru</span>
                        </a>
                      )}

                      {item.category === "jadwal_muqorror" && (
                        <>
                          {item.whatsappPhone && (
                            <a
                              href={`https://wa.me/${item.whatsappPhone.replace(/[^0-9]/g, "").replace(/^0/, "62")}?text=${item.whatsappDraft}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 px-3 rounded-xl text-xs font-medium bg-m3-surfaceLow text-m3-onSurface border border-m3-outline hover:text-m3-secondary flex items-center gap-1"
                            >
                              <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>WA</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleScheduleRequestAction(item.id, "disetujui")}
                            disabled={isWorking}
                            className="h-8 px-3.5 rounded-xl text-xs font-medium bg-mti-navy hover:opacity-95 text-white flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Terapkan</span>
                          </button>
                        </>
                      )}

                      {item.category === "helpdesk" && (
                        <button
                          type="button"
                          onClick={() => handleFeedbackAction(item.id)}
                          disabled={isWorking}
                          className="h-8 px-3.5 rounded-xl text-xs font-medium bg-m3-secondary hover:opacity-95 text-m3-onSecondary flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Ditinjau</span>
                        </button>
                      )}

                      {item.actionUrl && (
                        <Link
                          href={item.actionUrl}
                          aria-label="Buka menu terkait"
                          className="w-8 h-8 rounded-xl bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurfaceVariant border border-m3-outline flex items-center justify-center"
                          title="Buka menu terkait"
                        >
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
