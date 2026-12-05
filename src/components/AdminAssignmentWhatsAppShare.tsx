"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Share2,
  Copy,
  Check,
  Send,
  BookOpen,
  User,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  MessageCircle,
  FileText,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CheckSquare,
  Square,
} from "lucide-react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import {
  KELAS_MTI,
  KELAS_SMA,
  normalizeClassName,
  getEquivalentClasses,
  getClassesForCategory,
} from "@/lib/constants";
import { formatIndonesianDateWithDay } from "@/lib/utils/date";

export function AdminAssignmentWhatsAppShare({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [loading, setLoading] = useState(false);
  const [assignmentsData, setAssignmentsData] = useState<any[]>([]);

  // Selection states
  const [selectedClass, setSelectedClass] = useState<string>("MTI - Angkatan 1");
  const [filterType, setFilterType] = useState<"all" | "tap" | "ujian">("all");
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [editableMessage, setEditableMessage] = useState<string>("");
  const [isEdited, setIsEdited] = useState<boolean>(false);

  // Tracking which classes have been shared during this session
  const [sharedClasses, setSharedClasses] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Fetch Firestore assignments
  const fetchData = useCallback(async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      const qSnap = await getDocs(
        query(collection(db, "assignments"), orderBy("timestamp", "desc"), limit(120))
      );
      const list: any[] = [];
      qSnap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setAssignmentsData(list);
    } catch (e) {
      console.error("Gagal memuat data tugas/assignments:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Master class lists
  const allMtiClasses = useMemo(
    () => KELAS_MTI.filter((c) => !["Alumni", "Lainnya"].includes(c)),
    []
  );

  // Active assignments matching the currently selected class
  const classAssignments = useMemo(() => {
    const canonicalSelected = normalizeClassName(selectedClass);
    const equivalents = getEquivalentClasses(selectedClass);

    return assignmentsData.filter((a) => {
      // Must be active (not closed)
      if (a.status === "ditutup") return false;

      const aClass = a.targetClass || a.targetKelas || a.className || "";
      const aCanonical = normalizeClassName(aClass);

      return (
        aCanonical === canonicalSelected ||
        equivalents.includes(aClass) ||
        equivalents.includes(aCanonical)
      );
    });
  }, [assignmentsData, selectedClass]);

  // Filtered by type (All / TAP / Ujian)
  const filteredAssignments = useMemo(() => {
    return classAssignments.filter((a) => {
      const cat = (a.category || "").toLowerCase();
      const title = (a.quizTitle || a.title || "").toLowerCase();
      const isUjian = cat.includes("ujian") || title.includes("ujian") || title.includes("uts") || title.includes("uas");

      if (filterType === "tap") return !isUjian;
      if (filterType === "ujian") return isUjian;
      return true;
    });
  }, [classAssignments, filterType]);

  // Auto select all filtered tasks when class or filter changes
  useEffect(() => {
    setSelectedTaskIds(filteredAssignments.map((a) => a.id));
  }, [filteredAssignments]);

  // Toggle selection of an individual task
  const toggleTaskSelection = (id: string) => {
    if (selectedTaskIds.includes(id)) {
      setSelectedTaskIds(selectedTaskIds.filter((tId) => tId !== id));
    } else {
      setSelectedTaskIds([...selectedTaskIds, id]);
    }
  };

  // Toggle select all
  const toggleSelectAll = () => {
    if (selectedTaskIds.length === filteredAssignments.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(filteredAssignments.map((a) => a.id));
    }
  };

  // Build formatted WhatsApp message text
  const waMessage = useMemo(() => {
    const activeSelectedTasks = filteredAssignments.filter((a) => selectedTaskIds.includes(a.id));

    if (activeSelectedTasks.length === 0) {
      return `Assalamu'alaikum ikhwah fillah,

Pemberitahuan bahwa saat ini *tidak ada tanggungan tugas / ujian aktif* untuk santri *${selectedClass}*.
Tetap istiqomah dalam muraja'ah mandiri dan menjaga adab thalabul ilmi.

Jazakumullahu khayran wa barakallahu fiikum.`.trim();
    }

    const taskItemsText = activeSelectedTasks
      .map((a, idx) => {
        const subjectName = a.quizTitle || a.subject || "Tugas Belajar";
        const topicName = a.temaPembahasan || a.title || "Latihan Pemahaman";
        const teacherName = a.teacherName || "Ustadz Pengampu";

        const cat = (a.category || "").toLowerCase();
        const title = (a.quizTitle || a.title || "").toLowerCase();
        const isUjian = cat.includes("ujian") || title.includes("ujian") || title.includes("uts") || title.includes("uas");
        const typeLabel = isUjian ? "Ujian / Evaluasi Formatif" : (a.category || "Tugas Akhir Pekan (TAP)");

        let deadlineText = "Sesuai Jadwal di Web Portal";
        if (a.deadline) {
          deadlineText = String(a.deadline);
        } else if (a.dueDate) {
          deadlineText = String(a.dueDate);
        } else if (a.timestamp) {
          try {
            deadlineText = `Terbit: ${formatIndonesianDateWithDay(new Date(a.timestamp))}`;
          } catch {
            deadlineText = "Aktif di Portal Belajar";
          }
        }

        return `📝 *${idx + 1}. ${subjectName}*
   • Bab/Topik: ${topicName}
   • Pengampu: Ustadz ${teacherName}
   • Jenis: ${typeLabel}
   • Batas: ${deadlineText}`;
      })
      .join("\n\n");

    const notesList = [
      "• Kerjakan secara mandiri di Web Portal Belajar:\n  👉 https://portal-sahil.vercel.app/dashboard/siswa/tugas",
      "• Mohon segera diselesaikan sebelum batas waktu ditutup",
    ].join("\n");

    return `Assalamu'alaikum ikhwah fillah,
Pengingat daftar tugas & ujian aktif santri *${selectedClass}*:

${taskItemsText}

📌 *Catatan:*
${notesList}

Jazakumullahu khayran wa barakallahu fiikum.`.trim();
  }, [filteredAssignments, selectedTaskIds, selectedClass]);

  // Sync waMessage to editableMessage
  useEffect(() => {
    setEditableMessage(waMessage);
    setIsEdited(false);
  }, [waMessage]);

  // Actions: Copy to clipboard
  const handleCopy = () => {
    const textToCopy = editableMessage || waMessage;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setToastMsg(`Draf pengingat tugas untuk ${selectedClass} berhasil disalin!`);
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

  const currentIndex = activeClassList.indexOf(selectedClass);
  const prevClass = currentIndex > 0 ? activeClassList[currentIndex - 1] : null;
  const nextClass =
    currentIndex >= 0 && currentIndex < activeClassList.length - 1
      ? activeClassList[currentIndex + 1]
      : null;

  return (
    <div className="bg-m3-surface border border-m3-outline rounded-2xl shadow-m3-1 p-4 sm:p-5">
      {/* HEADER CARD */}
      <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-semibold text-m3-onSurface leading-tight">
                Pengingat tugas &amp; ujian santri
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer">
                Siap salin WA
              </span>
            </div>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              SOP admin: bagikan rekap tugas aktif &amp; ujian ke grup WhatsApp per kelas santri.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            aria-label="Segarkan data tugas"
            className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-xl hover:bg-m3-surfaceLow cursor-pointer"
            title="Refresh data tugas"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Ciutkan pengingat tugas" : "Bentangkan pengingat tugas"}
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

          {/* CLASS PICKERS */}
          <div className="bg-m3-surfaceLow p-3.5 rounded-xl border border-m3-outline space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                Pilih kelas santri (grup WA):
              </span>
              <span className="text-xs text-m3-secondary font-medium tabular-nums">
                {sharedClasses.length} kelas telah dibagikan sesi ini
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
                    className={`h-8 px-2.5 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? "bg-mti-navy text-white"
                        : isDone
                        ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline"
                        : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:bg-m3-outline/20"
                    }`}
                  >
                    {isDone && <Check className="w-3 h-3" strokeWidth={1.5} />}
                    <span>{cName}</span>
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

          {/* PREVIEW CONTAINER & WHATSAPP SIMULATOR */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-3 p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
              <div>
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-m3-outline flex-wrap gap-2">
                  <span className="text-xs font-semibold text-m3-onSurface flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                    <span>Tugas aktif ({selectedClass})</span>
                  </span>

                  <div className="flex items-center gap-1 bg-m3-surface p-0.5 rounded-lg border border-m3-outline text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setFilterType("all")}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        filterType === "all"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterType("tap")}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        filterType === "tap"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      TAP
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterType("ujian")}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        filterType === "ujian"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Ujian
                    </button>
                  </div>
                </div>

                {filteredAssignments.length > 0 && (
                  <div className="flex items-center justify-between pb-2 px-1 text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="flex items-center gap-1.5 hover:text-m3-onSurface cursor-pointer"
                    >
                      {selectedTaskIds.length === filteredAssignments.length ? (
                        <CheckSquare className="w-3.5 h-3.5 text-m3-primary" strokeWidth={1.5} />
                      ) : (
                        <Square className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                      <span>Pilih semua ({filteredAssignments.length})</span>
                    </button>
                    <span className="text-m3-primary">
                      {selectedTaskIds.length} tugas terpilih
                    </span>
                  </div>
                )}

                {filteredAssignments.length === 0 ? (
                  <div className="p-5 text-center text-m3-onSurfaceVariant text-xs bg-m3-surface rounded-xl border border-dashed border-m3-outline space-y-1">
                    <AlertCircle className="w-5 h-5 mx-auto opacity-60" strokeWidth={1.5} />
                    <p className="font-semibold text-m3-onSurface">Tidak ada tugas aktif</p>
                    <p className="text-xs">
                      Belum ada penugasan atau ujian aktif untuk {selectedClass}.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                    {filteredAssignments.map((a) => {
                      const isSelected = selectedTaskIds.includes(a.id);
                      const cat = (a.category || "").toLowerCase();
                      const title = (a.quizTitle || a.title || "").toLowerCase();
                      const isUjian = cat.includes("ujian") || title.includes("ujian") || title.includes("uts") || title.includes("uas");

                      return (
                        <div
                          key={a.id}
                          onClick={() => toggleTaskSelection(a.id)}
                          className={`p-2.5 rounded-lg border text-xs space-y-1 cursor-pointer ${
                            isSelected
                              ? "bg-m3-primaryContainer/40 border-m3-primary"
                              : "bg-m3-surface border-m3-outline opacity-65"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="mt-0.5 text-m3-primary shrink-0">
                                {isSelected ? (
                                  <CheckSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                                )}
                              </span>
                              <div className="min-w-0">
                                <span className="font-semibold text-m3-onSurface block truncate">
                                  {a.quizTitle || a.subject || "Tugas Belajar"}
                                </span>
                                {a.temaPembahasan && (
                                  <span className="text-xs text-m3-onSurfaceVariant block truncate">
                                    {a.temaPembahasan}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${
                                isUjian
                                  ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                  : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              }`}
                            >
                              {isUjian ? "Ujian" : "TAP"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant pt-0.5 tabular-nums">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" strokeWidth={1.5} />
                              <span>{a.teacherName || "Ustadz"}</span>
                            </span>
                            <span className="font-medium text-m3-secondary">
                              {a.deadline ? `Batas: ${a.deadline}` : "Aktif di portal"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-m3-outline text-xs text-m3-onSurfaceVariant flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-m3-primary shrink-0" strokeWidth={1.5} />
                <span>Instruksi tambahan dapat langsung diketik pada kolom pesan di samping.</span>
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
                        className="text-xs font-medium text-m3-primary hover:underline flex items-center gap-1 cursor-pointer"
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
                  aria-label="Edit teks pengingat tugas WhatsApp"
                  className="w-full bg-m3-surface p-3.5 rounded-xl rounded-tl-none border border-m3-outline font-mono text-base sm:text-xs text-m3-onSurface leading-relaxed outline-none focus:border-m3-primary resize-y min-h-[220px]"
                  placeholder="Tulis atau edit pesan pengingat tugas di sini..."
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="flex-1 sm:flex-none h-9 px-4 rounded-xl font-medium text-xs bg-m3-secondary hover:opacity-95 text-m3-onSecondary flex items-center justify-center gap-1.5 cursor-pointer"
                    title={`Bagikan daftar tugas ${selectedClass} ke WhatsApp`}
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Bagikan</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`h-9 px-3.5 rounded-xl font-medium text-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                      copied
                        ? "bg-mti-navy text-white border-mti-navy"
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
