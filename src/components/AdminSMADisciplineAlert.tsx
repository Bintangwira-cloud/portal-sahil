"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Megaphone, ArrowRight, ShieldAlert } from "lucide-react";
import { getSMADisciplineOverviewAction } from "@/app/actions/tausiyah-actions";

export function AdminSMADisciplineAlert() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadDiscipline() {
      try {
        const res = await getSMADisciplineOverviewAction(0);
        if (isMounted && res.success && res.data) {
          setData(res.data);
        }
      } catch (err) {
        console.error("Error loading SMA discipline for admin:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadDiscipline();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading || dismissed || !data) return null;

  const { stats, weekInfo } = data;
  const exceededCount = stats?.exceededCount || 0;
  const activeReminderCount = stats?.activeReminderCount ?? (exceededCount - (stats?.completedCount || 0));
  const pendingCount = stats?.pendingScheduleCount || 0;
  const completedCount = stats?.completedCount || 0;

  if (exceededCount === 0 || activeReminderCount === 0) return null;

  return (
    <div className="bg-m3-surface border border-m3-outline rounded-2xl p-4 sm:p-5 shadow-m3-1 mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-medium bg-m3-errorContainer text-m3-onErrorContainer">
                <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Tindakan kedisiplinan SMA</span>
              </span>
              <span className="text-xs text-m3-onSurfaceVariant">
                {weekInfo?.formattedRange || "Pekan ini"}
              </span>
            </div>
            <h3 className="font-semibold text-m3-onSurface text-sm sm:text-base">
              <span className="tabular-nums">{activeReminderCount}</span> santri SMA memiliki pengingat tugas tausiyah aktif (<span className="tabular-nums">{completedCount}</span> sudah selesai)
            </h3>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              {pendingCount > 0 ? (
                <>
                  <strong className="text-m3-tertiary font-medium tabular-nums">{pendingCount} santri</strong> belum dijadwalkan untuk mengisi tugas tausiyah di Masjid Baitul Muhsinin.
                </>
              ) : (
                "Seluruh santri yang melampaui batas toleransi sudah mendapat jadwal tausiyah di Masjid Baitul Muhsinin."
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-center shrink-0">
          <Link
            href="/dashboard/admin/data-kehadiran?tab=tausiyah"
            className="inline-flex items-center gap-2 h-10 px-4 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium text-xs rounded-xl transition-colors duration-150 ease-academic"
          >
            <span>Buka jadwal tausiyah</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="h-10 px-3 text-xs font-medium text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors duration-150 ease-academic cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
