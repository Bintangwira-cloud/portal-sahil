"use server";

import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  limit,
} from "firebase/firestore";
import {
  sdReportOverrideSchema,
  diniyahReportOverrideSchema,
  saveDiniyahPrintMetaSchema,
  saveSDPrintMetaSchema,
  rapotKopSettingsSchema,
  bulkStudentNomorIndukSchema,
  studentPrintIdentitySchema,
} from "@/lib/validations/rapot";
import { SDReportOverride, DiniyahReportOverride, RapotKopSettings, SDPredicateScale } from "@/types";
import { buildSDReportDocId, normalizeSDPredicateScale } from "@/lib/utils/rapot";
import { z } from "zod";
import { normalizeRapotKopSettings } from "@/lib/utils/rapot-kop";

const STAFF_ROLES = new Set(["admin", "guru", "wali_kelas"]);

const getErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

async function verifySession(): Promise<{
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

  return { success: true, user: sessionUser };
}

async function verifyStaff(): Promise<{
  success: boolean;
  error?: string;
  user?: SessionUser;
}> {
  const auth = await verifySession();
  if (!auth.success || !auth.user) return auth;

  if (!STAFF_ROLES.has(auth.user.role)) {
    return {
      success: false,
      error: "Akses ditolak. Perubahan nilai rapot hanya dapat dilakukan oleh Admin, Guru, atau Wali Kelas.",
    };
  }
  return auth;
}

// ============================================================================
// SD REPORT OVERRIDES (sd_reports collection)
// ============================================================================

export async function getSDReportsByPeriodAction(
  academicYear: string,
  semester: 1 | 2
): Promise<{ success: boolean; data?: SDReportOverride[]; error?: string }> {
  try {
    const auth = await verifyStaff();
    if (!auth.success) return { success: false, error: auth.error };

    const db = getServerDb();
    const q = query(
      collection(db, "sd_reports"),
      where("academicYear", "==", academicYear),
      where("semester", "==", Number(semester)),
      limit(200)
    );
    const snap = await getDocs(q);
    const data = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SDReportOverride, "id">),
    }));

    return { success: true, data };
  } catch (err: unknown) {
    console.error("getSDReportsByPeriodAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal memuat data edit rapot SD.") };
  }
}

export async function saveSDReportOverrideAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: SDReportOverride;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    const parsed = sdReportOverrideSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Format data rapot SD tidak valid.",
      };
    }

    const input = parsed.data;
    const db = getServerDb();
    const docId = buildSDReportDocId(input.studentId, input.academicYear, input.semester);
    const ref = doc(db, "sd_reports", docId);
    const existing = await getDoc(ref);
    const now = Date.now();

    const payload: SDReportOverride = {
      id: docId,
      studentId: input.studentId,
      studentName: input.studentName,
      className: input.className,
      academicYear: input.academicYear,
      semester: input.semester,
      grades: input.grades,
      ...(input.habituationRows ? { habituationRows: input.habituationRows } : {}),
      ...(input.attendanceOverride ? { attendanceOverride: input.attendanceOverride } : {}),
      ...(input.printMeta ? { printMeta: input.printMeta } : {}),
      createdAt: existing.exists() ? (existing.data()?.createdAt || now) : now,
      updatedAt: now,
      updatedBy: auth.user.id,
      updatedByName: auth.user.name,
    };

    await setDoc(ref, payload);
    revalidateTag("rapot-dataset");

    return {
      success: true,
      data: payload,
      message: `Perubahan nilai rapot SD untuk ${input.studentName} berhasil disimpan.`,
    };
  } catch (err: unknown) {
    console.error("saveSDReportOverrideAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal menyimpan perubahan rapot SD.") };
  }
}

