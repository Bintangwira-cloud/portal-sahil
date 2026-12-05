import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, updateDoc, setDoc, addDoc, collection, query, where, getDocs } from "firebase/firestore";

export const dynamic = "force-dynamic";

// GET /api/dauroh/exam/[id] -> Securely loads exam questions WITHOUT answer keys
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const daurohId = params.id;
    if (!daurohId) {
      return NextResponse.json({ error: "ID Dauroh tidak valid" }, { status: 400 });
    }

    const db = getServerDb();
    
    // 1. Fetch Dauroh info
    const daurohDoc = await getDoc(doc(db, "dauroh", daurohId));
    if (!daurohDoc.exists()) {
      return NextResponse.json({ error: "Dauroh tidak ditemukan" }, { status: 404 });
    }
    const daurohData = daurohDoc.data();

    // 2. Fetch Master Exam doc from dauroh_exams collection
    let examDoc = await getDoc(doc(db, "dauroh_exams", daurohId));
    let examData = examDoc.exists() ? examDoc.data() : null;

    // Fallback: check if dauroh has quizId pointing elsewhere
    if (!examData && daurohData.quizId) {
      examDoc = await getDoc(doc(db, "quizzes", daurohData.quizId));
      if (examDoc.exists()) {
        examData = examDoc.data();
      }
    }

    if (!examData || !examData.questions || examData.questions.length === 0) {
      return NextResponse.json({ 
        error: "Ujian evaluasi belum dibuat untuk Dauroh ini.",
        hasExam: false 
      }, { status: 404 });
    }

    // 3. CRITICAL SECURITY: Sanitize questions by stripping out correctIndex and explanations
    let rawQuestions = examData.questions || [];
    if (
      examData.questionLimit &&
      typeof examData.questionLimit === "number" &&
      examData.questionLimit > 0 &&
      examData.questionLimit < rawQuestions.length
    ) {
      rawQuestions = rawQuestions.slice(0, examData.questionLimit);
    }

    const sanitizedQuestions = rawQuestions.map((q: any, idx: number) => {
      const qId = q.id || `q_${idx}`;
      const isArabic = /[\u0600-\u06FF]/.test(q.question || "") || (q.options || []).some((o: string) => /[\u0600-\u06FF]/.test(o));
      return {
        id: qId,
        question: q.question,
        options: q.options || [],
        image: q.image || null,
        type: q.type || (q.options?.length === 2 ? "tf" : "mc"),
        language: q.language || (isArabic ? "ar" : "id")
      };
    });

    return NextResponse.json({
      hasExam: true,
      hasCertificate: !!daurohData.hasCertificate,
      daurohId,
      title: examData.title || daurohData.title || "Ujian Evaluasi Dauroh",
      passingGrade: examData.passingGrade ?? daurohData.examPassingGrade ?? 60,
      totalQuestions: sanitizedQuestions.length,
      questions: sanitizedQuestions,
      whatsappGroupUrl: daurohData.whatsappGroupUrl || ""
    });
  } catch (err: any) {
    console.error("Error fetching dauroh exam:", err);
    return NextResponse.json({ error: err.message || "Gagal memuat soal ujian" }, { status: 500 });
  }
}

