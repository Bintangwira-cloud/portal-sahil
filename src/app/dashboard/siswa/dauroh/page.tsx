"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, addDoc, doc, updateDoc, query, where } from "firebase/firestore";
import { getCachedDaurohListAction } from "@/app/actions/cached-data-actions";
import { useAuth } from "@/context/AuthContext";
import { Megaphone, CheckCircle, Download, AlertTriangle, Calendar, FileQuestion, Image as ImageIcon, ExternalLink, Video } from "lucide-react";
import jsPDF from "jspdf";
import Link from "next/link";
import { useToast } from "@/context/ToastContext";
import { generateDaurohCertificate } from "@/lib/utils/certificate";

export default function DaurohSiswa() {
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [daurohs, setDaurohs] = useState<any[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<any[]>([]);
  const [pledgingId, setPledgingId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;

      const [daurohRes, regIdSnap] = await Promise.all([
        getCachedDaurohListAction(),
        getDocs(query(collection(db, "dauroh_registrations"), where("userId", "==", user.id))),
      ]);

      if (daurohRes.success && daurohRes.data) {
        setDaurohs(daurohRes.data);
      }
      setMyRegistrations(regIdSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (daurohId: string) => {
    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;
      
      const newReg = {
        daurohId,
        userId: user?.id,
        name: user?.name,
        whatsapp: user?.username || "Siswa Internal",
        role: "siswa",
        isYoutubePledged: false,
        createdAt: Date.now()
      };

      await addDoc(collection(db, "dauroh_registrations"), newReg);
      toast.success("Alhamdulillah, berhasil mendaftar Dauroh!", "Pendaftaran Berhasil");
      fetchData();
    } catch (e) {
      console.error(e);
      toast.error("Gagal mendaftar Dauroh. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const submitPledge = async (regId: string) => {
    try {
      const db = getDb();
      if (!db) return;
      
      await updateDoc(doc(db, "dauroh_registrations", regId), {
        isYoutubePledged: true
      });
      toast.success("Alhamdulillah, ikrar kehadiran diterima. Sertifikat siap diunduh.", "Ikrar Diterima");
      setPledgingId(null);
      fetchData();
    } catch (e) {
      console.error(e);
      toast.error("Gagal menyimpan ikrar.");
    }
  };

  const convertGoogleDriveUrl = (rawUrl: string) => {
    if (!rawUrl) return "";
    const trimmed = rawUrl.trim();
    const match = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
    return trimmed;
  };

  const downloadCertificate = (dauroh: any, registration: any) => {
    try {
      generateDaurohCertificate({
        participantName: user?.name || registration?.name || "Peserta Dauroh",
        daurohTitle: dauroh.title,
        daurohDate: dauroh.date,
        score: registration?.examScore ?? null,
        certificateNumber: registration?.certificateNumber || `SISWA-${(registration?.id || "").slice(0, 8).toUpperCase()}`,
        certificateTemplateUrl: dauroh.certificateTemplateUrl
      });
      toast.success("E-Sertifikat berhasil diunduh!", "Download Sukses");
    } catch (e) {
      console.error(e);
      toast.error("Gagal membuat berkas PDF.");
    }
  };

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return <div className="p-4 text-m3-error">Akses ditolak.</div>;

  return (
    <div className="w-full flex flex-col gap-6 pb-12 font-sans">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-mti-navy text-white">
              <Megaphone className="w-5 h-5" />
            </div>
            <span>Kajian &amp; Dauroh Ilmiah</span>
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium mt-1">
            Kajian bersanad, pamflet dauroh, ujian evaluasi materi, dan e-sertifikat resmi.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {loading && daurohs.length === 0 ? (
          <div className="p-12 text-center text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline">
            Memuat jadwal kajian...
          </div>
        ) : daurohs.length === 0 ? (
          <div className="p-12 text-center text-m3-onSurfaceVariant bg-m3-surface rounded-2xl border border-m3-outline">
            <Megaphone className="w-12 h-12 mx-auto mb-3 text-m3-onSurfaceVariant/40" />
            <p className="font-bold text-sm text-m3-onSurface">Belum ada jadwal Dauroh saat ini.</p>
          </div>
        ) : (
          daurohs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).map(d => {
            const myReg = myRegistrations.find(r => r.daurohId === d.id);
            const isRegistered = !!myReg;
            const hasExam = d.hasExam;
            const isExamPassed = myReg?.examPassed === true;
            const canDownload = hasExam ? isExamPassed : myReg?.isYoutubePledged;

            return (
              <div key={d.id} className="bg-m3-surface p-6 sm:p-7 rounded-2xl shadow-m3-1 border border-m3-outline transition-colors flex flex-col lg:flex-row gap-6">
                {/* Poster jika ada (Ramah segala rasio dimensi) */}
                {d.posterUrl && (
                  <div className="lg:w-52 shrink-0 relative overflow-hidden rounded-xl border border-m3-outline bg-m3-surfaceLow flex items-center justify-center min-h-[220px]">
                    <img
                      src={d.posterUrl}
                      alt={`Poster ${d.title}`}
                      className="w-full h-auto max-h-72 object-contain p-2 rounded-xl"
                    />
                  </div>
                )}

                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer px-3 py-1 rounded-xl tabular-nums">
                        <Calendar className="w-3.5 h-3.5" /> {new Date(d.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                      {hasExam && (
                        <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-m3-surfaceLow text-m3-onSurface border border-m3-outline flex items-center gap-1">
                          <FileQuestion className="w-3.5 h-3.5 text-m3-primary" /> Ada Ujian Evaluasi
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-m3-onSurface mb-3">{d.title}</h2>
                    <p className="text-m3-onSurfaceVariant text-xs sm:text-sm leading-relaxed whitespace-pre-line mb-4">
                      {d.description}
                    </p>
                  </div>

                  {/* Bagian Aksi */}
                  <div className="pt-4 border-t border-m3-outline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      {d.youtubeUrl && (
                        <a href={d.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-m3-onErrorContainer font-semibold bg-m3-errorContainer px-3 py-2 rounded-xl">
                          <Video className="w-3.5 h-3.5" /> Rekaman YouTube
                        </a>
                      )}
                    </div>

                    <div className="sm:w-64 shrink-0">
                      {!isRegistered ? (
                        <button
                          onClick={() => handleRegister(d.id)}
                          className="w-full bg-mti-navy hover:opacity-95 text-white font-semibold py-3 rounded-xl transition shadow-m3-1 text-xs sm:text-sm cursor-pointer"
                        >
                          Daftar Dauroh Ini
                        </button>
                      ) : (
                        <div className="w-full space-y-2.5">
                          <div className="bg-m3-secondaryContainer text-m3-onSecondaryContainer font-semibold px-3 py-1.5 rounded-xl text-center flex items-center justify-center gap-1.5 text-xs">
                            <CheckCircle className="w-3.5 h-3.5" /> Anda Telah Terdaftar
                          </div>

                          {d.hasCertificate && canDownload ? (
                            <button
                              onClick={() => downloadCertificate(d, myReg)}
                              className="w-full bg-m3-secondary hover:opacity-95 text-white font-semibold py-3 rounded-xl transition shadow-m3-1 flex items-center justify-center gap-2 text-xs cursor-pointer"
                            >
                              <Download className="w-4 h-4" /> Unduh E-Sertifikat
                            </button>
                          ) : hasExam ? (
                            <div className="bg-m3-primaryContainer/50 p-3 rounded-xl border border-m3-outline text-center space-y-2">
                              <span className="text-[11px] font-semibold tabular-nums text-m3-onSurface block">
                                Selesaikan Ujian (KKM: {d.examPassingGrade || 60})
                              </span>
                              <Link
                                href={`/dauroh/ujian/${d.id}`}
                                className="w-full bg-mti-navy hover:opacity-95 text-white font-semibold py-2 px-3 rounded-xl block text-xs shadow-m3-1 transition"
                              >
                                Kerjakan Ujian Dauroh
                              </Link>
                            </div>
                          ) : d.hasCertificate ? (
                            <div className="bg-m3-tertiaryContainer p-3 rounded-xl border border-m3-outline">
                              <h4 className="font-bold text-m3-onTertiaryContainer text-xs mb-1.5 flex items-center gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5" /> Sertifikat Terkunci
                              </h4>
                              {pledgingId === myReg.id ? (
                                <div className="bg-m3-surface p-2.5 rounded-xl border border-m3-outline">
                                  <p className="text-[11px] font-medium text-m3-onSurfaceVariant mb-2 italic text-center">
                                    &quot;Demi Allah, saya menyatakan telah menghadiri seluruh rangkaian kajian ini atau menyimak penuh rekamannya.&quot;
                                  </p>
                                  <div className="flex gap-1.5">
                                    <button onClick={() => setPledgingId(null)} className="flex-1 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline text-[11px] font-semibold py-1.5 rounded-lg cursor-pointer">Batal</button>
                                    <button onClick={() => submitPledge(myReg.id)} className="flex-1 bg-m3-tertiary text-white text-[11px] font-semibold py-1.5 rounded-lg cursor-pointer">Berikrar</button>
                                  </div>
                                </div>
                              ) : (
                                <button onClick={() => setPledgingId(myReg.id)} className="w-full bg-m3-surface text-m3-onTertiaryContainer border border-m3-outline font-semibold text-xs py-2 rounded-xl cursor-pointer">
                                  Centang Ikrar Kehadiran
                                </button>
                              )}
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
