"use server";

import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";
import { z } from "zod";
import { TKReport, TKDevelopmentRating } from "@/types";
import { normalizeTKDevelopmentRating } from "@/lib/constants-tk";
import { getWIBDateString } from "@/lib/utils/date";

const tkRatingSchema = z
  .enum(["BM", "MM", "M", "BB", "MB", "BSH", "BSB"])
  .transform((val) => normalizeTKDevelopmentRating(val));

// Zod Schema for Aspect Item
const aspectItemSchema = z.object({
  rating: tkRatingSchema,
  notes: z.string().default("")
});

// Zod Schema for TK Report
const tkReportSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().min(1, "ID siswa wajib diisi"),
  studentName: z.string().min(1, "Nama siswa wajib diisi"),
  studentNis: z.string().max(40).optional().default(""),
  className: z.string().min(1, "Kelas wajib diisi"),
  category: z.literal("TK").default("TK"),
  academicYear: z.string().min(1, "Tahun ajaran wajib diisi"),
  semester: z.union([z.literal(1), z.literal(2), z.literal("1"), z.literal("2")]).transform(v => Number(v) as 1 | 2),
  status: z.enum(["draft", "published"]).default("draft"),

  // 1. Tumbuh Kembang & Fisik
  physicalGrowth: z.object({
    weightKg: z.number().min(0),
    heightCm: z.number().min(0),
    headCircumferenceCm: z.number().optional().default(0),
    healthNotes: z.string().optional().default(""),
    mata: z.string().max(60).optional().default(""),
    gigi: z.string().max(60).optional().default(""),
    telinga: z.string().max(60).optional().default(""),
    kuku: z.string().max(60).optional().default(""),
  }),

  // 2. 7 Lingkup Aspek Perkembangan PAUD / TK Islam (+ custom / editable rows)
  aspects: z.object({
    agamaMoral: aspectItemSchema,
    motorikKasar: aspectItemSchema,
    motorikHalus: aspectItemSchema,
    kognitif: aspectItemSchema,
    bahasaHijaiyah: aspectItemSchema,
    sosialEmosional: aspectItemSchema,
    seniKreativitas: aspectItemSchema
  }),
  aspectRows: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1, "Nama aspek / mapel wajib diisi").max(160),
      subtitle: z.string().max(240).optional().default(""),
      rating: tkRatingSchema,
      notes: z.string().max(2000).default(""),
      photoUrl: z.string().max(350000).optional().default("")
    })
  ).min(1, "Minimal 1 aspek / mapel perkembangan wajib ada").optional(),

  // 3. Hafalan
  memorization: z.object({
    suratList: z.array(z.string()).default([]),
    doaList: z.array(z.string()).default([]),
    haditsList: z.array(z.string()).optional().default([])
  }),

  // 4. Kehadiran
  attendanceSummary: z.object({
    hadir: z.number().min(0).default(0),
    sakit: z.number().min(0).default(0),
    izin: z.number().min(0).default(0),
    alpa: z.number().min(0).default(0),
    kajianParenting: z.number().min(0).optional().default(0)
  }),

  // 5. Catatan & Pengesahan
  teacherNotes: z.string().default(""),
  teacherName: z.string().min(1, "Nama guru / ustadzah wajib diisi"),
  teacherId: z.string().optional(),
  teacherNip: z.string().max(60).optional().default(""),
  headmasterName: z.string().optional().default("Catur Krissetiyana, S.Pd."),
  headmasterNip: z.string().max(60).optional().default("0103280397100723"),
  reportDate: z.string().optional(),
  biodata: z
    .object({
      pasPhotoUrl: z.string().max(150000).optional().default(""),
      gender: z.string().max(40).optional().default(""),
      birthDate: z.string().max(100).optional().default(""),
      religion: z.string().max(40).optional().default("Islam"),
      childOrder: z.string().max(30).optional().default(""),
      familyStatus: z.string().max(60).optional().default("Anak Kandung"),
      address: z.string().max(240).optional().default(""),
      acceptedDate: z.string().max(60).optional().default(""),
      previousSchool: z.string().max(120).optional().default(""),
      previousSchoolAddress: z.string().max(240).optional().default(""),
      fatherName: z.string().max(120).optional().default(""),
      motherName: z.string().max(120).optional().default(""),
      fatherJob: z.string().max(120).optional().default(""),
      motherJob: z.string().max(120).optional().default(""),
      parentAddress: z.string().max(240).optional().default(""),
      guardianName: z.string().max(120).optional().default("-"),
      guardianAddress: z.string().max(240).optional().default("-"),
    })
    .optional(),
  parentingSessions: z
    .array(
      z.object({
        date: z.string().max(40).default(""),
        note: z.string().max(80).default(""),
      })
    )
    .max(7)
    .optional(),
});

