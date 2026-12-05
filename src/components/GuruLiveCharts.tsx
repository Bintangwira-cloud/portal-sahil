"use client";

import React, { useEffect, useState } from "react";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { CheckCircle, BookOpen, ClipboardList, Loader2 } from "lucide-react";
import Link from "next/link";

export function GuruLiveCharts() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  const [assignments, setAssignments] = useState<any[]>([]);
  const [journals, setJournals] = useState<any[]>([]);
  const [submissionCounts, setSubmissionCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchGuruData = async () => {
      if (!user || user.role !== "guru") return;
      const db = getDb();
      if (!db) return;

      try {
        setLoading(true);
        const qAssign = query(collection(db, "assignments"), where("teacherId", "==", user.id));
        const snapAssign = await getDocs(qAssign);
        const assigns = snapAssign.docs.map(d => ({ id: d.id, ...d.data() } as any));
        assigns.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

        const counts: Record<string, number> = {};
        for (const a of assigns) {
          const qSubs = query(collection(db, "student_answers"), where("assignmentId", "==", a.id));
          const snapSubs = await getDocs(qSubs);
          counts[a.id] = snapSubs.size;
        }

        const qJournals = query(collection(db, "daily_progress"), where("teacherName", "==", user.name));
        const snapJournals = await getDocs(qJournals);
        const jList = snapJournals.docs.map(d => ({ id: d.id, ...d.data() } as any));
        jList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

        setAssignments(assigns);
        setSubmissionCounts(counts);
        setJournals(jList);
      } catch (err) {
        console.error("Error fetching guru dashboard data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchGuruData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8 bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 mt-6">
        <Loader2 className="w-6 h-6 text-m3-primary animate-spin" strokeWidth={1.5} />
      </div>
    );
  }

  const totalAssigned = assignments.length;
  const totalSubmissions = Object.values(submissionCounts).reduce((a, b) => a + b, 0);
  const totalJournals = journals.length;

  return (
    <div className="space-y-6 mt-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-m3-surface p-5 rounded-xl border border-m3-outline shadow-m3-1 flex items-center gap-4">
          <div className="bg-m3-primaryContainer text-m3-onPrimaryContainer p-3 rounded-xl shrink-0">
            <ClipboardList className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-medium text-m3-onSurfaceVariant">Total tugas dibuat</p>
            <p className="text-2xl font-semibold text-m3-onSurface tabular-nums">{totalAssigned}</p>
          </div>
        </div>

        <div className="bg-m3-surface p-5 rounded-xl border border-m3-outline shadow-m3-1 flex items-center gap-4">
          <div className="bg-m3-secondaryContainer text-m3-onSecondaryContainer p-3 rounded-xl shrink-0">
            <CheckCircle className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-medium text-m3-onSurfaceVariant">Siswa mengerjakan</p>
            <p className="text-2xl font-semibold text-m3-onSurface tabular-nums">{totalSubmissions}</p>
          </div>
        </div>

        <div className="bg-m3-surface p-5 rounded-xl border border-m3-outline shadow-m3-1 flex items-center gap-4">
          <div className="bg-m3-tertiaryContainer text-m3-onTertiaryContainer p-3 rounded-xl shrink-0">
            <BookOpen className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-medium text-m3-onSurfaceVariant">Jurnal kelas diisi</p>
            <p className="text-2xl font-semibold text-m3-onSurface tabular-nums">{totalJournals}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-m3-surface p-6 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-semibold text-m3-onSurface text-base">Performa tugas (TAP)</h3>
            <Link
              href="/dashboard/guru/akademik?tab=tugas"
              className="text-xs font-medium text-m3-primary hover:underline px-2 py-1 rounded"
            >
              Lihat semua
            </Link>
          </div>
          <div className="space-y-3">
            {assignments.length === 0 ? (
              <p className="text-sm text-m3-onSurfaceVariant py-4 text-center">Belum ada tugas aktif yang dibuat.</p>
            ) : (
              assignments.slice(0, 5).map(a => (
                <div key={a.id} className="flex justify-between items-center p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <div className="pr-3">
                    <p className="font-medium text-m3-onSurface text-sm leading-snug">{a.quizTitle}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer px-2 py-0.5 rounded-md">{a.targetClass}</span>
                      <span className="text-xs text-m3-onSurfaceVariant">{a.temaPembahasan || "Materi umum"}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xl font-semibold text-m3-primary leading-none tabular-nums">{submissionCounts[a.id] || 0}</p>
                    <p className="text-xs text-m3-onSurfaceVariant mt-1">Selesai</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-m3-surface p-6 rounded-2xl border border-m3-outline shadow-m3-1">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-semibold text-m3-onSurface text-base">Jurnal terakhir diisi</h3>
            <Link
              href="/dashboard/guru/akademik?tab=jurnal"
              className="text-xs font-medium text-m3-primary hover:underline px-2 py-1 rounded"
            >
              Lihat semua
            </Link>
          </div>
          <div className="space-y-3">
            {journals.length === 0 ? (
              <p className="text-sm text-m3-onSurfaceVariant py-4 text-center">Belum ada jurnal capaian yang diisi.</p>
            ) : (
              journals.slice(0, 5).map(j => (
                <div key={j.id} className="p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <div className="flex justify-between items-start mb-1.5 gap-2">
                    <p className="font-medium text-m3-onSurface text-sm leading-snug">{j.subject}</p>
                    <span className="text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer px-2 py-0.5 rounded-md shrink-0">{j.className}</span>
                  </div>
                  <p className="text-xs text-m3-onSurface mb-1">{j.topic}</p>
                  <p className="text-xs text-m3-onSurfaceVariant">{new Date(j.timestamp).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
