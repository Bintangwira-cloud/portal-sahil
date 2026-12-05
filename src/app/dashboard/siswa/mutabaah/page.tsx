"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { BookOpen, Loader2, Star, Target } from "lucide-react";
import { TAHFIZH_SEMESTERS, TAHFIZH_PREDIKAT } from "@/lib/constants";
import { MutabaahTahfizh } from "@/types";

export default function MutabaahSiswaTahfizh() {
  const { user } = useAuth();
  
  const [selectedSemester, setSelectedSemester] = useState(1);
  const [records, setRecords] = useState<Record<number, MutabaahTahfizh>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecords = async () => {
      if (!user) return;
      const db = getDb();
      if (!db) return;
      setLoading(true);
      try {
        // Single-field query to avoid Firestore composite index errors
        const q = query(
          collection(db, "mutabaah_tahfizh"), 
          where("studentId", "==", user.id)
        );
        const snap = await getDocs(q);
        const fetchedRecords: Record<number, MutabaahTahfizh> = {};
        
        snap.forEach(d => {
          const data = d.data() as MutabaahTahfizh;
          const semId = Number(data.semesterId || (data as any).semester || 1);
          if (semId === selectedSemester) {
            data.id = d.id;
            fetchedRecords[data.pekan] = data;
          }
        });
        
        setRecords(fetchedRecords);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, [user, selectedSemester]);

  if (!user) return null;

  const currentSemesterDef = TAHFIZH_SEMESTERS.find(s => s.id === selectedSemester);
  
  const getPredikatColor = (code: string) => {
    return TAHFIZH_PREDIKAT.find(p => p.code === code)?.color || 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400';
  };

  const renderGrid = () => {
    if (!currentSemesterDef) return null;

    if (selectedSemester === 6) {
      const p = records[999];
      return (
        <div className="bg-m3-surface p-8 rounded-2xl shadow-m3-1 border border-m3-outline text-center">
          <BookOpen className="w-16 h-16 text-m3-secondary mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-m3-onSurface mb-2">Ujian Setoran Gabungan 5 Juz</h2>
          <p className="text-m3-onSurfaceVariant mb-8">Bil ghaib, dilaksanakan sekaligus dalam satu majelis di hadapan penguji.</p>

          <div className="max-w-md mx-auto bg-m3-surfaceLow p-6 rounded-2xl border border-m3-outline">
            <h3 className="text-xs font-semibold text-m3-onSurfaceVariant mb-2">Hasil Akhir Program</h3>
            {p ? (
              <div className="text-3xl font-bold text-m3-primary">
                {p.predikat}
              </div>
            ) : (
              <div className="text-xl font-bold text-m3-onSurfaceVariant italic">
                Belum Ujian
              </div>
            )}
            {p && <p className="mt-4 text-sm font-semibold text-m3-onSurfaceVariant">Penguji: Ustadz {p.teacherName}</p>}
          </div>
        </div>
      );
    }

    const rows = [];
    const maxWeeks = currentSemesterDef.totalWeeks;

    for (let i = 1; i <= maxWeeks; i++) {
      rows.push(i);
      if (i === 12) rows.push(99); // UTJ
      if (i === maxWeeks) rows.push(100); // UAS
    }

    // Calculate progress based on how many normal weeks have been passed
    let passedWeeks = 0;
    for (let i = 1; i <= maxWeeks; i++) {
        if (records[i] && records[i].predikat !== 'Mq' && records[i].predikat !== 'R') {
            passedWeeks++;
        }
    }
    const progressPercent = Math.round((passedWeeks / maxWeeks) * 100);

    return (
      <div className="flex flex-col gap-6">
        {/* Progress Bar */}
        <div className="bg-m3-surface p-5 sm:p-6 rounded-2xl shadow-m3-1 border border-m3-outline flex items-center gap-5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0">
                <Target className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <div className="flex-1">
                <div className="flex justify-between items-end mb-2">
                    <h3 className="font-bold text-m3-onSurface text-sm sm:text-base">Progres Hafalan {currentSemesterDef.name}</h3>
                    <span className="font-bold tabular-nums text-m3-primary">{progressPercent}%</span>
                </div>
                <div className="h-3 w-full bg-m3-surfaceLow rounded-full overflow-hidden">
                    <div className="h-full bg-mti-navy rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
                </div>
                <p className="text-xs font-semibold tabular-nums text-m3-onSurfaceVariant mt-2">{passedWeeks} dari {maxWeeks} halaman telah selesai</p>
            </div>
        </div>

        <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant text-xs font-semibold">
                  <th className="p-4 w-20 text-center">Pekan</th>
                  <th className="p-4 w-24 text-center">Halaman</th>
                  <th className="p-4">Surat &amp; Ayat</th>
                  <th className="p-4 w-48 text-center">Penilaian</th>
                  <th className="p-4 text-right">Tgl Setoran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-m3-outline">
                {rows.map(pekan => {
                  const isUTJ = pekan === 99;
                  const isUAS = pekan === 100;
                  const isSpecial = isUTJ || isUAS;

                  const halKe = isUTJ ? "1 - 12" : isUAS ? `1 - ${currentSemesterDef.targetPages}` : pekan.toString();
                  const labelPekan = isUTJ ? "UTJ" : isUAS ? "UAS" : pekan;

                  const data = records[pekan];
                  const hasData = !!data;

                  return (
                    <tr key={pekan} className={`hover:bg-m3-surfaceLow transition-colors ${isSpecial ? 'bg-m3-tertiaryContainer/30' : ''}`}>
                      <td className="p-4 text-center font-bold tabular-nums text-m3-onSurface">{labelPekan}</td>
                      <td className="p-4 text-center font-medium tabular-nums text-m3-onSurfaceVariant">{halKe}</td>
                      <td className="p-4 font-semibold text-m3-onSurface">
                        {hasData ? data.suratAyat : <span className="text-m3-onSurfaceVariant/40">-</span>}
                      </td>
                      <td className="p-4 text-center">
                        {hasData ? (
                          <div className={`inline-block px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${getPredikatColor(data.predikat)}`}>
                            {data.predikat}
                          </div>
                        ) : (
                           <span className="text-m3-onSurfaceVariant/40">-</span>
                        )}
                      </td>
                      <td className="p-4 text-right text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                          {hasData ? (
                              <div>
                                  <p className="text-m3-onSurface font-semibold">{new Date(data.timestamp).toLocaleDateString('id-ID')}</p>
                                  <p className="text-[11px]">Ustadz {data.teacherName}</p>
                              </div>
                          ) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
              <BookOpen className="h-6 w-6" />
            </div>
            <span>Mutabaah Tahfidz</span>
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium mt-1">
            Rekap setoran hafalan Al-Qur&apos;an santri (Juz 30 s/d 26).
          </p>
        </div>
      </div>

      {/* Rambu Penilaian Legend */}
      <div className="bg-mti-navy p-5 sm:p-6 rounded-2xl shadow-m3-1 flex flex-col md:flex-row gap-4 items-center">
        <div className="text-white w-full md:w-auto shrink-0 flex items-center gap-2 font-semibold text-sm">
          <Star className="w-4 h-4 text-m3-tertiaryContainer" /> Rambu Penilaian:
        </div>
        <div className="flex flex-wrap gap-2 w-full">
            {TAHFIZH_PREDIKAT.filter(p => p.code !== '-').map(p => (
                <div key={p.code} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${p.color}`}>
                    {p.code} = {p.label}
                </div>
            ))}
        </div>
      </div>

      {/* Semester Selector */}
      <div className="flex flex-wrap gap-2">
        {TAHFIZH_SEMESTERS.map(sem => (
          <button
            key={sem.id}
            onClick={() => setSelectedSemester(sem.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              selectedSemester === sem.id
                ? 'bg-mti-navy text-white shadow-m3-1'
                : 'bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow'
            }`}
          >
            {sem.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 flex justify-center items-center flex-col gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-m3-primary" />
          <p className="text-m3-onSurfaceVariant font-semibold">Memuat rekaman mutabaah...</p>
        </div>
      ) : (
        renderGrid()
      )}

    </div>
  );
}
