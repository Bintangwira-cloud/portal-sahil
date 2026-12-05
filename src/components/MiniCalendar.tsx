"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query } from "firebase/firestore";
import { KaldikEvent } from "@/types";

export function MiniCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<KaldikEvent[]>([]);
  const [selectedDateEvents, setSelectedDateEvents] = useState<KaldikEvent[]>([]);
  const [selectedDateStr, setSelectedDateStr] = useState<string>("");

  useEffect(() => {
    const fetchEvents = async () => {
      const db = getDb();
      if (!db) return;
      try {
        const q = query(collection(db, "kaldik"));
        const snap = await getDocs(q);
        const data: KaldikEvent[] = [];
        snap.forEach(d => {
          data.push({ id: d.id, ...d.data() } as KaldikEvent);
        });
        setEvents(data);
      } catch (e) {
        console.error("Failed to fetch kaldik", e);
      }
    };
    fetchEvents();
  }, []);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDateEvents([]);
    setSelectedDateStr("");
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDateEvents([]);
    setSelectedDateStr("");
  };

  const currentDay = new Date().getDate();
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const getEventsForDate = (dateStr: string) => {
    return events.filter(e => dateStr >= e.startDate && dateStr <= e.endDate);
  };

  const handleDayClick = (day: number, dateStr: string) => {
    const evs = getEventsForDate(dateStr);
    if (evs.length > 0) {
      setSelectedDateEvents(evs);
      setSelectedDateStr(`${day} ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`);
    } else {
      setSelectedDateEvents([]);
      setSelectedDateStr("");
    }
  };

  return (
    <div className="bg-m3-surface rounded-2xl p-5 shadow-m3-1 border border-m3-outline w-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-m3-onSurface text-sm">
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </h3>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Bulan sebelumnya"
            className="w-9 h-9 flex items-center justify-center hover:bg-m3-surfaceLow rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors duration-150 ease-academic cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Bulan berikutnya"
            className="w-9 h-9 flex items-center justify-center hover:bg-m3-surfaceLow rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors duration-150 ease-academic cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {days.map(d => (
          <div key={d} className="text-xs font-medium text-m3-onSurfaceVariant">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Kalender akademik">
        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
          <div key={`empty-${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dayNum = i + 1;
          const isToday = dayNum === currentDay && currentDate.getMonth() === currentMonth && currentDate.getFullYear() === currentYear;
          const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
          const evs = getEventsForDate(dateStr);
          const hasEvent = evs.length > 0;

          let dotColor = "bg-m3-primary";
          let eventSummary = "";
          if (hasEvent) {
            if (evs.some(e => e.type === "libur")) {
              dotColor = "bg-m3-error";
              eventSummary = " - Libur";
            } else if (evs.some(e => e.type === "ujian")) {
              dotColor = "bg-m3-tertiary";
              eventSummary = " - Ujian";
            } else {
              eventSummary = " - Kegiatan";
            }
          }

          return (
            <button
              key={i}
              type="button"
              onClick={() => handleDayClick(dayNum, dateStr)}
              aria-label={`Tanggal ${dayNum} ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}${isToday ? " (Hari ini)" : ""}${eventSummary}`}
              className={`min-h-[36px] text-xs py-1 rounded-lg flex flex-col items-center justify-center tabular-nums transition-colors duration-150 ease-academic cursor-pointer ${
                isToday
                  ? "bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary font-medium"
                  : hasEvent
                  ? "text-m3-onSurface hover:bg-m3-surfaceLow font-medium"
                  : "text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
              }`}
            >
              <span>{dayNum}</span>
              <div className={`w-1.5 h-1.5 rounded-full mt-0.5 ${hasEvent ? (isToday ? "bg-white dark:bg-m3-onPrimary" : dotColor) : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      {selectedDateEvents.length > 0 && (
        <div className="mt-4 p-3 bg-m3-primaryContainer/40 border border-m3-outline rounded-xl text-left">
          <p className="text-xs font-medium text-m3-onSurface mb-1.5">{selectedDateStr}</p>
          <ul className="text-xs text-m3-onSurface space-y-1.5">
            {selectedDateEvents.map((e, idx) => (
              <li key={idx} className="flex gap-2 items-start">
                <span className={`shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full ${e.type === "libur" ? "bg-m3-error" : e.type === "ujian" ? "bg-m3-tertiary" : "bg-m3-primary"}`} />
                <span className="leading-snug">{e.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
