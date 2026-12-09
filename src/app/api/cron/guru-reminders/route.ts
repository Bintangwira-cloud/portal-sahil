import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getServerDb } from "@/lib/server/db";
import { collection, query, where, getDocs, doc, getDoc, setDoc } from "firebase/firestore";
import { HARI, getScheduleSlots, normalizeClassName } from "@/lib/constants";
import { getWIBDayName, getWIBDateString } from "@/lib/utils/date";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

interface CronLogDoc {
  date?: string;
  targetDayName?: string;
  status: "running" | "completed" | "failed";
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  sentCount?: number;
  teacherNames?: string[];
  error?: string;
  isForce?: boolean;
}

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  // Ping WhatsApp bot on Render to keep it warm and prevent sleep
  fetch("https://sahil-wa-bot.onrender.com/ping").catch(() => {});

  const { searchParams } = new URL(request.url);
  const isForce = searchParams.get("force") === "true";

  // Authentication check: Either Vercel Cron (CRON_SECRET) or Admin session
  const authHeader = request.headers.get("Authorization");
  const cronSecret = process.env.CRON_SECRET;
  const isCronSecretValid = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const sessionUser = token ? await verifySessionToken(token) : null;
  const isAdminSession = Boolean(sessionUser && sessionUser.role === "admin");

  if (!isCronSecretValid && !isAdminSession) {
    if (process.env.NODE_ENV === "production" || cronSecret) {
      return NextResponse.json({ error: "Unauthorized cron execution" }, { status: 401 });
    }
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return NextResponse.json({ error: "Kredensial email (EMAIL_USER & EMAIL_PASS) belum diatur" }, { status: 500 });
  }

  const db = getServerDb();
  if (!db) {
    return NextResponse.json({ error: "Database gagal diinisialisasi" }, { status: 500 });
  }

  const todayStr = getWIBDateString();
  const lockDocRef = doc(db, "cron_logs", `guru_reminder_${todayStr}`);

  try {
    // 0. Cek Global Toggle (Settings)
    const settingsSnap = await getDoc(doc(db, "settings", "reminders"));
    if (settingsSnap.exists() && settingsSnap.data().isActive === false) {
      return NextResponse.json({ success: true, message: "Sistem pengingat libur." });
    }

    const targetDayName = getWIBDayName();
    if (targetDayName === "Sabtu" || targetDayName === "Minggu") {
      return NextResponse.json({ message: "Akhir pekan, tidak ada jadwal email guru." });
    }

    // 0.05 Cek Libur Resmi atau Pekan Ujian di Kalender Akademik (Kaldik) — per jenjang
    const kaldikSnap = await getDocs(collection(db, "kaldik"));
    const activeExemptEvents = kaldikSnap.docs
      .map((d) => ({ id: d.id, ...d.data() } as any))
      .filter((e) => {
        if (e.type !== "libur" && e.type !== "ujian") return false;
        const start = e.startDate;
        const end = e.endDate || e.startDate;
        return todayStr >= start && todayStr <= end;
      });

    const generalExemptEvent = activeExemptEvents.find((e) => {
      const level = (e.targetLevel || "").trim().toLowerCase();
      return !level || level === "semua";
    });

    if (generalExemptEvent) {
      return NextResponse.json({
        success: true,
        skipped: true,
        message: `Hari ini (${targetDayName}, ${todayStr}) merupakan ${generalExemptEvent.type === "ujian" ? "Pekan Ujian" : "Hari Libur Resmi"} (Semua Jenjang): "${generalExemptEvent.title}". Pengiriman email jadwal/jurnal guru diabaikan.`,
      });
    }

    const isClassExemptToday = (angkatan: string, isMTI: boolean) => {
      const upperClass = angkatan.toUpperCase();
      return activeExemptEvents.some((e) => {
        const level = (e.targetLevel || "").trim().toLowerCase();
        if (!level || level === "semua") return true;
        if (level === "mti" || level === "marwah") return isMTI || upperClass.includes(level.toUpperCase());
        if (level === "sma") return !isMTI && !upperClass.includes("SD") && !upperClass.includes("TK");
        return upperClass.includes(level.toUpperCase());
      });
    };

    // 0.1 Idempotency Guard (Deduplication Lock)
    // Cegah pengiriman ganda jika hari ini sudah pernah berhasil dikirim (kecuali dipaksa admin via ?force=true)
    if (!isForce) {
      const lockSnap = await getDoc(lockDocRef);
      if (lockSnap.exists()) {
        const lockData = lockSnap.data() as CronLogDoc;
        if (lockData.status === "completed") {
          return NextResponse.json({
            success: true,
            skipped: true,
            message: `Pengingat jadwal guru untuk hari ini (${targetDayName}, ${todayStr}) sudah berhasil dikirim sebelumnya. Pengiriman duplikat diabaikan (Idempotent).`,
            sentAt: lockData.completedAt || lockData.startedAt,
            sentCount: lockData.sentCount || 0,
            teacherNames: lockData.teacherNames || [],
          });
        }
        // Cegah overlapping jika ada request lain yang sedang berjalan dalam rentang 5 menit terakhir
        if (lockData.status === "running" && lockData.startedAt) {
          const startedTime = new Date(lockData.startedAt).getTime();
          if (Date.now() - startedTime < 5 * 60 * 1000) {
            return NextResponse.json({
              success: true,
              skipped: true,
              message: `Pengingat jadwal guru sedang dalam proses pengiriman pada instance lain. Menghindari tumpang-tindih (Overlapping prevention).`,
            });
          }
        }
      }
    }

    // Tandai status 'running' di cron_logs
    await setDoc(lockDocRef, {
      date: todayStr,
      targetDayName,
      status: "running",
      startedAt: new Date().toISOString(),
      isForce,
    }, { merge: true });

    // 1. Fetch all schedules for today
    const schedulesSnap = await getDocs(query(collection(db, "schedules"), where("hari", "==", targetDayName)));
    if (schedulesSnap.empty) {
      return NextResponse.json({ message: "Tidak ada jadwal sama sekali hari ini." });
    }

    // Map: teacherKey -> their classes today
    const teacherSchedules = new Map<string, any[]>();

    schedulesSnap.forEach(docSnap => {
      const data = docSnap.data();
      const angkatan = data.angkatan || "";
      const canonical = normalizeClassName(angkatan);
      const isMTI = canonical.toLowerCase().includes("mti") || canonical.toLowerCase().includes("marwah");
      if (isClassExemptToday(canonical, isMTI)) return;
      
      const slotsDesc = getScheduleSlots(targetDayName, angkatan);
      const slotTimeMap: Record<string, string> = {};
      slotsDesc.forEach(s => slotTimeMap[s.id] = s.time);

      const hasSlotDefs = Array.isArray(data.slotDefs) && data.slotDefs.length > 0;
      const validSlotIds = hasSlotDefs ? new Set(data.slotDefs.map((s: any) => s.id)) : null;
      if (hasSlotDefs) {
        data.slotDefs.forEach((s: any) => {
          if (s.id && s.time) slotTimeMap[s.id] = s.time;
        });
      }

      if (data.slots) {
        Object.entries(data.slots).forEach(([slotId, slotData]: [string, any]) => {
          if (validSlotIds && !validSlotIds.has(slotId)) return;
          if (slotData && (slotData.teacher || slotData.teacherId) && slotData.subject && slotData.teacher !== "Kosong") {
            const teachers = (slotData.teacher || "").split(",").map((t: string) => t.trim());
            const teacherId = slotData.teacherId || "";

            const classItem = {
              subject: slotData.subject,
              angkatan: canonical,
              time: slotTimeMap[slotId] || slotId,
              isMTI,
              teacherId
            };

            // Store by teacherId if available
            if (teacherId) {
              if (!teacherSchedules.has(`id:${teacherId}`)) {
                teacherSchedules.set(`id:${teacherId}`, []);
              }
              teacherSchedules.get(`id:${teacherId}`)?.push(classItem);
            }

            // Store by name
            teachers.forEach((t: string) => {
              if (t) {
                if (!teacherSchedules.has(`name:${t}`)) {
                  teacherSchedules.set(`name:${t}`, []);
                }
                teacherSchedules.get(`name:${t}`)?.push(classItem);
              }
            });
          }
        });
      }
    });

    if (teacherSchedules.size === 0) {
      return NextResponse.json({ message: "Jadwal kosong untuk semua guru hari ini." });
    }

    // 2. Fetch all teachers from users collection
    const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "guru")));
    const teachersList = usersSnap.docs.map(d => ({ id: d.id, ...d.data() } as any));

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const emailPromises = [];
    const sentTeacherNames: string[] = [];
    let sentCount = 0;

    for (const teacher of teachersList) {
      if (!teacher.email || teacher.receiveReminders === false) continue;
      
      let myClasses: any[] = [];
      
      // Check ID match first
      if (teacherSchedules.has(`id:${teacher.id}`)) {
        myClasses = myClasses.concat(teacherSchedules.get(`id:${teacher.id}`) || []);
      }

      // Check name match
      const clean = (str: string) => str.toLowerCase().replace(/ustadzah|ustadz|ust\.|ust|coach/g, '').replace(/[^a-z0-9]/g, '').trim();
      const cTeacherName = clean(teacher.name || "");

      for (const [key, classes] of Array.from(teacherSchedules.entries())) {
        if (key.startsWith("name:")) {
          const tName = key.replace("name:", "");
          const cName = clean(tName);
          if (cName === cTeacherName || (cName.length > 3 && cTeacherName.includes(cName)) || (cTeacherName.length > 3 && cName.includes(cTeacherName))) {
            classes.forEach(c => {
              if (!myClasses.some(existing => existing.subject === c.subject && existing.angkatan === c.angkatan && existing.time === c.time)) {
                myClasses.push(c);
              }
            });
          }
        }
      }

      if (myClasses.length === 0) continue; // No classes today for this teacher

      // Separate SMA and MTI
      const sortClasses = (a: any, b: any) => {
        const getMinutes = (timeStr: string) => {
          const match = timeStr.match(/(\d{1,2})\.(\d{2})/);
          if (match) return parseInt(match[1]) * 60 + parseInt(match[2]);
          return 9999;
        };
        return getMinutes(a.time) - getMinutes(b.time);
      };
      const smaClasses = myClasses.filter(c => !c.isMTI).sort(sortClasses);
      const mtiClasses = myClasses.filter(c => c.isMTI).sort(sortClasses);

      let scheduleHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background-color: #07364B; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h2 style="color: #ffffff; margin: 0;">Portal Sahil - Pengingat Guru</h2>
          </div>
          <div style="padding: 20px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
            <p>Assalamu'alaikum <strong>${teacher.name}</strong>,</p>
            <p>Berikut adalah jadwal mengajar Anda untuk hari <strong>${targetDayName}</strong>:</p>
      `;

      if (smaClasses.length > 0) {
        scheduleHtml += `
            <h3 style="color: #1e40af; margin-top: 20px; border-bottom: 2px solid #bfdbfe; padding-bottom: 5px;">Sesi Pagi (SMA)</h3>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
              <thead>
                <tr style="background-color: #f8fafc; text-align: left;">
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Waktu</th>
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Kelas</th>
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Mata Pelajaran</th>
                </tr>
              </thead>
              <tbody>
        `;
        smaClasses.forEach(c => {
          scheduleHtml += `
            <tr>
              <td style="padding: 12px; border: 1px solid #e2e8f0; white-space: nowrap;">${c.time}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0;">${c.angkatan}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0;"><strong>${c.subject}</strong></td>
            </tr>
          `;
        });
        scheduleHtml += `</tbody></table>`;
      }

      if (mtiClasses.length > 0) {
        scheduleHtml += `
            <h3 style="color: #4338ca; margin-top: 25px; border-bottom: 2px solid #c7d2fe; padding-bottom: 5px;">Sesi Malam (MTI / Marwah)</h3>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
              <thead>
                <tr style="background-color: #f8fafc; text-align: left;">
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Waktu</th>
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Kelas</th>
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Mata Pelajaran</th>
                </tr>
              </thead>
              <tbody>
        `;
        mtiClasses.forEach(c => {
          scheduleHtml += `
            <tr>
              <td style="padding: 12px; border: 1px solid #e2e8f0; white-space: nowrap;">${c.time}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0;">${c.angkatan}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0;"><strong>${c.subject}</strong></td>
            </tr>
          `;
        });
        scheduleHtml += `</tbody></table>`;
      }

      scheduleHtml += `
            <div style="margin-top: 30px; text-align: center;">
              <a href="https://portal-sahil.vercel.app/dashboard/guru/absen" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 6px; display: inline-block;">Tandai Kehadiran Sekarang</a>
            </div>
            
            <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center;">
              <p>Jazakumullah khairan atas dedikasi Ustadz.</p>
              <p><em>Pesan ini dikirim secara otomatis oleh bot sistem Portal Sahil. Mohon tidak membalas email ini.</em></p>
            </div>
          </div>
        </div>
      `;

      const mailOptions = {
        from: `"Portal Sahil" <${process.env.EMAIL_USER}>`,
        to: teacher.email,
        subject: `PENGINGAT: Jadwal Mengajar Ustadz Hari Ini (${targetDayName})`,
        html: scheduleHtml,
      };

      emailPromises.push(transporter.sendMail(mailOptions));
      sentCount++;
      sentTeacherNames.push(teacher.name || teacher.email);
    }

    await Promise.allSettled(emailPromises);
    
    // Perbarui status log di Firestore menjadi 'completed'
    await setDoc(lockDocRef, {
      date: todayStr,
      targetDayName,
      status: "completed",
      completedAt: new Date().toISOString(),
      sentCount,
      teacherNames: sentTeacherNames,
      isForce,
    }, { merge: true });

    return NextResponse.json({ 
      success: true, 
      sentCount, 
      date: todayStr,
      message: `Berhasil mengirim ${sentCount} email pengingat jadwal ke ustadz untuk tanggal ${todayStr}.` 
    });

  } catch (error: any) {
    console.error("Cron Guru Error:", error);
    try {
      await setDoc(lockDocRef, {
        status: "failed",
        failedAt: new Date().toISOString(),
        error: error.message || "Unknown error",
      }, { merge: true });
    } catch (_) {}
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
