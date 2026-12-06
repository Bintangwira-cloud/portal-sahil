"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  BookOpen,
  Layers,
  CheckCircle2,
  PenTool,
  ChevronDown,
} from "lucide-react";
import { Syllabus, SyllabusTopic, DailyProgress, TaughtCombination } from "@/types";
import { calculateSyllabusProgress, findMatchingSyllabus } from "@/lib/syllabus";
import { normalizeClassName, normalizeTeacherName } from "@/lib/constants";

interface GuruSyllabusTabProps {
  syllabi: Syllabus[];
  myJournals: DailyProgress[];
  user: any;
  myTaughtCombinations?: TaughtCombination[];
  onOpenJournalForMeeting: (syllabus: Syllabus, topic: SyllabusTopic) => void;
}

export default function GuruSyllabusTab({
  syllabi,
  myJournals,
  user,
  myTaughtCombinations = [],
  onOpenJournalForMeeting,
}: GuruSyllabusTabProps) {
  const isAdmin = user?.role === "admin";
  const [viewScope, setViewScope] = useState<"mine" | "all">(() => {
    if (isAdmin && myTaughtCombinations.length === 0) return "all";
    return "mine";
  });
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [expandedSyllabusId, setExpandedSyllabusId] = useState<string | null>(null);

  // Helper matcher to check if a syllabus belongs to this teacher's assigned subjects
  const isAssignedToTeacher = (s: Syllabus): boolean => {
    if (!myTaughtCombinations || myTaughtCombinations.length === 0) {
      return false;
    }
    return myTaughtCombinations.some((combo) => {
      const normComboClass = normalizeClassName(combo.className);
      const normSyllabusClass = normalizeClassName(s.className || "");
      const classMatches =
        normComboClass === normSyllabusClass || (combo.classId && s.classId === combo.classId);
      if (!classMatches) return false;

      // 1. Precision matcher from lib/syllabus
      const matched = findMatchingSyllabus([s], combo.className, combo.classId, combo.subject);
      if (matched && matched.id === s.id) return true;

      // 2. Exact or fuzzy match on subject name
      const sSub = (s.subject || "").toLowerCase().trim();
      const cSub = (combo.subject || "").toLowerCase().trim();
      if (sSub === cSub) return true;
      if (sSub.includes(cSub) || cSub.includes(sSub)) return true;
      if (s.kitabRujukan && s.kitabRujukan.toLowerCase().includes(cSub)) return true;

      return false;
    });
  };

  // Compute progress for each syllabus
  const computedSyllabi = useMemo(() => {
    return syllabi.map((s) => {
      const progress = calculateSyllabusProgress(s, myJournals);
      return {
        ...s,
        progress,
      };
    });
  }, [syllabi, myJournals]);

  // Scoped syllabi: strictly filtered to teacher's own subjects unless admin toggles to all
  const scopedSyllabi = useMemo(() => {
    if (isAdmin && viewScope === "all") {
      return computedSyllabi;
    }
    return computedSyllabi.filter((s) => isAssignedToTeacher(s));
  }, [computedSyllabi, isAdmin, viewScope, myTaughtCombinations]);

  // Classes list for filter based on scopedSyllabi
  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    scopedSyllabi.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set);
  }, [scopedSyllabi]);

  // Filtered Syllabi
  const filteredSyllabi = useMemo(() => {
    return scopedSyllabi.filter((s) => {
      if (selectedClass !== "all" && s.className !== selectedClass) return false;
      return true;
    });
  }, [scopedSyllabi, selectedClass]);

  // Reset selectedClass if it's no longer in availableClasses
  useEffect(() => {
    if (selectedClass !== "all" && !availableClasses.includes(selectedClass)) {
      setSelectedClass("all");
    }
  }, [availableClasses, selectedClass]);

  // Auto-expand the first syllabus if none expanded
  useEffect(() => {
    if (!expandedSyllabusId && filteredSyllabi.length > 0) {
      setExpandedSyllabusId(filteredSyllabi[0].id);
    }
  }, [filteredSyllabi, expandedSyllabusId]);

  return (
    <div className="space-y-6">
      {/* Header Banner (Soft-UI Light Card) */}
      <div className="p-5 sm:p-6 bg-m3-surface text-m3-onSurface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center gap-1">
                <Layers className="w-3 h-3" />
                Alur Tujuan Pembelajaran
              </span>
              <span className="text-xs font-medium text-m3-onSurfaceVariant">· Silabus KBM Diniyah</span>
              {!isAdmin && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                  Khusus Mapel Diampu
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-mti-navy dark:text-white">
              {!isAdmin || viewScope === "mine"
                ? "Panduan Silabus & Ketuntasan Mapel Antum"
                : "Panduan Silabus & Ketuntasan Materi KBM"}
            </h2>
            <p className="text-xs sm:text-sm text-m3-onSurfaceVariant font-medium max-w-2xl mt-1">
              {!isAdmin || viewScope === "mine"
                ? "Pantau target bab kitab, alokasi pertemuan semester ini, dan keterisian jurnal otomatis untuk kelas yang Antum ampu."
                : "Pantau target bab kitab per semester, capaian kompetensi siswa, serta keterisian jurnal secara otomatis seluruh kelas."}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-start sm:self-center">
            {/* Admin-only viewScope toggle */}
            {isAdmin && (
              <div className="flex items-center p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setViewScope("mine")}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewScope === "mine"
                      ? "bg-mti-navy text-white shadow-m3-1"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Mapel Saya
                </button>
                <button
                  type="button"
                  onClick={() => setViewScope("all")}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer tabular-nums ${
                    viewScope === "all"
                      ? "bg-mti-navy text-white shadow-m3-1"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Semua ({syllabi.length})
                </button>
              </div>
            )}

            {availableClasses.length > 1 && (
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="p-2.5 bg-m3-surfaceLow hover:bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
              >
                <option value="all">
                  {!isAdmin || viewScope === "mine" ? "Semua Kelas Saya" : "Semua Kelas"}
                </option>
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Syllabi List */}
      {filteredSyllabi.length === 0 ? (
        <div className="p-12 text-center bg-m3-surface rounded-2xl border border-dashed border-m3-outline space-y-3 shadow-m3-1">
          <BookOpen className="w-12 h-12 text-m3-onSurfaceVariant/40 mx-auto" />
          <h4 className="font-bold text-m3-onSurface text-base">
            Belum Ada Silabus Khusus untuk Mapel Antum
          </h4>
          <p className="text-xs text-m3-onSurfaceVariant max-w-md mx-auto leading-relaxed">
            {myTaughtCombinations && myTaughtCombinations.length > 0
              ? `Antum saat ini terjadwal mengajar: ${myTaughtCombinations
                  .map((c) => `${c.subject} (${c.className})`)
                  .join(", ")}. Silabus kurikulum resmi sedang disiapkan oleh Admin.`
              : "Jadwal mengajar Antum belum terdaftar di sistem. Silakan koordinasi dengan Admin Kurikulum."}
          </p>
          {isAdmin && viewScope === "mine" && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setViewScope("all")}
                className="px-4 py-2 bg-m3-primary hover:bg-m3-primary/90 text-white rounded-xl text-xs font-semibold transition-colors shadow-m3-1 cursor-pointer tabular-nums"
              >
                Tampilkan Semua Kurikulum Ma&apos;had ({syllabi.length})
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSyllabi.map((syllabus) => {
            const isExpanded = expandedSyllabusId === syllabus.id;
            const progress = syllabus.progress;

            return (
              <div
                key={syllabus.id}
                className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden transition-colors"
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => setExpandedSyllabusId(isExpanded ? null : syllabus.id)}
                  className="w-full text-left p-5 sm:p-6 cursor-pointer hover:bg-m3-surfaceLow transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline/40">
                        {syllabus.category} · {syllabus.className}
                      </span>
                      <span className="text-xs font-semibold text-m3-onSurfaceVariant tabular-nums">
                        Semester {syllabus.semester}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          progress.status === "tuntas"
                            ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                            : progress.status === "on_track"
                            ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                            : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                        }`}
                      >
                        {progress.statusLabel}
                      </span>
                    </div>

                    <h3 className="font-bold text-m3-onSurface text-base sm:text-lg">
                      {syllabus.subject}
                    </h3>

                    {syllabus.kitabRujukan && (
                      <p className="text-xs text-m3-primary font-semibold flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        Kitab Rujukan: {syllabus.kitabRujukan}
                      </p>
                    )}
                  </div>

                  {/* Progress Ring / Bar */}
                  <div className="flex items-center gap-5 shrink-0">
                    <div className="space-y-1 w-44 sm:w-52">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="font-semibold text-m3-onSurfaceVariant">Ketuntasan:</span>
                        <span className="font-bold text-m3-onSurface">
                          {progress.coveredCount} / {progress.totalMeetings} Sesi ({progress.progressPercentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-m3-surfaceContainer h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            progress.status === "tuntas"
                              ? "bg-m3-secondary"
                              : progress.status === "on_track"
                              ? "bg-m3-primary"
                              : "bg-m3-tertiary"
                          }`}
                          style={{ width: `${Math.min(100, progress.progressPercentage)}%` }}
                        />
                      </div>
                      {progress.nextMeeting && (
                        <span className="text-xs text-m3-primary font-semibold block truncate tabular-nums">
                          Target Berikutnya: P-{progress.nextMeeting.meetingNo}
                        </span>
                      )}
                    </div>

                    <div className="p-2 rounded-full text-m3-onSurfaceVariant">
                      <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
                    </div>
                  </div>
                </button>

                {/* Accordion Body: Meeting Roadmap */}
                {isExpanded && (
                  <div className="p-5 sm:p-6 border-t border-m3-outline bg-m3-surfaceLow space-y-5">
                    {/* Objectives */}
                    {syllabus.learningObjectives && syllabus.learningObjectives.length > 0 && (
                      <div className="p-4 bg-m3-surface rounded-2xl border border-m3-outline space-y-2">
                        <h4 className="text-xs font-semibold text-m3-primary flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          Capaian Kompetensi Siswa Semester Ini:
                        </h4>
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-m3-onSurface">
                          {syllabus.learningObjectives.map((obj, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-m3-primary font-bold">·</span>
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Meetings List */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-m3-onSurface text-sm tabular-nums">
                          Daftar Alokasi Pertemuan ({syllabus.topics.length} Sesi)
                        </h4>
                        <span className="text-xs text-m3-onSurfaceVariant">
                          Klik &quot;Isi Jurnal&quot; untuk langsung mengisi jurnal KBM pertemuan terkait
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
                        {syllabus.topics.map((topic) => {
                          const isCovered = progress.coveredMeetingNos.has(topic.meetingNo);
                          const matchingJournal = myJournals.find(
                            (j) => j.meetingNo === topic.meetingNo || (j.syllabusId === syllabus.id && j.meetingNo === topic.meetingNo)
                          );

                          return (
                            <div
                              key={topic.meetingNo}
                              className={`p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-3 ${
                                isCovered
                                  ? "bg-m3-secondaryContainer/25 border-m3-secondary/50"
                                  : "bg-m3-surface border-m3-outline hover:border-m3-primary/50"
                              }`}
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                                      isCovered
                                        ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                        : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                    }`}
                                  >
                                    Pertemuan {topic.meetingNo}
                                  </span>

                                  {isCovered ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-m3-secondary">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Telah Diajarkan
                                    </span>
                                  ) : (
                                    <span className="text-xs font-medium text-m3-onSurfaceVariant">
                                      Belum Terlaksana
                                    </span>
                                  )}
                                </div>

                                <h5 className="font-semibold text-m3-onSurface text-sm">
                                  {topic.title}
                                </h5>

                                {topic.description && (
                                  <p className="text-xs text-m3-onSurfaceVariant leading-relaxed">
                                    {topic.description}
                                  </p>
                                )}

                                {topic.subTopics && topic.subTopics.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pt-1">
                                    {topic.subTopics.map((st, i) => (
                                      <span
                                        key={i}
                                        className="text-xs px-2 py-0.5 rounded bg-m3-surfaceContainer text-m3-onSurfaceVariant font-medium"
                                      >
                                        {st}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="pt-2 border-t border-m3-outline flex items-center justify-between gap-2">
                                {isCovered ? (
                                  <span className="text-xs font-medium text-m3-onSurfaceVariant truncate tabular-nums">
                                    {matchingJournal?.date ? `Terisi pada ${matchingJournal.date}` : "Tercatat di Jurnal"}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onOpenJournalForMeeting(syllabus, topic)}
                                    className="w-full py-2 px-3 bg-m3-primary hover:bg-m3-primary/90 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-m3-1"
                                  >
                                    <PenTool className="w-3.5 h-3.5" />
                                    Isi Jurnal Pertemuan Ini
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
