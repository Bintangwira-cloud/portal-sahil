"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import {
  BookOpen,
  Calendar as CalendarIcon,
  User as UserIcon,
  FileText,
  Clock,
  CheckCircle2,
  Bookmark,
  MessageSquare,
  Video,
  Headphones,
  ExternalLink,
  Send,
  Loader2,
  Check,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { DailyProgress } from "@/types";
import { getEquivalentClasses } from "@/lib/constants";
import { getEmbedMediaInfo, normalizeMediaLinks } from "@/lib/utils/media";
import { formatIndonesianDate } from "@/lib/utils/date";
import SiswaSyllabusView from "@/components/syllabus/SiswaSyllabusView";

interface AttendanceRecord {
  status: string;
  time?: string;
  note?: string;
}

export default function SiswaJurnalMurojaah() {
  const { user } = useAuth();
  const toast = useToast();
  const searchParams = useSearchParams();

  // Tab State: "jurnal" | "silabus"
  const [activeTab, setActiveTab] = useState<"jurnal" | "silabus">("jurnal");
  const [history, setHistory] = useState<DailyProgress[]>([]);
  const [loading, setLoading] = useState(true);

  // Student Attendance & Listener States
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceRecord>>({});
  const [submittedFaedah, setSubmittedFaedah] = useState<Record<string, string>>({});
  const [faedahInputs, setFaedahInputs] = useState<Record<string, string>>({});
  const [isSwornMap, setIsSwornMap] = useState<Record<string, boolean>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [expandedFaedah, setExpandedFaedah] = useState<Record<string, boolean>>({});
  const [activePartIndexMap, setActivePartIndexMap] = useState<Record<string, number>>({});

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "silabus" || tabParam === "kurikulum") {
      setActiveTab("silabus");
    } else if (tabParam === "jurnal") {
      setActiveTab("jurnal");
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchHistoryAndAttendance = async () => {
      if (!user || !user.className) {
        setLoading(false);
        return;
      }
      const db = getDb();
      if (!db) return;

      try {
        const equivalents = getEquivalentClasses(user.className);
        let q;
        if (equivalents.length > 0) {
          q = query(collection(db, "daily_progress"), where("className", "in", equivalents));
        } else {
          q = query(collection(db, "daily_progress"), where("className", "==", user.className));
        }

        const snapshot = await getDocs(q);
        let data = snapshot.docs.map((doc) => {
          const raw = doc.data();
          return {
            id: doc.id,
            ...raw,
            topic: raw.topic || raw.chapter || "",
            chapter: raw.chapter || raw.topic || "",
            timestamp: raw.timestamp || raw.createdAt || raw.updatedAt || 0,
          } as DailyProgress;
        });

        // Sort in memory by date descending then timestamp descending
        data.sort((a, b) => {
          const dateComp = (b.date || "").localeCompare(a.date || "");
          if (dateComp !== 0) return dateComp;
          return (b.timestamp || 0) - (a.timestamp || 0);
        });

        // Filter out items that do not match the category if category exists (to be extra safe)
        if (user.category) {
          data = data.filter((item) => !item.category || item.category === user.category);
        }

        setHistory(data);

        // Fetch Student Attendance Map for Presence Badges
        if (user.id) {
          const snapAtt = await getDocs(
            query(collection(db, "attendance"), where("studentId", "==", user.id))
          );
          const attMap: Record<string, AttendanceRecord> = {};
          snapAtt.forEach((docSnap) => {
            const att = docSnap.data();
            if (att.date) {
              attMap[att.date] = {
                status: att.status || "hadir",
                time: att.time,
                note: att.note,
              };
            }
          });
          setAttendanceMap(attMap);

          // Fetch student listener notes
          const snapListeners = await getDocs(
            query(collection(db, "daily_progress_listeners"), where("studentId", "==", user.id))
          );
          const notesMap: Record<string, string> = {};
          snapListeners.forEach((docSnap) => {
            const listData = docSnap.data();
            if (listData.journalId) {
              notesMap[listData.journalId] = listData.faedah || "";
            }
          });
          setSubmittedFaedah(notesMap);
        }
      } catch (e) {
        console.error("Gagal load history jurnal siswa", e);
      }
      setLoading(false);
    };

    fetchHistoryAndAttendance();
  }, [user]);

  const handleConfirmAttendance = async (journal: DailyProgress) => {
    const journalId = journal.id;
    if (!journalId) return;

    const faedah = (faedahInputs[journalId] || "").trim();
    const isSworn = isSwornMap[journalId];

    if (!faedah || faedah.length < 5) {
      toast.warning("Harap tuliskan ringkasan atau poin faedah yang antum pelajari (minimal 5 karakter).");
      return;
    }

    if (!isSworn) {
      toast.warning("Harap centang sumpah kejujuran bahwa antum telah menyimak rekaman materi dengan seksama.");
      return;
    }

    try {
      setSubmittingId(journalId);
      const res = await fetch("/api/attendance/online-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          journalId,
          date: journal.date,
          faedah,
          isSworn: true,
        }),
      });

      const resJson = await res.json();
      if (!res.ok) {
        toast.error(resJson.error || "Gagal mengonfirmasi kehadiran.");
        return;
      }

      toast.success("Alhamdulillah! Kehadiran antum via rekaman kajian telah tercatat.");

      // Optimistic update
      setAttendanceMap((prev) => ({
        ...prev,
        [journal.date]: {
          status: "hadir_rekaman",
          time: resJson.data?.time,
          note: `Faedah Rekaman: ${faedah}`,
        },
      }));

      setSubmittedFaedah((prev) => ({
        ...prev,
        [journalId]: faedah,
      }));

      // Reset form input for this journal
      setFaedahInputs((prev) => ({ ...prev, [journalId]: "" }));
      setIsSwornMap((prev) => ({ ...prev, [journalId]: false }));
    } catch (err) {
      console.error("Gagal submit absensi rekaman:", err);
      toast.error("Terjadi kendala jaringan saat mencatat absensi.");
    } finally {
      setSubmittingId(null);
    }
  };

  if (!user || user.role !== "siswa") {
    return <div className="p-4 text-m3-error">Akses ditolak.</div>;
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-m3-onSurface mb-1 flex items-center gap-2">
            <BookOpen className="h-7 w-7 text-m3-secondary" />
            Jurnal &amp; Target Belajar
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium">
            Dokumentasi materi KBM harian, rekaman kajian online, &amp; silabus kurikulum ({user.className}).
          </p>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-m3-surfaceContainer rounded-xl self-start sm:self-center border border-m3-outline">
          <button
            onClick={() => setActiveTab("jurnal")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer tabular-nums ${
              activeTab === "jurnal"
                ? "bg-m3-surface text-m3-secondary shadow-m3-1"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Catatan KBM ({history.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("silabus")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "silabus"
                ? "bg-m3-secondary text-white shadow-m3-1"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Silabus &amp; Tahdhir</span>
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* TAB 1: CATATAN KBM HARIAN (MUROJAAH & REKAMAN ONLINE)             */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "jurnal" && (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-m3-surface rounded-2xl p-10 border border-m3-outline text-center text-m3-onSurfaceVariant text-xs space-y-2 shadow-m3-1">
              <div className="w-8 h-8 border-2 border-m3-secondary border-t-transparent rounded-full animate-spin mx-auto" />
              <p>Memuat catatan pembelajaran...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="bg-m3-surface p-8 sm:p-10 rounded-2xl border border-m3-outline text-center space-y-3 shadow-m3-1">
              <BookOpen className="w-12 h-12 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-sm">
                Belum Ada Jurnal Capaian untuk Kelas Antum
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Asatidzah belum mencatat jurnal harian. Antum dapat memeriksa target pembelajaran melalui tab Silabus.
              </p>
              <button
                onClick={() => setActiveTab("silabus")}
                className="px-4 py-2 bg-m3-secondary hover:bg-m3-secondary/90 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-m3-1 transition-colors cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Lihat Silabus Pembelajaran</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item) => {
                const att = attendanceMap[item.date];
                const hasAttendedLive = att?.status === "hadir";
                const hasAttendedRecording = att?.status === "hadir_rekaman";
                const isExcused = att?.status === "izin" || att?.status === "sakit";
                const mediaLinks = normalizeMediaLinks(item);
                const hasRecording = mediaLinks.length > 0;
                const activePartIdx =
                  item.id &&
                  activePartIndexMap[item.id] !== undefined &&
                  activePartIndexMap[item.id] < mediaLinks.length
                    ? activePartIndexMap[item.id]
                    : 0;
                const activeMediaItem = mediaLinks[activePartIdx] || null;
                const media = activeMediaItem?.embed || getEmbedMediaInfo(item.mediaUrl);
                const activeDuration = activeMediaItem?.durationStr || item.durationStr;
                const faedahSaved = (item.id && submittedFaedah[item.id]) || (hasAttendedRecording && att?.note ? att.note.replace(/^Faedah Rekaman:\s*/i, "") : "");

                return (
                  <div
                    key={item.id}
                    className="bg-m3-surface p-5 sm:p-6 rounded-2xl shadow-m3-1 border border-m3-outline hover:border-m3-secondary transition-colors space-y-4"
                  >
                    {/* Top Row: Mapel, Pertemuan, Tanggal & Guru */}
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-m3-onSurface text-lg">
                          {item.subject}
                        </h3>
                        {item.meetingNo && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40 tabular-nums">
                            Pertemuan {item.meetingNo}
                          </span>
                        )}
                        {hasRecording && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline/40 flex items-center gap-1 tabular-nums">
                            <Video className="w-3 h-3" />
                            <span>
                              {mediaLinks.length > 1
                                ? `${mediaLinks.length} Bagian Rekaman`
                                : "Ada Rekaman"}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs tabular-nums">
                        <span className="flex items-center gap-1 text-m3-onSurfaceVariant font-medium bg-m3-surfaceLow border border-m3-outline/50 px-3 py-1 rounded-xl">
                          <CalendarIcon className="h-3.5 w-3.5" />
                          {item.date
                            ? formatIndonesianDate(item.date)
                            : new Date(item.timestamp || Date.now()).toLocaleDateString("id-ID", {
                                weekday: "long",
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })}
                        </span>
                        <span className="flex items-center gap-1 text-m3-onSecondaryContainer font-semibold bg-m3-secondaryContainer px-3 py-1 rounded-xl">
                          <UserIcon className="h-3.5 w-3.5" />
                          {item.teacherName}
                        </span>
                      </div>
                    </div>

                    {/* Topic & Book/Ayah Reference */}
                    <div className="bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline space-y-2">
                      <div className="flex items-start gap-2">
                        <Bookmark className="w-4 h-4 text-m3-secondary shrink-0 mt-0.5" />
                        <p className="text-m3-onSurface font-semibold text-sm sm:text-base leading-snug">
                          {item.topic}
                        </p>
                      </div>

                      {item.pageOrAyah && (
                        <div className="flex items-center gap-1 text-xs font-medium text-m3-onSurfaceVariant pl-6 tabular-nums">
                          <FileText className="w-3 h-3 text-m3-onSurfaceVariant" />
                          <span>Halaman / Ayat: <strong className="text-m3-onSurface">{item.pageOrAyah}</strong></span>
                        </div>
                      )}
                    </div>

                    {/* Teacher Notes */}
                    {item.notes && (
                      <div className="bg-m3-tertiaryContainer/40 p-3.5 rounded-xl border border-m3-outline/60 flex items-start gap-2.5">
                        <MessageSquare className="w-4 h-4 text-m3-tertiary shrink-0 mt-0.5" />
                        <p className="text-xs text-m3-onSurfaceVariant leading-relaxed">
                          &quot;{item.notes}&quot;
                        </p>
                      </div>
                    )}

                    {/* ========================================================= */}
                    {/* SECTION KHUSUS: REKAMAN PEMBELAJARAN & ABSENSI ASINKRON  */}
                    {/* ========================================================= */}
                    {hasRecording && activeMediaItem && media.isValid && (
                      <div className="p-4 sm:p-5 bg-m3-secondaryContainer/25 rounded-xl border border-m3-outline space-y-3.5">
                        
                        {/* Status Presensi Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-m3-outline">
                          <div className="flex items-center gap-2">
                            <div className="p-2 bg-m3-secondary text-white rounded-xl shadow-m3-1">
                              {media.type === "youtube" ? <Video className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
                            </div>
                            <div>
                              <h4 className="font-bold text-m3-onSurface text-xs sm:text-sm">
                                {mediaLinks.length > 1
                                  ? `Rekaman Kajian: ${activeMediaItem.label}`
                                  : `Rekaman Kajian: ${media.type === "youtube" ? "Video YouTube" : media.type === "gdrive" ? "Audio / Video Google Drive" : "Audio Kajian"}`}
                              </h4>
                              {activeDuration && (
                                <p className="text-xs text-m3-secondary font-medium flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3 h-3" />
                                  <span>Durasi: {activeDuration}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Badge Kehadiran Siswa */}
                          <div className="shrink-0">
                            {hasAttendedLive ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40">
                                <Check className="w-3.5 h-3.5" />
                                <span>Hadir di Kelas (Tatap Muka)</span>
                              </span>
                            ) : hasAttendedRecording ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline/40">
                                <Headphones className="w-3.5 h-3.5" />
                                <span>Hadir via Rekaman Online</span>
                              </span>
                            ) : isExcused ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-outline/40">
                                <span>Tercatat Izin / Sakit</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-m3-errorContainer text-m3-onErrorContainer border border-m3-outline/40">
                                <span>Belum Hadir</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Multi-Part Playlist Selector (if > 1 recording link) */}
                        {mediaLinks.length > 1 && (
                          <div className="flex flex-col gap-1.5 bg-m3-surface p-3 rounded-xl border border-m3-outline">
                            <span className="text-xs font-semibold text-m3-onSurface flex items-center gap-1.5 tabular-nums">
                              <span>Pilih Bagian Rekaman ({mediaLinks.length} Sesi):</span>
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {mediaLinks.map((mLink, mIdx) => {
                                const isSelected = mIdx === activePartIdx;
                                return (
                                  <button
                                    key={`${item.id}_part_${mIdx}`}
                                    type="button"
                                    onClick={() =>
                                      item.id &&
                                      setActivePartIndexMap((prev) => ({
                                        ...prev,
                                        [item.id!]: mIdx,
                                      }))
                                    }
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border tabular-nums ${
                                      isSelected
                                        ? "bg-m3-secondary text-white border-m3-secondary shadow-m3-1"
                                        : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:border-m3-secondary"
                                    }`}
                                  >
                                    {mLink.embed.type === "youtube" ? (
                                      <Video className="w-3.5 h-3.5" />
                                    ) : (
                                      <Headphones className="w-3.5 h-3.5" />
                                    )}
                                    <span>{mLink.label || `Bagian ${mIdx + 1}`}</span>
                                    {mLink.durationStr && (
                                      <span
                                        className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                                          isSelected
                                            ? "bg-white/20 text-white"
                                            : "bg-m3-surfaceContainer text-m3-onSurfaceVariant"
                                        }`}
                                      >
                                        {mLink.durationStr}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Media Player Container */}
                        <div className="rounded-xl overflow-hidden border border-m3-outline bg-black">
                          {media.type === "youtube" ? (
                            <div className="relative w-full aspect-video">
                              <iframe
                                key={media.embedUrl}
                                src={media.embedUrl}
                                className="absolute top-0 left-0 w-full h-full"
                                title={`Rekaman ${item.subject} - ${activeMediaItem.label}`}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : media.type === "gdrive" ? (
                            <div className="relative w-full h-64 sm:h-80 bg-slate-950">
                              <iframe
                                key={media.embedUrl}
                                src={media.embedUrl}
                                className="w-full h-full border-0"
                                title={`Rekaman Google Drive ${item.subject} - ${activeMediaItem.label}`}
                                allow="autoplay"
                              />
                            </div>
                          ) : (
                            <div className="p-4 bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <audio key={media.embedUrl} controls className="w-full">
                                <source src={media.embedUrl} />
                                Browser Antum tidak mendukung pemutar audio.
                              </audio>
                            </div>
                          )}
                        </div>

                        {/* Direct Open Button */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <p className="text-xs text-m3-onSurfaceVariant">
                            {hasAttendedLive
                              ? "Antum telah hadir tatap muka. Simak rekaman ini untuk mengulang materi (murojaah)."
                              : hasAttendedRecording
                              ? "Alhamdulillah, kehadiran antum via rekaman ini telah disahkan sistem."
                              : "Simak materi kajian hingga tuntas, lalu tuliskan faedah di bawah untuk tercatat hadir."}
                          </p>

                          <a
                            href={activeMediaItem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 text-xs font-semibold text-m3-secondary hover:underline bg-m3-surface rounded-lg border border-m3-outline inline-flex items-center gap-1 shrink-0"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>
                              {mediaLinks.length > 1
                                ? `Buka ${activeMediaItem.label}`
                                : "Buka di Tab Baru"}
                            </span>
                          </a>
                        </div>

                        {/* If student already attended via recording: Show submitted faedah note */}
                        {hasAttendedRecording && faedahSaved && (
                          <div className="p-3 bg-m3-surface rounded-xl border border-m3-outline space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-m3-secondary flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Faedah yang Telah Antum Kirim:
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  item.id &&
                                  setExpandedFaedah((prev) => ({
                                    ...prev,
                                    [item.id!]: !prev[item.id!],
                                  }))
                                }
                                className="text-xs font-semibold text-m3-secondary flex items-center gap-0.5 cursor-pointer"
                              >
                                {item.id && expandedFaedah[item.id] ? (
                                  <>
                                    <span>Tutup</span>
                                    <ChevronUp className="w-3 h-3" />
                                  </>
                                ) : (
                                  <>
                                    <span>Lihat</span>
                                    <ChevronDown className="w-3 h-3" />
                                  </>
                                )}
                              </button>
                            </div>
                            {item.id && expandedFaedah[item.id] && (
                              <p className="text-xs text-m3-onSurface leading-relaxed bg-m3-surfaceLow p-2.5 rounded-lg border border-m3-outline">
                                &quot;{faedahSaved}&quot;
                              </p>
                            )}
                          </div>
                        )}

                        {/* Interactive Form: Submit Asynchronous Attendance (If not yet attended) */}
                        {!hasAttendedLive && !hasAttendedRecording && item.id && (
                          <div className="p-3.5 sm:p-4 bg-m3-surface rounded-xl border border-m3-outline space-y-3 shadow-m3-1">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="w-4 h-4 text-m3-secondary" />
                              <h5 className="font-bold text-m3-onSurface text-xs sm:text-sm">
                                Konfirmasi Selesai Menyimak &amp; Catat Hadir
                              </h5>
                            </div>
                            <p className="text-xs text-m3-onSurfaceVariant leading-snug">
                              Tuliskan minimal 1 poin faedah atau kesimpulan yang antum peroleh dari rekaman kajian ini. Status kehadiran antum akan otomatis tercatat sebagai <strong>Hadir (Rekaman)</strong>.
                            </p>

                            <div>
                              <textarea
                                rows={2}
                                value={faedahInputs[item.id] || ""}
                                onChange={(e) =>
                                  setFaedahInputs({
                                    ...faedahInputs,
                                    [item.id!]: e.target.value,
                                  })
                                }
                                placeholder="Contoh: Faedah pertemuan ini menjelaskan tentang pembagian i'rab isim mufrad dan jamak taksir..."
                                className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-secondary font-medium"
                              />
                            </div>

                            <label className="flex items-start gap-2 text-xs text-m3-onSurface font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isSwornMap[item.id] || false}
                                onChange={(e) =>
                                  setIsSwornMap({
                                    ...isSwornMap,
                                    [item.id!]: e.target.checked,
                                  })
                                }
                                className="mt-0.5 w-4 h-4 accent-m3-secondary rounded border-m3-outline cursor-pointer"
                              />
                              <span className="leading-tight">
                                Saya bersumpah demi Allah telah menyimak rekaman materi ini dengan seksama.
                              </span>
                            </label>

                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmAttendance(item)}
                                disabled={submittingId === item.id || !isSwornMap[item.id]}
                                className="px-4 py-2 bg-m3-secondary hover:bg-m3-secondary/90 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                {submittingId === item.id ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Menyimpan Presensi...</span>
                                  </>
                                ) : (
                                  <>
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Konfirmasi Kehadiran</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 2: SILABUS KURIKULUM & TARGET BELAJAR (TAHDHIR)               */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "silabus" && (
        <SiswaSyllabusView
          studentClass={user.className || "MTI 1"}
          category={user.category}
          journals={history}
        />
      )}
    </div>
  );
}
