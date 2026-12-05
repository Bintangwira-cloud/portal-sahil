"use client";

import { useState, useEffect, useMemo } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where, doc, updateDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { BookOpen, Search, Save, Loader2, CheckCircle2, AlertCircle, User, GraduationCap, ChevronRight, Check } from "lucide-react";
import { KATEGORI_SEKOLAH, getClassesForCategory, TAHFIZH_SEMESTERS, TAHFIZH_PREDIKAT, getClassId, normalizeClassName } from "@/lib/constants";
import { MutabaahTahfizh } from "@/types";

export default function MutabaahGuruTahfizh() {
  const { user } = useAuth();
  const toast = useToast();
  
  const [category, setCategory] = useState<string>(KATEGORI_SEKOLAH[0]);
  const [className, setClassName] = useState(getClassesForCategory(KATEGORI_SEKOLAH[0])[0]);
  
  const [students, setStudents] = useState<any[]>([]);
  const [studentSearch, setStudentSearch] = useState<string>("");
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  
  const [selectedSemester, setSelectedSemester] = useState(1);
  const [records, setRecords] = useState<Record<number, MutabaahTahfizh>>({});
  
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [savingPekan, setSavingPekan] = useState<number | null>(null);

  // Editable rows state
  const [editData, setEditData] = useState<Record<number, { suratAyat: string, predikat: string }>>({});

  useEffect(() => {
    const fetchStudents = async () => {
      const db = getDb();
      if (!db || !className) return;
      setLoadingStudents(true);
      try {
        const normClass = normalizeClassName(className);
        const clsId = getClassId(className);
        const classVariants = Array.from(new Set([className, normClass].filter(Boolean)));

        let q = query(
          collection(db, "users"),
          where("role", "in", ["siswa", "wali_murid"]),
          where("className", "in", classVariants)
        );
        let snap = await getDocs(q);

        if (snap.empty && clsId) {
          q = query(
            collection(db, "users"),
            where("role", "in", ["siswa", "wali_murid"]),
            where("classId", "==", clsId)
          );
          snap = await getDocs(q);
        }

        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        data.sort((a: any, b: any) => a.name.localeCompare(b.name));
        setStudents(data);
        if (data.length > 0) {
          setSelectedStudent(data[0]);
        } else {
          setSelectedStudent(null);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingStudents(false);
      }
    };
    fetchStudents();
  }, [className]);

  useEffect(() => {
    const fetchRecords = async () => {
      if (!selectedStudent) return;
      const db = getDb();
      if (!db) return;
      setLoadingRecords(true);
      try {
        const q = query(
          collection(db, "mutabaah_tahfizh"), 
          where("studentId", "==", selectedStudent.id),
          where("semesterId", "==", selectedSemester)
        );
        const snap = await getDocs(q);
        const fetchedRecords: Record<number, MutabaahTahfizh> = {};
        const editState: Record<number, { suratAyat: string, predikat: string }> = {};
        
        snap.forEach(d => {
          const data = d.data() as MutabaahTahfizh;
          data.id = d.id;
          fetchedRecords[data.pekan] = data;
          editState[data.pekan] = { suratAyat: data.suratAyat, predikat: data.predikat };
        });
        
        setRecords(fetchedRecords);
        setEditData(editState);
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingRecords(false);
      }
    };
    fetchRecords();
  }, [selectedStudent, selectedSemester]);

  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return students;
    return students.filter(s => s.name.toLowerCase().includes(studentSearch.toLowerCase()));
  }, [students, studentSearch]);

  const handleRowChange = (pekan: number, field: 'suratAyat' | 'predikat', value: string) => {
    setEditData(prev => ({
      ...prev,
      [pekan]: {
        ...(prev[pekan] || { suratAyat: '', predikat: '-' }),
        [field]: value
      }
    }));
  };

  const saveRow = async (pekan: number, halKe: string) => {
    const data = editData[pekan];
    if (!data || !data.suratAyat || data.predikat === '-') {
      toast.warning("Surat & Ayat serta Nilai Predikat wajib diisi!");
      return;
    }
    
    if (!user || !selectedStudent) return;
    setSavingPekan(pekan);
    
    try {
      const db = getDb();
      if (!db) return;
      
      const payload: MutabaahTahfizh = {
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        className: selectedStudent.className,
        semesterId: selectedSemester,
        pekan: pekan,
        halaman: halKe,
        suratAyat: data.suratAyat,
        predikat: data.predikat,
        teacherName: user.name,
        teacherId: user.id,
        timestamp: Date.now()
      };
      
      const existingRecord = records[pekan];
      if (existingRecord?.id) {
        await updateDoc(doc(db, "mutabaah_tahfizh", existingRecord.id), { ...payload });
        payload.id = existingRecord.id;
      } else {
        const docRef = await addDoc(collection(db, "mutabaah_tahfizh"), payload);
        payload.id = docRef.id;
      }
      
      setRecords(prev => ({ ...prev, [pekan]: payload }));
      toast.success(`Pekan ${pekan === 99 ? 'UTJ' : pekan === 100 ? 'UAS' : pekan} berhasil disimpan!`);
    } catch (e: any) {
      toast.error("Gagal menyimpan: " + (e.message || "Error"));
    } finally {
      setSavingPekan(null);
    }
  };

  if (!user) return null;

  const currentSemesterDef = TAHFIZH_SEMESTERS.find(s => s.id === selectedSemester);
  
  const isRowLocked = (pekan: number) => {
    let hasFail = false;
    for (const [pStr, r] of Object.entries(records)) {
      const p = parseInt(pStr);
      if (p < pekan && (r.predikat === 'Mq' || r.predikat === 'R')) {
        hasFail = true;
      }
    }
    return hasFail;
  };

  const getPredikatBadgeStyle = (code: string) => {
    switch (code) {
      case "M":
        return "bg-emerald-500 text-white border-emerald-600";
      case "JJ":
        return "bg-blue-500 text-white border-blue-600";
      case "J":
        return "bg-teal-500 text-white border-teal-600";
      case "Mq":
        return "bg-amber-500 text-white border-amber-600";
      case "R":
        return "bg-rose-500 text-white border-rose-600";
      default:
        return "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    }
  };

  // Completed weeks count
  const completedWeeksCount = Object.values(records).filter(r => r.predikat && r.predikat !== '-' && r.predikat !== 'R').length;
  const totalWeeksInSemester = currentSemesterDef?.totalWeeks || 16;
  const progressPercent = Math.min(Math.round((completedWeeksCount / totalWeeksInSemester) * 100), 100);

  return (
    <div className="space-y-6">
      
      {/* 1. Header Banner */}
      <div className="bg-mti-navy rounded-2xl p-6 text-white shadow-m3-1 border border-m3-outline flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white border border-white/20 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> Mutabaah Tahfizh
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Setoran Hafalan Siswa
          </h1>
          <p className="text-xs sm:text-sm text-white/80 mt-1">
            Setoran pekanan siswa (Juz 30 s/d 26).
          </p>
        </div>

        {selectedStudent && (
          <div className="bg-white/10 rounded-xl p-4 border border-white/20 shrink-0 min-w-[220px]">
            <span className="text-[11px] font-semibold text-m3-secondaryContainer block">
              Progres {currentSemesterDef?.name}
            </span>
            <div className="flex items-baseline justify-between mt-1 tabular-nums">
              <span className="text-2xl font-bold text-white">{completedWeeksCount} / {totalWeeksInSemester}</span>
              <span className="text-xs font-semibold text-m3-secondaryContainer">{progressPercent}% Tuntas</span>
            </div>
            <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden mt-2">
              <div
                className="bg-m3-secondaryContainer h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Filter & Student Selection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Jenjang, Kelas & Daftar Siswa */}
        <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 space-y-4">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-m3-onSurfaceVariant mb-1">Jenjang</label>
                <select
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer focus:border-m3-primary"
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategory(val);
                    setClassName(getClassesForCategory(val)[0] || "");
                  }}
                >
                  {KATEGORI_SEKOLAH.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-m3-onSurfaceVariant mb-1">Kelas</label>
                <select
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer focus:border-m3-primary"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                >
                  {getClassesForCategory(category).map(cls => <option key={cls} value={cls}>{cls}</option>)}
                </select>
              </div>
            </div>

            {/* Student Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Cari nama siswa..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
              />
            </div>
          </div>

          {/* Student List */}
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
            {loadingStudents ? (
              <div className="py-8 text-center text-xs text-m3-onSurfaceVariant space-y-2">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-m3-secondary" />
                <p>Memuat siswa...</p>
              </div>
            ) : filteredStudents.length === 0 ? (
              <p className="text-xs text-m3-onSurfaceVariant text-center py-6">Tidak ada siswa di kelas ini.</p>
            ) : (
              filteredStudents.map((s) => {
                const isSelected = selectedStudent?.id === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelectedStudent(s)}
                    className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      isSelected
                        ? "bg-mti-navy text-white shadow-m3-1"
                        : "bg-m3-surfaceLow hover:bg-m3-primaryContainer/40 text-m3-onSurface border border-m3-outline"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected ? "bg-white/20 text-white" : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                      }`}>
                        {s.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-semibold text-xs truncate">{s.name}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-m3-secondaryContainer shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Weekly Records & Input */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Semester Selector Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {TAHFIZH_SEMESTERS.map((sem) => (
              <button
                key={sem.id}
                onClick={() => setSelectedSemester(sem.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  selectedSemester === sem.id
                    ? "bg-mti-navy text-white shadow-m3-1"
                    : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:text-m3-onSurface"
                }`}
              >
                {sem.name}
              </button>
            ))}
          </div>

          {/* Records Table / Cards */}
          {loadingRecords ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-2">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-m3-secondary" />
              <p className="text-xs text-m3-onSurfaceVariant">Memuat data setoran mutabaah...</p>
            </div>
          ) : !selectedStudent ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-2">
              <User className="w-10 h-10 text-m3-onSurfaceVariant/50 mx-auto" />
              <h3 className="text-sm font-bold text-m3-onSurface">Pilih Siswa</h3>
              <p className="text-xs text-m3-onSurfaceVariant">Pilih siswa dari daftar di sebelah kiri untuk melihat dan mengisi mutabaah.</p>
            </div>
          ) : (
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
                <div>
                  <h3 className="font-bold text-m3-onSurface text-base">
                    {selectedStudent.name}
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                    {selectedStudent.className} &bull; {currentSemesterDef?.name} (Juz {currentSemesterDef?.juz})
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline tabular-nums">
                  Target: {currentSemesterDef?.targetPages} Hal
                </span>
              </div>

              {/* Weekly Input Cards Grid */}
              <div className="space-y-3">
                {(() => {
                  const rows = [];
                  const maxWeeks = currentSemesterDef?.totalWeeks || 16;
                  for (let i = 1; i <= maxWeeks; i++) {
                    rows.push(i);
                    if (i === 12) rows.push(99); // UTJ
                    if (i === maxWeeks) rows.push(100); // UAS
                  }

                  return rows.map((pekan) => {
                    const isUTJ = pekan === 99;
                    const isUAS = pekan === 100;
                    const isSpecial = isUTJ || isUAS;
                    const halKe = isUTJ ? "1 - 12" : isUAS ? `1 - ${currentSemesterDef?.targetPages}` : String(pekan);
                    const labelPekan = isUTJ ? "UTJ" : isUAS ? "UAS" : `Pekan ${pekan}`;
                    
                    const locked = isRowLocked(pekan);
                    const isSaved = !!records[pekan];
                    const data = editData[pekan] || { suratAyat: '', predikat: '-' };
                    const isSaving = savingPekan === pekan;

                    return (
                      <div
                        key={pekan}
                        className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isSpecial
                            ? "bg-m3-tertiaryContainer/40 border-m3-outline"
                            : isSaved
                            ? "bg-m3-surfaceLow border-m3-outline"
                            : "bg-m3-surface border-m3-outline"
                        }`}
                      >
                        {/* Week & Page Label */}
                        <div className="flex items-center gap-2.5 sm:w-40 shrink-0">
                          <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs tabular-nums ${
                            isSpecial
                              ? "bg-m3-tertiary text-m3-onTertiary"
                              : isSaved
                              ? "bg-m3-secondary text-m3-onSecondary"
                              : "bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant"
                          }`}>
                            {isSpecial ? (isUTJ ? "U1" : "U2") : pekan}
                          </span>
                          <div>
                            <h4 className="font-semibold text-xs text-m3-onSurface leading-tight">{labelPekan}</h4>
                            <span className="text-[10px] text-m3-onSurfaceVariant font-medium tabular-nums">Halaman {halKe}</span>
                          </div>
                        </div>

                        {/* Surah & Ayah Input */}
                        <div className="flex-1 min-w-0">
                          {locked && !isSaved ? (
                            <span className="text-xs text-m3-error font-semibold flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" /> Revisi pekan sebelumnya belum tuntas
                            </span>
                          ) : (
                            <input
                              type="text"
                              value={data.suratAyat}
                              onChange={(e) => handleRowChange(pekan, 'suratAyat', e.target.value)}
                              placeholder={isSpecial ? "Rentang Ujian..." : "Contoh: An-Naba 1-40"}
                              className="w-full p-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-secondary"
                            />
                          )}
                        </div>

                        {/* Predikat Selector & Action */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {!locked || isSaved ? (
                            <>
                              <select
                                value={data.predikat}
                                onChange={(e) => handleRowChange(pekan, 'predikat', e.target.value)}
                                className={`py-1.5 px-2.5 border rounded-xl text-base sm:text-xs font-semibold outline-none cursor-pointer ${getPredikatBadgeStyle(data.predikat)}`}
                              >
                                <option value="-">Nilai</option>
                                {TAHFIZH_PREDIKAT.map((p) => (
                                  <option key={p.code} value={p.code}>
                                    {p.code} ({p.label})
                                  </option>
                                ))}
                              </select>

                              <button
                                onClick={() => saveRow(pekan, halKe)}
                                disabled={isSaving}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                                  isSaved
                                    ? "bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer"
                                    : "bg-m3-secondary hover:opacity-90 text-m3-onSecondary shadow-m3-1"
                                }`}
                              >
                                {isSaving ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : isSaved ? (
                                  <Check className="w-3.5 h-3.5 text-m3-secondary" />
                                ) : (
                                  <Save className="w-3.5 h-3.5" />
                                )}
                                <span>{isSaved ? "Tersimpan" : "Simpan"}</span>
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-m3-onSurfaceVariant">Terkunci</span>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
