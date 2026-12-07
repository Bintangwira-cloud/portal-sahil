"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  ChevronRight,
  BookOpen,
  CheckCircle2,
  Calendar as CalendarIcon,
  Clock,
  CheckSquare,
  User,
  BookMarked,
  FileQuestion,
  FileText,
  MapPin,
  Coffee,
  GraduationCap,
  Award,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { GuruDashboardView } from "@/components/GuruDashboardView";
import { AdminLiveCharts, AdminLiveChartsProvider, AdminSidebarStackedFeed } from "@/components/AdminLiveCharts";
import { MadingBoard } from "@/components/MadingBoard";
import { MiniCalendar } from "@/components/MiniCalendar";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { getEquivalentClasses, getScheduleSlots, HARI } from "@/lib/constants";
import { compareScheduleSlots, getWIBDateString } from "@/lib/utils/date";
import { AdminSMADisciplineAlert } from "@/components/AdminSMADisciplineAlert";
import { AdminActionCenterWidget } from "@/components/AdminActionCenterWidget";
import { AdminScheduleWhatsAppShare } from "@/components/AdminScheduleWhatsAppShare";
import { AdminAssignmentWhatsAppShare } from "@/components/AdminAssignmentWhatsAppShare";
import {
  StudentJournalCalendarWidget,
  StudentCalendarAttendance,
  StudentCalendarLeave,
  StudentCalendarKaldik,
  StudentCalendarAssignment,
  StudentCalendarMutabaah,
  StudentCalendarScheduleSlot,
} from "@/components/StudentJournalCalendarWidget";
import { SMADisciplineWidget } from "@/components/SMADisciplineWidget";

