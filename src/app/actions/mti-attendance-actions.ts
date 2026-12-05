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
  getDoc,
  writeBatch,
  limit,
} from "firebase/firestore";
import { z } from "zod";
import { getWIBDateString, getWIBDayName, getWIBTimeHourMinute } from "@/lib/utils/date";
import {
  normalizeClassName,
  getEquivalentClasses,
  isTeacherAssignedToSlot,
  getScheduleSlots,
} from "@/lib/constants";
import {
  isMtiOrMarwahClass,
  resolveMtiAttendanceRecord,
  OfflineAttendanceStatus,
  SelfAttendanceStatus,
  TriangulationCode,
} from "@/lib/utils/mti-attendance";

// =============================================================================
// SCHEMAS & TYPES
// =============================================================================

const fetchMtiSchema = z.object({
  className: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const saveMtiSchema = z.object({
  className: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  subject: z.string().optional(),
  viaJournal: z.boolean().optional(),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        studentName: z.string().min(1),
        offlineStatus: z.enum(["hadir_kelas", "izin", "sakit", "alpa"]),
        note: z.string().optional(),
      })
    )
    .min(1, "Minimal 1 data kehadiran santri harus dipilih."),
});

export interface MtiTriangulatedStudent {
  id: string;
  name: string;
  username: string;
  className: string;
  category: string;
  attendanceDocId?: string;
  // Layer 1: Diabsen Guru di Kelas
  offlineStatus: OfflineAttendanceStatus;
  offlineMarkedBy?: string;
  offlineTime?: string;
  offlineNote?: string;
  offlineSubject?: string;
  // Layer 2: Absensi Mandiri / Simak Rekaman oleh Siswa
  selfStatus: SelfAttendanceStatus;
  selfTime?: string;
  selfNote?: string;
  // Unified & Triangulasi
  status: string;
  triangulation: TriangulationCode;
}

export interface ScheduledMtiSlotSummary {
  className: string;
  subject: string;
  time: string;
  slotName: string;
}

// =============================================================================
// AUTH & SCHEDULE PERMISSION HELPERS
// =============================================================================

async function verifyTeacherSession(): Promise<{ success: boolean; error?: string; user?: SessionUser }> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi tidak ditemukan. Silakan login kembali." };
  }
  const sessionUser = await verifySessionToken(token);
  if (!sessionUser || !["admin", "guru", "wali_kelas"].includes(sessionUser.role)) {
    return { success: false, error: "Akses ditolak. Fitur ini khusus untuk Asatidzah & Admin." };
  }
  return { success: true, user: sessionUser };
}

/**
 * Memeriksa jadwal mengajar guru pada tanggal tertentu (berdasarkan hari WIB)
 * dan mengembalikan daftar kelas MTI yang diajar oleh guru tersebut pada hari itu.
 */
