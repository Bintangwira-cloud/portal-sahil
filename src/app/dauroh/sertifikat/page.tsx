"use client";

import { useState, useEffect, Suspense } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Megaphone, Search, AlertTriangle, ArrowLeft, Award, FileText, MessageCircle, Loader2 } from "lucide-react";
import { generateDaurohCertificate, generateTranscriptPdf } from "@/lib/utils/certificate";
import { ThemeToggle } from "@/components/ThemeToggle";

function CekSertifikatContent() {
  const searchParams = useSearchParams();
  const urlWa = searchParams?.get("wa") || "";

  const [whatsapp, setWhatsapp] = useState(urlWa);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [myRegistrations, setMyRegistrations] = useState<any[]>([]);
  const [daurohsCache, setDaurohsCache] = useState<Record<string, any>>({});
  const [pledgingId, setPledgingId] = useState<string | null>(null);

  useEffect(() => {
    if (urlWa) {
      performSearch(urlWa);
    }
  }, [urlWa]);

  const performSearch = async (waQuery: string) => {
    const cleanWa = waQuery.trim().replace(/[^0-9]/g, "");
    if (!cleanWa) return;

    setErrorMsg("");
    setStatusMsg("");
    setSearching(true);
    setHasSearched(false);
    try {
      const db = getDb();
      if (!db) return;

      const regSnap = await getDocs(collection(db, "dauroh_registrations"));
      const regs = regSnap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }))
        .filter(r => {
          const rWa = String(r.whatsapp || "").replace(/[^0-9]/g, "");
          return rWa === cleanWa || (cleanWa.length >= 8 && rWa.endsWith(cleanWa.slice(-8)));
        });

      const newCache = { ...daurohsCache };
      for (const reg of regs) {
        if (!newCache[reg.daurohId]) {
          const dSnap = await getDoc(doc(db, "dauroh", reg.daurohId));
          if (dSnap.exists()) {
            newCache[reg.daurohId] = { id: dSnap.id, ...dSnap.data() };
          }
        }
      }

      setDaurohsCache(newCache);
      setMyRegistrations(regs);
      setHasSearched(true);
    } catch (e) {
      console.error(e);
      setErrorMsg("Terjadi kesalahan saat mencari sertifikat.");
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsapp.trim()) return;
    performSearch(whatsapp);
  };

  const submitPledge = async (regId: string) => {
    try {
      const db = getDb();
      if (!db) return;

      await updateDoc(doc(db, "dauroh_registrations", regId), {
        isYoutubePledged: true
      });
      setStatusMsg("Ikrar kehadiran tersimpan. Sertifikat sekarang dapat diunduh.");
      setPledgingId(null);
      setMyRegistrations(prev => prev.map(r => r.id === regId ? { ...r, isYoutubePledged: true } : r));
    } catch (e) {
      console.error(e);
      setErrorMsg("Gagal menyimpan ikrar kehadiran.");
    }
  };

  const downloadCertificate = (reg: any) => {
    const dauroh = daurohsCache[reg.daurohId];
    if (!dauroh) return;

    try {
      generateDaurohCertificate({
        participantName: reg.name,
        daurohTitle: dauroh.title,
        daurohDate: dauroh.date,
        score: reg.examScore ?? null,
        certificateNumber: reg.certificateNumber || `SAHIL-${(reg.id || "").slice(0, 8).toUpperCase()}`,
        certificateTemplateUrl: dauroh.certificateTemplateUrl
      });
    } catch (e) {
      console.error(e);
      setErrorMsg("Terjadi kendala saat menerbitkan sertifikat.");
    }
  };

  const downloadTranscript = async (reg: any) => {
    const dauroh = daurohsCache[reg.daurohId];
    if (!dauroh) return;

    const totalQ = Number(reg.totalQuestions) || Number(dauroh.examQuestionsCount) || 25;
    const correctQ = reg.correctCount !== undefined
      ? Number(reg.correctCount)
      : Math.round(((Number(reg.examScore) || 100) / 100) * totalQ);

    try {
      await generateTranscriptPdf({
        participantName: reg.name,
        whatsapp: reg.whatsapp || "",
        daurohTitle: dauroh.title,
        daurohDate: dauroh.date,
        score: Number(reg.examScore) ?? 100,
        passingGrade: Number(dauroh.examPassingGrade) ?? 60,
        passed: reg.examPassed !== false,
        correctCount: correctQ,
        totalQuestions: totalQ,
        transcriptId: `TRX-${(reg.id || "").slice(0, 8).toUpperCase()}`
      });
    } catch (e: any) {
      console.error(e);
      setErrorMsg("Gagal mengunduh lembar transkrip nilai: " + e.message);
    }
  };

  return (
    <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col font-sans">
      <nav className="bg-mti-navy dark:bg-[#0B141D] text-white px-4 sm:px-6 py-3 sticky top-0 z-50 border-b border-white/10">
        <div className="max-w-4xl mx-auto flex justify-between items-center gap-3">
          <Link href="/dauroh" className="font-medium text-sm sm:text-base flex items-center gap-2 hover:text-[#ECC254] transition-colors duration-150 ease-academic py-1.5">
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Kembali ke info dauroh</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="font-medium text-[#ECC254] hidden sm:flex items-center gap-1.5 text-xs">
              <Megaphone className="w-4 h-4" strokeWidth={1.5} />
              <span>Portal Sahil</span>
            </div>
            <ThemeToggle variant="icon" className="!w-9 !h-9 !bg-white/10 !border-white/15 !text-white hover:!bg-white/20" />
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-10">
        <div className="bg-m3-surface p-6 sm:p-8 rounded-2xl shadow-m3-1 border border-m3-outline">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-m3-onSurface mb-1.5">Cek hasil nilai dan transkrip dauroh</h1>
            <p className="text-m3-onSurfaceVariant text-sm">
              Masukkan nomor WhatsApp yang digunakan saat mendaftar kajian untuk melihat nilai evaluasi serta mengunduh transkrip atau sertifikat resmi.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 mb-6">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              <input
                required
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Nomor WhatsApp (contoh: 08123456789)"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface outline-none focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 text-base sm:text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium px-6 rounded-xl transition-colors duration-150 ease-academic cursor-pointer text-sm shrink-0 flex items-center justify-center gap-2"
            >
              {searching && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
              <span>{searching ? "Mencari..." : "Cari riwayat"}</span>
            </button>
          </form>

          {errorMsg && (
            <div role="alert" className="mb-4 p-3 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer text-xs">
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div role="status" className="mb-4 p-3 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs">
              {statusMsg}
            </div>
          )}

          {hasSearched && (
            <div className="space-y-4">
              <h2 className="font-semibold text-m3-onSurface text-sm border-b border-m3-outline pb-3">
                Hasil pencarian: <span className="tabular-nums">{myRegistrations.length}</span> pendaftaran ditemukan
              </h2>

              {myRegistrations.length === 0 ? (
                <div className="text-center text-m3-onSurfaceVariant py-8 px-4 bg-m3-surfaceLow rounded-xl border border-m3-outline text-sm">
                  Tidak ada pendaftaran ditemukan untuk nomor <strong className="tabular-nums text-m3-onSurface">{whatsapp}</strong>. Pastikan nomor sesuai dengan saat pendaftaran.
                </div>
              ) : (
                myRegistrations.map(reg => {
                  const dauroh = daurohsCache[reg.daurohId];
                  if (!dauroh) return null;

                  const hasExam = dauroh.hasExam;
                  const isExamPassed = reg.examPassed === true;
                  const canDownload = hasExam ? isExamPassed : reg.isYoutubePledged;

                  return (
                    <div key={reg.id} className="bg-m3-surfaceLow border border-m3-outline rounded-xl p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="text-xs font-medium text-m3-onSurfaceVariant">
                              Kajian Dauroh
                            </span>
                            {hasExam ? (
                              <span className={`text-xs font-medium px-2.5 py-0.5 rounded-lg tabular-nums ${
                                isExamPassed
                                  ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                  : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              }`}>
                                {isExamPassed ? `Lulus evaluasi (${reg.examScore})` : "Wajib ujian evaluasi"}
                              </span>
                            ) : (
                              <span className="text-xs font-medium px-2.5 py-0.5 rounded-lg bg-m3-surface border border-m3-outline text-m3-onSurfaceVariant">
                                Majelis umum
                              </span>
                            )}
                            {dauroh.hasCertificate && (
                              <span className="text-xs font-medium px-2.5 py-0.5 rounded-lg bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                E-sertifikat aktif
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-m3-onSurface text-base">{dauroh.title}</h3>
                          <p className="text-xs text-m3-onSurfaceVariant mt-1">
                            Peserta: <strong className="text-m3-onSurface font-medium">{reg.name}</strong>
                          </p>
                        </div>

                        <div className="shrink-0 sm:w-60 space-y-2">
                          {canDownload ? (
                            <>
                              <button
                                type="button"
                                onClick={() => downloadTranscript(reg)}
                                className="w-full h-10 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium px-3 rounded-xl transition-colors duration-150 ease-academic flex items-center justify-center gap-2 text-xs cursor-pointer"
                              >
                                <FileText className="w-4 h-4" strokeWidth={1.5} />
                                <span>Unduh transkrip nilai</span>
                              </button>

                              {dauroh.hasCertificate && (
                                <button
                                  type="button"
                                  onClick={() => downloadCertificate(reg)}
                                  className="w-full h-10 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer font-medium px-3 rounded-xl transition-opacity duration-150 ease-academic flex items-center justify-center gap-2 text-xs cursor-pointer"
                                >
                                  <Award className="w-4 h-4" strokeWidth={1.5} />
                                  <span>Unduh e-sertifikat</span>
                                </button>
                              )}

                              {dauroh.whatsappGroupUrl && (
                                <a
                                  href={dauroh.whatsappGroupUrl.startsWith("http") ? dauroh.whatsappGroupUrl : `https://${dauroh.whatsappGroupUrl}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-full h-10 bg-m3-secondary hover:opacity-90 text-white font-medium px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-opacity duration-150 ease-academic"
                                >
                                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                                  <span>Grup WhatsApp kajian</span>
                                </a>
                              )}
                            </>
                          ) : hasExam ? (
                            <div className="bg-m3-surface p-3 rounded-xl border border-m3-outline text-center space-y-2">
                              <span className="text-xs font-medium text-m3-onSurface block tabular-nums">
                                Selesaikan ujian evaluasi (KKM: {dauroh.examPassingGrade || 60})
                              </span>
                              <Link
                                href={`/dauroh/ujian/${reg.daurohId}?wa=${encodeURIComponent(whatsapp)}`}
                                className="w-full h-10 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium px-3 rounded-xl flex items-center justify-center text-xs transition-colors duration-150 ease-academic"
                              >
                                Mulai kerjakan ujian
                              </Link>
                            </div>
                          ) : (
                            <div className="bg-m3-tertiaryContainer/60 p-3 rounded-xl border border-m3-tertiary/20">
                              <h4 className="font-medium text-m3-onTertiaryContainer text-xs flex items-center gap-1.5 mb-2">
                                <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
                                <span>Konfirmasi kehadiran</span>
                              </h4>

                              {pledgingId === reg.id ? (
                                <div className="bg-m3-surface p-3 rounded-lg border border-m3-outline">
                                  <p className="text-xs text-m3-onSurface mb-2.5 leading-relaxed">
                                    Saya menyatakan dengan jujur telah menghadiri seluruh rangkaian kajian ini atau menyimak penuh rekamannya.
                                  </p>
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPledgingId(null)}
                                      className="flex-1 h-9 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline text-xs font-medium rounded-lg hover:bg-m3-outlineVariant cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => submitPledge(reg.id)}
                                      className="flex-1 h-9 bg-mti-navy text-white text-xs font-medium rounded-lg hover:bg-mti-navyLight cursor-pointer"
                                    >
                                      Konfirmasi
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPledgingId(reg.id)}
                                  className="w-full h-10 bg-m3-surface text-m3-onSurface border border-m3-outline font-medium text-xs rounded-xl hover:bg-m3-surfaceLow transition-colors duration-150 ease-academic cursor-pointer"
                                >
                                  Centang ikrar kehadiran
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function CekSertifikatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-m3-background flex flex-col items-center justify-center p-4">
        <Loader2 className="w-7 h-7 text-m3-primary animate-spin mb-3" strokeWidth={1.5} />
        <p className="text-m3-onSurfaceVariant font-medium text-sm">Memuat pencarian sertifikat...</p>
      </div>
    }>
      <CekSertifikatContent />
    </Suspense>
  );
}
