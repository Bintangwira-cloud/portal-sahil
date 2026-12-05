"use client";

import { AdminLiveCharts } from "@/components/AdminLiveCharts";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PreviewPage() {
  return (
    <div className="min-h-screen bg-m3-background p-4 sm:p-6 lg:p-8 text-m3-onSurface">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 bg-m3-surface p-4 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="Kembali ke dashboard"
              className="w-10 h-10 rounded-xl bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface transition-colors duration-150 ease-academic border border-m3-outline flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            </Link>
            <div>
              <h1 className="text-base font-semibold text-m3-onSurface">
                Pratinjau ringkasan operasional
              </h1>
              <p className="text-xs text-m3-onSurfaceVariant">
                Statistik presensi, kas masuk, dan jurnal KBM Portal Belajar Sahil
              </p>
            </div>
          </div>
        </div>

        <AdminLiveCharts />
      </div>
    </div>
  );
}
