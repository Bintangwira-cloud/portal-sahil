"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Copy,
  Check,
  Send,
  Calendar,
  Clock,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  MessageCircle,
  CheckCircle2,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
} from "lucide-react";
import { getDb } from "@/lib/firebase";
import { CopyMorph } from "@/components/ui/CopyMorph";
import { collection, getDocs, query, where } from "firebase/firestore";
import {
  KELAS_SMA,
  KELAS_MTI,
  normalizeClassName,
  getClassId,
} from "@/lib/constants";
import {
  getWIBDate,
  getWIBDateString,
  getWIBWeekInfo,
  formatIndonesianDate,
  formatIndonesianDateWithDay,
} from "@/lib/utils/date";

// Target jenjang terbatas khusus SMA & MTI
const AVAILABLE_CATEGORIES = ["SMA", "MTI"] as const;
type CategoryType = (typeof AVAILABLE_CATEGORIES)[number];

const SMA_CLASSES = KELAS_SMA.filter((k) => !["Alumni", "Lainnya"].includes(k));
const MTI_CLASSES = KELAS_MTI.filter((k) => !["Alumni", "Lainnya"].includes(k)).slice(0, 4);

interface JournalEntry {
  id: string;
  date: string;
  className: string;
  category?: string;
  subject: string;
  topic?: string;
  chapter?: string;
  pageOrAyah?: string;
  teacherName?: string;
  notes?: string;
  timestamp?: number;
}

interface GroupedSubjectJournal {
  subject: string;
  teacherName: string;
  sessions: {
    date: string;
    dayName: string;
    topic: string;
    pageOrAyah?: string;
    notes?: string;
  }[];
}

interface AdminWeeklyJournalWhatsAppShareProps {
  defaultOpen?: boolean;
}

