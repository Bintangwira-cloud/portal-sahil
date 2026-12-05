"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { MiniCalendar } from "@/components/MiniCalendar";
import Link from "next/link";
import { Calendar, Clock, BookOpen, User, MapPin, Coffee, GraduationCap, ChevronRight } from "lucide-react";
import { HARI, getScheduleSlots, getEquivalentClasses, ScheduleSlot } from "@/lib/constants";
import { compareScheduleSlots } from "@/lib/utils/date";
import { SMADisciplineWidget } from "@/components/SMADisciplineWidget";

export default function SiswaJadwal() {
  const { user } = useAuth();
  const [weeklySchedule, setWeeklySchedule] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  
  const todayIndex = new Date().getDay(); // 0 = Minggu, 1 = Senin, ..., 5 = Jumat
  const todayName = todayIndex >= 1 && todayIndex <= 5 ? HARI[todayIndex - 1] : "Senin";
  
  const [activeDay, setActiveDay] = useState(todayName);
  const [pendingSubjects, setPendingSubjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchSchedule = async () => {
      if (!user || !user.className) return;
      
      const db = getDb();
      if (!db) return;
      
      setLoading(true);
      try {
        const equivalents = getEquivalentClasses(user.className || "");
        const q = query(
          collection(db, "schedules"),
          where("angkatan", "in", equivalents)
        );
        const snap = await getDocs(q);
        
        const data: Record<string, any> = {};
        snap.forEach(doc => {
          const d = doc.data();
          data[d.hari] = { slots: d.slots || {}, slotDefs: d.slotDefs || null };
        });
        
        
        setWeeklySchedule(data);

        // Fetch pending assignments (support targetClass and targetKelas)
        const aSnap1 = await getDocs(query(collection(db, "assignments"), where("targetClass", "in", equivalents), where("status", "==", "aktif")));
        const aSnap2 = await getDocs(query(collection(db, "assignments"), where("targetKelas", "in", equivalents), where("status", "==", "aktif")));
        const allAssignmentsMap = new Map<string, any>();
        aSnap1.docs.forEach(d => allAssignmentsMap.set(d.id, { id: d.id, ...d.data() }));
        aSnap2.docs.forEach(d => allAssignmentsMap.set(d.id, { id: d.id, ...d.data() }));

        const ansSnap = await getDocs(query(collection(db, "student_answers"), where("studentId", "==", user.id)));
        const doneIds = new Set<string>();
        ansSnap.docs.forEach(d => {
          const dt = d.data();
          if (dt.assignmentId) doneIds.add(dt.assignmentId);
          if (dt.quizId) doneIds.add(dt.quizId);
        });
        
        const pending = new Set<string>();
        allAssignmentsMap.forEach((data, docId) => {
          if (!doneIds.has(docId) && !(data.quizId && doneIds.has(data.quizId))) {
            pending.add(data.quizTitle || data.title || data.subject);
          }
        });
        setPendingSubjects(pending);

      } catch (err) {
        console.error("Gagal memuat jadwal:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSchedule();
  }, [user]);

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return <div className="p-4 text-m3-error">Akses ditolak.</div>;

  const todayData = weeklySchedule[activeDay] || {};
  const rawSlots = todayData.slotDefs || getScheduleSlots(activeDay, user.className || "");
  const slots = [...rawSlots].sort(compareScheduleSlots);

  const getTeacherTonalAccent = (teacherName: string) => {
    if (!teacherName || teacherName.trim() === "" || teacherName === "-") {
      return { border: "border-l-m3-outline", text: "text-m3-onSurfaceVariant", bg: "bg-m3-surfaceLow" };
    }
    const accents = [
      { border: "border-l-[#07364B]", text: "text-[#07364B] dark:text-[#7BD0FF]", bg: "bg-[#D8EAF2] dark:bg-[#07364B]/40" },
      { border: "border-l-[#006B36]", text: "text-[#006B36] dark:text-[#70DB98]", bg: "bg-[#D6F5E1] dark:bg-emerald-950/40" },
      { border: "border-l-[#785900]", text: "text-[#785900] dark:text-[#ECC254]", bg: "bg-[#FFF0C2] dark:bg-amber-950/40" },
      { border: "border-l-[#2E5C6E]", text: "text-[#2E5C6E] dark:text-[#A0D4E6]", bg: "bg-[#E5F2F7] dark:bg-slate-800" },
      { border: "border-l-[#1E4D2B]", text: "text-[#1E4D2B] dark:text-[#90D4A3]", bg: "bg-[#E2F5E8] dark:bg-slate-800" },
    ];
    const normalized = teacherName.toLowerCase()
      .replace(/ustadzah\s+/g, '')
      .replace(/ustadz\s+/g, '')
      .replace(/ust\.\s+/g, '')
      .replace(/ust\s+/g, '')
      .replace(/coach\s+/g, '')
      .trim()
      .split(' ')[0];

    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % accents.length;
    return accents[index];
  };

  return (
    <div className="w-full space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-5">
          {/* Header Banner */}
          <div className="bg-m3-surface border border-m3-outline p-5 sm:p-6 rounded-2xl shadow-m3-1 text-m3-onSurface relative overflow-hidden transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-full text-xs font-semibold">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {user.className}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-m3-onSurfaceVariant bg-m3-surfaceLow border border-m3-outline px-2.5 py-1 rounded-full">
                    <Clock className="w-3 h-3" /> Hari Ini: {todayName}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2 text-m3-onSurface">
                  <Calendar className="w-6 h-6 sm:w-7 sm:h-7 text-m3-primary" />
                  <span>Jadwal Pelajaran</span>
                </h1>
                <p className="text-m3-onSurfaceVariant font-medium text-xs sm:text-sm mt-0.5">
                  Rangkaian jadwal KBM pekanan dan sesi belajar mengajar.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="text-xs font-semibold tabular-nums text-m3-onPrimaryContainer bg-m3-primaryContainer px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {slots.length} Sesi Terdaftar
                </span>
              </div>
            </div>
          </div>

          {/* Reminder Jadwal Tausiyah & Kedisiplinan Santri SMA */}
          <SMADisciplineWidget />

          {/* Day Navigation Tabs */}
          <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 bg-m3-surfaceLow rounded-2xl border border-m3-outline overflow-x-auto">
            {HARI.map((h) => {
              const isToday = h === todayName;
              const isActive = h === activeDay;
              return (
                <button
                  key={h}
                  onClick={() => setActiveDay(h)}
                  className={`flex-1 min-w-[70px] sm:min-w-[90px] py-2 sm:py-2.5 px-2 rounded-xl text-xs font-semibold transition flex flex-col items-center justify-center gap-0.5 relative cursor-pointer ${
                    isActive
                      ? "bg-mti-navy text-white shadow-m3-1"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface"
                  }`}
                >
                  <span className="text-xs">{h}</span>
                  {isToday && (
                    <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${isActive ? "text-m3-secondaryContainer" : "text-m3-secondary"}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary"></span>
                      Hari Ini
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Schedule Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 py-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-m3-surfaceLow border border-m3-outline h-36 rounded-2xl"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {slots.length === 0 ? (
                <div className="col-span-full text-center py-16 bg-m3-surface rounded-2xl border border-dashed border-m3-outline text-m3-onSurfaceVariant flex flex-col items-center justify-center">
                  <Calendar className="w-8 h-8 text-m3-onSurfaceVariant/40 mb-2" />
                  <p className="text-sm font-bold text-m3-onSurface">Tidak Ada Sesi Belajar</p>
                  <p className="text-xs text-m3-onSurfaceVariant mt-0.5">Tidak ada jadwal KBM yang tercatat untuk hari {activeDay}.</p>
                </div>
              ) : (
                slots.map((slot: ScheduleSlot) => {
                  const data = todayData.slots?.[slot.id];
                  const isIstirahat = !data || !data.subject;

                  if (isIstirahat) {
                    return (
                      <div
                        key={slot.id}
                        className="bg-m3-surfaceLow border border-m3-outline border-dashed rounded-2xl p-4 flex items-center justify-between"
                      >
                        <div className="space-y-0.5">
                          <span className="text-xs font-semibold text-m3-onSurfaceVariant">
                            {slot.name}
                          </span>
                          <div className="text-xs font-semibold tabular-nums text-m3-onSurface flex items-center gap-1">
                            <Clock className="w-3 h-3 text-m3-onSurfaceVariant" />
                            <span>{slot.time}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-m3-onSurfaceVariant bg-m3-surface px-3 py-1 rounded-xl border border-m3-outline">
                          <Coffee className="w-3.5 h-3.5" />
                          <span>Istirahat / Jam Bebas</span>
                        </div>
                      </div>
                    );
                  }

                  const tonal = getTeacherTonalAccent(data.teacher || "");
                  const hasTask = pendingSubjects.has(data.subject);

                  return (
                    <div
                      key={slot.id}
                      className={`bg-m3-surface border border-m3-outline ${tonal.border} border-l-4 rounded-2xl p-5 shadow-m3-1 hover:shadow-m3-2 transition relative overflow-hidden flex flex-col justify-between min-h-[155px]`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 ${tonal.bg} ${tonal.text} rounded-full text-[11px] font-semibold`}>
                            {slot.name}
                          </span>

                          {hasTask && (
                            <span className="bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-outline text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <BookOpen className="w-3 h-3" />
                              Tugas Aktif
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-lg sm:text-xl text-m3-onSurface leading-snug line-clamp-2 mt-1">
                          {data.subject}
                        </h3>
                      </div>

                      <div className="space-y-1.5 mt-3 pt-3 border-t border-m3-outline">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-m3-onSurfaceVariant tabular-nums">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-m3-primary shrink-0" />
                            <span>{slot.time}</span>
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-semibold bg-m3-surfaceLow text-m3-onSurfaceVariant px-2 py-0.5 rounded-md border border-m3-outline">
                            <MapPin className="w-3 h-3 text-m3-primary" />
                            <span>{data.location || "Kelas"}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-m3-onSurface truncate">
                          <User className="w-3.5 h-3.5 text-m3-primary shrink-0" />
                          <span className="truncate">{data.teacher || "-"}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Aside Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className="space-y-4">
            <MiniCalendar />
            <Link
              href="/dashboard/siswa/kaldik"
              className="w-full py-3 text-center text-xs font-semibold text-m3-onSecondaryContainer bg-m3-secondaryContainer hover:opacity-90 rounded-2xl transition border border-m3-outline flex items-center justify-center gap-2 shadow-m3-1"
            >
              <Calendar className="w-4 h-4" />
              <span>Kalender Akademik Setahun</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
