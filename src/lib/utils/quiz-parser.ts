/**
 * quiz-parser.ts
 * Utilitas untuk mem-parsing naskah soal ujian/tugas mandiri ustadz (format teks .txt / Notepad)
 * secara deterministik tanpa melalui AI, sehingga 100% akurat dan bebas dari halusinasi model.
 */

export interface ParsedQuestion {
  type: "mc" | "tf" | "short";
  question: string;
  options?: string[];
  answer: string | boolean;
  explanation?: string;
}

export interface ParseResult {
  questions: ParsedQuestion[];
  detectedQuizType: "mc" | "tf" | "short" | "mix";
  warnings: string[];
}

const ARABIC_DIGITS: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9"
};

/**
 * Konversi angka Arab / Persia / Latin ke integer
 */
export function parseArabicOrLatinNumber(str: string): number {
  if (!str) return 0;
  const norm = str.replace(/[٠-٩۰-۹]/g, (d) => ARABIC_DIGITS[d] || d);
  const m = norm.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

const ARABIC_TO_LATIN: Record<string, string> = {
  "أ": "A",
  "إ": "A",
  "ا": "A",
  "ب": "B",
  "ج": "C",
  "د": "D",
  "هـ": "E",
  "ه": "E",
};

/**
 * Pola regex untuk mendeteksi tanda Benar / Salah di akhir kalimat pertanyaan:
 * Contoh: ( ✓ / ✗ ), ( صح / خطأ ), ( صواب / خطأ ), ( Benar / Salah ), ( B / S ), ( True / False )
 */
const TF_SUFFIX_REGEX = /\s*[\(\[]\s*(?:[✓✔]\s*[\/|\\]\s*[✗✘xX]|[✗✘xX]\s*[\/|\\]\s*[✓✔]|(?:صح|صحيح|صواب|ص)\s*[\/|\\]\s*(?:خطأ|خ)|(?:خطأ|خ)\s*[\/|\\]\s*(?:صح|صحيح|صواب|ص)|(?:benar|b)\s*[\/|\\]\s*(?:salah|s)|(?:salah|s)\s*[\/|\\]\s*(?:benar|b)|(?:true|t)\s*[\/|\\]\s*(?:false|f)|(?:false|f)\s*[\/|\\]\s*(?:true|t))\s*[\)\]]\s*$/i;

/**
 * Pola regex untuk mendeteksi judul blok kunci jawaban terpisah di bagian bawah dokumen
 * (harus berupa baris judul tanpa nilai jawaban di sebelah kanannya)
 */
const ANSWER_KEY_HEADER_REGEX = /^(?:#+\s*)?(?:مفتاح\s*(?:الإجابة|الإجابات|الحل|التصحيح)|الإجابات\s*النموذجية|الإجابة\s*الصحيحة|Kunci\s*(?:Jawaban|Soal)|Daftar\s*Kunci(?:\s*Jawaban)?|Answer\s*Key|Answers)\s*[:=\-]?\s*$/i;

/**
 * Mendeteksi apakah suatu teks kemungkinan besar merupakan naskah soal yang sudah jadi.
 */
export function detectIfExamText(rawText: string): boolean {
  if (!rawText || typeof rawText !== "string") return false;
  const sample = rawText.replace(/^\uFEFF/, "").replace(/[\u200B\u200E\u200F]/g, "").slice(0, 3000);
  
  // Mencari pola nomor soal (termasuk angka Arab dengan ٠ s.d. ٩)
  const hasQuestionNumbers = /(?:^|\n)\s*(?:(?:No\.?|Soal|Pertanyaan)\s*)?(?:[0-9]+|[٠-٩]+)[\.\)\:\-]\s+/i.test(sample);
  const hasOptions = /(?:^|\n)\s*(?:\*?\s*[A-Da-dأ-د][\.\)\:\-]\s+)/.test(sample);
  const hasKeys = /(?:Kunci(?:\s*Jawaban)?|Jawaban|Ans(?:wer)?|(?:ال)?جواب|(?:ال)?إجابة|(?:ال)?مفتاح(?:\s*الإجابة)?)\s*[\:\=\-]/i.test(sample);
  const hasTFSuffix = TF_SUFFIX_REGEX.test(sample);

  return (hasQuestionNumbers && hasOptions) || (hasQuestionNumbers && hasKeys) || (hasQuestionNumbers && hasTFSuffix);
}

