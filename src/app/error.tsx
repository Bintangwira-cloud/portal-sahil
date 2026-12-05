"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Error Caught by Boundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-m3-background flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-m3-surface rounded-2xl p-6 sm:p-8 shadow-m3-1 border border-m3-outline text-center">
        <div className="w-12 h-12 bg-m3-errorContainer text-m3-error rounded-xl flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6" strokeWidth={1.5} />
        </div>

        <span className="inline-block px-3 py-1 bg-m3-errorContainer text-m3-onErrorContainer text-xs font-medium rounded-lg">
          Terjadi gangguan sistem
        </span>

        <h1 className="text-xl font-semibold text-m3-onSurface mt-3 mb-2">
          Halaman sedang mengalami kendala
        </h1>

        <p className="text-m3-onSurfaceVariant text-sm leading-relaxed mb-6">
          Sistem mendeteksi kendala saat memuat data. Silakan muat ulang halaman atau kembali ke beranda dashboard.
        </p>

        {error.digest && (
          <div className="bg-m3-surfaceLow rounded-xl p-2.5 mb-6 text-xs font-mono text-m3-onSurfaceVariant border border-m3-outline truncate">
            Kode diagnosa: <span className="font-medium text-m3-onSurface">{error.digest}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            <span>Coba lagi</span>
          </button>

          <Link
            href="/dashboard"
            className="flex-1 h-11 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline font-medium px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic"
          >
            <Home className="w-4 h-4" strokeWidth={1.5} />
            <span>Ke beranda</span>
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-m3-outline text-xs text-m3-onSurfaceVariant">
          Portal Belajar Sahil • Yayasan Sahabat Ilmu &amp; MTI
        </div>
      </div>
    </div>
  );
}