async function checkTeacherMtiScheduleForDate(
  db: ReturnType<typeof getServerDb>,
  user: SessionUser,
  dateStr: string,
  targetClassName: string
): Promise<{
  canEdit: boolean;
  isScheduledForTargetClass: boolean;
  targetSubjects: string[];
  myMtiClassesOnDate: ScheduledMtiSlotSummary[];
}> {
  const dayName = getWIBDayName(dateStr);
  const normTargetClass = normalizeClassName(targetClassName);
  const targetEquivalents = new Set(getEquivalentClasses(normTargetClass));

  const schedSnap = await getDocs(query(collection(db, "schedules"), where("hari", "==", dayName), limit(60)));

  const myMtiClassesOnDate: ScheduledMtiSlotSummary[] = [];
  const targetSubjects: string[] = [];
  let isScheduledForTargetClass = false;

  schedSnap.forEach((d) => {
    const sData = d.data();
    const rawCls = sData.className || sData.angkatan || sData.kelas || "";
    const canonCls = normalizeClassName(rawCls);
    if (!isMtiOrMarwahClass(canonCls, sData.category)) return;

    const isTargetDoc = targetEquivalents.has(canonCls) || targetEquivalents.has(rawCls);

    if (sData.slots && typeof sData.slots === "object" && !Array.isArray(sData.slots)) {
      const slotDefsMap = new Map<string, { time: string; name: string }>();
      if (Array.isArray(sData.slotDefs)) {
        sData.slotDefs.forEach((sd: any) => {
          if (sd.id) slotDefsMap.set(sd.id, { time: sd.time || "", name: sd.name || "" });
        });
      }

      Object.entries(sData.slots).forEach(([slotId, slotVal]: [string, any]) => {
        if (!slotVal || typeof slotVal !== "object") return;
        const subject = (slotVal.subject || slotVal.mapel || "").trim();
        if (!subject || subject === "-" || subject.toLowerCase() === "kosong") return;

        const assigned = isTeacherAssignedToSlot(
          slotVal.teacher || slotVal.guru,
          user,
          slotVal.substituteTeacher,
          slotVal.teacherId
        );

        if (assigned) {
          const def = slotDefsMap.get(slotId) || getScheduleSlots(dayName, canonCls).find((s) => s.id === slotId);
          myMtiClassesOnDate.push({
            className: canonCls,
            subject,
            time: def?.time || slotVal.time || "Sesi MTI",
            slotName: def?.name || slotId,
          });
          if (isTargetDoc) {
            isScheduledForTargetClass = true;
            if (!targetSubjects.includes(subject)) targetSubjects.push(subject);
          }
        }
      });
    } else if (sData.mapel || sData.subject) {
      const assigned = isTeacherAssignedToSlot(
        sData.guru || sData.teacherName,
        user,
        sData.substituteTeacher,
        sData.teacherId
      );
      if (assigned) {
        const subject = (sData.mapel || sData.subject || "KBM MTI").trim();
        myMtiClassesOnDate.push({
          className: canonCls,
          subject,
          time: sData.waktu || sData.jam || "Sesi MTI",
          slotName: sData.jam || "Sesi MTI",
        });
        if (isTargetDoc) {
          isScheduledForTargetClass = true;
          if (!targetSubjects.includes(subject)) targetSubjects.push(subject);
        }
      }
    }
  });

  // Fallback check: apakah user adalah Wali Kelas dari kelas ini atau Admin?
  const isAdmin = user.role === "admin";
  const normWaliFor = normalizeClassName(user.waliKelasFor || "").toLowerCase();
  const isWaliOfClass = Boolean(
    (user.isWaliKelas || user.role === "wali_kelas") &&
      normWaliFor &&
      normWaliFor === normTargetClass.toLowerCase()
  );

  // Cek juga apakah guru terdaftar sebagai guru badal/pengganti di teacher_leave_requests pada tanggal ini
  let isSubstituteToday = false;
  if (!isAdmin && !isScheduledForTargetClass && !isWaliOfClass) {
    try {
      const leaveSnap = await getDocs(query(collection(db, "teacher_leave_requests"), limit(60)));
      leaveSnap.forEach((lDoc) => {
        const ld = lDoc.data();
        const sDate = ld.startDate || "";
        const eDate = ld.endDate || sDate;
        if (dateStr >= sDate && dateStr <= eDate && ld.status !== "ditolak" && ld.substituteTeacher) {
          if (isTeacherAssignedToSlot(ld.substituteTeacher, user)) {
            isSubstituteToday = true;
          }
        }
      });
    } catch {
      // Non-fatal
    }
  }

  return {
    canEdit: isAdmin || isWaliOfClass || isScheduledForTargetClass || isSubstituteToday,
    isScheduledForTargetClass,
    targetSubjects,
    myMtiClassesOnDate,
  };
}

// =============================================================================
// 1. FETCH MTI CLASS ATTENDANCE WITH TRIANGULATION
// =============================================================================

