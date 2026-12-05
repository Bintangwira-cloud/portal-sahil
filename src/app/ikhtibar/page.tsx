"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Mic,
  Volume2,
  VolumeX,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  Printer,
  User,
  GraduationCap,
  Send,
  Loader2,
  Check,
  AlertCircle,
  Radio,
} from "lucide-react";
import {
  startIkhtibarSessionAction,
  submitIkhtibarAnswerAction,
  StudentSessionInfo,
  QuestionData,
  FinalAssessmentReport,
  QnAPair,
  IkhtibarLevel,
  IkhtibarTopic,
} from "@/app/actions/ikhtibar-actions";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function IkhtibarArabPage() {
  const [phase, setPhase] = useState<"setup" | "exam" | "report">("setup");

  const [studentName, setStudentName] = useState("");
  const [className, setClassName] = useState("SMA Kelas 1");
  const [level, setLevel] = useState<IkhtibarLevel>("mubtadi");
  const [topic, setTopic] = useState<IkhtibarTopic>("campuran");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [formError, setFormError] = useState("");

  const [loading, setLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(null);
  const [studentAnswerText, setStudentAnswerText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [history, setHistory] = useState<QnAPair[]>([]);
  const [latestFeedback, setLatestFeedback] = useState<{
    arabic: string;
    notes: string;
    score: number;
  } | null>(null);

  const [finalReport, setFinalReport] = useState<FinalAssessmentReport | null>(null);

  const recognitionRef = useRef<any>(null);
  const isListeningIntentRef = useRef<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const vadIntervalRef = useRef<any>(null);
  const hasSpokenRef = useRef<boolean>(false);
  const silenceStartRef = useRef<number | null>(null);

  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [sttStatusMessage, setSttStatusMessage] = useState<{
    type: "info" | "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const [autoFlow, setAutoFlow] = useState<boolean>(true);
  const autoFlowRef = useRef<boolean>(true);
  const autoSubmitTimerRef = useRef<any>(null);

  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [voicePitch] = useState<number>(0.8);
  const [isPlayingTestVoice, setIsPlayingTestVoice] = useState<boolean>(false);
  const [isUstadzSpeaking, setIsUstadzSpeaking] = useState<boolean>(false);
  const [showManualInput, setShowManualInput] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const findBestMaleVoice = () => {
      const allVoices = window.speechSynthesis.getVoices();
      if (!allVoices || allVoices.length === 0) return;

      const arabicVoices = allVoices.filter(
        (v) =>
          v.lang.startsWith("ar") ||
          v.lang.includes("ar-") ||
          v.name.toLowerCase().includes("arabic")
      );

      setAvailableVoices(arabicVoices);

      const maleKeywords = ["hamed", "naayf", "shakir", "tarik", "maged", "male", "bassam", "ali", "ahmed", "khalid", "rashid", "youssef", "adam", "salman", "bilal"];
      const femaleKeywords = ["hoda", "salma", "zariyah", "laila", "mariam", "fatima", "zeina", "female", "sana", "dina", "rana", "noura", "mouna"];

      let best = arabicVoices.find((v) => {
        const lower = v.name.toLowerCase();
        return maleKeywords.some((m) => lower.includes(m)) && !femaleKeywords.some((f) => lower.includes(f));
      });

      if (!best) {
        best = arabicVoices.find((v) => !femaleKeywords.some((f) => v.name.toLowerCase().includes(f)));
      }

      if (!best && arabicVoices.length > 0) {
        best = arabicVoices[0];
      }

      if (best) setSelectedVoice(best);
    };

    findBestMaleVoice();
    window.speechSynthesis.onvoiceschanged = findBestMaleVoice;

    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recog = new SpeechRecognition();
        recog.lang = "ar-SA";
        recog.continuous = true;
        recog.interimResults = true;
        recog.maxAlternatives = 1;

        recog.onstart = () => {
          setIsListening(true);
        };

        recog.onresult = (event: any) => {
          let fullTranscript = "";
          for (let i = 0; i < event.results.length; ++i) {
            const transcript = event.results[i][0]?.transcript || "";
            if (transcript) fullTranscript += transcript + " ";
          }
          const cleaned = fullTranscript.trim();
          if (cleaned) {
            setStudentAnswerText(cleaned);
            setSttStatusMessage({
              type: "success",
              text: "Suara terdeteksi oleh browser.",
            });
          }
        };

        recog.onerror = (e: any) => {
          if (e.error === "no-speech" || e.error === "aborted") return;
          if (e.error === "not-allowed" || e.error === "service-not-allowed") {
            isListeningIntentRef.current = false;
            setIsListening(false);
          }
        };

        recog.onend = () => {
          if (isListeningIntentRef.current) {
            try {
              recog.start();
            } catch {
              setTimeout(() => {
                if (isListeningIntentRef.current) {
                  try {
                    recog.start();
                  } catch {
                    setIsListening(false);
                  }
                }
              }, 250);
            }
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = recog;
      }
    }
  }, []);

  const speakArabic = (text: string, onEndCallback?: () => void) => {
    if (!voiceEnabled || typeof window === "undefined" || !text) {
      setIsUstadzSpeaking(false);
      if (onEndCallback) onEndCallback();
      return;
    }

    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.currentTime = 0;
      } catch {}
      currentAudioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    setIsUstadzSpeaking(true);

    const finishSpeaking = () => {
      setIsUstadzSpeaking(false);
      if (onEndCallback) onEndCallback();
    };

    try {
      const audioUrl = `/api/tts?text=${encodeURIComponent(text)}&voice=gemini`;
      const audio = new Audio(audioUrl);
      currentAudioRef.current = audio;

      audio.onended = () => {
        currentAudioRef.current = null;
        finishSpeaking();
      };

      audio.onerror = () => {
        if ("speechSynthesis" in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = "ar-SA";
          if (selectedVoice) utterance.voice = selectedVoice;
          utterance.pitch = voicePitch;
          utterance.rate = 0.85;
          utterance.onend = finishSpeaking;
          utterance.onerror = finishSpeaking;
          window.speechSynthesis.speak(utterance);
        } else {
          finishSpeaking();
        }
      };

      audio.play().catch(() => {
        finishSpeaking();
      });
    } catch {
      finishSpeaking();
    }
  };

  const handleTestVoice = () => {
    setIsPlayingTestVoice(true);
    const testSample =
      "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ. أَنَا أُسْتَاذُكُمْ أَحْمَدُ لِلِاخْتِبَارِ الشَّفَهِيِّ.";
    speakArabic(testSample, () => {
      setIsPlayingTestVoice(false);
    });
  };

  const initAudioContext = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current || audioContextRef.current.state === "closed") {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === "suspended") {
        audioContextRef.current.resume();
      }
      const source = audioContextRef.current.createMediaStreamSource(stream);
      const analyser = audioContextRef.current.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.3;
      source.connect(analyser);
      analyserRef.current = analyser;
    } catch {}
  };

  const getOrCreateAudioStream = async (): Promise<MediaStream | null> => {
    if (audioStreamRef.current && audioStreamRef.current.active) {
      const liveTracks = audioStreamRef.current.getAudioTracks().filter((t) => t.readyState === "live");
      if (liveTracks.length > 0) return audioStreamRef.current;
    }

    if (!navigator?.mediaDevices?.getUserMedia) return null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      audioStreamRef.current = stream;
      initAudioContext(stream);
      return stream;
    } catch {
      return null;
    }
  };

  const cleanupAudioStream = () => {
    stopVadMonitoring();
    if (audioStreamRef.current) {
      try {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      } catch {}
      audioStreamRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupAudioStream();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
      if (currentAudioRef.current) {
        try {
          currentAudioRef.current.pause();
          currentAudioRef.current = null;
        } catch {}
      }
    };
  }, []);

  const startVadMonitoring = () => {
    stopVadMonitoring();
    hasSpokenRef.current = false;
    silenceStartRef.current = null;

    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    vadIntervalRef.current = setInterval(() => {
      if (!isListeningIntentRef.current) return;
      analyser.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      const average = sum / dataArray.length;

      if (average > 18) {
        hasSpokenRef.current = true;
        silenceStartRef.current = null;
      } else if (hasSpokenRef.current) {
        if (silenceStartRef.current === null) {
          silenceStartRef.current = Date.now();
        } else if (Date.now() - silenceStartRef.current >= 1500) {
          stopVadMonitoring();
          if (autoFlowRef.current) stopRecording();
        }
      }
    }, 100);
  };

  const stopVadMonitoring = () => {
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    silenceStartRef.current = null;
  };

  const startRecording = async () => {
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.currentTime = 0;
      } catch {}
      currentAudioRef.current = null;
    }

    setSttStatusMessage(null);
    audioChunksRef.current = [];
    setRecordingSeconds(0);

    try {
      const stream = await getOrCreateAudioStream();
      if (!stream) {
        setFormError("Browser ini belum mendapat izin mikrofon. Izinkan akses mikrofon atau gunakan input teks manual.");
        return;
      }

      let mimeType = "audio/webm;codecs=opus";
      if (typeof MediaRecorder !== "undefined" && !MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      }

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stopVadMonitoring();
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }

        const chunks = [...audioChunksRef.current];
        if (chunks.length > 0) {
          const audioBlob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });

          if (audioBlob.size > 400) {
            setIsTranscribing(true);
            setSttStatusMessage({
              type: "info",
              text: "Mengirim rekaman lisan untuk dievaluasi...",
            });

            try {
              const reader = new FileReader();
              reader.onloadend = async () => {
                const base64Audio = (reader.result as string)?.split(",")[1];
                if (base64Audio) {
                  await executeSubmitAnswer({
                    audioBase64: base64Audio,
                    audioMimeType: audioBlob.type || "audio/webm",
                  });
                }
                setIsTranscribing(false);
              };
              reader.readAsDataURL(audioBlob);
            } catch {
              setIsTranscribing(false);
              setSttStatusMessage({
                type: "warning",
                text: "Gagal memproses rekaman suara. Silakan ketik jawaban secara manual.",
              });
            }
          } else {
            setSttStatusMessage({
              type: "warning",
              text: "Suara terlalu singkat atau tidak terdengar. Silakan ulangi.",
            });
          }
        }
      };

      recorder.start(250);
      setIsListening(true);
      isListeningIntentRef.current = true;

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 25) {
            stopRecording();
            return 25;
          }
          return prev + 1;
        });
      }, 1000);

      startVadMonitoring();

      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {}
      }
    } catch {
      setIsListening(false);
      isListeningIntentRef.current = false;
      stopVadMonitoring();
      setFormError("Tidak dapat mengakses mikrofon. Pastikan izin mikrofon aktif di browser.");
    }
  };

  const stopRecording = () => {
    isListeningIntentRef.current = false;
    setIsListening(false);
    stopVadMonitoring();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const cancelAutoSubmit = () => {
    if (autoSubmitTimerRef.current) {
      clearInterval(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
  };

  const toggleListening = () => {
    cancelAutoSubmit();
    if (isListening) stopRecording();
    else startRecording();
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!studentName.trim()) {
      setFormError("Harap masukkan nama santri terlebih dahulu.");
      return;
    }

    await getOrCreateAudioStream();

    cancelAutoSubmit();
    setLoading(true);
    const sessionInfo: StudentSessionInfo = {
      studentName: studentName.trim(),
      className,
      level,
      topic,
    };

    const res = await startIkhtibarSessionAction(sessionInfo);
    setLoading(false);

    if (res.success && res.firstQuestion) {
      setCurrentQuestion(res.firstQuestion);
      setHistory([]);
      setLatestFeedback(null);
      setStudentAnswerText("");
      stopRecording();
      setSttStatusMessage(null);
      setPhase("exam");
      speakArabic(res.firstQuestion.questionArabic, () => {
        if (autoFlowRef.current) {
          setTimeout(() => startRecording(), 400);
        }
      });
    } else {
      setFormError(res.error || "Gagal memulai sesi ujian lisan. Silakan coba kembali.");
    }
  };

  const executeSubmitAnswer = async (params?: {
    textAnswer?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    cancelAutoSubmit();
    if (!currentQuestion) return;

    const textToSubmit = params?.textAnswer !== undefined ? params.textAnswer.trim() : studentAnswerText.trim();
    const audioBase64 = params?.audioBase64;
    const audioMimeType = params?.audioMimeType;

    if (!audioBase64 && !textToSubmit) {
      setFormError("Harap rekam suara atau ketik jawaban antum terlebih dahulu.");
      return;
    }

    setFormError("");
    stopRecording();
    setLoading(true);

    const sessionInfo: StudentSessionInfo = {
      studentName: studentName.trim(),
      className,
      level,
      topic,
    };

    const res = await submitIkhtibarAnswerAction({
      sessionInfo,
      currentQuestionNumber: currentQuestion.questionNumber,
      currentQuestionArabic: currentQuestion.questionArabic,
      studentAnswerText: textToSubmit,
      studentAudioBase64: audioBase64,
      audioMimeType: audioMimeType,
      previousHistory: history,
    });

    setLoading(false);

    if (res.success && res.result) {
      const evalResult = res.result;
      const actualAnswer = res.transcribedText || textToSubmit || "Jawaban lisan";

      setStudentAnswerText(actualAnswer);

      const newPair: QnAPair = {
        questionNumber: currentQuestion.questionNumber,
        questionArabic: currentQuestion.questionArabic,
        studentAnswer: actualAnswer,
        score: evalResult.score,
        notes: evalResult.notesIndonesian,
      };
      setHistory((prev) => [...prev, newPair]);

      setLatestFeedback({
        arabic: evalResult.verbalResponseArabic,
        notes: evalResult.notesIndonesian,
        score: evalResult.score,
      });

      setSttStatusMessage({
        type: "success",
        text: `Ucapan terdeteksi: "${actualAnswer}"`,
      });

      if (evalResult.isCompleted && evalResult.finalReport) {
        speakArabic(evalResult.verbalResponseArabic);
        setFinalReport(evalResult.finalReport);
        setPhase("report");
        cleanupAudioStream();
      } else if (evalResult.nextQuestion) {
        setCurrentQuestion(evalResult.nextQuestion);
        const combinedSpeech = `${evalResult.verbalResponseArabic}. ${evalResult.nextQuestion.questionArabic}`;
        speakArabic(combinedSpeech, () => {
          if (autoFlowRef.current) {
            setTimeout(() => startRecording(), 400);
          }
        });
      }
    } else {
      setFormError(res.error || "Gagal mengevaluasi jawaban.");
    }
  };

  const handleSubmitAnswer = () => {
    executeSubmitAnswer({ textAnswer: studentAnswerText });
  };

  const handleReset = () => {
    if (confirm("Apakah antum ingin mengulang ujian lisan dari awal?")) {
      cancelAutoSubmit();
      cleanupAudioStream();
      setPhase("setup");
      setCurrentQuestion(null);
      setHistory([]);
      setLatestFeedback(null);
      setFinalReport(null);
      setStudentAnswerText("");
      stopRecording();
      setSttStatusMessage(null);
      setIsUstadzSpeaking(false);
      setShowManualInput(false);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (currentAudioRef.current) {
        try {
          currentAudioRef.current.pause();
          currentAudioRef.current = null;
        } catch {}
      }
    }
  };

  return (
    <div className="min-h-screen bg-m3-background text-m3-onSurface flex flex-col justify-between">
      <header className="border-b border-m3-outline bg-m3-surface sticky top-0 z-50 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              aria-label="Kembali ke halaman masuk"
              className="w-10 h-10 rounded-xl bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary flex items-center justify-center font-arabic text-lg shrink-0"
            >
              س
            </Link>
            <div className="min-w-0">
              <span className="text-xs font-medium text-m3-primary font-arabic block leading-[1.4]">
                الِاخْتِبَارُ الشَّفَهِيُّ
              </span>
              <h1 className="text-sm sm:text-base font-semibold text-m3-onSurface truncate leading-tight">
                Ikhtibar Syafahi • Ujian Lisan Bahasa Arab
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className={`h-9 px-3 rounded-lg text-xs font-medium border transition-colors duration-150 ease-academic flex items-center gap-1.5 cursor-pointer ${
                voiceEnabled
                  ? "bg-m3-secondaryContainer border-m3-secondary/30 text-m3-onSecondaryContainer"
                  : "bg-m3-surfaceLow border-m3-outline text-m3-onSurfaceVariant"
              }`}
              title={voiceEnabled ? "Suara penguji aktif" : "Suara penguji nonaktif"}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4" strokeWidth={1.5} /> : <VolumeX className="w-4 h-4" strokeWidth={1.5} />}
              <span className="hidden sm:inline">{voiceEnabled ? "Audio aktif" : "Audio bisu"}</span>
            </button>

            <ThemeToggle variant="icon" className="!w-9 !h-9" />

            <Link
              href="/dashboard"
              className="h-9 px-3.5 rounded-lg bg-m3-surfaceLow hover:bg-m3-outlineVariant border border-m3-outline text-xs font-medium text-m3-onSurface flex items-center transition-colors duration-150 ease-academic"
            >
              Portal
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 max-w-4xl mx-auto w-full">
        {phase === "setup" && (
          <div className="w-full bg-m3-surface border border-m3-outline rounded-2xl p-6 sm:p-8 shadow-m3-1 space-y-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-m3-primary">
                Ujian lisan bahasa Arab
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-m3-onSurface tracking-tight text-balance">
                Evaluasi kefasihan dan kaidah bahasa Arab
              </h2>
              <p className="text-sm text-m3-onSurfaceVariant leading-relaxed">
                Uji pelafalan, ketepatan harakat nahwu dan shorof, serta penguasaan mufrodat melalui tanya jawab lisan interaktif.
              </p>
            </div>

            {formError && (
              <div role="alert" className="p-3 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleStartExam} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="ikhtibar-name" className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                    <User className="w-4 h-4" strokeWidth={1.5} />
                    <span>Nama lengkap santri</span>
                  </label>
                  <input
                    id="ikhtibar-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Contoh: Abdullah bin Fulan"
                    className="w-full h-11 px-3.5 bg-m3-surface border border-m3-outline rounded-xl text-sm text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ikhtibar-class" className="text-xs font-medium text-m3-onSurfaceVariant flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" strokeWidth={1.5} />
                    <span>Kelas atau jenjang</span>
                  </label>
                  <select
                    id="ikhtibar-class"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full h-11 px-3.5 bg-m3-surface border border-m3-outline rounded-xl text-sm text-m3-onSurface outline-none focus:border-m3-primary cursor-pointer"
                  >
                    <option value="SD / Salafiyah Ula">SD / Salafiyah Ula</option>
                    <option value="SMA Kelas 1">SMA Kelas 1</option>
                    <option value="SMA Kelas 2">SMA Kelas 2</option>
                    <option value="SMA Kelas 3">SMA Kelas 3</option>
                    <option value="MTI - Angkatan 1">MTI (Ma&apos;had Ta&apos;shil) - Angkatan 1</option>
                    <option value="MTI - Angkatan 2">MTI (Ma&apos;had Ta&apos;shil) - Angkatan 2</option>
                    <option value="Umum">Umum / Mandiri</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Tingkat kemampuan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: "mubtadi",
                      name: "Mubtadi' (Dasar)",
                      arabic: "مُبْتَدِئ",
                      desc: "Mufrodat harian, kalimat 2 sampai 3 kata, isim isyarah dan dhamir dasar.",
                    },
                    {
                      id: "mutawassith",
                      name: "Mutawassith (Menengah)",
                      arabic: "مُتَوَسِّط",
                      desc: "Kaidah fi'il dan fa'il, penyusunan jumlah mufidah, dan percakapan ma'had.",
                    },
                    {
                      id: "mutaqaddim",
                      name: "Mutaqaddim (Lanjutan)",
                      arabic: "مُتَقَدِّم",
                      desc: "I'rab kalimat, kaidah nahwu Al-Ajurumiyah, dan syarah matan diniyah.",
                    },
                  ].map((lvl) => {
                    const active = level === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setLevel(lvl.id as IkhtibarLevel)}
                        className={`p-4 rounded-xl border text-left transition-colors duration-150 ease-academic cursor-pointer flex flex-col justify-between ${
                          active
                            ? "border-m3-primary bg-m3-primaryContainer/50 text-m3-onSurface"
                            : "border-m3-outline bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-surface"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-semibold text-m3-onSurface">{lvl.name}</span>
                          <span className="text-sm font-medium font-arabic text-m3-primary">
                            {lvl.arabic}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-m3-onSurfaceVariant">{lvl.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Fokus bidang ujian
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { id: "campuran", name: "Campuran komprehensif (disarankan)", span: true },
                    { id: "mufrodat", name: "Mufrodat dan kosakata" },
                    { id: "qawaid", name: "Kaidah nahwu dan shorof" },
                    { id: "hiwar", name: "Kalam dan hiwar (percakapan)" },
                    { id: "matan_diniyah", name: "Matan diniyah (Ushul Tsalatsah)" },
                  ].map((top) => {
                    const active = topic === top.id;
                    return (
                      <button
                        key={top.id}
                        type="button"
                        onClick={() => setTopic(top.id as IkhtibarTopic)}
                        className={`${top.span ? "sm:col-span-2" : ""} h-11 px-4 rounded-xl border text-xs font-medium transition-colors duration-150 ease-academic text-left flex items-center justify-between cursor-pointer ${
                          active
                            ? "bg-mti-navy text-white border-mti-navy dark:bg-m3-primary dark:text-m3-onPrimary dark:border-m3-primary"
                            : "bg-m3-surfaceLow border-m3-outline text-m3-onSurface hover:bg-m3-surface"
                        }`}
                      >
                        <span>{top.name}</span>
                        {active && <Check className="w-4 h-4 shrink-0" strokeWidth={1.5} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-m3-surface border border-m3-outline text-m3-primary flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-m3-onSurface flex items-center gap-2 flex-wrap">
                        <span>Suara penguji bahasa Arab</span>
                        <span className="font-arabic font-normal text-m3-primary">صَوْتُ الذَّكَر</span>
                      </h3>
                      <p className="text-xs text-m3-onSurfaceVariant">
                        Pelafalan fusha pria melalui mesin audio server
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestVoice}
                    disabled={isPlayingTestVoice}
                    className="h-10 px-4 bg-m3-surface hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-xl text-xs font-medium transition-colors duration-150 ease-academic flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Volume2 className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                    <span>{isPlayingTestVoice ? "Sedang memutar..." : "Tes suara penguji"}</span>
                  </button>
                </div>

                {availableVoices.length > 1 && (
                  <div className="pt-2.5 border-t border-m3-outline flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                    <span className="text-m3-onSurfaceVariant shrink-0">Cadangan suara browser:</span>
                    <select
                      value={selectedVoice?.name || ""}
                      onChange={(e) => {
                        const v = availableVoices.find((item) => item.name === e.target.value);
                        if (v) setSelectedVoice(v);
                      }}
                      className="w-full sm:w-auto h-9 px-2.5 bg-m3-surface border border-m3-outline rounded-lg text-xs text-m3-onSurface outline-none cursor-pointer"
                    >
                      {availableVoices.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-m3-surface border border-m3-outline text-m3-primary flex items-center justify-center shrink-0">
                    <Radio className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-m3-onSurface block">
                      Mode hiwar mengalir (otomatis 2 arah)
                    </span>
                    <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                      Mikrofon aktif otomatis setelah soal dibacakan dan jawaban dikirim setelah jeda hening.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoFlow}
                  aria-label="Aktifkan mode hiwar mengalir"
                  onClick={() => {
                    const nextVal = !autoFlow;
                    setAutoFlow(nextVal);
                    autoFlowRef.current = nextVal;
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 ease-academic self-end sm:self-center ${
                    autoFlow ? "bg-m3-secondary" : "bg-m3-outline"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-m3-1 transition-transform duration-150 ease-academic ${
                      autoFlow ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline text-xs text-m3-onSurfaceVariant space-y-1.5">
                <div className="flex items-center gap-2 font-medium text-m3-onSurface">
                  <HelpCircle className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                  <span>Alur ujian lisan</span>
                </div>
                <ul className="list-disc list-inside space-y-1">
                  <li>Terdiri dari 5 pertanyaan terarah yang dibacakan dalam bahasa Arab fusha.</li>
                  <li>Tekan tombol mikrofon untuk menjawab langsung atau gunakan input teks bila perlu.</li>
                  <li>Setiap jawaban langsung dievaluasi harakat serta ketepatan maknanya.</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 px-6 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 ease-academic cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Menyiapkan sesi ujian...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" strokeWidth={1.5} />
                    <span>Mulai ujian lisan</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {phase === "exam" && currentQuestion && (
          <div className="w-full space-y-5">
            {formError && (
              <div role="alert" className="p-3 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer text-xs">
                {formError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 bg-m3-surface px-4 py-3 rounded-xl border border-m3-outline text-xs">
              <div className="flex items-center gap-2">
                <span className="font-medium text-m3-onSurface">{studentName}</span>
                <span className="text-m3-onSurfaceVariant">({className})</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !autoFlow;
                    setAutoFlow(nextVal);
                    autoFlowRef.current = nextVal;
                    if (!nextVal) cancelAutoSubmit();
                  }}
                  className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors duration-150 ease-academic flex items-center gap-1.5 border cursor-pointer ${
                    autoFlow
                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-secondary/30"
                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Hiwar: {autoFlow ? "Otomatis" : "Manual"}</span>
                </button>

                <span className="font-medium px-2.5 py-1 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                  Soal {currentQuestion.questionNumber} / {currentQuestion.totalQuestions}
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="h-8 px-2.5 text-m3-onSurfaceVariant hover:text-m3-error font-medium transition-colors duration-150 ease-academic flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Ulangi</span>
                </button>
              </div>
            </div>

            <div className="bg-m3-surface border border-m3-outline rounded-2xl p-6 shadow-m3-1 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-mti-navy text-white dark:bg-m3-primary dark:text-m3-onPrimary flex items-center justify-center font-arabic text-base shrink-0">
                    أ
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-m3-onSurface flex items-center gap-2 flex-wrap">
                      <span>Ustadz Penguji</span>
                      <span className="text-xs px-2 py-0.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant rounded-md font-normal">
                        {currentQuestion.aspect}
                      </span>
                    </h3>
                    <p className="text-xs text-m3-onSurfaceVariant">Penguji lisan bahasa Arab</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => speakArabic(currentQuestion.questionArabic)}
                  className="h-9 px-3 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface rounded-lg border border-m3-outline text-xs font-medium transition-colors duration-150 ease-academic flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
                  <span>Dengarkan ulang</span>
                </button>
              </div>

              <div className="p-5 bg-m3-surfaceLow rounded-xl border border-m3-outline text-right space-y-2.5">
                <p
                  dir="rtl"
                  className="text-xl sm:text-2xl font-medium text-m3-onSurface leading-[1.9] font-arabic"
                >
                  {currentQuestion.questionArabic}
                </p>
                {currentQuestion.questionIndonesianGuide && (
                  <p className="text-xs text-m3-onSurfaceVariant text-left pt-2.5 border-t border-m3-outline flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                    <span>Petunjuk: {currentQuestion.questionIndonesianGuide}</span>
                  </p>
                )}
              </div>
            </div>

            {latestFeedback && (
              <div className="p-4 rounded-xl bg-m3-secondaryContainer/50 border border-m3-secondary/30 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-medium text-m3-onSecondaryContainer">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
                    <span>Umpan balik soal sebelumnya</span>
                  </span>
                  <span className="tabular-nums font-semibold">Skor: {latestFeedback.score}/100</span>
                </div>
                <p dir="rtl" className="text-sm font-medium text-m3-onSurface font-arabic text-right leading-[1.8]">
                  {latestFeedback.arabic}
                </p>
                {latestFeedback.notes && (
                  <p className="text-xs text-m3-onSurfaceVariant">{latestFeedback.notes}</p>
                )}
              </div>
            )}

            <div className="bg-m3-surface border border-m3-outline rounded-2xl p-6 shadow-m3-1 text-center space-y-5">
              <div className="flex items-center justify-center">
                {isUstadzSpeaking ? (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-m3-primaryContainer text-m3-onPrimaryContainer text-xs font-medium">
                    <Volume2 className="w-4 h-4" strokeWidth={1.5} />
                    <span>Penguji sedang berbicara</span>
                  </span>
                ) : isListening ? (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-medium">
                    <span className="w-2 h-2 rounded-full bg-m3-secondary" />
                    <span>Merekam jawaban Anda</span>
                  </span>
                ) : isTranscribing || loading ? (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-m3-tertiaryContainer text-m3-onTertiaryContainer text-xs font-medium">
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Mengevaluasi ucapan...</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant text-xs font-medium">
                    <Mic className="w-4 h-4" strokeWidth={1.5} />
                    <span>Siap mendengarkan jawaban lisan</span>
                  </span>
                )}
              </div>

              <div className="flex items-center justify-center py-2">
                <button
                  type="button"
                  disabled={loading || isTranscribing}
                  onClick={toggleListening}
                  className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center gap-1.5 transition-colors duration-150 ease-academic border-2 cursor-pointer disabled:opacity-60 ${
                    isListening
                      ? "bg-m3-secondary text-white border-m3-secondary"
                      : isUstadzSpeaking
                      ? "bg-mti-navy text-white border-mti-navy"
                      : "bg-m3-surfaceLow hover:bg-m3-primaryContainer text-m3-onSurface border-m3-outline"
                  }`}
                >
                  {isListening ? (
                    <>
                      <Mic className="w-8 h-8" strokeWidth={1.5} />
                      <span className="text-xs font-medium font-mono tabular-nums">
                        {String(Math.floor(recordingSeconds / 60)).padStart(2, "0")}:
                        {String(recordingSeconds % 60).padStart(2, "0")}
                      </span>
                    </>
                  ) : isUstadzSpeaking ? (
                    <>
                      <Volume2 className="w-8 h-8" strokeWidth={1.5} />
                      <span className="text-xs font-medium">Dengarkan</span>
                    </>
                  ) : isTranscribing || loading ? (
                    <>
                      <Loader2 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
                      <span className="text-xs font-medium">Menilai</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-8 h-8 text-m3-primary" strokeWidth={1.5} />
                      <span className="text-xs font-medium">Ketuk bicara</span>
                    </>
                  )}
                </button>
              </div>

              {isListening && (
                <p className="text-xs text-m3-secondary font-medium">
                  Ucapkan jawaban Anda sekarang. {autoFlow ? "Otomatis terkirim setelah hening 1,5 detik." : "Ketuk lagi untuk mengirim."}
                </p>
              )}

              {studentAnswerText && (
                <div className="p-4 rounded-xl bg-m3-surfaceLow border border-m3-outline max-w-lg mx-auto text-center space-y-1">
                  <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                    Transkrip jawaban terakhir
                  </span>
                  <p dir="rtl" className="text-lg font-medium font-arabic text-m3-onSurface leading-[1.8]">
                    {studentAnswerText}
                  </p>
                </div>
              )}

              {sttStatusMessage && !isListening && !isTranscribing && !loading && (
                <div
                  className={`p-3 rounded-xl text-xs max-w-md mx-auto flex items-center justify-center gap-2 ${
                    sttStatusMessage.type === "success"
                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                      : sttStatusMessage.type === "info"
                      ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                      : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                  }`}
                >
                  {sttStatusMessage.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  )}
                  <span>{sttStatusMessage.text}</span>
                </div>
              )}

              <div className="pt-1">
                {!showManualInput ? (
                  <button
                    type="button"
                    onClick={() => setShowManualInput(true)}
                    className="text-xs text-m3-onSurfaceVariant hover:text-m3-onSurface underline underline-offset-4 cursor-pointer"
                  >
                    Kendala mikrofon? Ketik jawaban manual
                  </button>
                ) : (
                  <div className="max-w-md mx-auto space-y-2 pt-2">
                    <textarea
                      rows={2}
                      dir="rtl"
                      value={studentAnswerText}
                      onChange={(e) => setStudentAnswerText(e.target.value)}
                      placeholder="اُكْتُبْ جَوَابَكَ هُنَا"
                      className="w-full p-3 bg-m3-surface border border-m3-outline rounded-xl text-sm text-m3-onSurface font-arabic outline-none focus:border-m3-primary resize-none"
                    />
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setShowManualInput(false)}
                        className="text-xs text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                      >
                        Tutup
                      </button>
                      <button
                        type="button"
                        disabled={loading || !studentAnswerText.trim()}
                        onClick={() => handleSubmitAnswer()}
                        className="h-9 px-4 bg-mti-navy hover:bg-mti-navyLight text-white rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Kirim jawaban</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {phase === "report" && finalReport && (
          <div className="w-full bg-m3-surface border border-m3-outline rounded-2xl p-6 sm:p-8 shadow-m3-1 space-y-6">
            <div className="space-y-1.5 border-b border-m3-outline pb-5">
              <span className="text-xs font-medium text-m3-primary font-arabic block leading-[1.6]">
                شَهَادَةُ نَتِيجَةِ الِاخْتِبَارِ الشَّفَهِيِّ
              </span>
              <h2 className="text-2xl font-semibold text-m3-onSurface">
                Laporan hasil ujian lisan bahasa Arab
              </h2>
              <p className="text-xs text-m3-onSurfaceVariant">
                Santri: <strong className="text-m3-onSurface font-medium">{studentName}</strong> • {className}
              </p>
            </div>

            <div className="p-6 bg-m3-surfaceLow rounded-xl border border-m3-outline flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1 text-center sm:text-left">
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Nilai akhir ujian lisan
                </span>
                <div className="text-4xl font-semibold text-m3-onSurface tabular-nums">
                  {finalReport.overallScore} <span className="text-base text-m3-onSurfaceVariant font-normal">/ 100</span>
                </div>
                <div className="text-xs text-m3-onSurfaceVariant pt-1">
                  Predikat: <strong className="text-m3-secondary font-medium">{finalReport.predicateIndonesian}</strong>
                </div>
              </div>

              <div className="text-center sm:text-right space-y-1">
                <span className="text-2xl sm:text-3xl font-medium font-arabic text-m3-primary block leading-[1.5]">
                  {finalReport.predicateArabic}
                </span>
                <p className="text-xs text-m3-onSurfaceVariant max-w-xs">
                  {finalReport.overallScore >= 85
                    ? "Alhamdulillah, kelancaran dan pemahaman bahasa Arab sudah sangat baik."
                    : "Terus tingkatkan muraja'ah kaidah nahwu dan perluas hafalan mufrodat."}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-medium text-m3-onSurfaceVariant">
                Rincian parameter kemampuan
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Mufrodat", score: finalReport.scores.mufrodat },
                  { label: "Nahwu & Shorof", score: finalReport.scores.qawaid },
                  { label: "Fashahah", score: finalReport.scores.fashahah },
                  { label: "Pemahaman", score: finalReport.scores.pemahaman },
                ].map((item, idx) => (
                  <div key={idx} className="p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline text-center space-y-1">
                    <span className="text-xs text-m3-onSurfaceVariant block truncate">
                      {item.label}
                    </span>
                    <div className="text-xl font-semibold text-m3-onSurface tabular-nums">
                      {item.score}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2 text-right">
              <span className="text-xs font-medium text-m3-onSurfaceVariant block text-left">
                Nasihat penguji (<span className="font-arabic">نَصِيحَةُ الْمُمْتَحِنِ</span>)
              </span>
              <p dir="rtl" className="text-sm font-arabic text-m3-onSurface leading-[1.8]">
                {finalReport.adviceArabic}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2">
                <h4 className="font-semibold text-m3-secondary flex items-center gap-1.5">
                  <Check className="w-4 h-4" strokeWidth={1.5} />
                  <span>Kelebihan</span>
                </h4>
                <ul className="space-y-1 text-m3-onSurface list-disc list-inside">
                  {finalReport.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2">
                <h4 className="font-semibold text-m3-tertiary flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Catatan perbaikan</span>
                </h4>
                <ul className="space-y-1 text-m3-onSurface list-disc list-inside">
                  {finalReport.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-m3-outline">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto h-11 px-5 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition-colors duration-150 ease-academic cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.5} />
                <span>Cetak / simpan PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPhase("setup");
                  setCurrentQuestion(null);
                  setHistory([]);
                  setLatestFeedback(null);
                  setFinalReport(null);
                }}
                className="w-full sm:w-auto h-11 px-6 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition-colors duration-150 ease-academic cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                <span>Ulangi ujian lisan baru</span>
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-m3-outline bg-m3-surface py-4 px-6 text-center text-xs text-m3-onSurfaceVariant">
        Portal Belajar Sahil • Modul Ikhtibar Syafahi
      </footer>
    </div>
  );
}
