"use client";

import { useEffect } from "react";
import { AlertOctagon, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Critical Root Layout Error:", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="min-h-screen bg-[#EDF1F6] flex items-center justify-center p-4 font-sans antialiased text-[#172B3A]">
        <div className="max-w-md w-full bg-[#F6F8FC] rounded-3xl p-6 sm:p-8 shadow-[10px_10px_24px_rgba(7,54,75,0.09),-10px_-10px_24px_rgba(255,255,255,0.92)] border border-[#DCE3EC] text-center">
          <div className="w-12 h-12 bg-[#FFDAD6] text-[#BA1A1A] rounded-xl flex items-center justify-center mx-auto mb-4">
            <AlertOctagon className="w-6 h-6" strokeWidth={1.5} />
          </div>

          <span className="inline-block px-3 py-1 bg-[#FFDAD6] text-[#410002] text-xs font-medium rounded-lg">
            Gangguan pada halaman utama
          </span>

          <h1 className="text-xl font-semibold text-[#172B3A] mt-3 mb-2">
            Terjadi kesalahan aplikasi
          </h1>

          <p className="text-[#586979] text-sm leading-relaxed mb-6">
            Aplikasi mengalami kendala pada level utama. Silakan muat ulang halaman.
          </p>

          {error.digest && (
            <div className="bg-[#F6F7F8] rounded-xl p-2.5 mb-6 text-xs font-mono text-[#586979] border border-[#DDE3E8] truncate">
              Digest: <span className="font-medium text-[#172B3A]">{error.digest}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="flex-1 h-11 bg-[#07364B] hover:bg-[#0B4C69] text-white font-medium px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
              <span>Muat ulang</span>
            </button>

            <a
              href="/dashboard"
              className="flex-1 h-11 bg-[#F6F7F8] hover:bg-[#EDF1F4] text-[#172B3A] border border-[#DDE3E8] font-medium px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150"
            >
              <Home className="w-4 h-4" strokeWidth={1.5} />
              <span>Beranda</span>
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
