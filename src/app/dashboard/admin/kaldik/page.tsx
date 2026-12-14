"use client";

import React, { useState, useEffect, useMemo } from "react";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  writeBatch,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { KaldikEvent } from "@/types";
import YearlyCalendar from "@/components/YearlyCalendar";
import { KaldikEventModal } from "@/components/kaldik/KaldikEventModal";
import { KaldikAgendaTable } from "@/components/kaldik/KaldikAgendaTable";
import { getWIBDateString } from "@/lib/utils/date";
import { invalidateAllCachesAction } from "@/app/actions/cached-data-actions";
import { KaldikYearlyMatrix } from "@/components/kaldik/KaldikYearlyMatrix";
import {
  Calendar,
  Plus,
  Printer,
  Download,
  Grid,
  CalendarDays,
  ListFilter,
  CheckCircle2,
  Layers,
  BookOpen,
  SunMedium,
} from "lucide-react";

// Default template kaldik 2026/2027
const TEMPLATE_EVENTS_2026_2027: Omit<KaldikEvent, "id">[] = [
  {
    title: "Matsama & Orientasi Siswa Baru",
    startDate: "2026-07-13",
    endDate: "2026-07-16",
    type: "kegiatan",
    targetLevel: "Semua",
    pic: "Ustadz Abdullah",
    location: "Aula Utama Ma'had",
    isTentative: false,
    notes: "Pengenalan lingkungan ma'had, adab tholabul 'ilmi, dan pembagian halaqah.",
    timestamp: Date.now(),
  },
  {
    title: "Awal KBM Semester Ganjil TA 2026/2027",
    startDate: "2026-07-20",
    endDate: "2026-07-20",
    type: "kegiatan",
    targetLevel: "Semua",
    pic: "Waka Kurikulum",
    location: "Ruang Kelas MTI & SMA",
    isTentative: false,
    notes: "Hari pertama KBM efektif seluruh tingkatan.",
    timestamp: Date.now(),
  },
  {
    title: "Penilaian Tengah Semester (PTS) Ganjil",
    startDate: "2026-09-21",
    endDate: "2026-09-26",
    type: "ujian",
    targetLevel: "Semua",
    pic: "Panitia Ujian",
    location: "Ruang Kelas",
    isTentative: false,
    notes: "Ujian Tulis & Syafahi materi kurikulum diniyah dan umum.",
    timestamp: Date.now(),
  },
  {
    title: "Penilaian Akhir Semester (PAS) Ganjil",
    startDate: "2026-11-30",
    endDate: "2026-12-10",
    type: "ujian",
    targetLevel: "Semua",
    pic: "Panitia Ujian",
    location: "Ruang Kelas",
    isTentative: false,
    notes: "Evaluasi kumulatif semester ganjil seluruh mata pelajaran.",
    timestamp: Date.now(),
  },
  {
    title: "Pembagian Rapot Semester Ganjil",
    startDate: "2026-12-19",
    endDate: "2026-12-19",
    type: "kegiatan",
    targetLevel: "Semua",
    pic: "Wali Kelas & Musyrif",
    location: "Masjid Ma'had",
    isTentative: false,
    notes: "Pertemuan wali murid dan penyerahan laporan capaian siswa.",
    timestamp: Date.now(),
  },
  {
    title: "Libur Akhir Semester Ganjil",
    startDate: "2026-12-21",
    endDate: "2027-01-03",
    type: "libur",
    targetLevel: "Semua",
    pic: "Kesiswaan",
    location: "-",
    isTentative: false,
    notes: "Siswa kembali ke ma'had maksimal Ahad, 3 Januari 2027 pukul 17.00 WIB.",
    timestamp: Date.now(),
  },
  {
    title: "Awal KBM Semester Genap TA 2026/2027",
    startDate: "2027-01-04",
    endDate: "2027-01-04",
    type: "kegiatan",
    targetLevel: "Semua",
    pic: "Waka Kurikulum",
    location: "Ruang Kelas",
    isTentative: false,
    notes: "KBM efektif perdana semester genap.",
    timestamp: Date.now(),
  },
  {
    title: "Dauroh Ilmiah & Pesantren Kilat Ramadhan",
    startDate: "2027-03-01",
    endDate: "2027-03-12",
    type: "kegiatan",
    targetLevel: "Semua",
    pic: "Ustadz Bintang Wira",
    location: "Masjid Utama",
    isTentative: false,
    notes: "Kajian intensif matan kitab aqidah, tajwid, dan nahwu.",
    timestamp: Date.now(),
  },
  {
    title: "Libur Hari Raya Idul Fitri 1448 H",
    startDate: "2027-03-15",
    endDate: "2027-03-28",
    type: "libur",
    targetLevel: "Semua",
    pic: "Kesiswaan",
    location: "-",
    isTentative: false,
    notes: "Cuti bersama Idul Fitri siswa dan asatidzah.",
    timestamp: Date.now(),
  },
  {
    title: "Penilaian Akhir Tahun (PAT) & Ujian Kenaikan Kelas",
    startDate: "2027-05-24",
    endDate: "2027-06-05",
    type: "ujian",
    targetLevel: "Semua",
    pic: "Panitia Ujian",
    location: "Ruang Kelas",
    isTentative: false,
    notes: "Ujian penentu kenaikan jenjang dan kelulusan siswa akhir.",
    timestamp: Date.now(),
  },
  {
    title: "Haflah Kelulusan & Wisuda Siswa",
    startDate: "2027-06-19",
    endDate: "2027-06-19",
    type: "kegiatan",
    targetLevel: "Semua",
    pic: "Pimpinan Ma'had",
    location: "Gedung Serbaguna",
    isTentative: false,
    notes: "Prosesi wisuda alumni dan pelepasan siswa pengabdian.",
    timestamp: Date.now(),
  },
  {
    title: "Libur Kenaikan Kelas & Libur Panjang Akhir Tahun",
    startDate: "2027-06-21",
    endDate: "2027-07-11",
    type: "libur",
    targetLevel: "Semua",
    pic: "Kesiswaan",
    location: "-",
    isTentative: false,
    notes: "Libur panjang akhir tahun ajaran 2026/2027.",
    timestamp: Date.now(),
  },
];

