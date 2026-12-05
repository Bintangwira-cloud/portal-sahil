"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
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
  ChevronRight,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  updateLeaveRequestStatusAction,
  updateScheduleRequestStatusAction,
  updateFeedbackStatusAction,
  ActionCenterSummary,
  ActionCategory
} from "@/app/actions/action-center-actions";
import { getCachedAdminActionItems, invalidateAdminActionItemsCache } from "@/lib/client/action-center-cache";
import { useToast } from "@/context/ToastContext";

interface AdminNotificationBellProps {
  variant?: "desktop" | "mobile" | "icon";
  className?: string;
  onCountChange?: (count: number) => void;
}

export function AdminNotificationBell({
  className = "",
  onCountChange,
}: AdminNotificationBellProps) {
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ActionCenterSummary | null>(null);
  const [activeTab, setActiveTab] = useState<"semua" | ActionCategory>("semua");
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const loadActionItems = useCallback(async (isSilent = false, force = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await getCachedAdminActionItems(force);
      if (res.success && res.data) {
        setData(res.data);
        if (onCountChange) {
          onCountChange(res.data.counts.total);
        }
      }
    } catch (err) {
      console.error("Gagal mengambil data notifikasi admin:", err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    loadActionItems();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadActionItems(true, true);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadActionItems]);

  const totalCount = data?.counts.total || 0;

  const handleLeaveAction = async (id: string, status: "disetujui" | "ditolak") => {
    setActionInProgress(id);
    try {
      const res = await updateLeaveRequestStatusAction({ id, status });
      if (res.success) {
        toast.success(res.message || `Izin santri telah ${status}.`);
        invalidateAdminActionItemsCache();
        loadActionItems(true, true);
      } else {
        toast.error(res.error || "Gagal memperbarui izin santri.");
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
        loadActionItems(true, true);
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
        loadActionItems(true, true);
      } else {
        toast.error(res.error || "Gagal memperbarui tiket.");
      }
    } finally {
      setActionInProgress(null);
    }
  };

  const filteredItems = (data?.items || []).filter((item) => {
    if (activeTab === "semua") return true;
    return item.category === activeTab;
  });

  return (
    <div className={`relative ${className}`} ref={popoverRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) loadActionItems(true);
        }}
        title="Pusat tindakan dan notifikasi admin"
        aria-label="Pusat tindakan dan notifikasi admin"
        className="relative w-9 h-9 rounded-lg bg-m3-surface border border-m3-outline flex items-center justify-center text-m3-onSurface hover:bg-m3-surfaceLow transition-colors duration-150 ease-academic cursor-pointer"
      >
        <Bell className={`w-4 h-4 ${totalCount > 0 ? "text-m3-tertiary" : ""}`} strokeWidth={1.5} />

        {totalCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-m3-error text-white text-[11px] font-medium font-mono tabular-nums rounded-full flex items-center justify-center border border-m3-surface">
            {totalCount > 9 ? "9+" : totalCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Pusat tindakan admin"
          className="absolute right-0 top-11 w-[92vw] max-w-sm sm:max-w-md bg-m3-surface border border-m3-outline rounded-2xl shadow-m3-3 z-[100] overflow-hidden flex flex-col max-h-[85vh]"
        >
          <div className="px-4 py-3.5 bg-mti-navy dark:bg-[#17232D] text-white flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-[#ECC254]" strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="text-sm font-semibold leading-tight flex items-center gap-2">
                  <span>Pusat tindakan admin</span>
                  {totalCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-m3-error text-white text-xs font-medium tabular-nums">
                      {totalCount}
                    </span>
                  )}
                </h4>
                <p className="text-xs text-[#D8EAF2]/80">
                  Pengajuan, jurnal, dan kendala KBM
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => loadActionItems(false, true)}
                disabled={loading}
                aria-label="Muat ulang notifikasi"
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#D8EAF2] flex items-center justify-center transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup daftar notifikasi"
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#D8EAF2] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="p-2 bg-m3-surfaceLow border-b border-m3-outline flex items-center gap-1 overflow-x-auto no-scrollbar text-xs">
            {[
              { id: "semua" as const, label: `Semua (${totalCount})` },
              { id: "izin" as const, label: `Izin (${data?.counts.leaves || 0})` },
              { id: "jurnal" as const, label: `Jurnal (${data?.counts.journals || 0})` },
              { id: "jadwal_muqorror" as const, label: `Jadwal (${data?.counts.scheduleRequests || 0})` },
              { id: "helpdesk" as const, label: `Helpdesk (${data?.counts.feedbacks || 0})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 ease-academic cursor-pointer tabular-nums ${
                  activeTab === tab.id
                    ? "bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-3 space-y-2.5 overflow-y-auto flex-1 max-h-[50vh] divide-y divide-m3-outline">
            {loading && !data ? (
              <div className="p-8 text-center text-xs text-m3-onSurfaceVariant flex flex-col items-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-m3-primary" strokeWidth={1.5} />
                <span>Memeriksa seluruh tugas operasional...</span>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-8 text-center text-m3-onSurfaceVariant flex flex-col items-center">
                <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-secondary flex items-center justify-center mb-2">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h5 className="font-semibold text-m3-onSurface text-sm">
                  Semua operasional tertib
                </h5>
                <p className="text-xs text-m3-onSurfaceVariant mt-1 max-w-[240px]">
                  Tidak ada permohonan tertunda atau jurnal kosong yang memerlukan tindakan.
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isWorking = actionInProgress === item.id;

                return (
                  <div key={item.id} className="pt-2.5 first:pt-0 pb-1 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center mt-0.5 bg-m3-primaryContainer text-m3-onPrimaryContainer">
                          {item.category === "izin" && <UserCheck className="w-3.5 h-3.5" strokeWidth={1.5} />}
                          {item.category === "jurnal" && <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />}
                          {item.category === "jadwal_muqorror" && <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />}
                          {item.category === "helpdesk" && <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        </div>

                        <div>
                          <h6 className="font-medium text-xs text-m3-onSurface leading-tight">
                            {item.title}
                          </h6>
                          <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      {item.priority === "high" && (
                        <span className="px-2 py-0.5 rounded bg-m3-errorContainer text-m3-onErrorContainer text-[11px] font-medium shrink-0">
                          Mendesak
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-m3-onSurface bg-m3-surfaceLow p-2.5 rounded-lg border border-m3-outline leading-relaxed">
                      {item.description}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                      <div className="text-xs text-m3-onSurfaceVariant flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{item.date}</span>
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        {item.category === "izin" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleLeaveAction(item.id, "ditolak")}
                              disabled={isWorking}
                              className="h-8 px-2.5 rounded-lg text-xs font-medium bg-m3-surfaceLow hover:bg-m3-errorContainer hover:text-m3-onErrorContainer text-m3-onSurface border border-m3-outline transition-colors cursor-pointer"
                            >
                              Tolak
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLeaveAction(item.id, "disetujui")}
                              disabled={isWorking}
                              className="h-8 px-3 rounded-lg text-xs font-medium bg-m3-secondary text-white hover:opacity-90 flex items-center gap-1 cursor-pointer"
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
                            className="h-8 px-3 rounded-lg text-xs font-medium bg-m3-secondary text-white hover:opacity-90 flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Ingatkan WA</span>
                          </a>
                        )}

                        {item.category === "jadwal_muqorror" && (
                          <>
                            {item.whatsappPhone && (
                              <a
                                href={`https://wa.me/${item.whatsappPhone.replace(/[^0-9]/g, "").replace(/^0/, "62")}?text=${item.whatsappDraft}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-8 px-2.5 rounded-lg text-xs font-medium bg-m3-surfaceLow border border-m3-outline text-m3-onSurface hover:bg-m3-outlineVariant flex items-center gap-1"
                              >
                                <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>WA</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleScheduleRequestAction(item.id, "disetujui")}
                              disabled={isWorking}
                              className="h-8 px-3 rounded-lg text-xs font-medium bg-mti-navy text-white hover:bg-mti-navyLight flex items-center gap-1 cursor-pointer"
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
                            className="h-8 px-3 rounded-lg text-xs font-medium bg-mti-navy text-white hover:bg-mti-navyLight flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Ditinjau</span>
                          </button>
                        )}

                        {item.actionUrl && (
                          <Link
                            href={item.actionUrl}
                            onClick={() => setIsOpen(false)}
                            className="w-8 h-8 rounded-lg bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline text-m3-onSurfaceVariant flex items-center justify-center transition-colors"
                            title="Buka halaman terkait"
                          >
                            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-3 bg-m3-surfaceLow border-t border-m3-outline flex items-center justify-between">
            <span className="text-xs text-m3-onSurfaceVariant">
              Sinkronisasi Firestore
            </span>
            <Link
              href="/dashboard/admin/notifikasi"
              onClick={() => setIsOpen(false)}
              className="text-xs font-medium text-m3-primary hover:underline flex items-center gap-1"
            >
              <span>Buka pusat tindakan</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
