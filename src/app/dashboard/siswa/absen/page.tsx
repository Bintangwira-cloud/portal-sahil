"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { getDb } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, doc, setDoc, writeBatch } from "firebase/firestore";
import { UserCheck, CheckCircle, Clock, Calendar, FileText, Send, AlertCircle } from "lucide-react";
import { getWIBDateString, getWIBTimeString, formatIndonesianDate } from "@/lib/utils/date";
import { normalizeClassName } from "@/lib/constants";
import { resolveMtiAttendanceRecord, getTriangulationBadgeMeta } from "@/lib/utils/mti-attendance";
import { useToast } from "@/context/ToastContext";
import { SMADisciplineWidget } from "@/components/SMADisciplineWidget";

export default function AbsensiSiswa() {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"hadir" | "izin">("hadir");
  const [loading, setLoading] = useState(true);
  
  // State Absensi Harian
  const [hasAttended, setHasAttended] = useState(false);
  const [todayRecord, setTodayRecord] = useState<any | null>(null);
  const [time, setTime] = useState(new Date());
  const [isSwornAbsen, setIsSwornAbsen] = useState(false);

  // State Riwayat Kehadiran & Izin
  const [absenHistory, setAbsenHistory] = useState<any[]>([]);
  const [izinHistory, setIzinHistory] = useState<any[]>([]);

  // State Pengajuan Izin
  const [izinData, setIzinData] = useState({
    startDate: "",
    endDate: "",
    reason: "sakit",
    description: "",
  });
  const [isSwornIzin, setIsSwornIzin] = useState(false);
  const [isIzinSubmitting, setIsIzinSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchStudentData = async () => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      const studentId = user.id;

      // 1. Fetch Presensi
      const snapAbsen = await getDocs(
        query(collection(db, "attendance"), where("studentId", "==", studentId))
      );
      const aList = snapAbsen.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => {
          const dateComp = (b.date || "").localeCompare(a.date || "");
          if (dateComp !== 0) return dateComp;
          return (b.timestamp || 0) - (a.timestamp || 0);
        })
        .slice(0, 30);
      setAbsenHistory(aList);

      const today = getWIBDateString();
      const todayRec = aList.find((a: any) => a.date === today) || null;
      setTodayRecord(todayRec);
      if (todayRec) {
        const resolved = resolveMtiAttendanceRecord(todayRec);
        // Bagi santri MTI, hasAttended hanya true jika santri sudah mengisi absen mandiri/rekaman (tidak mengunci bila baru diabsen oleh guru di kelas)
        if (resolved.selfStatus !== "belum") {
          setHasAttended(true);
        } else {
          setHasAttended(false);
        }
      } else {
        setHasAttended(false);
      }

      // 2. Fetch Izin
      const snapIzin = await getDocs(
        query(collection(db, "leave_requests"), where("studentId", "==", studentId))
      );
      const iList = snapIzin.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => {
          const dateComp = (b.startDate || "").localeCompare(a.startDate || "");
          if (dateComp !== 0) return dateComp;
          return (b.timestamp || 0) - (a.timestamp || 0);
        })
        .slice(0, 30);
      setIzinHistory(iList);

    } catch (err) {
      console.error("Gagal memuat data presensi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, [user]);

  const handleAbsen = async () => {
    if (!user) return;
    if (!isSwornAbsen) {
      toast.warning("Anda harus mencentang sumpah kejujuran kehadiran.");
      return;
    }

    setLoading(true);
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
      toast.success(data.message || "Alhamdulillah, absensi Anda berhasil dicatat!", "Absensi Berhasil");
      await fetchStudentData();
    } catch (e: any) {
      console.error("Gagal absen", e);
      toast.error(e.message || "Gagal menyimpan absensi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleIzinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!isSwornIzin) {
      toast.warning("Anda harus mencentang sumpah pengajuan izin.");
      return;
    }
    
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

      toast.success("Pengajuan izin berhasil dikirim! Menunggu verifikasi Ustadz.", "Izin Terkirim");
      setIzinData({ startDate: "", endDate: "", reason: "sakit", description: "" });
      setIsSwornIzin(false);
      await fetchStudentData();
    } catch (e) {
      console.error("Gagal kirim izin", e);
      toast.error("Gagal mengirim data perizinan. Silakan coba lagi.");
    } finally {
      setIsIzinSubmitting(false);
    }
  };

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) {
    return <div className="p-4 text-red-500">Akses ditolak.</div>;
  }

  const isMTI = user.category === "MTI" || user.className?.includes("MTI");
  const schoolName = isMTI ? "Ma'had Ta'shil Ilmu" : "SMA Sahabat Ilmu";

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer">
              <UserCheck className="h-6 w-6" />
            </div>
            <span>Presensi &amp; Kehadiran</span>
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium mt-1">
            Konfirmasi kehadiran harian dan pengajuan izin santri.
          </p>
        </div>
      </div>

      {/* Reminder Jadwal Tausiyah & Kedisiplinan Santri SMA */}
      <SMADisciplineWidget />

      {/* Tabs */}
      <div className="flex bg-m3-surfaceLow p-1 rounded-2xl max-w-md border border-m3-outline">
        <button
          onClick={() => setActiveTab("hadir")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer ${
            activeTab === "hadir"
              ? "bg-m3-surface text-m3-secondary shadow-m3-1"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
          }`}
        >
          <UserCheck className="h-4 w-4 sm:h-5 sm:w-5" /> Kehadiran Harian
        </button>
        <button
          onClick={() => setActiveTab("izin")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer ${
            activeTab === "izin"
              ? "bg-m3-surface text-m3-secondary shadow-m3-1"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
          }`}
        >
          <FileText className="h-4 w-4 sm:h-5 sm:w-5" /> Pengajuan Izin/Sakit
        </button>
      </div>

      {/* Form Area */}
      <div className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden transition-colors">
        {activeTab === "hadir" ? (
          // --- TAB ABSENSI ---
          <div className="p-6 md:p-8 text-center">
            {loading ? (
              <div className="py-20 text-m3-onSurfaceVariant">Memeriksa status absen...</div>
            ) : hasAttended ? (
              <div className="py-10 flex flex-col items-center">
                <CheckCircle className="h-20 w-20 text-m3-secondary mb-4" />
                <h2 className="text-2xl font-bold text-m3-onSurface mb-2">Alhamdulillah</h2>
                <p className="text-m3-onSurfaceVariant max-w-md mx-auto leading-relaxed text-sm md:text-base">
                  Anda sudah mengisi presensi hari ini. Terus semangat dalam menuntut ilmu di {schoolName}.
                </p>
              </div>
            ) : (
              <div>
                <div className="mb-6">
                  <p className="text-m3-onSurfaceVariant font-medium mb-1">Waktu Saat Ini</p>
                  <div className="text-4xl font-bold text-m3-secondary font-mono tabular-nums">
                    {time.toLocaleTimeString('id-ID')}
                  </div>
                  <p className="text-sm text-m3-onSurfaceVariant mt-2 tabular-nums">
                    {time.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>

                <div className="bg-m3-secondaryContainer/40 border border-m3-outline rounded-2xl p-5 mb-6 inline-block text-left max-w-md">
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-m3-secondary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-m3-onSurface mb-1">Aturan Presensi</p>
                      {isMTI ? (
                        <div className="space-y-2 text-sm text-m3-onSurfaceVariant leading-relaxed">
                          <p>
                            Tidak ada batasan jam keterlambatan. Kehadiran tatap muka di kelas dicatat langsung oleh Ustadz pengajar, dan jika berhalangan hadir fisik namun menyimak kajian secara <strong className="text-m3-onSurface">online</strong>, Antum tetap bisa menekan absen hadir di sini.
                          </p>
                          {todayRecord && (() => {
                            const resolved = resolveMtiAttendanceRecord(todayRecord);
                            if (resolved.offlineStatus === "hadir_kelas") {
                              return (
                                <p className="text-xs font-semibold bg-m3-surface p-2 rounded-xl border border-m3-outline text-m3-secondary">
                                  Catatan Ustadz di Kelas: Antum sudah tercatat <strong>Hadir Tatap Muka</strong> oleh {todayRecord.offlineMarkedBy || "Ustadz"}. Silakan klik tombol di bawah bila ingin melengkapi absen mandiri.
                                </p>
                              );
                            }
                            if (resolved.offlineStatus === "alpa") {
                              return (
                                <p className="text-xs font-semibold bg-m3-primaryContainer p-2 rounded-xl border border-m3-outline text-m3-onPrimaryContainer">
                                  Catatan Ustadz di Kelas: Belum tercatat hadir fisik di kelas. Jika Antum mengikuti pembelajaran via online, silakan centang sumpah kejujuran dan klik hadir di bawah.
                                </p>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      ) : (
                        <p className="text-sm text-m3-onSurfaceVariant leading-relaxed">
                          Hadir maksimal <span className="font-bold tabular-nums text-m3-onSurface">07:30 WIB</span>. Lebih dari itu tercatat <span className="font-bold text-m3-error">Terlambat</span>.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mb-6 flex justify-center">
                  <label className="flex items-start gap-3 p-4 bg-m3-tertiaryContainer border border-m3-outline rounded-2xl cursor-pointer text-left hover:opacity-95 transition max-w-md">
                    <input
                      type="checkbox"
                      checked={isSwornAbsen}
                      onChange={(e) => setIsSwornAbsen(e.target.checked)}
                      className="mt-1 w-5 h-5 accent-m3-tertiary rounded"
                    />
                    <span className="text-xs md:text-sm font-semibold text-m3-onTertiaryContainer leading-snug">
                      Saya bersumpah demi Allah bahwa saya benar-benar hadir belajar hari ini, dan saya siap mempertanggungjawabkan absensi ini di hadapan Allah.
                    </span>
                  </label>
                </div>

                <button
                  onClick={handleAbsen}
                  disabled={!isSwornAbsen}
                  className={`w-full max-w-md mx-auto font-semibold py-3.5 rounded-xl transition flex justify-center items-center gap-2 cursor-pointer ${!isSwornAbsen ? 'bg-m3-surfaceLow border border-m3-outline cursor-not-allowed text-m3-onSurfaceVariant' : 'bg-m3-secondary hover:opacity-95 text-white shadow-m3-1'}`}
                >
                  <UserCheck className="h-5 w-5" /> Klik Untuk Presensi Hadir
                </button>
              </div>
            )}
          </div>
        ) : (
          // --- TAB IZIN ---
          <div>
            <div className="bg-m3-secondaryContainer/40 p-4 border-b border-m3-outline flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-m3-secondary shrink-0 mt-0.5" />
              <p className="text-sm text-m3-onSurface font-medium">
                Formulir ini digunakan untuk mengajukan izin ketidakhadiran (Sakit atau Ada Kepentingan).
              </p>
            </div>

            <form onSubmit={handleIzinSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-m3-onSurface mb-2">Tanggal Mulai</label>
                  <input
                    type="date"
                    required
                    className="w-full px-4 py-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface text-base sm:text-sm rounded-xl outline-none transition"
                    value={izinData.startDate}
                    onChange={(e) => setIzinData({ ...izinData, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-m3-onSurface mb-2">Tanggal Selesai</label>
                  <input
                    type="date"
                    required
                    className="w-full px-4 py-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface text-base sm:text-sm rounded-xl outline-none transition"
                    value={izinData.endDate}
                    onChange={(e) => setIzinData({ ...izinData, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-m3-onSurface mb-3">Alasan</label>
                <div className="flex flex-wrap gap-6 p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="reason"
                      value="sakit"
                      checked={izinData.reason === "sakit"}
                      onChange={(e) => setIzinData({ ...izinData, reason: e.target.value })}
                      className="w-4 h-4 accent-m3-secondary"
                    />
                    <span className="font-medium text-m3-onSurface">Sakit</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="reason"
                      value="izin"
                      checked={izinData.reason === "izin"}
                      onChange={(e) => setIzinData({ ...izinData, reason: e.target.value })}
                      className="w-4 h-4 accent-m3-secondary"
                    />
                    <span className="font-medium text-m3-onSurface">Izin (Kepentingan)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="reason"
                      value="lainnya"
                      checked={izinData.reason === "lainnya"}
                      onChange={(e) => setIzinData({ ...izinData, reason: e.target.value })}
                      className="w-4 h-4 accent-m3-secondary"
                    />
                    <span className="font-medium text-m3-onSurface">Lainnya</span>
                  </label>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-m3-onSurface mb-2">Keterangan Singkat</label>
                <textarea
                  required
                  rows={3}
                  className="w-full px-4 py-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface text-base sm:text-sm rounded-xl outline-none resize-none transition"
                  placeholder="Contoh: Sakit demam berdarah dan harus dirawat di rumah sakit..."
                  value={izinData.description}
                  onChange={(e) => setIzinData({ ...izinData, description: e.target.value })}
                ></textarea>
              </div>

              <div className="mb-8">
                <label className="flex items-start gap-3 p-4 bg-m3-tertiaryContainer border border-m3-outline rounded-2xl cursor-pointer text-left hover:opacity-95 transition">
                  <input
                    type="checkbox"
                    checked={isSwornIzin}
                    onChange={(e) => setIsSwornIzin(e.target.checked)}
                    className="mt-1 w-5 h-5 accent-m3-tertiary rounded"
                  />
                  <span className="text-sm font-semibold text-m3-onTertiaryContainer leading-snug">
                    Saya bersumpah demi Allah bahwa izin ini saya isi dengan jujur, dan tidak dusta.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isIzinSubmitting || !isSwornIzin}
                className={`w-full font-semibold py-4 rounded-xl transition flex justify-center items-center gap-2 cursor-pointer ${isIzinSubmitting || !isSwornIzin ? 'bg-m3-surfaceLow border border-m3-outline cursor-not-allowed text-m3-onSurfaceVariant' : 'bg-m3-secondary hover:opacity-95 text-white shadow-m3-1'}`}
              >
                {isIzinSubmitting ? "Mengirim..." : <><Send className="h-5 w-5" /> Kirim Pengajuan Izin</>}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Riwayat Kehadiran */}
      <div className="space-y-4">
        <h2 className="text-lg md:text-xl font-bold text-m3-onSurface flex items-center gap-2">
          <Calendar className="w-5 h-5 text-m3-secondary" /> Riwayat Kehadiran Harian
        </h2>

        {absenHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline">
            <Calendar className="w-12 h-12 mb-3 opacity-40" />
            <p className="font-bold text-sm text-m3-onSurface">Belum ada riwayat kehadiran.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-m3-outline shadow-m3-1 bg-m3-surface">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold">
                  <th className="p-4 border-b border-m3-outline">Tanggal</th>
                  <th className="p-4 border-b border-m3-outline">Status</th>
                  <th className="p-4 border-b border-m3-outline">Waktu Presensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-m3-outline">
                {absenHistory.map(a => {
                  let badgeColor = "bg-m3-secondaryContainer text-m3-onSecondaryContainer";
                  let label = a.status;
                  if (a.status === 'hadir_rekaman') {
                    badgeColor = "bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline";
                    label = "Hadir (Rekaman)";
                  } else if (a.status === 'sakit') {
                    badgeColor = "bg-m3-primaryContainer text-m3-onPrimaryContainer";
                  } else if (a.status === 'izin') {
                    badgeColor = "bg-m3-tertiaryContainer text-m3-onTertiaryContainer";
                  } else if (a.status === 'alpha' || a.status === 'alpa') {
                    badgeColor = "bg-m3-errorContainer text-m3-onErrorContainer";
                  } else if (a.status === 'terlambat') {
                    badgeColor = "bg-m3-tertiaryContainer text-m3-onTertiaryContainer";
                  }

                  return (
                    <tr key={a.id} className="hover:bg-m3-surfaceLow transition-colors">
                      <td className="p-4 font-semibold tabular-nums text-m3-onSurface text-sm">
                        {a.date ? formatIndonesianDate(a.date) : "-"}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${badgeColor}`}>
                            {label}
                          </span>
                          {isMTI && (() => {
                            const tri = getTriangulationBadgeMeta(
                              resolveMtiAttendanceRecord(a).triangulation,
                              resolveMtiAttendanceRecord(a).selfStatus
                            );
                            if (tri.shortLabel === "Belum Diabsen") return null;
                            return (
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${tri.badgeClass}`}>
                                {tri.shortLabel}
                              </span>
                            );
                          })()}
                        </div>
                      </td>
                      <td className="p-4 text-m3-onSurfaceVariant text-sm tabular-nums">
                        {a.time ? `${a.time} WIB` : a.note || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Riwayat Pengajuan Izin */}
      <div className="space-y-4">
        <h2 className="text-lg md:text-xl font-bold text-m3-onSurface flex items-center gap-2">
          <FileText className="w-5 h-5 text-m3-tertiary" /> Riwayat Pengajuan Izin / Sakit
        </h2>

        {izinHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline">
            <FileText className="w-12 h-12 mb-3 opacity-40" />
            <p className="font-bold text-sm text-m3-onSurface">Belum ada riwayat pengajuan izin.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-m3-outline shadow-m3-1 bg-m3-surface">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant text-xs font-semibold">
                  <th className="p-4 border-b border-m3-outline">Rentang Tanggal</th>
                  <th className="p-4 border-b border-m3-outline">Alasan</th>
                  <th className="p-4 border-b border-m3-outline">Keterangan</th>
                  <th className="p-4 border-b border-m3-outline">Status Persetujuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-m3-outline">
                {izinHistory.map(item => {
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
                    <tr key={item.id} className="hover:bg-m3-surfaceLow transition-colors">
                      <td className="p-4 font-semibold tabular-nums text-m3-onSurface text-sm whitespace-nowrap">
                        {item.startDate ? formatIndonesianDate(item.startDate) : "-"} s/d {item.endDate ? formatIndonesianDate(item.endDate) : "-"}
                      </td>
                      <td className="p-4 font-semibold capitalize text-sm text-m3-onSurface">
                        {item.reason || "Izin"}
                      </td>
                      <td className="p-4 text-m3-onSurfaceVariant text-sm italic max-w-xs truncate">
                        {item.description || "-"}
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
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
  );
}
