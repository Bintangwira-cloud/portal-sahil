"use client";

import { useState, useEffect, useMemo } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, limit, orderBy } from "firebase/firestore";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { Wallet, BookOpen, Layers, Search, ArrowUpDown, ArrowUp, ArrowDown, TrendingUp, Loader2, AlertCircle } from "lucide-react";
import { Invoice } from "@/types";

export default function KeuanganDashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [searchStudent, setSearchStudent] = useState("");
  const [sortBy, setSortBy] = useState<"total" | "name" | "class">("total");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const db = getDb();
      if (!db) {
        setError("Koneksi database gagal. Silakan refresh halaman.");
        return;
      }
      const snap = await getDocs(query(collection(db, "invoices"), orderBy("timestamp", "desc"), limit(250)));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));
      setInvoices(data);
    } catch (e: any) {
      console.error("Gagal mengambil data tagihan:", e);
      setError("Gagal memuat data: " + (e?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      if (selectedCategory === "Semua") return true;
      const cls = (inv.className || "").toLowerCase();
      if (selectedCategory === "MTI") {
        return cls.includes("mti") || cls.includes("angkatan");
      }
      if (selectedCategory === "SMA") {
        return cls.includes("sma") || cls.includes("kelas 1") || cls.includes("kelas 2") || cls.includes("kelas 3");
      }
      return true;
    });
  }, [invoices, selectedCategory]);

  const lunasInvoices = useMemo(() => {
    return filteredInvoices.filter(inv => inv.status === "Lunas");
  }, [filteredInvoices]);

  const summary = useMemo(() => {
    let totalLunas = 0, totalSPP = 0, totalBuku = 0, totalSeragam = 0, totalLainnya = 0;
    lunasInvoices.forEach(inv => {
      const amt = Number(inv.amount) || 0;
      totalLunas += amt;
      if (inv.type === "SPP") totalSPP += amt;
      else if (inv.type === "Buku") totalBuku += amt;
      else if (inv.type === "Seragam") totalSeragam += amt;
      else totalLainnya += amt;
    });
    const uniqueStudents = new Set(filteredInvoices.map(i => i.studentId || i.studentName)).size;
    return { totalLunas, totalSPP, totalBuku, totalSeragam, totalLainnya, uniqueStudents };
  }, [lunasInvoices, filteredInvoices]);

  const classBreakdown = useMemo(() => {
    const map: Record<string, { name: string; SPP: number; Buku: number; Seragam: number; Total: number; studentCount: Set<string> }> = {};
    lunasInvoices.forEach(inv => {
      const cls = inv.className || "Lainnya";
      if (!map[cls]) {
        map[cls] = { name: cls, SPP: 0, Buku: 0, Seragam: 0, Total: 0, studentCount: new Set() };
      }
      const amt = Number(inv.amount) || 0;
      map[cls].Total += amt;
      if (inv.studentName) map[cls].studentCount.add(inv.studentName);
      if (inv.type === "SPP") map[cls].SPP += amt;
      else if (inv.type === "Buku") map[cls].Buku += amt;
      else if (inv.type === "Seragam") map[cls].Seragam += amt;
    });
    return Object.values(map).sort((a, b) => b.Total - a.Total);
  }, [lunasInvoices]);

  const pieCategoryData = useMemo(() => {
    return [
      { name: "SPP", value: summary.totalSPP, color: "#0B4C69" },
      { name: "Kitab / Buku", value: summary.totalBuku, color: "#9C7500" },
      { name: "Seragam & Kurta", value: summary.totalSeragam, color: "#006B36" },
      { name: "Lainnya", value: summary.totalLainnya, color: "#586979" },
    ].filter(d => d.value > 0);
  }, [summary]);

  const studentComparison = useMemo(() => {
    const map: Record<string, {
      studentId: string; name: string; className: string;
      spp: number; buku: number; seragam: number; total: number; itemCount: number;
    }> = {};
    lunasInvoices.forEach(inv => {
      const key = inv.studentId || inv.studentName;
      if (!map[key]) {
        map[key] = { studentId: inv.studentId, name: inv.studentName || "Tanpa Nama", className: inv.className || "-", spp: 0, buku: 0, seragam: 0, total: 0, itemCount: 0 };
      }
      const amt = Number(inv.amount) || 0;
      map[key].total += amt;
      map[key].itemCount += 1;
      if (inv.type === "SPP") map[key].spp += amt;
      else if (inv.type === "Buku") map[key].buku += amt;
      else if (inv.type === "Seragam") map[key].seragam += amt;
    });
    let list = Object.values(map);
    if (searchStudent) {
      const q = searchStudent.toLowerCase();
      list = list.filter(s => s.name.toLowerCase().includes(q) || s.className.toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      let valA: any = a.total, valB: any = b.total;
      if (sortBy === "name") { valA = a.name.toLowerCase(); valB = b.name.toLowerCase(); }
      else if (sortBy === "class") { valA = a.className.toLowerCase(); valB = b.className.toLowerCase(); }
      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [lunasInvoices, searchStudent, sortBy, sortOrder]);

  if (loading) {
    return (
      <div className="bg-m3-surface p-12 rounded-2xl shadow-m3-1 border border-m3-outline flex flex-col items-center justify-center text-center min-h-64">
        <Loader2 className="w-9 h-9 text-m3-primary animate-spin mb-4" strokeWidth={1.5} />
        <p className="text-m3-onSurface font-semibold">Memuat data analitik keuangan...</p>
        <p className="text-m3-onSurfaceVariant text-sm mt-1 tabular-nums">{invoices.length > 0 ? `${invoices.length} data ditemukan` : "Menghubungi database..."}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-m3-errorContainer p-8 rounded-2xl border border-m3-error/20 text-center">
        <p className="text-m3-onErrorContainer font-semibold mb-2">Gagal memuat data</p>
        <p className="text-m3-onErrorContainer/85 text-sm mb-4">{error}</p>
        <button
          type="button"
          onClick={fetchData}
          className="bg-m3-error text-m3-onError px-4 h-10 rounded-xl font-medium text-sm hover:opacity-95 transition-colors"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const fmt = (val: any) => `Rp ${Number(val || 0).toLocaleString("id-ID")}`;

  return (
    <div className="space-y-6">
      {/* Debug info sementara */}
      {invoices.length === 0 && (
        <div className="bg-m3-tertiaryContainer border border-m3-tertiary/20 rounded-2xl p-4 text-m3-onTertiaryContainer text-sm font-medium flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>Tidak ada data tagihan ditemukan di database. Pastikan data sudah diinput.</span>
        </div>
      )}

      {/* Filter Jenjang */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-m3-surface p-4 rounded-2xl shadow-m3-1 border border-m3-outline">
        <div>
          <span className="text-xs font-medium text-m3-onSurfaceVariant block mb-2">Filter jenjang</span>
          <div className="flex bg-m3-surfaceLow p-1 rounded-xl gap-1 border border-m3-outlineVariant">
            {["Semua", "MTI", "SMA"].map(cat => (
              <button
                type="button"
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 h-9 rounded-lg text-sm font-medium transition-colors ${
                  selectedCategory === cat
                    ? "bg-mti-navy text-white shadow-m3-1"
                    : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                }`}
              >
                {cat === "Semua" ? "Semua Jenjang" : cat}
              </button>
            ))}
          </div>
        </div>
        <div className="sm:text-right">
          <span className="text-xs text-m3-onSurfaceVariant font-medium block">Total tagihan terdata</span>
          <div className="text-sm font-semibold text-m3-onSurface tabular-nums">{filteredInvoices.length} Data ({summary.uniqueStudents} Siswa)</div>
          <div className="text-xs text-m3-secondary font-medium tabular-nums">{lunasInvoices.length} sudah lunas</div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-mti-navy text-white p-6 rounded-2xl shadow-m3-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-white/80 text-xs font-medium mb-2">
              <TrendingUp className="w-4 h-4" strokeWidth={1.5} /> Total pemasukan lunas
            </div>
            <div className="text-2xl lg:text-3xl font-semibold tracking-tight tabular-nums">{fmt(summary.totalLunas)}</div>
          </div>
          <div className="mt-4 text-xs font-medium text-white/80 tabular-nums">
            Dari {lunasInvoices.length} tagihan lunas
          </div>
        </div>

        {[
          { label: "Total SPP", value: summary.totalSPP, icon: <Wallet className="w-5 h-5" strokeWidth={1.5} />, bg: "bg-m3-primaryContainer text-m3-onPrimaryContainer", bar: "bg-mti-navy" },
          { label: "Total Kitab & Buku", value: summary.totalBuku, icon: <BookOpen className="w-5 h-5" strokeWidth={1.5} />, bg: "bg-m3-tertiaryContainer text-m3-onTertiaryContainer", bar: "bg-m3-tertiary" },
          { label: "Seragam & Lainnya", value: summary.totalSeragam + summary.totalLainnya, icon: <Layers className="w-5 h-5" strokeWidth={1.5} />, bg: "bg-m3-secondaryContainer text-m3-onSecondaryContainer", bar: "bg-m3-secondary" },
        ].map((item, i) => {
          const pct = summary.totalLunas > 0 ? ((item.value / summary.totalLunas) * 100).toFixed(1) : "0";
          return (
            <div key={i} className="bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-m3-onSurfaceVariant">{item.label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.bg}`}>
                  {item.icon}
                </div>
              </div>
              <div className="text-2xl font-semibold text-m3-onSurface tabular-nums">{fmt(item.value)}</div>
              <div className="text-xs text-m3-onSurfaceVariant mt-1 mb-2 tabular-nums">{pct}% dari total penerimaan</div>
              <div className="w-full bg-m3-surfaceLow h-2 rounded-full overflow-hidden">
                <div className={`${item.bar} h-full rounded-full`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart by Class */}
        <div className="lg:col-span-2 bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline">
          <h3 className="font-semibold text-m3-onSurface text-lg mb-1">Komparasi Pemasukan per Kelas / Angkatan</h3>
          <p className="text-m3-onSurfaceVariant text-xs mb-6">Perbandingan SPP, Kitab/Buku, dan Seragam</p>

          {classBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center bg-m3-surfaceLow rounded-xl border border-m3-outlineVariant">
              <p className="text-m3-onSurfaceVariant text-sm">Belum ada data lunas untuk ditampilkan.</p>
            </div>
          ) : (
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={classBreakdown}
                  margin={{ top: 10, right: 10, left: 10, bottom: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE3E8" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#586979" }}
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                    height={60}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#586979" }}
                    tickFormatter={(val: any) => `${Number(val) / 1000}k`}
                  />
                  <Tooltip
                    formatter={(val: any) => [fmt(val), ""]}
                    contentStyle={{ backgroundColor: "var(--color-surface)", borderRadius: "12px", border: "1px solid var(--color-outline)", color: "var(--color-on-surface)" }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "15px", fontSize: "12px" }} />
                  <Bar dataKey="SPP" name="SPP" stackId="a" fill="#0B4C69" />
                  <Bar dataKey="Buku" name="Kitab / Buku" stackId="a" fill="#9C7500" />
                  <Bar dataKey="Seragam" name="Seragam & Kurta" stackId="a" fill="#006B36" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Pie/Donut Chart */}
        <div className="bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline">
          <h3 className="font-semibold text-m3-onSurface text-lg mb-1">Komposisi Pemasukan</h3>
          <p className="text-m3-onSurfaceVariant text-xs mb-4">Proporsi pos penerimaan keuangan</p>

          {pieCategoryData.length === 0 ? (
            <div className="h-48 flex items-center justify-center bg-m3-surfaceLow rounded-xl border border-m3-outlineVariant">
              <p className="text-m3-onSurfaceVariant text-sm">Belum ada data.</p>
            </div>
          ) : (
            <div style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieCategoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {pieCategoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [fmt(val), ""]}
                    contentStyle={{ backgroundColor: "var(--color-surface)", borderRadius: "12px", border: "1px solid var(--color-outline)", color: "var(--color-on-surface)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 pt-3 border-t border-m3-outlineVariant mt-2">
            {pieCategoryData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-medium text-m3-onSurface">{item.name}</span>
                </div>
                <span className="text-xs text-m3-onSurfaceVariant font-medium tabular-nums">{fmt(item.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Table: Per Kelas */}
      <div className="bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline">
        <h3 className="font-semibold text-m3-onSurface text-lg mb-1">Rekapitulasi per Kelas / Angkatan</h3>
        <p className="text-m3-onSurfaceVariant text-xs mb-6">Rincian perolehan dana dan jumlah siswa per kelas</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-m3-outline bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold">
                <th className="p-3.5">Kelas / Angkatan</th>
                <th className="p-3.5 text-center">Jml Siswa</th>
                <th className="p-3.5 text-right">SPP</th>
                <th className="p-3.5 text-right">Kitab</th>
                <th className="p-3.5 text-right">Seragam</th>
                <th className="p-3.5 text-right font-semibold text-m3-onSurface">Total Lunas</th>
                <th className="p-3.5 w-40">Porsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-outlineVariant text-sm">
              {classBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-m3-onSurfaceVariant">Belum ada data.</td>
                </tr>
              ) : classBreakdown.map((item, idx) => {
                const pct = summary.totalLunas > 0 ? ((item.Total / summary.totalLunas) * 100).toFixed(1) : "0";
                return (
                  <tr key={idx} className="hover:bg-m3-surfaceLow transition-colors">
                    <td className="p-3.5 font-semibold text-m3-onSurface">{item.name}</td>
                    <td className="p-3.5 text-center font-medium text-m3-onSurfaceVariant tabular-nums">{item.studentCount.size}</td>
                    <td className="p-3.5 text-right text-m3-onSurfaceVariant tabular-nums">{item.SPP > 0 ? fmt(item.SPP) : "-"}</td>
                    <td className="p-3.5 text-right text-m3-onSurfaceVariant tabular-nums">{item.Buku > 0 ? fmt(item.Buku) : "-"}</td>
                    <td className="p-3.5 text-right text-m3-onSurfaceVariant tabular-nums">{item.Seragam > 0 ? fmt(item.Seragam) : "-"}</td>
                    <td className="p-3.5 text-right font-semibold text-m3-primary tabular-nums">{fmt(item.Total)}</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-m3-surfaceLow h-2 rounded-full overflow-hidden">
                          <div className="bg-mti-navy h-full rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-medium text-m3-onSurfaceVariant w-11 text-right tabular-nums">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table: Per Siswa */}
      <div className="bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h3 className="font-semibold text-m3-onSurface text-lg">Komparasi Pembayaran per Siswa</h3>
            <p className="text-m3-onSurfaceVariant text-xs mt-0.5">Rincian pembayaran yang sudah lunas per siswa</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Cari siswa atau kelas..."
                value={searchStudent}
                onChange={e => setSearchStudent(e.target.value)}
                className="w-full h-10 pl-9 pr-3 py-2 text-base sm:text-sm bg-m3-surfaceLow border border-m3-outline rounded-xl text-m3-onSurface placeholder:text-m3-onSurfaceVariant focus:outline-none focus:ring-2 focus:ring-m3-primary/30 focus:border-m3-primary"
              />
            </div>
            <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl border border-m3-outlineVariant text-xs font-medium text-m3-onSurfaceVariant">
              {[
                { key: "total" as const, label: "Nominal" },
                { key: "name" as const, label: "Nama" },
                { key: "class" as const, label: "Kelas" },
              ].map(s => (
                <button
                  type="button"
                  key={s.key}
                  onClick={() => {
                    if (sortBy === s.key) setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                    else { setSortBy(s.key); setSortOrder(s.key === "total" ? "desc" : "asc"); }
                  }}
                  className={`px-3 h-8 rounded-lg flex items-center gap-1 transition-colors ${sortBy === s.key ? "bg-mti-navy text-white shadow-m3-1" : "hover:text-m3-onSurface"}`}
                >
                  {s.key === "total" && <ArrowUpDown className="w-3.5 h-3.5" strokeWidth={1.5} />} {s.label}
                  {sortBy === s.key && (sortOrder === "asc" ? <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} /> : <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-m3-surface z-10">
              <tr className="border-b border-m3-outline bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold">
                <th className="p-3 w-10 text-center">#</th>
                <th className="p-3">Nama Siswa</th>
                <th className="p-3">Kelas</th>
                <th className="p-3 text-right">SPP</th>
                <th className="p-3 text-right">Kitab / Buku</th>
                <th className="p-3 text-right">Seragam</th>
                <th className="p-3 text-right font-semibold text-m3-onSurface">Total</th>
                <th className="p-3 text-center">Item</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-outlineVariant text-sm">
              {studentComparison.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-m3-onSurfaceVariant">
                    {searchStudent ? "Tidak ada siswa yang cocok dengan pencarian." : "Belum ada data."}
                  </td>
                </tr>
              ) : (
                studentComparison.map((st, idx) => (
                  <tr key={idx} className="hover:bg-m3-surfaceLow transition-colors">
                    <td className="p-3 text-center font-medium text-m3-onSurfaceVariant text-xs tabular-nums">{idx + 1}</td>
                    <td className="p-3 font-semibold text-m3-onSurface">{st.name}</td>
                    <td className="p-3">
                      <span className="bg-m3-surfaceLow text-m3-onSurface border border-m3-outlineVariant px-2.5 py-1 rounded-lg text-xs font-medium">{st.className}</span>
                    </td>
                    <td className="p-3 text-right text-m3-onSurfaceVariant tabular-nums">{st.spp > 0 ? fmt(st.spp) : "-"}</td>
                    <td className="p-3 text-right text-m3-onSurfaceVariant tabular-nums">{st.buku > 0 ? fmt(st.buku) : "-"}</td>
                    <td className="p-3 text-right text-m3-onSurfaceVariant tabular-nums">{st.seragam > 0 ? fmt(st.seragam) : "-"}</td>
                    <td className="p-3 text-right font-semibold text-m3-primary tabular-nums">{fmt(st.total)}</td>
                    <td className="p-3 text-center text-xs font-medium text-m3-onSurfaceVariant tabular-nums">{st.itemCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
