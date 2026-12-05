"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { getServerDb } from "@/lib/server/db";
import { collection, addDoc } from "firebase/firestore";

export type IkhtibarLevel = "mubtadi" | "mutawassith" | "mutaqaddim";
export type IkhtibarTopic = "mufrodat" | "qawaid" | "hiwar" | "matan_diniyah" | "campuran";

export interface StudentSessionInfo {
  studentName: string;
  className?: string;
  level: IkhtibarLevel;
  topic: IkhtibarTopic;
}

export interface QuestionData {
  questionNumber: number;
  totalQuestions: number;
  questionArabic: string;
  questionIndonesianGuide: string;
  aspect: string; // Mufrodat, Qawa'id, Hiwar, atau Pemahaman
}

export interface AnswerEvaluationResult {
  score: number; // 0 - 100
  verbalResponseArabic: string; // Respon ustadz untuk dibacakan suara
  notesIndonesian: string; // Catatan koreksi harakat / kaidah
  nextQuestion?: QuestionData;
  isCompleted: boolean;
  finalReport?: FinalAssessmentReport;
}

export interface FinalAssessmentReport {
  overallScore: number;
  predicateArabic: string;
  predicateIndonesian: string;
  scores: {
    mufrodat: number;
    qawaid: number;
    fashahah: number;
    pemahaman: number;
  };
  strengths: string[];
  recommendations: string[];
  adviceArabic: string;
}

export interface QnAPair {
  questionNumber: number;
  questionArabic: string;
  studentAnswer: string;
  score: number;
  notes: string;
}

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite", // 15 RPM limit (paling longgar & cepat untuk ujian lisan interaktif)
  "gemini-3.6-flash",      // 5 RPM cadangan
  "gemini-3.5-flash",      // 5 RPM cadangan
  "gemini-3.8-flash",      // 5 RPM cadangan
  "gemini-3-flash",        // 5 RPM cadangan
  "gemini-2.5-flash",      // 5 RPM cadangan terakhir
  "gemini-2.0-flash",
  "gemini-1.5-flash",
];

function getGenAIClient(): GoogleGenerativeAI {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum dikonfigurasi di server.");
  }
  return new GoogleGenerativeAI(apiKey);
}

