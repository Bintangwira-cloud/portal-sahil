"use client";

import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import Link from "next/link";

export interface SlidingTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  href?: string;
  pillClassName?: string;
}

export interface SlidingSegmentedTabsProps<T extends string = string> {
  tabs: SlidingTabItem<T>[];
  activeId: T;
  onChange?: (id: T) => void;
  className?: string;
  pillClassName?: string;
  trackClassName?: string;
  activeTextClassName?: string;
  tabClassName?: string;
  ariaLabel?: string;
}

export function SlidingSegmentedTabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  className = "",
  pillClassName = "bg-mti-navy dark:bg-[#1E3A4C] text-white shadow-[0_4px_12px_rgba(7,54,75,0.22)]",
  trackClassName = "bg-[#EBF0F5] dark:bg-m3-surface border border-white/85 dark:border-m3-outline shadow-[inset_2px_2px_5px_rgba(7,54,75,0.06),inset_-2px_-2px_5px_rgba(255,255,255,0.85)] dark:shadow-none",
  activeTextClassName = "text-white",
  tabClassName = "",
  ariaLabel = "Tab Navigasi"
}: SlidingSegmentedTabsProps<T>) {
  const [currentActive, setCurrentActive] = useState<T>(activeId);
  const [pillStyle, setPillStyle] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false
  });
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLElement | null>>({});
  const hasMountedRef = useRef(false);

  useEffect(() => {
    setCurrentActive(activeId);
  }, [activeId]);

  const measurePill = (tabId: string, animate: boolean) => {
    const container = containerRef.current;
    const target = tabRefs.current[tabId];
    if (!container || !target) return;

    setIsAnimating(animate);
    setPillStyle({
      left: target.offsetLeft,
      top: target.offsetTop,
      width: target.offsetWidth,
      height: target.offsetHeight,
      ready: true
    });
  };

  useLayoutEffect(() => {
    measurePill(currentActive, false);
    const timer = setTimeout(() => {
      hasMountedRef.current = true;
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hasMountedRef.current) {
      measurePill(currentActive, true);
    } else {
      measurePill(currentActive, false);
    }
  }, [currentActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => {
      measurePill(currentActive, false);
    });

    ro.observe(container);
    return () => ro.disconnect();
  }, [currentActive]);

  const handleSelect = (tab: SlidingTabItem<T>, targetEl: HTMLElement) => {
    setIsAnimating(true);
    setCurrentActive(tab.id);
    setPillStyle({
      left: targetEl.offsetLeft,
      top: targetEl.offsetTop,
      width: targetEl.offsetWidth,
      height: targetEl.offsetHeight,
      ready: true
    });
    if (onChange) {
      onChange(tab.id);
    }
  };

  const activeTabItem = tabs.find((t) => t.id === currentActive);
  const effectivePillClass = activeTabItem?.pillClassName || pillClassName;

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative flex items-center gap-1 p-1 rounded-xl overflow-x-auto no-scrollbar select-none ${trackClassName} ${className}`}
    >
      <div
        aria-hidden="true"
        className={`absolute top-0 left-0 rounded-lg pointer-events-none z-0 motion-reduce:transition-none ${effectivePillClass} ${
          pillStyle.ready ? "opacity-100" : "opacity-0"
        }`}
        style={{
          width: `${isPressed ? pillStyle.width + 6 : pillStyle.width}px`,
          height: `${pillStyle.height}px`,
          transform: `translate3d(${isPressed ? pillStyle.left - 3 : pillStyle.left}px, ${pillStyle.top}px, 0)`,
          transition:
            isAnimating && hasMountedRef.current
              ? "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), height 300ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms cubic-bezier(0.22, 1, 0.36, 1)"
              : "none"
        }}
      />

      {tabs.map((tab) => {
        const isActive = currentActive === tab.id;
        const Icon = tab.icon;

        const sharedClass = `relative z-10 flex items-center justify-center gap-2 px-3.5 py-2 min-h-[36px] rounded-lg font-medium text-xs sm:text-sm whitespace-nowrap cursor-pointer select-none transition-colors duration-200 ease-academic ${tabClassName} ${
          isActive
            ? activeTextClassName
            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
        }`;

        const content = (
          <>
            {Icon && (
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-academic motion-reduce:transition-none ${
                  isActive ? `-translate-y-0.5 ${activeTextClassName}` : "text-m3-onSurfaceVariant"
                }`}
              />
            )}
            <span className={`transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5 font-semibold" : ""}`}>
              {tab.label}
            </span>
            {tab.badge && (
              <span className={`ml-1 shrink-0 transition-transform duration-300 ease-academic motion-reduce:transition-none ${isActive ? "-translate-y-0.5" : ""}`}>
                {tab.badge}
              </span>
            )}
          </>
        );

        if (tab.href) {
          return (
            <Link
              key={tab.id}
              href={tab.href}
              role="tab"
              aria-selected={isActive}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              onPointerDown={() => setIsPressed(true)}
              onPointerUp={() => setIsPressed(false)}
              onPointerCancel={() => setIsPressed(false)}
              onPointerLeave={() => setIsPressed(false)}
              onClick={(e) => handleSelect(tab, e.currentTarget)}
              className={sharedClass}
            >
              {content}
            </Link>
          );
        }

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            onPointerDown={() => setIsPressed(true)}
            onPointerUp={() => setIsPressed(false)}
            onPointerCancel={() => setIsPressed(false)}
            onPointerLeave={() => setIsPressed(false)}
            onClick={(e) => handleSelect(tab, e.currentTarget)}
            className={sharedClass}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
