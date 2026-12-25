"use server";

import { cookies } from "next/headers";
import { unstable_cache, revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  query,
  where,
  limit,
} from "firebase/firestore";
import { saveSubjectGradebookSchema } from "@/lib/validations/subject-gradebook";
import {
  DiniyahReportGradeOverride,
  DiniyahReportOverride,
  SubjectGradebookDoc,
  SubjectGradebookStudentEntry,
} from "@/types";
import {
  buildSubjectGradebookDocId,
  calculateAverageExamScore,
  calculateSubjectGradebookFinalScore,
  clampScore,
  getDiniyahCanonicalSubjectKey,
  isMtiReportStudent,
} from "@/lib/utils/rapot";

const STAFF_ROLES = new Set(["admin", "guru", "wali_kelas"]);

const getErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

async function verifyStaff(): Promise<{
  success: boolean;
  error?: string;
  user?: SessionUser;
}> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi Anda telah berakhir. Silakan login kembali." };
  }

  const sessionUser = await verifySessionToken(token);
  if (!sessionUser) {
    return { success: false, error: "Sesi tidak valid. Silakan login kembali." };
  }

  if (!STAFF_ROLES.has(sessionUser.role)) {
    return {
      success: false,
      error: "Akses ditolak. Pengisian nilai mata pelajaran hanya tersedia untuk Admin, Guru, atau Wali Kelas.",
    };
  }

  return { success: true, user: sessionUser };
}

const fetchCachedDiniyahSubjectGradebooks = unstable_cache(
  async (): Promise<SubjectGradebookDoc[]> => {
    const db = getServerDb();
    const q = query(
      collection(db, "subject_gradebooks"),
      where("level", "in", ["SMA", "MTI"]),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SubjectGradebookDoc, "id">),
    }));
  },
  ["diniyah-subject-gradebooks-v2"],
  { revalidate: 1800, tags: ["subject-gradebooks"] }
);

export async function getSmaSubjectGradebooksAction(forceRefresh = false): Promise<{
  success: boolean;
  data?: SubjectGradebookDoc[];
  error?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success) return { success: false, error: auth.error };

    if (forceRefresh) {
      revalidateTag("subject-gradebooks");
    }

    const data = await fetchCachedDiniyahSubjectGradebooks();
    return { success: true, data };
  } catch (err: unknown) {
    console.error("getSmaSubjectGradebooksAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal memuat rekap nilai mata pelajaran."),
    };
  }
}

export async function getDiniyahSubjectGradebooksAction(forceRefresh = false): Promise<{
  success: boolean;
  data?: SubjectGradebookDoc[];
  error?: string;
}> {
  return getSmaSubjectGradebooksAction(forceRefresh);
}

