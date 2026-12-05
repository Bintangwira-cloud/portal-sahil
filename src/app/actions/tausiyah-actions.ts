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
  updateDoc,
  deleteDoc,
  getDoc
} from "firebase/firestore";
import { z } from "zod";
import { getWIBDateString, getWIBWeekInfo, formatIndonesianDate } from "@/lib/utils/date";
import { isSMAUser, evaluateSMALateStatus, MAX_SMA_LATE_TOLERANCE } from "@/lib/utils/sma-discipline";
import { TausiyahAssignment, SMALateDisciplineStatus, TausiyahStatus } from "@/types";

/**
 * Verifikasi otentikasi admin dari server cookie
 */
async function verifyAdminAuth(): Promise<{ success: boolean; error?: string; user?: SessionUser }> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi tidak ditemukan. Silakan login kembali." };
  }

  const sessionUser = await verifySessionToken(token);
  if (!sessionUser || sessionUser.role !== "admin") {
    return { success: false, error: "Akses ditolak. Operasi ini hanya untuk Administrator." };
  }

  return { success: true, user: sessionUser };
}

/**
 * Verifikasi otentikasi user (Siswa atau Wali Murid)
 */
async function verifyStudentAuth(): Promise<{ success: boolean; error?: string; user?: SessionUser }> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi tidak ditemukan. Silakan login kembali." };
  }

  const sessionUser = await verifySessionToken(token);
  if (!sessionUser) {
    return { success: false, error: "Sesi tidak valid." };
  }

  return { success: true, user: sessionUser };
}

// Skema validasi penjadwalan tausiyah
const scheduleTausiyahSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().min(1, "ID santri wajib diisi"),
  studentName: z.string().min(1, "Nama santri wajib diisi"),
  className: z.string().min(1, "Kelas santri wajib diisi"),
  category: z.string().default("SMA"),
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal awal pekan tidak valid"),
  weekEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal akhir pekan tidak valid"),
  weekLabel: z.string().min(1, "Label pekan wajib diisi"),
  lateCount: z.number().int().min(1, "Jumlah keterlambatan minimal 1"),
  lateDates: z.array(z.string()).default([]),
  lateTimes: z.record(z.string(), z.string()).optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal pelaksanaan wajib diisi"),
  scheduledSession: z.string().default("Ba'da Dzuhur"),
  location: z.string().default("Masjid Baitul Muhsinin"),
  topic: z.string().optional().default(""),
  mentorName: z.string().optional().default(""),
  notes: z.string().optional(),
  status: z.enum(["pending", "scheduled", "completed", "cancelled"]).default("scheduled")
});

/**
 * 1. Admin Action: Mengambil data komprehensif keterlambatan santri SMA dan jadwal tausiyah per pekan
 */
