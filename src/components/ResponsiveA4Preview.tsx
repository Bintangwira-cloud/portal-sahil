"use client";

import React, { useEffect, useRef, useState } from "react";

const A4_WIDTH_PX = 794; // ~210mm at 96dpi

interface ResponsiveA4PreviewProps {
  children: React.ReactNode;
  disableScale?: boolean;
}

/**
 * Menyesuaikan lebar pratinjau dokumen A4 (210mm) agar muat di layar HP/tablet tanpa scroll ke samping,
 * namun tetap merender ukuran penuh 210mm saat cetak (print) atau ekspor PDF.
 */
export function ResponsiveA4Preview({ children, disableScale = false }: ResponsiveA4PreviewProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState<number | null>(null);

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

  const isScaled = !disableScale && scale < 0.999;

  return (
    <div
      ref={outerRef}
      className="w-full flex justify-center print:block print:!w-[210mm]"
    >
      <div
        className="print:!w-[210mm] print:!h-auto print:!overflow-visible"
        style={
          isScaled
            ? {
                width: `${Math.floor(A4_WIDTH_PX * scale)}px`,
                height: innerHeight ? `${Math.ceil(innerHeight * scale)}px` : "auto",
                overflow: "hidden",
              }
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
              : undefined
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
