"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  LogOut,
  Download,
  X,
  Home,
  UserCheck,
  Calendar,
  BookOpen,
  FileText,
  User,
  Megaphone,
  Wallet,
  ChevronRight,
  ChevronDown,
  Menu,
  LayoutGrid,
  MessageSquare,
  Loader2,
  ClipboardCheck,
} from "lucide-react";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { getEquivalentClasses } from "@/lib/constants";
import Image from "next/image";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getStandardRoleLabel } from "@/lib/utils/role";
import { PortalAIChatWidget } from "@/components/PortalAIChatWidget";
import { AdminNotificationBell } from "@/components/AdminNotificationBell";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { useToast } from "@/context/ToastContext";

function getShortLabel(label: string): string {
  const map: Record<string, string> = {
    "Jadwal Pelajaran": "Jadwal",
    "Aktivitas Akademik": "Akademik",
    "Kalender Akademik": "Kalender",
    "Arsip Pembelajaran": "Arsip",
    "Data & Kehadiran": "Data & Absen",
    "Rapot Nilai": "Rapot",
    "Rapot Siswa": "Rapot",
    "Buku Rapot": "Rapot",
    "Kajian & Dauroh": "Dauroh",
    "Jurnal Belajar": "Akademik",
    "Presensi & Kehadiran": "Presensi",
    "Presensi Guru": "Presensi",
    "Direktori Jadwal": "Jadwal",
    "Rekap Absen Guru": "Absen Ustadz",
    "Rekap Absen Siswa": "Absen Siswa",
    "Data Pengguna": "Users",
    "Inventaris Sahil": "Inventaris",
    "Keuangan & Inventaris": "Keuangan",
    "Keuangan & SPP": "Keuangan",
    "Dauroh & Parenting": "Dauroh",
    "Info Tagihan": "Tagihan",
    "Mutabaah Tahfidz": "Tahfidz",
    "Pusat Masukan & Helpdesk": "Helpdesk",
    "Input Nilai Mapel": "Nilai Mapel",
  };
  return map[label] || label;
}

