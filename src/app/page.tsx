"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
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
    <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col justify-between p-4 sm:p-6 relative">
      <div className="flex items-center justify-between w-full max-w-md mx-auto pt-2">
        <div className="flex items-center gap-3 text-xs text-m3-onSurfaceVariant">
          <Link href="/dauroh" className="hover:text-m3-onSurface transition-colors duration-150 ease-academic py-2">
            Kajian &amp; Dauroh
          </Link>
          <span aria-hidden="true" className="text-m3-outline">/</span>
          <Link href="/ikhtibar" className="hover:text-m3-onSurface transition-colors duration-150 ease-academic py-2">
            Ikhtibar Arab
          </Link>
        </div>
        <ThemeToggle variant="icon" />
      </div>

      <main className="my-auto py-8 flex items-center justify-center">
        <div className="max-w-md w-full bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
          <div className="bg-mti-navy dark:bg-[#0B141D] px-6 py-8 text-center border-b border-m3-outline/20">
            <div className="w-16 h-16 bg-white/10 rounded-xl mx-auto flex items-center justify-center mb-4 p-2 border border-white/15">
              <Image src="/logo.png" alt="Logo MTI Sahabat Ilmu" width={56} height={56} className="object-contain" priority />
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">Portal Belajar Sahil</h1>
            <p className="text-[#D8EAF2] mt-1.5 text-xs font-normal">
              Sahabat Ilmu dan Ma&apos;had Ta&apos;shil Ilmu
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <h2 className="text-base font-semibold text-m3-onSurface mb-6">Masuk ke akun Anda</h2>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-username" className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  autoComplete="username"
                  className="w-full h-11 px-3.5 border border-m3-outline bg-m3-surface text-m3-onSurface rounded-xl focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none text-sm transition-colors duration-150 ease-academic"
                  placeholder="Masukkan username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    className="w-full h-11 px-3.5 pr-11 border border-m3-outline bg-m3-surface text-m3-onSurface rounded-xl focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none text-sm transition-colors duration-150 ease-academic"
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceLow transition-colors duration-150 ease-academic cursor-pointer"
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
                className="w-full h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:hover:bg-[#A6DAEF] text-white dark:text-m3-onPrimary font-medium px-4 rounded-xl transition-colors duration-150 ease-academic flex justify-center items-center gap-2 disabled:opacity-60 cursor-pointer text-sm mt-2"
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
        </div>
      </main>

      <footer className="text-center pb-2 text-xs text-m3-onSurfaceVariant">
        Portal Akademik Ma&apos;had Ta&apos;shil Ilmu
      </footer>

      <WhatsAppBotFloatingButton />
    </div>
  );
}
