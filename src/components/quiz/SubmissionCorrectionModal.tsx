"use client";

import React, { useState, useEffect, useMemo } from "react";
import { 
  X, 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  Award, 
  Save, 
  Loader2, 
  RotateCcw, 
  FileText, 
  Check, 
  Clock, 
  AlertCircle 
} from "lucide-react";
import { StudentAnswer, Quiz, QuestionCorrection } from "@/types";
import { normalizeQuizType, getQuestionItemType, getQuestionCorrectKey, checkAnswerCorrectness } from "@/lib/utils/quiz";

interface SubmissionCorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  answer: StudentAnswer | null;
  quiz: Quiz | null;
  onSaved?: (updatedAnswer: StudentAnswer) => void;
}

export default function SubmissionCorrectionModal({
  isOpen,
  onClose,
  answer,
  quiz,
  onSaved,
}: SubmissionCorrectionModalProps) {
  const [teacherFeedback, setTeacherFeedback] = useState<string>("");
  const [corrections, setCorrections] = useState<Record<string | number, QuestionCorrection>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Synchronize state whenever opened or target answer changes
  useEffect(() => {
    if (answer) {
      setTeacherFeedback(answer.teacherFeedback || "");
      setCorrections(answer.corrections ? { ...answer.corrections } : {});
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [answer, isOpen]);

  // Questions and Quiz Type
  const questions = useMemo(() => {
    return Array.isArray(quiz?.questions) ? quiz!.questions : [];
  }, [quiz]);

  const totalQuestions = questions.length;

  // Determine correctness for each question (taking overrides into account)
  const questionEvaluations = useMemo(() => {
    if (!answer || totalQuestions === 0) return [];

    return questions.map((q, idx) => {
      const studentAns = answer.answers ? answer.answers[idx] ?? answer.answers[String(idx)] : null;
      const detail = answer.details ? answer.details[idx] ?? answer.details[String(idx)] : null;
      const type = getQuestionItemType(q, quiz?.quizType);
      const correctStr = detail?.correctAnswer || getQuestionCorrectKey(q, type);
      const isBonus = !!(q.isBonus || detail?.isBonus);

      // Default system evaluation
      const defaultCorrect = isBonus ? true : (detail ? !!detail.isCorrect : checkAnswerCorrectness(studentAns, q, type));

      // Check if teacher has overridden
      const corr = corrections[idx] || corrections[String(idx)];
      const hasOverride = corr?.overridden && typeof corr?.isCorrect === "boolean";
      const finalCorrect = hasOverride ? corr.isCorrect! : defaultCorrect;

      return {
        index: idx,
        question: q,
        studentAns,
        correctStr,
        isBonus,
        defaultCorrect,
        finalCorrect,
        hasOverride,
        note: corr?.note || "",
        type,
      };
    });
  }, [answer, questions, quiz?.quizType, corrections]);

  // Dynamic score recalculation based on current evaluation
  const calculatedScore = useMemo(() => {
    if (totalQuestions === 0) return answer?.score ?? 0;
    const correctCount = questionEvaluations.filter((ev) => ev.finalCorrect).length;
    return Math.round((correctCount / totalQuestions) * 100);
  }, [questionEvaluations, totalQuestions, answer?.score]);

  // Set explicit grade (especially for Jawaban Singkat / Isian)
  const handleSetExplicitGrade = (idx: number, isCorrect: boolean) => {
    const key = String(idx);
    const existing = corrections[key] || corrections[idx] || { note: "" };
    setCorrections({
      ...corrections,
      [key]: {
        ...existing,
        isCorrect,
        overridden: true,
      },
    });
  };

  // Toggle correctness override for a question
  const handleToggleOverride = (idx: number, currentFinalCorrect: boolean, defaultCorrect: boolean) => {
    const key = String(idx);
    const existing = corrections[key] || corrections[idx] || { note: "" };

    const newTarget = !currentFinalCorrect;
    if (newTarget === defaultCorrect) {
      // Reverted to default!
      const updated = { ...corrections };
      if (existing.note) {
        updated[key] = { note: existing.note, overridden: false };
      } else {
        delete updated[key];
        delete updated[idx];
      }
      setCorrections(updated);
    } else {
      // Set override
      setCorrections({
        ...corrections,
        [key]: {
          ...existing,
          isCorrect: newTarget,
          overridden: true,
        },
      });
    }
  };

  // Change per-question note
  const handleNoteChange = (idx: number, note: string) => {
    const key = String(idx);
    const existing = corrections[key] || corrections[idx] || {};
    setCorrections({
      ...corrections,
      [key]: {
        ...existing,
        note,
      },
    });
  };

  // Save correction
  const handleSave = async () => {
    if (!answer?.id) {
      setErrorMsg("ID jawaban tidak ditemukan");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/quiz/correction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answerId: answer.id,
          teacherFeedback,
          corrections,
          score: calculatedScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan hasil koreksi");
      }

      setSuccessMsg("Koreksi dan nilai berhasil disimpan!");
      if (onSaved && data.data) {
        onSaved(data.data as StudentAnswer);
      }

      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Terjadi kesalahan saat menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const formatDuration = (secs?: number) => {
    if (secs === undefined || secs === null) return "-";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen || !answer || !quiz) return null;

  return (
    <div
      className="fixed inset-0 bg-m3-background/70 backdrop-blur-md z-[300] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-correction-modal-title"
    >
      <div className="fixed inset-0" onClick={() => !saving && onClose()} />
      <div className="relative z-10 bg-m3-surface rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-m3-3 border border-m3-outline">
        
        {/* HEADER MODAL */}
        <div className="p-5 border-b border-m3-outline bg-m3-surfaceLow flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 id="submission-correction-modal-title" className="font-bold text-lg text-m3-onSurface">
                  Koreksi &amp; Penilaian: {answer.studentName}
                </h3>
                {answer.gradedAt && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline/40">
                    <Check className="w-3 h-3" /> Terkoreksi
                  </span>
                )}
              </div>
              <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                Kelas: <strong className="text-m3-onSurface">{answer.className || "Siswa"}</strong> · {quiz.title || quiz.subject}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Tutup modal koreksi jawaban"
            onClick={onClose}
            className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surfaceContainer rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* METRICS BAR */}
        <div className="bg-m3-surfaceContainer border-b border-m3-outline px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
          <div className="flex items-center gap-4 text-m3-onSurfaceVariant font-medium flex-wrap">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>Waktu Submit: <strong className="text-m3-onSurface">{new Date(answer.submittedAt || answer.timestamp || Date.now()).toLocaleString("id-ID")}</strong></span>
            </span>
            <span>Durasi: <strong className="text-m3-onSurface">{formatDuration(answer.timeSpent)}</strong></span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-m3-onSurfaceVariant font-semibold text-xs">Skor Terkalkulasi:</span>
              <span className={`px-3 py-1 rounded-xl text-sm font-bold border border-m3-outline/40 ${
                calculatedScore >= 80
                  ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                  : calculatedScore >= 60
                  ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                  : "bg-m3-errorContainer text-m3-onErrorContainer"
              }`}>
                {calculatedScore} / 100
              </span>
            </div>
            {answer.originalScore !== undefined && answer.originalScore !== calculatedScore && (
              <span className="text-xs text-m3-onSurfaceVariant">
                (Awal: {answer.originalScore})
              </span>
            )}
          </div>
        </div>

        {/* SCROLLABLE CONTENT BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-m3-background">
          
          {/* GENERAL TEACHER FEEDBACK CARD */}
          <div className="bg-m3-surface p-4 sm:p-5 rounded-2xl border border-m3-outline shadow-m3-1 space-y-2">
            <label className="flex items-center gap-2 font-semibold text-xs text-m3-onSurface">
              <MessageSquare className="w-4 h-4 text-m3-primary" />
              <span>Catatan &amp; Evaluasi Umum untuk Siswa</span>
            </label>
            <p className="text-xs text-m3-onSurfaceVariant">
              Catatan ini akan tampil langsung di halaman siswa saat mereka mereview hasil pengerjaan kuis/ujian ini.
            </p>
            <textarea
              rows={2}
              value={teacherFeedback}
              onChange={(e) => setTeacherFeedback(e.target.value)}
              placeholder="Tuliskan evaluasi menyeluruh, apresiasi, atau nasehat belajar untuk siswa..."
              className="w-full p-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary transition-colors"
            />
          </div>

          {/* PER QUESTION CORRECTION LIST */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-xs text-m3-onSurface flex items-center gap-1.5 tabular-nums">
                <FileText className="w-4 h-4 text-m3-primary" />
                <span>Rincian Pengerjaan Tiap Nomor ({questionEvaluations.length} Soal)</span>
              </h4>
              <span className="text-xs text-m3-onSurfaceVariant">
                Ustadz dapat mengoreksi kebenaran jawaban &amp; memberikan catatan khusus per butir nomor.
              </span>
            </div>

            {questionEvaluations.map((ev) => {
              const { index, question: q, studentAns, correctStr, isBonus, defaultCorrect, finalCorrect, hasOverride, note, type } = ev;

              return (
                <div
                  key={index}
                  className={`p-4 sm:p-5 rounded-2xl border shadow-m3-1 ${
                    finalCorrect
                      ? isBonus
                        ? "border-m3-tertiary/60 bg-m3-tertiaryContainer/20"
                        : "border-m3-secondary/60 bg-m3-surface"
                      : "border-m3-error/60 bg-m3-surface"
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* NOMOR SOAL BADGE */}
                    <span className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-xl font-bold text-xs tabular-nums ${
                      finalCorrect
                        ? isBonus
                          ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                        : "bg-m3-errorContainer text-m3-onErrorContainer"
                    }`}>
                      {index + 1}
                    </span>

                    {/* SOAL CONTENT */}
                    <div className="flex-1 space-y-3">
                      {/* Pertanyaan & Status */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold border border-m3-outline/40 ${
                              type === "isian"
                                ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                            }`}>
                              {type === "isian" ? "Jawaban Singkat" : type === "bs" ? "Benar / Salah" : "Pilihan Ganda"}
                            </span>
                            {isBonus && (
                              <span className="inline-block px-2 py-0.5 bg-m3-tertiaryContainer text-m3-onTertiaryContainer text-xs font-semibold rounded border border-m3-outline/40">
                                Soal Bonus (Poin Penuh)
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-sm text-m3-onSurface leading-relaxed">
                            {q.text || q.question}
                          </p>
                        </div>

                        {/* Status Koreksi & Tombol Override */}
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <div className="flex items-center gap-1.5">
                            {finalCorrect ? (
                              <span className="flex items-center gap-1 text-xs font-semibold text-m3-onSecondaryContainer bg-m3-secondaryContainer px-2.5 py-1 rounded-lg border border-m3-outline/40">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Benar
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs font-semibold text-m3-onErrorContainer bg-m3-errorContainer px-2.5 py-1 rounded-lg border border-m3-outline/40">
                                <XCircle className="w-3.5 h-3.5" /> Salah
                              </span>
                            )}

                            {/* Tombol Toggle Override */}
                            <button
                              type="button"
                              onClick={() => handleToggleOverride(index, finalCorrect, defaultCorrect)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer border ${
                                hasOverride
                                  ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-primary/40"
                                  : "bg-m3-surfaceContainer hover:bg-m3-surfaceLow text-m3-onSurface border-m3-outline"
                              }`}
                              title={hasOverride ? "Klik untuk reset ke penilaian otomatis sistem" : "Ubah status kebalikan (Benar/Salah)"}
                            >
                              {hasOverride ? (
                                <>
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Reset</span>
                                </>
                              ) : (
                                <span>Ubah Nilai</span>
                              )}
                            </button>
                          </div>

                          {hasOverride && (
                            <span className="text-xs font-semibold text-m3-primary">
                              Dinilai Guru
                            </span>
                          )}
                        </div>
                      </div>

                      {/* PILIHAN GANDA */}
                      {type === "pilgan" && q.options && q.options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.options.map((opt: string, optIdx: number) => {
                            const letter = String.fromCharCode(65 + optIdx);
                            const isSelected = studentAns === letter;
                            const isActualKey = correctStr === letter;

                            let optClass = "border-m3-outline text-m3-onSurfaceVariant bg-m3-surfaceLow";
                            if (isSelected && finalCorrect) {
                              optClass = "border-m3-secondary bg-m3-secondaryContainer/50 text-m3-onSurface font-semibold";
                            } else if (isSelected && !finalCorrect) {
                              optClass = "border-m3-error bg-m3-errorContainer/50 text-m3-onErrorContainer font-semibold";
                            } else if (isActualKey) {
                              optClass = "border-m3-secondary bg-m3-secondaryContainer/25 text-m3-secondary border-dashed border-2";
                            }

                            return (
                              <div key={optIdx} className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors ${optClass}`}>
                                <span className="w-6 h-6 flex items-center justify-center bg-m3-surface rounded-lg text-xs font-bold border border-m3-outline">
                                  {letter}
                                </span>
                                <span className="flex-1 line-clamp-2">{opt}</span>
                                {isSelected && (
                                  <span className="text-[11px] font-semibold bg-m3-surface px-2 py-0.5 rounded border border-m3-outline">
                                    Pilihan Siswa
                                  </span>
                                )}
                                {!isSelected && isActualKey && (
                                  <span className="text-[11px] font-semibold text-m3-secondary">
                                    Kunci
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* BENAR / SALAH */}
                      {type === "bs" && (
                        <div className="flex gap-3 text-xs">
                          {["Benar", "Salah"].map((opt) => {
                            const isSelected = studentAns === opt;
                            const isActualKey = correctStr === opt;

                            let optClass = "border-m3-outline text-m3-onSurfaceVariant bg-m3-surfaceLow";
                            if (isSelected && finalCorrect) {
                              optClass = "border-m3-secondary bg-m3-secondaryContainer/50 text-m3-onSurface font-semibold";
                            } else if (isSelected && !finalCorrect) {
                              optClass = "border-m3-error bg-m3-errorContainer/50 text-m3-onErrorContainer font-semibold";
                            } else if (isActualKey) {
                              optClass = "border-m3-secondary bg-m3-secondaryContainer/25 text-m3-secondary border-dashed border-2";
                            }

                            return (
                              <div key={opt} className={`flex-1 p-2.5 rounded-xl border text-center transition-colors ${optClass}`}>
                                <span className="font-semibold">{opt}</span>
                                {isSelected && (
                                  <span className="block text-[11px] font-semibold mt-1 bg-m3-surface py-0.5 rounded w-fit mx-auto px-2 border border-m3-outline">
                                    Pilihan Siswa
                                  </span>
                                )}
                                {!isSelected && isActualKey && (
                                  <span className="block text-[11px] font-semibold mt-1 text-m3-secondary">
                                    Kunci Jawaban
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* JAWABAN SINGKAT / ISIAN (DIKOREKSI USTADZ) */}
                      {type === "isian" && (
                        <div className="space-y-2.5 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="p-3 rounded-xl border border-m3-outline bg-m3-surfaceLow">
                              <span className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
                                Jawaban Tertulis Santri:
                              </span>
                              <p className="font-semibold text-m3-onSurface whitespace-pre-wrap leading-relaxed">
                                {studentAns ? String(studentAns) : <span className="italic text-m3-error">Tidak dijawab (Kosong)</span>}
                              </p>
                            </div>
                            <div className="p-3 rounded-xl border border-m3-outline bg-m3-secondaryContainer/40">
                              <span className="block text-xs font-semibold text-m3-secondary mb-1">
                                Pedoman / Kunci Jawaban Ustadz:
                              </span>
                              <p className="font-semibold text-m3-onSurface whitespace-pre-wrap leading-relaxed">
                                {correctStr || q.expectedAnswer || q.answer || "-"}
                              </p>
                            </div>
                          </div>

                          {/* Tombol Penilaian Cepat Ustadz untuk Jawaban Singkat */}
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-m3-tertiaryContainer/40 border border-m3-outline">
                            <span className="text-xs font-semibold text-m3-onTertiaryContainer">
                              Koreksi Ustadz untuk Jawaban Singkat ini:
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSetExplicitGrade(index, true)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer border ${
                                  finalCorrect
                                    ? "bg-m3-secondary text-white border-m3-secondary shadow-m3-1"
                                    : "bg-m3-surface text-m3-secondary border-m3-outline hover:bg-m3-secondaryContainer/40"
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Nilai Benar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetExplicitGrade(index, false)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer border ${
                                  !finalCorrect
                                    ? "bg-m3-error text-white border-m3-error shadow-m3-1"
                                    : "bg-m3-surface text-m3-error border-m3-outline hover:bg-m3-errorContainer/40"
                                }`}
                              >
                                <XCircle className="w-3.5 h-3.5" /> Nilai Salah
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* PEMBAHASAN / PENJELASAN BANK SOAL */}
                      {q.explanation && (
                        <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline text-xs text-m3-onSurfaceVariant flex items-start gap-2">
                          <AlertCircle className="w-3.5 h-3.5 text-m3-primary shrink-0 mt-0.5" />
                          <div>
                            <strong className="text-m3-onSurface">Penjelasan Sistem: </strong>
                            <span>{q.explanation}</span>
                          </div>
                        </div>
                      )}

                      {/* CATATAN / KOREKSI KHUSUS NOMOR INI */}
                      <div className="pt-2 border-t border-m3-outline">
                        <label className="block text-xs font-semibold text-m3-primary mb-1">
                          Catatan Koreksi Guru untuk Nomor {index + 1}:
                        </label>
                        <input
                          type="text"
                          value={note}
                          onChange={(e) => handleNoteChange(index, e.target.value)}
                          placeholder="Contoh: Jawaban kurang tepat, perhatikan syarat sah kedua pada buku bab 3..."
                          className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs text-m3-onSurface outline-none focus:border-m3-primary transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="p-4 sm:p-5 border-t border-m3-outline bg-m3-surface flex flex-wrap items-center justify-between gap-3">
          <div>
            {errorMsg && (
              <span className="text-xs font-semibold text-m3-error flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> {errorMsg}
              </span>
            )}
            {successMsg && (
              <span className="text-xs font-semibold text-m3-secondary flex items-center gap-1">
                <Check className="w-4 h-4" /> {successMsg}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-m3-surfaceContainer hover:bg-m3-surfaceLow border border-m3-outline text-m3-onSurface text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Tutup
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 bg-m3-primary hover:bg-m3-primary/90 text-white text-xs font-semibold rounded-xl shadow-m3-1 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 tabular-nums"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Simpan Koreksi &amp; Nilai ({calculatedScore} Poin)</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
