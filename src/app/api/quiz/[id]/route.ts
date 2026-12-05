import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized. Silakan login." }, { status: 401 });
    }

    const quizId = params.id;
    if (!quizId) {
      return NextResponse.json({ error: "Quiz ID tidak valid" }, { status: 400 });
    }

    const db = getServerDb();
    let quizDoc = await getDoc(doc(db, "quizzes", quizId));
    let fallbackAssignmentTitle = "";

    if (!quizDoc.exists()) {
      // Fallback: Check if quizId is actually an assignmentId
      const aDoc = await getDoc(doc(db, "assignments", quizId));
      if (aDoc.exists()) {
        const aData = aDoc.data();
        fallbackAssignmentTitle = aData.quizTitle || aData.title || "";
        if (aData.quizId) {
          quizDoc = await getDoc(doc(db, "quizzes", aData.quizId));
        }
      }
    }

    if (!quizDoc.exists()) {
      return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
    }

    const quizData = quizDoc.data();
    const resolvedTitle = quizData.title || quizData.subject || fallbackAssignmentTitle || "Kuis";

    // If user is student or wali_murid:
    if (sessionUser.role === "siswa" || sessionUser.role === "wali_murid") {
      const url = new URL(req.url);
      const isReviewRequest = url.searchParams.get("view") === "result";

      // Check if student has completed this assignment
      let isAlreadySubmitted = false;
      if (isReviewRequest) {
        const answerDocId = `${quizId}_${sessionUser.id}`;
        const directAnsDoc = await getDoc(doc(db, "student_answers", answerDocId));
        if (directAnsDoc.exists()) {
          isAlreadySubmitted = true;
        }
      }

      if (!isAlreadySubmitted) {
        // SANITIZE and SHIELD ALL ANSWER KEYS during live test!
        const sanitizedQuestions = (quizData.questions || []).map((q: any) => {
          const { correctIndex, correctAnswerIndex, correctAnswer, isTrue, answer, expectedAnswer, ...safeQuestion } = q;
          return safeQuestion;
        });

        return NextResponse.json({
          quiz: {
            id: quizDoc.id,
            title: resolvedTitle,
            subject: quizData.subject || resolvedTitle,
            quizType: quizData.quizType || "pilgan",
            questions: sanitizedQuestions,
            createdAt: quizData.createdAt
          }
        });
      }
    }

    // Guru, Admin, or Student in post-submission Review Mode get full quiz
    return NextResponse.json({
      quiz: {
        id: quizDoc.id,
        title: resolvedTitle,
        ...quizData
      }
    });
  } catch (error: any) {
    console.error("Fetch quiz error:", error);
    return NextResponse.json({ error: "Gagal memuat kuis" }, { status: 500 });
  }
}
