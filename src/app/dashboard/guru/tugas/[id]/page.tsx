"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, BarChart3, Users, Download, X, Eye, Edit2, Save, Trash2, Plus, CheckCircle, SlidersHorizontal, Copy, Check } from "lucide-react";
import Link from "next/link";
import { Assignment, StudentAnswer, Quiz } from "@/types";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import * as XLSX from "xlsx";
import { useRouter } from "next/navigation";
import { KELAS_ANGKATAN, MATA_PELAJARAN } from "@/lib/constants";
import { normalizeQuizType, getQuestionItemType, getQuestionCorrectKey, calculateQuizScore, checkAnswerCorrectness } from "@/lib/utils/quiz";
import SubmissionCorrectionModal from "@/components/quiz/SubmissionCorrectionModal";
import { useToast } from "@/context/ToastContext";
import { CopyMorph } from "@/components/ui/CopyMorph";
import { formatIndonesianDate } from "@/lib/utils/date";
import { invalidateAllCachesAction } from "@/app/actions/cached-data-actions";

export default function DetailTugas({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<StudentAnswer[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<StudentAnswer | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Edit Quiz & Assignment States
  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [editQuizTitle, setEditQuizTitle] = useState("");
  const [editSubject, setEditSubject] = useState("");
  const [editTemaPembahasan, setEditTemaPembahasan] = useState("");
  const [editTargetClass, setEditTargetClass] = useState("");
  const [isEditingQuiz, setIsEditingQuiz] = useState(false);
  const [editQuestions, setEditQuestions] = useState<any[]>([]);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditingMetadata) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsEditingMetadata(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEditingMetadata]);
  
  const handleSaveMetadata = async () => {
    if (!assignment) return;
    const db = getDb();
    if (!db) return;
    try {
      const targetQuizId = assignment.quizId || assignment.id;
      const updatedTitle = editQuizTitle.trim() || assignment.quizTitle;
      const updatedSubject = editSubject.trim() || assignment.subject || "";
      const updatedTargetClass = editTargetClass.trim() || assignment.targetClass;
      const updatedTema = editTemaPembahasan.trim();

      await updateDoc(doc(db, "assignments", assignment.id!), { 
        quizTitle: updatedTitle,
        subject: updatedSubject,
        temaPembahasan: updatedTema,
        targetClass: updatedTargetClass,
        updatedAt: Date.now()
      });

      if (targetQuizId) {
        await updateDoc(doc(db, "quizzes", targetQuizId), {
          title: updatedTitle,
          subject: updatedSubject,
          angkatan: updatedTargetClass,
          temaPembahasan: updatedTema,
          updatedAt: Date.now()
        });
      }

      setAssignment({ 
        ...assignment, 
        quizTitle: updatedTitle,
        subject: updatedSubject,
        temaPembahasan: updatedTema,
        targetClass: updatedTargetClass,
      });

      if (quiz) {
        setQuiz({
          ...quiz,
          title: updatedTitle,
          subject: updatedSubject,
          angkatan: updatedTargetClass,
          temaPembahasan: updatedTema,
        });
      }

      invalidateAllCachesAction().catch(() => undefined);
      setIsEditingMetadata(false);
      alert("Informasi tugas berhasil diperbarui!");
    } catch (e: any) {
      alert("Gagal menyimpan informasi tugas: " + e.message);
    }
  };

  const handleDeleteAssignment = async () => {
    if (!assignment) return;
    if (!confirm(`Apakah Anda yakin ingin menghapus tugas/TAP "${assignment.quizTitle}"? Tugas ini tidak akan lagi tampil di siswa.`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "assignments", assignment.id!));
      invalidateAllCachesAction().catch(() => undefined);
      alert("Tugas berhasil dihapus.");
      router.push("/dashboard/guru/tugas#history");
    } catch (e: any) {
      console.error(e);
      alert("Gagal menghapus tugas: " + (e.message || "Error"));
    }
  };

  const handleOpenEditQuiz = () => {
    try {
      setEditError(null);
      if (!quiz) {
        setEditError(`Data Kuis dengan ID ${assignment?.quizId || 'Tidak Ada'} belum dimuat atau tidak ditemukan di koleksi 'quizzes'. Assignment ID: ${assignment?.id}`);
        return;
      }
      if (!quiz.questions) {
        setEditError("Kuis ini tidak memiliki data soal (array questions kosong/undefined).");
        return;
      }
      let questionsArr = quiz.questions;
      if (!Array.isArray(questionsArr)) {
        questionsArr = Object.values(questionsArr);
      }
      setEditQuestions(JSON.parse(JSON.stringify(questionsArr)));
      setEditTargetClass(assignment?.targetClass || quiz.angkatan || "");
      setEditSubject(assignment?.subject || quiz.subject || "");
      setEditQuizTitle(assignment?.quizTitle || quiz.title || "");
      setEditTemaPembahasan(assignment?.temaPembahasan || quiz.temaPembahasan || "");
      setIsEditingQuiz(true);
    } catch(e: any) {
      console.error(e);
      setEditError("Terjadi kesalahan saat memuat soal: " + (e.message || "Unknown error"));
    }
  };

  const handleSaveQuiz = async () => {
    if (!quiz || !assignment) return;
    const targetQuizId = assignment.quizId || assignment.id;
    if (!targetQuizId) return;
    const db = getDb();
    if (!db) return;

    if (!editTargetClass.trim()) {
      alert("Target kelas tidak boleh kosong.");
      return;
    }
    if (!editSubject.trim()) {
      alert("Mata pelajaran tidak boleh kosong.");
      return;
    }
    if (!editQuizTitle.trim()) {
      alert("Judul tugas tidak boleh kosong.");
      return;
    }

    try {
      const updatedTitle = editQuizTitle.trim();
      const updatedSubject = editSubject.trim();
      const updatedTargetClass = editTargetClass.trim();
      const updatedTema = editTemaPembahasan.trim();

      // 1. Simpan dokumen quizzes
      await updateDoc(doc(db, "quizzes", targetQuizId), {
        title: updatedTitle,
        subject: updatedSubject,
        angkatan: updatedTargetClass,
        temaPembahasan: updatedTema,
        questions: editQuestions,
        updatedAt: Date.now()
      });

      // 2. Simpan dokumen assignments
      await updateDoc(doc(db, "assignments", assignment.id!), {
        quizTitle: updatedTitle,
        subject: updatedSubject,
        targetClass: updatedTargetClass,
        temaPembahasan: updatedTema,
        updatedAt: Date.now()
      });
      
      // 3. Kalkulasi ulang nilai siswa HANYA jika daftar soal berubah, dan jangan timpa hasil koreksi manual guru
      const questionsChanged =
        JSON.stringify(editQuestions) !== JSON.stringify(quiz.questions || []);

      if (questionsChanged) {
        const ansQ = query(collection(db, "student_answers"), where("assignmentId", "==", assignment.id));
        const ansSnap = await getDocs(ansQ);

        const updatePromises = ansSnap.docs.map(async (d) => {
          const data = d.data() as StudentAnswer & { gradedAt?: number };
          if (data.gradedAt) return;
          const studentRawAnswers = data.answers || {};
          const { score: finalScore, correctCount, total, details } = calculateQuizScore(
            editQuestions,
            studentRawAnswers,
            quiz.quizType
          );
          return updateDoc(doc(db, "student_answers", d.id), {
            score: finalScore,
            correctCount,
            totalQuestions: total,
            details,
            recalculatedAt: Date.now()
          });
        });

        await Promise.all(updatePromises);
      }

      invalidateAllCachesAction().catch(() => undefined);

      setQuiz({
        ...quiz,
        title: updatedTitle,
        subject: updatedSubject,
        angkatan: updatedTargetClass,
        temaPembahasan: updatedTema,
        questions: editQuestions
      });
      setAssignment({
        ...assignment,
        quizTitle: updatedTitle,
        subject: updatedSubject,
        targetClass: updatedTargetClass,
        temaPembahasan: updatedTema
      });

      setIsEditingQuiz(false);
      fetchDetail();
      alert("Informasi tugas, kelas, mapel, dan butir soal berhasil diperbarui & Nilai seluruh siswa otomatis dihitung ulang!");
    } catch (e) {
      console.error(e);
      alert("Gagal menyimpan soal.");
    }
  };

  
  const fetchDetail = async () => {
    const db = getDb();
    if (!db) return;
    try {
      let data: Assignment | null = null;
      let targetQuizId = "";

      const aDoc = await getDoc(doc(db, "assignments", params.id));
      if (aDoc.exists()) {
        data = { id: aDoc.id, ...aDoc.data() } as Assignment;
        targetQuizId = data.quizId || "";
      } else {
        // Fallback 1: check if params.id matches quizId in assignments
        const qSnap = await getDocs(query(collection(db, "assignments"), where("quizId", "==", params.id)));
        if (!qSnap.empty) {
          data = { id: qSnap.docs[0].id, ...qSnap.docs[0].data() } as Assignment;
          targetQuizId = data.quizId || "";
        } else {
          // Fallback 2: direct quiz doc
          const qDirect = await getDoc(doc(db, "quizzes", params.id));
          if (qDirect.exists()) {
            const qRaw = qDirect.data();
            data = {
              id: qDirect.id,
              quizId: qDirect.id,
              quizTitle: qRaw.title || qRaw.subject || "Tugas & Ujian",
              subject: qRaw.subject || "",
              targetClass: qRaw.angkatan || "Semua Kelas",
              teacherName: qRaw.ustadzName || "Pengajar",
              teacherId: qRaw.teacherId || "unknown",
              status: "aktif",
              timestamp: Date.now()
            } as unknown as Assignment;
            targetQuizId = qDirect.id;
          }
        }
      }

      if (data) {
        setAssignment(data);

        if (targetQuizId) {
          const qDoc = await getDoc(doc(db, "quizzes", targetQuizId));
          if (qDoc.exists()) {
            setQuiz({ id: qDoc.id, ...qDoc.data() } as Quiz);
          }
        }

        const ansRef = collection(db, "student_answers");
        const queries = [
          getDocs(query(ansRef, where("assignmentId", "==", data.id!)))
        ];
        if (targetQuizId) {
          queries.push(getDocs(query(ansRef, where("quizId", "==", targetQuizId))));
          if (targetQuizId !== data.id) {
            queries.push(getDocs(query(ansRef, where("assignmentId", "==", targetQuizId))));
          }
        }
        const snaps = await Promise.all(queries);
        const deduped = new Map<string, StudentAnswer>();
        for (const snap of snaps) {
          for (const d of snap.docs) {
            if (!deduped.has(d.id)) {
              deduped.set(d.id, { id: d.id, ...d.data() } as StudentAnswer);
            }
          }
        }
        setAnswers(Array.from(deduped.values()));
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDetail();
  }, [params.id]);

  const toggleStatus = async () => {
    if(!assignment) return;
    const db = getDb();
    if (!db) return;
    const newStatus = assignment.status === "aktif" ? "ditutup" : "aktif";
    await updateDoc(doc(db, "assignments", assignment.id!), { status: newStatus });
    setAssignment({...assignment, status: newStatus});
  };

  const handleExport = () => {
    if(!assignment) return;
    const exportData = answers.map(a => ({
      "NIS/ID": a.studentId,
      "Nama Siswa": a.studentName,
      "Kelas": a.className,
      "Waktu Submit": new Date(a.submittedAt || a.timestamp || Date.now()).toLocaleString("id-ID"),
      "Nilai Otomatis": a.score
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, "Nilai");
    XLSX.writeFile(wb, `Nilai_${assignment.quizTitle}.xlsx`);
  };

  const copyAssignmentReminder = (a: Assignment | null, quizData?: Quiz | null) => {
    if (!a) return;
    const isExam =
      (a.category || "").toLowerCase().includes("ujian") ||
      (a.quizTitle || "").toLowerCase().includes("ujian");
    const labelType = isExam ? "UJIAN" : "TUGAS";
    const origin = typeof window !== "undefined" ? window.location.origin : "https://portal-sahil.vercel.app";
    const studentUrl = `${origin}/dashboard/siswa/tugas/${a.id}`;
    const statusText = a.status === "ditutup" ? "Ditutup" : "Sedang Dibuka / Aktif";

    let text = `📢 *PENGUMUMAN ${labelType} - PORTAL SAHIL*\n\n` +
      `Bismillah,\n` +
      `Diberitahukan kepada seluruh santriwan/santriwati kelas *${a.targetClass}*:\n\n` +
      `📌 *${labelType}:* ${a.quizTitle || "Tugas Belajar"}\n` +
      `🏫 *Kelas:* ${a.targetClass}\n`;

    if (a.temaPembahasan && a.temaPembahasan !== a.quizTitle) {
      text += `🎯 *Tema:* ${a.temaPembahasan}\n`;
    }

    if ((a as any).deadline) {
      text += `⏳ *Batas Waktu:* ${formatIndonesianDate((a as any).deadline)}\n`;
    }

    text += `🔒 *Status:* ${statusText}\n\n` +
      `Silakan login dan kerjakan melalui tautan berikut:\n` +
      `🔗 ${studentUrl}\n\n` +
      `_Baarakallahu fiikum. Kerjakan dengan jujur dan sungguh-sungguh._`;

    navigator.clipboard.writeText(text);
    setCopiedId(a.id || "assignment");
    toast.success(`Format pengumuman ${labelType.toLowerCase()} berhasil disalin ke clipboard!`, "Pesan WA Siap Kirim");
    setTimeout(() => setCopiedId(null), 2500);
  };

  if (!user || (user.role !== "guru" && user.role !== "wali_kelas" && user.role !== "admin")) return <div className="p-4 text-red-500">Akses ditolak.</div>;

  // Chart Data preparation
  let chartData: any[] = [];
  if (answers.length > 0) {
    const ranges = {
      "0-20": 0, "21-40": 0, "41-60": 0, "61-80": 0, "81-100": 0
    };
    answers.forEach(a => {
      if (a.score <= 20) ranges["0-20"]++;
      else if (a.score <= 40) ranges["21-40"]++;
      else if (a.score <= 60) ranges["41-60"]++;
      else if (a.score <= 80) ranges["61-80"]++;
      else ranges["81-100"]++;
    });
    chartData = Object.keys(ranges).map(k => ({ range: k, count: ranges[k as keyof typeof ranges] }));
  }

  const formatDuration = (secs?: number) => {
    if (secs === undefined) return "-";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  if (isEditingQuiz && quiz) {
    return (
      <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline p-6 sm:p-10 space-y-6">
        <div className="flex justify-between items-center pb-4 border-b border-m3-outline">
          <div>
            <h1 className="text-2xl font-bold text-m3-onSurface flex items-center gap-2">
              <Edit2 className="w-6 h-6 text-m3-primary" /> Edit Penugasan, Kelas, Mapel &amp; Butir Soal
            </h1>
            <p className="text-m3-onSurfaceVariant text-xs sm:text-sm mt-1">Perubahan informasi tugas dan butir soal akan langsung disinkronkan &amp; nilai siswa dihitung ulang.</p>
          </div>
          <button
            onClick={() => setIsEditingQuiz(false)}
            aria-label="Tutup editor soal"
            className="text-m3-onSurfaceVariant hover:text-m3-error transition-colors p-2 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form Pengaturan Penugasan (Kelas, Mapel, Judul, Tema) */}
        <div className="bg-m3-surfaceLow p-5 rounded-2xl border border-m3-outline space-y-4">
          <div className="flex items-center gap-2 text-m3-primary font-semibold text-xs">
            <SlidersHorizontal className="w-4 h-4 text-m3-primary" />
            <span>Pengaturan Penugasan (Kelas, Mapel &amp; Tema)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Target Kelas */}
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1.5">
                Target Kelas yang Ditugaskan <span className="text-m3-error">*</span>
              </label>
              <select
                value={editTargetClass}
                onChange={(e) => setEditTargetClass(e.target.value)}
                className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary transition"
              >
                <option value="Semua Kelas">Semua Kelas</option>
                <optgroup label="Sekolah Menengah Atas (SMA)">
                  {KELAS_ANGKATAN.filter((k) => k.startsWith("SMA")).map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </optgroup>
                <optgroup label="Ma'had Ta'shil Ilmu (MTI)">
                  {KELAS_ANGKATAN.filter((k) => k.startsWith("MTI")).map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </optgroup>
                <optgroup label="Kuttab Marwah">
                  {KELAS_ANGKATAN.filter((k) => k.startsWith("Marwah")).map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </optgroup>
                <optgroup label="Sekolah Dasar (SD)">
                  {KELAS_ANGKATAN.filter((k) => k.startsWith("SD")).map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </optgroup>
                <optgroup label="Taman Kanak-Kanak (TK)">
                  {KELAS_ANGKATAN.filter((k) => k.startsWith("TK")).map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </optgroup>
                <optgroup label="Lainnya">
                  <option value="Alumni">Alumni</option>
                  <option value="Lainnya">Lainnya</option>
                </optgroup>
              </select>
            </div>

            {/* 2. Mata Pelajaran */}
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1.5">
                Mata Pelajaran (Mapel) <span className="text-m3-error">*</span>
              </label>
              <input
                type="text"
                list="daftar-mapel-tugas-detail"
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
                placeholder="Pilih atau ketik mata pelajaran..."
                className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary transition"
              />
              <datalist id="daftar-mapel-tugas-detail">
                {MATA_PELAJARAN.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>

            {/* 3. Judul Tugas */}
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1.5">
                Judul Tugas / Kuis <span className="text-m3-error">*</span>
              </label>
              <input
                type="text"
                value={editQuizTitle}
                onChange={(e) => setEditQuizTitle(e.target.value)}
                placeholder="Contoh: Tugas Akhir Pekan Fiqih"
                className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary transition"
              />
            </div>

            {/* 4. Tema Pembahasan */}
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1.5">
                Tema / Bab Pembahasan
              </label>
              <input
                type="text"
                value={editTemaPembahasan}
                onChange={(e) => setEditTemaPembahasan(e.target.value)}
                placeholder="Contoh: Bab 1 - Rukun Islam & Syahadat"
                className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary transition"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {Array.isArray(editQuestions) && editQuestions.map((q, i) => (
            <div key={i} className="bg-m3-surfaceLow p-5 rounded-xl border border-m3-outline relative">
              <div className="absolute top-4 right-4 flex gap-2">
                <button
                  onClick={() => {
                    const newQ = [...editQuestions];
                    newQ.splice(i, 1);
                    setEditQuestions(newQ);
                  }}
                  aria-label={`Hapus soal ${i + 1}`}
                  className="p-1.5 bg-m3-surface text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer rounded border border-m3-outline cursor-pointer"
                >
                  <Trash2 className="w-4 h-4"/>
                </button>
              </div>
              
              <div className="mb-4 pr-12">
                <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-2 tabular-nums">Soal {i + 1}</label>
                <textarea 
                  value={q.text || q.question || ""} 
                  onChange={(e) => {
                    const newQ = [...editQuestions];
                    newQ[i].text = e.target.value;
                    newQ[i].question = e.target.value;
                    setEditQuestions(newQ);
                  }}
                  className="w-full border border-m3-outline bg-m3-surface text-m3-onSurface p-3 rounded-lg text-base sm:text-sm focus:border-m3-primary outline-none min-h-[80px]"
                />
                
                <label className="flex items-center gap-2 mt-3 p-2.5 bg-m3-tertiaryContainer/60 text-m3-onTertiaryContainer border border-m3-outline rounded-lg cursor-pointer w-fit hover:opacity-90 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={q.isBonus || false} 
                    onChange={(e) => {
                      const newQ = [...editQuestions];
                      newQ[i].isBonus = e.target.checked;
                      setEditQuestions(newQ);
                    }}
                    className="w-4 h-4 text-m3-tertiary rounded border-m3-outline"
                  />
                  <span className="text-sm font-semibold">Jadikan Soal Bonus (Semua siswa dapat poin penuh)</span>
                </label>
              </div>

              {(() => {
                const type = getQuestionItemType(q, quiz.quizType);
                const correctKey = getQuestionCorrectKey(q, type);

                if (type === "pilgan") {
                  const opts = Array.isArray(q.options) && q.options.length > 0 ? q.options : ["Pilihan A", "Pilihan B", "Pilihan C"];
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-m3-onSurfaceVariant">
                          Pilihan Jawaban ({opts.length} Opsi) &amp; Kunci:
                        </span>
                        <div className="flex items-center gap-3">
                          {opts.length > 3 && (
                            <button
                              type="button"
                              onClick={() => {
                                const newQ = [...editQuestions];
                                newQ[i].options = opts.slice(0, 3);
                                if (newQ[i].correctIndex >= 3) {
                                  newQ[i].correctIndex = 0;
                                  newQ[i].correctAnswer = "A";
                                  newQ[i].answer = "A";
                                }
                                setEditQuestions(newQ);
                              }}
                              className="text-xs font-semibold text-m3-tertiary hover:underline cursor-pointer"
                            >
                              Jadikan 3 Opsi (A-B-C)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const newQ = [...editQuestions];
                              if (!Array.isArray(newQ[i].options)) newQ[i].options = [...opts];
                              if (newQ[i].options.length < 5) {
                                newQ[i].options.push(`Pilihan ${String.fromCharCode(65 + newQ[i].options.length)}`);
                                setEditQuestions(newQ);
                              }
                            }}
                            className="text-xs font-semibold text-m3-primary hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Tambah Opsi
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {opts.map((opt: string, optIdx: number) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isCorrect = correctKey === letter;
                          return (
                            <div
                              key={optIdx}
                              className={`flex items-center gap-3 p-3 border rounded-xl transition-colors bg-m3-surface ${
                                isCorrect ? "border-m3-secondary bg-m3-secondaryContainer/30" : "border-m3-outline"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  const newQ = [...editQuestions];
                                  newQ[i].correctIndex = optIdx;
                                  newQ[i].correctAnswer = letter;
                                  newQ[i].answer = letter;
                                  setEditQuestions(newQ);
                                }}
                                className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${
                                  isCorrect ? "bg-m3-secondary text-m3-onSecondary shadow-m3-1" : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-primaryContainer"
                                }`}
                                title="Klik untuk jadikan kunci jawaban"
                              >
                                {letter}
                              </button>
                              <input
                                type="text"
                                value={opt || ""}
                                onChange={(e) => {
                                  const newQ = [...editQuestions];
                                  if (!Array.isArray(newQ[i].options)) newQ[i].options = [...opts];
                                  newQ[i].options[optIdx] = e.target.value;
                                  setEditQuestions(newQ);
                                }}
                                placeholder={`Teks opsi ${letter}`}
                                className="flex-1 bg-transparent border-b border-transparent focus:border-m3-primary outline-none text-base sm:text-sm font-medium text-m3-onSurface"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                } else if (type === "bs") {
                  return (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-m3-onSurfaceVariant block">
                        Kunci Jawaban Benar / Salah:
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {["Benar", "Salah"].map((opt) => {
                          const isCorrect = correctKey === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                const newQ = [...editQuestions];
                                const isTrueBool = opt === "Benar";
                                newQ[i].isTrue = isTrueBool;
                                newQ[i].correctAnswer = opt;
                                newQ[i].answer = isTrueBool;
                                setEditQuestions(newQ);
                              }}
                              className={`p-3.5 rounded-xl font-semibold text-sm border-2 flex items-center justify-center gap-2 transition cursor-pointer ${
                                isCorrect
                                  ? opt === "Benar"
                                    ? "border-m3-secondary bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                    : "border-m3-error bg-m3-errorContainer text-m3-onErrorContainer"
                                  : "border-m3-outline bg-m3-surface text-m3-onSurfaceVariant hover:bg-m3-surfaceLow"
                              }`}
                            >
                              <span className={`w-3 h-3 rounded-full ${isCorrect ? (opt === "Benar" ? "bg-m3-secondary" : "bg-m3-error") : "bg-m3-outline"}`} />
                              <span>{opt}</span>
                              {isCorrect && <CheckCircle className="w-4 h-4 ml-1" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div className="space-y-2 bg-m3-tertiaryContainer/40 p-4 rounded-xl border border-m3-outline">
                      <label className="text-xs font-semibold text-m3-onTertiaryContainer block">
                        Pedoman / Kunci Jawaban Singkat Ustadz:
                      </label>
                      <input
                        type="text"
                        value={correctKey || q.expectedAnswer || (typeof q.answer === "string" ? q.answer : "")}
                        onChange={(e) => {
                          const newQ = [...editQuestions];
                          newQ[i].expectedAnswer = e.target.value;
                          newQ[i].correctAnswer = e.target.value;
                          newQ[i].answer = e.target.value;
                          setEditQuestions(newQ);
                        }}
                        placeholder="Ketik pedoman jawaban singkat untuk pegangan Ustadz saat mengoreksi..."
                        className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-sm font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                      />
                    </div>
                  );
                }
              })()}
            </div>
          ))}
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button 
              onClick={() => {
                setEditQuestions([
                  ...editQuestions,
                  { type: "mc", text: "Soal Pilihan Ganda Baru", question: "Soal Pilihan Ganda Baru", options: ["Opsi A", "Opsi B", "Opsi C"], correctIndex: 0, correctAnswer: "A", answer: "A" },
                ]);
              }}
              className="bg-m3-primaryContainer/50 hover:bg-m3-primaryContainer text-m3-onPrimaryContainer border border-dashed border-m3-outline p-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4"/> + Pilgan (A, B, C)
            </button>
            <button 
              onClick={() => {
                setEditQuestions([
                  ...editQuestions,
                  { type: "tf", text: "Soal Benar/Salah Baru", question: "Soal Benar/Salah Baru", isTrue: true, correctAnswer: "Benar", answer: true },
                ]);
              }}
              className="bg-m3-secondaryContainer/50 hover:bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-dashed border-m3-outline p-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4"/> + Benar / Salah
            </button>
            <button 
              onClick={() => {
                setEditQuestions([
                  ...editQuestions,
                  { type: "short", text: "Soal Jawaban Singkat Baru", question: "Soal Jawaban Singkat Baru", expectedAnswer: "", correctAnswer: "", answer: "" },
                ]);
              }}
              className="bg-m3-tertiaryContainer/50 hover:bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-dashed border-m3-outline p-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4"/> + Jawaban Singkat
            </button>
          </div>
        </div>
        
        <div className="mt-8 pt-6 border-t border-m3-outline flex justify-end gap-3">
          <button onClick={() => setIsEditingQuiz(false)} className="px-5 py-2.5 rounded-xl font-semibold text-m3-onSurface bg-m3-surfaceLow border border-m3-outline hover:bg-m3-outline/20 transition-colors cursor-pointer">Batal</button>
          <button onClick={handleSaveQuiz} className="px-6 py-2.5 rounded-xl font-semibold text-m3-onSecondary bg-m3-secondary hover:opacity-90 transition-colors flex items-center gap-2 shadow-m3-1 cursor-pointer">
            <Save className="w-5 h-5" /> Simpan Perubahan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      <Link 
        href={user.role === "admin" ? "/dashboard/admin/arsip-pembelajaran" : "/dashboard/guru/tugas#history"} 
        className="flex items-center gap-2 text-m3-onSurfaceVariant hover:text-m3-primary transition w-fit font-semibold text-sm"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke {user.role === "admin" ? "Arsip Pembelajaran" : "Riwayat"}
      </Link>

      {loading ? (
        <div className="text-m3-onSurfaceVariant text-sm">Memuat detail tugas...</div>
      ) : !assignment ? (
        <div className="text-m3-error font-semibold">Tugas tidak ditemukan.</div>
      ) : (
        <>
          <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-m3-onSurface">{assignment.quizTitle}</h1>
              {assignment.temaPembahasan && (
                <div className="text-sm font-medium text-m3-onSurfaceVariant mt-2 bg-m3-surfaceLow border border-m3-outline w-fit px-2.5 py-1 rounded-md">Tema: {assignment.temaPembahasan}</div>
              )}
              <p className="text-m3-onSurfaceVariant text-sm mt-2 tabular-nums">Ditugaskan ke: <strong className="text-m3-onSurface">{assignment.targetClass}</strong> • Terkumpul: {answers.length} Siswa</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                onClick={() => copyAssignmentReminder(assignment, quiz)}
                className="bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer border border-m3-outline px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition"
                title="Salin Pesan Pengumuman WhatsApp Siap Kirim"
              >
                <CopyMorph
                  copied={copiedId === assignment.id}
                  label="Salin WA"
                  copiedLabel="Tersalin"
                  iconClassName="h-4 w-4"
                />
              </button>

              <button 
                onClick={() => { 
                  setEditQuizTitle(assignment.quizTitle || quiz?.title || "");
                  setEditSubject(assignment.subject || quiz?.subject || "");
                  setEditTemaPembahasan(assignment.temaPembahasan || quiz?.temaPembahasan || ""); 
                  setEditTargetClass(assignment.targetClass || quiz?.angkatan || "");
                  setIsEditingMetadata(true); 
                }} 
                className="bg-m3-surfaceLow hover:bg-m3-outline/20 text-m3-onSurface border border-m3-outline px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer"
                title="Edit Info Kelas, Mapel, Judul & Tema"
              >
                <Edit2 className="h-4 w-4" /> Edit Info &amp; Kelas
              </button>
              <button onClick={toggleStatus} className={`px-4 py-2 rounded-lg font-semibold text-sm border border-m3-outline cursor-pointer ${assignment.status === 'aktif' ? 'bg-m3-tertiaryContainer text-m3-onTertiaryContainer hover:opacity-90' : 'bg-m3-secondaryContainer text-m3-onSecondaryContainer hover:opacity-90'}`}>
                {assignment.status === 'aktif' ? "Tutup Pengerjaan" : "Buka Pengerjaan"}
              </button>
              <button onClick={handleExport} className="bg-mti-navy hover:bg-mti-navy/90 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer">
                <Download className="h-4 w-4" /> Export Excel
              </button>
              <button onClick={handleOpenEditQuiz} className="bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer border border-m3-outline px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer">
                <Edit2 className="h-4 w-4" /> Edit Soal
              </button>
              <button onClick={handleDeleteAssignment} className="bg-m3-error hover:opacity-90 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 shadow-m3-1 cursor-pointer" title="Hapus Tugas">
                <Trash2 className="h-4 w-4" /> Hapus Tugas
              </button>
            </div>
          </div>

          {editError && (
            <div className="bg-m3-errorContainer border border-m3-outline text-m3-onErrorContainer p-4 rounded-xl text-sm">
              <strong>Error Buka Edit Soal:</strong> {editError}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Chart Distribusi Nilai */}
            <div className="md:col-span-1 bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline p-6">
              <h2 className="text-lg font-bold text-m3-onSurface mb-4 flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-m3-primary" /> Distribusi Nilai
              </h2>
              {answers.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-m3-onSurfaceVariant text-sm">Belum ada data nilai</div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <XAxis dataKey="range" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.range === "81-100" ? "#2E6B47" : entry.range === "0-20" ? "#BA1A1A" : "#0061A4"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Tabel Siswa */}
            <div className="md:col-span-2 bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden flex flex-col">
              <div className="p-4 bg-m3-surfaceLow border-b border-m3-outline font-semibold text-m3-onSurface flex items-center gap-2">
                <Users className="h-5 w-5" /> Daftar Siswa Mengerjakan
              </div>
              <div className="overflow-x-auto flex-1 max-h-[400px]">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="sticky top-0 bg-m3-surfaceLow z-10">
                    <tr className="text-m3-onSurfaceVariant border-b border-m3-outline">
                      <th className="p-4 font-semibold">Nama Siswa</th>
                      <th className="p-4 font-semibold">Waktu Pengumpulan</th>
                      <th className="p-4 font-semibold text-center">Durasi</th>
                      <th className="p-4 font-semibold text-center">Skor</th>
                      <th className="p-4 font-semibold text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {answers.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-m3-onSurfaceVariant">Belum ada siswa yang mengerjakan tugas ini.</td></tr>
                    ) : (
                      answers.map(ans => (
                        <tr key={ans.id} className="border-b border-m3-outline hover:bg-m3-surfaceLow transition-colors">
                          <td className="p-4 font-medium text-m3-onSurface">
                            {ans.studentName} <span className="block text-xs font-normal text-m3-onSurfaceVariant">{ans.studentId}</span>
                          </td>
                          <td className="p-4 text-m3-onSurfaceVariant tabular-nums">{new Date(ans.submittedAt || ans.timestamp || Date.now()).toLocaleString("id-ID")}</td>
                          <td className="p-4 text-center text-m3-onSurfaceVariant font-mono text-xs tabular-nums">{formatDuration(ans.timeSpent)}</td>
                          <td className="p-4 text-center">
                            <div className="flex flex-col items-center gap-1">
                              <span className={`inline-flex items-center justify-center h-8 w-12 rounded font-bold tabular-nums ${ans.score >= 70 ? 'bg-m3-secondaryContainer text-m3-onSecondaryContainer' : 'bg-m3-errorContainer text-m3-onErrorContainer'}`}>
                                {ans.score}
                              </span>
                              {ans.gradedAt && (
                                <span className="text-[10px] font-semibold text-m3-onSecondaryContainer bg-m3-secondaryContainer px-1.5 py-0.5 rounded border border-m3-outline">
                                  Terkoreksi
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-center">
                             <button 
                               onClick={() => setSelectedAnswer(ans)}
                               className="px-3 py-1.5 text-xs font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer hover:opacity-90 rounded-xl transition flex items-center gap-1.5 mx-auto cursor-pointer"
                               title="Periksa & Beri Koreksi Jawaban"
                             >
                               <Eye className="w-3.5 h-3.5" />
                               <span>Periksa &amp; Koreksi</span>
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
        </>
      )}

      {/* Modal Edit Metadata */}
      {isEditingMetadata && (
        <div
          className="fixed inset-0 bg-m3-background/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-metadata-title"
          onClick={() => setIsEditingMetadata(false)}
        >
          <div
            className="bg-m3-surface border border-m3-outline rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-m3-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="modal-edit-metadata-title" className="font-bold text-lg text-m3-onSurface flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-m3-primary" />
                <span>Edit Informasi &amp; Pengaturan Tugas</span>
              </h3>
              <button
                onClick={() => setIsEditingMetadata(false)}
                aria-label="Tutup modal edit informasi"
                className="text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Target Kelas */}
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Target Kelas yang Ditugaskan <span className="text-m3-error">*</span>
                </label>
                <select 
                  value={editTargetClass} 
                  onChange={(e) => setEditTargetClass(e.target.value)}
                  className="w-full border border-m3-outline p-2.5 rounded-xl outline-none font-semibold text-base sm:text-xs focus:border-m3-primary bg-m3-surfaceLow text-m3-onSurface"
                >
                  <option value="Semua Kelas">Semua Kelas</option>
                  <optgroup label="Sekolah Menengah Atas (SMA)">
                    {KELAS_ANGKATAN.filter((k) => k.startsWith("SMA")).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Ma'had Ta'shil Ilmu (MTI)">
                    {KELAS_ANGKATAN.filter((k) => k.startsWith("MTI")).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Kuttab Marwah">
                    {KELAS_ANGKATAN.filter((k) => k.startsWith("Marwah")).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Sekolah Dasar (SD)">
                    {KELAS_ANGKATAN.filter((k) => k.startsWith("SD")).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Taman Kanak-Kanak (TK)">
                    {KELAS_ANGKATAN.filter((k) => k.startsWith("TK")).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Lainnya">
                    <option value="Alumni">Alumni</option>
                    <option value="Lainnya">Lainnya</option>
                  </optgroup>
                </select>
                <p className="text-[11px] text-m3-onSurfaceVariant mt-1">Ubah kelas jika salah memilih kelas target saat membuat tugas.</p>
              </div>

              {/* Mata Pelajaran */}
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Mata Pelajaran (Mapel) <span className="text-m3-error">*</span>
                </label>
                <input 
                  type="text"
                  list="daftar-mapel-metadata"
                  value={editSubject} 
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface p-2.5 rounded-xl outline-none focus:border-m3-primary text-base sm:text-xs font-semibold"
                  placeholder="Pilih atau ketik mata pelajaran..."
                />
                <datalist id="daftar-mapel-metadata">
                  {MATA_PELAJARAN.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              {/* Judul Tugas */}
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">
                  Judul Tugas / Kuis <span className="text-m3-error">*</span>
                </label>
                <input 
                  type="text" 
                  value={editQuizTitle} 
                  onChange={(e) => setEditQuizTitle(e.target.value)}
                  className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface p-2.5 rounded-xl outline-none focus:border-m3-primary text-base sm:text-xs font-semibold"
                  placeholder="Contoh: Tugas Akhir Pekan Fiqih"
                />
              </div>

              {/* Tema Pembahasan */}
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Tema / Bab Pembahasan</label>
                <input 
                  type="text" 
                  value={editTemaPembahasan} 
                  onChange={(e) => setEditTemaPembahasan(e.target.value)}
                  className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface p-2.5 rounded-xl outline-none focus:border-m3-primary text-base sm:text-xs font-semibold"
                  placeholder="Contoh: Bab 1 - Rukun Islam & Syahadat"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-m3-outline">
              <button onClick={() => setIsEditingMetadata(false)} className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline font-semibold text-xs rounded-xl hover:bg-m3-outline/20 cursor-pointer">Batal</button>
              <button onClick={handleSaveMetadata} className="px-5 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold text-xs rounded-xl shadow-m3-1 cursor-pointer">Simpan Perubahan</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KOREKSI & DETAIL JAWABAN SISWA */}
      <SubmissionCorrectionModal
        isOpen={!!selectedAnswer}
        onClose={() => setSelectedAnswer(null)}
        answer={selectedAnswer}
        quiz={quiz}
        onSaved={(updated) => {
          setAnswers((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
          setSelectedAnswer(updated);
        }}
      />
    </div>
  );
}
