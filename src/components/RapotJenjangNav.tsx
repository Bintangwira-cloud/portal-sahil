"use client";

import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, Baby, Building2, School } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export type RapotJenjangTab = "tk" | "sd" | "sma" | "diniyah";

interface RapotJenjangNavProps {
  active: RapotJenjangTab;
  onEditKop?: () => void;
}

export default function RapotJenjangNav({ active, onEditKop }: RapotJenjangNavProps) {
  const { user } = useAuth();
  const canEditKop = Boolean(onEditKop && user?.role === "admin");
  const tabs = [
    {
      id: "tk" as const,
      label: "Rapot TK",
      shortLabel: "TK",
      badge: "PAUD",
      href: "/dashboard/guru/rapot-tk",
      icon: Baby,
      activeIconBg: "bg-m3-secondaryContainer text-m3-onSecondaryContainer shadow-m3-1",
      activeBadge: "bg-m3-secondaryContainer/70 text-m3-onSecondaryContainer border-m3-outline/40",
      inactiveIconBg: "bg-m3-surface/80 text-m3-onSurfaceVariant border border-m3-outline/60 group-hover:text-m3-onSurface"
    },
    {
      id: "sd" as const,
      label: "Rapot SD",
      shortLabel: "SD",
      badge: "Kelas 1 - 6",
      href: "/dashboard/guru/rapot-sd",
      icon: BookOpen,
      activeIconBg: "bg-m3-primaryContainer text-m3-onPrimaryContainer shadow-m3-1",
      activeBadge: "bg-m3-primaryContainer/70 text-m3-onPrimaryContainer border-m3-outline/40",
      inactiveIconBg: "bg-m3-surface/80 text-m3-onSurfaceVariant border border-m3-outline/60 group-hover:text-m3-onSurface"
    },
    {
      id: "sma" as const,
      label: "Rapot SMA",
      shortLabel: "SMA",
      badge: "Kelas 1 - 3",
      href: "/dashboard/admin/rapot?jenjang=sma",
      icon: School,
      activeIconBg: "bg-m3-tertiaryContainer text-m3-onTertiaryContainer shadow-m3-1",
      activeBadge: "bg-m3-tertiaryContainer/70 text-m3-onTertiaryContainer border-m3-outline/40",
      inactiveIconBg: "bg-m3-surface/80 text-m3-onSurfaceVariant border border-m3-outline/60 group-hover:text-m3-onSurface"
    },
    {
      id: "diniyah" as const,
      label: "Rapot Diniyyah",
      shortLabel: "Diniyyah",
      badge: "MTI & Marwah",
      href: "/dashboard/admin/rapot?jenjang=diniyah",
      icon: GraduationCap,
      activeIconBg: "bg-m3-surfaceLow text-m3-onSurface border border-m3-outline shadow-m3-1",
      activeBadge: "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline/80",
      inactiveIconBg: "bg-m3-surface/80 text-m3-onSurfaceVariant border border-m3-outline/60 group-hover:text-m3-onSurface"
    }
  ];

  const [currentActive, setCurrentActive] = useState<RapotJenjangTab>(active);
  const [pillStyle, setPillStyle] = useState({
    left: 0,
    width: 0,
    ready: false
  });
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const flexRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hasMountedRef = useRef(false);

  // Sync state if active prop changes
  useEffect(() => {
    setCurrentActive(active);
  }, [active]);

  // Measure pill position from target element inside the flex container
  const measurePill = (tabId: string, animate: boolean) => {
    const target = tabRefs.current[tabId];
    if (!target) return;

    const left = target.offsetLeft;
    const width = target.offsetWidth;

    setIsAnimating(animate);
    setPillStyle({
      left,
      width,
      ready: true
    });

    const scrollEl = scrollRef.current;
    if (scrollEl && scrollEl.scrollWidth > scrollEl.clientWidth) {
      const targetCenter = left + width / 2 - scrollEl.clientWidth / 2;
      scrollEl.scrollTo({
        left: Math.max(0, targetCenter),
        behavior: animate ? "smooth" : "auto"
      });
    }
  };

  // Measure on mount synchronously without animation (prevents sliding from top-left corner 0,0)
  useLayoutEffect(() => {
    measurePill(currentActive, false);
    const timer = setTimeout(() => {
      hasMountedRef.current = true;
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  // Subsequent changes (only animate if already mounted and user clicked or state changed)
  useEffect(() => {
    if (hasMountedRef.current) {
      measurePill(currentActive, true);
    } else {
      measurePill(currentActive, false);
    }
  }, [currentActive]);

  // Responsive resize observer: recalculate without transition to avoid lag
  useEffect(() => {
    const flexEl = flexRef.current;
    if (!flexEl) return;

    const ro = new ResizeObserver(() => {
      measurePill(currentActive, false);
    });

    ro.observe(flexEl);
    return () => ro.disconnect();
  }, [currentActive]);

  return (
    <div className="w-full bg-m3-surfaceLow p-1.5 sm:p-2 rounded-2xl border border-m3-outline shadow-m3-1 select-none flex flex-col lg:flex-row lg:items-center gap-1.5 sm:gap-2">
      {/* TABS ROW WITH SLIDING PILL INSIDE THE SAME COORDINATE PARENT */}
      <div ref={scrollRef} className="flex-1 min-w-0 overflow-x-auto no-scrollbar">
        <div ref={flexRef} className="relative flex items-center gap-1 sm:gap-1.5 w-full">
        {/* =================================================================== */}
        {/* HIGHLIGHTED SLIDING PILL (cubic-bezier(0.65, 0, 0.35, 1) over ~0.4s)*/}
        {/* =================================================================== */}
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 rounded-xl bg-m3-surface shadow-m3-1 border border-m3-outline/70 pointer-events-none z-0 motion-reduce:transition-none ${
            pillStyle.ready ? "opacity-100" : "opacity-0"
          }`}
          style={{
            width: `${isPressed ? pillStyle.width + 6 : pillStyle.width}px`,
            transform: `translate3d(${isPressed ? pillStyle.left - 3 : pillStyle.left}px, 0, 0)`,
            transition:
              isAnimating && hasMountedRef.current
                ? "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "none"
          }}
        />

        {/* TABS LIST */}
        {tabs.map((tab) => {
          const isActive = currentActive === tab.id;
          const Icon = tab.icon;

          return (
            <Link
              key={tab.id}
              href={tab.href}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              onPointerDown={() => setIsPressed(true)}
              onPointerUp={() => setIsPressed(false)}
              onPointerCancel={() => setIsPressed(false)}
              onPointerLeave={() => setIsPressed(false)}
              onClick={(e) => {
                const target = e.currentTarget;
                if (target) {
                  setIsAnimating(true);
                  setCurrentActive(tab.id);
                  setPillStyle({
                    left: target.offsetLeft,
                    width: target.offsetWidth,
                    ready: true
                  });
                }
              }}
              className="flex-1 min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 sm:py-2.5 rounded-xl whitespace-nowrap select-none cursor-pointer group relative z-10 transition-colors duration-300 hover:bg-m3-surface/50"
            >
              {/* Icon Container with Crossfade Transition */}
              <div
                className={`p-1.5 sm:p-2 rounded-lg shrink-0 transition-all duration-300 ease-academic motion-reduce:transition-none ${
                  isActive ? `-translate-y-0.5 ${tab.activeIconBg}` : tab.inactiveIconBg
                }`}
              >
                <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </div>

              {/* Title & Badge with Crossfade */}
              <div className={`flex items-center gap-1.5 sm:gap-2 truncate transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5" : ""}`}>
                <span
                  className={`text-xs sm:text-sm font-bold truncate transition-colors duration-400 ease-[cubic-bezier(0.65,0,0.35,1)] ${
                    isActive
                      ? "text-m3-onSurface"
                      : "text-m3-onSurfaceVariant group-hover:text-m3-onSurface"
                  }`}
                >
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </span>

                <span
                  className={`hidden xl:inline-flex text-xs px-1.5 sm:px-2 py-0.5 rounded-md font-semibold border shrink-0 transition-colors duration-400 ease-[cubic-bezier(0.65,0,0.35,1)] ${
                    isActive
                      ? tab.activeBadge
                      : "bg-m3-surface/80 text-m3-onSurfaceVariant border-m3-outline/60"
                  }`}
                >
                  {tab.badge}
                </span>
              </div>
            </Link>
          );
        })}
        </div>
      </div>

      {canEditKop && (
        <button
          type="button"
          onClick={onEditKop}
          className="shrink-0 min-h-[44px] flex items-center justify-center gap-2 px-3.5 py-2 sm:py-2.5 rounded-xl bg-m3-surface hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline font-semibold text-xs sm:text-sm transition-colors shadow-m3-1 cursor-pointer whitespace-nowrap"
          title="Pengaturan Umum Sekolah (Kop, Alamat, Kepala Sekolah, & Tanggal TTD Rapot)"
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <span>Edit Kop &amp; Tanggal TTD</span>
        </button>
      )}
    </div>
  );
}
