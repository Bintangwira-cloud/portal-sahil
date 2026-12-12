import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  where,
} from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getWIBDateString } from "@/lib/utils/date";
import { z } from "zod";

import { calculateQuizScore } from "@/lib/utils/quiz";

const submitSchema = z.object({
  assignmentId: z.string().min(1),
  quizId: z.string().min(1),
  answers: z.record(z.string(), z.unknown()),
  timeSpent: z.number().optional().default(0)
});

class AlreadySubmittedError extends Error {
  submittedAt: number | null;
  score: number | null;

  constructor(submittedAt: unknown, score: unknown) {
    super("ALREADY_SUBMITTED");
    this.submittedAt = typeof submittedAt === "number" ? submittedAt : null;
    this.score = typeof score === "number" ? score : null;
  }
}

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

    // 0. Check assignment status on server so closed/unopened exams cannot be submitted
    const assignmentSnap = await getDoc(doc(db, "assignments", assignmentId));
    if (assignmentSnap.exists()) {
      const assignmentStatus = assignmentSnap.data()?.status;
      if (assignmentStatus === "ditutup") {
        return NextResponse.json(
          { error: "Waktu pengerjaan ujian/tugas ini telah ditutup oleh pengajar." },
          { status: 403 }
        );
      }
      if (assignmentStatus === "belum_dibuka") {
        return NextResponse.json(
          { error: "Ujian/tugas ini belum dibuka oleh pengajar." },
          { status: 403 }
        );
      }
    }

    // 1. Check any existing submission by this student for this assignment (handles legacy non-deterministic doc IDs)
    const existingByQuery = await getDocs(
      query(
        collection(db, "student_answers"),
        where("assignmentId", "==", assignmentId),
        where("studentId", "==", sessionUser.id),
        limit(1)
      )
    );
    if (!existingByQuery.empty) {
      const existingData = existingByQuery.docs[0].data();
      return NextResponse.json(
        {
          error: "Jawaban untuk ujian/tugas ini sudah pernah dikumpulkan sebelumnya dan tidak dapat ditimpa.",
          alreadySubmitted: true,
          existingSubmittedAt: typeof existingData.submittedAt === "number" ? existingData.submittedAt : null,
          existingScore: typeof existingData.score === "number" ? existingData.score : null,
        },
        { status: 409 }
      );
    }

    // 2. Fetch Master Quiz securely on server
    let quizDoc = await getDoc(doc(db, "quizzes", quizId));
    if (!quizDoc.exists()) {
      if (assignmentSnap.exists() && assignmentSnap.data()?.quizId) {
        quizDoc = await getDoc(doc(db, "quizzes", assignmentSnap.data().quizId));
      } else {
        const aDoc = await getDoc(doc(db, "assignments", quizId));
        if (aDoc.exists() && aDoc.data()?.quizId) {
          quizDoc = await getDoc(doc(db, "quizzes", aDoc.data().quizId));
        }
      }
    }

    if (!quizDoc.exists()) {
      return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
    }

    const quizData = quizDoc.data();
    const questions = Array.isArray(quizData.questions) ? quizData.questions : [];

    if (questions.length === 0) {
      return NextResponse.json({ error: "Soal kuis kosong" }, { status: 400 });
    }

    // 3. Compute Score Server-Side using Centralized Scoring Engine
    const { score: finalScore, correctCount, total, hasShortAnswer, details } = calculateQuizScore(
      questions,
      answers,
      quizData.quizType
    );

    // 4. Atomically save to student_answers inside a Firestore transaction to prevent overwriting first submission
    const now = Date.now();
    const safeTimeSpent = Number.isFinite(timeSpent) && timeSpent >= 0 ? Math.round(timeSpent) : 0;
    const answerDocId = `${assignmentId}_${sessionUser.id}`;
    const answerRef = doc(db, "student_answers", answerDocId);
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
      timeSpent: safeTimeSpent,
      submittedAt: now,
      timestamp: now,
      date: getWIBDateString()
    };

    try {
      await runTransaction(db, async (tx) => {
        const txDoc = await tx.get(answerRef);
        if (txDoc.exists()) {
          const d = txDoc.data();
          throw new AlreadySubmittedError(d?.submittedAt, d?.score);
        }
        tx.set(answerRef, answerData);
      });
    } catch (txErr: unknown) {
      if (txErr instanceof AlreadySubmittedError) {
        return NextResponse.json(
          {
            error: "Jawaban untuk ujian/tugas ini sudah pernah dikumpulkan sebelumnya dan tidak dapat ditimpa.",
            alreadySubmitted: true,
            existingSubmittedAt: txErr.submittedAt,
            existingScore: txErr.score,
          },
          { status: 409 }
        );
      }
      throw txErr;
    }

    revalidateTag("rapot-dataset");

    return NextResponse.json({
      success: true,
      score: finalScore,
      correctCount,
      totalQuestions: total,
      needsManualGrading: hasShortAnswer,
      details
    });

  } catch (error: unknown) {
    console.error("Quiz submission error:", error);
    const msg = error instanceof Error ? error.message : "Gagal memproses jawaban kuis";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