/**
 * Verify caller session and role
 */
async function verifyTeacherOrAdmin(): Promise<{ success: boolean; error?: string; user?: SessionUser }> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi Anda telah berakhir. Silakan login kembali." };
  }

  const sessionUser = await verifySessionToken(token);
  if (!sessionUser) {
    return { success: false, error: "Sesi tidak valid." };
  }

  if (sessionUser.role !== "guru" && sessionUser.role !== "wali_kelas" && sessionUser.role !== "admin") {
    return { success: false, error: "Akses ditolak. Fitur ini hanya untuk Pengajar TK dan Admin." };
  }

  return { success: true, user: sessionUser };
}

/**
 * Save or update TK report
 */
export async function saveTKReportAction(rawInput: unknown): Promise<{ success: boolean; id?: string; error?: string; message?: string }> {
  try {
    const authCheck = await verifyTeacherOrAdmin();
    if (!authCheck.success || !authCheck.user) {
      return { success: false, error: authCheck.error };
    }

    const parseResult = tkReportSchema.safeParse(rawInput);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0]?.message || "Format data rapot tidak valid.";
      return { success: false, error: firstError };
    }

    const data = parseResult.data;
    const db = getServerDb();
    const now = Date.now();

    // Deterministic doc ID keyed by student + period so edits never overwrite another period
    const sanitizedYear = data.academicYear.replace(/[\/\\]/g, "-");
    const docId = `${data.studentId}_${sanitizedYear}_sem${data.semester}`;
    const reportDocRef = doc(db, "tk_reports", docId);

    const existingSnap = await getDoc(reportDocRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    const resolvedPublishedAt =
      data.status === "published"
        ? existingData?.publishedAt || now
        : existingData?.publishedAt;

    const payload: TKReport = {
      ...data,
      id: docId,
      category: "TK",
      teacherId: data.teacherId || authCheck.user.id,
      teacherName: data.teacherName || authCheck.user.name,
      reportDate: data.reportDate || getWIBDateString(),
      createdAt: existingData?.createdAt || now,
      updatedAt: now,
      ...(resolvedPublishedAt !== undefined ? { publishedAt: resolvedPublishedAt } : {})
    };

    await setDoc(reportDocRef, payload, { merge: true });

    const cleanNis = (data.studentNis || "").trim();
    if (cleanNis) {
      await setDoc(
        doc(db, "users", data.studentId),
        {
          nomorInduk: cleanNis,
          nomorIndukUpdatedAt: now,
          nomorIndukUpdatedBy: authCheck.user.id,
        },
        { merge: true }
      );
    }
    revalidateTag("rapot-dataset");

    return {
      success: true,
      id: docId,
      message: data.status === "published" ? "Rapot TK berhasil disimpan dan diterbitkan!" : "Draf Rapot TK berhasil disimpan."
    };
  } catch (error: any) {
    console.error("saveTKReportAction error:", error);
    return { success: false, error: error.message || "Gagal menyimpan rapot TK." };
  }
}

/**
 * Toggle publish status of a TK report
 */
