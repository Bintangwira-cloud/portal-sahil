/**
 * Sahil Portal - Centralized Quiz & Assessment Engine
 * Menyatukan standarisasi tipe kuis (Pilgan A-B-C, Benar/Salah, Jawaban Singkat, & Campuran/Mix),
 * ekstraksi kunci jawaban, dan kalkulasi nilai yang konsisten di sisi Server, Guru, Siswa, dan Admin.
 */

export type NormalizedQuestionType = "pilgan" | "bs" | "isian";
export type NormalizedQuizMode = "pilgan" | "bs" | "isian" | "mix";

export function normalizeQuizType(quizType?: string): NormalizedQuizMode {
  const t = (quizType || "").toLowerCase().trim();
  if (t === "mix" || t === "campuran" || t === "mixed") {
    return "mix";
  }
  if (
    t === "short" ||
    t === "isian" ||
    t === "short_answer" ||
    t === "essay" ||
    t === "uraian"
  ) {
    return "isian";
  }
  if (
    t === "bs" ||
    t === "tf" ||
    t === "true_false" ||
    t === "benar_salah" ||
    t === "benar/salah"
  ) {
    return "bs";
  }
  return "pilgan";
}

/**
 * Menentukan tipe spesifik dari satu butir soal (mendukung kuis campuran / mix).
 */
export function getQuestionItemType(
  q: any,
  fallbackQuizType?: string
): NormalizedQuestionType {
  if (!q) return "pilgan";
  const rawQType = String(q.type || q.questionType || "").toLowerCase().trim();

  if (
    rawQType === "short" ||
    rawQType === "isian" ||
    rawQType === "short_answer" ||
    rawQType === "essay" ||
    rawQType === "uraian"
  ) {
    return "isian";
  }

  if (
    rawQType === "tf" ||
    rawQType === "bs" ||
    rawQType === "true_false" ||
    rawQType === "benar_salah"
  ) {
    return "bs";
  }

  if (rawQType === "mc" || rawQType === "pilgan") {
    return "pilgan";
  }

  // Fallback heuristics based on question properties
  if (Array.isArray(q.options) && q.options.length > 0) {
    return "pilgan";
  }
  if (typeof q.isTrue === "boolean" || typeof q.answer === "boolean") {
    return "bs";
  }

  const quizMode = normalizeQuizType(fallbackQuizType);
  if (quizMode === "bs") return "bs";
  if (quizMode === "isian") return "isian";
  return "pilgan";
}

/**
 * Mengambil kunci jawaban baku dari sebuah butir soal.
 * - Untuk Pilgan: menghasilkan "A", "B", "C" (atau "D" untuk kuis lama).
 * - Untuk Benar/Salah: menghasilkan "Benar" atau "Salah".
 * - Untuk Jawaban Singkat (isian): menghasilkan teks pedoman/kunci jawaban singkat.
 */
export function getQuestionCorrectKey(q: any, quizType?: string): string {
  if (!q) return "A";
  const itemType = getQuestionItemType(q, quizType);

  if (itemType === "isian") {
    return String(q.answer ?? q.correctAnswer ?? q.expectedAnswer ?? "").trim();
  }

  if (itemType === "bs") {
    if (typeof q.isTrue === "boolean") return q.isTrue ? "Benar" : "Salah";
    if (typeof q.answer === "boolean") return q.answer ? "Benar" : "Salah";
    if (typeof q.correctAnswer === "boolean") return q.correctAnswer ? "Benar" : "Salah";
    const str = String(q.isTrue ?? q.answer ?? q.correctAnswer ?? "").trim().toLowerCase();
    if (str === "benar" || str === "true" || str === "b" || str === "1") return "Benar";
    if (str === "salah" || str === "false" || str === "s" || str === "0") return "Salah";
    return "Benar";
  } else {
    // 1. Prioritaskan index angka jika ada
    if (q.correctIndex !== undefined && q.correctIndex !== null && q.correctIndex !== "") {
      const num = Number(q.correctIndex);
      if (!isNaN(num) && num >= 0) return String.fromCharCode(65 + num);
    }
    if (q.correctAnswerIndex !== undefined && q.correctAnswerIndex !== null && q.correctAnswerIndex !== "") {
      const num = Number(q.correctAnswerIndex);
      if (!isNaN(num) && num >= 0) return String.fromCharCode(65 + num);
    }

    // 2. Cek karakter huruf "A"-"E"
    const rawAns = String(q.answer ?? q.correctAnswer ?? "").trim();
    if (rawAns.length === 1 && /^[A-Ea-e]$/.test(rawAns)) {
      return rawAns.toUpperCase();
    }

    // 3. Cocokkan string teks pilihan jika jawaban disimpan dalam bentuk teks opsi
    if (Array.isArray(q.options) && rawAns) {
      const matchIdx = q.options.findIndex(
        (opt: string) => String(opt).trim().toLowerCase() === rawAns.toLowerCase()
      );
      if (matchIdx >= 0) return String.fromCharCode(65 + matchIdx);
    }

    return "A";
  }
}

