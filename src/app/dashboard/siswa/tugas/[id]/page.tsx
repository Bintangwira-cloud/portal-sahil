"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { doc, getDoc, collection, query, where, getDocs, limit } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, CheckCircle, Clock, MessageSquare, Award, AlertCircle, BookOpen, Calendar, User, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Assignment, Quiz } from "@/types";
import {
  normalizeQuizType,
  getQuestionItemType,
  getQuestionCorrectKey,
  checkAnswerCorrectness,
} from "@/lib/utils/quiz";
import { getDiniyahPredicate } from "@/lib/constants";
import { useToast } from "@/context/ToastContext";

export default function KerjakanKuis({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [viewMode, setViewMode] = useState(false);
  const [pastResult, setPastResult] = useState<any>(null);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeSpent, setTimeSpent] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [ackChecked, setAckChecked] = useState(false);

  // Load progress dan startTime dari localStorage saat assignment termuat
  useEffect(() => {
    if (user && assignment && !viewMode) {
      const saved = localStorage.getItem(`quiz_progress_${assignment.id}_${user.id}`);
      if (saved) {
        try { 
          setAnswers(JSON.parse(saved)); 
        } catch(e) {}
      }

      const needsAck = Boolean(assignment.acknowledgementText && assignment.acknowledgementText.trim());
      const alreadyAcked = !needsAck || localStorage.getItem(`quiz_ack_${assignment.id}_${user.id}`) === "1";
      setHasAcknowledged(alreadyAcked);

      if (alreadyAcked) {
        const now = Date.now();
        const ONE_DAY_MS = 24 * 60 * 60 * 1000;
        const savedStart = localStorage.getItem(`quiz_start_${assignment.id}_${user.id}`);
        const parsedStart = savedStart ? parseInt(savedStart, 10) : NaN;
        const isValidSavedStart =
          Number.isFinite(parsedStart) &&
          parsedStart > 0 &&
          parsedStart <= now &&
          (saved ? true : now - parsedStart < ONE_DAY_MS);

        if (isValidSavedStart) {
          setStartTime(parsedStart);
        } else {
          setStartTime(now);
          localStorage.setItem(`quiz_start_${assignment.id}_${user.id}`, now.toString());
        }
      }
    }
  }, [assignment, user, viewMode]);

  // Simpan progress ke localStorage setiap ada perubahan jawaban
  useEffect(() => {
    if (user && assignment && !viewMode && Object.keys(answers).length > 0) {
      localStorage.setItem(`quiz_progress_${assignment.id}_${user.id}`, JSON.stringify(answers));
    }
  }, [answers, assignment, user, viewMode]);

  const fetchData = async () => {
    const db = getDb();
    if (!db) return;
    try {
      let aData: Assignment | null = null;
      const aDoc = await getDoc(doc(db, "assignments", params.id));
      if (aDoc.exists()) {
        aData = { id: aDoc.id, ...aDoc.data() } as Assignment;
      } else {
        // Fallback 1: check if params.id matches quizId in assignments
        const qSnap = await getDocs(query(collection(db, "assignments"), where("quizId", "==", params.id)));
        if (!qSnap.empty) {
          aData = { id: qSnap.docs[0].id, ...qSnap.docs[0].data() } as Assignment;
        } else {
          // Fallback 2: direct quiz doc
          const qDirect = await getDoc(doc(db, "quizzes", params.id));
          if (qDirect.exists()) {
            const qRaw = qDirect.data();
            aData = {
              id: qDirect.id,
              quizId: qDirect.id,
              quizTitle: qRaw.title || qRaw.subject || "Tugas & Ujian",
              subject: qRaw.subject || "",
              targetClass: qRaw.angkatan || user?.className || "",
              teacherName: qRaw.ustadzName || "Pengajar",
              teacherId: qRaw.teacherId || "unknown",
              status: "aktif",
              timestamp: Date.now()
            } as unknown as Assignment;
          }
        }
      }

      if (aData) {
        setAssignment(aData);

        const searchParams = new URLSearchParams(window.location.search);
        const isReview = searchParams.get("view") === "result";
        const isOffline = (aData as any).type === "offline";
        const studentId = user?.id || "";

        let existingResult: Record<string, any> | null = null;
        if (studentId) {
          const directAnsDoc = await getDoc(doc(db, "student_answers", `${aData.id}_${studentId}`));
          if (directAnsDoc.exists()) {
            existingResult = directAnsDoc.data();
          } else {
            let ansSnap = await getDocs(
              query(
                collection(db, "student_answers"),
                where("assignmentId", "==", aData.id),
                where("studentId", "==", studentId),
                limit(1)
              )
            );
            if (ansSnap.empty && aData.quizId) {
              ansSnap = await getDocs(
                query(
                  collection(db, "student_answers"),
                  where("quizId", "==", aData.quizId),
                  where("studentId", "==", studentId),
                  limit(1)
                )
              );
            }
            if (!ansSnap.empty) {
              existingResult = ansSnap.docs[0].data();
            }
          }
        }

        const effectiveViewMode = isReview || isOffline || Boolean(existingResult);
        if (effectiveViewMode) {
          setViewMode(true);
          if (existingResult) {
            setPastResult(existingResult);
            if (existingResult.answers) setAnswers(existingResult.answers);
          }
          try {
            localStorage.removeItem(`quiz_progress_${aData.id}_${studentId}`);
            localStorage.removeItem(`quiz_start_${aData.id}_${studentId}`);
            localStorage.removeItem(`quiz_ack_${aData.id}_${studentId}`);
          } catch {}
        }

        // Fetch sanitized quiz from secure server endpoint (Hanya untuk kuis online)
        const targetQuizId: string = (aData.quizId || aData.id || "") as string;
        if (targetQuizId && !isOffline) {
          try {
            const quizQuery = effectiveViewMode
              ? `?view=result&assignmentId=${encodeURIComponent(aData.id || params.id)}`
              : "";
            const qRes = await fetch(`/api/quiz/${targetQuizId}${quizQuery}`);
            if (qRes.ok) {
              const qData = await qRes.json();
              setQuiz(qData.quiz as Quiz);
            } else {
              const errData = await qRes.json().catch(() => ({}));
              console.error("Gagal memuat kuis dari server:", errData);
              toast.error(errData.error || "Gagal memuat soal kuis dari server. Silakan muat ulang halaman.");
            }
          } catch (fetchErr) {
            console.error("API fetch error:", fetchErr);
            toast.error("Terjadi kendala koneksi saat memuat soal kuis. Silakan periksa jaringan internet Anda.");
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) fetchData();
  }, [params.id, user]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (!loading && !viewMode && assignment && quiz && assignment.status !== "ditutup" && assignment.status !== "belum_dibuka" && hasAcknowledged && startTime > 0) {
      // Set timer to calculate accurate difference based on Date.now() instead of relying on interval count
      // This prevents tab throttling and ensures duration doesn't reset on refresh
      setTimeSpent(Math.floor((Date.now() - startTime) / 1000));
      
      timer = setInterval(() => {
        setTimeSpent(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [loading, viewMode, assignment, quiz, hasAcknowledged, startTime]);

  const handleSelectOption = (qIndex: number, val: string) => {
    if (viewMode) return;
    setAnswers(prev => ({ ...prev, [qIndex]: val }));
  };

  const handleSubmit = async () => {
    if (!user || !assignment || !quiz) return;
    if (Object.keys(answers).length < quiz.questions.length) {
      if (!confirm("Masih ada soal yang belum dijawab. Yakin ingin mengumpulkan?")) return;
    }

    setSubmitting(true);
    
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: assignment.id,
          quizId: quiz.id,
          answers: answers,
          timeSpent: timeSpent
        })
      });

      const resData = await res.json();
      if (res.status === 409 && resData.alreadySubmitted) {
        try {
          localStorage.removeItem(`quiz_progress_${assignment.id}_${user.id}`);
          localStorage.removeItem(`quiz_start_${assignment.id}_${user.id}`);
          localStorage.removeItem(`quiz_ack_${assignment.id}_${user.id}`);
        } catch {}
        toast.info(
          resData.error || "Jawaban Anda sudah tercatat sebelumnya. Menampilkan hasil ujian.",
          "Sudah Dikumpulkan"
        );
        router.replace(`/dashboard/siswa/tugas/${assignment.id}?view=result`);
        await fetchData();
        setSubmitting(false);
        return;
      }

      if (!res.ok || !resData.success) {
        throw new Error(resData.error || "Gagal mengumpulkan tugas.");
      }

      try {
        localStorage.removeItem(`quiz_progress_${assignment.id}_${user.id}`);
        localStorage.removeItem(`quiz_start_${assignment.id}_${user.id}`);
        localStorage.removeItem(`quiz_ack_${assignment.id}_${user.id}`);
      } catch (e) {}

      if (resData.needsManualGrading) {
        toast.success(
          `Alhamdulillah! Jawaban berhasil dikirim. Soal objektif dinilai otomatis (${resData.score}), dan jawaban singkat akan dikoreksi oleh Ustadz.`,
          "Tugas Terkirim"
        );
      } else {
        toast.success(`Alhamdulillah! Tugas telah berhasil dikumpulkan dengan skor: ${resData.score}`, "Tugas Terkirim");
      }
      router.push("/dashboard/siswa/tugas");
    } catch (e: any) {
      toast.error(e.message || "Gagal mengumpulkan tugas. Silakan coba lagi.");
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')} : ${m.toString().padStart(2, '0')} : ${s.toString().padStart(2, '0')}`;
  };

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return <div className="p-4 text-m3-error">Akses ditolak.</div>;

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <Link href="/dashboard/siswa/tugas" className="flex items-center gap-2 text-m3-onSurfaceVariant hover:text-m3-primary transition-colors w-fit font-semibold text-sm">
        <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Tugas
      </Link>

      {loading ? (
        <div className="text-m3-onSurfaceVariant font-medium text-sm">Memuat data...</div>
      ) : !assignment ? (
        <div className="text-m3-onErrorContainer font-semibold bg-m3-errorContainer p-6 rounded-2xl border border-m3-outline">Penugasan tidak ditemukan atau telah dihapus.</div>
      ) : (assignment as any).type === "offline" ? (
        <div className="w-full space-y-6">
          <div className="bg-m3-surface border border-m3-outline rounded-2xl p-6 sm:p-8 shadow-m3-1 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-m3-outline">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border border-m3-outline/40 ${
                    assignment.category === "Ujian"
                      ? "bg-m3-errorContainer text-m3-onErrorContainer"
                      : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                  }`}>
                    {assignment.category === "Ujian" ? "Ujian Offline / Tatap Muka" : "Tugas Offline / Tatap Muka"}
                  </span>
                  <span className="text-xs text-m3-onSurfaceVariant font-medium flex items-center gap-1 tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    {(assignment as any).date || "Tatap Muka"}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface">
                  {assignment.quizTitle}
                </h1>
                <p className="text-xs sm:text-sm font-medium text-m3-onSurfaceVariant flex items-center gap-2 flex-wrap">
                  <BookOpen className="w-4 h-4 text-m3-tertiary" />
                  <span>{assignment.subject}</span>
                  <span>&bull;</span>
                  <User className="w-4 h-4 text-m3-primary" />
                  <span>Ustadz {assignment.teacherName}</span>
                </p>
              </div>

              {pastResult && typeof pastResult.score === "number" ? (
                <div className="bg-m3-surfaceLow p-4 sm:p-5 rounded-2xl border border-m3-outline text-center min-w-[160px]">
                  <span className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Nilai Akhir
                  </span>
                  <span className={`text-3xl font-bold tabular-nums ${
                    pastResult.score >= 80 ? "text-m3-secondary" : pastResult.score >= 60 ? "text-m3-primary" : "text-m3-error"
                  }`}>
                    {pastResult.score} <span className="text-sm font-normal text-m3-onSurfaceVariant">/ 100</span>
                  </span>
                  <div className="mt-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                      {getDiniyahPredicate(pastResult.score).latin}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-m3-tertiaryContainer rounded-2xl border border-m3-outline/50 text-xs font-semibold text-m3-onTertiaryContainer">
                  Nilai Anda belum diinput atau sedang dalam proses rekap oleh Ustadz.
                </div>
              )}
            </div>

            {(pastResult?.teacherFeedback || pastResult?.answers?.notes) && (
              <div className="bg-m3-surfaceLow border border-m3-outline rounded-2xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-m3-primary">
                  <MessageSquare className="w-4 h-4" />
                  <span>Catatan &amp; Evaluasi dari Ustadz</span>
                </div>
                <p className="text-xs sm:text-sm text-m3-onSurface leading-relaxed font-medium">
                  {pastResult.teacherFeedback || pastResult.answers?.notes}
                </p>
              </div>
            )}

            {(assignment as any).notes && (
              <div className="bg-m3-surfaceLow rounded-2xl p-4 border border-m3-outline text-xs text-m3-onSurfaceVariant">
                <span className="font-semibold text-m3-onSurface block mb-1">
                  Keterangan Penilaian:
                </span>
                {(assignment as any).notes}
              </div>
            )}

            <div className="p-4 bg-m3-primaryContainer/50 border border-m3-outline rounded-2xl flex items-start gap-3 text-xs text-m3-onPrimaryContainer">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Penilaian Tatap Muka Resmi:</strong> Penilaian ini dilaksanakan secara langsung / tertulis di kelas oleh pengampu. Nilai Anda langsung dihitung dan ditampilkan pada <strong>Buku Rapot Diniyyah</strong> santri.
              </div>
            </div>
          </div>
        </div>
      ) : !quiz ? (
        <div className="text-m3-onErrorContainer font-semibold bg-m3-errorContainer p-6 rounded-2xl border border-m3-outline">Soal kuis tidak ditemukan atau telah dihapus.</div>
      ) : assignment.status === "belum_dibuka" && !viewMode ? (
        <div className="bg-m3-surfaceLow text-m3-onSurface p-6 rounded-2xl border border-m3-outline font-medium flex items-center gap-3">
          <Clock className="w-6 h-6 text-m3-primary shrink-0" />
          <div>
            <p className="font-semibold text-sm">Ujian / Tugas Belum Dibuka</p>
            <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
              Soal ini sudah disiapkan oleh Ustadz, namun belum dibuka. Silakan tunggu jadwal pelaksanaan yang diumumkan.
            </p>
          </div>
        </div>
      ) : assignment.status === "ditutup" && !viewMode ? (
        <div className="bg-m3-errorContainer text-m3-onErrorContainer p-6 rounded-2xl border border-m3-outline font-semibold flex items-center gap-3">
          <Clock className="w-6 h-6" /> Waktu pengerjaan kuis ini telah ditutup oleh Guru.
        </div>
      ) : assignment.acknowledgementText?.trim() && !viewMode && !hasAcknowledged ? (
        <div className="w-full max-w-2xl mx-auto bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
          <div className="bg-mti-navy text-white p-5 sm:p-6 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>Persetujuan Sebelum Mengerjakan</span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold leading-snug">{assignment.quizTitle}</h1>
            <p className="text-xs sm:text-sm text-white/80">
              Pengajar: Ustadz {assignment.teacherName} &bull; {quiz.questions.length} Soal
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="bg-m3-surfaceLow rounded-xl border border-m3-outline p-4 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-m3-onSurfaceVariant">
                Pernyataan Pengajar
              </h2>
              <p className="text-sm text-m3-onSurface leading-relaxed whitespace-pre-wrap">
                {assignment.acknowledgementText}
              </p>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow hover:bg-m3-surfaceContainer cursor-pointer min-h-[48px]">
              <input
                type="checkbox"
                checked={ackChecked}
                onChange={(e) => setAckChecked(e.target.checked)}
                className="w-5 h-5 mt-0.5 rounded border-m3-outline accent-mti-navy shrink-0 cursor-pointer"
              />
              <span className="text-xs sm:text-sm font-medium text-m3-onSurface leading-snug select-none">
                Saya telah membaca, memahami, dan menyetujui pernyataan di atas dengan jujur sebelum mengerjakan.
              </span>
            </label>

            <button
              type="button"
              disabled={!ackChecked}
              onClick={() => {
                if (!user || !assignment) return;
                const now = Date.now();
                try {
                  localStorage.setItem(`quiz_ack_${assignment.id}_${user.id}`, "1");
                  if (!localStorage.getItem(`quiz_start_${assignment.id}_${user.id}`)) {
                    localStorage.setItem(`quiz_start_${assignment.id}_${user.id}`, now.toString());
                  }
                } catch {}
                setStartTime((prev) => prev || now);
                setHasAcknowledged(true);
              }}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-mti-navy hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Mulai Mengerjakan</span>
            </button>
          </div>
        </div>
      ) : (
        
        <div className="flex flex-col gap-6 w-full items-start">
          
          {/* BANNER EVALUASI GURU & NILAI (Mode Review) */}
          {viewMode && (
            <div className="w-full space-y-3">
              <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-m3-primary text-white rounded-2xl shadow-m3-1">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-m3-onSurface text-base">Hasil Evaluasi &amp; Penilaian</h3>
                    <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                      {pastResult?.gradedAt 
                        ? `Telah dikoreksi dan diverifikasi oleh Ustadz ${pastResult.gradedBy || assignment.teacherName}` 
                        : pastResult?.needsManualGrading
                        ? "Soal objektif dinilai otomatis · Soal jawaban singkat menunggu koreksi Ustadz"
                        : "Penilaian otomatis sistem"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <div className="text-right">
                    <span className="text-xs font-semibold text-m3-onSurfaceVariant block">
                      {pastResult?.needsManualGrading && !pastResult?.gradedAt ? "Skor Sementara" : "Skor Akhir"}
                    </span>
                    <span className={`text-2xl font-bold tabular-nums ${
                      (pastResult?.score || 0) >= 80 ? 'text-m3-secondary' : (pastResult?.score || 0) >= 60 ? 'text-m3-primary' : 'text-m3-error'
                    }`}>
                      {pastResult?.score ?? "-"} <span className="text-sm font-normal text-m3-onSurfaceVariant">/ 100</span>
                    </span>
                  </div>
                </div>
              </div>

              {pastResult?.teacherFeedback && (
                <div className="bg-m3-tertiaryContainer/60 border border-m3-outline rounded-2xl p-4 sm:p-5 shadow-m3-1 flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-m3-tertiary text-white shrink-0 mt-0.5">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 flex-1">
                    <h4 className="font-semibold text-xs text-m3-onTertiaryContainer">
                      Catatan &amp; Evaluasi Umum dari Ustadz {pastResult.gradedBy ? `(${pastResult.gradedBy})` : ""}:
                    </h4>
                    <p className="text-xs sm:text-sm text-m3-onSurface font-medium whitespace-pre-wrap leading-relaxed">
                      {pastResult.teacherFeedback}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* HEADER SECTION (Title, Timer, Navigasi) */}
          <div className="w-full flex flex-col gap-4">
            
            <div className="flex flex-col md:flex-row gap-4 items-stretch">
              {/* Info Kuis */}
              <div className="bg-mti-navy rounded-2xl p-5 text-white shadow-m3-1 flex-1 flex flex-col justify-center">
                <h2 className="font-bold mb-2 text-lg leading-tight">{assignment.quizTitle}</h2>
                {assignment.temaPembahasan && <p className="text-sm font-medium text-white/80 mb-2">Tema: {assignment.temaPembahasan}</p>}
                <div className="flex items-center gap-2 text-sm text-white/80">
                  <span>Pengajar: Ustadz {assignment.teacherName}</span>
                </div>
              </div>

              {/* Timer / Stopwatch */}
              {!viewMode && (
                <div className="bg-mti-navy rounded-2xl p-5 text-white flex flex-col items-center justify-center shadow-m3-1 min-w-[200px]">
                  <span className="text-white/75 text-xs font-semibold mb-1 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Waktu Mengerjakan
                  </span>
                  <div className="text-2xl font-mono font-bold tabular-nums text-emerald-300">
                    {formatTime(timeSpent)}
                  </div>
                </div>
              )}

              {viewMode && pastResult && (
                <div className="bg-m3-surfaceLow rounded-2xl p-4 sm:p-5 text-m3-onSurface flex flex-col items-center justify-center border border-m3-outline min-w-[220px] gap-1">
                  <span className="text-m3-onSurfaceVariant text-xs font-semibold">Total Waktu</span>
                  <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums">
                    {formatTime(Number(pastResult.timeSpent) || 0)}
                  </div>
                  {(pastResult.submittedAt || pastResult.timestamp) && (
                    <span className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                      Dikumpulkan:{" "}
                      {new Date(pastResult.submittedAt || pastResult.timestamp).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WIB
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Navigasi Kotak Soal (Horizontal Scroll/Wrap) */}
            <div className="bg-m3-surface rounded-2xl border border-m3-outline p-5 shadow-m3-1 flex-1">
              <h3 className="font-semibold text-m3-onSurface mb-3 text-sm">Navigasi Soal</h3>
              <div className="flex flex-wrap gap-2 max-h-[150px] overflow-y-auto custom-scrollbar">
                {quiz.questions.map((_, i) => {
                  const isAnswered = !!answers[i] && String(answers[i]).trim().length > 0;
                  const isCurrent = currentQuestionIndex === i;
                  let btnClass = "w-10 h-10 rounded-xl font-semibold flex items-center justify-center border transition-colors shrink-0 tabular-nums cursor-pointer ";
                  
                  if (isCurrent) {
                     btnClass += "border-m3-primary bg-m3-primaryContainer text-m3-onPrimaryContainer shadow-m3-1";
                  } else if (isAnswered) {
                     btnClass += "border-m3-secondary bg-m3-secondaryContainer text-m3-onSecondaryContainer";
                  } else {
                     btnClass += "border-m3-outline bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-surfaceContainer";
                  }

                  return (
                    <button key={i} onClick={() => setCurrentQuestionIndex(i)} className={btnClass}>
                      {i + 1}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* KONTEN SOAL AKTIF */}
          <div className="w-full bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline flex flex-col overflow-hidden min-h-[500px]">
            {/* Header Soal */}
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-m3-outline p-6 lg:p-8 pb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer px-3 py-1 rounded-full border border-m3-outline/40 tabular-nums">
                  Soal {currentQuestionIndex + 1} dari {quiz.questions.length}
                </span>
                {(() => {
                  const activeQ = quiz.questions[currentQuestionIndex];
                  const itemType = getQuestionItemType(activeQ, quiz.quizType);
                  return (
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full border border-m3-outline/40 ${
                        itemType === "isian"
                          ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          : itemType === "bs"
                          ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                          : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                      }`}
                    >
                      {itemType === "isian"
                        ? "Jawaban Singkat (Dikoreksi Ustadz)"
                        : itemType === "bs"
                        ? "Benar / Salah"
                        : "Pilihan Ganda (A, B, C)"}
                    </span>
                  );
                })()}
              </div>
              {viewMode && (
                <span className="text-sm px-3 py-1 bg-m3-surfaceContainer border border-m3-outline rounded-full font-semibold text-m3-onSurfaceVariant flex items-center gap-2">
                   Mode Review
                </span>
              )}
            </div>

            {/* Isi Soal */}
            <div className="p-6 lg:p-8 flex-1 flex flex-col">
              {(() => {
                const q = quiz.questions[currentQuestionIndex];
                const itemType = getQuestionItemType(q, quiz.quizType);
                const detail = pastResult?.details?.[currentQuestionIndex] ?? pastResult?.details?.[String(currentQuestionIndex)];
                
                const correctAns = detail?.correctAnswer || getQuestionCorrectKey(q, quiz.quizType);
                const isBonus = !!(detail?.isBonus || q?.isBonus);
                const studentAns = answers[currentQuestionIndex] ?? pastResult?.answers?.[currentQuestionIndex] ?? pastResult?.answers?.[String(currentQuestionIndex)];
                const defaultCorrect = isBonus || (detail ? detail.isCorrect : checkAnswerCorrectness(studentAns, q, quiz.quizType));

                const corr = pastResult?.corrections?.[currentQuestionIndex] ?? pastResult?.corrections?.[String(currentQuestionIndex)];
                const isOverridden = corr?.overridden && typeof corr?.isCorrect === "boolean";
                const isQCorrect = isOverridden ? corr.isCorrect : defaultCorrect;
                const isWaitingManualGrade =
                  itemType === "isian" &&
                  !isBonus &&
                  !isOverridden &&
                  !defaultCorrect &&
                  !pastResult?.gradedAt;

                return (
                  <div className="flex-1 flex flex-col">
                    
                    {/* Hasil Review Indicator */}
                    {viewMode && (
                       <div className="flex flex-wrap items-center gap-2 mb-6">
                         {isWaitingManualGrade ? (
                           <div className="p-3.5 rounded-xl border border-m3-outline font-semibold flex items-center gap-2 w-fit bg-m3-tertiaryContainer text-m3-onTertiaryContainer text-sm">
                             <Clock className="w-5 h-5" />
                             <span>Menunggu Koreksi &amp; Penilaian Ustadz</span>
                           </div>
                         ) : (
                           <div className={`p-3.5 rounded-xl border border-m3-outline font-semibold flex items-center gap-2 w-fit text-sm ${isQCorrect ? 'bg-m3-secondaryContainer text-m3-onSecondaryContainer' : 'bg-m3-errorContainer text-m3-onErrorContainer'}`}>
                             {isQCorrect ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                             <span>{isBonus ? "Soal Bonus (Semua Siswa Mendapat Poin Penuh)" : isQCorrect ? "Jawaban Anda Benar" : "Jawaban Anda Belum Tepat"}</span>
                           </div>
                         )}
                         {isOverridden && (
                           <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline/40">
                             Telah Dikoreksi Ustadz
                           </span>
                         )}
                       </div>
                    )}

                    <h3 className="text-xl lg:text-2xl font-semibold text-m3-onSurface leading-relaxed mb-8">
                      {q.text || q.question}
                    </h3>
                    
                    <div className="space-y-4 mb-8">
                      {itemType === "isian" ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-m3-onSurfaceVariant block">
                              {viewMode ? "Jawaban Tertulis Anda:" : "Ketik Jawaban Singkat Anda:"}
                            </label>
                            <textarea
                              rows={4}
                              value={studentAns || ""}
                              disabled={viewMode}
                              onChange={(e) => handleSelectOption(currentQuestionIndex, e.target.value)}
                              placeholder="Tuliskan jawaban singkat dan jelas di sini..."
                              className="w-full p-4 rounded-2xl border border-m3-outline focus:border-m3-primary bg-m3-surfaceLow text-m3-onSurface text-base font-medium outline-none transition-colors disabled:opacity-80"
                            />
                          </div>

                          {viewMode && correctAns && (
                            <div className="p-4 rounded-2xl bg-m3-secondaryContainer/50 border border-m3-outline space-y-1">
                              <span className="text-xs font-semibold text-m3-onSecondaryContainer block">
                                Pedoman / Kunci Jawaban Ustadz:
                              </span>
                              <p className="text-sm sm:text-base font-semibold text-m3-onSurface whitespace-pre-wrap">
                                {correctAns}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : itemType === "pilgan" ? (
                        (Array.isArray(q.options) && q.options.length > 0 ? q.options : ["Pilihan A", "Pilihan B", "Pilihan C"]).map((opt: string, optIdx: number) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isSelected = studentAns === letter;
                          const isCorrect = letter === correctAns;
                          
                          let bgClass = isSelected ? 'bg-m3-primaryContainer/50 border-m3-primary' : 'hover:bg-m3-surfaceLow border-m3-outline bg-m3-surface';
                          let textClass = isSelected ? 'text-m3-onSurface font-medium' : 'text-m3-onSurface';
                          
                          if (viewMode) {
                            if (isCorrect) {
                              bgClass = 'bg-m3-secondaryContainer/60 border-m3-secondary';
                              textClass = 'text-m3-onSurface font-semibold';
                            } else if (isSelected && !isCorrect) {
                              bgClass = 'bg-m3-errorContainer/60 border-m3-error';
                              textClass = 'text-m3-onErrorContainer font-semibold';
                            } else {
                              bgClass = 'bg-m3-surface border-m3-outline opacity-60';
                            }
                          }

                          return (
                            <label key={optIdx} className={`flex items-center gap-4 p-4 lg:p-5 rounded-xl border transition-colors ${viewMode ? '' : 'cursor-pointer'} ${bgClass}`}>
                              <input 
                                type="radio" 
                                name={`q-${currentQuestionIndex}`} 
                                className="w-5 h-5 accent-m3-primary border-m3-outline"
                                checked={isSelected}
                                onChange={() => handleSelectOption(currentQuestionIndex, letter)}
                                disabled={viewMode}
                              />
                              <span className={`font-bold w-6 text-lg ${viewMode && isCorrect ? 'text-m3-secondary' : (isSelected ? 'text-m3-primary' : 'text-m3-onSurfaceVariant')}`}>{letter}.</span>
                              <span className={`flex-1 text-lg ${textClass}`}>{opt}</span>
                              {viewMode && isCorrect && <CheckCircle className="w-6 h-6 text-m3-secondary shrink-0" />}
                            </label>
                          )
                        })
                      ) : (
                        ["Benar", "Salah"].map((opt: string) => {
                          const isSelected = studentAns === opt;
                          const isCorrect = opt === correctAns;
                          
                          let bgClass = isSelected ? 'bg-m3-primaryContainer/50 border-m3-primary' : 'hover:bg-m3-surfaceLow border-m3-outline bg-m3-surface';
                          let textClass = isSelected ? 'text-m3-onSurface font-medium' : 'text-m3-onSurface';

                          if (viewMode) {
                            if (isCorrect) {
                              bgClass = 'bg-m3-secondaryContainer/60 border-m3-secondary';
                              textClass = 'text-m3-onSurface font-semibold';
                            } else if (isSelected && !isCorrect) {
                              bgClass = 'bg-m3-errorContainer/60 border-m3-error';
                              textClass = 'text-m3-onErrorContainer font-semibold';
                            } else {
                              bgClass = 'bg-m3-surface border-m3-outline opacity-60';
                            }
                          }

                          return (
                            <label key={opt} className={`flex items-center gap-4 p-4 lg:p-5 rounded-xl border transition-colors ${viewMode ? '' : 'cursor-pointer'} ${bgClass}`}>
                              <input 
                                type="radio" 
                                name={`q-${currentQuestionIndex}`} 
                                className="w-5 h-5 accent-m3-primary border-m3-outline"
                                checked={isSelected}
                                onChange={() => handleSelectOption(currentQuestionIndex, opt)}
                                disabled={viewMode}
                              />
                              <span className={`flex-1 text-lg font-semibold ${textClass}`}>{opt}</span>
                              {viewMode && isCorrect && <CheckCircle className="w-6 h-6 text-m3-secondary shrink-0" />}
                            </label>
                          )
                        })
                      )}
                    </div>

                    {/* Catatan Koreksi Guru untuk Nomor Ini */}
                    {viewMode && corr?.note && (
                      <div className="mb-6 p-4 bg-m3-primaryContainer/40 rounded-2xl border border-m3-outline text-xs sm:text-sm flex gap-3 items-start">
                        <div className="w-7 h-7 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex shrink-0 items-center justify-center mt-0.5">
                          <MessageSquare className="w-4 h-4" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <span className="font-semibold text-m3-onSurface block">
                            Catatan Koreksi Guru untuk Nomor {currentQuestionIndex + 1}:
                          </span>
                          <p className="text-m3-onSurface font-medium leading-relaxed whitespace-pre-wrap">
                            {corr.note}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Penjelasan / Pembahasan Soal */}
                    {viewMode && q.explanation && (
                      <div className="mb-6 p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline text-xs text-m3-onSurfaceVariant flex gap-3 items-start">
                        <AlertCircle className="w-4 h-4 text-m3-primary shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-m3-onSurface block mb-0.5">Penjelasan Materi:</span>
                          <p className="text-m3-onSurface leading-relaxed">
                            {q.explanation}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Tombol Navigasi Bawah */}
                    <div className="mt-auto pt-6 border-t border-m3-outline flex justify-between items-center">
                      <button 
                        onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                        disabled={currentQuestionIndex === 0}
                        className="px-5 py-2.5 rounded-xl font-semibold bg-m3-surfaceContainer text-m3-onSurface disabled:opacity-40 hover:bg-m3-surfaceLow transition-colors cursor-pointer"
                      >
                        Sebelumnya
                      </button>
                      
                      {currentQuestionIndex < quiz.questions.length - 1 ? (
                        <button 
                          onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                          className="px-5 py-2.5 rounded-xl font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          Selanjutnya
                        </button>
                      ) : (
                        !viewMode && (
                          <button
                            onClick={handleSubmit}
                            disabled={submitting}
                            className="px-6 py-2.5 bg-m3-secondary hover:bg-m3-secondary/90 text-white font-semibold rounded-xl shadow-m3-1 transition-colors disabled:opacity-70 flex items-center gap-2 cursor-pointer"
                          >
                            {submitting ? "Menyimpan..." : <><Send className="w-4 h-4" /> Selesai &amp; Kumpulkan</>}
                          </button>
                        )
                      )}
                    </div>

                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