export async function saveSubjectGradebookAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: SubjectGradebookDoc;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    const parsed = saveSubjectGradebookSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Format data nilai mata pelajaran tidak valid.",
      };
    }

    const input = parsed.data;
    const db = getServerDb();
    const canonicalKey = getDiniyahCanonicalSubjectKey(input.subjectKey || input.lessonName);
    const docId = buildSubjectGradebookDocId(input.className, canonicalKey);
    const now = Date.now();

    const gradebookRef = doc(db, "subject_gradebooks", docId);
    const reportRefs = input.entries.map((e) => doc(db, "diniyah_reports", e.studentId));

    const [existingGradebookSnap, existingReportSnaps] = await Promise.all([
      getDoc(gradebookRef),
      Promise.all(reportRefs.map((ref) => getDoc(ref))),
    ]);

    const entriesMap: Record<string, SubjectGradebookStudentEntry> = {};
    const computedPerStudent = input.entries.map((entry) => {
      const normalizedExamScores: Record<string, number | null> = {};
      const orderedNumericScores: number[] = [];

      input.examColumns.forEach((col) => {
        const rawVal = entry.examScores[col.id];
        if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
          const clamped = clampScore(rawVal);
          normalizedExamScores[col.id] = clamped;
          orderedNumericScores.push(clamped);
        } else {
          normalizedExamScores[col.id] = null;
        }
      });

      const ujianAvg = calculateAverageExamScore(orderedNumericScores);

      let normalizedTaskScores: Record<string, number | null> | undefined;
      let tugasScore = clampScore(entry.tugasScore);

      if (input.taskColumns && input.taskColumns.length > 0 && entry.taskScores) {
        normalizedTaskScores = {};
        const orderedTaskScores: number[] = [];

        input.taskColumns.forEach((col) => {
          const rawVal = entry.taskScores?.[col.id];
          if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
            const clamped = clampScore(rawVal);
            normalizedTaskScores![col.id] = clamped;
            orderedTaskScores.push(clamped);
          } else {
            normalizedTaskScores![col.id] = null;
          }
        });

        if (orderedTaskScores.length > 0) {
          tugasScore = calculateAverageExamScore(orderedTaskScores);
        }
      }

      const kehadiranScore = clampScore(entry.kehadiranScore);
      const adabScore = clampScore(entry.adabScore);
      const finalScore = calculateSubjectGradebookFinalScore({
        ujianAvg,
        tugasScore,
        kehadiranScore,
        adabScore,
      });

      const computedEntry: SubjectGradebookStudentEntry = {
        studentId: entry.studentId,
        studentName: entry.studentName,
        examScores: normalizedExamScores,
        ...(normalizedTaskScores ? { taskScores: normalizedTaskScores } : {}),
        ujianAvg,
        tugasScore,
        kehadiranScore,
        adabScore,
        finalScore,
        ...(entry.note && entry.note.trim() ? { note: entry.note.trim() } : {}),
      };
      entriesMap[entry.studentId] = computedEntry;

      return { computedEntry, orderedNumericScores };
    });

    const existingGradebookData = existingGradebookSnap.exists()
      ? (existingGradebookSnap.data() as Partial<SubjectGradebookDoc>)
      : null;

    const finalEntriesMap: Record<string, SubjectGradebookStudentEntry> = input.mergeEntries
      ? { ...(existingGradebookData?.entries || {}), ...entriesMap }
      : entriesMap;

    const level: "SMA" | "MTI" = isMtiReportStudent({ className: input.className }) ? "MTI" : "SMA";

    const gradebookPayload: SubjectGradebookDoc = {
      id: docId,
      level,
      className: input.className,
      subjectKey: input.subjectKey,
      canonicalKey,
      lessonName: input.lessonName,
      bookName: input.bookName,
      examColumns: input.examColumns.map((col) => ({
        id: col.id,
        label: col.label,
        ...(col.assignmentId ? { assignmentId: col.assignmentId } : {}),
        ...(typeof col.isPortal === "boolean" ? { isPortal: col.isPortal } : {}),
      })),
      ...(input.taskColumns
        ? {
            taskColumns: input.taskColumns.map((col) => ({
              id: col.id,
              label: col.label,
              ...(col.assignmentId ? { assignmentId: col.assignmentId } : {}),
              ...(typeof col.isPortal === "boolean" ? { isPortal: col.isPortal } : {}),
            })),
          }
        : {}),
      entries: finalEntriesMap,
      createdAt: existingGradebookData?.createdAt || now,
      updatedAt: now,
      updatedBy: auth.user.id,
      updatedByName: auth.user.name,
    };

    const batch = writeBatch(db);
    batch.set(gradebookRef, gradebookPayload);

    computedPerStudent.forEach(({ computedEntry, orderedNumericScores }, idx) => {
      const reportRef = reportRefs[idx];
      const existingSnap = existingReportSnaps[idx];
      const existingData = existingSnap.exists()
        ? (existingSnap.data() as Partial<DiniyahReportOverride>)
        : null;

      const existingGrades: DiniyahReportGradeOverride[] = Array.isArray(existingData?.grades)
        ? existingData.grades
        : [];

      const newGradeRow: DiniyahReportGradeOverride = {
        subjectKey: input.subjectKey,
        lessonName: input.lessonName,
        bookName: input.bookName,
        tugasAvg: computedEntry.tugasScore,
        ujianAvg: computedEntry.ujianAvg,
        kehadiranScore: computedEntry.kehadiranScore,
        adabScore: computedEntry.adabScore,
        ujianScores: orderedNumericScores,
        score: computedEntry.finalScore,
        isManualScore: true,
        source: "guru_mapel",
        gradedByName: auth.user!.name,
        gradedAt: now,
      };

      let replaced = false;
      const mergedGrades = existingGrades.map((row) => {
        const rowCanonical = getDiniyahCanonicalSubjectKey(row.subjectKey || row.lessonName);
        if (rowCanonical === canonicalKey) {
          replaced = true;
          return newGradeRow;
        }
        return row;
      });
      if (!replaced) {
        mergedGrades.push(newGradeRow);
      }

      const existingHidden = Array.isArray(existingData?.hiddenSubjectKeys)
        ? existingData.hiddenSubjectKeys.filter((k) => {
            const kCanon = getDiniyahCanonicalSubjectKey(k);
            return kCanon !== canonicalKey && k !== input.subjectKey;
          })
        : undefined;

      const reportPayload: DiniyahReportOverride = {
        id: computedEntry.studentId,
        studentId: computedEntry.studentId,
        studentName: existingData?.studentName || computedEntry.studentName,
        className: existingData?.className || input.className,
        grades: mergedGrades,
        ...(existingHidden ? { hiddenSubjectKeys: existingHidden } : {}),
        ...(existingData?.attendanceOverride
          ? { attendanceOverride: existingData.attendanceOverride }
          : {}),
        ...(existingData?.tahfidzQuranRows
          ? { tahfidzQuranRows: existingData.tahfidzQuranRows }
          : {}),
        ...(existingData?.tahfidzMutunRows
          ? { tahfidzMutunRows: existingData.tahfidzMutunRows }
          : {}),
        ...(existingData?.printMeta ? { printMeta: existingData.printMeta } : {}),
        createdAt: existingData?.createdAt || now,
        updatedAt: now,
        updatedBy: auth.user!.id,
        updatedByName: auth.user!.name,
      };

      batch.set(reportRef, reportPayload);
    });

    await batch.commit();
    revalidateTag("subject-gradebooks");

    const message =
      computedPerStudent.length === 1
        ? `Nilai ${input.lessonName} untuk ${computedPerStudent[0].computedEntry.studentName} berhasil disimpan ke Rapot ${level}.`
        : `Nilai ${input.lessonName} (${input.className}) berhasil disimpan & disinkronkan ke rapot ${computedPerStudent.length} santri.`;

    return {
      success: true,
      data: gradebookPayload,
      message,
    };
  } catch (err: unknown) {
    console.error("saveSubjectGradebookAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan nilai mata pelajaran ke rapot."),
    };
  }
}
