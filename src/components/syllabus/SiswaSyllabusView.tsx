"use client";

import React, { useState, useEffect, useMemo } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Layers,
  Calendar,
  User,
  Info,
  Check,
} from "lucide-react";
import { Syllabus, SyllabusTopic, DailyProgress } from "@/types";
import { normalizeClassName, getEquivalentClasses } from "@/lib/constants";
import { DEFAULT_SEED_SYLLABI, calculateSyllabusProgress } from "@/lib/syllabus";
import { formatIndonesianDate, getWIBDayName } from "@/lib/utils/date";

interface SiswaSyllabusViewProps {
  studentClass: string;
  category?: string;
  journals?: DailyProgress[];
  syllabi?: Syllabus[];
}

export default function SiswaSyllabusView({
  studentClass,
  category,
  journals = [],
  syllabi: initialSyllabi,
}: SiswaSyllabusViewProps) {
  const [syllabi, setSyllabi] = useState<Syllabus[]>(initialSyllabi || []);
  const [loading, setLoading] = useState<boolean>(!initialSyllabi || initialSyllabi.length === 0);
  const [selectedSyllabusId, setSelectedSyllabusId] = useState<string>("");
  const [expandedMeeting, setExpandedMeeting] = useState<number | null>(null);

  // Fetch syllabi if not provided
  useEffect(() => {
    if (initialSyllabi && initialSyllabi.length > 0) {
      setSyllabi(initialSyllabi);
      setLoading(false);
      return;
    }

    const fetchSyllabi = async () => {
      const db = getDb();
      if (!db) {
        setSyllabi(DEFAULT_SEED_SYLLABI);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const snap = await getDocs(collection(db, "syllabi"));
        let list: Syllabus[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as Syllabus);
        });
        if (list.length === 0) {
          list = DEFAULT_SEED_SYLLABI;
        }
        setSyllabi(list);
      } catch (err) {
        console.error("Gagal memuat data silabus siswa:", err);
        setSyllabi(DEFAULT_SEED_SYLLABI);
      } finally {
        setLoading(false);
      }
    };

    fetchSyllabi();
  }, [initialSyllabi]);

  // Filter syllabi matching this student's class
  const classSyllabi = useMemo(() => {
    if (!studentClass) return [];
    const normClass = normalizeClassName(studentClass);
    const equivalents = getEquivalentClasses(studentClass);

    return syllabi.filter((s) => {
      const sNorm = normalizeClassName(s.className || "");
      const matchClass = sNorm === normClass || equivalents.includes(s.className);
      if (matchClass) return true;
      if (!s.className || s.className === "Semua Kelas") {
        if (category && s.category === category) return true;
      }
      return false;
    });
  }, [syllabi, studentClass, category]);

  // Set default selected syllabus
  useEffect(() => {
    if (classSyllabi.length > 0) {
      const exists = classSyllabi.some((s) => s.id === selectedSyllabusId);
      if (!exists) {
        setSelectedSyllabusId(classSyllabi[0].id);
      }
    }
  }, [classSyllabi, selectedSyllabusId]);

  const activeSyllabus = useMemo(() => {
    return classSyllabi.find((s) => s.id === selectedSyllabusId) || classSyllabi[0] || null;
  }, [classSyllabi, selectedSyllabusId]);

  // Calculate progress for the active syllabus
  const progressData = useMemo(() => {
    if (!activeSyllabus) return null;
    return calculateSyllabusProgress(activeSyllabus, journals);
  }, [activeSyllabus, journals]);

  // Identify next upcoming meeting (for tahdhir)
  const nextMeeting = useMemo(() => {
    if (!activeSyllabus || !progressData) return null;
    return (
      activeSyllabus.topics.find((t) => !progressData.coveredMeetingNos.has(t.meetingNo)) || null
    );
  }, [activeSyllabus, progressData]);

  if (loading) {
    return (
      <div className="bg-m3-surface rounded-2xl p-8 border border-m3-outline shadow-m3-1 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-m3-secondary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-m3-onSurfaceVariant font-medium">
          Memuat target kurikulum dan silabus kelas antum...
        </p>
      </div>
    );
  }

  if (classSyllabi.length === 0) {
    return (
      <div className="bg-m3-surface rounded-2xl p-8 border border-m3-outline shadow-m3-1 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-m3-surfaceContainer text-m3-onSurfaceVariant flex items-center justify-center mx-auto">
          <BookOpen className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-m3-onSurface text-base">
          Silabus Belum Tersedia untuk Kelas Ini
        </h3>
        <p className="text-xs text-m3-onSurfaceVariant max-w-md mx-auto">
          Silabus pembelajaran terstruktur untuk kelas {studentClass} sedang disusun oleh bagian kurikulum.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Subject Switcher Tabs if multiple syllabi */}
      {classSyllabi.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {classSyllabi.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSyllabusId(s.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-2 tabular-nums ${
                selectedSyllabusId === s.id
                  ? "bg-m3-secondary text-white shadow-m3-1"
                  : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:border-m3-secondary"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{s.subject}</span>
              <span className="text-[11px] opacity-80">({s.topics.length} Pertemuan)</span>
            </button>
          ))}
        </div>
      )}

      {activeSyllabus && progressData && (
        <>
          {/* Header Banner & Progress Bar */}
          <div className="bg-mti-navy text-white rounded-2xl p-6 sm:p-7 shadow-m3-1 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-white">
                    {activeSyllabus.className}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-white/90 tabular-nums">
                    Semester {activeSyllabus.semester}
                  </span>
                  {activeSyllabus.kitabRujukan && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-white/90 inline-flex items-center gap-1">
                      <BookOpen className="w-3 h-3" /> {activeSyllabus.kitabRujukan}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {activeSyllabus.subject}
                </h2>
                {activeSyllabus.description && (
                  <p className="text-xs text-white/80 max-w-2xl leading-relaxed">
                    {activeSyllabus.description}
                  </p>
                )}
              </div>

              {/* Status Badge */}
              <div className="shrink-0 text-left sm:text-right space-y-1 bg-white/10 p-4 rounded-2xl border border-white/15 tabular-nums">
                <span className="text-xs font-semibold text-white/80 block">
                  Capaian Kurikulum
                </span>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {progressData.progressPercentage}%
                </div>
                <span className="text-xs font-medium text-white/80 block">
                  {progressData.coveredCount} dari {progressData.totalMeetings} Pertemuan Tuntas
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5 pt-2 border-t border-white/15 tabular-nums">
              <div className="w-full bg-white/15 h-3 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-emerald-300 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(progressData.progressPercentage, 3)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-white/80 font-medium">
                <span>Mulai Pertemuan 1</span>
                <span>Target: Pertemuan {progressData.totalMeetings}</span>
              </div>
            </div>
          </div>

          {/* Persiapan Pertemuan Berikutnya (Tahdhir Focus Card) */}
          {nextMeeting && (
            <div className="bg-m3-tertiaryContainer/25 rounded-2xl p-5 sm:p-6 border border-m3-tertiary/50 shadow-m3-1 space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-m3-outline">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-m3-tertiary text-white shadow-m3-1">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-xs font-semibold text-m3-tertiary block">
                      Target Pembelajaran Selanjutnya (Tahdhir)
                    </span>
                    <h3 className="font-bold text-m3-onSurface text-base tabular-nums">
                      Pertemuan {nextMeeting.meetingNo}: {nextMeeting.title}
                    </h3>
                  </div>
                </div>
                {nextMeeting.referencePage && (
                  <span className="px-3 py-1 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer text-xs font-semibold border border-m3-outline/40 inline-flex items-center gap-1.5 tabular-nums">
                    <BookOpen className="w-3.5 h-3.5" /> {nextMeeting.referencePage}
                  </span>
                )}
              </div>

              {nextMeeting.description && (
                <p className="text-xs text-m3-onSurfaceVariant leading-relaxed font-medium">
                  {nextMeeting.description}
                </p>
              )}

              {nextMeeting.subTopics && nextMeeting.subTopics.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-xs font-semibold text-m3-onSurfaceVariant block">
                    Poin yang Akan Dipelajari:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {nextMeeting.subTopics.map((sub, sIdx) => (
                      <div
                        key={sIdx}
                        className="flex items-start gap-2 text-xs text-m3-onSurface bg-m3-surface p-2.5 rounded-xl border border-m3-outline"
                      >
                        <span className="w-5 h-5 rounded-full bg-m3-tertiaryContainer text-m3-onTertiaryContainer font-semibold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {sIdx + 1}
                        </span>
                        <span className="font-medium">{sub}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 bg-m3-tertiaryContainer/60 rounded-xl border border-m3-outline text-xs text-m3-onTertiaryContainer flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Tips Tahdhir:</strong> Baca rujukan materi di atas secara mandiri sebelum sesi dimulai agar lebih mudah memahami penjelasan Ustadz di kelas.
                </span>
              </div>
            </div>
          )}

          {/* Full Syllabus Meeting Roadmap */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-7 border border-m3-outline shadow-m3-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-m3-onSurface text-base tabular-nums">
                    Roadmap Materi Pertemuan ({activeSyllabus.topics.length} Pertemuan)
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Ceklis materi yang telah tuntas dipelajari dan agenda sesi mendatang
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-m3-onSurfaceVariant tabular-nums">
                {progressData.coveredCount} / {activeSyllabus.topics.length} Selesai
              </span>
            </div>

            {/* List of Meetings */}
            <div className="space-y-2.5">
              {activeSyllabus.topics.map((meeting) => {
                const isCompleted = progressData.coveredMeetingNos.has(meeting.meetingNo);
                const isNext = nextMeeting?.meetingNo === meeting.meetingNo;
                const isExpanded = expandedMeeting === meeting.meetingNo;

                // Check if there is journal data matching this meeting
                const matchingJournal = journals.find((j) => {
                  if (j.syllabusId === activeSyllabus.id && j.meetingNo === meeting.meetingNo) return true;
                  const jTopic = (j.topic || j.chapter || "").toLowerCase();
                  return (
                    jTopic.includes(`pertemuan ${meeting.meetingNo}`) ||
                    jTopic.includes(meeting.title.toLowerCase())
                  );
                });

                return (
                  <div
                    key={meeting.meetingNo}
                    className={`rounded-2xl border transition-colors ${
                      isCompleted
                        ? "bg-m3-secondaryContainer/20 border-m3-secondary/40"
                        : isNext
                        ? "bg-m3-tertiaryContainer/20 border-m3-tertiary/60 shadow-m3-1"
                        : "bg-m3-surfaceLow border-m3-outline"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMeeting(isExpanded ? null : meeting.meetingNo)}
                      className="w-full text-left p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Status Icon */}
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs tabular-nums ${
                            isCompleted
                              ? "bg-m3-secondary text-white shadow-m3-1"
                              : isNext
                              ? "bg-m3-tertiary text-white shadow-m3-1"
                              : "bg-m3-surfaceContainer text-m3-onSurfaceVariant"
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <span>{meeting.meetingNo}</span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-m3-onSurfaceVariant tabular-nums">
                              Pertemuan {meeting.meetingNo}
                            </span>
                            {isCompleted && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                                Sudah Dipelajari
                              </span>
                            )}
                            {isNext && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                Target Selanjutnya
                              </span>
                            )}
                            {meeting.referencePage && (
                              <span className="text-xs text-m3-onSurfaceVariant font-medium tabular-nums">
                                · {meeting.referencePage}
                              </span>
                            )}
                          </div>
                          <h4
                            className={`font-semibold text-xs sm:text-sm truncate mt-0.5 ${
                              isCompleted
                                ? "text-m3-onSurface"
                                : isNext
                                ? "text-m3-tertiary"
                                : "text-m3-onSurfaceVariant"
                            }`}
                          >
                            {meeting.title}
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-m3-onSurfaceVariant" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-m3-onSurfaceVariant" />
                        )}
                      </div>
                    </button>

                    {/* Expanded Detail */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-m3-outline space-y-3 text-xs">
                        {meeting.description && (
                          <div>
                            <span className="text-xs font-semibold text-m3-onSurfaceVariant block mb-0.5">
                              Deskripsi Pembahasan:
                            </span>
                            <p className="text-m3-onSurface leading-relaxed font-medium">
                              {meeting.description}
                            </p>
                          </div>
                        )}

                        {meeting.subTopics && meeting.subTopics.length > 0 && (
                          <div>
                            <span className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                              Rincian Sub-Topik:
                            </span>
                            <ul className="space-y-1 list-disc list-inside text-m3-onSurfaceVariant">
                              {meeting.subTopics.map((st, idx) => (
                                <li key={idx}>{st}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {matchingJournal && (
                          <div className="p-3 bg-m3-secondaryContainer/40 rounded-xl border border-m3-outline space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-m3-onSecondaryContainer">
                              <span className="flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" />
                                Diajarkan oleh: {matchingJournal.teacherName}
                              </span>
                              <span className="flex items-center gap-1.5 tabular-nums">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatIndonesianDate(matchingJournal.date)}
                              </span>
                            </div>
                            {matchingJournal.notes && (
                              <p className="text-xs text-m3-onSurface pt-1 border-t border-m3-outline">
                                Catatan Ustadz: &quot;{matchingJournal.notes}&quot;
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
