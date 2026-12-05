"use client";

import React, { useState, useMemo } from "react";
import { KaldikEvent } from "@/types";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info } from "lucide-react";

interface KaldikYearlyMatrixProps {
  events: KaldikEvent[];
  onSelectDate: (date: Date) => void;
  onSelectMonth?: (year: number, month: number) => void;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const DAYS_SHORT = ["A", "S", "S", "R", "K", "J", "S"];

function getTimestampFromDateStr(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return new Date(parseInt(y), parseInt(m) - 1, parseInt(d)).getTime();
}

export function KaldikYearlyMatrix({ events, onSelectDate, onSelectMonth }: KaldikYearlyMatrixProps) {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Map events per timestamp
  const eventMap = useMemo(() => {
    const map = new Map<number, KaldikEvent[]>();
    events.forEach((ev) => {
      const startT = getTimestampFromDateStr(ev.startDate);
      const endT = getTimestampFromDateStr(ev.endDate || ev.startDate);

      for (let t = startT; t <= endT; t += 24 * 60 * 60 * 1000) {
        if (!map.has(t)) map.set(t, []);
        map.get(t)!.push(ev);
      }
    });
    return map;
  }, [events]);

  const today = new Date();
  const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  return (
    <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 shadow-m3-1 border border-m3-outline flex flex-col space-y-6">
      {/* Year Selector Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-m3-outline pb-4">
        <div>
          <h3 className="text-lg sm:text-xl font-semibold text-m3-onSurface flex items-center gap-2 tabular-nums">
            <CalendarIcon className="w-5 h-5 text-m3-primary" strokeWidth={1.5} />
            Ikhtisar kalender akademik tahun {selectedYear}
          </h3>
          <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
            Matriks 12 bulan untuk pemetaan agenda akademik makro
          </p>
        </div>

        <div className="flex items-center gap-2 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outline">
          <button
            type="button"
            onClick={() => setSelectedYear((prev) => prev - 1)}
            aria-label="Tahun sebelumnya"
            className="p-2 hover:bg-m3-surface rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <span className="px-3 text-sm font-semibold text-m3-onSurface tabular-nums">{selectedYear}</span>
          <button
            type="button"
            onClick={() => setSelectedYear((prev) => prev + 1)}
            aria-label="Tahun berikutnya"
            className="p-2 hover:bg-m3-surface rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Legend Indicators */}
      <div className="flex items-center gap-4 flex-wrap text-xs font-medium text-m3-onSurfaceVariant bg-m3-surfaceLow p-3 rounded-xl border border-m3-outline">
        <span className="text-xs font-semibold text-m3-onSurface">Petunjuk warna:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-m3-primary"></span>
          <span>Kegiatan Ma&apos;had</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-m3-tertiary"></span>
          <span>Ujian / Asesmen</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-m3-error"></span>
          <span>Hari libur / cuti</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-m3-onSurfaceVariant"></span>
          <span>Lainnya</span>
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          <span className="w-2.5 h-2.5 rounded-full bg-m3-secondary"></span>
          <span className="text-m3-secondary font-medium">Hari ini</span>
        </div>
      </div>

      {/* 12 Months Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 12 }, (_, monthIdx) => {
          const daysInMonth = new Date(selectedYear, monthIdx + 1, 0).getDate();
          const firstDay = new Date(selectedYear, monthIdx, 1).getDay();
          const blanks = Array.from({ length: firstDay }, (_, i) => i);
          const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

          return (
            <div
              key={monthIdx}
              className="bg-m3-surfaceLow rounded-xl p-3.5 border border-m3-outline flex flex-col"
            >
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  onClick={() => onSelectMonth && onSelectMonth(selectedYear, monthIdx)}
                  className="font-semibold text-xs text-m3-onSurface hover:text-m3-primary cursor-pointer"
                >
                  {MONTH_NAMES[monthIdx]}
                </button>
                <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                  {daysInMonth} hari
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-m3-onSurfaceVariant mb-1">
                {DAYS_SHORT.map((d, i) => (
                  <div key={i} className={i === 0 ? "text-m3-error" : ""}>
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
                {blanks.map((b) => (
                  <div key={`blank-${b}`} className="aspect-square"></div>
                ))}
                {days.map((d) => {
                  const dateObj = new Date(selectedYear, monthIdx, d);
                  const t = dateObj.getTime();
                  const dayEvents = eventMap.get(t) || [];
                  const isToday = t === todayTime;
                  const isSunday = dateObj.getDay() === 0;

                  let dotColor = "";
                  if (dayEvents.length > 0) {
                    if (dayEvents.some((e) => e.type === "libur")) dotColor = "bg-m3-error";
                    else if (dayEvents.some((e) => e.type === "ujian")) dotColor = "bg-m3-tertiary";
                    else if (dayEvents.some((e) => e.type === "lainnya")) dotColor = "bg-m3-onSurfaceVariant";
                    else dotColor = "bg-m3-primary";
                  }

                  return (
                    <button
                      key={`d-${d}`}
                      type="button"
                      onClick={() => onSelectDate(dateObj)}
                      title={
                        dayEvents.length > 0
                          ? `${d} ${MONTH_NAMES[monthIdx]}: ${dayEvents.map((e) => e.title).join(", ")}`
                          : `${d} ${MONTH_NAMES[monthIdx]} ${selectedYear}`
                      }
                      className={`relative aspect-square rounded-lg flex flex-col items-center justify-center font-medium cursor-pointer ${
                        isToday
                          ? "bg-m3-secondary text-m3-onSecondary font-semibold"
                          : dayEvents.length > 0
                          ? "bg-m3-surface hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline font-semibold"
                          : isSunday
                          ? "text-m3-error hover:bg-m3-surface"
                          : "text-m3-onSurfaceVariant hover:bg-m3-surface"
                      }`}
                    >
                      <span>{d}</span>
                      {dotColor && !isToday && (
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor} absolute bottom-0.5`}></span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