export async function getSMADisciplineOverviewAction(weekOffset = 0) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const db = getServerDb();
    const weekInfo = getWIBWeekInfo(weekOffset);

    // Ambil seluruh user dengan role 'siswa'
    const usersSnap = await getDocs(
      query(collection(db, "users"), where("role", "==", "siswa"))
    );

    const smaStudents = usersSnap.docs
      .map((d) => ({ id: d.id, ...d.data() } as any))
      .filter((u) => isSMAUser(u));

    // Ambil data attendance terlambat dalam rentang tanggal pekan tersebut
    // Catatan: filter status terlambat
    const attSnap = await getDocs(
      query(
        collection(db, "attendance"),
        where("date", ">=", weekInfo.startDateStr),
        where("date", "<=", weekInfo.endDateStr)
      )
    );

    // Filter keterlambatan khusus siswa SMA
    const lateRecordsByStudent: Record<string, { dates: string[]; times: Record<string, string> }> = {};
    attSnap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.status === "terlambat" && data.studentId) {
        if (!lateRecordsByStudent[data.studentId]) {
          lateRecordsByStudent[data.studentId] = { dates: [], times: {} };
        }
        if (!lateRecordsByStudent[data.studentId].dates.includes(data.date)) {
          lateRecordsByStudent[data.studentId].dates.push(data.date);
        }
        if (data.time) {
          lateRecordsByStudent[data.studentId].times[data.date] = data.time;
        }
      }
    });

    // Ambil data penugasan tausiyah yang tersimpan di Firestore
    const tausiyahSnap = await getDocs(
      query(
        collection(db, "tausiyah_assignments"),
        where("weekStartDate", "==", weekInfo.startDateStr)
      )
    );

    const assignmentsByStudent: Record<string, TausiyahAssignment> = {};
    tausiyahSnap.docs.forEach((d) => {
      const item = { id: d.id, ...d.data() } as TausiyahAssignment;
      assignmentsByStudent[item.studentId] = item;
    });

    // Susun ringkasan komprehensif
    const allSummaries: SMALateDisciplineStatus[] = smaStudents.map((student) => {
      const lateInfo = lateRecordsByStudent[student.id] || { dates: [], times: {} };
      const lateCount = lateInfo.dates.length;
      const isThresholdExceeded = lateCount > MAX_SMA_LATE_TOLERANCE;
      const assignment = assignmentsByStudent[student.id] || null;
      const reminderDismissed = Boolean(
        assignment && (assignment.reminderDismissed || assignment.status === "completed")
      );
      const evalDetails = evaluateSMALateStatus(lateCount, reminderDismissed);

      return {
        studentId: student.id,
        studentName: student.name || "Santri SMA",
        className: student.className || "SMA",
        phone: student.phone || student.whatsapp || student.noHp || student.nomorWa || student.telepon || "",
        parentPhone: student.parentPhone || student.noHpOrtu || student.parentWhatsapp || student.teleponOrtu || "",
        lateCount,
        maxTolerance: MAX_SMA_LATE_TOLERANCE,
        isThresholdExceeded,
        level: evalDetails.level,
        lateDates: lateInfo.dates.sort(),
        lateTimes: lateInfo.times,
        weekStartDate: weekInfo.startDateStr,
        weekEndDate: weekInfo.endDateStr,
        weekLabel: weekInfo.formattedRange,
        assignment,
        reminderDismissed
      };
    });

    // Kelompokkan santri
    const exceededStudents = allSummaries
      .filter((s) => s.isThresholdExceeded)
      .sort((a, b) => b.lateCount - a.lateCount);

    const warningStudents = allSummaries
      .filter((s) => s.lateCount > 0 && s.lateCount <= MAX_SMA_LATE_TOLERANCE)
      .sort((a, b) => b.lateCount - a.lateCount);

    const safeStudents = allSummaries.filter((s) => s.lateCount === 0);

    const scheduledCount = exceededStudents.filter(
      (s) => !s.reminderDismissed && s.assignment && s.assignment.status === "scheduled"
    ).length;

    const completedCount = exceededStudents.filter(
      (s) => s.reminderDismissed || (s.assignment && s.assignment.status === "completed")
    ).length;

    const pendingScheduleCount = exceededStudents.filter(
      (s) => !s.reminderDismissed && (!s.assignment || s.assignment.status === "pending")
    ).length;

    const activeReminderCount = exceededStudents.filter(
      (s) => !s.reminderDismissed
    ).length;

    return {
      success: true,
      data: {
        weekInfo,
        stats: {
          totalSMA: smaStudents.length,
          exceededCount: exceededStudents.length,
          warningCount: warningStudents.length,
          safeCount: safeStudents.length,
          pendingScheduleCount,
          scheduledCount,
          completedCount,
          activeReminderCount
        },
        exceededStudents,
        warningStudents,
        allSummaries
      }
    };
  } catch (error: any) {
    console.error("Error in getSMADisciplineOverviewAction:", error);
    return { success: false, error: error.message || "Gagal memuat rekap kedisiplinan SMA" };
  }
}

/**
 * 2. Admin Action: Menyimpan atau memperbarui jadwal tugas tausiyah santri
 */
