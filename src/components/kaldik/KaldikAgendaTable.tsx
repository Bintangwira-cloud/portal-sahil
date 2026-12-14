"use client";

import React, { useState, useMemo } from "react";
import { KaldikEvent } from "@/types";
import { getWIBDateString } from "@/lib/utils/date";
import { isKaldikEventJournalExempt } from "@/lib/utils/kaldik";
import {
  Search,
  Filter,
  Calendar,
  Tag,
  Clock,
  MapPin,
  User,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ArrowUpDown,
} from "lucide-react";

interface KaldikAgendaTableProps {
  events: KaldikEvent[];
  onEdit: (event: KaldikEvent) => void;
  onDelete: (id: string) => void;
}

const TYPE_BADGES: Record<string, { label: string; bg: string; text: string; dot: string }> = {
  kegiatan: { label: "Kegiatan Ma'had", bg: "bg-m3-primaryContainer", text: "text-m3-onPrimaryContainer", dot: "bg-m3-primary" },
  ujian: { label: "Ujian / Asesmen", bg: "bg-m3-tertiaryContainer", text: "text-m3-onTertiaryContainer", dot: "bg-m3-tertiary" },
  libur: { label: "Hari Libur / Cuti", bg: "bg-m3-errorContainer", text: "text-m3-onErrorContainer", dot: "bg-m3-error" },
  lainnya: { label: "Lainnya / Khusus", bg: "bg-m3-surfaceLow border border-m3-outline", text: "text-m3-onSurface", dot: "bg-m3-onSurfaceVariant" },
};

