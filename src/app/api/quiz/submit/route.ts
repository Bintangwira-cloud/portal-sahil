import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getWIBDateString } from "@/lib/utils/date";
import { z } from "zod";

import { calculateQuizScore } from "@/lib/utils/quiz";

const submitSchema = z.object({
  assignmentId: z.string().min(1),
  quizId: z.string().min(1),
  answers: z.record(z.string(), z.any()),
  timeSpent: z.number().optional().default(0)
});

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 });
    }

    const body = await req.json();
    const parseResult = submitSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || "Data jawaban tidak valid" },
        { status: 400 }
      );
    }

    const { assignmentId, quizId, answers, timeSpent } = parseResult.data;
    const db = getServerDb();

    // 1. Fetch Master Quiz securely on server
    let quizDoc = await getDoc(doc(db, "quizzes", quizId));
    if (!quizDoc.exists()) {
      // Fallback check via assignmentId
      const aDoc = await getDoc(doc(db, "assignments", quizId));
      if (aDoc.exists() && aDoc.data().quizId) {
        quizDoc = await getDoc(doc(db, "quizzes", aDoc.data().quizId));
      }
    }

    if (!quizDoc.exists()) {
      return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
    }

    const quizData = quizDoc.data();
    const questions: any[] = quizData.questions || [];

    if (questions.length === 0) {
      return NextResponse.json({ error: "Soal kuis kosong" }, { status: 400 });
    }

    // 2. Compute Score Server-Side using Centralized Scoring Engine
    const { score: finalScore, correctCount, total, hasShortAnswer, details } = calculateQuizScore(
      questions,
      answers,
      quizData.quizType
    );

    // 3. Save to student_answers with deterministic ID to prevent duplicate submissions
    const now = Date.now();
    const answerDocId = `${assignmentId}_${sessionUser.id}`;
    const answerData = {
      assignmentId,
      quizId: quizDoc.id,
      studentId: sessionUser.id,
      studentName: sessionUser.name,
      className: sessionUser.className || "",
      answers,
      details,
      score: finalScore,
      correctCount,
      totalQuestions: total,
      needsManualGrading: hasShortAnswer,
      timeSpent,
      submittedAt: now,
      timestamp: now,
      date: getWIBDateString()
    };

    await setDoc(doc(db, "student_answers", answerDocId), answerData);
    revalidateTag("rapot-dataset");

    return NextResponse.json({
      success: true,
      score: finalScore,
      correctCount,
      totalQuestions: total,
      needsManualGrading: hasShortAnswer,
      details
    });

  } catch (error: any) {
    console.error("Quiz submission error:", error);
    return NextResponse.json({ error: error.message || "Gagal memproses jawaban kuis" }, { status: 500 });
  }
}
