"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getDb } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { User, Mail, Phone, MapPin, Calendar, Lock, Save, CheckCircle2, AlertCircle, Sun, Moon, Laptop, Palette, LogOut } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { getStandardRoleLabel } from "@/lib/utils/role";

export default function ProfilPage() {
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<"profil" | "password" | "tampilan">("profil");

  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || "");
  const [birthDate, setBirthDate] = useState(user?.birthDate || "");

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (!user) return <div className="p-4 text-sm text-m3-onSurfaceVariant">Memuat data pengguna...</div>;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const db = getDb();
      if (!db) throw new Error("Database tidak tersedia");

      const userRef = doc(db, "users", user.id);
      await updateDoc(userRef, { email, phone, address, birthDate });

      updateUser({ email, phone, address, birthDate });
      setMessage({ type: "success", text: "Profil berhasil diperbarui." });
    } catch (error: any) {
      console.error(error);
      setMessage({ type: "error", text: "Gagal memperbarui profil: " + error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "Konfirmasi password baru tidak cocok." });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui password");
      }

      setMessage({ type: "success", text: "Password berhasil diubah." });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error(error);
      setMessage({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-m3-surface border border-m3-outline p-6 sm:p-8 rounded-2xl shadow-m3-1 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-m3-surfaceLow rounded-full flex items-center justify-center shrink-0 border border-m3-outline">
            <User className="w-8 h-8 sm:w-9 sm:h-9 text-m3-onSurfaceVariant" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-m3-onSurface">{user.name}</h1>
            <p className="text-m3-onSurfaceVariant text-sm mt-0.5 flex items-center gap-2 flex-wrap">
              <span>{getStandardRoleLabel(user.role, (user as any).category, (user as any).isWaliKelas, (user as any).waliKelasFor)}</span>
              {user.className && <span>• {user.className}</span>}
            </p>
            <div className="mt-2 inline-block px-2.5 py-1 bg-m3-surfaceLow border border-m3-outline rounded-lg text-xs font-mono text-m3-onSurface">
              ID: {user.username}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="h-10 px-4 bg-m3-errorContainer hover:opacity-90 text-m3-onErrorContainer rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition-opacity duration-150 ease-academic cursor-pointer shrink-0 self-start sm:self-center"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.5} />
          <span>Keluar dari akun</span>
        </button>
      </div>

      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`p-4 rounded-xl flex items-center gap-3 text-sm ${
            message.type === "success"
              ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-secondary/30"
              : "bg-m3-errorContainer text-m3-onErrorContainer border border-m3-error/30"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} /> : <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
        <div role="tablist" aria-label="Pengaturan akun" className="flex border-b border-m3-outline overflow-x-auto no-scrollbar">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profil"}
            onClick={() => setActiveTab("profil")}
            className={`flex-1 h-12 px-4 text-center font-medium text-xs sm:text-sm transition-colors duration-150 ease-academic shrink-0 cursor-pointer ${
              activeTab === "profil"
                ? "text-m3-primary border-b-2 border-m3-primary bg-m3-primaryContainer/25"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            Informasi pribadi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "password"}
            onClick={() => setActiveTab("password")}
            className={`flex-1 h-12 px-4 text-center font-medium text-xs sm:text-sm transition-colors duration-150 ease-academic flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
              activeTab === "password"
                ? "text-m3-primary border-b-2 border-m3-primary bg-m3-primaryContainer/25"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            <Lock className="w-4 h-4" strokeWidth={1.5} />
            <span>Keamanan akun</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tampilan"}
            onClick={() => setActiveTab("tampilan")}
            className={`flex-1 h-12 px-4 text-center font-medium text-xs sm:text-sm transition-colors duration-150 ease-academic flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
              activeTab === "tampilan"
                ? "text-m3-primary border-b-2 border-m3-primary bg-m3-primaryContainer/25"
                : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
            }`}
          >
            <Palette className="w-4 h-4" strokeWidth={1.5} />
            <span>Tampilan &amp; tema</span>
          </button>
        </div>

        <div className="p-6 md:p-8">
          {activeTab === "profil" && (
            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="profil-email" className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                    <Mail className="w-4 h-4" strokeWidth={1.5} />
                    <span>Alamat email</span>
                  </label>
                  <input
                    id="profil-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                  />
                  <p className="text-xs text-m3-onSurfaceVariant">Dibutuhkan untuk pengingat jadwal harian.</p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profil-phone" className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                    <Phone className="w-4 h-4" strokeWidth={1.5} />
                    <span>Nomor WhatsApp (opsional)</span>
                  </label>
                  <input
                    id="profil-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08123456789"
                    className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm tabular-nums focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profil-birth" className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" strokeWidth={1.5} />
                    <span>Tanggal lahir (opsional)</span>
                  </label>
                  <input
                    id="profil-birth"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm tabular-nums focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label htmlFor="profil-address" className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" strokeWidth={1.5} />
                    <span>Alamat tempat tinggal (opsional)</span>
                  </label>
                  <textarea
                    id="profil-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Masukkan alamat lengkap"
                    rows={3}
                    className="w-full p-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none resize-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white px-6 rounded-xl font-medium text-sm flex items-center gap-2 transition-colors duration-150 ease-academic disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" strokeWidth={1.5} />
                  <span>{loading ? "Menyimpan..." : "Simpan perubahan"}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === "password" && (
            <form onSubmit={handleUpdatePassword} className="space-y-5 max-w-md mx-auto">
              <div className="space-y-1.5">
                <label htmlFor="old-pw" className="text-xs font-medium text-m3-onSurfaceVariant">Password saat ini</label>
                <input
                  id="old-pw"
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Masukkan password saat ini"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="new-pw" className="text-xs font-medium text-m3-onSurfaceVariant">Password baru</label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan password baru"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="confirm-pw" className="text-xs font-medium text-m3-onSurfaceVariant">Konfirmasi password baru</label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang password baru"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white px-6 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic disabled:opacity-50 cursor-pointer"
                >
                  <Lock className="w-4 h-4" strokeWidth={1.5} />
                  <span>{loading ? "Memperbarui..." : "Ubah password"}</span>
                </button>
              </div>

              <div className="pt-5 border-t border-m3-outline">
                <div className="p-4 rounded-xl bg-m3-errorContainer/35 border border-m3-error/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xs font-semibold text-m3-onSurface">Sesi perangkat</h2>
                    <p className="text-xs text-m3-onSurfaceVariant mt-0.5">Keluar dari akun di browser ini untuk mengamankan akses.</p>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="h-9 px-4 bg-m3-errorContainer text-m3-onErrorContainer rounded-lg text-xs font-medium shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === "tampilan" && (
            <div className="space-y-5 max-w-xl mx-auto">
              <div className="p-5 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-m3-onSurface">Tema antarmuka</h2>
                  <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                    Pilih tampilan siang atau malam sesuai kenyamanan membaca.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`p-4 rounded-xl border transition-colors duration-150 ease-academic flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      theme === "light"
                        ? "border-m3-primary bg-m3-primaryContainer/50 text-m3-onPrimaryContainer"
                        : "border-m3-outline bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
                    }`}
                  >
                    <Sun className="w-5 h-5" strokeWidth={1.5} />
                    <span className="font-medium text-xs">Mode terang</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`p-4 rounded-xl border transition-colors duration-150 ease-academic flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      theme === "dark"
                        ? "border-m3-primary bg-m3-primaryContainer/50 text-m3-onPrimaryContainer"
                        : "border-m3-outline bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
                    }`}
                  >
                    <Moon className="w-5 h-5" strokeWidth={1.5} />
                    <span className="font-medium text-xs">Mode malam</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme("system")}
                    className={`p-4 rounded-xl border transition-colors duration-150 ease-academic flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      theme === "system"
                        ? "border-m3-primary bg-m3-primaryContainer/50 text-m3-onPrimaryContainer"
                        : "border-m3-outline bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
                    }`}
                  >
                    <Laptop className="w-5 h-5" strokeWidth={1.5} />
                    <span className="font-medium text-xs">Ikuti sistem</span>
                  </button>
                </div>

                <div className="p-3 bg-m3-surface rounded-lg border border-m3-outline text-xs text-m3-onSurfaceVariant">
                  <span>Status aktif: </span>
                  <strong className="text-m3-onSurface font-medium">
                    {isDark ? "Mode malam" : "Mode terang"}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
