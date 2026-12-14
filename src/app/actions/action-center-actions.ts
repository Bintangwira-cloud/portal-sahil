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
  addDoc,
  updateDoc,
  limit,
  orderBy
} from "firebase/firestore";
import { z } from "zod";
import { getWIBDate, getWIBDateString, getWIBDayName, getScheduleSlotStartMinutes } from "@/lib/utils/date";
import { normalizeTeacherName, normalizeClassName } from "@/lib/constants";
import {
  isKaldikEventJournalExempt,
  isKaldikEventActiveOnDate,
  doesKaldikTargetMatch,
  KaldikJournalExemptEventLike,
} from "@/lib/utils/kaldik";

// =============================================================================
// INTERFACES & TYPES
// =============================================================================

export type ActionCategory = "izin" | "jurnal" | "jadwal_muqorror" | "helpdesk";
export type ActionPriority = "high" | "medium" | "low";

export interface ActionCenterItem {
  id: string;
  category: ActionCategory;
  title: string;
  subtitle: string;
  description: string;
  date: string;
  time?: string;
  priority: ActionPriority;
  status: string;
  applicantName?: string;
  className?: string;
  subject?: string;
  whatsappPhone?: string;
  whatsappDraft?: string;
  actionUrl?: string;
  raw?: Record<string, any>;
}

export interface ActionCenterSummary {
  counts: {
    total: number;
    leaves: number;
    journals: number;
    scheduleRequests: number;
    feedbacks: number;
  };
  items: ActionCenterItem[];
}

// =============================================================================
// SCHEMAS
// =============================================================================

const scheduleRequestSchema = z.object({
  type: z.enum(["muqorror_selesai", "ganti_jadwal", "inhal", "lainnya"]),
  className: z.string().min(1, "Kelas wajib dipilih"),
  subject: z.string().min(1, "Mata pelajaran / Kitab wajib diisi"),
  day: z.string().optional(),
  slotTime: z.string().optional(),
  proposedKitab: z.string().optional(),
  proposedSchedule: z.string().optional(),
  notes: z.string().min(3, "Catatan / alasan minimal 3 karakter"),
});

const updateScheduleRequestSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "disetujui", "ditolak", "selesai"]),
  adminNotes: z.string().optional(),
});

const updateLeaveRequestSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["disetujui", "ditolak", "pending"]),
  adminNotes: z.string().optional(),
});

const updateFeedbackSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["baru", "sedang_ditinjau", "selesai"]),
});

// =============================================================================
// AUTH HELPERS
// =============================================================================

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

async function verifyTeacherOrAdminAuth(): Promise<{ success: boolean; error?: string; user?: SessionUser }> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi tidak ditemukan. Silakan login kembali." };
  }

  const sessionUser = await verifySessionToken(token);
  if (!sessionUser || !["admin", "guru", "wali_kelas"].includes(sessionUser.role)) {
    return { success: false, error: "Akses ditolak. Operasi ini hanya untuk Asatidzah atau Administrator." };
  }

  return { success: true, user: sessionUser };
}

// =============================================================================
// 1. SUBMIT SCHEDULE REQUEST (SISI GURU / USTADZ)
// =============================================================================

export async function submitScheduleRequestAction(input: z.infer<typeof scheduleRequestSchema>) {
  try {
    const auth = await verifyTeacherOrAdminAuth();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const validated = scheduleRequestSchema.parse(input);
    const db = getServerDb();
    const todayStr = getWIBDateString();

    const docRef = await addDoc(collection(db, "schedule_requests"), {
      teacherId: auth.user.id,
      teacherName: auth.user.name,
      teacherPhone: auth.user.phone || "",
      type: validated.type,
      className: validated.className,
      subject: validated.subject,
      day: validated.day || "",
      slotTime: validated.slotTime || "",
      proposedKitab: validated.proposedKitab || "",
      proposedSchedule: validated.proposedSchedule || "",
      notes: validated.notes,
      status: "pending",
      createdAt: Date.now(),
      dateStr: todayStr,
    });

    return {
      success: true,
      id: docRef.id,
      message: "Alhamdulillah, pengajuan berhasil dikirimkan ke Administrator."
    };
  } catch (err: any) {
    console.error("[submitScheduleRequestAction Error]:", err);
    return { success: false, error: err.message || "Gagal mengirimkan pengajuan jadwal." };
  }
}

