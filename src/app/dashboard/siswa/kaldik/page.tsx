"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { Calendar } from "lucide-react";
import { KaldikEvent } from "@/types";
import YearlyCalendar from "@/components/YearlyCalendar";

export default function SiswaKaldik() {
  const { user } = useAuth();
  const [events, setEvents] = useState<KaldikEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      const q = query(collection(db, "kaldik"), orderBy("startDate", "asc"));
      const querySnapshot = await getDocs(q);
      const data: KaldikEvent[] = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as KaldikEvent);
      });
      setEvents(data);
    } catch (error) {
      console.error("Error fetching kaldik:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return <div className="p-4 text-m3-error">Akses ditolak.</div>;

  return (
    <div className="pb-10 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
              <Calendar className="h-6 w-6" />
            </div>
            <span>Kalender Akademik</span>
          </h1>
          <p className="text-xs sm:text-sm text-m3-onSurfaceVariant mt-1">
            Pekan efektif KBM, agenda dauroh, dan libur ma&apos;had.
          </p>
        </div>
      </div>

      <div className="w-full">
        {loading ? (
          <div className="py-16 text-center text-m3-onSurfaceVariant">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-m3-secondary mx-auto mb-3"></div>
            <p className="text-xs font-semibold">Memuat data kalender akademik...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 text-center text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 p-6">
            <Calendar className="w-10 h-10 mx-auto mb-2 text-m3-onSurfaceVariant/40" />
            <p className="text-sm font-semibold text-m3-onSurface">Belum ada agenda akademik yang tersimpan.</p>
          </div>
        ) : (
          <YearlyCalendar events={events} />
        )}
      </div>
    </div>
  );
}
