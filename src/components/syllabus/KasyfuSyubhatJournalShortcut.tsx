"use client";

import React, { useState, useMemo } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  Bookmark,
} from "lucide-react";
import { SEED_KASYFU_SYUBHAT_TOPICS } from "@/lib/syllabus";
import { SyllabusTopic } from "@/types";

interface KasyfuSyubhatJournalShortcutProps {
  currentMeetingNo?: number;
  coveredMeetingNos?: Set<number>;
  onSelectTopic: (topic: SyllabusTopic) => void;
  className?: string;
  defaultExpanded?: boolean;
}

export default function KasyfuSyubhatJournalShortcut({
  currentMeetingNo,
  coveredMeetingNos = new Set(),
  onSelectTopic,
  className = "",
  defaultExpanded = true,
}: KasyfuSyubhatJournalShortcutProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterType, setFilterType] = useState<"all" | "uncovered" | "covered">("all");

  // Determine next untaught meeting
  const nextUntaughtMeeting = useMemo(() => {
    return (
      SEED_KASYFU_SYUBHAT_TOPICS.find((t) => !coveredMeetingNos.has(t.meetingNo)) ||
      SEED_KASYFU_SYUBHAT_TOPICS[0]
    );
  }, [coveredMeetingNos]);

  // Filter topics
  const filteredTopics = useMemo(() => {
    return SEED_KASYFU_SYUBHAT_TOPICS.filter((topic) => {
      // Status filter
      const isCovered = coveredMeetingNos.has(topic.meetingNo);
      if (filterType === "uncovered" && isCovered) return false;
      if (filterType === "covered" && !isCovered) return false;

      // Search filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        topic.meetingNo.toString() === q ||
        topic.title.toLowerCase().includes(q) ||
        (topic.referencePage && topic.referencePage.toLowerCase().includes(q)) ||
        (topic.description && topic.description.toLowerCase().includes(q)) ||
        (topic.subTopics && topic.subTopics.some((st) => st.toLowerCase().includes(q)))
      );
    });
  }, [searchQuery, filterType, coveredMeetingNos]);

  const coveredCount = coveredMeetingNos.size;
  const totalCount = SEED_KASYFU_SYUBHAT_TOPICS.length;
  const progressPercent = Math.round((coveredCount / totalCount) * 100);

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isExpanded
          ? "bg-m3-surface border-m3-outline shadow-m3-1"
          : "bg-m3-surfaceLow border-m3-outline"
      } ${className}`}
    >
      {/* Header bar / Toggle */}
      <div className="p-3 sm:p-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-m3-primary text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-m3-onSurface text-xs sm:text-sm">
                Pintasan Silabus: Kasyfu Syubhat
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline/40 tabular-nums">
                21 Sesi Silabus
              </span>
            </div>
            <p className="text-xs text-m3-onSurfaceVariant truncate tabular-nums">
              Al-Imam Muhammad bin Abdul Wahhab · Hal. 583–665
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40 hidden sm:inline-block tabular-nums">
            {coveredCount}/{totalCount} Tercatat ({progressPercent}%)
          </span>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceContainer transition-colors cursor-pointer"
            title={isExpanded ? "Sembunyikan Pintasan" : "Tampilkan Pintasan"}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-3 sm:px-3.5 pb-3.5 pt-0 space-y-3 border-t border-m3-outline">
          {/* Next Recommended Meeting Banner */}
          {nextUntaughtMeeting && (
            <div className="mt-3 p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap tabular-nums">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center gap-1">
                    <Bookmark className="w-3 h-3" />
                    Rekomendasi Sesi Berikutnya:
                  </span>
                  <span className="text-xs font-bold text-m3-primary">
                    Pertemuan {nextUntaughtMeeting.meetingNo}
                  </span>
                  {nextUntaughtMeeting.referencePage && (
                    <span className="text-xs text-m3-onSurfaceVariant font-medium">
                      ({nextUntaughtMeeting.referencePage})
                    </span>
                  )}
                </div>
                <h5 className="font-semibold text-m3-onSurface text-xs truncate">
                  {nextUntaughtMeeting.title}
                </h5>
              </div>

              <button
                type="button"
                onClick={() => onSelectTopic(nextUntaughtMeeting)}
                className="w-full sm:w-auto px-3 py-1.5 bg-m3-primary hover:bg-m3-primary/90 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-m3-1 cursor-pointer shrink-0"
              >
                <span>Isi Instan Sesi Ini</span>
              </button>
            </div>
          )}

          {/* Search & Filter Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <div className="sm:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari materi Kasyfu Syubhat, bab, atau nomor sesi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
              />
            </div>

            <div className="flex items-center gap-1 tabular-nums">
              <button
                type="button"
                onClick={() => setFilterType("all")}
                className={`flex-1 py-1 px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center ${
                  filterType === "all"
                    ? "bg-m3-primary text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceContainer"
                }`}
              >
                Semua ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterType("uncovered")}
                className={`flex-1 py-1 px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center ${
                  filterType === "uncovered"
                    ? "bg-m3-primary text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceContainer"
                }`}
              >
                Belum ({totalCount - coveredCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterType("covered")}
                className={`flex-1 py-1 px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center ${
                  filterType === "covered"
                    ? "bg-m3-primary text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceContainer"
                }`}
              >
                Sudah ({coveredCount})
              </button>
            </div>
          </div>

          {/* List of 21 Meetings (Compact & Selectable) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 sm:max-h-64 overflow-y-auto pr-1">
            {filteredTopics.length === 0 ? (
              <div className="col-span-full py-4 text-center text-xs text-m3-onSurfaceVariant">
                Tidak ada topik Kasyfu Syubhat yang sesuai dengan pencarian &quot;{searchQuery}&quot;.
              </div>
            ) : (
              filteredTopics.map((topic) => {
                const isCovered = coveredMeetingNos.has(topic.meetingNo);
                const isSelected = currentMeetingNo === topic.meetingNo;
                const isNext = topic.meetingNo === nextUntaughtMeeting?.meetingNo;

                return (
                  <button
                    key={topic.meetingNo}
                    type="button"
                    onClick={() => onSelectTopic(topic)}
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 relative group ${
                      isSelected
                        ? "bg-m3-primaryContainer border-m3-primary"
                        : isCovered
                        ? "bg-m3-surfaceLow border-m3-outline opacity-80 hover:opacity-100 hover:border-m3-primary/50"
                        : isNext
                        ? "bg-m3-tertiaryContainer/30 border-m3-tertiary/60 hover:border-m3-primary"
                        : "bg-m3-surfaceLow border-m3-outline hover:border-m3-primary"
                    }`}
                  >
                    <div className="space-y-1 w-full">
                      <div className="flex items-center justify-between gap-1 w-full">
                        <div className="flex items-center gap-1 tabular-nums">
                          <span
                            className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${
                              isSelected
                                ? "bg-m3-primary text-white"
                                : isNext
                                ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                : "bg-m3-surfaceContainer text-m3-onSurfaceVariant"
                            }`}
                          >
                            Sesi {topic.meetingNo}
                          </span>
                          {topic.referencePage && (
                            <span className="text-xs text-m3-onSurfaceVariant font-medium">
                              {topic.referencePage}
                            </span>
                          )}
                        </div>

                        {isSelected ? (
                          <span className="text-xs font-semibold text-m3-primary flex items-center gap-0.5">
                            <Check className="w-3 h-3" />
                            Aktif
                          </span>
                        ) : isCovered ? (
                          <span className="text-xs font-semibold text-m3-secondary flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" />
                            Tercatat
                          </span>
                        ) : isNext ? (
                          <span className="text-xs font-semibold text-m3-tertiary">
                            Berikutnya
                          </span>
                        ) : null}
                      </div>

                      <h6 className="font-semibold text-xs text-m3-onSurface line-clamp-1 group-hover:text-m3-primary transition-colors">
                        {topic.title}
                      </h6>

                      {topic.description && (
                        <p className="text-xs text-m3-onSurfaceVariant line-clamp-1">
                          {topic.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-1 border-t border-m3-outline flex items-center justify-between w-full text-xs">
                      <span className="text-m3-primary font-semibold group-hover:underline">
                        Klik untuk Isi Otomatis
                      </span>
                      {topic.subTopics && topic.subTopics.length > 0 && (
                        <span className="text-m3-onSurfaceVariant text-[11px] tabular-nums">
                          {topic.subTopics.length} Sub-topik
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
