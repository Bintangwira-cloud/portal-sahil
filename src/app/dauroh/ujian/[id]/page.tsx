"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, HelpCircle, ShieldAlert, BookOpen, Check, X, MessageCircle, FileText, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { generateTranscriptPdf } from "@/lib/utils/certificate";

function DaurohUjianContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const daurohId = (params?.id as string) || "";
  const initialWa = searchParams.get("wa") || "";
  const initialName = searchParams.get("name") || "";

  const [loading, setLoading] = useState(true);
  const [examData, setExamData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [whatsapp, setWhatsapp] = useState(initialWa);
  const [isParticipantVerified, setIsParticipantVerified] = useState(false);
  const [participantName, setParticipantName] = useState(initialName);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [result, setResult] = useState<any>(null);
  const [showReview, setShowReview] = useState(false);

  const handleDownloadTranscript = async () => {
    if (!result) return;
    try {
      await generateTranscriptPdf({
        participantName: result.participantName || participantName || "Peserta Dauroh",
        whatsapp: whatsapp.trim(),
        daurohTitle: result.daurohTitle || examData?.title || "Ujian Evaluasi Dauroh",
        daurohDate: result.daurohDate || null,
        score: result.score,
        passingGrade: result.passingGrade,
        passed: result.passed,
        correctCount: result.correctCount,
        totalQuestions: result.totalQuestions,
        transcriptId: `TRX-${daurohId.slice(0, 6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`
      });
    } catch (err: any) {
      console.error(err);
      setFormError("Gagal mengunduh lembar transkrip: " + err.message);
    }
  };

  useEffect(() => {
    if (daurohId) {
      loadExam();
    }
  }, [daurohId]);

  useEffect(() => {
    if (user?.role === "siswa" && user?.name) {
      setParticipantName(user.name);
      if (user.username || (user as any).phone) {
        setWhatsapp((user as any).phone || user.username || "");
      }
      setIsParticipantVerified(true);
    } else {
      if (initialWa) setWhatsapp(initialWa);
      if (initialName) setParticipantName(initialName);
      if (initialWa && initialName) {
        setIsParticipantVerified(true);
      }
    }
  }, [user, initialWa, initialName]);

  const loadExam = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/dauroh/exam/${daurohId}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat soal ujian");
      }
      setExamData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (qId: string, optionIndex: number) => {
    setAnswers(prev => ({
      ...prev,
      [qId]: optionIndex
    }));
  };

  const handleSubmitExam = async () => {
    if (!examData) return;
    setFormError(null);

    const totalQ = examData.questions.length;
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < totalQ) {
      const confirmSubmit = confirm(`Anda baru menjawab ${answeredCount} dari ${totalQ} soal. Yakin ingin mengumpulkan sekarang?`);
      if (!confirmSubmit) return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/dauroh/exam/${daurohId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: participantName.trim(),
          whatsapp: whatsapp.trim(),
          userId: user?.id,
          answers
        })
      });

      const resData = await res.json();
      if (!res.ok) {
        setFormError(resData.error || "Gagal mengirim jawaban ujian");
        return;
      }

      setResult(resData);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setFormError("Terjadi kesalahan saat mengumpulkan ujian: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-m3-background flex flex-col items-center justify-center p-4">
        <Loader2 className="w-7 h-7 text-m3-primary animate-spin mb-3" strokeWidth={1.5} />
        <p className="text-m3-onSurfaceVariant font-medium text-sm">Memuat ujian evaluasi dauroh...</p>
      </div>
    );
  }

  if (error || !examData) {
    return (
      <div className="min-h-screen bg-m3-background flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-m3-surface p-8 rounded-2xl shadow-m3-1 border border-m3-outline text-center">
          <ShieldAlert className="w-10 h-10 text-m3-tertiary mx-auto mb-3" strokeWidth={1.5} />
          <h1 className="text-xl font-semibold text-m3-onSurface mb-2">Ujian belum tersedia</h1>
          <p className="text-m3-onSurfaceVariant text-sm mb-6 leading-relaxed">
            {error || "Soal ujian evaluasi belum dikonfigurasi untuk dauroh ini."}
          </p>
          <Link
            href="/dauroh"
            className="inline-flex items-center gap-2 px-5 h-11 bg-mti-navy text-white rounded-xl font-medium text-sm hover:bg-mti-navyLight transition-colors duration-150 ease-academic"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Kembali ke halaman dauroh</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!isParticipantVerified && user?.role !== "siswa") {
    return (
      <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col">
        <nav className="bg-mti-navy dark:bg-[#0B141D] text-white px-4 py-3.5 sticky top-0 z-50 border-b border-white/10">
          <div className="max-w-4xl mx-auto flex justify-between items-center">
            <Link href="/dauroh" className="font-medium text-sm sm:text-base flex items-center gap-2 hover:text-[#ECC254] transition-colors duration-150 ease-academic py-1">
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              <span>Kembali ke dauroh</span>
            </Link>
            <span className="text-xs bg-white/10 px-3 py-1 rounded-lg text-[#D8EAF2]">
              Evaluasi pemahaman
            </span>
          </div>
        </nav>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-m3-surface p-6 sm:p-8 rounded-2xl shadow-m3-1 border border-m3-outline">
            <div className="w-10 h-10 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <span className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
              Tes evaluasi pemahaman
            </span>
            <h1 className="text-xl font-semibold text-m3-onSurface mb-2">
              Registrasi peserta tes
            </h1>
            <p className="text-m3-onSurfaceVariant text-xs mb-6 leading-relaxed">
              Lengkapi nama lengkap dan nomor WhatsApp aktif Anda untuk memulai tes evaluasi materi <strong>{examData.title}</strong>.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFormError(null);
                if (!participantName.trim() || participantName.trim().length < 2) {
                  setFormError("Mohon masukkan nama lengkap minimal 2 karakter.");
                  return;
                }
                const cleanPhone = whatsapp.trim().replace(/[^0-9]/g, "");
                if (!cleanPhone || cleanPhone.length < 8) {
                  setFormError("Mohon masukkan nomor HP aktif minimal 8 digit angka.");
                  return;
                }
                setIsParticipantVerified(true);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="ujian-name" className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                  Nama lengkap {examData?.hasCertificate ? "(sesuai e-sertifikat)" : ""}
                </label>
                <input
                  id="ujian-name"
                  type="text"
                  required
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Contoh: Muhammad Abdullah"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none"
                />
              </div>

              <div>
                <label htmlFor="ujian-wa" className="block text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
                  Nomor HP / WhatsApp aktif
                </label>
                <input
                  id="ujian-wa"
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Contoh: 08123456789"
                  className="w-full h-11 px-3.5 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface text-sm focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20 outline-none tabular-nums"
                />
              </div>

              {formError && (
                <div role="alert" className="p-3 bg-m3-errorContainer text-m3-onErrorContainer text-xs rounded-xl">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white font-medium rounded-xl transition-colors duration-150 ease-academic text-sm cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Mulai kerjakan tes</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (result) {
    const rawGroupUrl = (result?.whatsappGroupUrl || examData?.whatsappGroupUrl || "").trim();
    const whatsappGroupLink = rawGroupUrl ? (rawGroupUrl.startsWith("http") ? rawGroupUrl : `https://${rawGroupUrl}`) : "";

    return (
      <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col">
        <nav className="bg-mti-navy dark:bg-[#0B141D] text-white px-4 py-3.5 sticky top-0 z-50 border-b border-white/10">
          <div className="max-w-4xl mx-auto flex justify-between items-center">
            <span className="font-semibold text-base">Hasil ujian evaluasi</span>
            <Link href="/dauroh" className="text-xs text-[#ECC254] hover:underline">
              Portal dauroh
            </Link>
          </div>
        </nav>

        <div className="flex-1 flex flex-col items-center justify-center p-4 py-8">
          <div className="max-w-xl w-full bg-m3-surface p-6 sm:p-8 rounded-2xl shadow-m3-1 border border-m3-outline text-center">
            {result.passed ? (
              <>
                <div className="w-12 h-12 bg-m3-secondaryContainer text-m3-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <span className="inline-block px-3 py-1 rounded-lg text-xs font-medium bg-m3-secondaryContainer text-m3-onSecondaryContainer mb-2">
                  Lulus evaluasi dauroh
                </span>
                <h1 className="text-2xl font-semibold text-m3-onSurface mb-1">
                  Alhamdulillah, selesai
                </h1>
              </>
            ) : (
              <>
                <div className="w-12 h-12 bg-m3-tertiaryContainer text-m3-tertiary rounded-xl flex items-center justify-center mx-auto mb-4">
                  <HelpCircle className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <span className="inline-block px-3 py-1 rounded-lg text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer mb-2">
                  Belum mencapai KKM
                </span>
                <h1 className="text-2xl font-semibold text-m3-onSurface mb-1">
                  Hasil evaluasi tercatat
                </h1>
              </>
            )}

            {(result.participantName || participantName) && (
              <p className="text-sm font-medium text-m3-primary mb-2">{result.participantName || participantName}</p>
            )}
            <p className="text-xs text-m3-onSurfaceVariant mb-6 leading-relaxed">
              {result.passed
                ? "Anda telah menyelesaikan rangkaian evaluasi pemahaman dauroh dengan hasil memenuhi batas kelulusan."
                : `Nilai Anda belum mencapai batas kelulusan (minimal ${result.passingGrade}). Pelajari pembahasan soal dan ulangi tes jika diperlukan.`}
            </p>

            <div className="bg-m3-surfaceLow border border-m3-outline rounded-xl p-4 mb-6 grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-xs text-m3-onSurfaceVariant block">Nilai</span>
                <span className={`text-2xl font-semibold tabular-nums ${result.passed ? "text-m3-secondary" : "text-m3-tertiary"}`}>
                  {result.score}
                </span>
              </div>
              <div>
                <span className="text-xs text-m3-onSurfaceVariant block">Benar</span>
                <span className="text-2xl font-semibold tabular-nums text-m3-onSurface">
                  {result.correctCount}/{result.totalQuestions}
                </span>
              </div>
              <div>
                <span className="text-xs text-m3-onSurfaceVariant block">KKM</span>
                <span className="text-2xl font-semibold tabular-nums text-m3-onSurfaceVariant">
                  {result.passingGrade}
                </span>
              </div>
            </div>

            {formError && (
              <div role="alert" className="mb-4 p-3 bg-m3-errorContainer text-m3-onErrorContainer text-xs rounded-xl text-left">
                {formError}
              </div>
            )}

            <div className="space-y-2.5">
              {!result.passed && (
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setAnswers({});
                    setCurrentIndex(0);
                    setShowReview(false);
                  }}
                  className="w-full h-11 bg-mti-navy hover:bg-mti-navyLight text-white font-medium rounded-xl transition-colors duration-150 ease-academic text-sm cursor-pointer"
                >
                  Ulangi ujian sekarang
                </button>
              )}

              {result.passed && whatsappGroupLink && (
                <a
                  href={whatsappGroupLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 bg-m3-secondary hover:opacity-90 text-white font-medium rounded-xl flex items-center justify-center gap-2 transition-opacity duration-150 ease-academic text-sm"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Gabung grup WhatsApp dauroh</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setShowReview(!showReview)}
                className="w-full h-11 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline font-medium rounded-xl flex items-center justify-center gap-2 transition-colors duration-150 ease-academic text-sm cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                <span>{showReview ? "Tutup pembahasan soal" : "Lihat pembahasan dan kunci jawaban"}</span>
              </button>

              {result.passed && (
                <button
                  type="button"
                  onClick={handleDownloadTranscript}
                  className="w-full h-11 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer font-medium rounded-xl flex items-center justify-center gap-2 transition-opacity duration-150 ease-academic text-sm cursor-pointer"
                >
                  <FileText className="w-4 h-4" strokeWidth={1.5} />
                  <span>Unduh lembar transkrip nilai (PDF)</span>
                </button>
              )}

              <Link
                href="/dauroh"
                className="w-full h-11 bg-m3-surface border border-m3-outline hover:bg-m3-surfaceLow text-m3-onSurface font-medium rounded-xl flex items-center justify-center text-sm transition-colors duration-150 ease-academic"
              >
                Kembali ke beranda dauroh
              </Link>
            </div>

            {showReview && result.review && result.review.length > 0 && (
              <div className="mt-8 text-left space-y-4 border-t border-m3-outline pt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-m3-onSurface text-base flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                    <span>Pembahasan soal</span>
                  </h2>
                  <span className="text-xs bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant px-2.5 py-1 rounded-lg font-medium tabular-nums">
                    {result.correctCount} / {result.totalQuestions} benar
                  </span>
                </div>

                <div className="space-y-4">
                  {result.review.map((item: any, qIdx: number) => (
                    <div
                      key={item.id || qIdx}
                      className={`p-4 rounded-xl border ${
                        item.isCorrect
                          ? "bg-m3-secondaryContainer/30 border-m3-secondary/30"
                          : "bg-m3-errorContainer/30 border-m3-error/30"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <span className="text-xs font-medium text-m3-onSurfaceVariant tabular-nums">
                          Soal {qIdx + 1}
                        </span>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-lg flex items-center gap-1 ${
                            item.isCorrect
                              ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                              : "bg-m3-errorContainer text-m3-onErrorContainer"
                          }`}
                        >
                          {item.isCorrect ? (
                            <>
                              <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> Benar
                            </>
                          ) : (
                            <>
                              <X className="w-3.5 h-3.5" strokeWidth={1.5} /> Belum tepat
                            </>
                          )}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-m3-onSurface mb-3 whitespace-pre-line leading-relaxed">
                        {item.question}
                      </p>

                      <div className="space-y-2 mb-3">
                        {item.options.map((opt: string, optIdx: number) => {
                          const isSelected = item.userAnswer === optIdx;
                          const isCorrectOpt = item.correctAnswer === optIdx;

                          let optClass = "border-m3-outline bg-m3-surface text-m3-onSurface";
                          if (isCorrectOpt) {
                            optClass = "border-m3-secondary bg-m3-secondaryContainer/60 text-m3-onSecondaryContainer font-medium";
                          } else if (isSelected && !isCorrectOpt) {
                            optClass = "border-m3-error bg-m3-errorContainer/60 text-m3-onErrorContainer line-through";
                          }

                          return (
                            <div
                              key={optIdx}
                              className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${optClass}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-m3-surfaceLow text-m3-onSurface flex items-center justify-center font-medium text-xs shrink-0 border border-m3-outline">
                                  {String.fromCharCode(65 + optIdx)}
                                </span>
                                <span>{opt}</span>
                              </div>
                              {isCorrectOpt && (
                                <span className="text-[11px] font-medium text-m3-onSecondaryContainer bg-m3-secondaryContainer px-2 py-0.5 rounded shrink-0">
                                  Kunci
                                </span>
                              )}
                              {isSelected && !isCorrectOpt && (
                                <span className="text-[11px] font-medium text-m3-onErrorContainer bg-m3-errorContainer px-2 py-0.5 rounded shrink-0">
                                  Pilihan Anda
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {item.explanation && (
                        <div className="p-3 bg-m3-tertiaryContainer/50 rounded-xl border border-m3-tertiary/20 text-xs text-m3-onTertiaryContainer mt-2">
                          <span className="font-medium block mb-0.5">Faedah pembahasan:</span>
                          <p className="leading-relaxed">{item.explanation}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = examData.questions[currentIndex];
  const totalQuestions = examData.questions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  return (
    <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col">
      <nav className="bg-mti-navy dark:bg-[#0B141D] text-white p-4 sticky top-0 z-50 border-b border-white/10">
        <div className="max-w-4xl mx-auto flex justify-between items-center gap-4">
          <div>
            <h1 className="font-semibold text-sm sm:text-base line-clamp-1">{examData.title}</h1>
            <p className="text-xs text-[#D8EAF2] tabular-nums">
              KKM: {examData.passingGrade} • {participantName || whatsapp}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs font-medium text-[#ECC254] tabular-nums">
              {answeredCount}/{totalQuestions} terjawab
            </span>
            <div className="w-24 sm:w-32 bg-white/20 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-[#70DB98] h-full rounded-full transition-[width] duration-200 ease-academic"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full p-4 sm:p-6 pb-20">
        {formError && (
          <div role="alert" className="mb-4 p-3 bg-m3-errorContainer text-m3-onErrorContainer text-xs rounded-xl">
            {formError}
          </div>
        )}

        {(() => {
          const isArabicText = (text: string) => /[\u0600-\u06FF]/.test(text || "");
          const isCurrentArabic = currentQuestion.language === "ar" || isArabicText(currentQuestion.question) || (currentQuestion.options || []).some((o: string) => isArabicText(o));
          const isTf = currentQuestion.type === "tf" || (Array.isArray(currentQuestion.options) && currentQuestion.options.length === 2 && (
            currentQuestion.options[0]?.toLowerCase().includes("benar") ||
            currentQuestion.options[0]?.includes("صحيح") ||
            currentQuestion.options[1]?.toLowerCase().includes("salah") ||
            currentQuestion.options[1]?.includes("خطأ")
          ));

          return (
            <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 shadow-m3-1 border border-m3-outline mb-6">
              <div className="flex items-center justify-between mb-4 border-b border-m3-outline pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-m3-onPrimaryContainer bg-m3-primaryContainer px-3 py-1 rounded-lg tabular-nums">
                    Pertanyaan {currentIndex + 1} dari {totalQuestions}
                  </span>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant">
                    {isTf ? "Benar / Salah" : "Pilihan ganda"}
                  </span>
                  {isCurrentArabic && (
                    <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-m3-tertiaryContainer text-m3-onTertiaryContainer font-arabic">
                      العربية
                    </span>
                  )}
                </div>

                {answers[currentQuestion.id] !== undefined && (
                  <span className="text-xs font-medium text-m3-secondary flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> Terjawab
                  </span>
                )}
              </div>

              <div dir={isCurrentArabic ? "rtl" : "ltr"} className={isCurrentArabic ? "text-right" : "text-left"}>
                <h2 className={`font-medium text-m3-onSurface mb-6 ${isCurrentArabic ? "text-xl sm:text-2xl font-arabic leading-[1.8]" : "text-base sm:text-lg leading-relaxed"}`}>
                  {currentQuestion.question}
                </h2>
              </div>

              {isTf ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[0, 1].map((optIdx) => {
                    const isTrueOpt = optIdx === 0;
                    const optText = currentQuestion.options?.[optIdx] || (isCurrentArabic ? (isTrueOpt ? "صحيح" : "خطأ") : (isTrueOpt ? "Benar" : "Salah"));
                    const isSelected = answers[currentQuestion.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectAnswer(currentQuestion.id, optIdx)}
                        className={`p-4 rounded-xl border transition-colors duration-150 ease-academic flex items-center justify-between cursor-pointer text-left ${
                          isSelected
                            ? isTrueOpt
                              ? "border-m3-secondary bg-m3-secondaryContainer/50 text-m3-onSecondaryContainer font-medium"
                              : "border-m3-error bg-m3-errorContainer/50 text-m3-onErrorContainer font-medium"
                            : "border-m3-outline hover:bg-m3-surfaceLow bg-m3-surface text-m3-onSurface"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? isTrueOpt ? "bg-m3-secondary text-white" : "bg-m3-error text-white"
                              : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline"
                          }`}>
                            {isTrueOpt ? <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} /> : <XCircle className="w-4 h-4" strokeWidth={1.5} />}
                          </div>
                          <div>
                            <span className={`block text-base font-medium ${isCurrentArabic ? "font-arabic" : ""}`}>
                              {optText}
                            </span>
                            <span className="text-xs text-m3-onSurfaceVariant block">
                              {isCurrentArabic ? (isTrueOpt ? "العبارة صحيحة" : "العبارة خاطئة") : (isTrueOpt ? "Pernyataan ini benar" : "Pernyataan ini salah")}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5" dir={isCurrentArabic ? "rtl" : "ltr"}>
                  {currentQuestion.options.map((opt: string, optIdx: number) => {
                    const isSelected = answers[currentQuestion.id] === optIdx;
                    const optionLettersEn = ["A", "B", "C", "D", "E"];
                    const optionLettersAr = ["أ", "ب", "ج", "د", "هـ"];
                    const letter = isCurrentArabic ? (optionLettersAr[optIdx] || optIdx + 1) : (optionLettersEn[optIdx] || optIdx + 1);

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectAnswer(currentQuestion.id, optIdx)}
                        className={`w-full text-start p-3.5 rounded-xl border transition-colors duration-150 ease-academic flex items-start gap-3 cursor-pointer ${
                          isSelected
                            ? "border-m3-primary bg-m3-primaryContainer/40 text-m3-onSurface font-medium"
                            : "border-m3-outline hover:bg-m3-surfaceLow bg-m3-surface text-m3-onSurface"
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-medium text-xs shrink-0 ${
                            isSelected
                              ? "bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary"
                              : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline"
                          }`}
                        >
                          {letter}
                        </span>
                        <span className={`pt-1 flex-1 ${isCurrentArabic ? "font-arabic text-base leading-[1.75]" : "text-sm leading-relaxed"}`}>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        <div className="bg-m3-surface rounded-2xl p-5 shadow-m3-1 border border-m3-outline mb-6">
          <span className="text-xs font-medium text-m3-onSurfaceVariant block mb-3">
            Navigasi nomor soal
          </span>
          <div className="flex flex-wrap gap-2">
            {examData.questions.map((q: any, idx: number) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCurrent = currentIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-10 h-10 rounded-lg font-medium text-xs tabular-nums transition-colors duration-150 ease-academic cursor-pointer ${
                    isCurrent
                      ? "bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary"
                      : isAnswered
                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-secondary/30"
                      : "bg-m3-surfaceLow text-m3-onSurface hover:bg-m3-outlineVariant border border-m3-outline"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
            className="h-11 px-4 rounded-xl font-medium text-sm bg-m3-surface border border-m3-outline text-m3-onSurface hover:bg-m3-surfaceLow transition-colors duration-150 ease-academic disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Sebelumnya</span>
          </button>

          {currentIndex < totalQuestions - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex(prev => Math.min(totalQuestions - 1, prev + 1))}
              className="h-11 px-5 rounded-xl font-medium text-sm bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white transition-colors duration-150 ease-academic cursor-pointer flex items-center gap-2"
            >
              <span>Berikutnya</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitExam}
              className="h-11 px-6 rounded-xl font-medium text-sm bg-m3-secondary hover:opacity-90 text-white transition-opacity duration-150 ease-academic disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>{submitting ? "Mengirim jawaban..." : "Selesai dan kumpulkan"}</span>
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default function DaurohUjianPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-m3-background flex flex-col items-center justify-center p-4">
        <Loader2 className="w-7 h-7 text-m3-primary animate-spin mb-3" strokeWidth={1.5} />
        <p className="text-m3-onSurfaceVariant font-medium text-sm">Memuat halaman ujian...</p>
      </div>
    }>
      <DaurohUjianContent />
    </Suspense>
  );
}
