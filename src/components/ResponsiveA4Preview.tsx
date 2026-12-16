"use client";

import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

const A4_WIDTH_PX = 794; // ~210mm at 96dpi

interface ResponsiveA4PreviewProps {
  children: React.ReactNode;
  disableScale?: boolean;
}

/**
 * Menyesuaikan lebar pratinjau dokumen A4 (210mm) agar muat di layar HP/tablet tanpa scroll ke samping,
 * dengan tombol perbesar 100% di ponsel, namun tetap merender ukuran penuh 210mm saat cetak atau ekspor PDF.
 */
export function ResponsiveA4Preview({ children, disableScale = false }: ResponsiveA4PreviewProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState<number | null>(null);
  const [zoomFull, setZoomFull] = useState(false);

  useEffect(() => {
    if (disableScale) {
      setScale(1);
      return;
    }

    const outerEl = outerRef.current;
    const innerEl = innerRef.current;
    if (!outerEl || !innerEl) return;

    const updateMetrics = () => {
      const availableWidth = outerEl.clientWidth;
      const nextScale =
        availableWidth > 0 && availableWidth < A4_WIDTH_PX
          ? Math.max(0.32, availableWidth / A4_WIDTH_PX)
          : 1;
      setScale(nextScale);
      setInnerHeight(innerEl.scrollHeight || innerEl.offsetHeight || null);
    };

    updateMetrics();

    const ro = new ResizeObserver(() => {
      updateMetrics();
    });
    ro.observe(outerEl);
    ro.observe(innerEl);

    return () => ro.disconnect();
  }, [disableScale]);

  const needsMobileScale = !disableScale && scale < 0.999;
  const isScaled = needsMobileScale && !zoomFull;
  const isFullZoomMobile = needsMobileScale && zoomFull;

  return (
    <div
      ref={outerRef}
      className="w-full flex flex-col items-center print:block print:!w-[210mm]"
    >
      {needsMobileScale && (
        <div className="w-full flex items-center justify-center gap-1.5 mb-2.5 print:hidden">
          <div className="inline-flex items-center p-1 rounded-xl bg-m3-surface border border-m3-outline shadow-m3-1 gap-1">
            <button
              type="button"
              onClick={() => setZoomFull(false)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                !zoomFull
                  ? "bg-mti-navy text-white"
                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceLow"
              }`}
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Pas Layar ({Math.round(scale * 100)}%)</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomFull(true)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                zoomFull
                  ? "bg-mti-navy text-white"
                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceLow"
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Perbesar 100%</span>
            </button>
          </div>
        </div>
      )}

      <div
        className={`print:!w-[210mm] print:!h-auto print:!overflow-visible ${
          isFullZoomMobile ? "w-full overflow-x-auto pb-2" : ""
        }`}
        style={
          isScaled
            ? {
                width: `${Math.floor(A4_WIDTH_PX * scale)}px`,
                height: innerHeight ? `${Math.ceil(innerHeight * scale)}px` : "auto",
                overflow: "hidden",
              }
            : isFullZoomMobile
              ? undefined
              : { width: "100%", maxWidth: "210mm" }
        }
      >
        <div
          ref={innerRef}
          className="print:!w-[210mm] print:!transform-none"
          style={
            isScaled
              ? {
                  width: `${A4_WIDTH_PX}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }
              : isFullZoomMobile
                ? { width: `${A4_WIDTH_PX}px` }
                : undefined
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