export async function fetchMtiClassAttendanceAction(input: z.infer<typeof fetchMtiSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: {
    className: string;
    date: string;
    canEdit: boolean;
    isScheduledForTargetClass: boolean;
    targetSubjects: string[];
    myMtiClassesOnDate: ScheduledMtiSlotSummary[];
    students: MtiTriangulatedStudent[];
  };
}> {
  try {
    const auth = await verifyTeacherSession();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const parsed = fetchMtiSchema.parse(input);
    const db = getServerDb();
    const normClass = normalizeClassName(parsed.className);
    const equivalents = getEquivalentClasses(normClass);

    const [permInfo, snapStudents, snapAtt, snapLeaves] = await Promise.all([
      checkTeacherMtiScheduleForDate(db, auth.user, parsed.date, normClass),
      getDocs(
        query(
          collection(db, "users"),
          where("role", "in", ["siswa", "wali_murid"]),
          where("className", "in", equivalents.slice(0, 10))
        )
      ),
      getDocs(
        query(
          collection(db, "attendance"),
          where("date", "==", parsed.date),
          where("className", "in", equivalents.slice(0, 10))
        )
      ),
      getDocs(
        query(
          collection(db, "leave_requests"),
          where("status", "in", ["approved", "disetujui"]),
          limit(100)
        )
      ),
    ]);

    const attByStudent = new Map<string, { docId: string; raw: Record<string, any> }>();
    snapAtt.forEach((d) => {
      const data = d.data();
      if (data.studentId) {
        attByStudent.set(data.studentId, { docId: d.id, raw: data });
      }
    });

    const approvedLeaveByStudent = new Map<string, { type: "izin" | "sakit"; reason: string }>();
    snapLeaves.forEach((d) => {
      const l = d.data();
      const sDate = l.startDate || "";
      const eDate = l.endDate || sDate;
      if (parsed.date >= sDate && parsed.date <= eDate && l.studentId) {
        const isSakit = String(l.reason || l.type || "").toLowerCase().includes("sakit");
        approvedLeaveByStudent.set(l.studentId, {
          type: isSakit ? "sakit" : "izin",
          reason: l.description || l.reason || (isSakit ? "Sakit" : "Izin"),
        });
      }
    });

    const students: MtiTriangulatedStudent[] = snapStudents.docs.map((d) => {
      const u = d.data();
      const attEntry = attByStudent.get(d.id);
      const leaveEntry = approvedLeaveByStudent.get(d.id);

      let resolved = resolveMtiAttendanceRecord(attEntry?.raw);

      // Jika belum ada absen offline guru, tetapi ada izin resmi santri yang disetujui di hari itu
      if (resolved.offlineStatus === "belum" && leaveEntry) {
        resolved = resolveMtiAttendanceRecord({
          ...(attEntry?.raw || {}),
          offlineStatus: leaveEntry.type,
        });
      }

      return {
        id: d.id,
        name: u.name || "Santri",
        username: u.username || "-",
        className: normalizeClassName(u.className || normClass),
        category: u.category || "MTI",
        attendanceDocId: attEntry?.docId,
        offlineStatus: resolved.offlineStatus,
        offlineMarkedBy: attEntry?.raw?.offlineMarkedBy || (resolved.offlineStatus !== "belum" ? attEntry?.raw?.recordedBy : undefined),
        offlineTime: attEntry?.raw?.offlineTime || attEntry?.raw?.time,
        offlineNote: attEntry?.raw?.offlineNote ?? (leaveEntry ? `Izin Disetujui: ${leaveEntry.reason}` : ""),
        offlineSubject: attEntry?.raw?.offlineSubject || "",
        selfStatus: resolved.selfStatus,
        selfTime: attEntry?.raw?.selfTime || (resolved.selfStatus !== "belum" ? attEntry?.raw?.time : undefined),
        selfNote: attEntry?.raw?.note || "",
        status: resolved.unifiedStatus,
        triangulation: resolved.triangulation,
      };
    });

    students.sort((a, b) => a.name.localeCompare(b.name));

    return {
      success: true,
      data: {
        className: normClass,
        date: parsed.date,
        canEdit: permInfo.canEdit,
        isScheduledForTargetClass: permInfo.isScheduledForTargetClass,
        targetSubjects: permInfo.targetSubjects,
        myMtiClassesOnDate: permInfo.myMtiClassesOnDate,
        students,
      },
    };
  } catch (err: any) {
    console.error("[fetchMtiClassAttendanceAction Error]:", err);
    return { success: false, error: err.message || "Gagal memuat data absensi MTI." };
  }
}

// =============================================================================
// 2. SAVE MTI TEACHER CLASSROOM ATTENDANCE (WITHOUT OVERWRITING SELF/ONLINE DATA)
// =============================================================================