export async function saveTausiyahScheduleAction(rawInput: any) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const validation = scheduleTausiyahSchema.safeParse(rawInput);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || "Input tidak valid";
      return { success: false, error: firstError };
    }

    const data = validation.data;
    const db = getServerDb();

    // Deterministic Document ID untuk mencegah duplikasi penugasan dalam 1 pekan
    const docId = data.id || `${data.studentId}_${data.weekStartDate}`;
    const docRef = doc(db, "tausiyah_assignments", docId);

    const now = Date.now();
    const existingSnap = await getDoc(docRef);

    const payload: TausiyahAssignment = {
      id: docId,
      studentId: data.studentId,
      studentName: data.studentName,
      className: data.className,
      category: data.category || "SMA",
      weekStartDate: data.weekStartDate,
      weekEndDate: data.weekEndDate,
      weekLabel: data.weekLabel,
      lateCount: data.lateCount,
      lateDates: data.lateDates,
      lateTimes: data.lateTimes || {},
      scheduledDate: data.scheduledDate,
      scheduledSession: data.scheduledSession || "Ba'da Dzuhur",
      location: data.location || "Masjid Baitul Muhsinin",
      topic: data.topic || "",
      mentorName: data.mentorName || "",
      notes: data.notes || "",
      status: data.status as TausiyahStatus,
      scheduledBy: auth.user?.name || "Admin Sahil",
      createdAt: existingSnap.exists() ? (existingSnap.data().createdAt || now) : now,
      updatedAt: now
    };

    await setDoc(docRef, payload, { merge: true });

    return {
      success: true,
      message: `Jadwal tausiyah untuk ${data.studentName} berhasil disimpan.`,
      data: payload
    };
  } catch (error: any) {
    console.error("Error in saveTausiyahScheduleAction:", error);
    return { success: false, error: error.message || "Gagal menyimpan jadwal tausiyah" };
  }
}

/**
 * 3. Admin Action: Mengubah status tausiyah (misal ditandai selesai)
 */
export async function updateTausiyahStatusAction(
  assignmentId: string,
  newStatus: TausiyahStatus,
  notes?: string
) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    if (!assignmentId) {
      return { success: false, error: "ID penugasan tidak valid." };
    }

    const db = getServerDb();
    const docRef = doc(db, "tausiyah_assignments", assignmentId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      return { success: false, error: "Data penugasan tausiyah tidak ditemukan." };
    }

    const now = Date.now();
    const updateData: any = {
      status: newStatus,
      updatedAt: now
    };

    if (newStatus === "completed") {
      updateData.completedAt = now;
      updateData.reminderDismissed = true;
      updateData.reminderDismissedAt = now;
      updateData.reminderDismissedBy = auth.user?.name || "Admin Sahil";
    } else {
      updateData.reminderDismissed = false;
      updateData.reminderDismissedAt = null;
      updateData.reminderDismissedBy = null;
    }
    if (notes !== undefined) {
      updateData.notes = notes;
    }

    await updateDoc(docRef, updateData);

    return {
      success: true,
      message: `Status tausiyah berhasil diubah menjadi: ${newStatus}${newStatus === "completed" ? " (Reminder Terlambat Dimatikan)" : ""}`
    };
  } catch (error: any) {
    console.error("Error in updateTausiyahStatusAction:", error);
    return { success: false, error: error.message || "Gagal memperbarui status tausiyah" };
  }
}

// Skema validasi saklar mematikan reminder terlambat
const toggleReminderSchema = z.object({
  studentId: z.string().min(1, "ID santri wajib diisi"),
  studentName: z.string().min(1, "Nama santri wajib diisi"),
  className: z.string().default("SMA"),
  category: z.string().default("SMA"),
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal awal pekan tidak valid"),
  weekEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal akhir pekan tidak valid"),
  weekLabel: z.string().default(""),
  lateCount: z.number().int().default(0),
  lateDates: z.array(z.string()).default([]),
  lateTimes: z.record(z.string(), z.string()).optional(),
  disableReminder: z.boolean(),
  completedDate: z.string().optional(),
  notes: z.string().optional()
});

/**
 * 3b. Admin Action: Mematikan / Mengaktifkan kembali reminder terlambat bagi santri yang sudah maju tausiyah
 */