export async function resetSDReportOverrideAction(
  studentId: string,
  academicYear: string,
  semester: 1 | 2
): Promise<{ success: boolean; error?: string; message?: string }> {
  try {
    const auth = await verifyStaff();
    if (!auth.success) return { success: false, error: auth.error };

    if (!studentId || !academicYear) {
      return { success: false, error: "ID siswa dan tahun ajaran wajib disertakan." };
    }

    const db = getServerDb();
    const docId = buildSDReportDocId(studentId, academicYear, semester);
    await deleteDoc(doc(db, "sd_reports", docId));
    revalidateTag("rapot-dataset");

    return {
      success: true,
      message: "Nilai rapot dikembalikan ke perhitungan otomatis sistem.",
    };
  } catch (err: unknown) {
    console.error("resetSDReportOverrideAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal mereset nilai rapot SD.") };
  }
}

// ============================================================================
// DINIYYAH REPORT OVERRIDES (diniyah_reports collection)
// ============================================================================

export async function getDiniyahReportsAction(): Promise<{
  success: boolean;
  data?: DiniyahReportOverride[];
  error?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success) return { success: false, error: auth.error };

    const db = getServerDb();
    const snap = await getDocs(query(collection(db, "diniyah_reports"), limit(300)));
    const data = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DiniyahReportOverride, "id">),
    }));

    return { success: true, data };
  } catch (err: unknown) {
    console.error("getDiniyahReportsAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal memuat data edit rapot Diniyyah.") };
  }
}

export async function saveDiniyahReportOverrideAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: DiniyahReportOverride;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    const parsed = diniyahReportOverrideSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Format data rapot Diniyyah tidak valid.",
      };
    }

    const input = parsed.data;
    const db = getServerDb();
    const docId = input.studentId;
    const ref = doc(db, "diniyah_reports", docId);
    const existing = await getDoc(ref);
    const now = Date.now();

    const payload: DiniyahReportOverride = {
      id: docId,
      studentId: input.studentId,
      studentName: input.studentName,
      className: input.className,
      grades: input.grades,
      ...(input.hiddenSubjectKeys ? { hiddenSubjectKeys: input.hiddenSubjectKeys } : {}),
      ...(input.attendanceOverride ? { attendanceOverride: input.attendanceOverride } : {}),
      ...(input.tahfidzQuranRows ? { tahfidzQuranRows: input.tahfidzQuranRows } : {}),
      ...(input.tahfidzMutunRows ? { tahfidzMutunRows: input.tahfidzMutunRows } : {}),
      ...(input.printMeta ? { printMeta: input.printMeta } : {}),
      createdAt: existing.exists() ? (existing.data()?.createdAt || now) : now,
      updatedAt: now,
      updatedBy: auth.user.id,
      updatedByName: auth.user.name,
    };

    await setDoc(ref, payload);
    revalidateTag("rapot-dataset");

    return {
      success: true,
      data: payload,
      message: `Perubahan nilai rapot Diniyyah untuk ${input.studentName} berhasil disimpan.`,
    };
  } catch (err: unknown) {
    console.error("saveDiniyahReportOverrideAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal menyimpan perubahan rapot Diniyyah.") };
  }
}

export async function resetDiniyahReportOverrideAction(
  studentId: string
): Promise<{ success: boolean; error?: string; message?: string }> {
  try {
    const auth = await verifyStaff();
    if (!auth.success) return { success: false, error: auth.error };

    if (!studentId) {
      return { success: false, error: "ID santri wajib disertakan." };
    }

    const db = getServerDb();
    await deleteDoc(doc(db, "diniyah_reports", studentId));
    revalidateTag("rapot-dataset");

    return {
      success: true,
      message: "Nilai rapot dikembalikan ke perhitungan otomatis sistem.",
    };
  } catch (err: unknown) {
    console.error("resetDiniyahReportOverrideAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal mereset nilai rapot Diniyyah.") };
  }
}

export async function saveDiniyahPrintMetaAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: DiniyahReportOverride;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    const parsed = saveDiniyahPrintMetaSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Format pengaturan cetak rapot tidak valid.",
      };
    }

    const input = parsed.data;
    const db = getServerDb();
    const ref = doc(db, "diniyah_reports", input.studentId);
    const existing = await getDoc(ref);
    const now = Date.now();
    const prevData = existing.exists() ? (existing.data() as Partial<DiniyahReportOverride>) : null;

    const payload: DiniyahReportOverride = {
      id: input.studentId,
      studentId: input.studentId,
      studentName: prevData?.studentName || input.studentName,
      className: prevData?.className || input.className,
      grades:
        prevData && Array.isArray(prevData.grades)
          ? prevData.grades
          : (input.fallbackGrades || []).map((g) => ({
              ...g,
              isManualScore: typeof g.isManualScore === "boolean" ? g.isManualScore : false,
            })),
      ...(prevData?.hiddenSubjectKeys ? { hiddenSubjectKeys: prevData.hiddenSubjectKeys } : {}),
      ...(prevData?.attendanceOverride ? { attendanceOverride: prevData.attendanceOverride } : {}),
      ...(prevData?.tahfidzQuranRows ? { tahfidzQuranRows: prevData.tahfidzQuranRows } : {}),
      ...(prevData?.tahfidzMutunRows ? { tahfidzMutunRows: prevData.tahfidzMutunRows } : {}),
      printMeta: input.printMeta,
      createdAt: prevData?.createdAt || now,
      updatedAt: now,
      updatedBy: auth.user.id,
      updatedByName: auth.user.name,
    };

    await setDoc(ref, payload);
    revalidateTag("rapot-dataset");

    return {
      success: true,
      data: payload,
      message: `Pengaturan cetak rapot ${input.studentName} berhasil disimpan ke database.`,
    };
  } catch (err: unknown) {
    console.error("saveDiniyahPrintMetaAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan pengaturan cetak rapot."),
    };
  }
}

export async function saveSDPrintMetaAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: SDReportOverride;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifyStaff();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    const parsed = saveSDPrintMetaSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Format pengaturan cetak rapot SD tidak valid.",
      };
    }

    const input = parsed.data;
    const db = getServerDb();
    const docId = buildSDReportDocId(input.studentId, input.academicYear, input.semester);
    const ref = doc(db, "sd_reports", docId);
    const existing = await getDoc(ref);
    const now = Date.now();
    const prevData = existing.exists() ? (existing.data() as Partial<SDReportOverride>) : null;

    const payload: SDReportOverride = {
      id: docId,
      studentId: input.studentId,
      studentName: prevData?.studentName || input.studentName,
      className: prevData?.className || input.className,
      academicYear: input.academicYear,
      semester: input.semester,
      grades:
        prevData && Array.isArray(prevData.grades)
          ? prevData.grades
          : input.fallbackGrades || [],
      ...(prevData?.habituationRows ? { habituationRows: prevData.habituationRows } : {}),
      ...(prevData?.attendanceOverride ? { attendanceOverride: prevData.attendanceOverride } : {}),
      printMeta: input.printMeta,
      createdAt: prevData?.createdAt || now,
      updatedAt: now,
      updatedBy: auth.user.id,
      updatedByName: auth.user.name,
    };

    await setDoc(ref, payload);
    revalidateTag("rapot-dataset");

    return {
      success: true,
      data: payload,
      message: `Pengaturan cetak rapot SD ${input.studentName} berhasil disimpan ke database.`,
    };
  } catch (err: unknown) {
    console.error("saveSDPrintMetaAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan pengaturan cetak rapot SD."),
    };
  }
}

// ============================================================================
// STUDENT / WALI MURID READ ACTION (Own report only)
// ============================================================================

export async function getStudentManualReportAction(
  studentId: string,
  level: "SD" | "DINIYAH"
): Promise<{
  success: boolean;
  sdReports?: SDReportOverride[];
  diniyahReport?: DiniyahReportOverride | null;
  error?: string;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    const isStaff = STAFF_ROLES.has(auth.user.role);
    if (!isStaff && auth.user.id !== studentId) {
      return { success: false, error: "Akses ditolak." };
    }

    const db = getServerDb();
    if (level === "SD") {
      const snap = await getDocs(
        query(collection(db, "sd_reports"), where("studentId", "==", studentId), limit(20))
      );
      const sdReports = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SDReportOverride, "id">) }))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return { success: true, sdReports };
    }

    const snap = await getDoc(doc(db, "diniyah_reports", studentId));
    return {
      success: true,
      diniyahReport: snap.exists()
        ? { id: snap.id, ...(snap.data() as Omit<DiniyahReportOverride, "id">) }
        : null,
    };
  } catch (err: unknown) {
    console.error("getStudentManualReportAction error:", err);
    return { success: false, error: getErrorMessage(err, "Gagal memuat data rapot siswa.") };
  }
}

