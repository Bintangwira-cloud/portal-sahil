"use server";

import { cookies } from "next/headers";
import { getServerDb } from "@/lib/server/db";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { z } from "zod";
import { normalizeClassName } from "@/lib/constants";

const tahsinaRecordSchema = z.object({
  studentId: z.string().min(1),
  studentName: z.string().min(1),
  readingMaterial: z.string().max(160).optional(),
  pagesRead: z.string().max(60).optional(),
  scoreGrade: z.string().max(40).optional(),
  note: z.string().max(240).optional(),
});

const saveTahsinaProgressSchema = z.object({
  className: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  records: z.array(tahsinaRecordSchema),
});

const fetchTahsinaProgressSchema = z.object({
  className: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

async function verifyTahsinaTeacherOrAdmin(): Promise<{
  success: boolean;
  error?: string;
  user?: SessionUser;
}> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi tidak ditemukan. Silakan login kembali." };
  }

  const user = await verifySessionToken(token);
  if (!user) {
    return { success: false, error: "Sesi tidak valid. Silakan login kembali." };
  }

  if (user.role === "admin" || user.role === "pengajar_tahsina") {
    return { success: true, user };
  }

  const isTeacher = user.role === "guru" || user.role === "wali_kelas";
  const isTahsina =
    user.category === "Tahsina" ||
    (user.waliKelasFor || "").toLowerCase().includes("tahsina");

  if (!isTeacher || !isTahsina) {
    return {
      success: false,
      error: "Akses ditolak. Fitur ini khusus Pengajar Tahsina atau Admin.",
    };
  }

  return { success: true, user };
}

export interface TahsinaProgressRecord {
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  readingMaterial: string;
  pagesRead: string;
  scoreGrade: string;
  note: string;
  teacherName: string;
}

export async function fetchTahsinaProgressAction(
  input: z.infer<typeof fetchTahsinaProgressSchema>
): Promise<{
  success: boolean;
  data?: Record<string, TahsinaProgressRecord>;
  error?: string;
}> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      return { success: false, error: "Sesi tidak ditemukan." };
    }
    const user = await verifySessionToken(token);
    if (!user || !["admin", "guru", "wali_kelas", "pengajar_tahsina"].includes(user.role)) {
      return { success: false, error: "Akses ditolak." };
    }

    const parsed = fetchTahsinaProgressSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Parameter tidak valid." };
    }

    const db = getServerDb();
    const normClass = normalizeClassName(parsed.data.className);
    const snap = await getDocs(
      query(
        collection(db, "tahsina_progress"),
        where("className", "==", normClass),
        where("date", "==", parsed.data.date)
      )
    );

    const map: Record<string, TahsinaProgressRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      if (data.studentId) {
        map[data.studentId] = {
          studentId: data.studentId,
          studentName: data.studentName || "",
          className: data.className || normClass,
          date: data.date || parsed.data.date,
          readingMaterial: data.readingMaterial || "",
          pagesRead: data.pagesRead || "",
          scoreGrade: data.scoreGrade || "",
          note: data.note || "",
          teacherName: data.teacherName || "",
        };
      }
    });

    return { success: true, data: map };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memuat capaian tahsin.",
    };
  }
}

export async function saveTahsinaProgressAction(
  input: z.infer<typeof saveTahsinaProgressSchema>
): Promise<{ success: boolean; savedCount?: number; error?: string }> {
  try {
    const auth = await verifyTahsinaTeacherOrAdmin();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const parsed = saveTahsinaProgressSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data capaian tahsin tidak valid.",
      };
    }

    const db = getServerDb();
    const normClass = normalizeClassName(parsed.data.className);
    const { date, records } = parsed.data;

    let savedCount = 0;
    for (const rec of records) {
      const hasContent =
        Boolean(rec.readingMaterial?.trim()) ||
        Boolean(rec.pagesRead?.trim()) ||
        Boolean(rec.scoreGrade?.trim()) ||
        Boolean(rec.note?.trim());

      if (!hasContent) continue;

      const docId = `${rec.studentId}_${date}`;
      await setDoc(
        doc(db, "tahsina_progress", docId),
        {
          studentId: rec.studentId,
          studentName: rec.studentName,
          className: normClass,
          category: "Tahsina",
          date,
          readingMaterial: rec.readingMaterial?.trim() || "",
          pagesRead: rec.pagesRead?.trim() || "",
          scoreGrade: rec.scoreGrade?.trim() || "",
          note: rec.note?.trim() || "",
          teacherId: auth.user.id,
          teacherName: auth.user.name,
          updatedAt: Date.now(),
          updatedAtTimestamp: serverTimestamp(),
        },
        { merge: true }
      );
      savedCount++;
    }

    return { success: true, savedCount };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan capaian tahsin.",
    };
  }
}
