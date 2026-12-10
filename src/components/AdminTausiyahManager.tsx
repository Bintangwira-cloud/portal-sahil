"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Megaphone,
  User,
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  RefreshCw,
  MapPin,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Info,
  ExternalLink,
  Check,
  X,
  MessageSquare,
  Copy,
  Phone,
  Bell,
  BellOff,
  ShieldCheck
} from "lucide-react";
import { CopyMorph } from "@/components/ui/CopyMorph";
import {
  getSMADisciplineOverviewAction,
  saveTausiyahScheduleAction,
  updateTausiyahStatusAction,
  deleteTausiyahAssignmentAction,
  toggleTausiyahReminderAction
} from "@/app/actions/tausiyah-actions";
import { updateUserPhoneAction } from "@/app/actions/user-actions";
import { useToast } from "@/context/ToastContext";
import { SMALateDisciplineStatus, TausiyahAssignment } from "@/types";
import { formatIndonesianDate, formatIndonesianDateWithDay, getWIBDateString } from "@/lib/utils/date";
import { RECOMMENDED_TAUSIYAH_TOPICS, TAUSIYAH_SESSIONS } from "@/lib/utils/sma-discipline";

/**
 * Generator draf pesan WhatsApp santri terlambat (Konsekuensi Tugas Tausiyah) - Ringkas & To the Point
 */
export function generateTausiyahWAMessage(studentStatus: SMALateDisciplineStatus): string {
  const { studentName, className, lateCount, assignment } = studentStatus;

  if (assignment && assignment.status === "scheduled") {
    const formattedDate = formatIndonesianDateWithDay(assignment.scheduledDate);
    const session = assignment.scheduledSession || "Ba'da Dzuhur";
    const loc = assignment.location || "Masjid Baitul Muhsinin";
    const topicLine = assignment.topic ? `\n📖 *Materi:* "${assignment.topic}"` : "";
    const notes = assignment.notes ? `\n📝 *Catatan:* ${assignment.notes}` : "";
    const topicHint = assignment.topic
      ? "Durasi penyampaian 7–10 menit."
      : "Tema tausiyah bebas ditentukan sendiri (durasi 7–10 menit).";

    return `Assalamu'alaikum Akhi *${studentName}* (${className}),

Pengingat jadwal tugas tausiyah antum (tercatat terlambat ${lateCount}x pekan ini):

📅 *Hari/Tgl:* ${formattedDate}
⏰ *Waktu:* ${session}
📍 *Tempat:* ${loc}${topicLine}${notes}

${topicHint} Harap hadir di masjid 10 menit sebelum waktu shalat.
Jazakallahu khayran.`;
  }

  // Jika masih dalam batas toleransi pemantauan (1 atau 2 kali terlambat)
  if (lateCount <= 2) {
    const sisa = 3 - lateCount;
    return `Assalamu'alaikum Akhi *${studentName}* (${className}),

Pengingat kehadiran: antum tercatat sudah terlambat *${lateCount}x* pekan ini.
Sisa toleransi keterlambatan antum tinggal *${sisa}x* lagi sebelum dikenakan tugas tausiyah di masjid. Mohon hadir tepat waktu.
Jazakallahu khayran.`;
  }

  // Jika belum dijadwalkan (pending / perlu konfirmasi jadwal)
  return `Assalamu'alaikum Akhi *${studentName}* (${className}),

Antum tercatat terlambat *${lateCount}x* pekan ini (melebihi batas toleransi maks. 2x) dan mendapatkan tugas kultum/tausiyah di masjid.

Mohon segera temui Ustadz pembina / admin kesantrian untuk menetapkan hari pelaksanaan tausiyah antum.
Jazakallahu khayran.`;
}

