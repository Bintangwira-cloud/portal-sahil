import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { z } from "zod";

const questionCorrectionSchema = z.object({
  note: z.string().optional().default(""),
  isCorrect: z.boolean().optional(),
  overridden: z.boolean().optional().default(false),
});

const correctionPayloadSchema = z.object({
  answerId: z.string().min(1),
  teacherFeedback: z.string().optional().default(""),
  corrections: z.record(z.string(), questionCorrectionSchema).optional().default({}),
  score: z.number().min(0).max(100).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser || (sessionUser.role !== "guru" && sessionUser.role !== "wali_kelas" && sessionUser.role !== "admin")) {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya guru dan admin yang diizinkan mengoreksi." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parseResult = correctionPayloadSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || "Data koreksi tidak valid" },
        { status: 400 }
      );
    }

    const { answerId, teacherFeedback, corrections, score } = parseResult.data;
    const db = getServerDb();

    const ansRef = doc(db, "student_answers", answerId);
    const ansSnap = await getDoc(ansRef);

    if (!ansSnap.exists()) {
      return NextResponse.json({ error: "Data pengerjaan siswa tidak ditemukan" }, { status: 404 });
    }

    const now = Date.now();
    const existingData = ansSnap.data();

    const updateData: Record<string, any> = {
      teacherFeedback: teacherFeedback.trim(),
      corrections,
      needsManualGrading: false,
      gradedBy: sessionUser.name,
      gradedAt: now,
      updatedAt: now,
    };

    if (score !== undefined) {
      if (existingData.originalScore === undefined) {
        updateData.originalScore = existingData.score ?? 0;
      }
      updateData.score = score;
    }

    await updateDoc(ansRef, updateData);
    revalidateTag("rapot-dataset");

    return NextResponse.json({
      success: true,
      data: {
        id: answerId,
        ...existingData,
        ...updateData,
      },
    });
  } catch (error: any) {
    console.error("Quiz correction error:", error);
    return NextResponse.json(
      { error: error.message || "Gagal menyimpan koreksi pengerjaan" },
      { status: 500 }
    );
  }
}