// =============================================================================
// 2. UPDATE SCHEDULE REQUEST STATUS (SISI ADMIN)
// =============================================================================

export async function updateScheduleRequestStatusAction(input: z.infer<typeof updateScheduleRequestSchema>) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const { id, status, adminNotes } = updateScheduleRequestSchema.parse(input);
    const db = getServerDb();

    await updateDoc(doc(db, "schedule_requests", id), {
      status,
      adminNotes: adminNotes || "",
      reviewedBy: auth.user.name,
      reviewedAt: Date.now(),
    });

    return { success: true, message: `Status pengajuan berhasil diperbarui menjadi "${status}".` };
  } catch (err: any) {
    console.error("[updateScheduleRequestStatusAction Error]:", err);
    return { success: false, error: err.message || "Gagal memperbarui status pengajuan." };
  }
}

// =============================================================================
// 3. UPDATE LEAVE REQUEST STATUS (SISI ADMIN)
// =============================================================================

export async function updateLeaveRequestStatusAction(input: z.infer<typeof updateLeaveRequestSchema>) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const { id, status, adminNotes } = updateLeaveRequestSchema.parse(input);
    const db = getServerDb();

    const finalStatus = status === "disetujui" ? "disetujui" : (status === "ditolak" ? "ditolak" : "pending");

    await updateDoc(doc(db, "leave_requests", id), {
      status: finalStatus,
      adminNotes: adminNotes || "",
      approvedBy: auth.user.name,
      approvedAt: Date.now(),
    });

    return { success: true, message: `Permohonan izin berhasil diubah menjadi "${finalStatus}".` };
  } catch (err: any) {
    console.error("[updateLeaveRequestStatusAction Error]:", err);
    return { success: false, error: err.message || "Gagal memperbarui izin santri." };
  }
}

// =============================================================================
// 4. UPDATE USER FEEDBACK STATUS (SISI ADMIN)
// =============================================================================

export async function updateFeedbackStatusAction(input: z.infer<typeof updateFeedbackSchema>) {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success || !auth.user) {
      return { success: false, error: auth.error };
    }

    const { id, status } = updateFeedbackSchema.parse(input);
    const db = getServerDb();

    await updateDoc(doc(db, "user_feedback", id), {
      status,
      reviewedBy: auth.user.name,
      reviewedAt: Date.now(),
    });

    return { success: true, message: `Status tiket masukan berhasil diperbarui.` };
  } catch (err: any) {
    console.error("[updateFeedbackStatusAction Error]:", err);
    return { success: false, error: err.message || "Gagal memperbarui tiket masukan." };
  }
}

// =============================================================================
// 5. FETCH ADMIN ACTION ITEMS (AGGREGATED PENDING TASKS)
// =============================================================================