export default function AdminKaldikPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<KaldikEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // View switch: "month" | "year" | "table"
  const [viewMode, setViewMode] = useState<"month" | "year" | "table">("month");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<KaldikEvent | null>(null);

  // Selected date from yearly matrix to jump to month view
  const [activeDateForMonth, setActiveDateForMonth] = useState<Date>(new Date());

  // Notification / Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchEvents = async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      const q = query(collection(db, "kaldik"), orderBy("startDate", "asc"));
      const querySnapshot = await getDocs(q);
      const data: KaldikEvent[] = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as KaldikEvent);
      });
      setEvents(data);
    } catch (error) {
      console.error("Error fetching kaldik:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // CRUD Actions
  const handleOpenAddModal = (presetDate?: string) => {
    setEditingEvent(presetDate ? ({ startDate: presetDate, endDate: presetDate } as any) : null);
    setIsModalOpen(true);
  };

  const handleEdit = (ev: KaldikEvent) => {
    setEditingEvent(ev);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus agenda akademik ini?")) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "kaldik", id));
      setEvents((prev) => prev.filter((e) => e.id !== id));
      invalidateAllCachesAction().catch(() => undefined);
      showToast("Agenda berhasil dihapus.");
    } catch (error) {
      console.error("Error deleting:", error);
      alert("Gagal menghapus agenda");
    }
  };

  const handleSaveEvent = async (
    eventData: Omit<KaldikEvent, "id">,
    editingId?: string | null
  ) => {
    const db = getDb();
    if (!db) return;

    if (editingId) {
      await updateDoc(doc(db, "kaldik", editingId), eventData);
      showToast("Agenda berhasil diperbarui.");
    } else {
      await addDoc(collection(db, "kaldik"), eventData);
      showToast("Agenda baru berhasil diterbitkan.");
    }
    invalidateAllCachesAction().catch(() => undefined);
    await fetchEvents();
  };

  // Seed Template 2026/2027
  const handleSeedTemplate = async () => {
    const isConfirmed = confirm(
      "Apakah Anda ingin memuat Template Kalender Akademik Resmi Sahil TA 2026/2027?\nAgenda standar akan ditambahkan ke sistem."
    );
    if (!isConfirmed) return;

    const db = getDb();
    if (!db) return;

    try {
      const batch = writeBatch(db);
      const kaldikCol = collection(db, "kaldik");

      TEMPLATE_EVENTS_2026_2027.forEach((item) => {
        const newDocRef = doc(kaldikCol);
        batch.set(newDocRef, item);
      });

      await batch.commit();
      invalidateAllCachesAction().catch(() => undefined);
      await fetchEvents();
      showToast("Template Kalender Akademik 2026/2027 berhasil dimuat!");
    } catch (err) {
      console.error(err);
      alert("Gagal memuat template kaldik");
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (events.length === 0) {
      alert("Belum ada agenda untuk diekspor.");
      return;
    }

    const headers = ["Nama Kegiatan", "Kategori", "Tgl Mulai", "Tgl Selesai", "Target Jenjang", "PIC", "Lokasi", "Tentatif", "Catatan"];
    const rows = events.map((e) => [
      `"${e.title.replace(/"/g, '""')}"`,
      `"${e.type}"`,
      `"${e.startDate}"`,
      `"${e.endDate || e.startDate}"`,
      `"${e.targetLevel || "Semua"}"`,
      `"${(e.pic || "").replace(/"/g, '""')}"`,
      `"${(e.location || "").replace(/"/g, '""')}"`,
      `"${e.isTentative ? "Ya" : "Tidak"}"`,
      `"${(e.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `kaldik_sahil_${new Date().getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Kalender
  const handlePrint = () => {
    window.print();
  };

  // KPI Calculations
  const stats = useMemo(() => {
    const todayStr = getWIBDateString();
    let totalHolidaysDays = 0;
    let totalExamsCount = 0;
    let upcomingEvent: KaldikEvent | null = null;
    let minDaysDiff = Infinity;

    events.forEach((e) => {
      // Holidays day calculation
      if (e.type === "libur") {
        const s = new Date(e.startDate).getTime();
        const end = new Date(e.endDate || e.startDate).getTime();
        if (!isNaN(s) && !isNaN(end) && end >= s) {
          const days = Math.round((end - s) / (1000 * 60 * 60 * 24)) + 1;
          totalHolidaysDays += days;
        } else {
          totalHolidaysDays += 1;
        }
      }

      // Exam count
      if (e.type === "ujian") {
        totalExamsCount++;
      }

      // Next upcoming event
      if (e.startDate >= todayStr) {
        const diff = new Date(e.startDate).getTime() - new Date(todayStr).getTime();
        if (diff >= 0 && diff < minDaysDiff) {
          minDaysDiff = diff;
          upcomingEvent = e;
        }
      }
    });

    const daysRemainingToNext =
      minDaysDiff !== Infinity ? Math.round(minDaysDiff / (1000 * 60 * 60 * 24)) : null;

    return {
      totalEvents: events.length,
      totalHolidaysDays,
      totalExamsCount,
      upcomingEvent,
      daysRemainingToNext,
    };
  }, [events]);

  if (!user || user.role !== "admin") {
    return <div className="p-6 text-m3-error font-semibold">Akses khusus Administrator.</div>;
  }

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[300] bg-mti-navy text-white px-4 py-2.5 rounded-xl shadow-m3-2 border border-white/15 flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-[#70DB98]" strokeWidth={1.5} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER UTAMA */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-m3-surface rounded-2xl p-5 sm:p-6 shadow-m3-1 border border-m3-outline">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-9 h-9 rounded-xl bg-mti-navy text-white flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-m3-onSurface">
              Kalender akademik
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
              TA 2026/2027
            </span>
          </div>
          <p className="text-xs text-m3-onSurfaceVariant mt-1">
            Jadwal KBM, pekan ujian, libur resmi, dan agenda ma&apos;had.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {events.length === 0 && (
            <button
              type="button"
              onClick={handleSeedTemplate}
              className="h-9 px-3.5 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Muat template 2026/2027</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCSV}
            title="Ekspor jadwal ke CSV/Excel"
            className="h-9 px-3.5 bg-m3-surfaceLow hover:bg-m3-outline/25 border border-m3-outline text-m3-onSurface text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-m3-onSurfaceVariant" strokeWidth={1.5} />
            <span className="hidden sm:inline">Ekspor CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            title="Cetak kalender akademik"
            className="h-9 px-3.5 bg-m3-surfaceLow hover:bg-m3-outline/25 border border-m3-outline text-m3-onSurface text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-m3-onSurfaceVariant" strokeWidth={1.5} />
            <span className="hidden sm:inline">Cetak</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>Tambah agenda</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Total agenda terjadwal
            </span>
            <h3 className="text-2xl font-semibold text-m3-onSurface mt-1 tabular-nums">
              {stats.totalEvents} <span className="text-xs font-normal text-m3-onSurfaceVariant">kegiatan</span>
            </h3>
            <span className="text-xs font-medium text-m3-primary mt-1 block tabular-nums">
              Tahun ajaran 2026/2027
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Total hari libur
            </span>
            <h3 className="text-2xl font-semibold text-m3-error mt-1 tabular-nums">
              {stats.totalHolidaysDays} <span className="text-xs font-normal text-m3-onSurfaceVariant">hari</span>
            </h3>
            <span className="text-xs text-m3-onSurfaceVariant mt-1 block">
              Libur semester &amp; hari raya
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer flex items-center justify-center shrink-0">
            <SunMedium className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Agenda ujian &amp; evaluasi
            </span>
            <h3 className="text-2xl font-semibold text-m3-tertiary mt-1 tabular-nums">
              {stats.totalExamsCount} <span className="text-xs font-normal text-m3-onSurfaceVariant">sesi</span>
            </h3>
            <span className="text-xs font-medium text-m3-tertiary mt-1 block">
              PTS, PAS &amp; ujian kenaikan
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-m3-onSurfaceVariant block">
              Agenda terdekat
            </span>
            {stats.daysRemainingToNext !== null && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
                {stats.daysRemainingToNext === 0
                  ? "Hari ini"
                  : `${stats.daysRemainingToNext} hari lagi`}
              </span>
            )}
          </div>
          {stats.upcomingEvent ? (
            <div className="mt-1">
              <h4 className="text-sm font-semibold text-m3-onSurface line-clamp-1">
                {(stats.upcomingEvent as KaldikEvent).title}
              </h4>
              <p className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                {(stats.upcomingEvent as KaldikEvent).startDate}
              </p>
            </div>
          ) : (
            <p className="text-xs text-m3-onSurfaceVariant mt-1">Tidak ada agenda mendatang</p>
          )}
        </div>
      </div>

      {/* VIEW SWITCHER */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-m3-surface p-3 rounded-2xl border border-m3-outline shadow-m3-1">
        <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outline">
          <button
            type="button"
            onClick={() => setViewMode("month")}
            className={`h-8 px-3.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              viewMode === "month"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Tampilan bulan</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("year")}
            className={`h-8 px-3.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              viewMode === "year"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <Grid className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Ikhtisar 12 bulan</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`h-8 px-3.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              viewMode === "table"
                ? "bg-mti-navy text-white"
                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Tabel agenda</span>
          </button>
        </div>

        <div className="text-xs text-m3-onSurfaceVariant font-medium pr-2 hidden sm:block">
          Mode: <span className="text-m3-onSurface font-semibold">{viewMode === "month" ? "Grid bulanan" : viewMode === "year" ? "Matriks 12 bulan" : "Tabel & timeline"}</span>
        </div>
      </div>

      {/* MAIN VIEW CONTENT */}
      <div className="w-full">
        {loading ? (
          <div className="py-20 text-center text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline">
            <div className="w-8 h-8 border-2 border-m3-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-xs font-medium text-m3-onSurface">Memuat kalender akademik...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="py-16 text-center bg-m3-surface rounded-2xl border border-dashed border-m3-outline p-8">
            <Calendar className="w-10 h-10 text-m3-onSurfaceVariant mx-auto mb-3 opacity-60" strokeWidth={1.5} />
            <h3 className="text-base font-semibold text-m3-onSurface">Belum ada agenda akademik</h3>
            <p className="text-xs text-m3-onSurfaceVariant max-w-md mx-auto mt-1">
              Jadwal KBM, ujian, dan hari libur belum tersimpan di sistem. Muat template standar atau tambahkan agenda baru secara manual.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleSeedTemplate}
                className="h-9 px-4 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer text-xs font-medium rounded-xl cursor-pointer"
              >
                Muat template kaldik 2026/2027
              </button>
              <button
                type="button"
                onClick={() => handleOpenAddModal()}
                className="h-9 px-4 bg-mti-navy hover:opacity-95 text-white text-xs font-medium rounded-xl cursor-pointer"
              >
                Tambah agenda manual
              </button>
            </div>
          </div>
        ) : (
          <div>
            {viewMode === "month" && (
              <YearlyCalendar
                events={events}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onAddNewEventOnDate={(dateStr) => handleOpenAddModal(dateStr)}
                initialDate={activeDateForMonth}
              />
            )}

            {viewMode === "year" && (
              <KaldikYearlyMatrix
                events={events}
                onSelectDate={(date) => {
                  setActiveDateForMonth(date);
                  setViewMode("month");
                }}
                onSelectMonth={(year, month) => {
                  setActiveDateForMonth(new Date(year, month, 1));
                  setViewMode("month");
                }}
              />
            )}

            {viewMode === "table" && (
              <KaldikAgendaTable
                events={events}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          </div>
        )}
      </div>

      {/* MODAL FORM TAMBAH / EDIT AGENDA */}
      <KaldikEventModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        initialEvent={editingEvent}
      />

    </div>
  );
}
