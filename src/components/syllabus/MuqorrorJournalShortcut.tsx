"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  Eye,
  Loader2,
  Check,
} from "lucide-react";
import {
  MUQORROR_CATALOG,
  MuqorrorAsset,
  MuqorrorSection,
  findMuqorrorForSubject,
  doesSubjectMatchMuqorror,
} from "@/lib/muqorror-catalog";
import { sliceBookByPages } from "@/lib/utils/book-extractor";
import { Syllabus, SyllabusTopic } from "@/types";

export interface MuqorrorApplyPayload {
  subject?: string;
  topic: string;
  chapter?: string;
  pageOrAyah: string;
  notes?: string;
  meetingNo?: number;
  syllabusId?: string;
}

interface MuqorrorJournalShortcutProps {
  subject?: string;
  category?: string;
  activeSyllabus?: Syllabus | null;
  coveredMeetingNos?: Set<number>;
  currentMeetingNo?: number;
  onApplyTopic: (payload: MuqorrorApplyPayload) => void;
  className?: string;
  defaultExpanded?: boolean;
}

// Module-level cache so each .txt file is fetched at most once per browser session
const muqorrorTextCache = new Map<string, string>();

export default function MuqorrorJournalShortcut({
  subject,
  activeSyllabus,
  coveredMeetingNos,
  currentMeetingNo,
  onApplyTopic,
  className = "",
  defaultExpanded = false,
}: MuqorrorJournalShortcutProps) {
  const matchedAsset = useMemo(() => findMuqorrorForSubject(subject), [subject]);

  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [selectedBookId, setSelectedBookId] = useState<string>(
    () => matchedAsset?.id || MUQORROR_CATALOG[0].id
  );
  const [activeTab, setActiveTab] = useState<"kitab" | "silabus">("kitab");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Custom page range + on-demand matan preview
  const [customStartPage, setCustomStartPage] = useState<string>("");
  const [customEndPage, setCustomEndPage] = useState<string>("");
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [loadingText, setLoadingText] = useState<boolean>(false);
  const [previewExcerpt, setPreviewExcerpt] = useState<string>("");
  const [previewError, setPreviewError] = useState<string>("");
  const [appliedKey, setAppliedKey] = useState<string>("");

  // Keep selected book synced when subject changes to a known muqorror subject
  useEffect(() => {
    if (matchedAsset) {
      setSelectedBookId(matchedAsset.id);
    }
  }, [matchedAsset]);

  const activeAsset: MuqorrorAsset = useMemo(() => {
    return (
      MUQORROR_CATALOG.find((item) => item.id === selectedBookId) ||
      matchedAsset ||
      MUQORROR_CATALOG[0]
    );
  }, [selectedBookId, matchedAsset]);

  // Reset custom range & preview when book changes
  useEffect(() => {
    const firstSec = activeAsset.quickSections[0];
    setCustomStartPage(String(firstSec ? firstSec.startPage : activeAsset.minPage));
    setCustomEndPage(String(firstSec ? firstSec.endPage : activeAsset.maxPage));
    setPreviewExcerpt("");
    setPreviewError("");
  }, [activeAsset]);

  // Switch back to kitab tab if activeSyllabus becomes null
  useEffect(() => {
    if (!activeSyllabus && activeTab === "silabus") {
      setActiveTab("kitab");
    }
  }, [activeSyllabus, activeTab]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return activeAsset.quickSections;
    return activeAsset.quickSections.filter(
      (sec) =>
        sec.label.toLowerCase().includes(q) ||
        `${sec.startPage}-${sec.endPage}`.includes(q) ||
        String(sec.startPage) === q
    );
  }, [activeAsset, searchQuery]);

  const syllabusTopics = useMemo(() => activeSyllabus?.topics || [], [activeSyllabus]);

  const nextUncoveredTopic = useMemo(() => {
    if (syllabusTopics.length === 0) return undefined;
    if (!coveredMeetingNos || coveredMeetingNos.size === 0) return syllabusTopics[0];
    return (
      syllabusTopics.find((t) => !coveredMeetingNos.has(t.meetingNo)) || syllabusTopics[0]
    );
  }, [syllabusTopics, coveredMeetingNos]);

  const filteredSyllabusTopics = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return syllabusTopics;
    return syllabusTopics.filter(
      (t) =>
        String(t.meetingNo) === q ||
        t.title.toLowerCase().includes(q) ||
        (t.referencePage && t.referencePage.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.subTopics && t.subTopics.some((st) => st.toLowerCase().includes(q)))
    );
  }, [syllabusTopics, searchQuery]);

  const loadPreviewForRange = async (asset: MuqorrorAsset, start: string, end: string) => {
    setLoadingText(true);
    setPreviewError("");
    try {
      let fullText = muqorrorTextCache.get(asset.id);
      if (!fullText) {
        const res = await fetch(asset.publicPath);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        fullText = await res.text();
        muqorrorTextCache.set(asset.id, fullText);
      }
      const sliced = sliceBookByPages(fullText, start, end);
      const cleaned = sliced.text
        .replace(/〔\s*hlm\.?\s*\d+\s*〕/gi, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      setPreviewExcerpt(cleaned.slice(0, 1200));
    } catch {
      setPreviewError("Gagal memuat pratinjau teks kitab.");
      setPreviewExcerpt("");
    } finally {
      setLoadingText(false);
    }
  };

  useEffect(() => {
    if (!isExpanded || !showPreview) return;
    loadPreviewForRange(activeAsset, customStartPage, customEndPage);
  }, [isExpanded, showPreview, activeAsset, customStartPage, customEndPage]);

  const handleApplySection = (sec: MuqorrorSection) => {
    const pageText =
      sec.startPage === sec.endPage
        ? `Hal. ${sec.startPage}`
        : `Hal. ${sec.startPage}-${sec.endPage}`;
    setCustomStartPage(String(sec.startPage));
    setCustomEndPage(String(sec.endPage));
    setAppliedKey(`sec-${sec.label}`);
    const keepCurrentSubject = doesSubjectMatchMuqorror(subject, activeAsset);
    onApplyTopic({
      subject: keepCurrentSubject ? undefined : activeAsset.subject,
      topic: sec.label,
      chapter: sec.label,
      pageOrAyah: pageText,
      notes: `Muqorror: ${activeAsset.shortTitle} (${pageText})`,
    });
  };

  const handleApplyCustomRange = () => {
    const s = parseInt(customStartPage, 10);
    const e = parseInt(customEndPage, 10);
    const validStart = !isNaN(s) && s > 0 ? s : activeAsset.minPage;
    const validEnd = !isNaN(e) && e >= validStart ? e : validStart;
    const pageText =
      validStart === validEnd
        ? `Hal. ${validStart}`
        : `Hal. ${validStart}-${validEnd}`;
    const matchingSec = activeAsset.quickSections.find(
      (sec) => validStart >= sec.startPage && validStart <= sec.endPage
    );
    const topicLabel = matchingSec
      ? `${matchingSec.label} (${pageText})`
      : `${activeAsset.shortTitle} (${pageText})`;

    setAppliedKey(`custom-${validStart}-${validEnd}`);
    const keepCurrentSubject = doesSubjectMatchMuqorror(subject, activeAsset);
    onApplyTopic({
      subject: keepCurrentSubject ? undefined : activeAsset.subject,
      topic: topicLabel,
      chapter: topicLabel,
      pageOrAyah: pageText,
      notes: `Muqorror: ${activeAsset.title} (${pageText})`,
    });
  };

  const handleApplySyllabusTopic = (topic: SyllabusTopic) => {
    const label = `Pertemuan ${topic.meetingNo}: ${topic.title}`;
    const notesText = topic.description
      ? `${topic.description}${
          topic.subTopics && topic.subTopics.length > 0
            ? "\n\nSub-pembahasan:\n" + topic.subTopics.map((st) => "• " + st).join("\n")
            : ""
        }`
      : topic.subTopics?.join(", ") || "";

    setAppliedKey(`syl-${topic.meetingNo}`);
    onApplyTopic({
      topic: label,
      chapter: label,
      pageOrAyah: topic.referencePage || "",
      notes: notesText,
      meetingNo: topic.meetingNo,
      syllabusId: activeSyllabus?.id,
    });
  };

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isExpanded
          ? "bg-m3-surface border-m3-outline shadow-m3-1"
          : "bg-m3-surfaceLow border-m3-outline"
      } ${className}`}
    >
      {/* Header Bar */}
      <div className="p-3 sm:p-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-mti-navy text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-m3-onSurface text-xs sm:text-sm">
                Klik Cepat Muqorror: {activeAsset.shortTitle}
              </span>
              {doesSubjectMatchMuqorror(subject, activeAsset) ? (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                  Sesuai Mapel
                </span>
              ) : (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                  16 Kitab MTI &amp; SMA
                </span>
              )}
            </div>
            <p className="text-xs text-m3-onSurfaceVariant truncate tabular-nums">
              {activeAsset.author} • Hal. {activeAsset.minPage}–{activeAsset.maxPage} ({activeAsset.quickSections.length} bab)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-m3-onSurface bg-m3-surface border border-m3-outline hover:bg-m3-primaryContainer transition-colors cursor-pointer flex items-center gap-1 shrink-0"
        >
          <span>{isExpanded ? "Tutup" : "Pilih Bab"}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-3 sm:px-3.5 pb-3.5 pt-3 space-y-3 border-t border-m3-outline">
          {/* Kitab Switcher */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <label className="text-[11px] font-semibold text-m3-onSurfaceVariant block mb-1">
                Kitab Muqorror (.txt):
              </label>
              <select
                value={activeAsset.id}
                onChange={(e) => {
                  setSelectedBookId(e.target.value);
                  setSearchQuery("");
                }}
                className="w-full h-9 px-2.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
              >
                {MUQORROR_CATALOG.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} (hlm. {item.minPage}–{item.maxPage})
                  </option>
                ))}
              </select>
            </div>

            {syllabusTopics.length > 0 && (
              <div className="flex items-end gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("kitab")}
                  className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    activeTab === "kitab"
                      ? "bg-mti-navy text-white border-mti-navy"
                      : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:bg-m3-primaryContainer"
                  }`}
                >
                  Bab Kitab ({activeAsset.quickSections.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("silabus")}
                  className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    activeTab === "silabus"
                      ? "bg-mti-navy text-white border-mti-navy"
                      : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:bg-m3-primaryContainer"
                  }`}
                >
                  Sesi Silabus ({syllabusTopics.length})
                </button>
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === "kitab"
                  ? "Cari bab atau nomor halaman (misal: Wudhu, I'rab, 25)..."
                  : "Cari sesi atau judul pertemuan silabus..."
              }
              className="w-full h-9 pl-8 pr-3 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary"
            />
          </div>

          {activeTab === "kitab" ? (
            <div className="space-y-3">
              {/* Quick Sections */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-0.5 custom-scrollbar">
                {filteredSections.length === 0 ? (
                  <p className="text-xs text-m3-onSurfaceVariant col-span-full py-3 text-center">
                    Tidak ada bab yang cocok dengan pencarian.
                  </p>
                ) : (
                  filteredSections.map((sec) => {
                    const isApplied = appliedKey === `sec-${sec.label}`;
                    return (
                      <button
                        key={`${activeAsset.id}-${sec.label}`}
                        type="button"
                        onClick={() => handleApplySection(sec)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isApplied
                            ? "bg-m3-primaryContainer border-m3-primary text-m3-onPrimaryContainer"
                            : "bg-m3-surfaceLow border-m3-outline hover:bg-m3-primaryContainer/50 text-m3-onSurface"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{sec.label}</div>
                          <div className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                            Hal. {sec.startPage}–{sec.endPage}
                          </div>
                        </div>
                        {isApplied ? (
                          <Check className="w-4 h-4 text-m3-primary shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-m3-primary shrink-0 opacity-75" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Custom Page Range + On-demand Preview */}
              <div className="p-2.5 rounded-xl bg-m3-surfaceLow border border-m3-outline space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-m3-onSurface">
                    Atau pilih rentang halaman persis:
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPreview((prev) => !prev)}
                    className="text-[11px] font-semibold text-m3-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showPreview ? "Sembunyikan Teks Kitab" : "Pratinjau Teks Kitab"}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={activeAsset.minPage}
                    max={activeAsset.maxPage}
                    value={customStartPage}
                    onChange={(e) => setCustomStartPage(e.target.value)}
                    placeholder="Dari hal"
                    className="w-24 h-8 px-2 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-semibold text-m3-onSurface outline-none tabular-nums"
                  />
                  <span className="text-xs text-m3-onSurfaceVariant">s/d</span>
                  <input
                    type="number"
                    min={activeAsset.minPage}
                    max={activeAsset.maxPage}
                    value={customEndPage}
                    onChange={(e) => setCustomEndPage(e.target.value)}
                    placeholder="Sampai"
                    className="w-24 h-8 px-2 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-semibold text-m3-onSurface outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomRange}
                    className="h-8 px-3 rounded-lg bg-mti-navy text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer ml-auto"
                  >
                    Terapkan Halaman
                  </button>
                </div>

                {showPreview && (
                  <div className="mt-2 p-2.5 rounded-lg bg-m3-surface border border-m3-outline max-h-40 overflow-y-auto custom-scrollbar">
                    {loadingText ? (
                      <div className="flex items-center gap-2 text-xs text-m3-onSurfaceVariant py-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Memuat cuplikan teks {activeAsset.shortTitle}...</span>
                      </div>
                    ) : previewError ? (
                      <p className="text-xs text-m3-error">{previewError}</p>
                    ) : previewExcerpt ? (
                      <p
                        dir="rtl"
                        className="text-xs leading-relaxed text-m3-onSurface whitespace-pre-wrap font-arabic"
                      >
                        {previewExcerpt}
                      </p>
                    ) : (
                      <p className="text-xs text-m3-onSurfaceVariant">
                        Cuplikan teks tidak ditemukan untuk rentang halaman ini.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {nextUncoveredTopic && (
                <div className="p-2.5 bg-m3-surfaceLow rounded-xl border border-m3-outline flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-m3-primary block">
                      Sesi Berikutnya (Pertemuan {nextUncoveredTopic.meetingNo}):
                    </span>
                    <span className="text-xs font-bold text-m3-onSurface truncate block">
                      {nextUncoveredTopic.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplySyllabusTopic(nextUncoveredTopic)}
                    className="px-2.5 py-1.5 rounded-lg bg-mti-navy text-white text-xs font-semibold shrink-0 cursor-pointer hover:opacity-90"
                  >
                    Pakai Sesi Ini
                  </button>
                </div>
              )}

              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5 custom-scrollbar">
                {filteredSyllabusTopics.map((t) => {
                  const isCovered = coveredMeetingNos ? coveredMeetingNos.has(t.meetingNo) : false;
                  const isCurrent = currentMeetingNo === t.meetingNo;
                  return (
                    <button
                      key={`syl-topic-${t.meetingNo}`}
                      type="button"
                      onClick={() => handleApplySyllabusTopic(t)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isCurrent
                          ? "bg-m3-primaryContainer border-m3-primary text-m3-onPrimaryContainer"
                          : "bg-m3-surfaceLow border-m3-outline hover:bg-m3-primaryContainer/50 text-m3-onSurface"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate tabular-nums">
                          Pertemuan {t.meetingNo}: {t.title}
                        </div>
                        {t.referencePage && (
                          <div className="text-[11px] text-m3-onSurfaceVariant truncate">
                            {t.referencePage}
                          </div>
                        )}
                      </div>
                      {isCovered && (
                        <CheckCircle2 className="w-4 h-4 text-m3-secondary shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