async function generateWithFallback(contents: string | Array<any>, isJson: boolean = false): Promise<string> {
  const genAI = getGenAIClient();
  let lastError: Error | null = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: isJson
          ? { responseMimeType: "application/json", temperature: 0.25 }
          : { temperature: 0.35 },
      });
      const result = await model.generateContent(contents as any);
      const text = result.response.text();
      if (text && text.trim()) {
        return text.trim();
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[Ikhtibar] Model ${modelName} gagal: ${err.message}. Mencoba model berikutnya...`);
    }
  }

  throw lastError || new Error("Semua kandidat model Gemini gagal dihubungi.");
}

/**
 * 1. Mulai Sesi Ujian Lisan: Mengenerate Soal Pertama
 */
export async function startIkhtibarSessionAction(
  sessionInfo: StudentSessionInfo
): Promise<{ success: boolean; firstQuestion?: QuestionData; error?: string }> {
  try {
    const levelDescription = {
      mubtadi: "Mubtadi' (Tingkat Dasar / SD-MTs / Pemula) - Fokus pada mufrodat benda/tempat harian, isim isyarah, dhamir dasar, dan kalimat 2-3 kata.",
      mutawassith: "Mutawassith (Tingkat Menengah / SMA) - Fokus pada pembentukan Jumlah Mufidah, fi'il madhi/mudhari'/amr, fa'il, maf'ul bih, dan percakapan ma'had.",
      mutaqaddim: "Mutaqaddim (Tingkat Lanjutan / Santri MTI Ta'shil) - Fokus pada I'rab kalimat, kaidah Nahwu Al-Ajurumiyah, makna istilah syar'i/matan, dan kefasihan berargumen Fusha.",
    }[sessionInfo.level];

    const topicDescription = {
      mufrodat: "Mufrodat, Taraduf (Sinonim), Dhid (Antonim), & Jamak Taksir",
      qawaid: "Kaidah Nahwu & Shorof (Tanda I'rab, Bentuk Fi'il, Huruf Jar, Idhafah)",
      hiwar: "Kalam & Hiwar (Percakapan Bahasa Arab Fusha tentang kegiatan santri di ma'had)",
      matan_diniyah: "Pemahaman Kitab Diniyah / Matan (Ushul Tsalatsah / Qawa'id Arba')",
      campuran: "Ujian Komprehensif Campuran (Mufrodat, Kaidah Nahwu, dan Percakapan)",
    }[sessionInfo.topic];

    const prompt = `
Antum adalah Ustadz Ahmad, seorang penguji ujian lisan (Ikhtibar Syafahi) Bahasa Arab yang ramah, bijaksana, sabar, dan fasih berbahasa Arab Fusha.

Santri yang sedang diuji:
- Nama: "${sessionInfo.studentName}"
- Jenjang: ${levelDescription}
- Bidang Ujian: ${topicDescription}

TUGAS ANTUM:
Buatlah PERTANYAAN PERTAMA (Soal 1 dari 5) untuk menguji kemampuan lisan santri tersebut.
Pertanyaan HARUS berbahasa Arab Fusha dengan HARAKAT LENGKAP agar santri dan Text-to-Speech dapat melafalkannya dengan sangat jelas.

Berikan output DALAM FORMAT JSON BERIKUT (hanya JSON murni tanpa markdown lain):
{
  "questionNumber": 1,
  "totalQuestions": 5,
  "questionArabic": "Teks pertanyaan pertama dalam bahasa Arab Fusha berharakat lengkap",
  "questionIndonesianGuide": "Petunjuk singkat maksud pertanyaan dalam bahasa Indonesia agar santri paham apa yang ditanyakan jika ragu",
  "aspect": "Mufrodat / Qawa'id / Hiwar"
}
`;

    const rawResponse = await generateWithFallback(prompt, true);
    const cleaned = rawResponse.replace(/```json/g, "").replace(/```/g, "").trim();
    const parsed: QuestionData = JSON.parse(cleaned);

    return {
      success: true,
      firstQuestion: {
        questionNumber: 1,
        totalQuestions: 5,
        questionArabic: parsed.questionArabic,
        questionIndonesianGuide: parsed.questionIndonesianGuide,
        aspect: parsed.aspect || "Mufrodat",
      },
    };
  } catch (err: any) {
    console.error("Error startIkhtibarSessionAction:", err);
    return {
      success: false,
      error: err.message || "Gagal memulai sesi ujian lisan.",
    };
  }
}

/**
 * 2. Evaluasi Jawaban Santri & Lanjut ke Soal Berikutnya (atau Laporan Akhir)
 */
export async function submitIkhtibarAnswerAction(params: {
  sessionInfo: StudentSessionInfo;
  currentQuestionNumber: number;
  currentQuestionArabic: string;
  studentAnswerText?: string;
  studentAudioBase64?: string;
  audioMimeType?: string;
  previousHistory: QnAPair[];
}): Promise<{ success: boolean; transcribedText?: string; result?: AnswerEvaluationResult; error?: string }> {
  try {
    const {
      sessionInfo,
      currentQuestionNumber,
      currentQuestionArabic,
      studentAnswerText = "",
      studentAudioBase64,
      audioMimeType,
      previousHistory,
    } = params;
    const isLastQuestion = currentQuestionNumber >= 5;
    const hasAudio = !!studentAudioBase64 && studentAudioBase64.length > 50;
    const cleanMimeType = (audioMimeType || "audio/webm").split(";")[0].trim();

    const historyFormatted = previousHistory
      .map(
        (h) =>
          `Soal ${h.questionNumber}: "${h.questionArabic}"\nJawaban Santri: "${h.studentAnswer}"\nSkor: ${h.score}/100, Catatan: ${h.notes}`
      )
      .join("\n\n");

    const prompt = `
Antum adalah Ustadz Ahmad, penguji ujian lisan Bahasa Arab Fusha sekaligus rekan dialog (Hiwar) yang hangat, bersahabat, sabar, dan edukatif di ma'had sunnah.

Konteks Santri:
- Nama: "${sessionInfo.studentName}"
- Level: "${sessionInfo.level}"
- Topik: "${sessionInfo.topic}"

Soal/Percakapan Saat Ini (Nomor ${currentQuestionNumber} dari 5):
"${currentQuestionArabic}"

${
  hasAudio
    ? `DENGARKAN REKAMAN SUARA AUDIO SANTRI TERLAMPIR.
TUGAS UTAMA TRANSKRIPSI & EVALUASI:
1. Dengarkan ucapan santri dengan seksama, lalu tuliskan teks bahasa Arab (Fusha) yang diucapkan santri ke dalam parameter "transcribedArabic".
2. Nilai ucapan/jawaban santri tersebut.`
    : `Jawaban Santri: "${studentAnswerText}"`
}

Riwayat Percakapan Sebelumnya:
${historyFormatted || "(Ini adalah pembuka percakapan)"}

TUGAS EVALUASI & RESPON:
1. Nilai ucapan/jawaban santri untuk nomor saat ini:
   - Skor dari 0 sampai 100 berdasarkan kebenaran makna, ketepatan harakat/nahwu, dan kelancaran berbicara lisan.
2. Buat respon lisan Ustadz dalam Bahasa Arab Fusha berharakat lengkap ("verbalResponseArabic"):
   - Bersikaplah seperti rekan hiwar sejati (dialog dua arah mengalir). Tanggapi isi ucapan santri secara alami!
   - Jika jawaban benar: Ucapkan apresiasi yang hidup ("أَحْسَنْتَ"، "مَا شَاءَ اللهُ، بَارَكَ اللهُ فِيكَ"، "مُمْتَازٌ يَا بُنَيَّ").
   - Jika ada kekeliruan harakat/kaidah: Berikan apresiasi lalu luruskan harakatnya secara santun dan ringkas ("أَحْسَنْتَ، وَلَكِنِ انْتَبِهْ: نَقُولُ ... بِالرَّفْعِ").
3. Buat catatan evaluasi singkat dalam bahasa Indonesia ("notesIndonesian") mengenai harakat atau kaidah nahwu/shorofnya.
4. ${
      isLastQuestion
        ? `Karena ini adalah percakapan terakhir (ke-5), sesi hiwar SELESAI. Buatlah Laporan Akhir ("finalReport") dengan rincian skor Mufrodat, Qawa'id, Fashahah, Pemahaman (masing-masing 0-100), Predikat ("Mumtaz" / "Jayyid Jiddan" / "Jayyid" / "Maqbul" / "Dha'if"), kekuatan santri, rekomendasi perbaikan, serta nasihat penutup berbahasa Arab berharakat.`
        : `Karena santri baru menyelesaikan nomor ${currentQuestionNumber}, buatlah PERTANYAAN/LANJUTAN HIWAR BERIKUTNYA ("nextQuestion") yaitu Soal nomor ${
            currentQuestionNumber + 1
          } dari 5. 
          PENTING: Pertanyaan lanjutan ini HARUS mengalir secara alami dan kontekstual menyambung dari jawaban santri sebelumnya (seperti obrolan nyata), berbahasa Arab Fusha dengan HARAKAT LENGKAP.`
    }

FORMAT OUTPUT WAJIB JSON MURNI:
{
  "transcribedArabic": "Lafazh Arab yang diucapkan santri",
  "score": 85,
  "verbalResponseArabic": "Respon lisan ustadz dalam bahasa Arab Fusha berharakat lengkap",
  "notesIndonesian": "Catatan koreksi bahasa Indonesia",
  "isCompleted": ${isLastQuestion},
  ${
    !isLastQuestion
      ? `"nextQuestion": {
    "questionNumber": ${currentQuestionNumber + 1},
    "totalQuestions": 5,
    "questionArabic": "Teks soal berikutnya dalam bahasa Arab Fusha berharakat lengkap",
    "questionIndonesianGuide": "Petunjuk maksud soal berikutnya dalam bahasa Indonesia",
    "aspect": "Qawa'id / Hiwar / Mufrodat"
  }`
      : `"finalReport": {
    "overallScore": 88,
    "predicateArabic": "جَيِّدٌ جِدًّا",
    "predicateIndonesian": "Jayyid Jiddan (Sangat Baik)",
    "scores": {
      "mufrodat": 90,
      "qawaid": 85,
      "fashahah": 85,
      "pemahaman": 90
    },
    "strengths": ["Mufrodat luas", "Keberanian berbicara lisan"],
    "recommendations": ["Perhatikan harakat isim majrur", "Latihan intonasi jumlah ismiyah"],
    "adviceArabic": "نَصِيحَتِي لَكَ أَنْ تُكْثِرَ مِنَ الْمُمَارَسَةِ وَقِرَاءَةِ كُتُبِ أَهْلِ الْعِلْمِ. وَفَّقَكَ اللهُ!"
  }`
  }
}
`;

    const contents = hasAudio
      ? [
          {
            inlineData: {
              data: studentAudioBase64,
              mimeType: cleanMimeType,
            },
          },
          prompt,
        ]
      : prompt;

    const rawResponse = await generateWithFallback(contents, true);
    const cleaned = rawResponse.replace(/```json/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    const actualStudentAnswer = parsed.transcribedArabic || studentAnswerText || "Jawaban Lisan";

    const result: AnswerEvaluationResult = {
      score: typeof parsed.score === "number" ? parsed.score : 75,
      verbalResponseArabic: parsed.verbalResponseArabic || "أَحْسَنْتَ، بَارَكَ اللهُ فِيكَ.",
      notesIndonesian: parsed.notesIndonesian || "Jawaban telah dicatat dan dievaluasi.",
      isCompleted: isLastQuestion,
      nextQuestion: parsed.nextQuestion,
      finalReport: parsed.finalReport,
    };

    // Jika sudah selesai, simpan rekap hasil ke Firestore (opsional, non-blocking)
    if (isLastQuestion && result.finalReport) {
      try {
        const db = getServerDb();
        await addDoc(collection(db, "ikhtibar_syafahi_records"), {
          studentName: sessionInfo.studentName,
          className: sessionInfo.className || "Umum",
          level: sessionInfo.level,
          topic: sessionInfo.topic,
          overallScore: result.finalReport.overallScore,
          predicateArabic: result.finalReport.predicateArabic,
          predicateIndonesian: result.finalReport.predicateIndonesian,
          scores: result.finalReport.scores,
          history: [
            ...previousHistory,
            {
              questionNumber: currentQuestionNumber,
              questionArabic: currentQuestionArabic,
              studentAnswer: actualStudentAnswer,
              score: result.score,
              notes: result.notesIndonesian,
            },
          ],
          createdAt: Date.now(),
        });
      } catch (saveErr) {
        console.warn("[Ikhtibar] Gagal menyimpan riwayat ke Firestore:", saveErr);
      }
    }

    return {
      success: true,
      transcribedText: actualStudentAnswer,
      result,
    };
  } catch (err: any) {
    console.error("Error submitIkhtibarAnswerAction:", err);
    return {
      success: false,
      error: err.message || "Gagal mengevaluasi jawaban santri.",
    };
  }
}

