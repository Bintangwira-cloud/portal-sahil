"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where, deleteDoc, doc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { FileArchive, Plus, Trash2, Save, ArrowLeft } from "lucide-react";
import { getEquivalentClasses } from "@/lib/constants";

const COMMON_MAPELS = [
  // MTI
  "FIQIH 01", "FIQIH 03-04", "QOWAID", "HADITS 02", "TATBIQ QIROATIL KUTUB (PARALEL)",
  // SMA
  "Tahfidz Al-Qur'an", "Pengantar Nahwu", "Khat - Imla'", "Hiwar/Ta'bir", "Bahasa Indonesia", "Sejarah Indonesia", "Olahraga"
];

export default function ArsipRapotAdmin() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [archives, setArchives] = useState<any[]>([]);

  // Form States
  const [selectedStudent, setSelectedStudent] = useState("");
  const [semesterName, setSemesterName] = useState("");
  const [mapelStats, setMapelStats] = useState<{ mapel: string; finalScore: number }[]>([
    { mapel: "", finalScore: 0 }
  ]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;
      
      // Get all students
      const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "siswa")));
      const studentsData = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setStudents(studentsData.sort((a: any, b: any) => (a.name || "").localeCompare(b.name || "")));

      // Get all archives
      const archivesSnap = await getDocs(collection(db, "rapot_archives"));
      setArchives(archivesSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Gagal load data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMapel = () => {
    setMapelStats([...mapelStats, { mapel: "", finalScore: 0 }]);
  };

  const handleRemoveMapel = (index: number) => {
    const newStats = [...mapelStats];
    newStats.splice(index, 1);
    setMapelStats(newStats);
  };

  const handleMapelChange = (index: number, field: "mapel" | "finalScore", value: string | number) => {
    const newStats = [...mapelStats];
    if (field === "mapel") {
      newStats[index].mapel = value as string;
    } else {
      newStats[index].finalScore = Number(value);
    }
    setMapelStats(newStats);
  };

  const getPredicate = (score: number) => {
    if (score <= 60) return "الإعادة";
    if (score <= 70) return "مقبول";
    if (score <= 80) return "جيد";
    if (score <= 90) return "جيد جدا";
    if (score <= 99) return "ممتاز";
    return "ممتاز مرتفع";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !semesterName) return alert("Mohon lengkapi data siswa dan nama semester.");
    
    // Filter out empty mapel
    const validMapelStats = mapelStats.filter(m => m.mapel.trim() !== "").map(m => ({
      ...m,
      predicate: getPredicate(m.finalScore)
    }));

    if (validMapelStats.length === 0) return alert("Minimal masukkan 1 mata pelajaran.");

    const studentObj = students.find(s => s.id === selectedStudent);
    if (!studentObj) return;

    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;
      
      const newArchive = {
        studentId: studentObj.id,
        studentName: studentObj.name,
        className: studentObj.className || "Tidak Diketahui",
        semesterName,
        mapelStats: validMapelStats,
        createdAt: Date.now()
      };

      await addDoc(collection(db, "rapot_archives"), newArchive);
      
      alert("Arsip Rapot berhasil disimpan.");
      setSemesterName("");
      setMapelStats([{ mapel: "", finalScore: 0 }]);
      fetchData();
    } catch (e) {
      console.error(e);
      alert("Gagal menyimpan arsip.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus arsip rapot ini? Data tidak dapat dikembalikan.")) return;
    try {
      const db = getDb();
      if (!db) return;
      await deleteDoc(doc(db, "rapot_archives", id));
      fetchData();
    } catch (e) {
      console.error(e);
      alert("Gagal menghapus arsip.");
    }
  };

  if (!user || user.role !== "admin") return <div className="p-4 text-m3-onSurface">Akses ditolak.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
            <Link href="/dashboard/admin/arsip-pembelajaran" className="text-m3-primary hover:underline">
              Pusat Arsip Pembelajaran
            </Link>
            <span>/</span>
            <span>Arsip Rapot Lama</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-mti-navy rounded-xl text-white flex items-center justify-center shrink-0">
              <FileArchive className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-m3-onSurface tracking-tight">Arsip Transkrip Rapot Lama</h1>
              <p className="text-m3-onSurfaceVariant text-xs sm:text-sm">Kelola dan input nilai rapot semester masa lalu untuk siswa.</p>
            </div>
          </div>
        </div>

        <Link
          href="/dashboard/admin/arsip-pembelajaran"
          className="min-h-[36px] px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-xl text-xs font-medium flex items-center gap-1.5 self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Kembali ke Pusat Arsip</span>
        </Link>
      </div>

      {/* Banner Menuju Rapot Real-Time */}
      <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
            <FileArchive className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-semibold text-sm text-m3-onSurface">Buku Rapot & Nilai Akademik Siswa (Otomatis & Cetak)</h2>
            <p className="text-xs text-m3-onSurfaceVariant">
              Cek akumulasi nilai kehadiran, tugas, dan ujian per mata pelajaran serta cetak format rapot resmi.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/admin/rapot"
          className="min-h-[36px] px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-medium shrink-0 inline-flex items-center"
        >
          Buka Buku Rapot
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kolom Form Input */}
        <div className="lg:col-span-1">
          <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
            <div className="bg-m3-surfaceLow p-4 border-b border-m3-outline">
              <h2 className="font-semibold text-sm sm:text-base text-m3-onSurface flex items-center gap-2">
                <Plus className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                <span>Input Arsip Baru</span>
              </h2>
            </div>
            
            <form onSubmit={handleSave} className="p-5 space-y-5">
              
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-m3-onSurface">Pilih Siswa</label>
                <select 
                  required
                  value={selectedStudent} 
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-m3-outline bg-m3-surfaceLow text-base sm:text-sm text-m3-onSurface outline-none focus:border-m3-primary"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.name} - {getEquivalentClasses(s.className || "")[0] || s.className}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-m3-onSurface">Nama Semester / Tahun Ajaran</label>
                <input 
                  required
                  type="text" 
                  placeholder="Contoh: Semester Ganjil 2023/2024" 
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-m3-outline bg-m3-surfaceLow text-base sm:text-sm text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:border-m3-primary"
                />
              </div>

              <div className="space-y-3 pt-4 border-t border-m3-outlineVariant">
                <div className="flex justify-between items-center gap-2">
                  <label className="text-xs font-medium text-m3-onSurface">Daftar Nilai Mata Pelajaran</label>
                  <button
                    type="button"
                    onClick={handleAddMapel}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer hover:opacity-90 cursor-pointer"
                  >
                    + Tambah Mapel
                  </button>
                </div>
                
                {mapelStats.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center bg-m3-surfaceLow p-2 rounded-xl border border-m3-outline">
                    <input 
                      type="text"
                      list="mapel-options"
                      required
                      placeholder="Nama Mapel (Pilih atau Ketik)"
                      value={item.mapel}
                      onChange={(e) => handleMapelChange(idx, "mapel", e.target.value)}
                      className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-base sm:text-sm text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:border-m3-primary"
                    />
                    <input 
                      type="number"
                      required
                      min="0" max="100"
                      placeholder="Nilai"
                      value={item.finalScore === 0 ? "" : item.finalScore}
                      onChange={(e) => handleMapelChange(idx, "finalScore", e.target.value)}
                      className="w-20 min-h-[36px] px-2 py-1.5 rounded-lg border border-m3-outline bg-m3-surface text-base sm:text-sm text-m3-onSurface outline-none text-center font-semibold tabular-nums focus:border-m3-primary"
                    />
                    {mapelStats.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMapel(idx)}
                        aria-label="Hapus mata pelajaran"
                        className="w-9 h-9 flex items-center justify-center text-m3-error hover:bg-m3-errorContainer rounded-lg cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full min-h-[44px] mt-4 bg-mti-navy hover:opacity-95 text-white font-medium py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" strokeWidth={1.5} />
                <span>{loading ? "Menyimpan..." : "Simpan Arsip"}</span>
              </button>
              
              <datalist id="mapel-options">
                {COMMON_MAPELS.map((m, i) => (
                  <option key={i} value={m} />
                ))}
              </datalist>
            </form>
          </div>
        </div>

        {/* Kolom Daftar Arsip */}
        <div className="lg:col-span-2">
          <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden h-full">
            <div className="bg-m3-surfaceLow p-4 border-b border-m3-outline flex items-center justify-between">
              <h2 className="font-semibold text-sm sm:text-base text-m3-onSurface flex items-center gap-2 tabular-nums">
                <FileArchive className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                <span>Daftar Arsip Tersimpan ({archives.length})</span>
              </h2>
            </div>
            
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs border-b border-m3-outline">
                    <th className="p-3.5 font-semibold">Nama Siswa</th>
                    <th className="p-3.5 font-semibold">Kelas Saat Itu</th>
                    <th className="p-3.5 font-semibold">Semester</th>
                    <th className="p-3.5 font-semibold text-center">Jumlah Mapel</th>
                    <th className="p-3.5 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && archives.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-m3-onSurfaceVariant text-xs">Memuat data arsip...</td></tr>
                  ) : archives.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-m3-onSurfaceVariant text-xs">Belum ada arsip rapot yang disimpan.</td></tr>
                  ) : (
                    archives.sort((a, b) => b.createdAt - a.createdAt).map(arc => (
                      <tr key={arc.id} className="border-b border-m3-outlineVariant hover:bg-m3-surfaceLow/60">
                        <td className="p-3.5">
                          <div className="font-semibold text-m3-onSurface">{arc.studentName}</div>
                        </td>
                        <td className="p-3.5 text-m3-onSurfaceVariant">{arc.className}</td>
                        <td className="p-3.5 text-m3-onSurface font-medium">{arc.semesterName}</td>
                        <td className="p-3.5 text-center">
                          <span className="bg-m3-primaryContainer text-m3-onPrimaryContainer px-2.5 py-0.5 rounded-full text-xs font-medium tabular-nums">
                            {arc.mapelStats?.length || 0} Mapel
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <button 
                            type="button"
                            onClick={() => handleDelete(arc.id)} 
                            className="w-9 h-9 inline-flex items-center justify-center text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer rounded-lg cursor-pointer"
                            title="Hapus Arsip"
                            aria-label={`Hapus arsip rapot ${arc.studentName}`}
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
