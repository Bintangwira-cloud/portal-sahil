"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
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
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowRight,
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

export function AdminActionCenterWidget() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ActionCenterSummary | null>(null);
  const [activeFilter, setActiveFilter] = useState<"semua" | ActionCategory>("semua");
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 8);
  }, []);

  const loadData = useCallback(async (silent = false, force = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await getCachedAdminActionItems(force);
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error("Gagal memuat tugas admin:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadData(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  const counts = data?.counts || { total: 0, leaves: 0, journals: 0, scheduleRequests: 0, feedbacks: 0 };
  const items = data?.items || [];

  const filteredItems = items.filter((item) => {
    if (activeFilter === "semua") return true;
    return item.category === activeFilter;
  });

  useEffect(() => {
    checkScroll();
    const handleResize = () => checkScroll();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [checkScroll, filteredItems]);

  const handleFilterChange = (filter: "semua" | ActionCategory) => {
    setActiveFilter(filter);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  const scroll = (direction: "left" | "right") => {
    if (sliderRef.current) {
      const scrollAmount = sliderRef.current.clientWidth * 0.75;
      sliderRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
      setTimeout(checkScroll, 350);
    }
  };

  const handleLeaveAction = async (id: string, status: "disetujui" | "ditolak") => {
    setActionInProgress(id);
    try {
      const res = await updateLeaveRequestStatusAction({ id, status });
      if (res.success) {
        toast.success(res.message || `Izin santri telah ${status}.`);
        invalidateAdminActionItemsCache();
        loadData(true, true);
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

  if (!loading && counts.total === 0) {
    return (
      <div className="bg-m3-surface border border-m3-outline rounded-2xl p-5 shadow-m3-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-secondary flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-m3-onSurface text-sm sm:text-base">
                Pusat tindakan admin: semua tertib
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-medium">
                Tidak ada antrean
              </span>
            </div>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              Tidak ada permohonan izin tertunda, jurnal kosong, atau pengajuan jadwal saat ini.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={() => loadData(false, true)}
            className="h-9 px-3 rounded-lg bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline text-m3-onSurface text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Periksa ulang</span>
          </button>
          <Link
            href="/dashboard/admin/notifikasi"
            className="h-9 px-3.5 rounded-lg bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <span>Riwayat arsip</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-m3-surface border border-m3-outline rounded-2xl shadow-m3-1 overflow-hidden">
      <div className="px-5 py-4 bg-mti-navy dark:bg-[#17232D] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 text-[#ECC254] border border-white/15 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-base leading-tight">
                Kotak tindakan admin
              </h2>
              <span className="px-2.5 py-0.5 rounded-md bg-m3-error text-white text-xs font-medium tabular-nums">
                {counts.total} perlu respons
              </span>
            </div>
            <p className="text-xs text-[#D8EAF2]/85 mt-0.5">
              Tinjau pengajuan santri, usulan jadwal ustadz, dan tindak lanjuti jurnal kosong.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => loadData(false, true)}
            disabled={loading}
            aria-label="Muat ulang daftar tindakan"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
          </button>
          <Link
            href="/dashboard/admin/notifikasi"
            className="h-9 px-3.5 rounded-lg bg-white text-mti-navy hover:bg-[#D8EAF2] text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <span>Buka layar penuh</span>
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </div>

      <div className="p-3 bg-m3-surfaceLow border-b border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 py-0.5 min-w-0">
          {[
            { id: "semua" as const, label: `Semua (${counts.total})`, icon: null },
            { id: "izin" as const, label: `Izin santri (${counts.leaves})`, icon: UserCheck },
            { id: "jurnal" as const, label: `Jurnal kosong (${counts.journals})`, icon: BookOpen },
            { id: "jadwal_muqorror" as const, label: `Muqorror & jadwal (${counts.scheduleRequests})`, icon: Calendar },
            { id: "helpdesk" as const, label: `Helpdesk (${counts.feedbacks})`, icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterChange(tab.id)}
                className={`h-8 px-3 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 ease-academic flex items-center gap-1.5 cursor-pointer tabular-nums ${
                  activeFilter === tab.id
                    ? "bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {filteredItems.length > 1 && (
          <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => scroll("left")}
              disabled={!canScrollLeft}
              aria-label="Geser ke kiri"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-m3-surface border border-m3-outline text-m3-onSurface hover:bg-m3-outlineVariant disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              disabled={!canScrollRight}
              aria-label="Geser ke kanan"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-m3-surface border border-m3-outline text-m3-onSurface hover:bg-m3-outlineVariant disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {filteredItems.length === 0 ? (
          <div className="py-8 text-center text-m3-onSurfaceVariant text-xs">
            Tidak ada tugas untuk kategori ini.
          </div>
        ) : (
          <div
            ref={sliderRef}
            onScroll={checkScroll}
            tabIndex={0}
            role="region"
            aria-label="Daftar kartu tindakan admin"
            className="flex gap-3.5 overflow-x-auto pb-2 pt-0.5 scroll-smooth snap-x snap-mandatory custom-scrollbar"
          >
            {filteredItems.map((item) => {
              const isWorking = actionInProgress === item.id;

              return (
                <div
                  key={item.id}
                  className="w-[280px] sm:w-[320px] md:w-[340px] shrink-0 snap-start bg-m3-surfaceLow border border-m3-outline rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer">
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
                        <span className="px-2 py-0.5 rounded-md bg-m3-errorContainer text-m3-onErrorContainer text-[11px] font-medium">
                          Mendesak
                        </span>
                      )}
                    </div>

                    <h3 className="font-medium text-m3-onSurface text-sm leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-m3-onSurfaceVariant mt-1">
                      {item.subtitle}
                    </p>

                    <p className="text-xs text-m3-onSurface bg-m3-surface p-2.5 rounded-lg border border-m3-outline mt-2.5 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-m3-outline flex items-center justify-between gap-2 flex-wrap">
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
                            className="h-8 px-2.5 rounded-lg text-xs font-medium bg-m3-surface border border-m3-outline hover:bg-m3-errorContainer hover:text-m3-onErrorContainer text-m3-onSurface transition-colors cursor-pointer"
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
                          <span>WA guru</span>
                        </a>
                      )}

                      {item.category === "jadwal_muqorror" && (
                        <>
                          {item.whatsappPhone && (
                            <a
                              href={`https://wa.me/${item.whatsappPhone.replace(/[^0-9]/g, "").replace(/^0/, "62")}?text=${item.whatsappDraft}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 px-2.5 rounded-lg text-xs font-medium bg-m3-surface border border-m3-outline text-m3-onSurface hover:bg-m3-outlineVariant flex items-center gap-1"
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
                          className="w-8 h-8 rounded-lg bg-m3-surface hover:bg-m3-outlineVariant border border-m3-outline text-m3-onSurfaceVariant flex items-center justify-center transition-colors"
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

            {filteredItems.length > 3 && (
              <div className="w-[180px] sm:w-[200px] shrink-0 snap-start bg-m3-surfaceLow border border-dashed border-m3-outline rounded-xl p-4 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="font-medium text-m3-onSurface text-xs tabular-nums">
                    +{filteredItems.length} tugas
                  </h4>
                  <p className="text-xs text-m3-onSurfaceVariant mt-0.5 leading-snug">
                    Tinjau seluruh daftar
                  </p>
                </div>
                <Link
                  href="/dashboard/admin/notifikasi"
                  className="h-8 px-3 rounded-lg bg-mti-navy text-white text-xs font-medium flex items-center gap-1"
                >
                  <span>Buka semua</span>
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