export async function saveMtiTeacherAttendanceAction(
  input: z.infer<typeof saveMtiSchema>
): Promise<{ success: boolean; error?: string; message?: string; savedCount?: number }> {
  try {
    const auth = await verifyTeacherSession();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const validated = saveMtiSchema.parse(input);
    const normClass = normalizeClassName(validated.className);
    if (!isMtiOrMarwahClass(normClass)) {
      return { success: false, error: "Action ini khusus untuk kelas jenjang MTI / Marwah." };
    }

    const db = getServerDb();
    const permInfo = await checkTeacherMtiScheduleForDate(db, auth.user, validated.date, normClass);
    if (!permInfo.canEdit && !validated.viaJournal) {
      return {
        success: false,
        error: `Akses ditolak: Anda tidak terjadwal mengajar kelas ${normClass} pada hari ${getWIBDayName(validated.date)} (${validated.date}).`,
      };
    }

    const timeWIB = getWIBTimeHourMinute();
    const now = Date.now();
    const effectiveSubject = validated.subject?.trim() || permInfo.targetSubjects.join(", ") || "KBM MTI";

    // Ambil seluruh dokumen kehadiran existing secara paralel agar selfStatus/hadir_rekaman TIDAK tertimpa
    const docIds = validated.records.map((r) => `${r.studentId}_${validated.date}`);
    const existingSnaps = await Promise.all(docIds.map((id) => getDoc(doc(db, "attendance", id))));

    // Fallback check: cari juga jika ada doc attendance lama untuk tanggal & kelas ini tanpa format ID standard
    const fallbackSnap = await getDocs(
      query(
        collection(db, "attendance"),
        where("date", "==", validated.date),
        where("className", "in", getEquivalentClasses(normClass).slice(0, 10))
      )
    );
    const fallbackByStudentId = new Map<string, { id: string; data: Record<string, any> }>();
    fallbackSnap.forEach((d) => {
      const data = d.data();
      if (data.studentId) fallbackByStudentId.set(data.studentId, { id: d.id, data });
    });

    const batch = writeBatch(db);

    validated.records.forEach((rec, idx) => {
      const standardSnap = existingSnaps[idx];
      const fallback = fallbackByStudentId.get(rec.studentId);

      const targetDocId = standardSnap.exists()
        ? standardSnap.id
        : fallback
        ? fallback.id
        : `${rec.studentId}_${validated.date}`;

      const existingData = standardSnap.exists()
        ? standardSnap.data()
        : fallback
        ? fallback.data
        : null;

      const resolvedExisting = resolveMtiAttendanceRecord(existingData);
      const nextResolved = resolveMtiAttendanceRecord({
        ...(existingData || {}),
        offlineStatus: rec.offlineStatus,
        selfStatus: resolvedExisting.selfStatus !== "belum" ? resolvedExisting.selfStatus : undefined,
        offlineMarkedBy: auth.user!.name,
      });

      const docRef = doc(db, "attendance", targetDocId);

      const payload: Record<string, any> = {
        studentId: rec.studentId,
        studentName: rec.studentName,
        className: normClass,
        category: normClass.toUpperCase().includes("MARWAH") ? "Marwah" : "MTI",
        date: validated.date,
        // Status utama & triangulasi
        status: nextResolved.unifiedStatus,
        triangulation: nextResolved.triangulation,
        // Layer 1: Kehadiran tatap muka di kelas (Guru)
        offlineStatus: rec.offlineStatus,
        offlineMarkedBy: auth.user!.name,
        offlineMarkedById: auth.user!.id,
        offlineMarkedSource: validated.viaJournal ? "jurnal_kbm" : "halaman_absen",
        offlineMarkedAt: now,
        offlineTime: `${timeWIB} WIB`,
        offlineSubject: effectiveSubject,
        offlineNote: (rec.note || "").trim(),
        // Preserve legacy field compat
        time: existingData?.selfTime || existingData?.time || `${timeWIB} WIB`,
        recordedBy:
          nextResolved.triangulation === "terverifikasi"
            ? "triangulasi_guru_siswa"
            : nextResolved.offlineStatus === "hadir_kelas"
            ? "guru_mti_offline"
            : existingData?.recordedBy || auth.user!.name,
        updatedAt: now,
      };

      if (!existingData) {
        payload.timestamp = now;
      }
      if (resolvedExisting.selfStatus !== "belum" && !existingData?.selfStatus) {
        payload.selfStatus = resolvedExisting.selfStatus;
      }

      batch.set(docRef, payload, { merge: true });
    });

    await batch.commit();

    return {
      success: true,
      savedCount: validated.records.length,
      message: `Alhamdulillah, presensi tatap muka ${normClass} (${validated.records.length} santri) berhasil disimpan & disinkronkan dengan data absensi mandiri!`,
    };
  } catch (err: any) {
    console.error("[saveMtiTeacherAttendanceAction Error]:", err);
    return { success: false, error: err.message || "Gagal menyimpan presensi kelas MTI." };
  }
}