// POST /api/dauroh/exam/[id] -> Securely evaluates answers on the server
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const daurohId = params.id;
    if (!daurohId) {
      return NextResponse.json({ error: "ID Dauroh tidak valid" }, { status: 400 });
    }

    const body = await req.json();
    const { whatsapp, userId, name, answers } = body;

    if (!answers || typeof answers !== "object") {
      return NextResponse.json({ error: "Data jawaban wajib diisi" }, { status: 400 });
    }

    if (!whatsapp && !userId) {
      return NextResponse.json({ error: "Nomor WhatsApp atau User ID wajib disertakan" }, { status: 400 });
    }

    const db = getServerDb();

    // 1. Fetch Master Exam doc with answer keys
    let examDoc = await getDoc(doc(db, "dauroh_exams", daurohId));
    let examData = examDoc.exists() ? examDoc.data() : null;

    const daurohSnap = await getDoc(doc(db, "dauroh", daurohId));
    const daurohData = daurohSnap.exists() ? daurohSnap.data() : {};

    if (!examData && daurohData.quizId) {
      examDoc = await getDoc(doc(db, "quizzes", daurohData.quizId));
      if (examDoc.exists()) examData = examDoc.data();
    }

    if (!examData || !examData.questions || examData.questions.length === 0) {
      return NextResponse.json({ error: "Soal ujian tidak ditemukan di server" }, { status: 404 });
    }

    // 2. Find participant registration in dauroh_registrations
    let regDocToUpdate: any = null;
    let regData: any = null;

    if (userId) {
      const q = query(
        collection(db, "dauroh_registrations"),
        where("daurohId", "==", daurohId),
        where("userId", "==", userId)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        regDocToUpdate = snap.docs[0];
        regData = regDocToUpdate.data();
      }
    }

    const cleanWa = whatsapp ? String(whatsapp).trim().replace(/[^0-9]/g, "") : "";

    if (!regDocToUpdate && cleanWa) {
      const snap = await getDocs(
        query(collection(db, "dauroh_registrations"), where("daurohId", "==", daurohId))
      );
      
      const found = snap.docs.find(d => {
        const dWa = String(d.data().whatsapp || "").trim().replace(/[^0-9]/g, "");
        return dWa === cleanWa || (cleanWa.length >= 8 && dWa.endsWith(cleanWa.slice(-8)));
      });

      if (found) {
        regDocToUpdate = found;
        regData = found.data();
      }
    }

    // Jika peserta belum terdaftar di dauroh_registrations, registrasikan otomatis dengan Nama & Nomor HP
    if (!regDocToUpdate) {
      const participantFullName = String(name || "Peserta Dauroh").trim();
      const newRegData: any = {
        daurohId,
        name: participantFullName,
        whatsapp: cleanWa,
        registeredAt: Date.now(),
        isPublicRegistration: true,
        source: "tes_evaluasi"
      };
      if (userId) {
        newRegData.userId = userId;
      }

      const newDocRef = await addDoc(collection(db, "dauroh_registrations"), newRegData);
      regDocToUpdate = { id: newDocRef.id };
      regData = newRegData;
    }

    // 3. Compute Score Securely on Server
    const masterQuestions: any[] = examData.questions;
    let correctCount = 0;
    const answeredQIds = Object.keys(answers);
    const relevantQuestions = (examData.questionLimit && typeof examData.questionLimit === "number" && examData.questionLimit < masterQuestions.length)
      ? masterQuestions.filter((q: any, idx: number) => {
          const qId = q.id || `q_${idx}`;
          return answeredQIds.includes(qId);
        })
      : masterQuestions;
    const total = relevantQuestions.length > 0 ? relevantQuestions.length : masterQuestions.length;

    relevantQuestions.forEach((q, idx) => {
      const qId = q.id || `q_${idx}`;
      const submittedAns = answers[qId];

      const expectedIndex = q.correctIndex !== undefined 
        ? Number(q.correctIndex) 
        : (q.correctAnswerIndex !== undefined ? Number(q.correctAnswerIndex) : -1);

      if (submittedAns !== undefined && Number(submittedAns) === expectedIndex) {
        correctCount++;
      }
    });

    const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const passingGrade = examData.passingGrade ?? 60;
    const isPassed = score >= passingGrade;

    // 4. Update participant record in Firestore
    const participantName = (name && String(name).trim()) || regData.name || "Peserta Dauroh";
    const updatePayload: any = {
      examScore: score,
      examPassed: isPassed,
      examSubmittedAt: Date.now(),
      correctCount,
      totalQuestions: total,
      // If passed, also mark as pledged so certificate is fully unlocked
      isYoutubePledged: isPassed ? true : (regData.isYoutubePledged || false)
    };
    if (name && String(name).trim() && (!regData.name || regData.name === "Peserta Dauroh")) {
      updatePayload.name = String(name).trim();
    }
    await updateDoc(doc(db, "dauroh_registrations", regDocToUpdate.id), updatePayload);

    // 5. Construct review details for study/discussion
    const review = relevantQuestions.map((q: any, idx: number) => {
      const qId = q.id || `q_${idx}`;
      const submittedAns = answers[qId];
      const expectedIndex = q.correctIndex !== undefined 
        ? Number(q.correctIndex) 
        : (q.correctAnswerIndex !== undefined ? Number(q.correctAnswerIndex) : -1);

      return {
        id: qId,
        question: q.question,
        options: q.options || [],
        userAnswer: submittedAns !== undefined ? Number(submittedAns) : null,
        correctAnswer: expectedIndex,
        isCorrect: submittedAns !== undefined && Number(submittedAns) === expectedIndex,
        explanation: q.explanation || q.pembahasan || ""
      };
    });

    return NextResponse.json({
      success: true,
      score,
      passingGrade,
      passed: isPassed,
      correctCount,
      totalQuestions: total,
      participantName,
      hasCertificate: !!daurohData.hasCertificate,
      whatsappGroupUrl: daurohData.whatsappGroupUrl || "",
      daurohTitle: daurohData.title || examData.title || "Ujian Evaluasi Dauroh",
      daurohDate: daurohData.date || null,
      review
    });
  } catch (err: any) {
    console.error("Error submitting dauroh exam:", err);
    return NextResponse.json({ error: err.message || "Gagal memproses jawaban ujian" }, { status: 500 });
  }
}
