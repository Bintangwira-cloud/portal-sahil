"use client";

import React, { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { invalidateAllCachesAction } from "@/app/actions/cached-data-actions";

const PULL_THRESHOLD = 68;
const MAX_PULL = 96;

export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const lastRefreshRef = useRef(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const canStartPull = (target: EventTarget | null): boolean => {
    if (refreshing) return false;
    if (typeof window === "undefined" || window.scrollY > 2) return false;
    if (Date.now() - lastRefreshRef.current < 5000) return false;
    if (target instanceof HTMLElement) {
      if (target.closest('[role="dialog"], [data-no-pull-refresh]')) {
        return false;
      }
      let el: HTMLElement | null = target;
      while (el && el !== document.body) {
        if (el.scrollTop > 0) return false;
        el = el.parentElement;
      }
    }
    return true;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    if (!canStartPull(e.target)) {
      startYRef.current = null;
      return;
    }
    startYRef.current = e.touches[0].clientY;
    pullingRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null || refreshing) return;
    const dy = e.touches[0].clientY - startYRef.current;
    if (dy <= 6) {
      if (pullingRef.current) {
        setPullDistance(0);
        pullingRef.current = false;
      }
      return;
    }
    if (window.scrollY > 2) {
      startYRef.current = null;
      setPullDistance(0);
      pullingRef.current = false;
      return;
    }
    pullingRef.current = true;
    const damped = Math.min(MAX_PULL, Math.round(dy * 0.52));
    setPullDistance(damped);
  };

  const handleTouchEnd = async () => {
    if (startYRef.current === null) return;
    startYRef.current = null;
    const shouldTrigger = pullingRef.current && pullDistance >= PULL_THRESHOLD;
    pullingRef.current = false;

    if (!shouldTrigger) {
      setPullDistance(0);
      return;
    }

    lastRefreshRef.current = Date.now();
    setRefreshing(true);
    setPullDistance(52);

    try {
      await invalidateAllCachesAction();
      const customEvent = new CustomEvent("sahil:pull-refresh", { cancelable: true });
      window.dispatchEvent(customEvent);
      if (!customEvent.defaultPrevented) {
        window.location.reload();
      }
    } catch (err) {
      console.error("Pull-to-refresh failed:", err);
    } finally {
      setRefreshing(false);
      setPullDistance(0);
    }
  };

  const isReady = pullDistance >= PULL_THRESHOLD;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        startYRef.current = null;
        pullingRef.current = false;
        setPullDistance(0);
      }}
      className="relative"
    >
      {(pullDistance > 0 || refreshing) && (
        <div
          aria-live="polite"
          className="flex justify-center pointer-events-none overflow-hidden transition-[height,opacity] duration-150 ease-out motion-reduce:transition-none"
          style={{
            height: `${refreshing ? 48 : pullDistance}px`,
            opacity: Math.min(1, (refreshing ? 48 : pullDistance) / 40),
          }}
        >
          <div className="my-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-m3-surface border border-m3-outline/60 shadow-m3-1 text-[11px] font-semibold text-m3-onSurface">
            <RefreshCw
              className={`w-3.5 h-3.5 text-m3-secondary ${
                refreshing ? "animate-spin motion-reduce:animate-none" : ""
              }`}
              style={
                !refreshing
                  ? { transform: `rotate(${Math.min(180, pullDistance * 2.5)}deg)` }
                  : undefined
              }
            />
            <span>
              {refreshing
                ? "Menyegarkan data..."
                : isReady
                ? "Lepas untuk segarkan"
                : "Tarik untuk segarkan"}
            </span>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
