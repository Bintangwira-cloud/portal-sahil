"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { Sun, Moon, Laptop } from "lucide-react";

interface ThemeToggleProps {
  variant?: "icon" | "button" | "segmented";
  className?: string;
  isCollapsed?: boolean;
}

export function ThemeToggle({
  variant = "icon",
  className = "",
  isCollapsed = false,
}: ThemeToggleProps) {
  const { theme, setTheme, toggleTheme, isDark } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className={`w-10 h-10 rounded-lg bg-m3-surfaceLow dark:bg-m3-surfaceLow border border-m3-outline ${className}`}
      />
    );
  }

  if (variant === "icon") {
    return (
      <button
        onClick={toggleTheme}
        type="button"
        aria-label={isDark ? "Beralih ke mode terang" : "Beralih ke mode malam"}
        title={isDark ? "Beralih ke mode terang" : "Beralih ke mode malam"}
        className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors duration-150 ease-academic cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary ${
          isDark
            ? "bg-m3-surfaceLow border-m3-outline text-[#ECC254] hover:bg-m3-surface"
            : "bg-m3-surface border-m3-outline text-m3-onSurface hover:bg-m3-surfaceLow"
        } ${className}`}
      >
        {isDark ? <Sun className="w-4 h-4" strokeWidth={1.5} /> : <Moon className="w-4 h-4" strokeWidth={1.5} />}
      </button>
    );
  }

  if (variant === "button") {
    return (
      <button
        onClick={toggleTheme}
        type="button"
        title={isDark ? "Beralih ke mode terang" : "Beralih ke mode malam"}
        className={`flex items-center ${
          isCollapsed ? "justify-center" : "gap-2.5"
        } w-full h-9 px-3 text-sm font-medium rounded-xl text-m3-onSurfaceVariant hover:text-mti-navy hover:bg-white/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors duration-150 ease-academic cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary ${className}`}
      >
        <span className="text-m3-tertiary dark:text-[#ECC254] shrink-0">
          {isDark ? <Sun className="w-4 h-4" strokeWidth={1.5} /> : <Moon className="w-4 h-4" strokeWidth={1.5} />}
        </span>
        {!isCollapsed && (
          <span className="text-xs font-medium">
            {isDark ? "Mode terang" : "Mode malam"}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline gap-1 ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer ${
          theme === "light"
            ? "bg-m3-surface text-m3-onSurface shadow-m3-1 border border-m3-outline"
            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
        }`}
      >
        <Sun className="w-4 h-4 text-[#785900]" strokeWidth={1.5} />
        <span>Terang</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer ${
          theme === "dark"
            ? "bg-m3-surface text-m3-onSurface shadow-m3-1 border border-m3-outline"
            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
        }`}
      >
        <Moon className="w-4 h-4 text-[#90CEE9]" strokeWidth={1.5} />
        <span>Gelap</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme("system")}
        className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer ${
          theme === "system"
            ? "bg-m3-surface text-m3-onSurface shadow-m3-1 border border-m3-outline"
            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
        }`}
      >
        <Laptop className="w-4 h-4" strokeWidth={1.5} />
        <span>Sistem</span>
      </button>
    </div>
  );
}
