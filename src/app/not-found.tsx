import Link from "next/link";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-m3-background flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-m3-surface rounded-2xl p-6 sm:p-8 shadow-m3-1 border border-m3-outline text-center">
        <div className="w-16 h-16 bg-m3-surfaceLow text-m3-primary border border-m3-outline rounded-xl flex items-center justify-center mx-auto mb-5">
          <span className="text-2xl font-semibold font-mono tabular-nums">404</span>
        </div>

        <h1 className="text-xl font-semibold text-m3-onSurface mb-2">
          Halaman tidak ditemukan
        </h1>

        <p className="text-m3-onSurfaceVariant text-sm leading-relaxed mb-6">
          Afwan, tautan atau halaman yang Anda tuju tidak tersedia atau telah dipindahkan.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/dashboard"
            className="flex-1 h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic"
          >
            <Home className="w-4 h-4" strokeWidth={1.5} />
            <span>Masuk dashboard</span>
          </Link>

          <Link
            href="/"
            className="flex-1 h-11 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline font-medium px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Halaman utama</span>
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-m3-outline text-xs text-m3-onSurfaceVariant">
          Portal Belajar Sahil • Yayasan Sahabat Ilmu
        </div>
      </div>
    </div>
  );
}