export function AdminTausiyahManager() {
  const toast = useToast();
  const [weekOffset, setWeekOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Overview Data
  const [overviewData, setOverviewData] = useState<any>(null);

  // WhatsApp & Phone State
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingPhoneStudent, setEditingPhoneStudent] = useState<SMALateDisciplineStatus | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [selectedStudentStatus, setSelectedStudentStatus] = useState<SMALateDisciplineStatus | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    scheduledDate: getWIBDateString(),
    scheduledSession: "Ba'da Dzuhur",
    location: "Masjid Baitul Muhsinin",
    topic: "",
    notes: ""
  });

  // Modal Matikan Reminder State (Santri Sudah Maju Tausiyah)
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [reminderModalStudent, setReminderModalStudent] = useState<SMALateDisciplineStatus | null>(null);
  const [reminderCompletedDate, setReminderCompletedDate] = useState(getWIBDateString());
  const [reminderNotes, setReminderNotes] = useState("");
  const [reminderSubmitting, setReminderSubmitting] = useState(false);

  const loadData = async (offset = weekOffset, isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await getSMADisciplineOverviewAction(offset);
      if (res.success && res.data) {
        setOverviewData(res.data);
      } else {
        toast.error(res.error || "Gagal memuat rekap keterlambatan SMA");
      }
    } catch (err: any) {
      console.error("Error loading SMA discipline overview:", err);
      toast.error(err.message || "Terjadi kesalahan sistem");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(weekOffset);
  }, [weekOffset]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (editingPhoneStudent) {
        setEditingPhoneStudent(null);
      } else if (isReminderModalOpen) {
        setIsReminderModalOpen(false);
      } else if (isModalOpen) {
        setIsModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingPhoneStudent, isReminderModalOpen, isModalOpen]);

  // Open Modal for Scheduling
  const handleOpenScheduleModal = (studentStatus: SMALateDisciplineStatus) => {
    setSelectedStudentStatus(studentStatus);
    const existing = studentStatus.assignment;

    if (existing) {
      setFormData({
        scheduledDate: existing.scheduledDate || getWIBDateString(),
        scheduledSession: existing.scheduledSession || "Ba'da Dzuhur",
        location: existing.location || "Masjid Baitul Muhsinin",
        topic: existing.topic || "",
        notes: existing.notes || ""
      });
    } else {
      setFormData({
        scheduledDate: getWIBDateString(),
        scheduledSession: "Ba'da Dzuhur",
        location: "Masjid Baitul Muhsinin",
        topic: "",
        notes: ""
      });
    }

    setIsModalOpen(true);
  };

  // Submit Schedule
  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentStatus) return;

    setModalLoading(true);
    try {
      const payload = {
        studentId: selectedStudentStatus.studentId,
        studentName: selectedStudentStatus.studentName,
        className: selectedStudentStatus.className,
        category: "SMA",
        weekStartDate: selectedStudentStatus.weekStartDate,
        weekEndDate: selectedStudentStatus.weekEndDate,
        weekLabel: selectedStudentStatus.weekLabel,
        lateCount: selectedStudentStatus.lateCount,
        lateDates: selectedStudentStatus.lateDates,
        lateTimes: selectedStudentStatus.lateTimes,
        scheduledDate: formData.scheduledDate,
        scheduledSession: formData.scheduledSession || "Ba'da Dzuhur",
        location: formData.location || "Masjid Baitul Muhsinin",
        topic: formData.topic || "",
        mentorName: "",
        notes: formData.notes,
        status: "scheduled"
      };

      const res = await saveTausiyahScheduleAction(payload);
      if (res.success) {
        toast.success(res.message || "Jadwal tausiyah berhasil disimpan");
        setIsModalOpen(false);
        loadData(weekOffset, true);
      } else {
        toast.error(res.error || "Gagal menyimpan jadwal");
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan jadwal tausiyah");
    } finally {
      setModalLoading(false);
    }
  };

  // Mark Completed
  const handleToggleComplete = async (assignment: TausiyahAssignment) => {
    if (!assignment.id) return;
    const nextStatus = assignment.status === "completed" ? "scheduled" : "completed";
    const confirmMsg =
      nextStatus === "completed"
        ? `Tandai tugas tausiyah ${assignment.studentName} sebagai SELESAI ditunaikan?`
        : `Kembalikan status tausiyah ${assignment.studentName} ke TERJADWAL?`;

    if (!confirm(confirmMsg)) return;

    try {
      const res = await updateTausiyahStatusAction(assignment.id, nextStatus);
      if (res.success) {
        toast.success(res.message || "Status berhasil diperbarui");
        loadData(weekOffset, true);
      } else {
        toast.error(res.error || "Gagal memperbarui status");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan");
    }
  };

  // Delete Assignment
  const handleDeleteAssignment = async (assignment: TausiyahAssignment) => {
    if (!assignment.id) return;
    if (!confirm(`Hapus jadwal tausiyah untuk ${assignment.studentName}?`)) return;

    try {
      const res = await deleteTausiyahAssignmentAction(assignment.id);
      if (res.success) {
        toast.success("Jadwal tausiyah dihapus");
        loadData(weekOffset, true);
      } else {
        toast.error(res.error || "Gagal menghapus");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan");
    }
  };

  // Open modal to turn off reminder (Sudah Maju Tausiyah)
  const handleOpenReminderModal = (studentStatus: SMALateDisciplineStatus) => {
    setReminderModalStudent(studentStatus);
    setReminderCompletedDate(studentStatus.assignment?.scheduledDate || getWIBDateString());
    setReminderNotes(studentStatus.assignment?.notes || "Sudah maju tausiyah. Reminder terlambat dinonaktifkan oleh Admin.");
    setIsReminderModalOpen(true);
  };

  // Submit turn off reminder
  const handleConfirmDisableReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderModalStudent) return;

    setReminderSubmitting(true);
    try {
      const payload = {
        studentId: reminderModalStudent.studentId,
        studentName: reminderModalStudent.studentName,
        className: reminderModalStudent.className,
        category: "SMA",
        weekStartDate: reminderModalStudent.weekStartDate,
        weekEndDate: reminderModalStudent.weekEndDate,
        weekLabel: reminderModalStudent.weekLabel,
        lateCount: reminderModalStudent.lateCount,
        lateDates: reminderModalStudent.lateDates,
        lateTimes: reminderModalStudent.lateTimes,
        disableReminder: true,
        completedDate: reminderCompletedDate,
        notes: reminderNotes
      };

      const res = await toggleTausiyahReminderAction(payload);
      if (res.success) {
        toast.success(res.message || "Reminder berhasil dimatikan");
        setIsReminderModalOpen(false);
        setReminderModalStudent(null);
        loadData(weekOffset, true);
      } else {
        toast.error(res.error || "Gagal mematikan reminder");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat mematikan reminder");
    } finally {
      setReminderSubmitting(false);
    }
  };

  // Re-enable reminder
  const handleEnableReminder = async (studentStatus: SMALateDisciplineStatus) => {
    if (!confirm(`Aktifkan kembali pengingat keterlambatan untuk ${studentStatus.studentName}?`)) return;

    try {
      const payload = {
        studentId: studentStatus.studentId,
        studentName: studentStatus.studentName,
        className: studentStatus.className,
        category: "SMA",
        weekStartDate: studentStatus.weekStartDate,
        weekEndDate: studentStatus.weekEndDate,
        weekLabel: studentStatus.weekLabel,
        lateCount: studentStatus.lateCount,
        lateDates: studentStatus.lateDates,
        lateTimes: studentStatus.lateTimes,
        disableReminder: false
      };

      const res = await toggleTausiyahReminderAction(payload);
      if (res.success) {
        toast.success(res.message || "Reminder diaktifkan kembali");
        loadData(weekOffset, true);
      } else {
        toast.error(res.error || "Gagal mengaktifkan reminder");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan sistem");
    }
  };

  // Handle WhatsApp Copy
  const handleCopyWAMessage = async (studentStatus: SMALateDisciplineStatus) => {
    const text = generateTausiyahWAMessage(studentStatus);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(studentStatus.studentId);
      toast.success(`Draf pesan WhatsApp untuk ${studentStatus.studentName} berhasil disalin!`);
      setTimeout(() => setCopiedId(null), 3000);
    } catch (err) {
      toast.error("Gagal menyalin pesan ke clipboard");
    }
  };

  // Handle WhatsApp Send Direct
  const handleSendWA = (studentStatus: SMALateDisciplineStatus) => {
    const text = generateTausiyahWAMessage(studentStatus);
    const rawPhone = studentStatus.phone || studentStatus.parentPhone || "";
    const cleanPhone = rawPhone.replace(/[^0-9]/g, "").replace(/^0/, "62");

    if (cleanPhone && cleanPhone.length >= 9) {
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, "_blank");
      toast.success(`Membuka WhatsApp untuk ${studentStatus.studentName}...`);
    } else {
      // Salin pesan ke clipboard terlebih dahulu
      navigator.clipboard.writeText(text);
      setEditingPhoneStudent(studentStatus);
      setPhoneInput("");
      toast.info(`Nomor WhatsApp santri belum ada. Pesan sudah disalin ke clipboard! Silakan masukkan nomor WA.`);
    }
  };

  // Handle Save Student Phone
  const handleSaveStudentPhone = async () => {
    if (!editingPhoneStudent) return;
    const clean = phoneInput.trim();
    if (!clean) {
      toast.error("Nomor WhatsApp tidak boleh kosong");
      return;
    }

    setSavingPhone(true);
    try {
      const res = await updateUserPhoneAction(editingPhoneStudent.studentId, clean);
      if (!res.success) {
        throw new Error(res.error || "Gagal menyimpan nomor WhatsApp");
      }

      // Update in memory state
      setOverviewData((prev: any) => {
        if (!prev) return prev;
        const updateList = (list: SMALateDisciplineStatus[]) =>
          list.map((item) =>
            item.studentId === editingPhoneStudent.studentId ? { ...item, phone: clean } : item
          );
        return {
          ...prev,
          exceededStudents: updateList(prev.exceededStudents || []),
          warningStudents: updateList(prev.warningStudents || []),
          allSummaries: updateList(prev.allSummaries || [])
        };
      });

      toast.success(`Nomor WhatsApp untuk ${editingPhoneStudent.studentName} berhasil disimpan!`);

      // Buka WA langsung
      const text = generateTausiyahWAMessage({ ...editingPhoneStudent, phone: clean });
      const cleanPhone = clean.replace(/[^0-9]/g, "").replace(/^0/, "62");
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, "_blank");

      setEditingPhoneStudent(null);
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan nomor WhatsApp");
    } finally {
      setSavingPhone(false);
    }
  };

  // Filtered Exceeded Students (≥ 3x)
  const filteredExceeded = useMemo(() => {
    if (!overviewData?.exceededStudents) return [];
    return overviewData.exceededStudents.filter((item: SMALateDisciplineStatus) => {
      const matchSearch =
        !searchQuery ||
        item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.className.toLowerCase().includes(searchQuery.toLowerCase());

      const matchClass = selectedClass === "all" || item.className === selectedClass;

      let matchStatus = true;
      const isReminderOff = Boolean(
        item.reminderDismissed ||
        item.assignment?.reminderDismissed ||
        item.assignment?.status === "completed"
      );

      if (selectedStatusFilter === "active_reminder") {
        matchStatus = !isReminderOff;
      } else if (selectedStatusFilter === "reminder_off") {
        matchStatus = isReminderOff;
      } else if (selectedStatusFilter === "pending") {
        matchStatus = (!item.assignment || item.assignment.status === "pending") && !isReminderOff;
      } else if (selectedStatusFilter === "scheduled") {
        matchStatus = item.assignment?.status === "scheduled" && !isReminderOff;
      } else if (selectedStatusFilter === "completed") {
        matchStatus = isReminderOff;
      }

      return matchSearch && matchClass && matchStatus;
    });
  }, [overviewData, searchQuery, selectedClass, selectedStatusFilter]);

  // Filtered Warning Students (1 - 2x)
  const filteredWarning = useMemo(() => {
    if (!overviewData?.warningStudents) return [];
    return overviewData.warningStudents.filter((item: SMALateDisciplineStatus) => {
      const matchSearch =
        !searchQuery ||
        item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.className.toLowerCase().includes(searchQuery.toLowerCase());

      const matchClass = selectedClass === "all" || item.className === selectedClass;
      return matchSearch && matchClass;
    });
  }, [overviewData, searchQuery, selectedClass]);

  const weekInfo = overviewData?.weekInfo;
  const stats = overviewData?.stats || {
    totalSMA: 0,
    exceededCount: 0,
    warningCount: 0,
    safeCount: 0,
    pendingScheduleCount: 0,
    scheduledCount: 0,
    completedCount: 0,
    activeReminderCount: 0
  };

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & WEEK SELECTOR                                             */}
      {/* ========================================================================= */}
      <div className="bg-mti-navy text-white p-6 sm:p-7 rounded-2xl border border-mti-navy flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-errorContainer text-m3-onErrorContainer">
              Program Kedisiplinan SMA
            </span>
            <span className="text-xs text-white/85 font-medium flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-m3-tertiaryContainer" />
              Konsekuensi Keterlambatan: Tausiyah Masjid
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Pusat Penjadwalan Tausiyah Santri SMA
          </h2>
          <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-2xl leading-relaxed">
            Sistem otomatis menandai santri SMA yang terlambat &gt; 2 kali (keterlambatan ke-3 dan seterusnya) dalam satu pekan untuk ditugaskan mengisi tausiyah di Masjid Baitul Muhsinin.
          </p>
        </div>

        {/* Week Navigator */}
        <div className="flex items-center gap-2 self-stretch md:self-auto bg-white/10 p-1.5 rounded-xl border border-white/15">
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => prev - 1)}
            aria-label="Pekan Sebelumnya"
            title="Pekan Sebelumnya"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-3 text-center">
            <div className="text-xs font-medium text-m3-tertiaryContainer">
              {weekOffset === 0 ? "Pekan Ini (Berjalan)" : weekOffset === -1 ? "Pekan Lalu" : `Offset: ${weekOffset} Pekan`}
            </div>
            <div className="text-xs font-semibold text-white tabular-nums">
              {weekInfo?.formattedRange || "Memuat pekan..."}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setWeekOffset((prev) => prev + 1)}
            aria-label="Pekan Berikutnya"
            title="Pekan Berikutnya"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="px-2.5 py-1 text-xs font-semibold bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-lg transition-colors cursor-pointer ml-1"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={() => loadData(weekOffset, true)}
            aria-label="Segarkan Data"
            title="Segarkan Data"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer ml-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. STATS OVERVIEW CARDS                                                   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Card 1: Total Santri SMA */}
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Total Santri SMA</span>
            <div className="p-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl">
              <User className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-m3-onSurface mt-2 tabular-nums">{stats.totalSMA}</p>
          <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Jenjang SMA (Kelas 1-3)</span>
        </div>

        {/* Card 2: Disiplin Tepat Waktu (0x) */}
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Disiplin Prima</span>
            <div className="p-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-m3-secondary mt-2 tabular-nums">{stats.safeCount}</p>
          <span className="text-xs text-m3-secondary font-medium mt-0.5 block tabular-nums">0x Terlambat Pekan Ini</span>
        </div>

        {/* Card 3: Waspada (1-2x) */}
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Waspada Toleransi</span>
            <div className="p-2 bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-m3-tertiary mt-2 tabular-nums">{stats.warningCount}</p>
          <span className="text-xs text-m3-tertiary font-medium mt-0.5 block tabular-nums">1x - 2x Terlambat</span>
        </div>

        {/* Card 4: Kena Tugas Tausiyah (>= 3x) [PRIORITAS] */}
        <div className="bg-m3-errorContainer/50 p-4 sm:p-5 rounded-2xl border border-m3-error/40 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-error">
              Kena Tugas Tausiyah
            </span>
            <div className="p-2 bg-m3-error text-white rounded-xl">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-m3-error mt-2 tabular-nums">{stats.exceededCount}</p>
          <span className="text-xs text-m3-error font-medium mt-0.5 block tabular-nums">Terlambat &gt; 2x (≥ 3x)</span>
        </div>

        {/* Card 5: Progres Penjadwalan & Reminder */}
        <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Status Penugasan</span>
            <div className="p-2 bg-m3-surfaceLow text-m3-primary rounded-xl">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-2xl font-bold text-m3-primary tabular-nums">{stats.scheduledCount}</p>
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Jadwal</span>
            <span className="text-m3-outline">|</span>
            <p className="text-2xl font-bold text-m3-secondary tabular-nums">{stats.completedCount}</p>
            <span className="text-xs font-medium text-m3-onSurfaceVariant">Selesai</span>
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-m3-outline text-xs font-medium gap-2">
            <span className="text-m3-error inline-flex items-center gap-1 tabular-nums">
              {stats.activeReminderCount > 0 ? (
                <>
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>{stats.activeReminderCount} Aktif</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-m3-secondary shrink-0" />
                  <span className="text-m3-secondary">Semua Tuntas</span>
                </>
              )}
            </span>
            <span className="text-m3-secondary inline-flex items-center gap-1 tabular-nums">
              <BellOff className="w-3.5 h-3.5 shrink-0" />
              <span>{stats.completedCount} Mati</span>
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. FILTER & SEARCH CONTROLS                                               */}
      {/* ========================================================================= */}
      <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Filter Kelas */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="tausiyah-filter-class" className="text-xs font-semibold text-m3-onSurfaceVariant">Kelas:</label>
            <select
              id="tausiyah-filter-class"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
            >
              <option value="all">Semua Kelas SMA</option>
              <option value="SMA Kelas 1">SMA Kelas 1</option>
              <option value="SMA Kelas 2">SMA Kelas 2</option>
              <option value="SMA Kelas 3">SMA Kelas 3</option>
              <option value="SMA-1">SMA-1</option>
              <option value="SMA-2">SMA-2</option>
              <option value="SMA-3">SMA-3</option>
            </select>
          </div>

          {/* Filter Status Penugasan & Reminder */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="tausiyah-filter-status" className="text-xs font-semibold text-m3-onSurfaceVariant">Status:</label>
            <select
              id="tausiyah-filter-status"
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
            >
              <option value="all">Semua Status</option>
              <option value="active_reminder">Reminder Aktif (Belum Maju)</option>
              <option value="reminder_off">Sudah Maju (Reminder Mati)</option>
              <option value="pending">Perlu Dijadwalkan</option>
              <option value="scheduled">Sudah Dijadwalkan</option>
              <option value="completed">Selesai Ditunaikan</option>
            </select>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari santri SMA..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus:outline-none focus:ring-2 focus:ring-m3-primary"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. UTAMA: DAFTAR SANTRI SMA KENA TUGAS TAUSIYAH (>= 3X TERLAMBAT)         */}
      {/* ========================================================================= */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-m3-onSurface flex items-center gap-2 flex-wrap">
                Santri Wajib Mengisi Tausiyah di Masjid
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-error text-white tabular-nums">
                  {filteredExceeded.length} Santri
                </span>
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant">
                Santri yang telah melewati ambang batas toleransi kedisiplinan mingguan (&gt; 2x terlambat)
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-m3-surface rounded-2xl border border-m3-outline p-12 text-center">
            <RefreshCw className="w-8 h-8 text-m3-error animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-m3-onSurfaceVariant">Menganalisis keterlambatan pekanan santri SMA...</p>
          </div>
        ) : filteredExceeded.length === 0 ? (
          <div className="bg-m3-secondaryContainer/40 rounded-2xl border border-m3-secondary/30 p-8 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-m3-onSurface">
              Alhamdulillah, Tidak Ada Santri Melebihi Batas Toleransi
            </h4>
            <p className="text-xs text-m3-onSurfaceVariant max-w-md mt-1 leading-relaxed">
              Pada pekan {weekInfo?.formattedRange || "ini"}, tidak ada santri SMA yang terlambat 3 kali atau lebih. Seluruh santri memenuhi batas toleransi kedisiplinan.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredExceeded.map((studentStatus: SMALateDisciplineStatus) => {
              const assignment = studentStatus.assignment;
              const isReminderOff = Boolean(studentStatus.reminderDismissed || (assignment && (assignment.reminderDismissed || assignment.status === "completed")));
              const isCompleted = isReminderOff;
              const isScheduled = Boolean(assignment && assignment.status === "scheduled" && !isCompleted);

              return (
                <div
                  key={studentStatus.studentId}
                  className="bg-m3-surface rounded-2xl border border-m3-outline p-5 hover:border-m3-primary/40 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Student Info & Lateness Summary */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-2xl bg-m3-errorContainer text-m3-onErrorContainer font-bold text-base flex items-center justify-center shrink-0">
                      {studentStatus.studentName.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-m3-onSurface text-base">
                          {studentStatus.studentName}
                        </h4>
                        <span className="px-2 py-0.5 rounded-lg text-xs font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                          {studentStatus.className}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-m3-errorContainer text-m3-onErrorContainer tabular-nums">
                          {studentStatus.lateCount}x Terlambat
                        </span>
                        {studentStatus.phone ? (
                          <span
                            title="Nomor WhatsApp Santri"
                            className="inline-flex items-center gap-1 text-xs font-medium text-m3-onSecondaryContainer bg-m3-secondaryContainer px-2 py-0.5 rounded-md tabular-nums"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{studentStatus.phone}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPhoneStudent(studentStatus);
                              setPhoneInput("");
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-m3-onTertiaryContainer bg-m3-tertiaryContainer hover:bg-m3-tertiaryContainer/80 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                            title="Klik untuk memasukkan nomor WhatsApp santri"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Set No. WA</span>
                          </button>
                        )}
                      </div>

                      {/* Rincian Tanggal Terlambat */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium text-m3-onSurfaceVariant">Riwayat Terlambat:</span>
                        {studentStatus.lateDates.map((dateStr) => {
                          const time = studentStatus.lateTimes[dateStr];
                          return (
                            <span
                              key={dateStr}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-m3-errorContainer/50 text-m3-error border border-m3-error/25 tabular-nums"
                            >
                              <Clock className="w-3 h-3" />
                              {formatIndonesianDateWithDay(dateStr)} {time ? `(${time})` : ""}
                            </span>
                          );
                        })}
                      </div>

                      {/* Jadwal Tausiyah Details (If Exists) */}
                      {assignment && isScheduled && (
                        <div className="mt-3 p-3 bg-m3-primaryContainer/40 rounded-xl border border-m3-primary/25 text-xs text-m3-onSurface flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-m3-primary" />
                            <strong>{formatIndonesianDateWithDay(assignment.scheduledDate)}</strong>
                            <span>({assignment.scheduledSession})</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-m3-error" />
                            <span>{assignment.location}</span>
                          </div>
                          {assignment.topic && (
                            <div className="flex items-center gap-1.5 font-semibold truncate">
                              <BookOpen className="w-3.5 h-3.5 text-m3-secondary shrink-0" />
                              <span className="truncate">&ldquo;{assignment.topic}&rdquo;</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Status Sudah Maju / Reminder Mati */}
                      {isCompleted && (
                        <div className="mt-2.5 p-2.5 bg-m3-secondaryContainer/45 rounded-xl border border-m3-secondary/30 text-xs text-m3-onSurface flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-m3-secondary shrink-0" />
                            <span>
                              Santri <strong>sudah maju tausiyah</strong> &amp; pengingat keterlambatan telah <strong>dinonaktifkan oleh Admin</strong>
                              {assignment?.completedAt ? ` (${formatIndonesianDate(getWIBDateString(assignment.completedAt))})` : ""}.
                            </span>
                          </div>
                          {assignment?.notes && (
                            <span className="text-xs text-m3-onSurfaceVariant italic">
                              Catatan: &ldquo;{assignment.notes}&rdquo;
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex items-center gap-2 self-end lg:self-center shrink-0 flex-wrap">
                    {/* Status Badge */}
                    {isCompleted ? (
                      <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sudah Maju (Reminder Mati)</span>
                      </span>
                    ) : isScheduled ? (
                      <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Terjadwal</span>
                      </span>
                    ) : (
                      <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-m3-errorContainer text-m3-onErrorContainer flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5" />
                        <span>Reminder Aktif</span>
                      </span>
                    )}

                    {/* Tombol Utama: Matikan / Aktifkan Kembali Reminder */}
                    {isCompleted ? (
                      <button
                        type="button"
                        onClick={() => handleEnableReminder(studentStatus)}
                        title="Klik untuk mengaktifkan kembali reminder keterlambatan untuk santri ini"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-m3-tertiaryContainer hover:bg-m3-tertiaryContainer/80 text-m3-onTertiaryContainer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Aktifkan Lagi</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenReminderModal(studentStatus)}
                        title="Matikan pengingat terlambat bagi santri yang sudah maju tausiyah"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary"
                      >
                        <BellOff className="w-3.5 h-3.5" />
                        <span>Matikan Reminder (Sudah Maju)</span>
                      </button>
                    )}

                    {/* Tombol Salin Pesan Pengingat WA */}
                    <button
                      type="button"
                      onClick={() => handleCopyWAMessage(studentStatus)}
                      title="Salin Draf Pesan Pengingat WhatsApp"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline"
                    >
                      <CopyMorph
                        copied={copiedId === studentStatus.studentId}
                        label="Salin WA"
                        copiedLabel="Tersalin"
                        copiedLabelClassName="text-m3-secondary"
                      />
                    </button>

                    {/* Tombol Hubungi ke WhatsApp */}
                    <button
                      type="button"
                      onClick={() => handleSendWA(studentStatus)}
                      title={studentStatus.phone ? `Kirim WhatsApp ke ${studentStatus.phone}` : "Hubungi santri via WhatsApp (Klik untuk isi nomor)"}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-m3-secondary" />
                      <span>Chat WA</span>
                    </button>

                    {/* Tombol Buat / Edit Jadwal */}
                    <button
                      type="button"
                      onClick={() => handleOpenScheduleModal(studentStatus)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isScheduled
                          ? "bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline"
                          : "bg-m3-errorContainer hover:bg-m3-errorContainer/80 text-m3-onErrorContainer"
                      }`}
                    >
                      {isScheduled ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{isScheduled ? "Edit Jadwal" : "Jadwalkan"}</span>
                    </button>

                    {/* Tombol Hapus */}
                    {assignment && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAssignment(assignment)}
                        aria-label="Hapus Penugasan"
                        title="Hapus Penugasan"
                        className="p-2 rounded-xl bg-m3-surfaceLow hover:bg-m3-errorContainer text-m3-onSurfaceVariant hover:text-m3-onErrorContainer border border-m3-outline transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 5. SEKUNDER: SANTRI DALAM PENGAWASAN (1 - 2X TERLAMBAT)                   */}
      {/* ========================================================================= */}
      <div className="bg-m3-surface p-5 sm:p-6 rounded-2xl border border-m3-outline space-y-4">
        <div className="flex items-center justify-between border-b border-m3-outline pb-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-m3-tertiary shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-m3-onSurface tabular-nums">
                Santri SMA dalam Pemantauan ({filteredWarning.length} Santri)
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant">
                Santri yang telah terlambat 1x atau 2x pekan ini (Sisa kuota: 1-0 kali sebelum terkena tugas tausiyah)
              </p>
            </div>
          </div>
        </div>

        {filteredWarning.length === 0 ? (
          <p className="text-xs text-m3-onSurfaceVariant italic text-center py-3">
            Tidak ada santri dalam status pengawasan 1-2x keterlambatan.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredWarning.map((item: SMALateDisciplineStatus) => (
              <div
                key={item.studentId}
                className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-start justify-between gap-2"
              >
                <div>
                  <h5 className="font-semibold text-m3-onSurface text-xs">
                    {item.studentName}
                  </h5>
                  <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                    {item.className}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {item.lateDates.map((d) => (
                      <span
                        key={d}
                        className="text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer px-1.5 py-0.5 rounded"
                      >
                        {formatIndonesianDateWithDay(d)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-semibold shrink-0 tabular-nums ${
                      item.lateCount === 2
                        ? "bg-m3-errorContainer text-m3-onErrorContainer"
                        : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                    }`}
                  >
                    {item.lateCount}x Terlambat
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyWAMessage(item)}
                      aria-label="Salin Pesan Peringatan Keterlambatan"
                      title="Salin Pesan Peringatan Keterlambatan"
                      className="p-1.5 rounded-lg bg-m3-surface hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline transition-colors cursor-pointer"
                    >
                      {copiedId === item.studentId ? (
                        <Check className="w-3.5 h-3.5 text-m3-secondary" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendWA(item)}
                      aria-label="Hubungi Santri via WhatsApp"
                      title="Hubungi Santri via WhatsApp"
                      className="p-1.5 rounded-lg bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 6. MODAL FORM PENJADWALAN TAUSIYAH                                       */}
      {/* ========================================================================= */}
      {isModalOpen && selectedStudentStatus && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tausiyah-schedule-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-m3-surface w-full max-w-xl rounded-2xl border border-m3-outline shadow-m3-3 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-m3-outline bg-m3-surfaceLow flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="tausiyah-schedule-modal-title" className="text-base font-bold text-m3-onSurface">
                    Penjadwalan Tausiyah Masjid
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    {selectedStudentStatus.studentName} &bull; {selectedStudentStatus.className}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Tutup modal penjadwalan"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outline/25 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveSchedule} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Info Pelanggaran */}
              <div className="p-3.5 bg-m3-errorContainer/50 rounded-xl border border-m3-error/30 text-xs text-m3-onSurface flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-m3-error shrink-0 mt-0.5" />
                <div>
                  <strong className="text-m3-error">Konsekuensi Kedisiplinan Mingguan:</strong>
                  <p className="mt-0.5 text-m3-onSurfaceVariant">
                    Santri tercatat terlambat sebanyak <strong className="text-m3-onSurface">{selectedStudentStatus.lateCount} kali</strong> pada pekan {selectedStudentStatus.weekLabel} ({selectedStudentStatus.lateDates.join(", ")}).
                  </p>
                </div>
              </div>

              {/* Tanggal Pelaksanaan & Sesi Waktu */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                    Tanggal Pelaksanaan Tausiyah:
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.scheduledDate}
                    onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                    Sesi Waktu:
                  </label>
                  <select
                    value={formData.scheduledSession}
                    onChange={(e) => setFormData({ ...formData, scheduledSession: e.target.value })}
                    className="w-full px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
                  >
                    {TAUSIYAH_SESSIONS.map((sess) => (
                      <option key={sess} value={sess}>
                        {sess}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Lokasi */}
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Lokasi Pelaksanaan:
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                </div>
              </div>

              {/* Tema / Judul Tausiyah */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-m3-onSurface">
                    Tema / Judul Materi Tausiyah (Opsional):
                  </label>
                  <span className="text-xs text-m3-onSurfaceVariant">Default kosong (santri dapat menentukan sendiri)</span>
                </div>
                <input
                  type="text"
                  placeholder="Opsional (kosongkan jika santri menentukan tema sendiri)"
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  className="w-full px-3 py-2 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
                />

                {/* Quick select topics */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {RECOMMENDED_TAUSIYAH_TOPICS.slice(0, 4).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFormData({ ...formData, topic: t })}
                      className="text-xs font-medium bg-m3-surfaceLow hover:bg-m3-primaryContainer text-m3-onSurfaceVariant hover:text-m3-onPrimaryContainer px-2.5 py-1 rounded-lg border border-m3-outline transition-colors cursor-pointer text-left"
                    >
                      &ldquo;{t}&rdquo;
                    </button>
                  ))}
                  {formData.topic && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, topic: "" })}
                      className="text-xs font-semibold text-m3-error hover:underline px-2 py-1 cursor-pointer"
                    >
                      Kosongkan Tema
                    </button>
                  )}
                </div>
              </div>

              {/* Catatan untuk Santri */}
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Catatan / Instruksi Khusus untuk Santri (Opsional):
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Contoh: Harap menyiapkan ringkasan dalil tertulis 1 lembar dan berkumpul 15 menit sebelum sholat..."
                  className="w-full px-3 py-2 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              {/* Modal Footer */}
              <div className="pt-3 border-t border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyWAMessage(selectedStudentStatus)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-m3-onSurface bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline rounded-xl transition-colors cursor-pointer"
                  >
                    <CopyMorph
                      copied={copiedId === selectedStudentStatus.studentId}
                      label="Salin Pesan WA"
                      copiedLabel="Tersalin"
                      copiedLabelClassName="text-m3-secondary"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendWA(selectedStudentStatus)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-m3-onSecondary bg-m3-secondary hover:bg-m3-secondary/90 rounded-xl transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Hubungi WA</span>
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {modalLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Simpan &amp; Terbitkan Jadwal</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. MODAL MATIKAN REMINDER (SANTRI SUDAH MAJU TAUSIYAH)                    */}
      {/* ========================================================================= */}
      {isReminderModalOpen && reminderModalStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tausiyah-reminder-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface w-full max-w-lg rounded-2xl border border-m3-outline shadow-m3-3 overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-m3-outline pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                  <BellOff className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="tausiyah-reminder-modal-title" className="text-base font-bold text-m3-onSurface">
                    Matikan Reminder Keterlambatan
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Konfirmasi santri telah maju tausiyah di Masjid
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal konfirmasi"
                onClick={() => setIsReminderModalOpen(false)}
                className="p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outline/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-m3-secondaryContainer/45 rounded-xl border border-m3-secondary/30 text-xs text-m3-onSurface space-y-1">
              <p className="font-semibold">
                Santri: {reminderModalStudent.studentName} ({reminderModalStudent.className})
              </p>
              <p className="text-xs text-m3-onSurfaceVariant">
                Total Keterlambatan: <strong className="text-m3-onSurface">{reminderModalStudent.lateCount}x</strong> pada pekan {reminderModalStudent.weekLabel}.
              </p>
              <p className="text-xs text-m3-onSurfaceVariant">
                Setelah dimatikan, banner peringatan di portal santri dan dashboard admin akan dinonaktifkan serta berubah menjadi status <em>&ldquo;Tugas Tuntas&rdquo;</em>.
              </p>
            </div>

            <form onSubmit={handleConfirmDisableReminder} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Tanggal Santri Maju / Ditunaikan:
                </label>
                <input
                  type="date"
                  required
                  value={reminderCompletedDate}
                  onChange={(e) => setReminderCompletedDate(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-secondary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Catatan Admin (Opsional):
                </label>
                <input
                  type="text"
                  value={reminderNotes}
                  onChange={(e) => setReminderNotes(e.target.value)}
                  placeholder="Contoh: Sudah maju kultum subuh di Masjid Baitul Muhsinin dengan baik."
                  className="w-full px-3 py-2 text-base sm:text-xs font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-secondary"
                />
              </div>

              <div className="pt-2 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsReminderModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reminderSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {reminderSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <BellOff className="w-3.5 h-3.5" />}
                  <span>Matikan Reminder Sekarang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. MODAL INPUT NO WHATSAPP SANTRI                                         */}
      {/* ========================================================================= */}
      {editingPhoneStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tausiyah-phone-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface w-full max-w-md rounded-2xl border border-m3-outline shadow-m3-3 overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-m3-outline pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="tausiyah-phone-modal-title" className="text-base font-bold text-m3-onSurface">
                    Nomor WhatsApp Santri
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    {editingPhoneStudent.studentName} ({editingPhoneStudent.className})
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal nomor WhatsApp"
                onClick={() => setEditingPhoneStudent(null)}
                className="p-2 rounded-xl text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-outline/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-m3-onSurfaceVariant">
              <p>
                Nomor WhatsApp untuk <strong className="text-m3-onSurface">{editingPhoneStudent.studentName}</strong> belum tersimpan di sistem.
                Silakan masukkan nomor telepon santri untuk menyimpan ke profil dan langsung membuka obrolan WhatsApp:
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                Nomor WhatsApp (Contoh: 08123456789 atau 628123456789):
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  autoFocus
                  placeholder="08xxxxxxxxxx"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-base sm:text-sm font-medium bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface focus:outline-none focus:ring-2 focus:ring-m3-secondary"
                />
              </div>
              <p className="mt-1 text-xs text-m3-onSurfaceVariant">
                Catatan: Teks draf tausiyah sudah tersalin di clipboard Antum.
              </p>
            </div>

            <div className="pt-2 border-t border-m3-outline flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPhoneStudent(null)}
                className="px-4 py-2 text-xs font-semibold text-m3-onSurfaceVariant hover:text-m3-onSurface transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingPhone || !phoneInput.trim()}
                onClick={handleSaveStudentPhone}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
              >
                {savingPhone ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />}
                <span>Simpan &amp; Buka WA</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
