"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export type Role = "admin" | "guru" | "wali_kelas" | "pengajar_tahsina" | "siswa" | "wali_murid";

export interface User {
  id: string; // Document ID
  username: string; // NIS atau Username
  nomorInduk?: string; // Nomor Induk Rapot manual (diisi Admin)
  name: string;
  role: Role;
  category?: string; // e.g. "SMA" atau "MTI"
  className?: string; // Untuk siswa / wali kelas
  email?: string;
  phone?: string;
  address?: string;
  birthDate?: string;
  gender?: string;
  isTahfidz?: boolean;
  isWaliKelas?: boolean;
  waliKelasFor?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  updateUser: () => {},
  refreshSession: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // 1. Initial Session Verification from Server via HTTP-Only Cookie
  const checkSession = async () => {
    try {
      const res = await fetch("/api/auth/me", {
        method: "GET",
        headers: { "Cache-Control": "no-cache" }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error("Session verification error:", err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Clear any residual insecure localStorage auth from legacy versions
    try {
      localStorage.removeItem("sahil_user");
    } catch (e) {}

    checkSession();
  }, []);

  // 2. Server-side Login (Zero Client DB Queries)
  const login = async (username: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setLoading(false);
        return { success: false, error: data.error || "Username atau password salah" };
      }

      setUser(data.user);
      setLoading(false);
      return { success: true };
    } catch (err: any) {
      console.error("Login request failed:", err);
      setLoading(false);
      return { success: false, error: "Gagal terhubung ke server. Periksa koneksi internet." };
    }
  };

  // 3. Server-side Logout
  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
      try {
        localStorage.removeItem("sahil_user");
      } catch (e) {}
      if (typeof window !== "undefined") {
        window.location.href = "/";
      } else {
        router.push("/");
      }
    }
  };

  // 4. Update in-memory user state
  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    setUser({ ...user, ...data });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, refreshSession: checkSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