/**
 * 3. Transkripsi Suara Santri Menggunakan AI Multimodal Gemini Flash (Audio Speech-to-Text)
 * Mentranskripsikan audio rekaman langsung dari browser smartphone menjadi teks bahasa Arab Fusha berharakat akurat.
 */
export async function transcribeStudentAudioAction(params: {
  audioBase64: string;
  mimeType?: string;
  contextQuestionArabic?: string;
}): Promise<{ success: boolean; transcript?: string; error?: string }> {
  try {
    const { audioBase64, mimeType = "audio/webm", contextQuestionArabic } = params;
    if (!audioBase64 || audioBase64.length < 50) {
      return { success: false, error: "Rekaman suara terlalu singkat atau kosong." };
    }

    const genAI = getGenAIClient();
    const candidateModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

    const prompt = `Kamu adalah pentranskripsi suara bahasa Arab (Fusha) ahli di lingkungan ma'had sunnah.
Konteks soal ujian lisan yang baru diajukan ustadz:
"${contextQuestionArabic || "Pertanyaan evaluasi lisan bahasa Arab"}"

Tugasmu:
Dengarkan rekaman audio ucapan santri ini dengan sangat seksama, lalu tuliskan teks bahasa Arab (Fusha) yang diucapkan santri.
Aturan:
1. Utamakan penulisan huruf dan kata Arab yang fasih dan berikan harakat yang jelas sesuai apa yang diucapkan santri.
2. Jika santri menjawab sebagian atau seluruhnya dalam bahasa Indonesia, tuliskan ucapan santri apa adanya dalam bahasa Indonesia.
3. Jika audio hanya berupa hening, noise angin, desah napas, atau tidak ada ucapan kata sama sekali, balas HANYA dengan: [TIDAK_TERDENGAR].
4. KEMBALIKAN HANYA TEKS HASIL TRANSKRIPSI SAJA! Jangan menambahkan penjelasan apapun, jangan gunakan tanda kutip, jangan ada awalan kata seperti 'Santri mengatakan:'.`;

    let lastError: any = null;
    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { temperature: 0.1 },
        });

        // Bersihkan mimeType jika ada parameter codecs seperti 'audio/webm;codecs=opus'
        const cleanMimeType = mimeType.split(";")[0].trim() || "audio/webm";

        const result = await model.generateContent([
          {
            inlineData: {
              data: audioBase64,
              mimeType: cleanMimeType,
            },
          },
          prompt,
        ]);

        const rawText = result.response.text();
        if (rawText && rawText.trim()) {
          const cleaned = rawText.trim().replace(/^["']|["']$/g, "").trim();
          if (cleaned.includes("[TIDAK_TERDENGAR]")) {
            return {
              success: false,
              error: "Suara tidak terdengar jelas atau hening. Silakan coba bicara lebih dekat ke mikrofon HP.",
            };
          }
          return { success: true, transcript: cleaned };
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[STT] Model ${modelName} gagal: ${err.message}. Mencoba model berikutnya...`);
      }
    }

    throw lastError || new Error("Gagal mentranskripsikan rekaman suara.");
  } catch (err: any) {
    console.error("Error transcribeStudentAudioAction:", err);
    return {
      success: false,
      error: err.message || "Gagal memproses rekaman suara santri.",
    };
  }
}

