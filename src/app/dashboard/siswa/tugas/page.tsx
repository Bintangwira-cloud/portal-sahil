"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import {
  BookOpen,
  CheckCircle,
  CheckCircle2,
  Clock,
  User,
  Tag,
  FileQuestion,
  ChevronRight,
  MessageSquare,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { Assignment, StudentAnswer } from "@/types";
import { getEquivalentClasses, normalizeClassName } from "@/lib/constants";

export default function DaftarTugasSiswa() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [completedTasks, setCompletedTasks] = useState<Record<string, { score: number; gradedAt?: number; teacherFeedback?: string }>>({});

  const getPredicate = (score: number) => {
    if (score <= 60) return "الإعادة";
    if (score <= 70) return "مقبول";
    if (score <= 80) return "جيد";
    if (score <= 90) return "جيد جدا";
    if (score <= 99) return "ممتاز";
    return "ممتاز مرتفع";
  };

  useEffect(() => {
    const fetchData = async () => {
      const db = getDb();
      if (!db || !user) return;
      setLoading(true);

      const timeoutId = setTimeout(() => {
        setLoading(false);
      }, 5000);

      try {
        // Fetch tugas yang ditugaskan ke kelas siswa ini (dengan dukungan normalisasi kelas kanonikal)
        const userCanonicalClass = normalizeClassName(user.className || "");
        const equivalents = getEquivalentClasses(user.className || "");
        const searchClasses = Array.from(new Set([user.className || "", userCanonicalClass, ...equivalents])).filter(Boolean);

        let snapAll;
        if (searchClasses.length > 0) {
          const qSnap = query(
            collection(db, "assignments"),
            where("targetClass", "in", searchClasses.slice(0, 10))
          );
          snapAll = await getDocs(qSnap);
        } else {
          snapAll = await getDocs(query(collection(db, "assignments"), limit(50)));
        }

        let aData = snapAll.docs
          .map((d) => ({ id: d.id, ...d.data() } as Assignment))
          .filter((a) => {
            const aTarget = a.targetClass || (a as any).targetKelas || "";
            const aCanonical = normalizeClassName(aTarget);
            return (
              aCanonical === userCanonicalClass ||
              equivalents.includes(aTarget) ||
              equivalents.includes(aCanonical)
            );
          });
        aData.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        setAssignments(aData);

        // Fetch tugas mana yang sudah dikerjakan siswa ini
        const ansSnapshot = await getDocs(
          query(collection(db, "student_answers"), where("studentId", "==", user.id))
        );
        const doneData: Record<string, { score: number; gradedAt?: number; teacherFeedback?: string }> = {};
        ansSnapshot.docs.forEach(d => {
          const data = d.data();
          const taskInfo = { score: data.score, gradedAt: data.gradedAt, teacherFeedback: data.teacherFeedback };
          if (data.assignmentId) doneData[data.assignmentId] = taskInfo;
          if (data.quizId) doneData[data.quizId] = taskInfo;
        });
        setCompletedTasks(doneData);
      } catch (e) {
        console.error(e);
      } finally {
        clearTimeout(timeoutId);
        setLoading(false);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user || user.role !== "siswa") return <div className="p-4 text-m3-error">Akses ditolak.</div>;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-m3-outline">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-m3-onSurface flex items-center gap-2.5">
            <BookOpen className="h-7 w-7 text-m3-primary" />
            <span>Tugas &amp; Ujian</span>
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium mt-0.5">
            Daftar kuis interaktif, lembar kerja evaluasi, dan riwayat pengerjaan antum.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tabular-nums text-m3-onPrimaryContainer bg-m3-primaryContainer px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <FileQuestion className="w-3.5 h-3.5" />
            {assignments.length} Tugas Ditemukan
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-m3-surfaceLow border border-m3-outline h-44 rounded-2xl"></div>
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-m3-surface border border-m3-outline rounded-2xl p-12 text-center text-m3-onSurfaceVariant shadow-m3-1 flex flex-col items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-m3-secondary mb-2" />
          <h3 className="text-base font-bold text-m3-onSurface">Tidak Ada Tugas Tertunda</h3>
          <p className="text-xs text-m3-onSurfaceVariant mt-0.5">Belum ada tugas atau kuis aktif untuk kelas Anda saat ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((a) => {
            const completedData = completedTasks[a.id!] || (a.quizId ? completedTasks[a.quizId] : undefined);
            const isCompleted = !!completedData;
            const isNotOpenedYet = a.status === "belum_dibuka";
            const isClosed = a.status === "ditutup";

            return (
              <div
                key={a.id}
                className={`border border-m3-outline rounded-2xl p-5 shadow-m3-1 transition relative overflow-hidden flex flex-col justify-between min-h-[190px] ${
                  isCompleted
                    ? "bg-m3-surfaceLow"
                    : "bg-m3-surface hover:shadow-m3-2"
                }`}
              >
                {isCompleted && (
                  <div className="absolute top-0 right-0 flex items-center">
                    {completedData.gradedAt && (
                      <span className="bg-mti-navy text-white text-[11px] font-semibold px-2.5 py-1 rounded-bl-xl flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> Catatan
                      </span>
                    )}
                    <span className="bg-m3-secondary text-white text-[11px] font-semibold px-2.5 py-1 flex items-center gap-1 rounded-bl-xl">
                      <CheckCircle className="h-3 w-3" /> Selesai
                    </span>
                  </div>
                )}

                <div>
                  {/* Category & Questions Meta Chips */}
                  <div className="flex items-center gap-2 mb-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer px-2.5 py-0.5 rounded-md">
                      <BookOpen className="w-3 h-3" />
                      {a.category || "Tugas Pekanan"}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                      (a as any).type === "offline"
                        ? "text-m3-onTertiaryContainer bg-m3-tertiaryContainer"
                        : "text-m3-onSurfaceVariant bg-m3-surfaceLow border border-m3-outline"
                    }`}>
                      {(a as any).type === "offline" ? (
                        <>
                          <BookOpen className="w-3 h-3" />
                          <span>Tatap Muka / Offline</span>
                        </>
                      ) : (
                        <>
                          <FileQuestion className="w-3 h-3" />
                          <span>{a.questions?.length ? `${a.questions.length} Butir Soal` : "Essay / Penugasan"}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className={`font-bold text-base sm:text-lg mb-1 leading-snug ${isCompleted ? "text-m3-onSurfaceVariant" : "text-m3-onSurface"}`}>
                    {a.quizTitle}
                  </h3>

                  {a.temaPembahasan && (
                    <div className="flex items-center gap-1 text-xs font-semibold text-m3-onSurface mb-1.5">
                      <Tag className="w-3 h-3 text-m3-primary shrink-0" />
                      <span className="truncate">{a.temaPembahasan}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-xs text-m3-onSurfaceVariant font-medium mb-3">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>Ustadz {a.teacherName}</span>
                  </div>
                </div>

                {isCompleted ? (
                  <div className="space-y-2 mt-2 pt-3 border-t border-m3-outline">
                    <div className="bg-m3-secondaryContainer p-2.5 sm:p-3 rounded-xl border border-m3-outline flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold tabular-nums text-m3-onSecondaryContainer">
                        <Trophy className="h-4 w-4 text-m3-tertiary" />
                        <span>Nilai Anda: {completedData.score}</span>
                      </div>
                      <div className="text-sm sm:text-base font-bold text-m3-onSecondaryContainer font-arabic" dir="rtl">
                        {getPredicate(completedData.score)}
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/siswa/tugas/${a.id}?view=result`}
                      className="w-full text-center bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface font-semibold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 border border-m3-outline"
                    >
                      <span>Lihat Hasil &amp; Pembahasan</span>
                      {completedData.gradedAt && (
                        <span className="w-2 h-2 rounded-full bg-m3-primary inline-block" title="Ada catatan guru" />
                      )}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : isNotOpenedYet ? (
                  <div className="mt-2 pt-3 border-t border-m3-outline flex items-center gap-2 text-xs font-medium text-m3-onSurfaceVariant bg-m3-surfaceLow border border-m3-outline px-3 py-2 rounded-xl">
                    <Clock className="h-4 w-4 shrink-0 text-m3-primary" />
                    <span>Disiapkan Ustadz &bull; Belum dibuka</span>
                  </div>
                ) : isClosed ? (
                  <div className="mt-2 pt-3 border-t border-m3-outline flex items-center gap-1.5 text-xs font-semibold text-m3-onErrorContainer bg-m3-errorContainer px-3 py-2 rounded-xl">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>Batas Waktu Pengerjaan Sudah Ditutup</span>
                  </div>
                ) : (a as any).type === "offline" ? (
                  <div className="mt-2 pt-3 border-t border-m3-outline">
                    <Link
                      href={`/dashboard/siswa/tugas/${a.id}`}
                      className="w-full text-center bg-m3-tertiary hover:opacity-95 text-white font-semibold py-2.5 px-4 rounded-xl transition shadow-m3-1 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Lihat Info Penilaian Tatap Muka</span>
                    </Link>
                  </div>
                ) : (
                  <div className="mt-2 pt-3 border-t border-m3-outline">
                    <Link
                      href={`/dashboard/siswa/tugas/${a.id}`}
                      className="w-full text-center bg-mti-navy hover:opacity-95 text-white font-semibold py-2.5 px-4 rounded-xl transition shadow-m3-1 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                    >
                      <span>Kerjakan Sekarang</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );


}
