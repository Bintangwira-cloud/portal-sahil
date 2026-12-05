"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Loader2, ArrowUpRight, BookOpen, GraduationCap } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WhatsAppBotFloatingButton } from "@/components/WhatsAppBotFloatingButton";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, login, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const res = await login(username, password);
      if (res.success) {
        router.push("/dashboard");
      } else {
        setError(res.error || "Username atau password salah");
      }
    } catch {
      setError("Terjadi kesalahan saat masuk ke akun");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EDF1F6] dark:bg-m3-background text-m3-onSurface flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <Link
            href="/dauroh"
            className="px-3.5 py-2 rounded-full bg-[#F4F7FB] dark:bg-m3-surface text-xs font-medium text-m3-onSurfaceVariant hover:text-m3-onSurface border border-white/80 dark:border-m3-outline shadow-[4px_4px_10px_rgba(7,54,75,0.06),-4px_-4px_10px_rgba(255,255,255,0.85)] dark:shadow-m3-1 transition-colors duration-150 ease-academic"
          >
            Kajian &amp; Dauroh
          </Link>
          <Link
            href="/ikhtibar"
            className="px-3.5 py-2 rounded-full bg-[#F4F7FB] dark:bg-m3-surface text-xs font-medium text-m3-onSurfaceVariant hover:text-m3-onSurface border border-white/80 dark:border-m3-outline shadow-[4px_4px_10px_rgba(7,54,75,0.06),-4px_-4px_10px_rgba(255,255,255,0.85)] dark:shadow-m3-1 transition-colors duration-150 ease-academic"
          >
            Ikhtibar Arab
          </Link>
        </div>

        <div className="rounded-full bg-[#F4F7FB] dark:bg-m3-surface border border-white/80 dark:border-m3-outline shadow-[4px_4px_10px_rgba(7,54,75,0.06),-4px_-4px_10px_rgba(255,255,255,0.85)] dark:shadow-m3-1">
          <ThemeToggle variant="icon" />
        </div>
      </header>

      {/* Main Content */}
      <main className="my-auto py-6 sm:py-10 w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Brand Identity & Public Portal Shortcuts (Desktop) */}
        <section className="hidden lg:flex lg:col-span-6 flex-col gap-6 pr-4">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#F4F7FB] dark:bg-m3-surface border border-white/80 dark:border-m3-outline shadow-[3px_3px_8px_rgba(7,54,75,0.05),-3px_-3px_8px_rgba(255,255,255,0.85)] dark:shadow-none">
            <span className="w-2 h-2 rounded-full bg-mti-navy dark:bg-m3-primary" />
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">
              Sistem Akademik Terpadu
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-bold text-mti-navy dark:text-m3-onSurface tracking-tight leading-tight">
              Portal Belajar Sahil
            </h1>
            <p className="text-sm text-m3-onSurfaceVariant leading-relaxed max-w-md">
              Akses presensi harian, jadwal pelajaran, jurnal KBM, capaian tahsin &amp; tahfidz, serta buku rapot untuk santri, wali murid, dan asatidzah.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 max-w-md">
            <Link
              href="/dauroh"
              className="group p-4 rounded-2xl bg-[#F4F7FB] dark:bg-m3-surface border border-white/80 dark:border-m3-outline shadow-[5px_5px_12px_rgba(7,54,75,0.06),-5px_-5px_12px_rgba(255,255,255,0.85)] dark:shadow-m3-1 flex items-center justify-between transition-colors duration-150 ease-academic hover:bg-white dark:hover:bg-m3-surfaceLow"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-m3-onSurface">Kajian &amp; Dauroh</div>
                  <div className="text-xs text-m3-onSurfaceVariant">Pendaftaran, ujian, dan sertifikat</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-m3-onSurfaceVariant group-hover:text-m3-primary transition-colors" />
            </Link>

            <Link
              href="/ikhtibar"
              className="group p-4 rounded-2xl bg-[#F4F7FB] dark:bg-m3-surface border border-white/80 dark:border-m3-outline shadow-[5px_5px_12px_rgba(7,54,75,0.06),-5px_-5px_12px_rgba(255,255,255,0.85)] dark:shadow-m3-1 flex items-center justify-between transition-colors duration-150 ease-academic hover:bg-white dark:hover:bg-m3-surfaceLow"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-m3-onSurface">Ikhtibar Bahasa Arab</div>
                  <div className="text-xs text-m3-onSurfaceVariant">Tes penempatan &amp; evaluasi lisan</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-m3-onSurfaceVariant group-hover:text-m3-secondary transition-colors" />
            </Link>
          </div>
        </section>

        {/* Right: Soft-UI Login Card */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="bg-[#F4F7FB] dark:bg-m3-surface rounded-3xl p-6 sm:p-8 border border-white/90 dark:border-m3-outline shadow-[10px_10px_24px_rgba(7,54,75,0.09),-10px_-10px_24px_rgba(255,255,255,0.92)] dark:shadow-m3-2">
            {/* Brand Header inside Card */}
            <div className="flex items-center gap-3.5 pb-6 mb-6 border-b border-m3-outline/70">
              <div className="w-12 h-12 rounded-2xl bg-mti-navy dark:bg-[#0B141D] flex items-center justify-center p-2 shrink-0 shadow-[4px_4px_10px_rgba(7,54,75,0.18)]">
                <Image src="/logo.png" alt="Logo MTI Sahabat Ilmu" width={40} height={40} className="object-contain" priority />
              </div>
              <div>
                <h2 className="text-lg font-bold text-m3-onSurface tracking-tight">
                  Masuk ke Portal
                </h2>
                <p className="text-xs text-m3-onSurfaceVariant">
                  Sahabat Ilmu &amp; Ma&apos;had Ta&apos;shil Ilmu
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-username" className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1.5">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  autoComplete="username"
                  className="w-full h-11 px-4 rounded-xl bg-[#EBF0F5] dark:bg-m3-surfaceLow border border-m3-outline/80 shadow-[inset_2px_2px_5px_rgba(7,54,75,0.06),inset_-2px_-2px_5px_rgba(255,255,255,0.85)] dark:shadow-none text-m3-onSurface focus:bg-white dark:focus:bg-m3-surface focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none text-base sm:text-sm transition-colors duration-150 ease-academic"
                  placeholder="Masukkan username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    className="w-full h-11 px-4 pr-11 rounded-xl bg-[#EBF0F5] dark:bg-m3-surfaceLow border border-m3-outline/80 shadow-[inset_2px_2px_5px_rgba(7,54,75,0.06),inset_-2px_-2px_5px_rgba(255,255,255,0.85)] dark:shadow-none text-m3-onSurface focus:bg-white dark:focus:bg-m3-surface focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none text-base sm:text-sm transition-colors duration-150 ease-academic"
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-white/70 dark:hover:bg-m3-surface transition-colors duration-150 ease-academic cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 bg-m3-errorContainer text-m3-onErrorContainer text-xs font-medium rounded-xl border border-m3-error/25">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || loading}
                className="w-full h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:hover:bg-[#A6DAEF] text-white dark:text-m3-onPrimary font-semibold px-4 rounded-xl shadow-[0_6px_16px_rgba(7,54,75,0.22)] transition-colors duration-150 ease-academic flex justify-center items-center gap-2 disabled:opacity-60 cursor-pointer text-sm mt-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Memproses...</span>
                  </>
                ) : (
                  "Masuk ke dashboard"
                )}
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="text-center pb-2 text-xs text-m3-onSurfaceVariant">
        Portal Akademik Ma&apos;had Ta&apos;shil Ilmu
      </footer>

      <WhatsAppBotFloatingButton />
    </div>
  );
}