export function KaldikAgendaTable({ events, onEdit, onDelete }: KaldikAgendaTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const todayStr = getWIBDateString();

  // Helper untuk status event
  const getEventStatus = (start: string, end?: string) => {
    const endFormatted = end || start;
    if (todayStr > endFormatted) return "past";
    if (todayStr >= start && todayStr <= endFormatted) return "ongoing";
    return "upcoming";
  };

  // Filtered & Sorted events
  const filteredEvents = useMemo(() => {
    return events
      .filter((ev) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = ev.title.toLowerCase().includes(q);
          const matchNotes = (ev.notes || "").toLowerCase().includes(q);
          const matchPic = (ev.pic || "").toLowerCase().includes(q);
          const matchLoc = (ev.location || "").toLowerCase().includes(q);
          if (!matchTitle && !matchNotes && !matchPic && !matchLoc) return false;
        }

        // Type filter
        if (selectedType !== "all" && ev.type !== selectedType) return false;

        // Level filter
        if (selectedLevel !== "all" && ev.targetLevel && ev.targetLevel !== selectedLevel && ev.targetLevel !== "Semua") {
          return false;
        }

        // Status filter
        if (selectedStatus !== "all") {
          const st = getEventStatus(ev.startDate, ev.endDate);
          if (st !== selectedStatus) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(a.startDate).getTime();
        const dateB = new Date(b.startDate).getTime();
        return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
      });
  }, [events, searchQuery, selectedType, selectedLevel, selectedStatus, sortOrder, todayStr]);

  // Format tanggal Indonesia
  const formatDateIndo = (dateStr: string) => {
    if (!dateStr) return "-";
    const [y, m, d] = dateStr.split("-");
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    return `${d} ${months[parseInt(m) - 1]} ${y}`;
  };

  return (
    <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 shadow-m3-1 border border-m3-outline flex flex-col space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama agenda, ustadz pengampu, atau lokasi..."
            className="w-full h-10 pl-10 pr-4 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface focus:border-m3-primary outline-none placeholder:text-m3-onSurfaceVariant"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
          >
            <option value="all">Semua kategori</option>
            <option value="kegiatan">Kegiatan Ma&apos;had</option>
            <option value="ujian">Ujian / asesmen</option>
            <option value="libur">Hari libur / cuti</option>
            <option value="lainnya">Lainnya</option>
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
          >
            <option value="all">Semua jenjang</option>
            <option value="SMA">SMA Sahil</option>
            <option value="MTI">MTI</option>
            <option value="Marwah">Marwah</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="h-10 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
          >
            <option value="all">Semua status</option>
            <option value="upcoming">Akan datang</option>
            <option value="ongoing">Sedang berlangsung</option>
            <option value="past">Telah selesai</option>
          </select>

          <button
            type="button"
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            title="Ganti urutan tanggal"
            className="h-10 px-3 bg-m3-surfaceLow hover:bg-m3-outline/25 border border-m3-outline rounded-xl text-xs font-medium text-m3-onSurface flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">{sortOrder === "asc" ? "Terdekat" : "Terlama"}</span>
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto rounded-xl border border-m3-outline">
        <table className="w-full text-left text-xs">
          <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold text-xs border-b border-m3-outline">
            <tr>
              <th className="px-4 py-3.5">Nama kegiatan &amp; catatan</th>
              <th className="px-3 py-3.5">Kategori</th>
              <th className="px-3 py-3.5">Target &amp; PIC</th>
              <th className="px-3 py-3.5">Rentang tanggal</th>
              <th className="px-3 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-m3-outline/60">
            {filteredEvents.length > 0 ? (
              filteredEvents.map((ev) => {
                const conf = TYPE_BADGES[ev.type] || TYPE_BADGES.kegiatan;
                const status = getEventStatus(ev.startDate, ev.endDate);
                const isMultiDay = ev.startDate !== (ev.endDate || ev.startDate);

                return (
                  <tr key={ev.id} className="hover:bg-m3-surfaceLow">
                    <td className="px-4 py-3.5 min-w-[220px]">
                      <div className="flex items-start gap-2.5">
                        <div className={`w-2.5 h-2.5 rounded-full ${conf.dot} mt-1.5 shrink-0`}></div>
                        <div>
                          <span className="font-semibold text-m3-onSurface text-sm block">
                            {ev.title}
                          </span>
                          {ev.notes && (
                            <p className="text-xs text-m3-onSurfaceVariant line-clamp-1 mt-0.5">
                              {ev.notes}
                            </p>
                          )}
                          {ev.location && (
                            <span className="inline-flex items-center gap-1 text-xs text-m3-onSurfaceVariant mt-1">
                              <MapPin className="w-3 h-3" strokeWidth={1.5} /> {ev.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 shrink-0 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${conf.bg} ${conf.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${conf.dot}`}></span>
                          {conf.label}
                        </span>
                        {ev.type !== "libur" && ev.type !== "ujian" && isKaldikEventJournalExempt(ev) && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                            Tanpa Jurnal
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <span className="font-medium text-m3-onSurface text-xs block">
                          {ev.targetLevel || "Semua jenjang"}
                        </span>
                        {ev.pic && (
                          <span className="text-xs text-m3-onSurfaceVariant flex items-center gap-1">
                            <User className="w-3 h-3" strokeWidth={1.5} /> {ev.pic}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap tabular-nums">
                      <div className="space-y-0.5">
                        <span className="font-medium text-m3-onSurface text-xs flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                          {formatDateIndo(ev.startDate)}
                        </span>
                        {isMultiDay && ev.endDate && (
                          <span className="text-xs text-m3-onSurfaceVariant block pl-5">
                            s.d. {formatDateIndo(ev.endDate)}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {ev.isTentative ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                          Tentatif
                        </span>
                      ) : status === "ongoing" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                          <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary"></span> Berlangsung
                        </span>
                      ) : status === "upcoming" ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-surfaceLow border border-m3-outline text-m3-onSurface">
                          Mendatang
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant">
                          Selesai
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(ev)}
                          aria-label={`Edit ${ev.title}`}
                          title="Edit jadwal"
                          className="p-2 text-m3-onSurfaceVariant hover:text-m3-primary hover:bg-m3-primaryContainer/50 rounded-lg cursor-pointer"
                        >
                          <Edit className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => ev.id && onDelete(ev.id)}
                          aria-label={`Hapus ${ev.title}`}
                          title="Hapus jadwal"
                          className="p-2 text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="text-center py-10 text-m3-onSurfaceVariant">
                  <AlertCircle className="w-7 h-7 mx-auto mb-2 opacity-50" strokeWidth={1.5} />
                  <p className="text-xs font-semibold text-m3-onSurface">Tidak ada agenda yang cocok dengan filter.</p>
                  <p className="text-xs text-m3-onSurfaceVariant mt-0.5">Ubah kata kunci pencarian atau reset filter.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant pt-1 tabular-nums">
        <span>Menampilkan {filteredEvents.length} dari {events.length} agenda akademik</span>
        <span className="font-medium text-m3-onSurface">Kalender akademik Sahil</span>
      </div>
    </div>
  );
}
