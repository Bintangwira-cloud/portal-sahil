"use client";

import React, { useRef, useState } from "react";
import { ArrowDown, Check } from "lucide-react";
import { invalidateAllCachesAction } from "@/app/actions/cached-data-actions";

const PULL_THRESHOLD = 72;
const MAX_PULL = 104;
const RING_RADIUS = 10;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const lastRefreshRef = useRef(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);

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
    setJustRefreshed(false);
    setPullDistance(54);

    try {
      await invalidateAllCachesAction();
      const customEvent = new CustomEvent("sahil:pull-refresh", { cancelable: true });
      window.dispatchEvent(customEvent);
      if (!customEvent.defaultPrevented) {
        window.location.reload();
        return;
      }
      setJustRefreshed(true);
      setTimeout(() => {
        setJustRefreshed(false);
        setPullDistance(0);
      }, 650);
    } catch (err) {
      console.error("Pull-to-refresh failed:", err);
      setPullDistance(0);
    } finally {
      setRefreshing(false);
    }
  };

  const progress = Math.min(1, pullDistance / PULL_THRESHOLD);
  const isReady = pullDistance >= PULL_THRESHOLD;
  const strokeOffset = RING_CIRCUMFERENCE * (1 - (refreshing ? 0.75 : progress));
  const isVisible = pullDistance > 0 || refreshing || justRefreshed;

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
      {isVisible && (
        <div
          aria-live="polite"
          className="flex justify-center pointer-events-none overflow-hidden transition-[height,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{
            height: `${refreshing || justRefreshed ? 52 : pullDistance}px`,
            opacity: Math.min(1, (refreshing || justRefreshed ? 52 : pullDistance) / 36),
          }}
        >
          <div className="my-auto inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-m3-surface border border-m3-outline/60 shadow-m3-1 text-[11px] font-semibold text-m3-onSurface">
            <div className="relative w-6 h-6 flex items-center justify-center">
              <svg
                className={`w-6 h-6 -rotate-90 ${
                  refreshing ? "animate-spin motion-reduce:animate-none" : ""
                }`}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  className="text-m3-outline/30"
                />
                <circle
                  cx="12"
                  cy="12"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={justRefreshed ? 0 : strokeOffset}
                  className={`transition-[stroke-dashoffset,color] duration-150 motion-reduce:transition-none ${
                    justRefreshed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isReady || refreshing
                      ? "text-m3-secondary"
                      : "text-m3-onSurfaceVariant"
                  }`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center">
                {justRefreshed ? (
                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" strokeWidth={2.5} />
                ) : (
                  <ArrowDown
                    className={`w-3 h-3 transition-transform duration-200 motion-reduce:transition-none ${
                      isReady ? "rotate-180 text-m3-secondary" : "text-m3-onSurfaceVariant"
                    } ${refreshing ? "opacity-0" : "opacity-100"}`}
                    strokeWidth={2.2}
                  />
                )}
              </span>
            </div>

            <span>
              {justRefreshed
                ? "Data diperbarui"
                : refreshing
                ? "Menyegarkan data..."
                : isReady
                ? "Lepas untuk segarkan"
                : "Tarik untuk segarkan"}
            </span>
          </div>
        </div>
      )}
      <div
        className={
          !refreshing && !justRefreshed && pullDistance > 0
            ? "transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            : undefined
        }
        style={
          !refreshing && !justRefreshed && pullDistance > 0
            ? {
                transform: `translate3d(0, ${Math.min(18, Math.round(pullDistance * 0.2))}px, 0)`,
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