export function AdminWeeklyJournalWhatsAppShare({
  defaultOpen = true,
}: AdminWeeklyJournalWhatsAppShareProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [loading, setLoading] = useState(false);
  const [journalsData, setJournalsData] = useState<JournalEntry[]>([]);

  // Navigation: Pekan (Week Offset: 0 = Pekan Ini, -1 = Pekan Lalu)
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Category & Class selection
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>("SMA");
  const [selectedClass, setSelectedClass] = useState<string>("SMA Kelas 1");

  // Editable message states
  const [editableMessage, setEditableMessage] = useState<string>("");
  const [isEdited, setIsEdited] = useState<boolean>(false);

  // Tracking which classes have been shared during this session
  const [sharedClasses, setSharedClasses] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Ambil info pekan berdasarkan weekOffset
  const weekInfo = useMemo(() => {
    return getWIBWeekInfo(weekOffset);
  }, [weekOffset]);

  // Handle pergantian kategori
  const handleCategoryChange = (cat: CategoryType) => {
    setSelectedCategory(cat);
    if (cat === "SMA") {
      setSelectedClass(SMA_CLASSES[0] || "SMA Kelas 1");
    } else {
      setSelectedClass(MTI_CLASSES[0] || "MTI - Angkatan 1");
    }
    setIsEdited(false);
  };

  // Fetch Firestore Journals (daily_progress) dalam rentang pekan
  const fetchJournals = useCallback(async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      // Query daily_progress dengan filter tanggal pekan
      const q = query(
        collection(db, "daily_progress"),
        where("date", ">=", weekInfo.startDateStr),
        where("date", "<=", weekInfo.endDateStr)
      );
      const snap = await getDocs(q);
      const list: JournalEntry[] = [];
      snap.forEach((d) => {
        const raw = d.data();
        list.push({
          id: d.id,
          date: raw.date || "",
          className: raw.className || "",
          category: raw.category || "",
          subject: raw.subject || "",
          topic: raw.topic || raw.chapter || "",
          chapter: raw.chapter || raw.topic || "",
          pageOrAyah: raw.pageOrAyah || "",
          teacherName: raw.teacherName || raw.teacher || "",
          notes: raw.notes || "",
          timestamp: raw.timestamp || raw.createdAt || 0,
        });
      });

      // Urutkan berdasarkan tanggal & waktu
      list.sort((a, b) => {
        const dComp = a.date.localeCompare(b.date);
        if (dComp !== 0) return dComp;
        return (a.timestamp || 0) - (b.timestamp || 0);
      });

      setJournalsData(list);
    } catch (err) {
      console.error("Gagal memuat daily_progress mingguan:", err);
    } finally {
      setLoading(false);
    }
  }, [weekInfo.startDateStr, weekInfo.endDateStr]);

  useEffect(() => {
    fetchJournals();
  }, [fetchJournals]);

  // Filter jurnal khusus untuk kelas terpilih menggunakan ID Terstruktur Baku (AGENTS.md Rule 6)
  const currentClassJournals = useMemo(() => {
    const targetClassId = getClassId(selectedClass, selectedCategory);

    return journalsData.filter((j) => {
      // Pastikan jurnal tidak lintas jenjang (SMA vs MTI)
      const rawLower = (j.className || "").toLowerCase();
      if (selectedCategory === "SMA" && rawLower.includes("mti")) return false;
      if (selectedCategory === "MTI" && rawLower.includes("sma")) return false;

      const jCat =
        j.category ||
        (rawLower.includes("mti")
          ? "MTI"
          : rawLower.includes("sma")
          ? "SMA"
          : selectedCategory);

      const jId = getClassId(j.className, jCat);
      return jId === targetClassId;
    });
  }, [journalsData, selectedClass, selectedCategory]);

  // Kelompokkan data per mata pelajaran
  const groupedJournals = useMemo(() => {
    const map = new Map<string, GroupedSubjectJournal>();

    currentClassJournals.forEach((j) => {
      const subKey = j.subject.trim();
      const dayDate = j.date;
      const dayName = formatIndonesianDateWithDay(dayDate).split(",")[0] || "Hari KBM";
      const topicText = (j.topic || j.chapter || "Materi KBM").trim();

      if (!map.has(subKey)) {
        map.set(subKey, {
          subject: subKey,
          teacherName: j.teacherName || "Asatidzah Pengampu",
          sessions: [],
        });
      }

      const existing = map.get(subKey)!;
      // Perbarui nama guru jika sebelumnya kosong
      if ((!existing.teacherName || existing.teacherName === "Asatidzah Pengampu") && j.teacherName) {
        existing.teacherName = j.teacherName;
      }

      existing.sessions.push({
        date: dayDate,
        dayName,
        topic: topicText,
        pageOrAyah: j.pageOrAyah?.trim(),
        notes: j.notes?.trim(),
      });
    });

    return Array.from(map.values());
  }, [currentClassJournals]);

  // Generator Pesan WhatsApp Otomatis (Ringkas, Padat, To-The-Point sesuai arahan)
  const generatedTemplate = useMemo(() => {
    const startFormatted = formatIndonesianDate(weekInfo.startDateStr);
    const endFormatted = formatIndonesianDate(weekInfo.endDateStr);

    let text = `Assalamu'alaikum Warahmatullahi Wabarakatuh,\n\n`;
    text += `📚 *RINGKASAN JURNAL KBM PEKAN INI: ${selectedClass.toUpperCase()}* 📚\n`;
    text += `🗓️ Periode: Senin, ${startFormatted} – Jumat, ${endFormatted}\n`;
    text += `🏫 Ma'had Ta'shil Ilmu & Sahabat Ilmu\n\n`;

    if (groupedJournals.length === 0) {
      text += `_Catatan: Belum ada entri jurnal KBM yang tercatat untuk kelas ini pada pekan terpilih._\n\n`;
    } else {
      const numberEmojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

      groupedJournals.forEach((item, idx) => {
        const num = numberEmojis[idx] || `${idx + 1}.`;
        const teacherStr = item.teacherName ? ` (${item.teacherName})` : "";
        text += `${num} *${item.subject}*${teacherStr}\n`;

        if (item.sessions.length === 1) {
          const sess = item.sessions[0];
          text += `   📖 Topik: ${sess.topic}\n`;
          if (sess.pageOrAyah) {
            text += `   📑 Rujukan: ${sess.pageOrAyah}\n`;
          }
          if (sess.notes) {
            text += `   📝 Catatan: ${sess.notes}\n`;
          }
        } else {
          // Jika ada lebih dari 1 pertemuan dalam sepekan
          item.sessions.forEach((sess, sIdx) => {
            text += `   • Sesi ${sIdx + 1} (${sess.dayName}): ${sess.topic}`;
            if (sess.pageOrAyah) {
              text += ` [${sess.pageOrAyah}]`;
            }
            if (sess.notes) {
              text += ` _(${sess.notes})_`;
            }
            text += `\n`;
          });
        }
        text += `\n`;
      });
    }

    text += `Jazakumullahu khayran wa baarakallahu fiikum.`;
    return text;
  }, [selectedClass, weekInfo, groupedJournals]);

  // Sinkronkan ke editable textarea jika belum diedit manual
  useEffect(() => {
    if (!isEdited) {
      setEditableMessage(generatedTemplate);
    }
  }, [generatedTemplate, isEdited]);

  // Salin pesan ke clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editableMessage);
      setCopied(true);
      if (!sharedClasses.includes(selectedClass)) {
        setSharedClasses((prev) => [...prev, selectedClass]);
      }
      setToastMsg(`Ringkasan KBM ${selectedClass} berhasil disalin!`);
      setTimeout(() => setCopied(false), 2500);
      setTimeout(() => setToastMsg(null), 3500);
    } catch (err) {
      console.error(err);
      alert("Gagal menyalin teks ke clipboard");
    }
  };

  // Buka WhatsApp
  const handleShareWA = () => {
    const encoded = encodeURIComponent(editableMessage);
    const waUrl = `https://wa.me/?text=${encoded}`;
    window.open(waUrl, "_blank");

    if (!sharedClasses.includes(selectedClass)) {
      setSharedClasses((prev) => [...prev, selectedClass]);
    }
    setToastMsg(`Membuka WhatsApp untuk ${selectedClass}...`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Reset teks ke draf otomatis
  const handleResetDraft = () => {
    setEditableMessage(generatedTemplate);
    setIsEdited(false);
  };

  return (
    <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-m3-outline bg-mti-navy text-white">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 text-[#ECC254]">
            <FileCheck2 className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-white border border-white/15">
                SOP Jumat sore
              </span>
              <span className="text-xs text-white/80">
                Format ringkas khusus SMA &amp; MTI
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-white mt-0.5">
              Bagikan ringkasan jurnal KBM mingguan ke grup WA
            </h3>
            <p className="text-xs text-white/80 mt-0.5">
              Otomatis merangkum kitab, materi, dan capaian KBM Senin-Jumat untuk wali murid dan santri.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-center">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="h-9 px-3.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center gap-1.5 cursor-pointer"
          >
            <span>{isOpen ? "Sembunyikan panel" : "Buka panel share"}</span>
            {isOpen ? <ChevronUp className="w-4 h-4" strokeWidth={1.5} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Main Body */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-5">
          {toastMsg && (
            <div className="p-3 bg-m3-secondaryContainer border border-m3-outline text-m3-onSecondaryContainer rounded-xl text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* Controls: Navigasi Pekan & Pemilih Kelas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 bg-m3-surfaceLow rounded-xl p-4 border border-m3-outline space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                  Periode pekan KBM
                </span>
                {weekOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => setWeekOffset(0)}
                    className="text-xs font-medium text-m3-primary hover:underline cursor-pointer"
                  >
                    Kembali ke pekan ini
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setWeekOffset((prev) => prev - 1)}
                  aria-label="Pekan lalu"
                  className="p-2 rounded-xl bg-m3-surface hover:bg-m3-outline/25 border border-m3-outline text-m3-onSurface cursor-pointer"
                  title="Pekan lalu"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                </button>

                <div className="text-center px-2 py-1">
                  <div className="text-sm font-semibold text-m3-onSurface tabular-nums">
                    {formatIndonesianDate(weekInfo.startDateStr)} - {formatIndonesianDate(weekInfo.endDateStr)}
                  </div>
                  <div className="text-xs text-m3-onSurfaceVariant tabular-nums">
                    {weekOffset === 0 ? "Pekan ini (aktif)" : weekOffset === -1 ? "Pekan lalu" : `Offset: ${weekOffset} pekan`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setWeekOffset((prev) => prev + 1)}
                  aria-label="Pekan depan"
                  className="p-2 rounded-xl bg-m3-surface hover:bg-m3-outline/25 border border-m3-outline text-m3-onSurface cursor-pointer"
                  title="Pekan depan"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="text-xs text-m3-onSurfaceVariant text-center flex items-center justify-center gap-1.5 pt-2 border-t border-m3-outline">
                <Clock className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                <span>Format Senin s/d Jumat (KBM sepekan)</span>
              </div>
            </div>

            <div className="lg:col-span-7 bg-m3-surfaceLow rounded-xl p-4 border border-m3-outline space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                  Pilih jenjang &amp; kelas
                </span>
                <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                  {sharedClasses.length} dari {SMA_CLASSES.length + MTI_CLASSES.length} kelas dibagikan
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCategoryChange("SMA")}
                  className={`flex-1 h-9 px-3 rounded-xl text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 tabular-nums ${
                    selectedCategory === "SMA"
                      ? "bg-mti-navy text-white"
                      : "bg-m3-surface text-m3-onSurfaceVariant hover:text-m3-onSurface border border-m3-outline"
                  }`}
                >
                  <span>Jenjang SMA</span>
                  <span className="text-xs opacity-80">({SMA_CLASSES.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCategoryChange("MTI")}
                  className={`flex-1 h-9 px-3 rounded-xl text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 tabular-nums ${
                    selectedCategory === "MTI"
                      ? "bg-mti-navy text-white"
                      : "bg-m3-surface text-m3-onSurfaceVariant hover:text-m3-onSurface border border-m3-outline"
                  }`}
                >
                  <span>Ma&apos;had Ta&apos;shil Ilmu (MTI)</span>
                  <span className="text-xs opacity-80">({MTI_CLASSES.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(selectedCategory === "SMA" ? SMA_CLASSES : MTI_CLASSES).map((cls) => {
                  const isSelected = selectedClass === cls;
                  const isShared = sharedClasses.includes(cls);

                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => {
                        setSelectedClass(cls);
                        setIsEdited(false);
                      }}
                      className={`h-8 px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer border ${
                        isSelected
                          ? "bg-mti-navy border-mti-navy text-white"
                          : isShared
                          ? "bg-m3-secondaryContainer border-m3-outline text-m3-onSecondaryContainer"
                          : "bg-m3-surface border-m3-outline text-m3-onSurface hover:bg-m3-outline/20"
                      }`}
                    >
                      {isShared && <Check className="w-3.5 h-3.5" strokeWidth={1.5} />}
                      <span>{cls}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card Ringkasan Statistik Kelas Terpilih */}
          <div className="bg-m3-surfaceLow rounded-xl p-4 border border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="font-semibold text-m3-onSurface text-sm tabular-nums">
                  {selectedClass} • {groupedJournals.length} mata pelajaran terdata
                </h4>
                <p className="text-m3-onSurfaceVariant text-xs tabular-nums">
                  Total {currentClassJournals.length} sesi pembelajaran diinput pada pekan {weekInfo.startDateStr} s/d {weekInfo.endDateStr}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={fetchJournals}
                disabled={loading}
                className="h-8 px-3 rounded-xl bg-m3-surface hover:bg-m3-outline/25 border border-m3-outline text-m3-onSurface text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Muat ulang data jurnal"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-m3-primary" : ""}`} strokeWidth={1.5} />
                <span>Refresh data</span>
              </button>
            </div>
          </div>

          {/* Textarea Editor Draf WhatsApp */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-m3-onSurface flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
                <span>Pratinjau &amp; editor draf pesan WhatsApp</span>
                {isEdited && (
                  <span className="text-xs font-medium text-m3-onTertiaryContainer bg-m3-tertiaryContainer px-2 py-0.5 rounded-md">
                    Diedit manual
                  </span>
                )}
              </label>

              {isEdited && (
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="text-xs font-medium text-m3-onSurfaceVariant hover:text-m3-error cursor-pointer"
                >
                  Reset ke template otomatis
                </button>
              )}
            </div>

            <div className="relative">
              <textarea
                rows={11}
                value={editableMessage}
                onChange={(e) => {
                  setEditableMessage(e.target.value);
                  setIsEdited(true);
                }}
                placeholder="Memuat draf ringkasan KBM mingguan..."
                className="w-full p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline text-m3-onSurface text-base sm:text-xs font-mono leading-relaxed focus:border-m3-primary outline-none"
              />
            </div>
            <p className="text-xs text-m3-onSurfaceVariant">
              Catatan: Anda dapat menambahkan pengumuman atau catatan khusus wali kelas pada kotak di atas sebelum dibagikan.
            </p>
          </div>

          {/* Action Buttons Footer */}
          <div className="pt-3 border-t border-m3-outline flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-m3-onSurfaceVariant">
              {sharedClasses.includes(selectedClass) ? (
                <span className="inline-flex items-center gap-1.5 text-m3-onSecondaryContainer font-medium bg-m3-secondaryContainer px-3 py-1.5 rounded-xl">
                  <Check className="w-4 h-4" strokeWidth={1.5} /> Kelas ini sudah dibagikan sesi ini
                </span>
              ) : (
                <span>Siap dibagikan ke grup WhatsApp {selectedClass}</span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 sm:flex-initial h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl text-xs font-medium bg-m3-surfaceLow hover:bg-m3-outline/25 text-m3-onSurface border border-m3-outline cursor-pointer"
              >
                <CopyMorph
                  copied={copied}
                  label="Salin ringkasan WA"
                  copiedLabel="Tersalin"
                  iconClassName="w-4 h-4"
                  strokeWidth={1.5}
                />
              </button>

              <button
                type="button"
                onClick={handleShareWA}
                className="flex-1 sm:flex-initial h-10 inline-flex items-center justify-center gap-2 px-5 rounded-xl text-xs font-medium bg-m3-secondary hover:opacity-95 text-m3-onSecondary cursor-pointer"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
                <span>Bagikan ke WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