// ============================================================================
// RAPOT KOP & IDENTITAS SEKOLAH SETTINGS (settings/rapot_kop)
// ============================================================================

export async function getRapotKopSettingsAction(): Promise<{
  success: boolean;
  data?: RapotKopSettings;
  error?: string;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success) {
      return { success: true, data: normalizeRapotKopSettings(null) };
    }

    const db = getServerDb();
    const snap = await getDoc(doc(db, "settings", "rapot_kop"));
    if (!snap.exists()) {
      return { success: true, data: normalizeRapotKopSettings(null) };
    }

    const raw = snap.data() as Partial<RapotKopSettings>;
    return {
      success: true,
      data: {
        ...normalizeRapotKopSettings(raw),
        updatedAt: raw.updatedAt,
        updatedBy: raw.updatedBy,
        updatedByName: raw.updatedByName,
      },
    };
  } catch (err: unknown) {
    console.error("getRapotKopSettingsAction error:", err);
    return { success: true, data: normalizeRapotKopSettings(null) };
  }
}

export async function saveRapotKopSettingsAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: RapotKopSettings;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    if (auth.user.role !== "admin") {
      return {
        success: false,
        error: "Akses ditolak. Hanya Admin yang dapat mengubah kop dan identitas sekolah pada rapot.",
      };
    }

    const parsed = rapotKopSettingsSchema.safeParse(rawInput);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Data kop sekolah tidak valid.";
      return { success: false, error: msg };
    }

    const now = Date.now();
    const payload: RapotKopSettings = {
      ...parsed.data,
      updatedAt: now,
      updatedBy: auth.user.id,
      updatedByName: auth.user.name || "Admin",
    };

    const db = getServerDb();
    await setDoc(doc(db, "settings", "rapot_kop"), payload);

    return {
      success: true,
      data: payload,
      message: "Kop surat dan identitas sekolah pada rapot berhasil diperbarui.",
    };
  } catch (err: unknown) {
    console.error("saveRapotKopSettingsAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan pengaturan kop rapot."),
    };
  }
}

export async function bulkSaveStudentNomorIndukAction(rawInput: unknown): Promise<{
  success: boolean;
  updatedCount?: number;
  entries?: Array<{ studentId: string; nomorInduk: string }>;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    if (auth.user.role !== "admin") {
      return {
        success: false,
        error: "Akses ditolak. Hanya Admin yang dapat mengubah Nomor Induk siswa.",
      };
    }

    const parsed = bulkStudentNomorIndukSchema.safeParse(rawInput);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Data Nomor Induk tidak valid.";
      return { success: false, error: msg };
    }

    const db = getServerDb();
    const batch = writeBatch(db);
    const now = Date.now();

    for (const item of parsed.data.entries) {
      const ref = doc(db, "users", item.studentId);
      batch.update(ref, {
        nomorInduk: item.nomorInduk.trim(),
        nomorIndukUpdatedAt: now,
        nomorIndukUpdatedBy: auth.user.id,
      });
    }

    await batch.commit();
    revalidateTag("rapot-dataset");

    return {
      success: true,
      updatedCount: parsed.data.entries.length,
      entries: parsed.data.entries,
      message: `Nomor Induk untuk ${parsed.data.entries.length} santri berhasil disimpan.`,
    };
  } catch (err: unknown) {
    console.error("bulkSaveStudentNomorIndukAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan Nomor Induk siswa."),
    };
  }
}

export async function updateStudentPrintIdentityAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: { studentId: string; name: string; nomorInduk: string; address: string };
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    if (!STAFF_ROLES.has(auth.user.role)) {
      return {
        success: false,
        error: "Akses ditolak. Hanya Admin dan Guru/Wali Kelas yang dapat mengubah identitas santri.",
      };
    }

    const parsed = studentPrintIdentitySchema.safeParse(rawInput);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Data identitas santri tidak valid.";
      return { success: false, error: msg };
    }

    const { studentId, name, nomorInduk, address } = parsed.data;
    const db = getServerDb();
    await setDoc(
      doc(db, "users", studentId),
      {
        name,
        nomorInduk,
        address,
        identityUpdatedAt: Date.now(),
        identityUpdatedBy: auth.user.id,
      },
      { merge: true }
    );
    revalidateTag("rapot-dataset");

    return {
      success: true,
      data: { studentId, name, nomorInduk, address },
      message: "Identitas santri pada rapot berhasil disimpan.",
    };
  } catch (err: unknown) {
    console.error("updateStudentPrintIdentityAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan identitas santri."),
    };
  }
}

// ============================================================================
// SD PREDICATE SCALE SETTINGS (settings/sd_predicate_scale)
// ============================================================================

const sdPredicateScaleSchema = z
  .object({
    mumtazMurtafiMin: z.number().int().min(1).max(100),
    mumtazMin: z.number().int().min(1).max(99),
    jayyidJiddanMin: z.number().int().min(1).max(98),
    jayyidMin: z.number().int().min(1).max(97),
    maqbulMin: z.number().int().min(1).max(96),
  })
  .refine(
    (d) =>
      d.mumtazMurtafiMin > d.mumtazMin &&
      d.mumtazMin > d.jayyidJiddanMin &&
      d.jayyidJiddanMin > d.jayyidMin &&
      d.jayyidMin > d.maqbulMin,
    {
      message:
        "Batas minimal nilai harus berurutan menurun: Mumtaz Murtafi' > Mumtaz > Jayyid Jiddan > Jayyid > Maqbul.",
    }
  );

export async function getSDPredicateScaleAction(): Promise<{
  success: boolean;
  data?: SDPredicateScale;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success) {
      return { success: true, data: normalizeSDPredicateScale(null) };
    }
    const db = getServerDb();
    const snap = await getDoc(doc(db, "settings", "sd_predicate_scale"));
    if (!snap.exists()) {
      return { success: true, data: normalizeSDPredicateScale(null) };
    }
    const raw = snap.data() as Partial<SDPredicateScale>;
    return { success: true, data: normalizeSDPredicateScale(raw) };
  } catch (err: unknown) {
    console.error("getSDPredicateScaleAction error:", err);
    return { success: true, data: normalizeSDPredicateScale(null) };
  }
}

export async function saveSDPredicateScaleAction(rawInput: unknown): Promise<{
  success: boolean;
  data?: SDPredicateScale;
  error?: string;
  message?: string;
}> {
  try {
    const auth = await verifySession();
    if (!auth.success || !auth.user) return { success: false, error: auth.error };

    if (auth.user.role !== "admin") {
      return {
        success: false,
        error: "Akses ditolak. Hanya Admin yang dapat mengubah acuan rentang predikat nilai SD.",
      };
    }

    const parsed = sdPredicateScaleSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Format acuan predikat nilai tidak valid.",
      };
    }

    const payload: SDPredicateScale = {
      ...parsed.data,
      updatedAt: Date.now(),
      updatedBy: auth.user.id,
      updatedByName: auth.user.name || "Admin",
    };

    const db = getServerDb();
    await setDoc(doc(db, "settings", "sd_predicate_scale"), payload);

    return {
      success: true,
      data: payload,
      message: "Acuan rentang predikat nilai SD berhasil diperbarui.",
    };
  } catch (err: unknown) {
    console.error("saveSDPredicateScaleAction error:", err);
    return {
      success: false,
      error: getErrorMessage(err, "Gagal menyimpan acuan predikat nilai."),
    };
  }
}
