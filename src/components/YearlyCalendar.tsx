"use client";

import React, { useState, useMemo } from "react";
import { KaldikEvent } from "@/types";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash2,
  MapPin,
  User,
  Users,
  Clock,
  CalendarDays,
  Plus,
} from "lucide-react";

const DAYS_IN_WEEK = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

// Helper: Normalize string date "YYYY-MM-DD" to timestamp
function getTimestampFromDateStr(dateStr: string) {
  if (!dateStr) return 0;
  const [y, m, d] = dateStr.split("-");
  return new Date(parseInt(y), parseInt(m) - 1, parseInt(d)).getTime();
}

interface YearlyCalendarProps {
  events: KaldikEvent[];
  onEdit?: (event: KaldikEvent) => void;
  onDelete?: (eventId: string) => void;
  onAddNewEventOnDate?: (dateStr: string) => void;
  initialDate?: Date;
}

export default function YearlyCalendar({
  events,
  onEdit,
  onDelete,
  onAddNewEventOnDate,
  initialDate,
}: YearlyCalendarProps) {
  const [currentDate, setCurrentDate] = useState(initialDate || new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(initialDate || new Date());

  // Buat map event per hari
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

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const selectedDateTimestamp = selectedDate
    ? new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()).getTime()
    : null;

  const selectedDateEvents = selectedDateTimestamp
    ? eventMap.get(selectedDateTimestamp) || []
    : [];

  const selectedDateStr = selectedDate
    ? `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${String(
        selectedDate.getDate()
      ).padStart(2, "0")}`
    : "";

  // Seluruh event di bulan yang sedang dibuka
  const monthEvents = useMemo(() => {
    const startOfMonth = new Date(year, month, 1).getTime();
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999).getTime();

    const seen = new Set<string>();
    const list: KaldikEvent[] = [];

    events.forEach((ev) => {
      const startT = getTimestampFromDateStr(ev.startDate);
      const endT = getTimestampFromDateStr(ev.endDate || ev.startDate);

      if (startT <= endOfMonth && endT >= startOfMonth) {
        const id = ev.id || `${ev.title}-${ev.startDate}`;
        if (!seen.has(id)) {
          seen.add(id);
          list.push(ev);
        }
      }
    });

    return list.sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));
  }, [events, year, month]);

  return (
    <div className="w-full bg-m3-surface rounded-2xl p-5 sm:p-6 shadow-m3-1 border border-m3-outline space-y-6">
      {/* 1. HEADER NAVIGASI BULAN & TAHUN */}
      <div className="flex flex-wrap gap-4 justify-between items-center pb-2">
        <div>
          <h3 className="font-semibold text-m3-onSurface text-lg sm:text-xl flex items-center gap-2.5 flex-wrap">
            <span>{MONTH_NAMES[month]} {year}</span>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline tabular-nums">
              {daysInMonth} hari
            </span>
            {monthEvents.length > 0 && (
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer hidden sm:inline-flex tabular-nums">
                {monthEvents.length} agenda bulan ini
              </span>
            )}
          </h3>
          <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
            Pilih tanggal berindikator warna untuk melihat rincian agenda
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToday}
            className="h-9 px-3.5 bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline text-xs font-medium rounded-xl cursor-pointer"
          >
            Hari ini
          </button>
          <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outline">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="p-1.5 hover:bg-m3-surface rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="p-1.5 hover:bg-m3-surface rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. GRID NAMA HARI */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 text-center">
        {DAYS_IN_WEEK.map((d, i) => (
          <div
            key={d}
            className={`text-xs font-semibold py-1 ${
              i === 0 ? "text-m3-error" : "text-m3-onSurfaceVariant"
            }`}
          >
            {d}
          </div>
        ))}
      </div>

      {/* 3. GRID TANGGAL */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5" role="grid">
        {blanks.map((b) => (
          <div key={`blank-${b}`} className="aspect-square rounded-xl bg-m3-surfaceLow/40 border border-transparent"></div>
        ))}

        {days.map((d) => {
          const dateObj = new Date(year, month, d);
          const t = dateObj.getTime();
          const dayEvents = eventMap.get(t) || [];
          const isSelected = selectedDateTimestamp === t;

          const isToday =
            d === new Date().getDate() &&
            month === new Date().getMonth() &&
            year === new Date().getFullYear();

          const isSunday = dateObj.getDay() === 0;

          let bgClass = "bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface border-m3-outline";
          const dots: string[] = [];

          if (dayEvents.length > 0) {
            const hasLibur = dayEvents.some((e) => e.type === "libur");
            const hasUjian = dayEvents.some((e) => e.type === "ujian");
            const hasLainnya = dayEvents.some((e) => e.type === "lainnya");
            const hasKegiatan = dayEvents.some((e) => e.type === "kegiatan" || !e.type);

            if (hasLibur) dots.push("bg-m3-error");
            if (hasUjian) dots.push("bg-m3-tertiary");
            if (hasKegiatan) dots.push("bg-m3-primary");
            if (hasLainnya) dots.push("bg-m3-onSurfaceVariant");

            if (isSelected) {
              bgClass = "bg-mti-navy text-white border-mti-navy font-semibold";
            } else if (hasLibur) {
              bgClass = "bg-m3-errorContainer/50 hover:bg-m3-errorContainer text-m3-onErrorContainer border-m3-outline font-medium";
            } else if (hasUjian) {
              bgClass = "bg-m3-tertiaryContainer/50 hover:bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-outline font-medium";
            } else if (hasLainnya) {
              bgClass = "bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border-m3-outline font-medium";
            } else {
              bgClass = "bg-m3-primaryContainer/50 hover:bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-outline font-medium";
            }
          } else {
            if (isSelected) {
              bgClass = "bg-mti-navy text-white border-mti-navy font-semibold";
            } else if (isSunday) {
              bgClass = "bg-m3-surface hover:bg-m3-errorContainer/30 text-m3-error font-medium border-m3-outline";
            } else {
              bgClass = "bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface border-m3-outline";
            }
          }

          return (
            <button
              key={`day-${d}`}
              type="button"
              onClick={() => setSelectedDate(dateObj)}
              aria-label={`Tanggal ${d} ${MONTH_NAMES[month]} ${year}${isToday ? " (Hari Ini)" : ""}${dayEvents.length > 0 ? ` (${dayEvents.length} agenda)` : ""}`}
              className={`relative aspect-square p-2 flex flex-col items-center justify-between rounded-xl border cursor-pointer tabular-nums ${bgClass} ${
                isToday && !isSelected ? "ring-2 ring-m3-secondary font-semibold" : ""
              }`}
            >
              <div className="w-full flex items-center justify-between gap-1">
                <span className={`text-xs sm:text-base ${isToday && !isSelected ? "text-m3-secondary font-semibold" : ""}`}>
                  {d}
                </span>
                {isToday && (
                  <span className={`hidden sm:inline-block text-xs font-medium px-1.5 py-0.5 rounded-full ${isSelected ? "bg-white text-mti-navy" : "bg-m3-secondary text-m3-onSecondary"}`}>
                    Hari ini
                  </span>
                )}
              </div>

              <div className="w-full flex items-center justify-center gap-1 min-h-[8px]">
                {dots.length > 0
                  ? dots.slice(0, 3).map((dotClass, idx) => (
                      <span
                        key={idx}
                        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                          isSelected ? "bg-white" : dotClass
                        }`}
                      />
                    ))
                  : null}
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. BAR KETERANGAN WARNA */}
      <div className="pt-3 border-t border-m3-outline flex items-center justify-between flex-wrap gap-3 text-xs text-m3-onSurfaceVariant">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="font-medium text-m3-onSurface">Keterangan warna:</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-m3-primary"></span>
            <span>Kegiatan</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-m3-tertiary"></span>
            <span>Ujian</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-m3-error"></span>
            <span>Libur resmi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-m3-onSurfaceVariant"></span>
            <span>Lainnya</span>
          </div>
        </div>

        {selectedDate && (
          <button
            type="button"
            onClick={() => setSelectedDate(null)}
            className="text-xs font-medium text-m3-primary hover:underline cursor-pointer"
          >
            Tampilkan semua agenda bulan ini
          </button>
        )}
      </div>

      {/* 5. RINCIAN AGENDA */}
      <div className="pt-5 border-t border-m3-outline space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
              <CalendarDays className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <h4 className="font-semibold text-m3-onSurface text-base">
                {selectedDate
                  ? `Agenda pada ${selectedDate.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`
                  : `Daftar agenda bulan ${MONTH_NAMES[month]} ${year}`}
              </h4>
              <p className="text-xs text-m3-onSurfaceVariant">
                {selectedDate
                  ? "Rincian jadwal kegiatan pada tanggal yang dipilih"
                  : "Daftar kegiatan, jadwal ujian, dan libur akademik bulan ini"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedDateEvents.length > 0 && selectedDate && (
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurface border border-m3-outline tabular-nums">
                {selectedDateEvents.length} agenda
              </span>
            )}
            {onAddNewEventOnDate && selectedDate && (
              <button
                type="button"
                onClick={() => onAddNewEventOnDate(selectedDateStr)}
                className="h-9 px-3 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Tambah agenda</span>
              </button>
            )}
          </div>
        </div>

        {selectedDate && selectedDateEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {selectedDateEvents.map((ev) => {
              const isLibur = ev.type === "libur";
              const isUjian = ev.type === "ujian";
              const isLainnya = ev.type === "lainnya";

              const cardBg = isLibur
                ? "bg-m3-errorContainer/40 border-m3-outline"
                : isUjian
                ? "bg-m3-tertiaryContainer/40 border-m3-outline"
                : isLainnya
                ? "bg-m3-surfaceLow border-m3-outline"
                : "bg-m3-primaryContainer/40 border-m3-outline";

              const badgeBg = isLibur
                ? "bg-m3-errorContainer text-m3-onErrorContainer"
                : isUjian
                ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                : isLainnya
                ? "bg-m3-surface text-m3-onSurface border border-m3-outline"
                : "bg-m3-primaryContainer text-m3-onPrimaryContainer";

              return (
                <div
                  key={ev.id}
                  className={`p-4 rounded-xl border ${cardBg}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-md capitalize ${badgeBg}`}>
                        {ev.type}
                      </span>
                      {ev.isTentative && (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                          Tentatif
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(ev)}
                          aria-label={`Edit ${ev.title}`}
                          title="Edit"
                          className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary bg-m3-surface rounded-lg border border-m3-outline cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      )}
                      {onDelete && ev.id && (
                        <button
                          type="button"
                          onClick={() => onDelete(ev.id!)}
                          aria-label={`Hapus ${ev.title}`}
                          title="Hapus"
                          className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error bg-m3-surface rounded-lg border border-m3-outline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </div>

                  <h5 className="font-semibold text-sm text-m3-onSurface leading-tight">
                    {ev.title}
                  </h5>

                  <div className="mt-2.5 flex items-center gap-2 flex-wrap text-xs text-m3-onSurfaceVariant">
                    {ev.targetLevel && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-m3-surface border border-m3-outline font-medium text-m3-onSurface">
                        <Users className="w-3 h-3 text-m3-onSurfaceVariant" strokeWidth={1.5} /> {ev.targetLevel}
                      </span>
                    )}
                    {ev.pic && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-m3-surface border border-m3-outline font-medium text-m3-onSurface">
                        <User className="w-3 h-3 text-m3-onSurfaceVariant" strokeWidth={1.5} /> {ev.pic}
                      </span>
                    )}
                    {ev.location && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-m3-surface border border-m3-outline font-medium text-m3-onSurface">
                        <MapPin className="w-3 h-3 text-m3-onSurfaceVariant" strokeWidth={1.5} /> {ev.location}
                      </span>
                    )}
                  </div>

                  {ev.notes && (
                    <p className="text-xs text-m3-onSurface mt-2.5 p-2.5 rounded-lg bg-m3-surface border border-m3-outline">
                      {ev.notes}
                    </p>
                  )}

                  {ev.startDate !== (ev.endDate || ev.startDate) && (
                    <div className="mt-3 pt-2.5 border-t border-m3-outline text-xs text-m3-onSurfaceVariant flex items-center justify-between tabular-nums">
                      <span>Mulai: {ev.startDate}</span>
                      <span>Selesai: {ev.endDate}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : selectedDate && selectedDateEvents.length === 0 ? (
          <div className="p-5 bg-m3-surfaceLow rounded-xl border border-dashed border-m3-outline text-center space-y-2">
            <CalendarIcon className="w-6 h-6 text-m3-onSurfaceVariant mx-auto opacity-60" strokeWidth={1.5} />
            <p className="text-xs font-semibold text-m3-onSurface">
              Tidak ada agenda khusus pada {selectedDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="text-xs text-m3-onSurfaceVariant">
              KBM berjalan reguler sesuai jadwal harian.
            </p>

            {monthEvents.length > 0 && (
              <div className="mt-4 pt-4 border-t border-m3-outline text-left space-y-2">
                <span className="text-xs font-semibold text-m3-onSurfaceVariant block">
                  Agenda lainnya di {MONTH_NAMES[month]} {year}:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {monthEvents.map((me) => (
                    <button
                      key={me.id}
                      type="button"
                      onClick={() => setSelectedDate(new Date(getTimestampFromDateStr(me.startDate)))}
                      className="p-2.5 rounded-xl bg-m3-surface border border-m3-outline text-left hover:border-m3-primary cursor-pointer flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-medium text-m3-secondary tabular-nums">
                          {me.startDate}
                        </span>
                        <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-m3-surfaceLow text-m3-onSurfaceVariant capitalize">
                          {me.type}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-m3-onSurface truncate">
                        {me.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          monthEvents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {monthEvents.map((me) => (
                <button
                  type="button"
                  key={me.id}
                  onClick={() => setSelectedDate(new Date(getTimestampFromDateStr(me.startDate)))}
                  className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline text-left hover:bg-m3-surface cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-m3-secondary font-mono tabular-nums">
                      {me.startDate} {me.endDate && me.endDate !== me.startDate ? `s/d ${me.endDate}` : ""}
                    </span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline capitalize">
                      {me.type}
                    </span>
                  </div>
                  <h5 className="text-xs font-semibold text-m3-onSurface line-clamp-1">
                    {me.title}
                  </h5>
                  {me.targetLevel && (
                    <p className="text-xs text-m3-onSurfaceVariant">
                      Sasaran: {me.targetLevel}
                    </p>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="p-6 bg-m3-surfaceLow rounded-xl border border-dashed border-m3-outline text-center">
              <p className="text-xs font-medium text-m3-onSurfaceVariant">
                Belum ada agenda akademik yang tercatat pada bulan {MONTH_NAMES[month]} {year}.
              </p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