/**
 * Mem-parsing teks naskah soal dari Notepad / file .txt menjadi array objek pertanyaan kuis Sahil.
 */
export function parseQuestionsFromText(rawText: string): ParseResult {
  if (!rawText || typeof rawText !== "string") {
    return { questions: [], detectedQuizType: "mc", warnings: [] };
  }

  const lines = rawText
    .replace(/^\uFEFF/, "")
    .replace(/[\u200B\u200E\u200F]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n");

  // 1. Cek apakah ada blok Kunci Jawaban terpisah di bagian bawah dokumen
  let keyHeaderIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (ANSWER_KEY_HEADER_REGEX.test(trimmed)) {
      keyHeaderIndex = i;
      break;
    }
  }

  const keyMap = new Map<
    number,
    {
      rawAns: string;
      type: "mc" | "tf" | "short";
      answer: string | boolean;
      explanation?: string;
    }
  >();

  let questionLines = lines;

  if (keyHeaderIndex !== -1) {
    questionLines = lines.slice(0, keyHeaderIndex);
    const keyLines = lines.slice(keyHeaderIndex + 1);

    const keyLineRegex = /^(?:(?:No\.?|Soal|Pertanyaan)\s*)?(?:(\d+|[٠-٩]+)[\.\)\:\-]|\[(\d+|[٠-٩]+)\])\s*(.*)$/i;
    let currentKeyNum: number | null = null;

    for (const rawLine of keyLines) {
      const line = rawLine.trim();
      if (!line) continue;

      const m = line.match(keyLineRegex);
      if (m) {
        currentKeyNum = parseArabicOrLatinNumber(m[1] || m[2]);
        const rest = (m[3] || "").trim();

        let ansPart = rest;
        let expPart = "";

        // Pemisah antara kunci jawaban dan penjelasan/pembahasan
        const sepMatch = rest.match(/^(.*?)\s*(?:[—–\-:]|الصواب\s*:|Penjelasan\s*:)\s*(.*)$/);
        if (sepMatch) {
          ansPart = sepMatch[1].trim();
          expPart = rest.slice(ansPart.length).replace(/^[\s—–\-:]+/, "").trim();
        }

        let isTF = false;
        let tfVal = false;
        if (/^(صح|صحيح|صواب|benar|true|✓|✔|b)$/i.test(ansPart)) {
          isTF = true;
          tfVal = true;
        } else if (/^(خطأ|غلط|salah|false|✗|✘|s)$/i.test(ansPart)) {
          isTF = true;
          tfVal = false;
        }

        let qType: "mc" | "tf" | "short" = "short";
        let answerVal: string | boolean = ansPart;

        if (isTF) {
          qType = "tf";
          answerVal = tfVal;
        } else if (/^[A-Ea-eأ-دإء]$/.test(ansPart)) {
          qType = "mc";
          answerVal = ARABIC_TO_LATIN[ansPart] || ansPart.toUpperCase();
        }

        keyMap.set(currentKeyNum, {
          rawAns: ansPart,
          type: qType,
          answer: answerVal,
          explanation: expPart || undefined
        });
      } else if (currentKeyNum && keyMap.has(currentKeyNum)) {
        // Kelanjutan baris penjelasan kunci
        const existing = keyMap.get(currentKeyNum)!;
        existing.explanation = existing.explanation ? existing.explanation + " " + line : line;
      }
    }
  }

  // 2. Parsing Baris Pertanyaan Soal
  const questions: ParsedQuestion[] = [];
  const warnings: string[] = [];

  interface TempQuestion {
    num: number;
    questionText: string;
    options: string[];
    answer: string | boolean | null;
    explanation: string;
    type: "mc" | "tf" | "short";
  }

  let currentQ: TempQuestion | null = null;
  let qCounter = 0;

  // Mendukung angka Arab/Latin, awalan No/Nomor/Soal, serta bold Markdown (**1.** / ### 1.)
  const questionRegex = /^(?:(?:#{1,6}\s+|\*{1,2}))?(?:(?:Soal\s*(?:No(?:mor)?\.?)?|No(?:mor)?\.?|Pertanyaan)\s*)?(?:(\d+|[٠-٩]+)\s*[\.\)\:\-]|\[(\d+|[٠-٩]+)\])(?:\*{1,2})?\s*(.*)$/i;
  const optionRegex = /^(?:-\s+)?(?:\*\*\s*(?:([A-Ea-e])|([أ-دإء]))[\.\)\:\-]\*\*|(\*?)\s*(?:([A-Ea-e])|([أ-دإء]))[\.\)\:\-])\s*(.*)$/;
  const keyRegex = /^(?:\*{1,2})?(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?|Kunci\s*Soal|Ans(?:wer)?|Key|(?:ال)?جواب|(?:ال)?إجابة|(?:ال)?مفتاح(?:\s*الإجابة)?)(?:\*{1,2})?\s*(?:[\:\=\-]\s*(.*)|\s+([A-Ea-eأ-دإء]|benar|salah|true|false|صحيح|صواب|صح|خطأ|غلط|✓|✔|✗|✘))$/i;
  const inlineTrailingKeyRegex = /\s+(?:\*{1,2})?(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?|Kunci\s*Soal|Ans(?:wer)?|Key|(?:ال)?جواب|(?:ال)?إجابة|(?:ال)?مفتاح(?:\s*الإجابة)?)(?:\*{1,2})?\s*[\:\=]\s*(.+)$/i;
  const expRegex = /^(?:\*{1,2})?(?:Pembahasan|Penjelasan|Keterangan|Catatan|(?:ال)?شرح)(?:\*{1,2})?\s*[\:\=\-]?\s*(.*)$/i;

  const parseKeyValue = (valRaw: string): { type?: "mc" | "tf" | "short"; answer: string | boolean } => {
    const val = valRaw.trim();
    if (/^(benar|true|صحيح|صواب|صح|✓|✔)$/i.test(val)) {
      return { type: "tf", answer: true };
    }
    if (/^(salah|false|خطأ|غلط|✗|✘)$/i.test(val)) {
      return { type: "tf", answer: false };
    }
    const letterMatch = val.match(/^[\[\(\*]?([A-Ea-e]|[أ-دإء])[\]\)\.]?$/);
    if (letterMatch) {
      const char = letterMatch[1];
      return { answer: ARABIC_TO_LATIN[char] || char.toUpperCase() };
    }
    const prefixLetterMatch = val.match(/^[\[\(\*]?([A-Ea-e]|[أ-دإء])[\]\)\.]?\s+/);
    if (prefixLetterMatch) {
      const char = prefixLetterMatch[1];
      return { answer: ARABIC_TO_LATIN[char] || char.toUpperCase() };
    }
    return { answer: val };
  };

  const finalizeCurrentQ = () => {
    if (!currentQ) return;
    let qText = currentQ.questionText.trim();
    if (!qText) return;

    // Cek apakah ada kunci jawaban yang menempel di akhir baris pertanyaan (satu baris dengan soal)
    if (currentQ.answer === null || currentQ.answer === undefined) {
      const inlineMatch = qText.match(inlineTrailingKeyRegex);
      if (inlineMatch) {
        const parsedInline = parseKeyValue(inlineMatch[1]);
        currentQ.answer = parsedInline.answer;
        if (parsedInline.type) currentQ.type = parsedInline.type;
        qText = qText.slice(0, inlineMatch.index).trim();
      }
    }

    // Cek apakah pertanyaan memiliki penanda akhiran Benar/Salah: ( ✓ / ✗ ), ( صح / خطأ ), ( صواب / خطأ ), dll.
    let isTFBySuffix = false;
    if (TF_SUFFIX_REGEX.test(qText)) {
      isTFBySuffix = true;
      qText = qText.replace(TF_SUFFIX_REGEX, "").trim();
    }

    let qType: "mc" | "tf" | "short" = currentQ.type || "mc";
    let answer: string | boolean | null = currentQ.answer;
    let explanation: string = currentQ.explanation;

    // Hubungkan dengan data dari Blok Kunci Jawaban (jika ada)
    const qNum = currentQ.num || qCounter;
    if (keyMap.has(qNum)) {
      const k = keyMap.get(qNum)!;
      if (answer === null || answer === undefined) {
        if (currentQ.options.length >= 2 && /^[A-Ea-eأ-دإء]$/.test(k.rawAns)) {
          answer = ARABIC_TO_LATIN[k.rawAns] || k.rawAns.toUpperCase();
          qType = "mc";
        } else {
          answer = k.answer;
          qType = k.type;
        }
      }
      if (!explanation && k.explanation) {
        explanation = k.explanation;
      }
    }

    // Evaluasi tipe soal dan normalisasi jawaban
    if (currentQ.options.length >= 2) {
      const opt0 = currentQ.options[0].toLowerCase().trim();
      const opt1 = currentQ.options[1].toLowerCase().trim();

      // Cek apakah Benar / Salah
      if (
        (opt0 === "benar" && opt1 === "salah") ||
        (opt0 === "true" && opt1 === "false") ||
        (opt0 === "صحيح" && opt1 === "خطأ") ||
        (opt0 === "صح" && opt1 === "خطأ")
      ) {
        qType = "tf";
        if (typeof answer === "string") {
          answer =
            answer.toUpperCase() === "A" ||
            answer.toLowerCase() === "benar" ||
            answer.toLowerCase() === "true" ||
            answer === "صحيح" ||
            answer === "صواب" ||
            answer === "صح";
        } else if (typeof answer !== "boolean") {
          answer = true;
        }
      } else {
        qType = "mc";
        if (!answer || typeof answer !== "string") {
          answer = "A";
          warnings.push(
            `Soal "${qText.slice(0, 35)}..." belum memiliki kunci jawaban, otomatis diset ke opsi A.`
          );
        }
      }
    } else if (isTFBySuffix || qType === "tf" || typeof answer === "boolean") {
      // Terindikasi kuat Benar / Salah
      qType = "tf";
      if (typeof answer === "string") {
        const lowerAns = answer.toLowerCase().trim();
        answer =
          lowerAns === "benar" ||
          lowerAns === "true" ||
          lowerAns === "b" ||
          lowerAns === "t" ||
          answer === "صحيح" ||
          answer === "صواب" ||
          answer === "صح" ||
          answer === "✓";
      } else if (typeof answer !== "boolean") {
        answer = true; // default true jika tidak ada kunci
      }
    } else if (currentQ.options.length === 0) {
      // Tidak ada opsi pilihan -> periksa apakah jawaban bernilai Benar/Salah
      if (
        typeof answer === "string" &&
        ["benar", "salah", "true", "false", "صحيح", "صواب", "صح", "خطأ"].includes(
          answer.toLowerCase()
        )
      ) {
        qType = "tf";
        answer =
          answer.toLowerCase() === "benar" ||
          answer.toLowerCase() === "true" ||
          answer === "صحيح" ||
          answer === "صواب" ||
          answer === "صح";
      } else {
        qType = "short";
        answer = typeof answer === "string" ? answer : "";
      }
    } else if (currentQ.options.length === 1) {
      qType = "short";
      answer = currentQ.options[0];
    }

    questions.push({
      type: qType,
      question: qText,
      options: qType === "mc" ? currentQ.options : undefined,
      answer: answer !== null && answer !== undefined ? answer : (qType === "tf" ? true : "A"),
      explanation: explanation ? explanation.trim() : undefined,
    });

    currentQ = null;
  };

  const docHasNumberedQuestions = questionLines.some((l) => questionRegex.test(l.trim()));

  for (let i = 0; i < questionLines.length; i++) {
    const rawLine = questionLines[i];
    const line = rawLine.trim();
    if (!line) continue;

    // A. Deteksi Nomor Soal Baru
    const qMatch = line.match(questionRegex);
    if (qMatch) {
      finalizeCurrentQ();
      qCounter++;
      const parsedNum = parseArabicOrLatinNumber(qMatch[1] || qMatch[2]);
      currentQ = {
        num: parsedNum || qCounter,
        questionText: (qMatch[3] || "").replace(/^\*{1,2}|\*{1,2}$/g, "").trim(),
        options: [],
        answer: null,
        explanation: "",
        type: "mc",
      };
      continue;
    }

    // Jika belum ada pertanyaan yang aktif: lewati judul dokumen jika naskah bernomor, atau mulai soal pertama jika tanpa nomor
    if (!currentQ) {
      if (docHasNumberedQuestions) continue;
      qCounter++;
      currentQ = {
        num: qCounter,
        questionText: line,
        options: [],
        answer: null,
        explanation: "",
        type: "mc",
      };
      continue;
    }

    // B. Deteksi Baris Kunci Jawaban Inline
    const keyMatch = line.match(keyRegex);
    if (keyMatch) {
      const parsedKey = parseKeyValue(keyMatch[1] ?? keyMatch[2] ?? "");
      currentQ.answer = parsedKey.answer;
      if (parsedKey.type) currentQ.type = parsedKey.type;
      continue;
    }

    // C. Deteksi Baris Pembahasan / Penjelasan Inline
    const expMatch = line.match(expRegex);
    if (expMatch) {
      currentQ.explanation = expMatch[1].trim();
      continue;
    }

    // D. Deteksi Baris Pilihan Opsi (A, B, C, D, dsb.)
    const optMatch = line.match(optionRegex);
    if (optMatch) {
      const isStarred = optMatch[3] === "*";
      const rawLatin = optMatch[1] || optMatch[4];
      const rawArabic = optMatch[2] || optMatch[5];
      const latinLetter = rawLatin ? rawLatin.toUpperCase() : null;
      const arabicLetter = rawArabic ? ARABIC_TO_LATIN[rawArabic] || "A" : null;
      const optLetter = latinLetter || arabicLetter || "A";
      let optText = (optMatch[6] || "").trim();

      if (
        isStarred ||
        /\((?:kunci|kunci jawaban|benar)\)/i.test(optText) ||
        /\[(?:kunci|kunci jawaban|benar)\]/i.test(optText)
      ) {
        currentQ.answer = optLetter;
        optText = optText.replace(/\s*[\(\[](?:kunci|kunci jawaban|benar)[\)\]]\s*/i, "").trim();
      }

      currentQ.options.push(optText);
      continue;
    }

    // E. Kelanjutan baris pembahasan
    if (currentQ.explanation) {
      currentQ.explanation += "\n" + line;
      continue;
    }

    // F. Kelanjutan baris opsi pilihan
    if (currentQ.options.length > 0) {
      currentQ.options[currentQ.options.length - 1] += " " + line;
      continue;
    }

    // G. Kelanjutan baris pertanyaan
    currentQ.questionText += " " + line;
  }

  finalizeCurrentQ();

  // Deteksi tipe kuis secara keseluruhan
  const types = new Set(questions.map((q) => q.type));
  let detectedQuizType: "mc" | "tf" | "short" | "mix" = "mc";

  if (types.size > 1) {
    detectedQuizType = "mix";
  } else if (types.has("tf")) {
    detectedQuizType = "tf";
  } else if (types.has("short")) {
    detectedQuizType = "short";
  } else {
    detectedQuizType = "mc";
  }

  return { questions, detectedQuizType, warnings };
}