export default function DashboardHome() {
  const { user } = useAuth();
  const [activeTaps, setActiveTaps] = useState<any[]>([]);
  const [preparedTaps, setPreparedTaps] = useState<any[]>([]);
  const [recentJournals, setRecentJournals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [mutabaahCount, setMutabaahCount] = useState<number>(0);
  const [kehadiranCount, setKehadiranCount] = useState<number>(0);
  const [hasAttendedToday, setHasAttendedToday] = useState<boolean>(false);
  const [rapotCount, setRapotCount] = useState<number>(0);
  const [daurohCount, setDaurohCount] = useState<number>(0);
  const [todayName, setTodayName] = useState<string>("");
  const [calendarAttendance, setCalendarAttendance] = useState<StudentCalendarAttendance[]>([]);
  const [calendarLeaves, setCalendarLeaves] = useState<StudentCalendarLeave[]>([]);
  const [calendarKaldik, setCalendarKaldik] = useState<StudentCalendarKaldik[]>([]);
  const [calendarAssignments, setCalendarAssignments] = useState<StudentCalendarAssignment[]>([]);
  const [calendarScoresMap, setCalendarScoresMap] = useState<Record<string, number>>({});
  const [calendarMutabaah, setCalendarMutabaah] = useState<StudentCalendarMutabaah[]>([]);
  const [schedulesByDay, setSchedulesByDay] = useState<Record<string, StudentCalendarScheduleSlot[]>>({});

  const poinSantri = Math.min(100, Math.max(78, 82 + Math.min(10, kehadiranCount) + Math.min(8, rapotCount * 2)));

  const filteredTaps = activeTaps;
  const filteredJournals = recentJournals;

  useEffect(() => {
    const fetchSiswaData = async () => {
      if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) {
        setLoading(false);
        return;
      }
      try {
        const db = getDb();
        if (!db) return;
        const equivalents = getEquivalentClasses(user.className || "");

        let taps: any[] = [];
        if (equivalents.length > 0) {
          const qTap = query(collection(db, "assignments"), where("targetClass", "in", equivalents));
          const [snapTap, ansSnap] = await Promise.all([
            getDocs(qTap),
            getDocs(query(collection(db, "student_answers"), where("studentId", "==", user.id))),
          ]);

          const submittedIds = new Set<string>();
          const scoresMap: Record<string, number> = {};
          ansSnap.docs.forEach((d) => {
            const dt = d.data();
            const sc = typeof dt.score === "number" ? dt.score : Number(dt.score);
            if (dt.assignmentId) {
              submittedIds.add(dt.assignmentId);
              if (Number.isFinite(sc)) scoresMap[dt.assignmentId] = sc;
            }
            if (dt.quizId) {
              submittedIds.add(dt.quizId);
              if (Number.isFinite(sc)) scoresMap[dt.quizId] = sc;
            }
          });
          setCalendarScoresMap(scoresMap);
          setRapotCount(ansSnap.size);

          const allClassTaps = snapTap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
          setCalendarAssignments(allClassTaps);
          taps = allClassTaps
            .filter((t) => t.status === "aktif" && !submittedIds.has(t.id) && !(t.quizId && submittedIds.has(t.quizId)))
            .slice(0, 3);
          setPreparedTaps(
            allClassTaps
              .filter((t) => t.status === "belum_dibuka" && !submittedIds.has(t.id) && !(t.quizId && submittedIds.has(t.quizId)))
              .slice(0, 4)
          );
        }
        setActiveTaps(taps);

        if (user.id) {
          const localToday = getWIBDateString();
          const [snapMutabaah, snapAttAll, snapLeaves, snapDauroh] = await Promise.all([
            getDocs(query(collection(db, "mutabaah_tahfizh"), where("studentId", "==", user.id))),
            getDocs(query(collection(db, "attendance"), where("studentId", "==", user.id))),
            getDocs(query(collection(db, "leave_requests"), where("studentId", "==", user.id))),
            getDocs(query(collection(db, "dauroh_registrations"), where("userId", "==", user.id))),
          ]);

          setMutabaahCount(snapMutabaah.size);
          setCalendarMutabaah(snapMutabaah.docs.map((d) => ({ id: d.id, ...d.data() } as StudentCalendarMutabaah)));

          const attList = snapAttAll.docs.map((d) => d.data() as StudentCalendarAttendance);
          setCalendarAttendance(attList);
          setKehadiranCount(attList.filter((a) => a.status === "hadir" || a.status === "hadir_rekaman").length);
          setHasAttendedToday(attList.some((a) => a.date === localToday));

          setCalendarLeaves(snapLeaves.docs.map((d) => d.data() as StudentCalendarLeave));
          setDaurohCount(snapDauroh.size);
        }

        const localToday = getWIBDateString();
        const snapKaldik = await getDocs(query(collection(db, "kaldik"), orderBy("startDate", "desc"), limit(120)));
        const kaldikList = snapKaldik.docs.map((d) => ({ id: d.id, ...d.data() } as StudentCalendarKaldik));
        setCalendarKaldik(kaldikList);
        const holidayDoc = kaldikList.find((dt) => {
          if (dt.type !== "libur") return false;
          const st = dt.startDate;
          const en = dt.endDate || dt.startDate;
          return localToday >= st && localToday <= en;
        });

        const dayIdx = new Date().getDay();
        const isWeekend = dayIdx === 0 || dayIdx === 6;
        setTodayName(isWeekend ? "Akhir Pekan" : holidayDoc ? (holidayDoc.title || "Hari Libur") : HARI[dayIdx - 1]);

        if (equivalents.length > 0) {
          const qJadwalAll = query(collection(db, "schedules"), where("angkatan", "in", equivalents));
          const snapJadwalAll = await getDocs(qJadwalAll);
          const dayMap: Record<string, StudentCalendarScheduleSlot[]> = {};

          for (const dayLabel of HARI) {
            const matchedDoc = snapJadwalAll.docs.find((d) => d.data().hari === dayLabel)?.data();
            const rawSlots = matchedDoc?.slots || {};
            const rawSlotDefs =
              Array.isArray(matchedDoc?.slotDefs) && matchedDoc.slotDefs.length > 0
                ? matchedDoc.slotDefs
                : getScheduleSlots(dayLabel, user.className || "");
            const sortedDefs = [...rawSlotDefs].sort(compareScheduleSlots);
            dayMap[dayLabel] = sortedDefs.map((def: any) => {
              const info = rawSlots[def.id];
              return {
                id: def.id,
                time: def.time,
                mapel: info?.subject || "Kosong",
                guru: info?.teacher || "-",
                location: info?.location || "Kelas",
              };
            });
          }
          setSchedulesByDay(dayMap);
        } else {
          setSchedulesByDay({});
        }

        const qJournals = query(
          collection(db, "daily_progress"),
          where("className", "in", equivalents.length > 0 ? equivalents : [""])
        );
        const snapJ = await getDocs(qJournals);
        let jList = snapJ.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            ...raw,
            topic: raw.topic || raw.chapter || "",
            chapter: raw.chapter || raw.topic || "",
            timestamp: raw.timestamp || raw.createdAt || raw.updatedAt || 0,
          } as any;
        });

        if (user.category) {
          jList = jList.filter((item) => !item.category || item.category === user.category);
        }

        jList.sort((a, b) => {
          const dateComp = String(b.date || "").localeCompare(String(a.date || ""));
          if (dateComp !== 0) return dateComp;
          return (b.timestamp || 0) - (a.timestamp || 0);
        });
        setRecentJournals(jList);
      } catch (e) {
        console.error("Error fetching siswa dashboard data", e);
      }
      setLoading(false);
    };

    fetchSiswaData();
  }, [user]);

  if (!user) return null;

  return (
    <div className="space-y-6 pb-12">
      {/* Admin Compact Context Header */}
      {user.role === "admin" && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-m3-outline">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-m3-onSurface tracking-tight">
              Ringkasan operasional Ma&apos;had
            </h1>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              Pemantauan presensi harian, jurnal KBM, keuangan, dan tindakan admin
            </p>
          </div>
        </div>
      )}

      {/* Pengajar Tahsina View */}
      {user.role === "pengajar_tahsina" && (
        <div className="space-y-4">
          <div className="bg-m3-surface rounded-2xl p-6 border border-m3-outline shadow-m3-1 space-y-4">
            <div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                Pengajar Tahsina
              </span>
              <h2 className="text-lg font-bold text-m3-onSurface mt-2">
                Ahlan wa Sahlan, {user.name}
              </h2>
              <p className="text-xs text-m3-onSurfaceVariant mt-1">
                Pilih kelas di bawah ini untuk mengisi daftar hadir peserta dan capaian tahsin harian.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/dashboard/guru/absen?tab=students&class=Tahsina%20-%20Pra%20I'dad%20A"
                className="p-4 rounded-xl bg-m3-surfaceLow hover:bg-m3-secondaryContainer/40 border border-m3-outline transition flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-m3-onSurface">Pra I&apos;dad A</div>
                  <div className="text-xs text-m3-onSurfaceVariant mt-0.5">Senin &amp; Jumat &bull; Pagi (09.00) &amp; Sore (15.30)</div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-mti-navy text-white text-xs font-semibold">
                  Buka Absen
                </span>
              </Link>
              <Link
                href="/dashboard/guru/absen?tab=students&class=Tahsina%20-%20Pra%20I'dad%20B"
                className="p-4 rounded-xl bg-m3-surfaceLow hover:bg-m3-secondaryContainer/40 border border-m3-outline transition flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-m3-onSurface">Pra I&apos;dad B</div>
                  <div className="text-xs text-m3-onSurfaceVariant mt-0.5">Rabu &amp; Kamis &bull; Pagi (09.00) &amp; Sore (15.30)</div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-m3-secondary text-m3-onSecondary text-xs font-semibold">
                  Buka Absen
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Guru & Wali Kelas View */}
      {(user.role === "guru" || user.role === "wali_kelas") && (
        <div className="w-full">
          <GuruDashboardView />
        </div>
      )}

      {/* Admin View */}
      {user.role === "admin" && (
        <AdminLiveChartsProvider>
          <AdminActionCenterWidget />
          <AdminSMADisciplineAlert />
          <AdminScheduleWhatsAppShare />
          <AdminAssignmentWhatsAppShare defaultOpen={false} />

          <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <div className="lg:col-span-2 xl:col-span-3 space-y-6">
              <AdminLiveCharts />
            </div>

            <div className="space-y-6">
              <MiniCalendar />
              <MadingBoard isAdmin={true} />
              <AdminSidebarStackedFeed />
            </div>
          </div>
        </AdminLiveChartsProvider>
      )}

      {/* Siswa & Wali Murid View */}
      {(user.role === "siswa" || user.role === "wali_murid") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <div className="lg:col-span-2 xl:col-span-3 space-y-6">
            {/* Student Context Banner (Ultra-Compact matching Kedisiplinan bar) */}
            <div className="bg-m3-surface border border-m3-outline rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-m3-1 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-md text-[11px] font-medium">
                    <GraduationCap className="w-3 h-3" strokeWidth={1.5} />
                    <span>{user.className || user.category}</span>
                  </span>
                  <span className="text-[11px] text-m3-onSurfaceVariant truncate">
                    {todayName || "Hari ini"} &bull; {kehadiranCount} presensi &bull; {rapotCount} tugas
                  </span>
                </div>
                <h1 className="text-base sm:text-lg font-semibold text-m3-onSurface tracking-tight truncate mt-0.5">
                  {user.name}
                </h1>
              </div>

              <div className="bg-m3-surfaceLow rounded-xl px-3 py-1.5 border border-m3-outline text-right shrink-0">
                <span className="text-[10px] font-medium text-m3-tertiary block leading-none">
                  Indeks
                </span>
                <div className="flex items-baseline justify-end gap-0.5 mt-0.5 tabular-nums">
                  <span className="text-base sm:text-lg font-bold text-m3-onSurface leading-none">{poinSantri}</span>
                  <span className="text-[11px] text-m3-onSurfaceVariant leading-none">/100</span>
                </div>
              </div>
            </div>

            <SMADisciplineWidget />

            {/* 0. Pusat Informasi & Pengingat Umum Siswa */}
            {(() => {
              const todayStr = getWIBDateString();
              const upcomingEvents = calendarKaldik
                .filter((ev) => (ev.endDate || ev.startDate) >= todayStr)
                .slice(0, 2);
              const totalInfo =
                activeTaps.length +
                preparedTaps.length +
                upcomingEvents.length +
                (!hasAttendedToday ? 1 : 0);

              return (
                <div className="bg-m3-surface border border-m3-outline rounded-2xl p-4 sm:p-5 shadow-m3-1 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-m3-onSurface text-sm sm:text-base">
                        Informasi &amp; pengingat siswa
                      </h2>
                      <p className="text-xs text-m3-onSurfaceVariant">
                        Ringkasan ujian, tugas terjadwal, presensi, &amp; agenda lembaga.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-xs font-mono tabular-nums bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                      {totalInfo}
                    </span>
                  </div>

                  {totalInfo === 0 ? (
                    <p className="text-xs text-m3-onSurfaceVariant">
                      Semua informasi, tugas, dan presensi hari ini sudah terpantau.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {activeTaps.map((tap) => (
                        <Link
                          key={`info-act-${tap.id}`}
                          href={`/dashboard/siswa/tugas/${tap.id}`}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-surfaceLow hover:border-m3-primary border border-m3-outline transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-m3-onSurface truncate">
                              {tap.quizTitle || tap.title}
                            </p>
                            <p className="text-[11px] text-m3-onSurfaceVariant">
                              {tap.category || "Tugas"} &bull; Dibuka &amp; siap dikerjakan
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer shrink-0">
                            Kerjakan
                          </span>
                        </Link>
                      ))}

                      {preparedTaps.map((tap) => (
                        <div
                          key={`info-prep-${tap.id}`}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-m3-onSurface truncate">
                              {tap.quizTitle || tap.title}
                            </p>
                            <p className="text-[11px] text-m3-onSurfaceVariant">
                              {tap.category || "Ujian"} &bull; Disiapkan Ustadz, menunggu jadwal dibuka
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
                            Belum Dibuka
                          </span>
                        </div>
                      ))}

                      {!hasAttendedToday && (
                        <Link
                          href="/dashboard/siswa/absen"
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-surfaceLow hover:border-m3-secondary border border-m3-outline transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-m3-onSurface">
                              Presensi harian belum diisi
                            </p>
                            <p className="text-[11px] text-m3-onSurfaceVariant">
                              Isi presensi kehadiran hari ini ({todayName || "Hari ini"})
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer shrink-0">
                            Isi Presensi
                          </span>
                        </Link>
                      )}

                      {upcomingEvents.map((ev) => (
                        <div
                          key={`info-kaldik-${ev.id}`}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-m3-onSurface truncate">
                              {ev.title}
                            </p>
                            <p className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                              Agenda Kaldik &bull; {ev.startDate}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant shrink-0">
                            Agenda
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 1. Kalender Belajar & Jurnal (Tampilan Utama di HP & Desktop) */}
            <div className="bg-m3-surface border border-m3-outline rounded-2xl p-4 sm:p-5 shadow-m3-1 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-m3-onSurface text-base">
                    Kalender belajar &amp; jurnal
                  </h2>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Jurnal materi, jadwal pelajaran, kaldik, kehadiran, tugas, &amp; hafalan dalam satu tampilan.
                  </p>
                </div>
                <Link
                  href="/dashboard/siswa/jadwal"
                  className="text-xs font-medium text-m3-primary hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Jadwal sepekan</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </div>
              <StudentJournalCalendarWidget
                journals={filteredJournals}
                attendanceRecords={calendarAttendance}
                leaveRequests={calendarLeaves}
                kaldikEvents={calendarKaldik}
                assignments={calendarAssignments}
                submittedScoresMap={calendarScoresMap}
                mutabaahRecords={calendarMutabaah}
                schedulesByDay={schedulesByDay}
                loading={loading}
              />
            </div>

            {/* 2. Tugas & Evaluasi Aktif (Tetap tampil terpisah karena prioritas) */}
            <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 p-4 sm:p-5">
              <div className="flex justify-between items-center mb-3.5">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-m3-onSurface text-base">
                    Tugas &amp; evaluasi aktif
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-mono tabular-nums ${
                      filteredTaps.length > 0
                        ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                        : "bg-m3-outlineVariant text-m3-onSurface"
                    }`}
                  >
                    {filteredTaps.length}
                  </span>
                </div>
                <Link href="/dashboard/siswa/tugas" className="text-xs font-medium text-m3-primary hover:underline flex items-center gap-1 py-1">
                  <span>Semua tugas</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-m3-surfaceLow h-36 rounded-xl border border-m3-outline" />
                  ))}
                </div>
              ) : filteredTaps.length === 0 ? (
                <div className="bg-m3-secondaryContainer/35 border border-m3-secondary/25 rounded-xl p-5 text-center flex flex-col items-center">
                  <CheckCircle2 className="w-6 h-6 text-m3-secondary mb-1.5" strokeWidth={1.5} />
                  <p className="font-medium text-sm text-m3-onSurface">Semua tugas aktif sudah selesai</p>
                  <p className="text-xs text-m3-onSurfaceVariant mt-0.5">Tidak ada tugas yang tertunda saat ini.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredTaps.map((tap) => (
                    <Link
                      key={tap.id}
                      href={`/dashboard/siswa/tugas/${tap.id}`}
                      className="bg-m3-surfaceLow border border-m3-outline hover:border-m3-primary rounded-xl p-4 transition-colors duration-150 ease-academic flex flex-col justify-between min-h-[136px] group"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-m3-primaryContainer text-m3-onPrimaryContainer text-xs font-medium rounded-md">
                            <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {tap.category || tap.subject || "Tugas"}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-m3-onSurfaceVariant tabular-nums">
                            <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {tap.questions?.length > 0 ? `${tap.questions.length} soal` : "Evaluasi"}
                          </span>
                        </div>
                        <h3 className="font-medium text-m3-onSurface text-sm leading-snug line-clamp-2 group-hover:text-m3-primary">
                          {tap.quizTitle || tap.title || "Tugas Mandiri"}
                        </h3>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-m3-outline flex justify-between items-center text-xs font-medium text-m3-primary">
                        <span>Kerjakan sekarang</span>
                        <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-6">
            <MadingBoard isAdmin={false} />

            <div className="space-y-3">
              <h2 className="font-semibold text-m3-onSurface text-base">
                Ringkasan aktivitas
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/dashboard/siswa/tugas"
                  className="bg-m3-surface border border-m3-outline hover:border-m3-primary rounded-xl p-4 flex flex-col justify-between min-h-[112px] shadow-m3-1 transition-colors duration-150 ease-academic"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-m3-onSurfaceVariant">Tugas</span>
                    <CheckCircle2 className="w-4 h-4 text-m3-tertiary" strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
                      {rapotCount}
                    </div>
                    <span className="text-xs text-m3-tertiary mt-1.5 block">Tuntas dikerjakan</span>
                  </div>
                </Link>

                <Link
                  href="/dashboard/siswa/absen"
                  className="bg-m3-surface border border-m3-outline hover:border-m3-secondary rounded-xl p-4 flex flex-col justify-between min-h-[112px] shadow-m3-1 transition-colors duration-150 ease-academic"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-m3-onSurfaceVariant">Presensi</span>
                    <UserCheck className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
                      {kehadiranCount}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-m3-secondary mt-1.5">
                      <CheckSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{hasAttendedToday ? "Hadir hari ini" : "Isi presensi"}</span>
                    </span>
                  </div>
                </Link>

                <Link
                  href="/dashboard/siswa/mutabaah"
                  className="bg-m3-surface border border-m3-outline hover:border-m3-primary rounded-xl p-4 flex flex-col justify-between min-h-[112px] shadow-m3-1 transition-colors duration-150 ease-academic"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-m3-onSurfaceVariant">Tahfidz</span>
                    <BookMarked className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
                      {mutabaahCount}
                    </div>
                    <span className="text-xs text-m3-primary mt-1.5 block">Riwayat setoran</span>
                  </div>
                </Link>

                <Link
                  href="/dashboard/siswa/dauroh"
                  className="bg-m3-surface border border-m3-outline hover:border-m3-primary rounded-xl p-4 flex flex-col justify-between min-h-[112px] shadow-m3-1 transition-colors duration-150 ease-academic"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-m3-onSurfaceVariant">Dauroh</span>
                    <Award className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-m3-onSurface leading-none tabular-nums">
                      {daurohCount}
                    </div>
                    <span className="text-xs text-m3-primary mt-1.5 block">Agenda diikuti</span>
                  </div>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