export async function fetchAdminActionItemsAction(): Promise<{
  success: boolean;
  error?: string;
  data?: ActionCenterSummary;
}> {
  try {
    const auth = await verifyAdminAuth();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const db = getServerDb();
    const todayStr = getWIBDateString();
    const todayDayName = getWIBDayName();

    // 1. Jalankan fetch data paralel ke berbagai koleksi Firestore
    const [
      snapLeaves,
      snapScheduleReqs,
      snapFeedbacks,
      snapSchedules,
      snapJournals,
      snapUsers,
      snapKaldik,
      snapTeacherAtt,
      snapTeacherLeaves
    ] = await Promise.all([
      // A. Perizinan Santri yang pending
      getDocs(query(collection(db, "leave_requests"), where("status", "==", "pending"), limit(50))),
      // B. Pengajuan Ganti Jadwal / Muqorror Khatam yang pending
      getDocs(query(collection(db, "schedule_requests"), where("status", "==", "pending"), limit(50))),
      // C. Tiket Masukan & Helpdesk baru
      getDocs(query(collection(db, "user_feedback"), where("status", "==", "baru"), limit(50))),
      // D. Jadwal KBM hari ini
      getDocs(query(collection(db, "schedules"), where("hari", "==", todayDayName), limit(50))),
      // E. Jurnal KBM yang sudah terisi hari ini
      getDocs(query(collection(db, "daily_progress"), where("date", "==", todayStr), limit(150))),
      // F. Nomor HP Guru untuk direct WA call
      getDocs(query(collection(db, "users"), where("role", "in", ["guru", "wali_kelas"]), limit(100))),
      // G. Kalender Akademik (filter libur umum & libur per jenjang)
      getDocs(query(collection(db, "kaldik"), limit(50))),
      // H. Presensi Guru hari ini (deteksi izin/sakit)
      getDocs(query(collection(db, "teacher_attendance"), where("date", "==", todayStr), limit(100))),
      // I. Pengajuan izin guru
      getDocs(query(collection(db, "teacher_leave_requests"), limit(100))),
    ]);

    // Build Peta Nomor HP Asatidzah
    const teacherPhoneMap = new Map<string, string>();
    snapUsers.forEach((uDoc) => {
      const u = uDoc.data();
      const phone = u.phone || u.nomorTelepon || "";
      if (u.name && phone) {
        teacherPhoneMap.set(normalizeTeacherName(u.name), phone);
        const simpleName = u.name.toLowerCase().replace(/^(ust\.|ustadz|ustadzah|coach|pak|ibu)\s+/i, "").trim();
        teacherPhoneMap.set(simpleName, phone);
      }
    });

    const items: ActionCenterItem[] = [];

    // =========================================================================
    // ITEM 1: PERIZINAN SANTRI (LEAVE REQUESTS)
    // =========================================================================
    snapLeaves.forEach((d) => {
      const data = d.data();
      const applicant = data.studentName || data.applicantName || "Santri";
      const cls = data.className || data.kelas || "-";
      const reason = data.reason || data.alasan || data.type || "Izin";
      const sDate = data.startDate || todayStr;
      const eDate = data.endDate || sDate;
      const dateRange = sDate === eDate ? sDate : `${sDate} s.d. ${eDate}`;

      items.push({
        id: d.id,
        category: "izin",
        title: `Izin Santri: ${applicant} (${cls})`,
        subtitle: `Permohonan ${data.type || "Dispensasi"} • Tanggal: ${dateRange}`,
        description: `Alasan: ${reason}`,
        date: sDate,
        priority: "high",
        status: "pending",
        applicantName: applicant,
        className: cls,
        actionUrl: `/dashboard/admin/data-kehadiran?tab=perizinan`,
        raw: data,
      });
    });

    // =========================================================================
    // ITEM 2: PENGAJUAN JADWAL & MUQORROR USAI (SCHEDULE REQUESTS)
    // =========================================================================
    snapScheduleReqs.forEach((d) => {
      const data = d.data();
      const teacher = data.teacherName || "Asatidzah";
      const typeLabel =
        data.type === "muqorror_selesai"
          ? "📖 Muqorror Khatam / Usai"
          : data.type === "inhal"
          ? "🔄 Inhal / Jadwal Pengganti"
          : "📅 Pergantian Jadwal";
      const detailInfo =
        data.type === "muqorror_selesai"
          ? `Usulan Kitab Baru: "${data.proposedKitab || '-'}"`
          : `Usulan Jadwal Baru: "${data.proposedSchedule || '-'}"`;

      const teacherPhone = data.teacherPhone || teacherPhoneMap.get(normalizeTeacherName(teacher)) || "";
      const waDraft = encodeURIComponent(
        `Assalamu'alaikum Ustadz *${teacher}*,\n\nMenindaklanjuti pengajuan *${typeLabel}* untuk kelas *${data.className}* (${data.subject}), pihak admin telah menerima pengajuan Ustadz. Mohon izin konfirmasi rinciannya. Jazakumullahu khayran.`
      );

      items.push({
        id: d.id,
        category: "jadwal_muqorror",
        title: `${typeLabel}: Ust. ${teacher}`,
        subtitle: `${data.className} • Mapel: ${data.subject}${data.day ? ` (${data.day})` : ""}`,
        description: `${detailInfo}. Catatan: "${data.notes || '-'}"`,
        date: data.dateStr || todayStr,
        priority: "high",
        status: "pending",
        applicantName: teacher,
        className: data.className,
        subject: data.subject,
        whatsappPhone: teacherPhone,
        whatsappDraft: waDraft,
        actionUrl: `/dashboard/admin/jadwal`,
        raw: data,
      });
    });

    // =========================================================================
    // ITEM 3: JURNAL KBM HARI INI YANG BELUM TERISI (KALDIK, IZIN, & WAKTU AWARE)
    // =========================================================================
    const activeExemptEvents = snapKaldik.docs
      .map((d) => d.data() as KaldikJournalExemptEventLike)
      .filter((e) => isKaldikEventJournalExempt(e) && isKaldikEventActiveOnDate(e, todayStr));
    const isFullJournalExempt = activeExemptEvents.some((e) =>
      doesKaldikTargetMatch(e.targetLevel)
    );
    const levelExemptEvents = activeExemptEvents.filter(
      (e) => !doesKaldikTargetMatch(e.targetLevel)
    );

    const leaveTeacherNames = new Set<string>();
    snapTeacherLeaves.forEach((d) => {
      const data = d.data();
      const sDate = data.startDate || "";
      const eDate = data.endDate || sDate;
      const st = (data.status || "").toLowerCase();
      if (todayStr >= sDate && todayStr <= eDate && st !== "ditolak" && data.teacherName) {
        leaveTeacherNames.add(normalizeTeacherName(data.teacherName).toLowerCase());
      }
    });
    snapTeacherAtt.forEach((d) => {
      const data = d.data();
      const st = (data.status || "").toLowerCase();
      if ((st === "izin" || st === "sakit") && data.teacherName) {
        leaveTeacherNames.add(normalizeTeacherName(data.teacherName).toLowerCase());
      }
    });

    const nowWib = getWIBDate();
    const nowMinutes = nowWib.getHours() * 60 + nowWib.getMinutes();

    // Kumpulkan seluruh jurnal yang terisi hari ini (key: normalizedClass_normalizedSubject)
    const filledJournalKeys = new Set<string>();
    snapJournals.forEach((jDoc) => {
      const j = jDoc.data();
      const cls = normalizeClassName(j.className || "");
      const subj = (j.subject || "").toLowerCase().trim();
      if (cls && subj) {
        filledJournalKeys.add(`${cls}___${subj}`);
      }
    });

    // Periksa jadwal hari ini (skip jika libur umum, pekan ujian, atau agenda khusus tanpa jurnal)
    if (!isFullJournalExempt) {
      snapSchedules.forEach((sDoc) => {
        const sData = sDoc.data();
        const rawClass = sData.className || sData.angkatan || sData.kelas || "";
        const schedClass = normalizeClassName(rawClass);
        if (!schedClass || schedClass === "Umum") return;

        // Lewatkan jika jenjang kelas ini sedang bebas jurnal di Kaldik (targetLevel)
        const isLevelExempt = levelExemptEvents.some(
          (lh) =>
            doesKaldikTargetMatch(lh.targetLevel, schedClass) ||
            doesKaldikTargetMatch(lh.targetLevel, String(rawClass))
        );
        if (isLevelExempt) return;

        if (sData.slots && typeof sData.slots === "object" && !Array.isArray(sData.slots)) {
          const slotDefsMap: Record<string, string> = {};
          const slotDefsNameMap: Record<string, string> = {};
          if (Array.isArray(sData.slotDefs)) {
            sData.slotDefs.forEach((sd: any) => {
              if (sd.id) {
                slotDefsMap[sd.id] = sd.time || sd.name || "";
                slotDefsNameMap[sd.id] = sd.name || "";
              }
            });
          }

          Object.entries(sData.slots).forEach(([slotId, slotVal]: [string, any]) => {
            if (!slotVal || typeof slotVal !== "object") return;
            const subject = (slotVal.subject || slotVal.mapel || "").trim();
            if (!subject || subject === "Kosong" || subject === "-" || subject.toLowerCase() === "istirahat") return;

            const timeSlot = slotDefsMap[slotId] || slotVal.time || "Sesi KBM";
            // Lewatkan sesi KBM yang belum dimulai pada jam WIB saat ini (mis. sesi MTI sore/malam di pagi hari)
            const slotStartMinutes = getScheduleSlotStartMinutes({
              time: slotVal.time || slotDefsMap[slotId],
              slotId,
              name: slotDefsNameMap[slotId],
            });
            if (slotStartMinutes < 9999 && nowMinutes < slotStartMinutes) {
              return;
            }

            const teacher = (slotVal.teacher || slotVal.guru || "").trim();
            // Lewatkan ustadz yang tercatat sedang izin/sakit hari ini
            if (teacher && leaveTeacherNames.has(normalizeTeacherName(teacher).toLowerCase())) {
              return;
            }

            const key = `${schedClass}___${subject.toLowerCase()}`;

            if (!filledJournalKeys.has(key)) {
              const cleanPhone = teacherPhoneMap.get(normalizeTeacherName(teacher)) || "";
              const waDraft = encodeURIComponent(
                `Assalamu'alaikum Ustadz *${teacher}*,\n\nIzin mengingatkan rekap Jurnal KBM Sahil hari ini (*${todayDayName}, ${todayStr}*) untuk kelas *${schedClass}* (${subject}, waktu: ${timeSlot}) belum terisi. Mohon kesediaan Ustadz mengisinya di portal: https://portal-sahil.vercel.app/dashboard/guru/akademik?tab=jurnal. Jazakumullahu khayran. 💐`
              );

              items.push({
                id: `jurnal_${schedClass}_${slotId}`,
                category: "jurnal",
                title: `Jurnal Kosong: Ust. ${teacher || "Guru Pengampu"}`,
                subtitle: `${schedClass} • ${subject}`,
                description: `Waktu KBM: ${timeSlot}. Jurnal materi dan presensi santri belum dilaporkan.`,
                date: todayStr,
                time: timeSlot,
                priority: "medium",
                status: "unfilled",
                applicantName: teacher,
                className: schedClass,
                subject,
                whatsappPhone: cleanPhone,
                whatsappDraft: waDraft,
                actionUrl: `/dashboard/admin/akademik?tab=jurnal`,
                raw: { schedClass, subject, teacher, slotId, timeSlot },
              });
            }
          });
        }
      });
    }

    // =========================================================================
    // ITEM 4: TIKET MASUKAN & HELPDESK BARU
    // =========================================================================
    snapFeedbacks.forEach((fDoc) => {
      const f = fDoc.data();
      const sender = f.senderName || "Pengguna";
      const catLabel =
        f.category === "kendala_teknis"
          ? "🛠️ Kendala Teknis"
          : f.category === "keluhan"
          ? "⚠️ Keluhan"
          : f.category === "saran"
          ? "💡 Saran Fitur"
          : "📩 Tiket Bantuan";

      items.push({
        id: fDoc.id,
        category: "helpdesk",
        title: `${catLabel}: ${sender}`,
        subtitle: `Role: ${f.senderRole || "Pengguna"} • ${f.dateStr || todayStr}`,
        description: `Pesan: "${f.message?.slice(0, 100)}${f.message?.length > 100 ? "..." : ""}"`,
        date: f.dateStr || todayStr,
        priority: f.category === "kendala_teknis" ? "high" : "medium",
        status: "baru",
        applicantName: sender,
        whatsappPhone: f.senderPhone && f.senderPhone !== "-" ? f.senderPhone : undefined,
        actionUrl: `/dashboard/admin/feedback`,
        raw: f,
      });
    });

    // Hitung counts
    const counts = {
      total: items.length,
      leaves: items.filter((i) => i.category === "izin").length,
      journals: items.filter((i) => i.category === "jurnal").length,
      scheduleRequests: items.filter((i) => i.category === "jadwal_muqorror").length,
      feedbacks: items.filter((i) => i.category === "helpdesk").length,
    };

    return {
      success: true,
      data: {
        counts,
        items,
      },
    };
  } catch (err: any) {
    console.error("[fetchAdminActionItemsAction Error]:", err);
    return { success: false, error: err.message || "Gagal memuat tugas tindakan admin." };
  }
}