/**
 * Memeriksa apakah jawaban siswa bernilai benar.
 */
export function checkAnswerCorrectness(studentAns: any, q: any, quizType?: string): boolean {
  if (q?.isBonus) return true;
  if (studentAns === undefined || studentAns === null || String(studentAns).trim() === "") {
    return false;
  }

  const itemType = getQuestionItemType(q, quizType);
  const correctKey = getQuestionCorrectKey(q, quizType);

  if (itemType === "isian") {
    // Untuk jawaban singkat: jika cocok persis (case-insensitive, tanpa tanda baca berlebih) dengan kunci referensi, bernilai true;
    // selebihnya dievaluasi/di-override langsung oleh Ustadz.
    if (!correctKey) return false;
    const cleanStudent = String(studentAns).trim().toLowerCase().replace(/\s+/g, " ");
    const cleanKey = correctKey.trim().toLowerCase().replace(/\s+/g, " ");
    if (cleanStudent === cleanKey) return true;
    return false;
  }

  if (itemType === "bs") {
    const sNorm = String(studentAns).trim().toLowerCase();
    const isStudentTrue = sNorm === "benar" || sNorm === "true" || sNorm === "b" || sNorm === "1";
    const isStudentFalse = sNorm === "salah" || sNorm === "false" || sNorm === "s" || sNorm === "0";
    if (correctKey === "Benar" && isStudentTrue) return true;
    if (correctKey === "Salah" && isStudentFalse) return true;
    return false;
  } else {
    const sNorm = String(studentAns).trim();
    if (sNorm.toUpperCase() === correctKey.toUpperCase()) return true;
    if (typeof studentAns === "number" && String.fromCharCode(65 + studentAns) === correctKey) return true;
    if (Array.isArray(q?.options)) {
      const keyIdx = correctKey.charCodeAt(0) - 65;
      if (keyIdx >= 0 && keyIdx < q.options.length) {
        if (sNorm.toLowerCase() === String(q.options[keyIdx]).trim().toLowerCase()) return true;
      }
    }
    return false;
  }
}

/**
 * Menghitung nilai kuis lengkap beserta rincian benar/salah tiap butir soal.
 */
export function calculateQuizScore(
  questions: any[],
  studentAnswers: Record<string | number, any> | any[],
  quizType?: string
) {
  const total = Array.isArray(questions) ? questions.length : 0;
  if (total === 0) {
    return {
      score: 0,
      correctCount: 0,
      total: 0,
      hasShortAnswer: false,
      details: {}
    };
  }

  let correctCount = 0;
  let hasShortAnswer = false;
  const details: Record<
    string,
    {
      isCorrect: boolean;
      studentAnswer: any;
      correctAnswer: string;
      questionType?: NormalizedQuestionType;
      needsManualGrading?: boolean;
      isBonus?: boolean;
    }
  > = {};

  questions.forEach((q, i) => {
    const sAns = Array.isArray(studentAnswers)
      ? studentAnswers[i]
      : studentAnswers
      ? studentAnswers[i] ?? studentAnswers[String(i)]
      : undefined;
    const isBonus = !!q.isBonus;
    const itemType = getQuestionItemType(q, quizType);
    if (itemType === "isian") {
      hasShortAnswer = true;
    }
    const correctKey = getQuestionCorrectKey(q, quizType);
    const isCorrect = isBonus || checkAnswerCorrectness(sAns, q, quizType);

    if (isCorrect) {
      correctCount++;
    }

    details[String(i)] = {
      isCorrect,
      studentAnswer: sAns ?? null,
      correctAnswer: correctKey,
      questionType: itemType,
      needsManualGrading: itemType === "isian" && !isBonus,
      isBonus
    };
  });

  const score = Math.round((correctCount / total) * 100);

  return {
    score,
    correctCount,
    total,
    hasShortAnswer,
    details
  };
}