export async function toggleTausiyahReminderAction(rawInput: any) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const validation = toggleReminderSchema.safeParse(rawInput);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || "Input tidak valid";
      return { success: false, error: firstError };
    }

    const data = validation.data;
    const db = getServerDb();
    const docId = `${data.studentId}_${data.weekStartDate}`;
    const docRef = doc(db, "tausiyah_assignments", docId);
    const existingSnap = await getDoc(docRef);
    const now = Date.now();

    if (data.disableReminder) {
      // Matikan reminder (Tandai santri sudah maju tausiyah)
      const existingData = existingSnap.exists() ? existingSnap.data() : null;
      const scheduledDate = data.completedDate || existingData?.scheduledDate || getWIBDateString();

      const payload: TausiyahAssignment = {
        id: docId,
        studentId: data.studentId,
        studentName: data.studentName,
        className: data.className,
        category: data.category || "SMA",
        weekStartDate: data.weekStartDate,
        weekEndDate: data.weekEndDate,
        weekLabel: data.weekLabel,
        lateCount: data.lateCount,
        lateDates: data.lateDates,
        lateTimes: data.lateTimes || {},
        scheduledDate,
        scheduledSession: existingData?.scheduledSession || "Ba'da Dzuhur",
        location: existingData?.location || "Masjid Baitul Muhsinin",
        topic: existingData?.topic || "",
        mentorName: existingData?.mentorName || "",
        notes: data.notes || existingData?.notes || "Sudah maju tausiyah. Reminder terlambat dinonaktifkan oleh Admin.",
        status: "completed",
        reminderDismissed: true,
        reminderDismissedAt: now,
        reminderDismissedBy: auth.user?.name || "Admin Sahil",
        completedAt: now,
        createdAt: existingSnap.exists() ? (existingData?.createdAt || now) : now,
        updatedAt: now
      };

      await setDoc(docRef, payload, { merge: true });

      return {
        success: true,
        message: `Pengingat terlambat untuk ${data.studentName} berhasil DIMATIKAN. Santri telah ditandai sudah maju tausiyah.`,
        data: payload
      };
    } else {
      // Nyalakan kembali reminder
      if (!existingSnap.exists()) {
        return { success: false, error: "Data penugasan tausiyah tidak ditemukan." };
      }

      await updateDoc(docRef, {
        status: "scheduled",
        reminderDismissed: false,
        reminderDismissedAt: null,
        reminderDismissedBy: null,
        updatedAt: now
      });

      return {
        success: true,
        message: `Pengingat terlambat untuk ${data.studentName} telah DIAKTIFKAN kembali.`
      };
    }
  } catch (error: any) {
    console.error("Error in toggleTausiyahReminderAction:", error);
    return { success: false, error: error.message || "Gagal mengubah status reminder tausiyah" };
  }
}

/**
 * 4. Admin Action: Menghapus jadwal tausiyah
 */
export async function deleteTausiyahAssignmentAction(assignmentId: string) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const db = getServerDb();
    await deleteDoc(doc(db, "tausiyah_assignments", assignmentId));

    return { success: true, message: "Penugasan tausiyah berhasil dihapus." };
  } catch (error: any) {
    console.error("Error in deleteTausiyahAssignmentAction:", error);
    return { success: false, error: error.message || "Gagal menghapus penugasan tausiyah" };
  }
}

/**
 * 5. Siswa Action: Mengambil data status kedisiplinan dan jadwal tausiyah untuk siswa yang sedang login
 */
