"use client";

import React from "react";
import { RapotKopUnitConfig } from "@/types";

interface RapotKopHeaderProps {
  kop: RapotKopUnitConfig;
  periodLine?: string;
  compact?: boolean;
}

/**
 * Shared formal monochrome-slate Kop Surat & Document Title matching the SD report card format.
 */
export function RapotKopHeader({ kop, periodLine, compact = false }: RapotKopHeaderProps) {
  const metaLine = [kop.address, kop.contactLine].filter(Boolean).join(" • ");

  return (
    <>
      <div className={`border-b-2 border-slate-900 ${compact ? "pb-2.5" : "pb-3.5"} text-center`}>
        {kop.foundationName && (
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-slate-700">
            {kop.foundationName}
          </h2>
        )}
        <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-950 uppercase mt-0.5">
          {kop.schoolName}
        </h1>
        {kop.subtitle && (
          <p className="text-[10px] font-semibold text-slate-600 mt-0.5">{kop.subtitle}</p>
        )}
        {metaLine && <p className="text-[10px] text-slate-500 mt-0.5">{metaLine}</p>}
      </div>

      <div className="text-center pt-1">
        <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-slate-900">
          {kop.documentTitle}
        </h3>
        {periodLine && (
          <p className="text-[11px] text-slate-600 font-semibold mt-0.5 tabular-nums">{periodLine}</p>
        )}
      </div>
    </>
  );
}
