import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getServerDb } from "@/lib/server/db";
import { collection, query, where, getDocs, doc, getDoc, setDoc } from "firebase/firestore";
import { HARI, getScheduleSlots, getEquivalentClasses } from "@/lib/constants";
import { getWIBDate, getWIBDateString } from "@/lib/utils/date";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

interface CronLogDoc {
  target?: string;
  targetDayName?: string;
  targetDate?: string;
  status: "running" | "completed" | "failed";
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  stats?: {
    total_attempted: number;
    successful: number;
    failed: number;
  };
  error?: string;
  isForce?: boolean;
}

// Force this route to be evaluated dynamically so it isn't statically cached
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  // Ping WhatsApp bot on Render to keep it warm and prevent sleep
  fetch("https://sahil-wa-bot.onrender.com/ping").catch(() => {});

  const { searchParams } = new URL(request.url);
  const target = searchParams.get("target");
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

  if (!target || !["sma", "mti"].includes(target.toLowerCase())) {
    return NextResponse.json({ error: "Target tidak valid. Gunakan ?target=sma atau ?target=mti" }, { status: 400 });
  }

  const targetClassPrefix = target.toLowerCase();

  // Memeriksa kredensial email di ENV
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return NextResponse.json({ error: "Kredensial email (EMAIL_USER & EMAIL_PASS) belum diatur di Environment Variables" }, { status: 500 });
  }

  const db = getServerDb();
  if (!db) {
    return NextResponse.json({ error: "Database gagal diinisialisasi" }, { status: 500 });
  }

  let lockDocRef: any = null;

  try {
    // 0. Cek Global Toggle (Settings)
    const settingsSnap = await getDoc(doc(db, "settings", "reminders"));
    if (settingsSnap.exists() && settingsSnap.data().isActive === false) {
      return NextResponse.json({ success: true, message: "Sistem pengingat sedang dinonaktifkan (Mode Libur). Tidak ada email yang dikirim." });
    }

    const now = getWIBDate();
    // getDay() mengembalikan 0 (Minggu) sampai 6 (Sabtu) dalam zona waktu WIB
    let dayIndex = now.getDay(); 
    let targetDate = new Date(now);
    
    if (targetClassPrefix === "sma") {
      // Cron SMA berjalan malam hari untuk mengirim jadwal BESOK.
      dayIndex = (dayIndex + 1) % 7; 
      targetDate.setDate(targetDate.getDate() + 1);
    }
    
    // Konversi dayIndex ke string HARI ("Senin", "Selasa", dst)
    // Ingat bahwa HARI di constants.ts = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"] (indeks 0 - 4)
    if (dayIndex === 0 || dayIndex === 6) {
      return NextResponse.json({ message: "Tidak ada jadwal pada akhir pekan, tidak ada email yang dikirim." });
    }
    
    const targetDayName = HARI[dayIndex - 1]; 
    const targetDateStr = getWIBDateString(targetDate);
    const lockDocId = `siswa_reminder_${targetClassPrefix}_${targetDateStr}`;
    lockDocRef = doc(db, "cron_logs", lockDocId);

    // 0.05 Cek Libur Resmi Kalender Akademik (Kaldik)
    const kaldikSnap = await getDocs(collection(db, "kaldik"));
    const holidayEvent = kaldikSnap.docs
      .map((d) => ({ id: d.id, ...d.data() } as any))
      .find((e) => {
        if (e.type !== "libur") return false;
        const start = e.startDate;
        const end = e.endDate || e.startDate;
        return targetDateStr >= start && targetDateStr <= end;
      });

    if (holidayEvent) {
      return NextResponse.json({
        success: true,
        skipped: true,
        message: `Tanggal target (${targetDayName}, ${targetDateStr}) merupakan Hari Libur Resmi Ma'had: "${holidayEvent.title}". Pengiriman email jadwal santri (${targetClassPrefix.toUpperCase()}) diabaikan.`,
      });
    }

    // 0.1 Idempotency Guard (Deduplication Lock)
    if (!isForce) {
      const lockSnap = await getDoc(lockDocRef);
      if (lockSnap.exists()) {
        const lockData = lockSnap.data() as CronLogDoc;
        if (lockData.status === "completed") {
          return NextResponse.json({
            success: true,
            skipped: true,
            message: `Pengingat jadwal siswa ${targetClassPrefix.toUpperCase()} untuk hari ${targetDayName} (${targetDateStr}) sudah berhasil dikirim sebelumnya. Pengiriman duplikat diabaikan (Idempotent).`,
            sentAt: lockData.completedAt || lockData.startedAt,
            stats: lockData.stats || {},
          });
        }
        if (lockData.status === "running" && lockData.startedAt) {
          const startedTime = new Date(lockData.startedAt).getTime();
          if (Date.now() - startedTime < 5 * 60 * 1000) {
            return NextResponse.json({
              success: true,
              skipped: true,
              message: `Pengingat siswa ${targetClassPrefix.toUpperCase()} sedang dalam proses pengiriman pada instance lain. Menghindari tumpang-tindih (Overlapping prevention).`,
            });
          }
        }
      }
    }

    // Tandai status 'running' di cron_logs
    await setDoc(lockDocRef, {
      target: targetClassPrefix,
      targetDayName,
      targetDate: targetDateStr,
      status: "running",
      startedAt: new Date().toISOString(),
      isForce,
    }, { merge: true }); 

    // 1. Ambil semua data siswa yang memiliki email
    const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "siswa")));
    const allStudents = usersSnap.docs.map(d => ({ id: d.id, ...d.data() } as any));
    
    // Filter siswa sesuai target (SMA atau MTI)
    const students = allStudents.filter(u => {
      if (!u.className || !u.email) return false;
      if (u.receiveReminders === false) return false; // Abaikan jika saklar perorangan dimatikan
      
      const lowerClass = u.className.toLowerCase();
      if (targetClassPrefix === "sma") {
        return !lowerClass.includes("mti");
      } else {
        return lowerClass.includes("mti");
      }
    });

    if (students.length === 0) {
      return NextResponse.json({ message: `Tidak ada siswa dengan alamat email valid untuk target ${targetClassPrefix}` });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 2. Kumpulkan kelas-kelas unik agar query ke jadwal lebih sedikit
    const uniqueClasses = Array.from(new Set(students.map(s => s.className)));
    const emailPromises = [];

    for (const className of uniqueClasses) {
      const equivalents = getEquivalentClasses(className as string);
      const q = query(
        collection(db, "schedules"),
        where("angkatan", "in", equivalents),
        where("hari", "==", targetDayName)
      );
      
      const snap = await getDocs(q);
      if (snap.empty) continue; // Tidak ada jadwal untuk kelas ini di hari tersebut

      const scheduleData = snap.docs[0].data(); 
      const slots = (Array.isArray(scheduleData.slotDefs) && scheduleData.slotDefs.length > 0)
        ? scheduleData.slotDefs
        : getScheduleSlots(targetDayName, className as string);

      // Mulai membangun struktur HTML Email
      let scheduleHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background-color: #07364B; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h2 style="color: #ffffff; margin: 0;">Portal Belajar Sahil</h2>
          </div>
          <div style="padding: 20px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
            <p>Assalamu'alaikum, berikut adalah pengingat jadwal pelajaran antum untuk hari <strong>${targetDayName}</strong>:</p>
            <table style="width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px;">
              <thead>
                <tr style="background-color: #f8fafc; text-align: left;">
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Waktu</th>
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Mata Pelajaran</th>
                  <th style="padding: 12px; border: 1px solid #e2e8f0; color: #475569;">Pengajar</th>
                </tr>
              </thead>
              <tbody>
      `;

      let hasSubjects = false;

      slots.forEach(slot => {
        const data = scheduleData.slots?.[slot.id];
        if (data && data.subject) {
          hasSubjects = true;
          scheduleHtml += `
            <tr>
              <td style="padding: 12px; border: 1px solid #e2e8f0; white-space: nowrap;">${slot.time}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0;"><strong>${data.subject}</strong></td>
              <td style="padding: 12px; border: 1px solid #e2e8f0;">${data.teacher}</td>
            </tr>
          `;
        }
      });

      scheduleHtml += `
              </tbody>
            </table>
            
            <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center;">
              <p>Mohon siapkan buku catatan dan tugas jika ada.</p>
              <p><em>Pesan ini dikirim secara otomatis oleh bot sistem Portal Sahil. Mohon tidak membalas email ini.</em></p>
            </div>
          </div>
        </div>
      `;

      if (!hasSubjects) continue; // Skip jika hari itu kosong semua (misal hanya istirahat)

      // Cari siswa di kelas ini yang punya email
      const targetStudents = students.filter(s => s.className === className);
      
      for (const student of targetStudents) {
        const mailOptions = {
          from: `"Admin Portal Sahil" <${process.env.EMAIL_USER}>`,
          to: student.email,
          subject: `📚 Pengingat Jadwal Pelajaran ${targetDayName} - ${className}`,
          html: scheduleHtml // Menggunakan HTML yang sudah disusun
        };

        // Kumpulkan promise pengiriman
        emailPromises.push(transporter.sendMail(mailOptions));
      }
    }

    // Tunggu semua pengiriman email selesai
    const results = await Promise.allSettled(emailPromises);
    const successful = results.filter(r => r.status === "fulfilled").length;
    const failed = results.filter(r => r.status === "rejected").length;

    const stats = {
      total_attempted: emailPromises.length,
      successful,
      failed
    };

    // Tandai status 'completed' di cron_logs
    await setDoc(lockDocRef, {
      target: targetClassPrefix,
      targetDayName,
      targetDate: targetDateStr,
      status: "completed",
      completedAt: new Date().toISOString(),
      stats,
      isForce,
    }, { merge: true });

    return NextResponse.json({ 
      success: true, 
      message: `Tugas Cron selesai untuk siswa ${targetClassPrefix.toUpperCase()}.`,
      targetDate: targetDateStr,
      stats
    });

  } catch (error: any) {
    console.error("Cron Reminder Error:", error);
    try {
      if (lockDocRef) {
        await setDoc(lockDocRef, {
          status: "failed",
          failedAt: new Date().toISOString(),
          error: error.message || "Unknown error",
        }, { merge: true });
      }
    } catch (_) {}
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
