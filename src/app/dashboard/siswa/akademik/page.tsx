"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, doc, setDoc, writeBatch } from "firebase/firestore";
import { getEquivalentClasses, normalizeClassName } from "@/lib/constants";
import Link from "next/link";
import {  
  BookOpen, CheckCircle, Clock, Calendar as CalendarIcon, 
  FileText, Award, UserCheck, AlertCircle, BarChart3, TrendingUp, Send, Bookmark
} from "lucide-react";
import { getWIBDateString, formatIndonesianDate } from "@/lib/utils/date";
import { useToast } from "@/context/ToastContext";
import { SMADisciplineWidget } from "@/components/SMADisciplineWidget";

export default function AktivitasAkademikPage() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const searchParams = useSearchParams();
  
  // Data States
  const [tugasList, setTugasList] = useState<any[]>([]);
  const [mutabaahList, setMutabaahList] = useState<any[]>([]);
  const [absenList, setAbsenList] = useState<any[]>([]);
  const [izinList, setIzinList] = useState<any[]>([]);
  const [submittedTasks, setSubmittedTasks] = useState<Record<string, any>>({});
  
  const [dataLoading, setDataLoading] = useState(true);
  
  // UI States
  const [activeSection, setActiveSection] = useState<"tugas" | "mutabaah" | "kehadiran" | "statistik">("tugas");
  const contentRef = useRef<HTMLDivElement>(null);

  // Sync activeSection with URL ?tab= parameter
  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    if (tabParam === "tugas" || tabParam === "mutabaah" || tabParam === "kehadiran" || tabParam === "statistik") {
      setActiveSection(tabParam);
    }
  }, [searchParams]);
  
  // Presensi Form States
  const [activeAbsenTab, setActiveAbsenTab] = useState<"hadir" | "izin">("hadir");
  const [hasAttended, setHasAttended] = useState(false);
  const [time, setTime] = useState(new Date());
  const [isSwornAbsen, setIsSwornAbsen] = useState(false);
  
  const [izinData, setIzinData] = useState({ startDate: "", endDate: "", reason: "sakit", description: "" });
  const [isSwornIzin, setIsSwornIzin] = useState(false);
  const [isIzinSubmitting, setIsIzinSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchStudentData = async () => {
    if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return;
    const db = getDb();
    if (!db) return;

    try {
      const studentId = user.role === "wali_murid" ? (user as any).studentId : user.id;
      const className = user.role === "wali_murid" ? (user as any).studentClass : user.className;
      const equivalents = getEquivalentClasses(className || "");

      // 1. Fetch Tugas
      let fetchedTugas: any[] = [];
      if (equivalents.length > 0) {
        const qTugas = query(collection(db, "assignments"), where("targetClass", "in", equivalents));
        const snapTugas = await getDocs(qTugas);
        fetchedTugas = snapTugas.docs.map(d => ({ id: d.id, ...d.data() }));
      }
      
      // 2. Fetch Student Answers (for submitted tasks)
      const qAnswers = query(collection(db, "student_answers"), where("studentId", "==", studentId));
      const snapAnswers = await getDocs(qAnswers);
      const submitted: Record<string, any> = {};
      snapAnswers.docs.forEach(d => {
        const data = d.data();
        if (data.assignmentId) submitted[data.assignmentId] = data;
        if (data.quizId) submitted[data.quizId] = data;
      });
      setSubmittedTasks(submitted);
      setTugasList(fetchedTugas);

      // 3. Fetch Mutabaah Tahfidz (without composite index dependency)
      const qMutabaah = query(collection(db, "mutabaah_tahfizh"), where("studentId", "==", studentId));
      const snapMutabaah = await getDocs(qMutabaah);
      const mList = snapMutabaah.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.timestamp || 0) - (a.timestamp || 0))
        .slice(0, 30);
      setMutabaahList(mList);

      // 4. Fetch Presensi (without composite index dependency)
      const qAbsen = query(collection(db, "attendance"), where("studentId", "==", studentId));
      const snapAbsen = await getDocs(qAbsen);
      const aList = snapAbsen.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => {
          const dateComp = (b.date || "").localeCompare(a.date || "");
          if (dateComp !== 0) return dateComp;
          return (b.timestamp || 0) - (a.timestamp || 0);
        })
        .slice(0, 30);
      setAbsenList(aList);
      
      // Check if has attended today
      const today = getWIBDateString();
      if (aList.some((a: any) => a.date === today)) {
        setHasAttended(true);
      }

      // 5. Fetch Leave Requests (Riwayat Izin)
      const qIzin = query(collection(db, "leave_requests"), where("studentId", "==", studentId));
      const snapIzin = await getDocs(qIzin);
      const iList = snapIzin.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => {
          const dateComp = (b.startDate || "").localeCompare(a.startDate || "");
          if (dateComp !== 0) return dateComp;
          return (b.timestamp || 0) - (a.timestamp || 0);
        })
        .slice(0, 30);
      setIzinList(iList);

      setDataLoading(false);
    } catch (err) {
      console.error("Error fetching data:", err);
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (!loading) fetchStudentData();
  }, [user, loading]);

  const handleAbsen = async () => {
    if (!user) return;
    if (!isSwornAbsen) return toast.error("Anda harus mencentang sumpah kehadiran.");

    setDataLoading(true);
    try {
      const res = await fetch("/api/attendance/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSworn: isSwornAbsen })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mencatat absensi.");
      }

      setHasAttended(true);
      toast.success(data.message || "Alhamdulillah, absensi Anda berhasil dicatat!", "Presensi Tercatat");
      await fetchStudentData();
    } catch (e: any) {
      console.error("Gagal absen", e);
      toast.error(e.message || "Gagal menyimpan absensi. Coba lagi.");
    } finally {
      setDataLoading(false);
    }
  };

  const handleIzinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!isSwornIzin) return toast.error("Anda harus mencentang sumpah pengajuan izin.");
    
    const db = getDb();
    if (!db) return;

    setIsIzinSubmitting(true);
    try {
      const canonicalClass = normalizeClassName(user.className || "Umum");
      const isMTI = user.category === "MTI" || canonicalClass.includes("MTI") || canonicalClass.includes("Marwah");

      const targetCategory = user.category || (isMTI ? "MTI" : "SMA");

      await addDoc(collection(db, "leave_requests"), {
        studentId: user.id,
        studentName: user.name,
        category: targetCategory,
        className: canonicalClass,
        startDate: izinData.startDate,
        endDate: izinData.endDate,
        type: izinData.reason,
        reason: izinData.reason,
        description: izinData.description,
        status: "pending",
        timestamp: Date.now(),
        createdAt: Date.now(),
      });

      // Synchronize with attendance collection so student immediately appears as Izin/Sakit on those days
      const sDate = new Date(izinData.startDate);
      const eDate = new Date(izinData.endDate || izinData.startDate);
      const oneDayMs = 24 * 60 * 60 * 1000;
      const daysDiff = Math.max(0, Math.round((eDate.getTime() - sDate.getTime()) / oneDayMs));
      const daysCount = Math.min(daysDiff + 1, 14);

      const batch = writeBatch(db);
      for (let i = 0; i < daysCount; i++) {
        const curD = new Date(sDate.getTime() + i * oneDayMs);
        const y = curD.getFullYear();
        const m = String(curD.getMonth() + 1).padStart(2, "0");
        const d = String(curD.getDate()).padStart(2, "0");
        const dateStr = `${y}-${m}-${d}`;
        const attDocId = `${user.id}_${dateStr}`;
        const attRef = doc(db, "attendance", attDocId);
        const attStatus = izinData.reason.toLowerCase().includes("sakit") ? "sakit" : "izin";

        batch.set(attRef, {
          studentId: user.id,
          studentName: user.name,
          className: canonicalClass,
          category: targetCategory,
          date: dateStr,
          status: attStatus,
          note: `[Pengajuan ${attStatus === "sakit" ? "Sakit" : "Izin"}] ${izinData.description || ""}`.trim(),
          time: "07:30",
          timestamp: Date.now(),
          markedBy: "siswa_izin_pending",
        }, { merge: true });
      }
      await batch.commit();

      toast.success("Pengajuan izin berhasil dikirim dan menunggu persetujuan.", "Izin Terkirim");
      setIzinData({ startDate: "", endDate: "", reason: "sakit", description: "" });
      setIsSwornIzin(false);
      await fetchStudentData();
    } catch (error) {
      console.error("Error submitting leave request:", error);
      toast.error("Gagal mengirim pengajuan izin. Silakan coba lagi.");
    } finally {
      setIsIzinSubmitting(false);
    }
  };

  const handleCardClick = (section: "tugas" | "mutabaah" | "kehadiran" | "statistik") => {
    setActiveSection(section);
    if (window.innerWidth < 768 && contentRef.current) {
       setTimeout(() => {
         contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
       }, 100);
    }
  };

  if (loading || dataLoading) {
    return (
      <div className="w-full flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-m3-primary border-t-transparent"></div>
      </div>
    );
  }

  // --- Calculate Summary Metrics ---
  const activeTasks = tugasList.filter(t => t.status === "aktif" && !submittedTasks[t.id] && !(t.quizId && submittedTasks[t.quizId]));
  const completedTasks = Object.keys(submittedTasks).length;
  let avgScore = 0;
  if (completedTasks > 0) {
    const totalScore = Object.values(submittedTasks).reduce((acc, curr) => acc + (curr.score || 0), 0);
    avgScore = Math.round(totalScore / completedTasks);
  }

  const latestHafalan = mutabaahList.length > 0 ? mutabaahList[0] : null;

  const totalHadir = absenList.filter(a => a.status === "hadir" || a.status === "terlambat").length;
  const totalIzin = absenList.filter(a => a.status === "izin").length;
  const totalSakit = absenList.filter(a => a.status === "sakit").length;
  const kehadiranPersen = absenList.length > 0 ? Math.round((totalHadir / absenList.length) * 100) : 100;

  // Dynamic Content Styling - MTI Calm Academic M3 clean card
  const contentBgColor = "bg-m3-surface border border-m3-outline";

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-m3-onSurface mb-1">Akademik &amp; Evaluasi</h1>
          <p className="text-m3-onSurfaceVariant font-medium text-xs sm:text-sm">Tugas, mutabaah tahfidz, presensi, dan ringkasan nilai.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <Link
            href="/dashboard/siswa/jurnal?tab=jurnal"
            className="min-h-[44px] px-4 py-2 bg-m3-primary hover:bg-m3-primary/90 text-m3-onPrimary rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shadow-m3-1 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Jurnal Materi Lengkap</span>
          </Link>
          <Link
            href="/dashboard/siswa/jurnal?tab=silabus"
            className="min-h-[44px] px-4 py-2 bg-m3-secondary hover:bg-m3-secondary/90 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shadow-m3-1 cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
            <span>Silabus &amp; Tahdhir</span>
          </Link>
        </div>
      </div>

      {/* 2x2 GRID ON MOBILE, 4 COLUMNS ON DESKTOP */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
        
        {/* Card 1: Tugas & Ujian */}
        <button
          type="button"
          onClick={() => handleCardClick("tugas")}
          className={`text-left cursor-pointer rounded-2xl p-4 md:p-5 border transition-colors relative overflow-hidden flex flex-col justify-between bg-m3-surface ${
            activeSection === "tugas" 
              ? "border-m3-primary shadow-m3-2 ring-2 ring-m3-primary/20" 
              : "border-m3-outline hover:border-m3-primary/50 shadow-m3-1"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-2 md:mb-3">
              <span className="p-2 md:p-2.5 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer font-semibold">
                <BookOpen className="w-5 h-5 md:w-6 md:h-6" />
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-tertiaryContainer text-m3-onTertiaryContainer tabular-nums">
                {activeTasks.length} Aktif
              </span>
            </div>
            <h3 className="font-bold text-m3-onSurface text-sm md:text-base leading-snug">Tugas &amp; Ujian</h3>
            <p className="text-m3-onSurfaceVariant text-xs mt-1 line-clamp-1">Evaluasi pembelajaran</p>
          </div>
          <div className="mt-4 pt-3 border-t border-m3-outline flex items-center justify-between text-xs font-semibold text-m3-tertiary tabular-nums">
            <span>{completedTasks} Selesai</span>
            <span>Buka</span>
          </div>
        </button>

        {/* Card 2: Mutabaah Tahfidz */}
        <button
          type="button"
          onClick={() => handleCardClick("mutabaah")}
          className={`text-left cursor-pointer rounded-2xl p-4 md:p-5 border transition-colors relative overflow-hidden flex flex-col justify-between bg-m3-surface ${
            activeSection === "mutabaah" 
              ? "border-m3-primary shadow-m3-2 ring-2 ring-m3-primary/20" 
              : "border-m3-outline hover:border-m3-primary/50 shadow-m3-1"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-2 md:mb-3">
              <span className="p-2 md:p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold">
                <Award className="w-5 h-5 md:w-6 md:h-6" />
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                {mutabaahList.length} Setoran
              </span>
            </div>
            <h3 className="font-bold text-m3-onSurface text-sm md:text-base leading-snug">Mutabaah Tahfidz</h3>
            <p className="text-m3-onSurfaceVariant text-xs mt-1 line-clamp-1 tabular-nums">
              {latestHafalan ? `Terakhir: Juz ${latestHafalan.juz}` : "Belum ada data"}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-m3-outline flex items-center justify-between text-xs font-semibold text-m3-primary">
            <span>Lihat Riwayat</span>
            <span>Buka</span>
          </div>
        </button>

        {/* Card 3: Presensi & Izin */}
        <button
          type="button"
          onClick={() => handleCardClick("kehadiran")}
          className={`text-left cursor-pointer rounded-2xl p-4 md:p-5 border transition-colors relative overflow-hidden flex flex-col justify-between bg-m3-surface ${
            activeSection === "kehadiran" 
              ? "border-m3-primary shadow-m3-2 ring-2 ring-m3-primary/20" 
              : "border-m3-outline hover:border-m3-primary/50 shadow-m3-1"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-2 md:mb-3">
              <span className="p-2 md:p-2.5 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer font-semibold">
                <UserCheck className="w-5 h-5 md:w-6 md:h-6" />
              </span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${hasAttended ? 'bg-m3-secondaryContainer text-m3-onSecondaryContainer' : 'bg-m3-tertiaryContainer text-m3-onTertiaryContainer'}`}>
                {hasAttended ? "Sudah Hadir" : "Belum Absen"}
              </span>
            </div>
            <h3 className="font-bold text-m3-onSurface text-sm md:text-base leading-snug">Presensi &amp; Izin</h3>
            <p className="text-m3-onSurfaceVariant text-xs mt-1 line-clamp-1 tabular-nums">
              Hadir: {totalHadir} | Izin: {totalIzin + totalSakit}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-m3-outline flex items-center justify-between text-xs font-semibold text-m3-secondary tabular-nums">
            <span>{kehadiranPersen}% Kehadiran</span>
            <span>Buka</span>
          </div>
        </button>

        {/* Card 4: Statistik & Nilai */}
        <button
          type="button"
          onClick={() => handleCardClick("statistik")}
          className={`text-left cursor-pointer rounded-2xl p-4 md:p-5 border transition-colors relative overflow-hidden flex flex-col justify-between bg-m3-surface ${
            activeSection === "statistik" 
              ? "border-m3-primary shadow-m3-2 ring-2 ring-m3-primary/20" 
              : "border-m3-outline hover:border-m3-primary/50 shadow-m3-1"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-2 md:mb-3">
              <span className="p-2 md:p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold">
                <TrendingUp className="w-5 h-5 md:w-6 md:h-6" />
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                Rata-rata: {avgScore}
              </span>
            </div>
            <h3 className="font-bold text-m3-onSurface text-sm md:text-base leading-snug">Statistik Belajar</h3>
            <p className="text-m3-onSurfaceVariant text-xs mt-1 line-clamp-1">Performa akademik</p>
          </div>
          <div className="mt-4 pt-3 border-t border-m3-outline flex items-center justify-between text-xs font-semibold text-m3-primary">
            <span>Lihat Grafik</span>
            <span>Buka</span>
          </div>
        </button>

      </div>

      {/* DYNAMIC CONTENT AREA */}
      <div 
        ref={contentRef} 
        className={`w-full rounded-2xl p-4 md:p-8 shadow-m3-1 transition-colors ${contentBgColor}`}
      >
        {/* --- SECTION TUGAS --- */}
        {activeSection === "tugas" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-m3-onSurface">Daftar Tugas &amp; Ujian</h2>
              <p className="text-m3-onSurfaceVariant font-medium text-xs md:text-sm">Kerjakan tugas yang aktif tepat waktu sebelum tenggat.</p>
            </div>

            {tugasList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                <BookOpen className="w-12 h-12 mb-4 opacity-50" />
                <p className="font-semibold text-sm">Belum ada tugas atau ujian untuk kelas Anda.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tugasList.map((tugas) => {
                  const isDone = !!(submittedTasks[tugas.id] || (tugas.quizId && submittedTasks[tugas.quizId]));
                  const answer = submittedTasks[tugas.id] || (tugas.quizId ? submittedTasks[tugas.quizId] : null);
                  const title = tugas.quizTitle || tugas.title || "Tugas Belajar";
                  const categoryLabel = tugas.category || (tugas.quizId ? "Kuis Pilihan Ganda" : "Tugas Akhir Pekan (TAP)");

                  return (
                    <div key={tugas.id} className="bg-m3-surfaceLow rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between transition-colors">
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                            {categoryLabel}
                          </span>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isDone ? 'bg-m3-secondaryContainer text-m3-onSecondaryContainer' : 'bg-m3-tertiaryContainer text-m3-onTertiaryContainer'
                          }`}>
                            {isDone ? 'Selesai' : 'Belum Dikerjakan'}
                          </span>
                        </div>
                        <h4 className="font-bold text-m3-onSurface text-base mb-1">{title}</h4>
                        {tugas.temaPembahasan && (
                          <p className="text-xs font-semibold text-m3-onPrimaryContainer mb-1.5 bg-m3-primaryContainer px-2 py-0.5 rounded w-fit">
                            Tema: {tugas.temaPembahasan}
                          </p>
                        )}
                        <p className="text-m3-onSurfaceVariant text-xs mb-2">
                          Pengajar: Ustadz {tugas.teacherName || "-"}
                        </p>
                        <div className="text-xs text-m3-onSurfaceVariant flex items-center gap-1 font-medium tabular-nums">
                          <Clock className="w-3.5 h-3.5" /> Ditugaskan: {tugas.timestamp ? new Date(tugas.timestamp).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "-"}
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-m3-outline flex flex-col gap-2">
                        {isDone ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between bg-m3-secondaryContainer/60 px-3 py-2 rounded-xl border border-m3-outline/40">
                              <span className="text-xs font-semibold text-m3-onSecondaryContainer">Nilai Anda:</span>
                              <span className="text-base font-bold text-m3-secondary tabular-nums">
                                {answer.score !== undefined ? answer.score : 'Dinilai'} / 100
                              </span>
                            </div>
                            <Link 
                              href={`/dashboard/siswa/tugas/${tugas.id}?view=result`}
                              className="block w-full text-center bg-m3-surfaceContainer hover:bg-m3-surface text-m3-onSurface border border-m3-outline font-semibold py-2 rounded-xl text-xs transition-colors"
                            >
                              Lihat Hasil Jawaban
                            </Link>
                          </div>
                        ) : (
                          <Link 
                            href={`/dashboard/siswa/tugas/${tugas.id}`}
                            className="w-full text-center bg-m3-primary hover:bg-m3-primary/90 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors shadow-m3-1"
                          >
                            Mulai Kerjakan
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* --- SECTION MUTABAAH --- */}
        {activeSection === "mutabaah" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-m3-onSurface">Riwayat Mutabaah Tahfidz</h2>
              <p className="text-m3-onSurfaceVariant font-medium text-xs md:text-sm">Catatan setoran hafalan Al-Qur&apos;an Anda bersama Ustadz.</p>
            </div>

            {mutabaahList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                <Award className="w-12 h-12 mb-4 opacity-50" />
                <p className="font-semibold text-sm">Belum ada riwayat setoran tahfidz.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-m3-outline shadow-m3-1 bg-m3-surfaceLow">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="bg-m3-surfaceContainer text-m3-onSurfaceVariant text-xs md:text-sm">
                      <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Tanggal</th>
                      <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Juz / Halaman</th>
                      <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Predikat</th>
                      <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-outline">
                    {mutabaahList.map(m => (
                      <tr key={m.id} className="hover:bg-m3-surface transition-colors">
                        <td className="p-3 md:p-4 font-semibold text-m3-onSurface whitespace-nowrap text-xs md:text-sm tabular-nums">
                          {m.date ? formatIndonesianDate(m.date) : "-"}
                        </td>
                        <td className="p-3 md:p-4 text-m3-onSurface font-medium text-xs md:text-sm tabular-nums">
                          Juz {m.juz || "-"} (Hal: {m.halaman || "-"})
                        </td>
                        <td className="p-3 md:p-4">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                            {m.predikat || "Mumtaz"}
                          </span>
                        </td>
                        <td className="p-3 md:p-4 text-m3-onSurfaceVariant text-xs md:text-sm">{m.catatan || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* --- SECTION KEHADIRAN & IZIN --- */}
        {activeSection === "kehadiran" && (
          <div className="space-y-6">
            <SMADisciplineWidget />
            {/* Form Input Section */}
            <div className="bg-m3-surfaceLow rounded-2xl p-5 md:p-6 border border-m3-outline shadow-m3-1">
                <div className="flex bg-m3-surfaceContainer p-1 rounded-xl mb-6 max-w-md mx-auto border border-m3-outline">
                  <button 
                    onClick={() => setActiveAbsenTab("hadir")} 
                    className={`flex-1 py-2 rounded-lg font-semibold text-xs md:text-sm transition-colors cursor-pointer ${activeAbsenTab === 'hadir' ? 'bg-m3-surface text-m3-secondary shadow-m3-1' : 'text-m3-onSurfaceVariant'}`}
                  >
                    Hadir Belajar
                  </button>
                  <button 
                    onClick={() => setActiveAbsenTab("izin")} 
                    className={`flex-1 py-2 rounded-lg font-semibold text-xs md:text-sm transition-colors cursor-pointer ${activeAbsenTab === 'izin' ? 'bg-m3-surface text-m3-tertiary shadow-m3-1' : 'text-m3-onSurfaceVariant'}`}
                  >
                    Pengajuan Izin
                  </button>
                </div>

                <div className="max-w-xl mx-auto">
                  {activeAbsenTab === "hadir" ? (
                    <div className="flex flex-col items-center justify-center py-6">
                      {hasAttended ? (
                        <div className="text-center">
                          <CheckCircle className="w-14 h-14 text-m3-secondary mx-auto mb-3" />
                          <h3 className="text-xl font-bold text-m3-onSurface mb-1">Alhamdulillah</h3>
                          <p className="text-m3-onSurfaceVariant text-sm">Anda sudah mengisi presensi kehadiran hari ini.</p>
                        </div>
                      ) : (
                        <div className="w-full max-w-md text-center">
                          <div className="text-4xl md:text-5xl font-bold text-m3-onSurface tabular-nums mb-2">
                            {time.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                          </div>
                          <p className="text-m3-onSurfaceVariant font-medium mb-6 md:mb-8 text-sm md:text-base tabular-nums">
                            {time.toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                          </p>
                          <label className="flex items-start gap-3 p-4 bg-m3-tertiaryContainer/60 border border-m3-outline rounded-xl cursor-pointer text-left hover:bg-m3-tertiaryContainer transition-colors mb-6">
                            <input type="checkbox" checked={isSwornAbsen} onChange={(e) => setIsSwornAbsen(e.target.checked)} className="mt-1 w-5 h-5 accent-m3-tertiary" />
                            <span className="text-xs md:text-sm font-semibold text-m3-onTertiaryContainer leading-snug">
                              Saya bersumpah demi Allah bahwa saya benar-benar hadir belajar hari ini.
                            </span>
                          </label>
                          <button onClick={handleAbsen} disabled={!isSwornAbsen} className={`w-full text-white font-semibold py-3 md:py-4 rounded-xl shadow-m3-1 transition-colors flex justify-center items-center gap-2 text-sm md:text-base ${!isSwornAbsen ? 'bg-m3-surfaceContainer text-m3-onSurfaceVariant cursor-not-allowed shadow-none' : 'bg-m3-secondary hover:bg-m3-secondary/90 cursor-pointer'}`}>
                            <UserCheck className="h-5 w-5 md:h-6 md:w-6" /> Lapor Kehadiran
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleIzinSubmit}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-xs md:text-sm font-semibold text-m3-onSurface mb-1">Tanggal Mulai</label>
                          <input type="date" required className="w-full px-3 py-2 md:px-4 md:py-3 bg-m3-surface border border-m3-outline rounded-xl focus:ring-2 focus:ring-m3-primary outline-none text-base sm:text-sm text-m3-onSurface tabular-nums" value={izinData.startDate} onChange={(e) => setIzinData({ ...izinData, startDate: e.target.value })} />
                        </div>
                        <div>
                          <label className="block text-xs md:text-sm font-semibold text-m3-onSurface mb-1">Tanggal Selesai</label>
                          <input type="date" required className="w-full px-3 py-2 md:px-4 md:py-3 bg-m3-surface border border-m3-outline rounded-xl focus:ring-2 focus:ring-m3-primary outline-none text-base sm:text-sm text-m3-onSurface tabular-nums" value={izinData.endDate} onChange={(e) => setIzinData({ ...izinData, endDate: e.target.value })} />
                        </div>
                      </div>
                      <div className="mb-4">
                        <label className="block text-xs md:text-sm font-semibold text-m3-onSurface mb-2">Alasan</label>
                        <div className="flex gap-4 md:gap-6 p-3 md:p-4 bg-m3-surface border border-m3-outline rounded-xl">
                          <label className="flex items-center gap-2 cursor-pointer text-xs md:text-sm font-semibold text-m3-onSurface">
                            <input type="radio" name="reason" value="sakit" checked={izinData.reason === "sakit"} onChange={(e) => setIzinData({ ...izinData, reason: e.target.value })} className="w-4 h-4 accent-m3-primary" /> Sakit
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer text-xs md:text-sm font-semibold text-m3-onSurface">
                            <input type="radio" name="reason" value="izin" checked={izinData.reason === "izin"} onChange={(e) => setIzinData({ ...izinData, reason: e.target.value })} className="w-4 h-4 accent-m3-primary" /> Izin
                          </label>
                        </div>
                      </div>
                      <div className="mb-4">
                        <label className="block text-xs md:text-sm font-semibold text-m3-onSurface mb-1">Keterangan Singkat</label>
                        <textarea required rows={2} className="w-full px-3 py-2 md:px-4 md:py-3 bg-m3-surface border border-m3-outline rounded-xl focus:ring-2 focus:ring-m3-primary outline-none resize-none text-base sm:text-sm text-m3-onSurface" placeholder="Sakit demam..." value={izinData.description} onChange={(e) => setIzinData({ ...izinData, description: e.target.value })}></textarea>
                      </div>
                      <label className="flex items-start gap-3 p-3 md:p-4 bg-m3-tertiaryContainer/60 border border-m3-outline rounded-xl cursor-pointer text-left hover:bg-m3-tertiaryContainer transition-colors mb-6">
                         <input type="checkbox" checked={isSwornIzin} onChange={(e) => setIsSwornIzin(e.target.checked)} className="mt-1 w-5 h-5 accent-m3-tertiary" />
                         <span className="text-xs md:text-sm font-semibold text-m3-onTertiaryContainer leading-snug">Saya bersumpah bahwa izin ini jujur &amp; tidak dusta.</span>
                      </label>
                      <button type="submit" disabled={isIzinSubmitting || !isSwornIzin} className={`w-full text-white font-semibold py-3 md:py-4 rounded-xl flex justify-center items-center gap-2 shadow-m3-1 transition-colors text-sm md:text-base ${isIzinSubmitting || !isSwornIzin ? 'bg-m3-surfaceContainer text-m3-onSurfaceVariant cursor-not-allowed shadow-none' : 'bg-m3-tertiary hover:bg-m3-tertiary/90 cursor-pointer'}`}>
                        {isIzinSubmitting ? "Mengirim..." : <><Send className="h-4 w-4 md:h-5 md:w-5" /> Kirim Pengajuan Izin</>}
                      </button>
                    </form>
                  )}
                </div>
            </div>

            {/* Riwayat Kehadiran */}
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-m3-onSurface mb-4 md:mb-6 flex items-center gap-2">
                <CalendarIcon className="w-6 h-6 text-m3-secondary" /> Riwayat Kehadiran
              </h2>
              
              {absenList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                  <CalendarIcon className="w-12 h-12 mb-4 opacity-50" />
                  <p className="font-semibold text-sm">Belum ada riwayat kehadiran.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-m3-outline shadow-m3-1 bg-m3-surfaceLow">
                  <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="bg-m3-surfaceContainer text-m3-onSurfaceVariant text-xs md:text-sm">
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Tanggal</th>
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Kategori</th>
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Status</th>
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Waktu / Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-m3-outline">
                      {absenList.map(a => {
                        let badgeColor = "bg-m3-secondaryContainer text-m3-onSecondaryContainer";
                        if(a.status === 'sakit') badgeColor = "bg-m3-primaryContainer text-m3-onPrimaryContainer";
                        if(a.status === 'izin') badgeColor = "bg-m3-tertiaryContainer text-m3-onTertiaryContainer";
                        if(a.status === 'alpha') badgeColor = "bg-m3-errorContainer text-m3-onErrorContainer";
                        if(a.status === 'terlambat') badgeColor = "bg-m3-tertiaryContainer text-m3-onTertiaryContainer";

                        return (
                          <tr key={a.id} className="hover:bg-m3-surface transition-colors">
                            <td className="p-3 md:p-4 font-semibold text-m3-onSurface whitespace-nowrap text-xs md:text-sm tabular-nums">
                              {a.date ? formatIndonesianDate(a.date) : "-"}
                            </td>
                            <td className="p-3 md:p-4 text-m3-onSurfaceVariant font-medium text-xs md:text-sm">{a.category || a.className || "-"}</td>
                            <td className="p-3 md:p-4">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${badgeColor}`}>
                                {a.status}
                              </span>
                            </td>
                            <td className="p-3 md:p-4 text-m3-onSurfaceVariant font-medium text-xs md:text-sm tabular-nums">
                              {a.time ? `${a.time} WIB` : a.note || "-"}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Riwayat Pengajuan Izin */}
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-m3-onSurface mb-4 md:mb-6 flex items-center gap-2">
                <FileText className="w-6 h-6 text-m3-tertiary" /> Riwayat Pengajuan Izin / Sakit
              </h2>
              
              {izinList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                  <FileText className="w-12 h-12 mb-4 opacity-50" />
                  <p className="font-semibold text-sm">Belum ada riwayat pengajuan izin.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-m3-outline shadow-m3-1 bg-m3-surfaceLow">
                  <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="bg-m3-surfaceContainer text-m3-onSurfaceVariant text-xs md:text-sm">
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Rentang Tanggal</th>
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Alasan</th>
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Keterangan</th>
                        <th className="p-3 md:p-4 font-semibold border-b border-m3-outline">Status Persetujuan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-m3-outline">
                      {izinList.map(item => {
                        let statusColor = "bg-m3-tertiaryContainer text-m3-onTertiaryContainer";
                        let statusLabel = "Menunggu Persetujuan";
                        if (item.status === "approved" || item.status === "disetujui") {
                          statusColor = "bg-m3-secondaryContainer text-m3-onSecondaryContainer";
                          statusLabel = "Disetujui";
                        } else if (item.status === "rejected" || item.status === "ditolak") {
                          statusColor = "bg-m3-errorContainer text-m3-onErrorContainer";
                          statusLabel = "Ditolak";
                        }

                        return (
                          <tr key={item.id} className="hover:bg-m3-surface transition-colors">
                            <td className="p-3 md:p-4 font-semibold text-m3-onSurface whitespace-nowrap text-xs md:text-sm tabular-nums">
                              {item.startDate ? formatIndonesianDate(item.startDate) : "-"} s/d {item.endDate ? formatIndonesianDate(item.endDate) : "-"}
                            </td>
                            <td className="p-3 md:p-4 font-semibold capitalize text-xs md:text-sm text-m3-onSurface">
                              {item.reason || "Izin"}
                            </td>
                            <td className="p-3 md:p-4 text-m3-onSurfaceVariant text-xs md:text-sm max-w-xs truncate">
                              {item.description || "-"}
                            </td>
                            <td className="p-3 md:p-4">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
                                {statusLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}

        {/* --- SECTION STATISTIK --- */}
        {activeSection === "statistik" && (
          <div className="flex flex-col items-center justify-center py-10 md:py-20">
             <div className="w-20 h-20 md:w-24 md:h-24 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-full flex items-center justify-center mb-6">
                <BarChart3 className="w-10 h-10 md:w-12 md:h-12" />
             </div>
             <h2 className="text-2xl md:text-3xl font-bold text-m3-onSurface mb-2 text-center tabular-nums">Riwayat Nilai Rata-rata: {avgScore}</h2>
             <p className="text-m3-onSurfaceVariant font-medium text-sm md:text-base max-w-lg text-center px-4">
               Nilai ini didapatkan dari akumulasi seluruh hasil ujian dan kuis yang telah Anda kerjakan.
             </p>
          </div>
        )}

      </div>
    </div>
  );
}