export async function togglePublishTKReportAction(reportId: string): Promise<{ success: boolean; status?: "draft" | "published"; error?: string; message?: string }> {
  try {
    const authCheck = await verifyTeacherOrAdmin();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    if (!reportId) {
      return { success: false, error: "ID rapot wajib disertakan." };
    }

    const db = getServerDb();
    const reportRef = doc(db, "tk_reports", reportId);
    const snap = await getDoc(reportRef);

    if (!snap.exists()) {
      return { success: false, error: "Dokumen rapot TK tidak ditemukan." };
    }

    const currentStatus = snap.data()?.status || "draft";
    const nextStatus = currentStatus === "published" ? "draft" : "published";
    const now = Date.now();

    await updateDoc(reportRef, {
      status: nextStatus,
      updatedAt: now,
      ...(nextStatus === "published" ? { publishedAt: now } : {})
    });

    return {
      success: true,
      status: nextStatus,
      message: nextStatus === "published" ? "Rapot TK berhasil dipublikasikan ke wali murid!" : "Status rapot dikembalikan ke Draf."
    };
  } catch (error: any) {
    console.error("togglePublishTKReportAction error:", error);
    return { success: false, error: error.message || "Gagal mengubah status rapot." };
  }
}

/**
 * Delete a TK report
 */
export async function deleteTKReportAction(reportId: string): Promise<{ success: boolean; error?: string; message?: string }> {
  try {
    const authCheck = await verifyTeacherOrAdmin();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    if (!reportId) {
      return { success: false, error: "ID rapot tidak boleh kosong." };
    }

    const db = getServerDb();
    await deleteDoc(doc(db, "tk_reports", reportId));

    return { success: true, message: "Rapot TK berhasil dihapus." };
  } catch (error: any) {
    console.error("deleteTKReportAction error:", error);
    return { success: false, error: error.message || "Gagal menghapus rapot." };
  }
}

/**
 * Fetch all TK reports for a class, academic year, and semester
 */
export async function getTKReportsByClassAction(
  className: string,
  academicYear: string,
  semester: number
): Promise<{ success: boolean; data?: TKReport[]; error?: string }> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      return { success: false, error: "Sesi tidak ditemukan." };
    }
    const sessionUser = await verifySessionToken(token);
    if (!sessionUser) {
      return { success: false, error: "Sesi tidak valid." };
    }

    const db = getServerDb();
    const q = query(
      collection(db, "tk_reports"),
      where("className", "==", className),
      where("academicYear", "==", academicYear),
      where("semester", "==", Number(semester))
    );

    const snap = await getDocs(q);
    const reports: TKReport[] = snap.docs
      .map(d => ({ id: d.id, ...(d.data() as TKReport) }))
      .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

    return { success: true, data: reports };
  } catch (error: any) {
    console.error("getTKReportsByClassAction error:", error);
    return { success: false, error: error.message || "Gagal mengambil data rapot TK." };
  }
}

/**
 * Fetch published TK report for student (or for parent)
 */
export async function getTKReportForStudentAction(
  studentId: string,
  academicYear?: string,
  semester?: number
): Promise<{ success: boolean; data?: TKReport[]; error?: string }> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      return { success: false, error: "Sesi tidak ditemukan." };
    }
    const sessionUser = await verifySessionToken(token);
    if (!sessionUser) {
      return { success: false, error: "Sesi tidak valid." };
    }

    // Role check: siswa & wali_murid can only access their own student report
    const isTeacherOrAdmin = sessionUser.role === "guru" || sessionUser.role === "wali_kelas" || sessionUser.role === "admin";
    if (!isTeacherOrAdmin && sessionUser.id !== studentId) {
      // If wali murid, check if user.id or user.studentId matches
      // We will allow access if session user ID is studentId
      return { success: false, error: "Akses ditolak. Anda tidak memiliki izin untuk melihat rapot ini." };
    }

    const db = getServerDb();
    let q = query(
      collection(db, "tk_reports"),
      where("studentId", "==", studentId)
    );

    if (academicYear) {
      q = query(q, where("academicYear", "==", academicYear));
    }
    if (semester) {
      q = query(q, where("semester", "==", Number(semester)));
    }

    const snap = await getDocs(q);
    let reports: TKReport[] = snap.docs.map(d => ({ id: d.id, ...(d.data() as TKReport) }));

    // Non-teachers can only see published reports
    if (!isTeacherOrAdmin) {
      reports = reports.filter(r => r.status === "published");
    }

    // Sort descending by semester / updatedAt
    reports.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    return { success: true, data: reports };
  } catch (error: any) {
    console.error("getTKReportForStudentAction error:", error);
    return { success: false, error: error.message || "Gagal mengambil rapot siswa." };
  }
}
