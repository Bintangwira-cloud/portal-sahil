"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Share2,
  Copy,
  Check,
  Send,
  Calendar,
  Clock,
  BookOpen,
  User,
  Coffee,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  MessageCircle,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import {
  KELAS_MTI,
  KELAS_SMA,
  getScheduleSlots,
  normalizeClassName,
  getClassId,
  getEquivalentClasses,
  HARI,
  ScheduleSlot,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
} from "@/lib/constants";
import {
  getWIBDate,
  getWIBDateString,
  getWIBDayName,
  formatIndonesianDateWithDay,
  compareScheduleSlots,
} from "@/lib/utils/date";

interface ScheduleSessionItem {
  slotId: string;
  name: string;
  time: string;
  subject: string;
  teacher: string;
}

export function AdminScheduleWhatsAppShare() {
  const [isOpen, setIsOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [schedulesData, setSchedulesData] = useState<any[]>([]);
  const [kaldikEvents, setKaldikEvents] = useState<any[]>([]);

  // Selection states
  const [selectedClass, setSelectedClass] = useState<string>("MTI - Angkatan 1");
  const [targetMode, setTargetMode] = useState<"besok" | "hari_ini" | "custom">(() => {
    const currentHour = getWIBDate().getHours();
    return currentHour >= 14 ? "besok" : "hari_ini";
  });
  const [customDay, setCustomDay] = useState<string>("Senin");
  const [editableMessage, setEditableMessage] = useState<string>("");
  const [isEdited, setIsEdited] = useState<boolean>(false);

  // Tracking which classes have been shared during this session
  const [sharedClasses, setSharedClasses] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Fetch Firestore schedules and kaldik
  const fetchData = useCallback(async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      const [snapSched, snapKaldik] = await Promise.all([
        getDocs(collection(db, "schedules")),
        getDocs(collection(db, "kaldik")),
      ]);

      const schedList: any[] = [];
      snapSched.forEach((d) => schedList.push({ id: d.id, ...d.data() }));
      setSchedulesData(schedList);

      const kList: any[] = [];
      snapKaldik.forEach((d) => {
        const data = d.data();
        kList.push({
          id: d.id,
          title: data.title || "",
          startDate: data.startDate || "",
          endDate: data.endDate || data.startDate || "",
          type: data.type || "kegiatan",
          description: data.notes || data.description || "",
        });
      });
      setKaldikEvents(kList);
    } catch (e) {
      console.error("Gagal memuat data jadwal/kaldik:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Determine current active date & day info
  const dateInfo = useMemo(() => {
    const now = getWIBDate();
    const currentHour = now.getHours();

    let targetDate = new Date(now);
    let isTomorrow = false;

    if (targetMode === "besok") {
      targetDate.setDate(targetDate.getDate() + 1);
      isTomorrow = true;
    } else if (targetMode === "custom") {
      // Find the next occurrence of customDay
      const dayIndexMap: Record<string, number> = {
        Ahad: 0,
        Senin: 1,
        Selasa: 2,
        Rabu: 3,
        Kamis: 4,
        Jumat: 5,
        Sabtu: 6,
      };
      const targetIndex = dayIndexMap[customDay] ?? 1;
      const currentDayIndex = now.getDay();
      let diff = targetIndex - currentDayIndex;
      if (diff < 0) diff += 7;
      targetDate.setDate(targetDate.getDate() + diff);
    }

    const dateStr = getWIBDateString(targetDate);
    const dayName = getWIBDayName(targetDate);
    const formattedWithDay = formatIndonesianDateWithDay(targetDate);

    // Check holiday in Kaldik (targetLevel-aware)
    const holidayEvent = kaldikEvents.find((e) => {
      if (e.type !== "libur") return false;
      const start = e.startDate;
      const end = e.endDate || e.startDate;
      if (dateStr < start || dateStr > end) return false;
      if (!e.targetLevel || e.targetLevel === "Semua" || e.targetLevel.toLowerCase() === "semua") return true;
      const targetUpper = e.targetLevel.toUpperCase();
      const selUpper = selectedClass.toUpperCase();
      return selUpper.includes(targetUpper);
    });

    return {
      date: targetDate,
      dateStr,
      dayName,
      formattedWithDay,
      isTomorrow,
      currentHour,
      isAfternoon: currentHour >= 14,
      isHoliday: Boolean(holidayEvent),
      holidayEvent,
    };
  }, [targetMode, customDay, kaldikEvents, selectedClass]);

  // Extract scheduled sessions for the selected class and day
  const sessions = useMemo((): ScheduleSessionItem[] => {
    if (!schedulesData.length) return [];

    const canonical = normalizeClassName(selectedClass);
    const classId = getClassId(selectedClass);
    const equivalents = getEquivalentClasses(selectedClass);
    const targetDay = dateInfo.dayName.toLowerCase();

    // Match schedule doc
    const matchedSched = schedulesData.find((s) => {
      const schedDay = (s.hari || s.day || "").toLowerCase();
      if (schedDay !== targetDay && !s.id?.toLowerCase().includes(targetDay)) return false;

      const schedClass = s.className || s.angkatan || s.id?.split("_")[0] || "";
      const sNorm = normalizeClassName(schedClass);
      return (
        s.classId === classId ||
        sNorm === canonical ||
        equivalents.includes(schedClass) ||
        schedClass === selectedClass
      );
    });

    const slotDefs: ScheduleSlot[] =
      matchedSched && Array.isArray(matchedSched.slotDefs) && matchedSched.slotDefs.length > 0
        ? [...matchedSched.slotDefs].sort(compareScheduleSlots)
        : getScheduleSlots(dateInfo.dayName, selectedClass).sort(compareScheduleSlots);

    const activeList: ScheduleSessionItem[] = [];

    slotDefs.forEach((slot) => {
      const info = matchedSched?.slots?.[slot.id];
      const subject = info?.subject || "";
      const teacher = info?.teacher || "";

      // Exclude empty, recess or dismissal
      if (
        !subject ||
        subject.toLowerCase().includes("istirahat") ||
        subject.toLowerCase().includes("pulang") ||
        subject === "-"
      ) {
        return;
      }

      activeList.push({
        slotId: slot.id,
        name: slot.name || "Sesi KBM",
        time: slot.time || info?.time || "KBM",
        subject,
        teacher: teacher || "Ustadz Pengampu",
      });
    });

    return activeList;
  }, [schedulesData, selectedClass, dateInfo.dayName]);

  // Build formatted WhatsApp message text
  const waMessage = useMemo(() => {
    const isMti = selectedClass.toLowerCase().includes("mti") || selectedClass.toLowerCase().includes("marwah");
    const whenText = dateInfo.isTomorrow ? "besok" : "hari ini";

    if (dateInfo.isHoliday) {
      return `Assalamu'alaikum ikhwah fillah,

Pemberitahuan bahwa KBM *${selectedClass}* untuk *${whenText} (${dateInfo.formattedWithDay})* *LIBUR*:

🌴 *${dateInfo.holidayEvent?.title || "Libur Resmi Ma'had"}*
${dateInfo.holidayEvent?.description ? `_${dateInfo.holidayEvent.description}_\n` : ""}
Selamat beristirahat dan tetap muraja'ah mandiri.

Jazakumullahu khayran wa barakallahu fiikum.`.trim();
    }

    if (sessions.length === 0) {
      return `Assalamu'alaikum ikhwah fillah,

Tidak ada jadwal KBM untuk *${selectedClass}* pada *${dateInfo.formattedWithDay}*.

Jazakumullahu khayran wa barakallahu fiikum.`.trim();
    }

    const sessionTexts = sessions
      .map(
        (s) =>
          `📖 *Kitab/Mapel:* ${s.subject}
🎙️ *Pengampu:* ${s.teacher}
⏰ *Waktu:* ${s.time}`
      )
      .join("\n\n");

    const defaultNotes = isMti
      ? "• Sholat Maghrib berjamaah di Masjid Baitul Muhsinin"
      : "• Sholat berjamaah tepat waktu di masjid";

    const notesList = [
      defaultNotes,
      "• Jangan lupa absen di Web Portal Belajar: https://portal-sahil.vercel.app/dashboard/siswa/absen",
      "• Siapkan kitab kajian & alat tulis",
    ].join("\n");

    return `Assalamu'alaikum ikhwah fillah,
Pengingat jadwal KBM *${selectedClass}* untuk *${whenText} (${dateInfo.formattedWithDay})*:

${sessionTexts}

📌 *Catatan:*
${notesList}

Jazakumullahu khayran wa barakallahu fiikum.`.trim();
  }, [dateInfo, selectedClass, sessions]);

  // Sync default waMessage to editableMessage when class, sessions, or date change
  useEffect(() => {
    setEditableMessage(waMessage);
    setIsEdited(false);
  }, [waMessage]);

  // Actions: Copy to clipboard
  const handleCopy = () => {
    const textToCopy = editableMessage || waMessage;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setToastMsg(`Pesan jadwal untuk ${selectedClass} berhasil disalin!`);
    if (!sharedClasses.includes(selectedClass)) {
      setSharedClasses([...sharedClasses, selectedClass]);
    }
    setTimeout(() => setCopied(false), 2500);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Actions: Share to WhatsApp directly
  const handleShareWhatsApp = () => {
    const textToShare = editableMessage || waMessage;
    const encoded = encodeURIComponent(textToShare);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, "_blank");
    if (!sharedClasses.includes(selectedClass)) {
      setSharedClasses([...sharedClasses, selectedClass]);
    }
    setToastMsg(`Membuka WhatsApp untuk ${selectedClass}...`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const allMtiClasses = KELAS_MTI.filter((c) => !["Alumni", "Lainnya"].includes(c));

  // Quick navigation to previous and next class
  const activeClassList = useMemo(() => {
    if (selectedClass.toLowerCase().includes("mti")) {
      return allMtiClasses;
    }
    if (selectedClass.toLowerCase().includes("sma")) {
      return KELAS_SMA.filter((c) => !["Alumni", "Lainnya"].includes(c));
    }
    return [];
  }, [selectedClass, allMtiClasses]);

  const currentIdx = activeClassList.indexOf(selectedClass);
  const prevClass = currentIdx > 0 ? activeClassList[currentIdx - 1] : null;
  const nextClass =
    currentIdx !== -1 && currentIdx < activeClassList.length - 1
      ? activeClassList[currentIdx + 1]
      : null;

  return (
    <div className="bg-m3-surface border border-m3-outline rounded-2xl p-4 sm:p-6 shadow-m3-1 mb-6">
      {/* HEADER BAR */}
      <div className="flex items-start sm:items-center justify-between gap-3 pb-3 border-b border-m3-outline">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-semibold text-m3-onSurface">
                Bagikan pengingat jadwal grup WA
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                SOP sore admin
              </span>
              {dateInfo.isAfternoon && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Waktu siap kirim
                </span>
              )}
            </div>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              Kirim draf pengingat jadwal KBM rapi ke grup WhatsApp kelas santri.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            aria-label="Segarkan jadwal"
            className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-xl hover:bg-m3-surfaceLow cursor-pointer"
            title="Refresh jadwal"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Ciutkan panel jadwal WA" : "Bentangkan panel jadwal WA"}
            className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-xl hover:bg-m3-surfaceLow cursor-pointer"
            title={isOpen ? "Ciutkan" : "Bentangkan"}
          >
            {isOpen ? <ChevronUp className="w-4 h-4" strokeWidth={1.5} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-4 space-y-4">
          {toastMsg && (
            <div className="p-3 bg-m3-secondaryContainer border border-m3-outline rounded-xl text-m3-onSecondaryContainer text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* CONTROLS ROW */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
            <div className="md:col-span-5 bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline space-y-2">
              <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                Target waktu jadwal:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setTargetMode("besok")}
                  className={`h-8 px-3 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 ${
                    targetMode === "besok"
                      ? "bg-mti-navy text-white"
                      : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:text-m3-onSurface"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Besok</span>
                  {dateInfo.isAfternoon && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ECC254]"></span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setTargetMode("hari_ini")}
                  className={`h-8 px-3 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 ${
                    targetMode === "hari_ini"
                      ? "bg-mti-navy text-white"
                      : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:text-m3-onSurface"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Hari ini</span>
                </button>

                <select
                  value={targetMode === "custom" ? customDay : ""}
                  onChange={(e) => {
                    if (e.target.value) {
                      setCustomDay(e.target.value);
                      setTargetMode("custom");
                    }
                  }}
                  className="h-8 px-2.5 text-xs font-medium bg-m3-surface text-m3-onSurface border border-m3-outline rounded-lg outline-none cursor-pointer"
                >
                  <option value="" disabled>
                    Pilih hari lain...
                  </option>
                  {HARI.map((h) => (
                    <option key={h} value={h}>
                      Hari {h}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-1 flex items-center gap-2 flex-wrap text-xs font-medium">
                <span className="text-m3-onSurface">
                  {dateInfo.formattedWithDay}
                </span>
                {dateInfo.isHoliday ? (
                  <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-m3-errorContainer text-m3-onErrorContainer flex items-center gap-1">
                    <Coffee className="w-3 h-3" strokeWidth={1.5} />
                    Libur: {dateInfo.holidayEvent?.title}
                  </span>
                ) : (
                  <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                    • {sessions.length} sesi terjadwal
                  </span>
                )}
              </div>
            </div>

            {/* Sisi Kanan: Pilihan Kelas Santri */}
            <div className="md:col-span-7 bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Pilih kelas santri (grup WA):
                </span>
                <span className="text-xs text-m3-secondary font-medium tabular-nums">
                  {sharedClasses.length} kelas telah dibagikan
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {allMtiClasses.slice(0, 4).map((cName) => {
                  const isSelected = selectedClass === cName;
                  const isDone = sharedClasses.includes(cName);
                  return (
                    <button
                      key={cName}
                      type="button"
                      onClick={() => setSelectedClass(cName)}
                      className={`h-8 px-3 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-mti-navy text-white"
                          : isDone
                          ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline"
                          : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-outline/20"
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" strokeWidth={1.5} />}
                      <span>{cName.replace("MTI - ", "")}</span>
                    </button>
                  );
                })}

                {KELAS_SMA.slice(0, 3).map((cName) => {
                  const isSelected = selectedClass === cName;
                  const isDone = sharedClasses.includes(cName);
                  return (
                    <button
                      key={cName}
                      type="button"
                      onClick={() => setSelectedClass(cName)}
                      className={`h-8 px-2.5 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? "bg-mti-navy text-white"
                          : isDone
                          ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline"
                          : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:text-m3-onSurface"
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3" strokeWidth={1.5} />}
                      <span>{cName}</span>
                    </button>
                  );
                })}

                <select
                  value={
                    [...allMtiClasses.slice(0, 4), ...KELAS_SMA.slice(0, 3)].includes(selectedClass)
                      ? ""
                      : selectedClass
                  }
                  onChange={(e) => {
                    if (e.target.value) setSelectedClass(e.target.value);
                  }}
                  className="h-8 px-2.5 text-xs font-medium bg-m3-surface text-m3-onSurface border border-m3-outline rounded-lg outline-none cursor-pointer"
                >
                  <option value="" disabled>
                    Lainnya...
                  </option>
                  <optgroup label="MTI Lainnya">
                    {allMtiClasses.slice(4).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Marwah &amp; SD/TK">
                    {getClassesForCategory("Marwah")
                      .slice(0, 3)
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    {getClassesForCategory("SD")
                      .slice(0, 3)
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>
            </div>
          </div>

          {/* PREVIEW CONTAINER & WHATSAPP SIMULATOR */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-3 p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
              <div>
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-m3-outline">
                  <span className="text-xs font-semibold text-m3-onSurface flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-m3-secondary" strokeWidth={1.5} />
                    <span>Jadwal terdaftar ({selectedClass})</span>
                  </span>
                  <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                    {sessions.length} mapel
                  </span>
                </div>

                {dateInfo.isHoliday ? (
                  <div className="p-4 bg-m3-errorContainer border border-m3-outline rounded-xl text-center space-y-1">
                    <Coffee className="w-5 h-5 text-m3-error mx-auto" strokeWidth={1.5} />
                    <p className="text-xs font-semibold text-m3-onErrorContainer">
                      Hari libur resmi Ma&apos;had
                    </p>
                    <p className="text-xs text-m3-onErrorContainer">
                      {dateInfo.holidayEvent?.title}
                    </p>
                    <p className="text-xs text-m3-onSurfaceVariant pt-1">
                      Draf WA otomatis disesuaikan menjadi pengumuman libur KBM.
                    </p>
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="p-4 text-center text-m3-onSurfaceVariant text-xs">
                    Tidak ada jadwal aktif untuk {selectedClass} pada hari {dateInfo.dayName}.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {sessions.map((s, idx) => (
                      <div
                        key={s.slotId || idx}
                        className="p-2.5 bg-m3-surface rounded-lg border border-m3-outline text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-m3-onSurface">
                            {s.subject}
                          </span>
                          <span className="text-xs font-medium text-m3-secondary bg-m3-secondaryContainer px-2 py-0.5 rounded tabular-nums">
                            {s.time}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-m3-onSurfaceVariant">
                          <User className="w-3 h-3" strokeWidth={1.5} />
                          <span>{s.teacher}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-m3-outline text-xs text-m3-onSurfaceVariant flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-m3-secondary shrink-0" strokeWidth={1.5} />
                <span>Catatan dapat langsung diketik pada kolom pesan di samping.</span>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between p-3.5 bg-[#EFEAE2] dark:bg-[#0B141A] rounded-xl border border-m3-outline space-y-3">
              <div>
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-m3-outline">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
                    <span className="text-xs font-semibold text-m3-onSurface">
                      Pratinjau &amp; edit pesan ({selectedClass})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isEdited ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditableMessage(waMessage);
                          setIsEdited(false);
                        }}
                        className="text-xs font-medium text-m3-tertiary hover:underline flex items-center gap-1 cursor-pointer"
                        title="Kembalikan teks ke draf otomatis"
                      >
                        <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                        <span>Reset draf</span>
                      </button>
                    ) : (
                      <span className="text-xs text-m3-onSurfaceVariant">
                        Dapat langsung diedit
                      </span>
                    )}
                  </div>
                </div>

                <textarea
                  value={editableMessage}
                  onChange={(e) => {
                    setEditableMessage(e.target.value);
                    setIsEdited(true);
                  }}
                  rows={9}
                  aria-label="Edit teks pesan WhatsApp"
                  className="w-full bg-m3-surface p-3.5 rounded-xl rounded-tl-none border border-m3-outline font-mono text-base sm:text-xs text-m3-onSurface leading-relaxed outline-none focus:border-m3-primary resize-y min-h-[220px]"
                  placeholder="Tulis atau edit pesan WhatsApp di sini..."
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="flex-1 sm:flex-none h-9 px-4 rounded-xl font-medium text-xs bg-m3-secondary hover:opacity-95 text-m3-onSecondary flex items-center justify-center gap-1.5 cursor-pointer"
                    title={`Bagikan jadwal ${selectedClass} ke WhatsApp`}
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Bagikan</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`h-9 px-3.5 rounded-xl font-medium text-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                      copied
                        ? "bg-m3-secondary text-m3-onSecondary border-m3-secondary"
                        : "bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface border-m3-outline"
                    }`}
                    title="Salin pesan ke clipboard"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    <span>{copied ? "Tersalin" : "Salin"}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  {prevClass && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClass(prevClass);
                        setToastMsg(`Beralih ke ${prevClass}`);
                        setTimeout(() => setToastMsg(null), 2500);
                      }}
                      className="h-9 px-3 rounded-xl text-xs font-medium text-m3-onSurface bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      title={`Kembali ke ${prevClass}`}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Kembali</span>
                    </button>
                  )}

                  {nextClass && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClass(nextClass);
                        setToastMsg(`Beralih ke ${nextClass}`);
                        setTimeout(() => setToastMsg(null), 2500);
                      }}
                      className="h-9 px-3 rounded-xl text-xs font-medium text-m3-primary bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      title={`Lanjut ke ${nextClass}`}
                    >
                      <span>Lanjut</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