const MENU_ITEMS: {
  href: string;
  icon: JSX.Element;
  label: string;
  roles: string[];
  divider?: boolean;
  isTahfidzRequired?: boolean;
}[] = [
  { href: "/dashboard", icon: <Home className="h-4 w-4" strokeWidth={1.5} />, label: "Beranda", roles: ["admin", "guru", "wali_kelas", "pengajar_tahsina", "siswa", "wali_murid"] },

  // Admin
  { href: "/dashboard/admin/notifikasi", icon: <FileText className="h-4 w-4" strokeWidth={1.5} />, label: "Pusat Tindakan", roles: ["admin"], divider: true },
  { href: "/dashboard/admin/akademik", icon: <Calendar className="h-4 w-4" strokeWidth={1.5} />, label: "Akademik", roles: ["admin"] },
  { href: "/dashboard/admin/rapot", icon: <FileText className="h-4 w-4" strokeWidth={1.5} />, label: "Buku Rapot", roles: ["admin"] },
  { href: "/dashboard/guru/nilai-mapel", icon: <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />, label: "Input Nilai Mapel", roles: ["admin"] },
  { href: "/dashboard/admin/arsip-pembelajaran", icon: <BookOpen className="h-4 w-4" strokeWidth={1.5} />, label: "Arsip KBM", roles: ["admin"] },
  { href: "/dashboard/admin/data-kehadiran", icon: <UserCheck className="h-4 w-4" strokeWidth={1.5} />, label: "Kehadiran", roles: ["admin"] },
  { href: "/dashboard/admin/keuangan", icon: <Wallet className="h-4 w-4" strokeWidth={1.5} />, label: "Keuangan & Inventaris", roles: ["admin"], divider: true },
  { href: "/dashboard/admin/dauroh", icon: <Megaphone className="h-4 w-4" strokeWidth={1.5} />, label: "Dauroh", roles: ["admin"], divider: true },
  { href: "/dashboard/admin/feedback", icon: <MessageSquare className="h-4 w-4" strokeWidth={1.5} />, label: "Pusat Masukan & Helpdesk", roles: ["admin"] },

  // Pengajar Tahsina
  { href: "/dashboard/guru/absen?tab=students&class=Tahsina%20-%20Pra%20I'dad%20A", icon: <UserCheck className="h-4 w-4" strokeWidth={1.5} />, label: "Absen Tahsina", roles: ["pengajar_tahsina"] },

  // Ustadz & Wali Kelas
  { href: "/dashboard/guru/absen?tab=students", icon: <UserCheck className="h-4 w-4" strokeWidth={1.5} />, label: "Absensi Kelas Binaan", roles: ["wali_kelas"] },
  { href: "/dashboard/guru/akademik", icon: <BookOpen className="h-4 w-4" strokeWidth={1.5} />, label: "Akademik", roles: ["guru", "wali_kelas"] },
  { href: "/dashboard/guru/jadwal", icon: <Calendar className="h-4 w-4" strokeWidth={1.5} />, label: "Jadwal", roles: ["guru", "wali_kelas"] },
  { href: "/dashboard/guru/absen", icon: <UserCheck className="h-4 w-4" strokeWidth={1.5} />, label: "Presensi Guru", roles: ["guru", "wali_kelas"] },
  { href: "/dashboard/guru/nilai-mapel", icon: <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />, label: "Input Nilai Mapel", roles: ["guru", "wali_kelas"] },
  { href: "/dashboard/guru/rapot-sd", icon: <FileText className="h-4 w-4" strokeWidth={1.5} />, label: "Buku Rapot", roles: ["guru", "wali_kelas"], divider: true },
  { href: "/dashboard/guru/mutabaah", icon: <BookOpen className="h-4 w-4" strokeWidth={1.5} />, label: "Tahfidz", roles: ["guru", "wali_kelas"], isTahfidzRequired: true, divider: true },

  // Siswa
  { href: "/dashboard/siswa/jadwal", icon: <Calendar className="h-4 w-4" strokeWidth={1.5} />, label: "Jadwal", roles: ["siswa"] },
  { href: "/dashboard/siswa/akademik", icon: <BookOpen className="h-4 w-4" strokeWidth={1.5} />, label: "Akademik", roles: ["siswa"] },
  { href: "/dashboard/siswa/rapot", icon: <FileText className="h-4 w-4" strokeWidth={1.5} />, label: "Rapot", roles: ["siswa"] },
  { href: "/dashboard/siswa/dauroh", icon: <Megaphone className="h-4 w-4" strokeWidth={1.5} />, label: "Dauroh", roles: ["siswa"] },
  { href: "/dashboard/siswa/keuangan", icon: <Wallet className="h-4 w-4" strokeWidth={1.5} />, label: "Tagihan", roles: ["siswa"] },

  // Wali Murid
  { href: "/dashboard/siswa/jadwal", icon: <Calendar className="h-4 w-4" strokeWidth={1.5} />, label: "Jadwal", roles: ["wali_murid"] },
  { href: "/dashboard/siswa/akademik", icon: <BookOpen className="h-4 w-4" strokeWidth={1.5} />, label: "Akademik", roles: ["wali_murid"] },
  { href: "/dashboard/siswa/rapot", icon: <FileText className="h-4 w-4" strokeWidth={1.5} />, label: "Rapot", roles: ["wali_murid"] },
  { href: "/dashboard/siswa/dauroh", icon: <Megaphone className="h-4 w-4" strokeWidth={1.5} />, label: "Dauroh", roles: ["wali_murid"] },
  { href: "/dashboard/siswa/keuangan", icon: <Wallet className="h-4 w-4" strokeWidth={1.5} />, label: "Tagihan", roles: ["wali_murid"] }
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDesktopProfileOpen, setIsDesktopProfileOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [pendingTasks, setPendingTasks] = useState(0);

  const [keuanganEnabled, setKeuanganEnabled] = useState(false);
  const [betaTesters, setBetaTesters] = useState<string[]>([]);
  const bottomTabRefs = useRef<(HTMLElement | null)[]>([]);
  const [bottomPillStyle, setBottomPillStyle] = useState({ left: 0, width: 0, ready: false });
  const [isBottomPressed, setIsBottomPressed] = useState(false);

  useEffect(() => {
    setIsMobileDrawerOpen(false);
    setIsMoreMenuOpen(false);
    setIsProfileMenuOpen(false);
    setIsDesktopProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const updateBottomPill = () => {
      if (!user) return;
      const visible = MENU_ITEMS.filter((item) => {
        if (!item.roles.includes(user.role)) return false;
        if (item.isTahfidzRequired && (user.role === "guru" || user.role === "wali_kelas") && !(user as any).isTahfidz) return false;
        if (item.href === "/dashboard/siswa/keuangan") {
          const isBeta = betaTesters.includes(user?.email || "") || betaTesters.includes(user?.id || "");
          if (!keuanganEnabled && !isBeta) return false;
        }
        return true;
      });
      const checkActive = (href: string) => {
        const cleanHref = href.split("?")[0];
        if (pathname === href || pathname === cleanHref) return true;
        if (href.includes("/rapot") && pathname.includes("/rapot")) return true;
        return false;
      };
      let activeIdx = -1;
      if (visible.length <= 5) {
        activeIdx = visible.findIndex((m) => checkActive(m.href));
      } else {
        activeIdx = visible.slice(0, 4).findIndex((m) => checkActive(m.href));
        if (activeIdx === -1 && visible.slice(4).some((m) => checkActive(m.href))) {
          activeIdx = 4;
        }
      }
      const target = activeIdx >= 0 ? bottomTabRefs.current[activeIdx] : null;
      if (target) {
        setBottomPillStyle({ left: target.offsetLeft, width: target.offsetWidth, ready: true });
      } else {
        setBottomPillStyle((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      }
    };

    const raf = requestAnimationFrame(updateBottomPill);
    window.addEventListener("resize", updateBottomPill);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateBottomPill);
    };
  }, [pathname, user, keuanganEnabled, betaTesters]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileDrawerOpen(false);
        setIsMoreMenuOpen(false);
        setIsProfileMenuOpen(false);
        setIsDesktopProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    const CACHE_KEY = "sahil_keuangan_ui_flag_v1";
    const CACHE_TTL_MS = 5 * 60 * 1000;
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Date.now() - Number(parsed.ts || 0) < CACHE_TTL_MS) {
          setKeuanganEnabled(!!parsed.keuanganEnabled);
          setBetaTesters(Array.isArray(parsed.betaTesters) ? parsed.betaTesters : []);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }

    const db = getDb();
    if (!db) return;
    let cancelled = false;
    getDoc(doc(db, "settings", "keuangan"))
      .then((docSnap) => {
        if (cancelled || !docSnap.exists()) return;
        const data = docSnap.data();
        const enabled = !!data.keuanganEnabled;
        const testers = Array.isArray(data.betaTesters) ? data.betaTesters : [];
        setKeuanganEnabled(enabled);
        setBetaTesters(testers);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), keuanganEnabled: enabled, betaTesters: testers }));
        } catch {
          // Ignore storage errors
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.log("SW registration failed:", err));
    }

    if ((window as any).deferredPrompt) {
      setDeferredPrompt((window as any).deferredPrompt);
    }
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      (window as any).deferredPrompt = e;
    };
    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } else {
      toast.info(
        "iOS: tekan ikon Share lalu pilih Add to Home Screen. Android: buka menu browser lalu pilih Tambahkan ke Layar Utama.",
        "Pasang aplikasi"
      );
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchPendingTasks = async () => {
      if (user?.role !== "siswa") return;
      const db = getDb();
      if (!db) return;
      try {
        const equivalents = getEquivalentClasses(user.className || "");
        if (equivalents.length === 0) {
          setPendingTasks(0);
          return;
        }
        const q = query(
          collection(db, "assignments"),
          where("targetClass", "in", equivalents),
          where("status", "==", "aktif")
        );
        const snap = await getDocs(q);

        const ansSnap = await getDocs(
          query(collection(db, "student_answers"), where("studentId", "==", user.id))
        );
        const submittedIds = new Set(ansSnap.docs.map((d) => d.data().assignmentId));

        let count = 0;
        snap.forEach((d) => {
          if (!submittedIds.has(d.id)) count++;
        });
        setPendingTasks(count);
      } catch (err) {
        console.error("Failed to fetch pending tasks badge", err);
      }
    };
    if (user) {
      fetchPendingTasks();
    }
  }, [user]);

  if (loading || !user) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 min-h-screen bg-m3-background">
        <Loader2 className="h-7 w-7 text-m3-primary animate-spin" strokeWidth={1.5} />
        <span className="text-xs font-medium text-m3-onSurfaceVariant">Memuat portal...</span>
      </div>
    );
  }

  const visibleMenu = MENU_ITEMS.filter((item) => {
    if (!item.roles.includes(user.role)) return false;
    if (item.isTahfidzRequired && (user.role === "guru" || user.role === "wali_kelas") && !(user as any).isTahfidz) return false;

    if (item.href === "/dashboard/siswa/keuangan") {
      const isBeta = betaTesters.includes(user?.email || "") || betaTesters.includes(user?.id || "");
      if (!keuanganEnabled && !isBeta) {
        return false;
      }
    }

    return true;
  });

  const isItemActive = (href: string) => {
    const cleanHref = href.split("?")[0];
    if (pathname === href || pathname === cleanHref) return true;
    if (href.includes("/rapot") && pathname.includes("/rapot")) return true;
    return false;
  };

  const renderDesktopMenu = () => {
    return (
      <nav aria-label="Navigasi utama" className="flex-1 min-h-0 overflow-y-auto py-3 px-3 space-y-1 custom-scrollbar">
        {visibleMenu.map((item, index) => {
          const isActive = isItemActive(item.href);
          return (
            <React.Fragment key={index}>
              {item.divider && (
                <div className="my-2 px-2">
                  <div className="h-px bg-m3-outline/70 dark:bg-white/10 w-full" />
                </div>
              )}
              <Link
                href={item.href}
                title={isSidebarCollapsed ? item.label : undefined}
                className={`relative flex items-center ${
                  isSidebarCollapsed ? "justify-center" : "justify-between px-3"
                } h-10 rounded-xl transition-colors duration-150 ease-academic group ${
                  isActive
                    ? "bg-white text-mti-navy font-semibold shadow-[4px_4px_12px_rgba(7,54,75,0.08),-4px_-4px_12px_rgba(255,255,255,0.95)] border border-white dark:bg-white/15 dark:text-white dark:border-white/15 dark:shadow-none"
                    : "text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-[#D8EAF2]/85 dark:hover:bg-white/10 dark:hover:text-white border border-transparent"
                }`}
              >
                <div className={`flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-2.5"} min-w-0`}>
                  <span className={`w-5 flex items-center justify-center shrink-0 ${isActive ? "text-mti-navy dark:text-[#ECC254]" : "text-m3-onSurfaceVariant group-hover:text-mti-navy dark:text-[#D8EAF2]/75 dark:group-hover:text-white"}`}>
                    {item.icon}
                  </span>
                  {!isSidebarCollapsed && (
                    <span className="text-sm truncate">
                      {item.label}
                    </span>
                  )}
                </div>
                {!isSidebarCollapsed && (item.href.includes("/akademik") || item.href.includes("/notifikasi")) && pendingTasks > 0 && (
                  <span className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${isActive ? "text-mti-navy dark:text-[#ECC254]" : "text-m3-primary dark:text-[#ECC254]"}`}>
                    {pendingTasks}
                  </span>
                )}
                {isSidebarCollapsed && (item.href.includes("/akademik") || item.href.includes("/notifikasi")) && pendingTasks > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#ECC254] rounded-full" />
                )}
              </Link>
            </React.Fragment>
          );
        })}

        <div className="my-2 px-2">
          <div className="h-px bg-m3-outline/70 dark:bg-white/10 w-full" />
        </div>
        <Link
          href="/dashboard/profil"
          title={isSidebarCollapsed ? "Edit Profil" : undefined}
          className={`flex items-center ${
            isSidebarCollapsed ? "justify-center" : "justify-between px-3"
          } h-10 rounded-xl transition-colors duration-150 ease-academic group ${
            pathname === "/dashboard/profil"
              ? "bg-white text-mti-navy font-semibold shadow-[4px_4px_12px_rgba(7,54,75,0.08),-4px_-4px_12px_rgba(255,255,255,0.95)] border border-white dark:bg-white/15 dark:text-white dark:border-white/15 dark:shadow-none"
              : "text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-[#D8EAF2]/85 dark:hover:bg-white/10 dark:hover:text-white border border-transparent"
          }`}
        >
          <div className={`flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-2.5"}`}>
            <span className={`w-5 flex items-center justify-center shrink-0 ${pathname === "/dashboard/profil" ? "text-mti-navy dark:text-[#ECC254]" : "text-m3-onSurfaceVariant group-hover:text-mti-navy dark:text-[#D8EAF2]/75 dark:group-hover:text-white"}`}>
              <User className="h-4 w-4" strokeWidth={1.5} />
            </span>
            {!isSidebarCollapsed && <span className="text-sm">Profil &amp; Pengaturan</span>}
          </div>
        </Link>
      </nav>
    );
  };

  return (
    <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col md:flex-row w-full max-w-[100vw] overflow-x-hidden">
      {/* Sidebar Desktop */}
      <aside
        className={`hidden md:flex ${
          isSidebarCollapsed ? "w-20" : "w-64"
        } bg-m3-surface dark:bg-[#0F1722] flex-col fixed inset-y-0 left-0 z-20 text-m3-onSurface dark:text-white transition-[width] duration-200 ease-academic border-r border-white/90 dark:border-white/5 shadow-m3-1`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          aria-label={isSidebarCollapsed ? "Perluas sidebar" : "Perkecil sidebar"}
          className="absolute -right-3.5 top-16 w-7 h-7 bg-white dark:bg-m3-surface text-m3-onSurface hover:bg-[#F4F7FB] dark:hover:bg-m3-surfaceLow rounded-full flex items-center justify-center border border-white dark:border-m3-outline z-30 cursor-pointer transition-colors duration-150 ease-academic shadow-[3px_3px_10px_rgba(7,54,75,0.12),-2px_-2px_8px_rgba(255,255,255,0.9)] dark:shadow-none"
        >
          <ChevronRight className={`w-4 h-4 transition-transform duration-200 ease-academic ${isSidebarCollapsed ? "" : "rotate-180"}`} strokeWidth={1.5} />
        </button>

        <Link
          href="/dashboard"
          className={`px-4 py-5 flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-3"} border-b border-m3-outline/60 dark:border-white/10 shrink-0 hover:bg-white/50 dark:hover:bg-white/5 transition-colors duration-150 ease-academic`}
        >
          <Image src="/logo.png" alt="Logo MTI Sahabat Ilmu" width={36} height={36} className="w-9 h-9 object-contain shrink-0" />
          {!isSidebarCollapsed && (
            <div className="min-w-0">
              <span className="text-sm font-bold text-mti-navy dark:text-white leading-tight block truncate">Portal Belajar Sahil</span>
              <span className="text-[11px] text-m3-onSurfaceVariant dark:text-[#D8EAF2]/80 block truncate">Sahabat Ilmu &amp; MTI</span>
            </div>
          )}
        </Link>

        {renderDesktopMenu()}

        <div className={`p-3 mt-auto border-t border-m3-outline/60 dark:border-white/10 shrink-0 space-y-1.5 ${isSidebarCollapsed ? "flex flex-col items-center" : ""}`}>
          <ThemeToggle variant="button" isCollapsed={isSidebarCollapsed} />

          <button
            type="button"
            onClick={handleInstallClick}
            title={isSidebarCollapsed ? "Install Aplikasi" : undefined}
            className={`flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-2.5"} w-full h-9 px-3 text-xs font-medium text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-[#D8EAF2] dark:hover:text-white dark:hover:bg-white/10 rounded-xl transition-colors duration-150 ease-academic cursor-pointer`}
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            {!isSidebarCollapsed && <span>Pasang aplikasi</span>}
          </button>

          <button
            type="button"
            onClick={logout}
            title={isSidebarCollapsed ? "Keluar dari akun" : undefined}
            className={`flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-2.5"} w-full h-9 px-3 text-xs font-medium text-m3-error hover:bg-m3-errorContainer/50 dark:text-[#FFB4AB] dark:hover:text-white dark:hover:bg-white/10 rounded-xl transition-colors duration-150 ease-academic cursor-pointer`}
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            {!isSidebarCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 transition-[margin] duration-200 ease-academic ${isSidebarCollapsed ? "md:ml-20" : "md:ml-64"}`}>
        {/* Top Header Mobile */}
        <header className="md:hidden sticky top-0 z-30 h-14 bg-m3-surface/95 dark:bg-[#0F1722]/95 backdrop-blur-sm border-b border-white/85 dark:border-white/5 shadow-m3-1 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="w-10 h-10 -ml-2 text-m3-onSurface hover:bg-m3-surfaceLow rounded-lg flex items-center justify-center transition-colors duration-150 ease-academic cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <Link href="/dashboard" className="flex items-center gap-2 min-w-0">
              <Image src="/logo.png" alt="Logo MTI Sahabat Ilmu" width={28} height={28} className="w-7 h-7 object-contain shrink-0" />
              <span className="text-sm font-semibold text-m3-onSurface truncate">Portal Sahil</span>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-sahil-ai-chat"));
                }
              }}
              aria-label="Buka Asisten Sahil"
              className="h-9 px-2.5 rounded-lg bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 ease-academic cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
              <span>Tanya</span>
            </button>

            {user?.role === "admin" && (
              <AdminNotificationBell variant="mobile" onCountChange={setPendingTasks} />
            )}

            <ThemeToggle variant="icon" className="!w-9 !h-9" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                aria-label="Menu pengguna"
                className="w-9 h-9 bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary rounded-lg flex items-center justify-center cursor-pointer"
              >
                <User className="w-4 h-4" strokeWidth={1.5} />
              </button>

              {isProfileMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)} />
                  <div className="absolute right-0 top-11 w-64 bg-m3-surface rounded-xl shadow-m3-3 border border-m3-outline z-50 p-3 space-y-2.5">
                    <div className="p-3 bg-m3-surfaceLow rounded-lg border border-m3-outline">
                      <p className="font-semibold text-m3-onSurface text-xs truncate">
                        {user.name || "Pengguna Sahil"}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-m3-primaryContainer text-m3-onPrimaryContainer">
                          {getStandardRoleLabel(user.role, (user as any).category, (user as any).isWaliKelas, (user as any).waliKelasFor)}
                        </span>
                        {user.className && (
                          <span className="text-[11px] text-m3-onSurfaceVariant truncate">
                            {user.className}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      href="/dashboard/profil"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center justify-between h-10 px-3 rounded-lg hover:bg-m3-surfaceLow text-m3-onSurface text-xs font-medium transition-colors duration-150 ease-academic"
                    >
                      <span className="flex items-center gap-2">
                        <User className="w-4 h-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                        <span>Pengaturan profil</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                    </Link>

                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="w-full flex items-center gap-2 h-10 px-3 rounded-lg hover:bg-m3-surfaceLow text-m3-onSurface text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                      <span>Pasang aplikasi</span>
                    </button>

                    <div className="pt-2 border-t border-m3-outline">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center justify-center gap-2 h-10 bg-m3-errorContainer text-m3-onErrorContainer rounded-lg text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" strokeWidth={1.5} />
                        <span>Keluar dari akun</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Top Header Desktop */}
        <header className="hidden md:flex sticky top-0 z-30 h-16 bg-m3-surface/95 dark:bg-[#0F1722]/95 backdrop-blur-sm border-b border-white/80 dark:border-white/5 shadow-m3-1 px-6 lg:px-8 items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-semibold text-m3-onSurface truncate max-w-[260px]">
              {user?.name || "Pengguna Sahil"}
            </span>
            {user && (
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
                {getStandardRoleLabel(user.role, (user as any).category, (user as any).isWaliKelas, (user as any).waliKelasFor)}
              </span>
            )}
            {user?.className && (
              <span className="text-xs text-m3-onSurfaceVariant truncate">
                {user.className}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-sahil-ai-chat"));
                }
              }}
              className="h-9 px-3.5 rounded-xl bg-m3-surfaceLow hover:bg-white dark:hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 ease-academic cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
              <span>Asisten Sahil</span>
            </button>

            <button
              type="button"
              onClick={handleInstallClick}
              className="h-9 px-3.5 rounded-xl bg-m3-surfaceLow hover:bg-white dark:hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 ease-academic cursor-pointer"
            >
              <Download className="w-4 h-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
              <span>Pasang</span>
            </button>

            {user?.role === "admin" && (
              <AdminNotificationBell variant="mobile" onCountChange={setPendingTasks} />
            )}

            <ThemeToggle variant="icon" className="!w-9 !h-9 !rounded-xl" />

            <div className="h-5 w-px bg-m3-outline mx-1" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDesktopProfileOpen(!isDesktopProfileOpen)}
                className="flex items-center gap-2 h-9 px-3 bg-m3-surfaceLow hover:bg-white dark:hover:bg-m3-outlineVariant rounded-xl border border-m3-outline transition-colors duration-150 ease-academic cursor-pointer"
              >
                <div className="w-6 h-6 rounded bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" strokeWidth={1.5} />
                </div>
                <span className="hidden lg:inline text-xs font-medium text-m3-onSurface truncate max-w-[120px]">
                  {user?.name?.split(" ")[0] || "Profil"}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-m3-onSurfaceVariant transition-transform duration-150 ease-academic ${isDesktopProfileOpen ? "rotate-180" : ""}`} strokeWidth={1.5} />
              </button>

              {isDesktopProfileOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsDesktopProfileOpen(false)} />
                  <div className="absolute right-0 top-11 w-64 bg-m3-surface rounded-xl shadow-m3-3 border border-m3-outline z-50 p-3 space-y-2">
                    <div className="p-3 bg-m3-surfaceLow rounded-lg border border-m3-outline">
                      <p className="font-semibold text-m3-onSurface text-xs truncate">
                        {user?.name || "Pengguna Sahil"}
                      </p>
                      <p className="text-xs text-m3-primary font-medium mt-0.5">
                        {user && getStandardRoleLabel(user.role, (user as any).category, (user as any).isWaliKelas, (user as any).waliKelasFor)}
                      </p>
                      {user?.username && (
                        <p className="text-[11px] font-mono text-m3-onSurfaceVariant truncate mt-0.5">
                          ID: {user.username}
                        </p>
                      )}
                    </div>

                    <Link
                      href="/dashboard/profil"
                      onClick={() => setIsDesktopProfileOpen(false)}
                      className="flex items-center justify-between h-10 px-3 rounded-lg hover:bg-m3-surfaceLow text-m3-onSurface text-xs font-medium transition-colors duration-150 ease-academic"
                    >
                      <span className="flex items-center gap-2">
                        <User className="w-4 h-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                        <span>Pengaturan profil</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                    </Link>

                    <div className="pt-2 border-t border-m3-outline">
                      <button
                        type="button"
                        onClick={() => {
                          setIsDesktopProfileOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center justify-center gap-2 h-10 bg-m3-errorContainer text-m3-onErrorContainer rounded-lg text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" strokeWidth={1.5} />
                        <span>Keluar dari aplikasi</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Slide-out Mobile Drawer */}
        {isMobileDrawerOpen && (
          <>
            <div className="md:hidden fixed inset-0 bg-m3-background/70 backdrop-blur-md z-50" onClick={() => setIsMobileDrawerOpen(false)} />
            <div className="md:hidden fixed inset-y-0 left-0 w-4/5 max-w-xs bg-m3-surface dark:bg-[#0F1722] text-m3-onSurface dark:text-white z-50 flex flex-col shadow-m3-3 border-r border-white/85 dark:border-transparent">
              <div className="p-4 border-b border-m3-outline/60 dark:border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Image src="/logo.png" alt="Logo MTI Sahabat Ilmu" width={32} height={32} className="w-8 h-8 object-contain" />
                  <div>
                    <h2 className="text-sm font-bold text-mti-navy dark:text-white leading-tight">Portal Sahabat Ilmu</h2>
                    <p className="text-xs text-m3-onSurfaceVariant dark:text-[#D8EAF2]/80">Navigasi</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  aria-label="Tutup navigasi"
                  className="w-9 h-9 text-m3-onSurfaceVariant hover:text-mti-navy dark:text-[#D8EAF2] dark:hover:text-white rounded-xl bg-m3-surfaceLow hover:bg-white dark:bg-m3-surfaceLow dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="p-3 mx-3 my-2 bg-m3-surfaceLow dark:bg-m3-surface rounded-2xl border border-m3-outline dark:border-transparent shadow-m3-1">
                <p className="font-semibold text-m3-onSurface dark:text-white text-xs truncate">{user.name || "Pengguna Sahil"}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-m3-primaryContainer text-m3-onPrimaryContainer">
                    {getStandardRoleLabel(user.role, (user as any).category, (user as any).isWaliKelas, (user as any).waliKelasFor)}
                  </span>
                  {user.className && <span className="text-xs text-m3-onSurfaceVariant dark:text-[#D8EAF2]/80 truncate">{user.className}</span>}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {visibleMenu.map((item, idx) => {
                  const isActive = isItemActive(item.href);
                  return (
                    <Link
                      key={idx}
                      href={item.href}
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className={`flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm transition-colors duration-150 ease-academic ${
                        isActive
                          ? "bg-white text-mti-navy font-semibold shadow-[4px_4px_12px_rgba(7,54,75,0.08),-4px_-4px_12px_rgba(255,255,255,0.95)] border border-white dark:bg-m3-surface dark:text-white dark:border-transparent dark:shadow-m3-1"
                          : "text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-[#D8EAF2]/85 dark:hover:text-white dark:hover:bg-white/10 border border-transparent"
                      }`}
                    >
                      {React.cloneElement(item.icon as React.ReactElement, {
                        className: `h-4 w-4 shrink-0 ${isActive ? "text-mti-navy dark:text-[#ECC254]" : "text-m3-onSurfaceVariant dark:text-[#D8EAF2]/75"}`
                      })}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <div className="pt-2 mt-2 border-t border-m3-outline/60 dark:border-white/5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      if (typeof window !== "undefined") {
                        window.dispatchEvent(new CustomEvent("open-sahil-ai-chat"));
                      }
                    }}
                    className="w-full flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-[#D8EAF2] dark:hover:text-white dark:hover:bg-white/10 transition-colors duration-150 ease-academic cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 text-m3-primary dark:text-[#ECC254]" strokeWidth={1.5} />
                    <span>Asisten Sahil</span>
                  </button>

                  <Link
                    href="/dashboard/profil"
                    onClick={() => setIsMobileDrawerOpen(false)}
                    className={`flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm transition-colors duration-150 ease-academic ${
                      pathname === "/dashboard/profil"
                        ? "bg-white text-mti-navy font-semibold shadow-[4px_4px_12px_rgba(7,54,75,0.08),-4px_-4px_12px_rgba(255,255,255,0.95)] border border-white dark:bg-m3-surface dark:text-white dark:border-transparent dark:shadow-m3-1"
                        : "text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-[#D8EAF2]/85 dark:hover:text-white dark:hover:bg-white/10 border border-transparent"
                    }`}
                  >
                    <User className="h-4 w-4 shrink-0 text-m3-onSurfaceVariant dark:text-[#D8EAF2]/75" strokeWidth={1.5} />
                    <span>Pengaturan profil</span>
                  </Link>
                </div>
              </div>

              <div className="p-3 border-t border-m3-outline/60 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center justify-center gap-2 h-11 bg-m3-errorContainer text-m3-onErrorContainer rounded-xl text-xs font-semibold transition-colors duration-150 ease-academic cursor-pointer"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                  <span>Keluar dari akun</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 pb-24 md:pb-8 w-full max-w-[1440px] mx-auto">
          <PullToRefresh>{children}</PullToRefresh>
        </main>
      </div>

      {/* Mobile Bottom Navigation (with sliding notch-style active pill) */}
      <nav aria-label="Navigasi seluler" className="md:hidden fixed bottom-0 left-0 right-0 bg-m3-surface/95 dark:bg-[#0F1722]/95 backdrop-blur-sm border-t border-white/85 dark:border-white/5 shadow-[0_-6px_20px_rgba(160,154,144,0.22)] dark:shadow-[0_-6px_20px_rgba(3,7,14,0.65)] z-40 flex items-center justify-around px-1.5 py-1.5 pb-safe">
        {bottomPillStyle.ready && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-xl bg-white dark:bg-m3-surface shadow-[3px_3px_8px_rgba(182,175,164,0.36),-3px_-3px_8px_rgba(255,255,255,0.92)] dark:shadow-m3-1 transition-[transform,width] duration-300 ease-academic motion-reduce:transition-none"
            style={{
              width: `${isBottomPressed ? bottomPillStyle.width + 6 : bottomPillStyle.width}px`,
              transform: `translate3d(${isBottomPressed ? bottomPillStyle.left - 3 : bottomPillStyle.left}px, 0, 0)`,
            }}
          />
        )}

        {visibleMenu.length <= 5 ? (
          visibleMenu.map((menu, idx) => {
            const isActive = isItemActive(menu.href);
            const shortLabel = getShortLabel(menu.label);
            const hasBadge = menu.href.includes("/akademik") && pendingTasks > 0;

            return (
              <Link
                key={idx}
                ref={(el) => {
                  bottomTabRefs.current[idx] = el;
                }}
                href={menu.href}
                onPointerDown={() => setIsBottomPressed(true)}
                onPointerUp={() => setIsBottomPressed(false)}
                onPointerCancel={() => setIsBottomPressed(false)}
                className={`flex flex-col items-center justify-center min-h-[44px] py-1 px-2 mx-0.5 rounded-xl flex-1 relative z-10 transition-colors duration-200 ease-academic ${
                  isActive
                    ? "text-mti-navy dark:text-white"
                    : "text-m3-onSurfaceVariant dark:text-[#93A5B8]"
                }`}
              >
                <span className={`transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5 text-mti-navy dark:text-[#ECC254]" : ""}`}>
                  {React.cloneElement(menu.icon as React.ReactElement, { className: "h-5 w-5", strokeWidth: 1.5 })}
                </span>
                <span className={`text-[11px] mt-0.5 leading-tight transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5 font-semibold" : "font-medium"}`}>
                  {shortLabel}
                </span>
                {hasBadge && (
                  <span className="absolute top-1.5 right-[22%] w-2 h-2 bg-m3-primary dark:bg-[#ECC254] rounded-full" />
                )}
              </Link>
            );
          })
        ) : (
          <>
            {visibleMenu.slice(0, 4).map((menu, idx) => {
              const isActive = isItemActive(menu.href);
              const shortLabel = getShortLabel(menu.label);
              const hasBadge = menu.href.includes("/akademik") && pendingTasks > 0;

              return (
                <Link
                  key={idx}
                  ref={(el) => {
                    bottomTabRefs.current[idx] = el;
                  }}
                  href={menu.href}
                  onPointerDown={() => setIsBottomPressed(true)}
                  onPointerUp={() => setIsBottomPressed(false)}
                  onPointerCancel={() => setIsBottomPressed(false)}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1 px-2 mx-0.5 rounded-xl flex-1 relative z-10 transition-colors duration-200 ease-academic ${
                    isActive
                      ? "text-mti-navy dark:text-white"
                      : "text-m3-onSurfaceVariant dark:text-[#93A5B8]"
                  }`}
                >
                  <span className={`transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5 text-mti-navy dark:text-[#ECC254]" : ""}`}>
                    {React.cloneElement(menu.icon as React.ReactElement, { className: "h-5 w-5", strokeWidth: 1.5 })}
                  </span>
                  <span className={`text-[11px] mt-0.5 leading-tight transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5 font-semibold" : "font-medium"}`}>
                    {shortLabel}
                  </span>
                  {hasBadge && (
                    <span className="absolute top-1.5 right-[22%] w-2 h-2 bg-m3-primary dark:bg-[#ECC254] rounded-full" />
                  )}
                </Link>
              );
            })}

            {(() => {
              const moreItems = visibleMenu.slice(4);
              const isMoreActive = moreItems.some((m) => isItemActive(m.href));

              return (
                <button
                  type="button"
                  ref={(el) => {
                    bottomTabRefs.current[4] = el;
                  }}
                  onClick={() => setIsMoreMenuOpen(true)}
                  onPointerDown={() => setIsBottomPressed(true)}
                  onPointerUp={() => setIsBottomPressed(false)}
                  onPointerCancel={() => setIsBottomPressed(false)}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1 px-2 mx-0.5 rounded-xl flex-1 relative z-10 transition-colors duration-200 ease-academic cursor-pointer ${
                    isMoreActive
                      ? "text-mti-navy dark:text-white"
                      : "text-m3-onSurfaceVariant dark:text-[#93A5B8]"
                  }`}
                >
                  <span className={`transition-transform duration-300 ease-academic motion-reduce:transition-none ${isMoreActive ? "-translate-y-0.5 text-mti-navy dark:text-[#ECC254]" : ""}`}>
                    <LayoutGrid className="h-5 w-5" strokeWidth={1.5} />
                  </span>
                  <span className={`text-[11px] mt-0.5 leading-tight transition-transform duration-300 ease-academic motion-reduce:transition-none ${isMoreActive ? "-translate-y-0.5 font-semibold" : "font-medium"}`}>
                    Lainnya
                  </span>
                </button>
              );
            })()}
          </>
        )}
      </nav>

      <PortalAIChatWidget />

      {isMoreMenuOpen && (
        <>
          <div className="md:hidden fixed inset-0 bg-m3-background/70 backdrop-blur-md z-50" onClick={() => setIsMoreMenuOpen(false)} />
          <div
            role="dialog"
            aria-label="Menu lainnya"
            className="md:hidden fixed bottom-0 left-0 right-0 bg-m3-surface rounded-t-2xl border-t border-m3-outline z-50 p-5 pb-8 space-y-4 shadow-m3-3 max-h-[85vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-m3-outline rounded-full mx-auto" />

            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-m3-onSurface text-base">Menu lainnya</h3>
                <p className="text-xs text-m3-onSurfaceVariant">Pilih modul yang ingin diakses</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                aria-label="Tutup menu lainnya"
                className="w-9 h-9 text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-lg hover:bg-m3-surfaceLow flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMoreMenuOpen(false);
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-sahil-ai-chat"));
                }
              }}
              className="w-full flex items-center justify-between p-3.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-left transition-colors duration-150 ease-academic hover:bg-m3-outlineVariant cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-m3-onSurface leading-tight">Asisten Sahil</h4>
                  <p className="text-xs text-m3-onSurfaceVariant">Tanya jadwal, KBM, dan perizinan</p>
                </div>
              </div>
              <span className="text-xs font-medium text-m3-primary">Buka</span>
            </button>

            <div className="grid grid-cols-2 gap-3 pt-1">
              {visibleMenu.slice(4).map((menu, idx) => {
                const isActive = isItemActive(menu.href);
                return (
                  <Link
                    key={idx}
                    href={menu.href}
                    onClick={() => setIsMoreMenuOpen(false)}
                    className={`flex flex-col items-center text-center p-3.5 rounded-xl border transition-colors duration-150 ease-academic ${
                      isActive
                        ? "bg-m3-primaryContainer border-m3-primary/30 text-m3-onPrimaryContainer font-medium"
                        : "bg-m3-surfaceLow border-m3-outline text-m3-onSurface hover:bg-m3-outlineVariant"
                    }`}
                  >
                    <div className="mb-2">
                      {React.cloneElement(menu.icon as React.ReactElement, { className: "h-5 w-5", strokeWidth: 1.5 })}
                    </div>
                    <span className="text-xs leading-tight font-medium">{menu.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
