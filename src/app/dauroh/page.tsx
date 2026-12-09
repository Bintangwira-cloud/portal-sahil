"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where } from "firebase/firestore";
import { getCachedDaurohListAction } from "@/app/actions/cached-data-actions";
import Link from "next/link";
import {
  Megaphone,
  Calendar,
  MapPin,
  Clock,
  User,
  Award,
  ExternalLink,
  Video,
  FileQuestion,
  X,
  CheckCircle2,
  FileText,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function PublicDaurohPage() {
  const [loading, setLoading] = useState(true);
  const [daurohs, setDaurohs] = useState<any[]>([]);

  const [registeringDauroh, setRegisteringDauroh] = useState<any | null>(null);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState<any | null>(null);

  const [previewPosterUrl, setPreviewPosterUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchDaurohs();
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewPosterUrl) setPreviewPosterUrl(null);
        else if (registrationSuccess) {
          setRegistrationSuccess(null);
          setRegisteringDauroh(null);
        } else if (registeringDauroh) {
          setRegisteringDauroh(null);
        }
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [previewPosterUrl, registrationSuccess, registeringDauroh]);

  const fetchDaurohs = async () => {
    try {
      const res = await getCachedDaurohListAction();
      if (res.success && res.data) {
        setDaurohs([...res.data].sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim() || !registeringDauroh) return;

    setFormError("");
    setSubmitting(true);
    try {
      const db = getDb();
      if (!db) return;

      const cleanWa = whatsapp.trim().replace(/[^0-9]/g, "");

      const existSnap = await getDocs(
        query(collection(db, "dauroh_registrations"), where("daurohId", "==", registeringDauroh.id))
      );

      const alreadyRegistered = existSnap.docs.some(d => {
        const dWa = String(d.data().whatsapp || "").trim().replace(/[^0-9]/g, "");
        return dWa === cleanWa || (cleanWa.length >= 8 && dWa.endsWith(cleanWa.slice(-8)));
      });

      if (alreadyRegistered) {
        setFormError("Nomor WhatsApp ini sudah terdaftar pada dauroh ini.");
        setSubmitting(false);
        return;
      }

      await addDoc(collection(db, "dauroh_registrations"), {
        daurohId: registeringDauroh.id,
        name: name.trim(),
        whatsapp: cleanWa,
        role: "umum",
        isYoutubePledged: false,
        createdAt: Date.now()
      });

      setRegistrationSuccess({
        name: name.trim(),
        whatsapp: cleanWa,
        daurohTitle: registeringDauroh.title,
        hasExam: registeringDauroh.hasExam,
        hasCertificate: registeringDauroh.hasCertificate,
        daurohId: registeringDauroh.id
      });

      setName("");
      setWhatsapp("");
    } catch (e) {
      console.error(e);
      setFormError("Terjadi kesalahan saat pendaftaran. Silakan coba kembali.");
    } finally {
      setSubmitting(false);
    }
  };

  const parseDaurohDetails = (desc: string) => {
    if (!desc) return { speaker: null, time: null, location: null, mapsUrl: null };

    const mapsMatch = desc.match(/(https?:\/\/[^\s]+|maps\.app\.goo\.gl\/[^\s]+|goo\.gl\/maps\/[^\s]+)/i);
    const mapsUrl = mapsMatch ? (mapsMatch[0].startsWith("http") ? mapsMatch[0] : "https://" + mapsMatch[0]) : null;

    const lines = desc.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    let speaker: string | null = null;
    let time: string | null = null;
    let location: string | null = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (!speaker && /(?:👤\s*Bersama|Pemateri|Narasumber|Ustadz)/i.test(line)) {
        const inline = line.replace(/.*(?:👤\s*Bersama|Pemateri|Narasumber|Ustadz)\s*:?/i, "").trim();
        if (inline) {
          speaker = inline;
        } else if (i + 1 < lines.length && !lines[i + 1].startsWith("📍") && !lines[i + 1].startsWith("⏰")) {
          speaker = lines[i + 1];
        }
      }

      if (!time && /(?:⏰|\b(?:Pukul|Jam|Waktu)\b\s*:)/i.test(line)) {
        const inline = line.replace(/.*(?:⏰\s*:?|(?:\b(?:Pukul|Jam|Waktu)\b\s*:))\s*/i, "").trim();
        if (inline) {
          time = inline;
        } else if (i + 1 < lines.length && !lines[i + 1].startsWith("📍") && !lines[i + 1].startsWith("👤")) {
          time = lines[i + 1];
        }
      }

      if (!location && /(?:📍\s*Tempat|\b(?:Tempat|Lokasi)\b\s*:)/i.test(line)) {
        const inline = line.replace(/.*(?:📍\s*Tempat\s*:?|(?:\b(?:Tempat|Lokasi)\b\s*:))\s*/i, "").trim();
        if (inline) {
          location = inline;
        } else if (i + 1 < lines.length && !lines[i + 1].startsWith("http") && !lines[i + 1].startsWith("maps.app")) {
          location = lines[i + 1];
        }
      }
    }

    return { speaker, time, location, mapsUrl };
  };

  return (
    <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col font-sans">
      <nav className="bg-mti-navy dark:bg-[#0B141D] text-white px-4 sm:px-6 py-3 sticky top-0 z-40 border-b border-white/10">
        <div className="max-w-5xl mx-auto flex justify-between items-center gap-3">
          <Link href="/dauroh" className="font-semibold text-base sm:text-lg tracking-tight flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 text-[#ECC254] flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <span className="truncate">
              Kajian &amp; Dauroh <span className="font-normal text-[#D8EAF2]/80 text-xs sm:text-sm hidden sm:inline">| Portal Sahil</span>
            </span>
          </Link>

          <div className="flex gap-2 sm:gap-3 items-center text-xs sm:text-sm font-medium shrink-0">
            <Link
              href="/dauroh/sertifikat"
              className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white flex items-center gap-1.5 transition-colors duration-150 ease-academic border border-white/15"
            >
              <FileText className="w-4 h-4 text-[#ECC254]" strokeWidth={1.5} />
              <span className="hidden sm:inline">Cek nilai &amp; transkrip</span>
              <span className="sm:hidden">Nilai</span>
            </Link>
            <Link
              href="/"
              className="h-9 px-2.5 flex items-center text-[#D8EAF2] hover:text-white transition-colors duration-150 ease-academic"
            >
              Masuk
            </Link>
            <ThemeToggle variant="icon" className="!w-9 !h-9 !bg-white/10 !border-white/15 !text-white hover:!bg-white/20" />
          </div>
        </div>
      </nav>

      <header className="bg-mti-navy dark:bg-[#0B141D] text-white pt-10 pb-16 sm:pt-12 sm:pb-20 px-4 sm:px-6 border-b border-white/10">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-medium text-[#ECC254] mb-2">
            Majelis Ta&apos;shil Ilmu dan Sahabat Ilmu
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white max-w-2xl leading-tight">
            Majelis ilmu dan dauroh ilmiah bersanad
          </h1>
          <p className="text-sm sm:text-base text-[#D8EAF2] mt-3 max-w-2xl leading-relaxed">
            Terbuka untuk umum bagi ikhwan dan akhwat. Daftar sesuai agenda aktif, simak materi kajian, ikuti evaluasi pemahaman, dan unduh transkrip atau sertifikat resmi.
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 -mt-8 pb-20 relative z-20">
        {loading ? (
          <div className="bg-m3-surface p-12 rounded-2xl shadow-m3-1 text-center text-m3-onSurfaceVariant border border-m3-outline flex flex-col items-center justify-center">
            <Loader2 className="w-6 h-6 text-m3-primary animate-spin mb-3" strokeWidth={1.5} />
            <p className="text-sm font-medium">Memuat jadwal dauroh aktif...</p>
          </div>
        ) : daurohs.length === 0 ? (
          <div className="bg-m3-surface p-12 rounded-2xl shadow-m3-1 text-center border border-m3-outline">
            <Megaphone className="w-10 h-10 text-m3-onSurfaceVariant mx-auto mb-3" strokeWidth={1.5} />
            <h2 className="text-lg font-semibold text-m3-onSurface mb-1">Belum ada jadwal kajian aktif</h2>
            <p className="text-m3-onSurfaceVariant text-sm max-w-md mx-auto">
              Saat ini belum ada jadwal dauroh yang dibuka. Silakan periksa kembali halaman ini pada pengumuman berikutnya.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {daurohs.map(d => {
              const details = parseDaurohDetails(d.description || "");
              const eventDate = new Date(d.date);
              const formattedDate = eventDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
              const formattedDay = eventDate.toLocaleDateString("id-ID", { weekday: "long" });

              return (
                <article
                  key={d.id}
                  className="bg-m3-surface rounded-2xl shadow-m3-1 border border-m3-outline overflow-hidden flex flex-col lg:flex-row"
                >
                  {d.posterUrl ? (
                    <div className="lg:w-[340px] lg:shrink-0 bg-m3-surfaceLow p-5 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-m3-outline">
                      <div className="relative rounded-xl overflow-hidden border border-m3-outline max-w-[300px] w-full bg-m3-surface">
                        <img
                          src={d.posterUrl}
                          alt={`Poster ${d.title}`}
                          className="w-full h-auto max-h-[460px] object-contain block mx-auto"
                        />
                        <button
                          type="button"
                          onClick={() => setPreviewPosterUrl(d.posterUrl)}
                          className="absolute bottom-2.5 right-2.5 bg-mti-navy/90 hover:bg-mti-navy text-white text-xs px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors duration-150 ease-academic cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Perbesar</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="lg:w-1/4 bg-m3-surfaceLow text-m3-onSurface p-6 flex flex-col justify-center items-center text-center border-b lg:border-b-0 lg:border-r border-m3-outline">
                      <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center mb-3">
                        <Calendar className="w-6 h-6" strokeWidth={1.5} />
                      </div>
                      <span className="text-xs font-medium text-m3-onSurfaceVariant">
                        {formattedDay}
                      </span>
                      <span className="text-3xl font-semibold tabular-nums mt-0.5 text-m3-onSurface">
                        {eventDate.getDate()}
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant mt-0.5">
                        {eventDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
                      </span>
                    </div>
                  )}

                  <div className={`p-6 sm:p-7 flex flex-col justify-between flex-1`}>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                          <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                          Pendaftaran dibuka
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-m3-surfaceLow text-m3-onSurface border border-m3-outline">
                          <Calendar className="w-3.5 h-3.5 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                          {formattedDay}, {formattedDate}
                        </span>

                        {d.hasExam && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-m3-primaryContainer text-m3-onPrimaryContainer">
                            <FileQuestion className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Ada ujian evaluasi
                          </span>
                        )}

                        {d.hasCertificate && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                            <Award className="w-3.5 h-3.5" strokeWidth={1.5} />
                            E-sertifikat tersedia
                          </span>
                        )}
                      </div>

                      <h2 className="text-xl sm:text-2xl font-semibold text-m3-onSurface mb-4 leading-snug">
                        {d.title}
                      </h2>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                        <div className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-start gap-3">
                          <User className="w-4 h-4 text-m3-onSurfaceVariant shrink-0 mt-0.5" strokeWidth={1.5} />
                          <div>
                            <span className="text-xs text-m3-onSurfaceVariant block">Pemateri</span>
                            <span className="text-sm font-medium text-m3-onSurface leading-snug">
                              {d.speaker || details.speaker || "Ustadz Pembina Sahil"}
                            </span>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-start gap-3">
                          <Clock className="w-4 h-4 text-m3-onSurfaceVariant shrink-0 mt-0.5" strokeWidth={1.5} />
                          <div>
                            <span className="text-xs text-m3-onSurfaceVariant block">Waktu pelaksanaan</span>
                            <span className="text-sm font-medium text-m3-onSurface leading-snug">
                              {d.timeInfo || details.time || `${formattedDay}, ${formattedDate}`}
                            </span>
                          </div>
                        </div>

                        {(d.location || details.location) && (
                          <div className="p-3.5 rounded-xl bg-m3-surfaceLow border border-m3-outline flex items-start gap-3 sm:col-span-2">
                            <MapPin className="w-4 h-4 text-m3-onSurfaceVariant shrink-0 mt-0.5" strokeWidth={1.5} />
                            <div className="flex-1">
                              <span className="text-xs text-m3-onSurfaceVariant block mb-0.5">Lokasi</span>
                              <span className="text-sm font-medium text-m3-onSurface leading-snug block">
                                {d.location || details.location}
                              </span>
                              {(d.mapsUrl || details.mapsUrl) && (
                                <a
                                  href={d.mapsUrl || details.mapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs text-m3-primary hover:underline font-medium mt-1.5"
                                >
                                  <span>Buka lokasi di Google Maps</span>
                                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline mb-6">
                        <span className="text-xs font-medium text-m3-onSurfaceVariant block mb-1.5">
                          Rincian acara
                        </span>
                        <p className="text-m3-onSurface leading-relaxed text-xs sm:text-sm whitespace-pre-line">
                          {d.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-m3-outline flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {d.youtubeUrl && (
                          <a
                            href={d.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-10 px-4 rounded-xl border border-m3-outline bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 ease-academic"
                          >
                            <Video className="w-4 h-4 text-m3-error" strokeWidth={1.5} />
                            <span>Rekaman / siaran langsung</span>
                          </a>
                        )}

                        {d.hasExam && (
                          <Link
                            href={`/dauroh/ujian/${d.id}`}
                            className="h-10 px-4 rounded-xl border border-m3-outline bg-m3-primaryContainer/50 hover:bg-m3-primaryContainer text-m3-onPrimaryContainer text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 ease-academic"
                          >
                            <FileQuestion className="w-4 h-4" strokeWidth={1.5} />
                            <span>Ikuti tes evaluasi</span>
                          </Link>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setFormError("");
                          setRegisteringDauroh(d);
                        }}
                        className="h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium px-5 rounded-xl transition-colors duration-150 ease-academic flex items-center justify-center gap-2 cursor-pointer text-sm shrink-0"
                      >
                        <span>Daftar dauroh</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="mt-10 bg-mti-navy dark:bg-[#111C24] text-white p-6 sm:p-8 rounded-2xl border border-m3-outline flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5">
          <div>
            <span className="text-xs font-medium text-[#ECC254] block mb-1">
              Arsip evaluasi peserta
            </span>
            <h3 className="text-lg sm:text-xl font-semibold text-white">Cek hasil evaluasi dan unduh transkrip nilai</h3>
            <p className="text-xs sm:text-sm text-[#D8EAF2] mt-1 max-w-lg">
              Masukkan nomor WhatsApp pendaftaran untuk melihat nilai ujian serta mengunduh transkrip atau sertifikat resmi.
            </p>
          </div>
          <Link
            href="/dauroh/sertifikat"
            className="h-11 px-5 bg-[#FFF0C2] hover:bg-[#FFE088] text-[#261A00] font-medium rounded-xl text-sm transition-colors duration-150 ease-academic shrink-0 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" strokeWidth={1.5} />
            <span>Cek hasil &amp; transkrip</span>
          </Link>
        </section>
      </main>

      {registeringDauroh && !registrationSuccess && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRegisteringDauroh(null)}>
          <div
            role="dialog"
            aria-label="Formulir pendaftaran dauroh"
            onClick={(e) => e.stopPropagation()}
            className="bg-m3-surface max-w-md w-full rounded-2xl p-6 sm:p-7 shadow-m3-3 border border-m3-outline"
          >
            <div className="flex justify-between items-start gap-3 mb-4">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Formulir pendaftaran dauroh
                </span>
                <h3 className="text-lg font-semibold text-m3-onSurface leading-snug">
                  {registeringDauroh.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRegisteringDauroh(null)}
                aria-label="Tutup formulir"
                className="w-9 h-9 rounded-lg text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceLow flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <p className="text-xs text-m3-onSurfaceVariant mb-5 leading-relaxed">
              Lengkapi nama dan nomor WhatsApp aktif Anda. Pendaftaran terbuka untuk umum tanpa biaya.
            </p>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="dauroh-name" className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                  Nama lengkap peserta
                </label>
                <input
                  id="dauroh-name"
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Abdullah Fulan"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                />
                <p className="text-xs text-m3-onSurfaceVariant mt-1">
                  {registeringDauroh?.hasCertificate
                    ? "Nama ini digunakan untuk pencetakan e-sertifikat resmi."
                    : "Digunakan untuk pencatatan kehadiran peserta."}
                </p>
              </div>

              <div>
                <label htmlFor="dauroh-wa" className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                  Nomor WhatsApp aktif
                </label>
                <input
                  id="dauroh-wa"
                  required
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Contoh: 08123456789"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none tabular-nums"
                />
                <p className="text-xs text-m3-onSurfaceVariant mt-1">
                  Digunakan sebagai identitas evaluasi dan unduh sertifikat.
                </p>
              </div>

              {formError && (
                <div role="alert" className="p-3 bg-m3-errorContainer text-m3-onErrorContainer text-xs rounded-xl">
                  {formError}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRegisteringDauroh(null)}
                  className="flex-1 h-11 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline font-medium rounded-xl text-sm transition-colors duration-150 ease-academic cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium rounded-xl text-sm transition-colors duration-150 ease-academic disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Mendaftarkan..." : "Kirim pendaftaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {registrationSuccess && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div role="dialog" aria-label="Pendaftaran berhasil" className="bg-m3-surface max-w-md w-full rounded-2xl p-6 sm:p-7 shadow-m3-3 border border-m3-outline text-center">
            <div className="w-12 h-12 bg-m3-secondaryContainer text-m3-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6" strokeWidth={1.5} />
            </div>

            <span className="text-xs font-medium px-3 py-1 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-lg inline-block mb-2">
              Pendaftaran berhasil
            </span>

            <h3 className="text-xl font-semibold text-m3-onSurface mb-1">
              Alhamdulillah, terdaftar
            </h3>
            <p className="text-sm font-medium text-m3-primary mb-3">
              {registrationSuccess.name}
            </p>

            <p className="text-xs text-m3-onSurfaceVariant mb-6 leading-relaxed">
              Anda resmi terdaftar pada dauroh <strong>{registrationSuccess.daurohTitle}</strong>. Simpan nomor WhatsApp <strong className="tabular-nums">{registrationSuccess.whatsapp}</strong> untuk {registrationSuccess.hasCertificate ? "evaluasi dan klaim sertifikat." : "evaluasi dan informasi kegiatan."}
            </p>

            <div className="space-y-2.5">
              {registrationSuccess.hasExam && (
                <Link
                  href={`/dauroh/ujian/${registrationSuccess.daurohId}?wa=${encodeURIComponent(registrationSuccess.whatsapp)}&name=${encodeURIComponent(registrationSuccess.name || "")}`}
                  className="w-full h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic"
                >
                  <FileQuestion className="w-4 h-4" strokeWidth={1.5} />
                  <span>Mulai kerjakan tes evaluasi</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  setRegistrationSuccess(null);
                  setRegisteringDauroh(null);
                }}
                className="w-full h-11 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline font-medium rounded-xl text-sm transition-colors duration-150 ease-academic cursor-pointer"
              >
                Tutup dan kembali
              </button>
            </div>
          </div>
        </div>
      )}

      {previewPosterUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewPosterUrl(null)}
        >
          <div
            className="relative max-w-2xl max-h-[92vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewPosterUrl(null)}
              className="absolute -top-3 -right-3 sm:top-2 sm:right-2 bg-mti-navy text-white w-10 h-10 rounded-xl shadow-m3-2 z-20 flex items-center justify-center cursor-pointer border border-white/20"
              aria-label="Tutup pratinjau poster"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <img
              src={previewPosterUrl}
              alt="Poster Dauroh"
              className="max-w-full max-h-[88vh] w-auto h-auto object-contain rounded-xl shadow-m3-3"
            />
          </div>
        </div>
      )}
    </div>
  );
}