export async function getStudentSMADisciplineAction() {
  try {
    const auth = await verifyStudentAuth();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const user = auth.user;
    const db = getServerDb();

    // Jika di session token belum ada className/category lengkap, cek dokumen user di Firestore
    let effectiveUser: { id: string; name: string; className?: string; category?: string; role?: string } = {
      id: user.id,
      name: user.name,
      className: user.className,
      category: user.category,
      role: user.role
    };

    if (!isSMAUser(effectiveUser)) {
      const userDoc = await getDoc(doc(db, "users", user.id));
      if (userDoc.exists()) {
        const uData = userDoc.data();
        effectiveUser = {
          id: user.id,
          name: uData.name || user.name,
          className: uData.className || user.className,
          category: uData.category || user.category,
          role: uData.role || user.role
        };
      }
    }

    if (!isSMAUser(effectiveUser)) {
      return { success: true, data: { isSMA: false } };
    }

    const weekInfo = getWIBWeekInfo(0); // Pekan berjalan

    // Gunakan single-field query (where studentId == user.id) agar bebas dari error Composite Index Firestore
    const attSnap = await getDocs(
      query(collection(db, "attendance"), where("studentId", "==", user.id))
    );

    const lateDates: string[] = [];
    const lateTimes: Record<string, string> = {};

    attSnap.docs.forEach((d) => {
      const data = d.data();
      if (
        data.status === "terlambat" &&
        data.date &&
        data.date >= weekInfo.startDateStr &&
        data.date <= weekInfo.endDateStr
      ) {
        if (!lateDates.includes(data.date)) lateDates.push(data.date);
        if (data.time) lateTimes[data.date] = data.time;
      }
    });

    // Ambil seluruh penugasan tausiyah milik siswa ini (single-field query)
    const tausiyahSnap = await getDocs(
      query(collection(db, "tausiyah_assignments"), where("studentId", "==", user.id))
    );

    const allStudentAssignments = tausiyahSnap.docs
      .map((d) => ({ id: d.id, ...d.data() } as TausiyahAssignment))
      .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));

    // Prioritas 1: Penugasan yang berstatus "scheduled" atau "pending" (baik dari pekan ini maupun pekan sebelumnya yang belum ditunaikan)
    let assignment: TausiyahAssignment | null =
      allStudentAssignments.find((a) => a.status === "scheduled" || a.status === "pending") || null;

    // Prioritas 2: Jika tidak ada yang sedang terjadwal/pending, cek apakah ada penugasan pekan ini yang sudah "completed"
    if (!assignment) {
      assignment =
        allStudentAssignments.find((a) => a.weekStartDate === weekInfo.startDateStr) || null;
    }

    const reminderDismissed = Boolean(
      assignment && (assignment.reminderDismissed || assignment.status === "completed")
    );

    const hasActiveAssignment = Boolean(
      !reminderDismissed && assignment && (assignment.status === "scheduled" || assignment.status === "pending")
    );

    // Jika ada jadwal aktif dari pekan sebelumnya, gunakan jumlah keterlambatan dari penugasan tersebut bila pekan ini masih < 3
    const effectiveLateCount =
      lateDates.length > MAX_SMA_LATE_TOLERANCE
        ? lateDates.length
        : hasActiveAssignment
        ? Math.max(lateDates.length, assignment?.lateCount || MAX_SMA_LATE_TOLERANCE + 1)
        : lateDates.length;

    const effectiveLateDates =
      lateDates.length > 0
        ? lateDates.sort()
        : hasActiveAssignment && Array.isArray(assignment?.lateDates)
        ? [...assignment!.lateDates].sort()
        : [];

    const effectiveLateTimes =
      Object.keys(lateTimes).length > 0
        ? lateTimes
        : hasActiveAssignment && assignment?.lateTimes
        ? assignment.lateTimes
        : {};

    const isThresholdExceeded = !reminderDismissed && (effectiveLateCount > MAX_SMA_LATE_TOLERANCE || hasActiveAssignment);
    const evalDetails = evaluateSMALateStatus(effectiveLateCount, reminderDismissed);

    const statusData: SMALateDisciplineStatus = {
      studentId: effectiveUser.id,
      studentName: effectiveUser.name,
      className: effectiveUser.className || "SMA",
      lateCount: effectiveLateCount,
      maxTolerance: MAX_SMA_LATE_TOLERANCE,
      isThresholdExceeded,
      level: evalDetails.level,
      lateDates: effectiveLateDates,
      lateTimes: effectiveLateTimes,
      weekStartDate:
        assignment?.weekStartDate
          ? assignment.weekStartDate
          : weekInfo.startDateStr,
      weekEndDate:
        assignment?.weekEndDate
          ? assignment.weekEndDate
          : weekInfo.endDateStr,
      weekLabel:
        assignment?.weekLabel
          ? assignment.weekLabel
          : weekInfo.formattedRange,
      assignment,
      reminderDismissed
    };

    return {
      success: true,
      data: {
        isSMA: true,
        status: statusData,
        details: evalDetails
      }
    };
  } catch (error: any) {
    console.error("Error in getStudentSMADisciplineAction:", error);
    return { success: false, error: error.message || "Gagal memuat data kedisiplinan siswa" };
  }
}
