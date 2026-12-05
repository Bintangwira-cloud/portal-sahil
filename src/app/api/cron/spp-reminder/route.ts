import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getServerDb } from "@/lib/server/db";
import { collection, query, where, getDocs, doc, getDoc, setDoc } from "firebase/firestore";
import { getWIBDate } from "@/lib/utils/date";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

interface CronLogDoc {
  month?: string;
  status: "running" | "completed" | "failed";
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  sentCount?: number;
  error?: string;
  isForce?: boolean;
}

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const isForce = searchParams.get("force") === "true";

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
    return NextResponse.json({ error: "Kredensial email belum diatur" }, { status: 500 });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const db = getServerDb();
  if (!db) {
    return NextResponse.json({ error: "Database gagal diinisialisasi" }, { status: 500 });
  }

  const now = getWIBDate();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lockDocId = `spp_reminder_${yearMonth}`;
  const lockDocRef = doc(db, "cron_logs", lockDocId);

  try {
    const settingsSnap = await getDoc(doc(db, "settings", "reminders"));
    if (settingsSnap.exists() && settingsSnap.data().isActive === false) {
      return NextResponse.json({ success: true, message: "Sistem pengingat SPP sedang dinonaktifkan." });
    }

    // 0.1 Idempotency Guard (Deduplication Lock Bulanan)
    if (!isForce) {
      const lockSnap = await getDoc(lockDocRef);
      if (lockSnap.exists()) {
        const lockData = lockSnap.data() as CronLogDoc;
        if (lockData.status === "completed") {
          return NextResponse.json({
            success: true,
            skipped: true,
            message: `Pengingat SPP untuk bulan ${yearMonth} sudah berhasil dikirim sebelumnya. Pengiriman duplikat diabaikan (Idempotent).`,
            sentAt: lockData.completedAt || lockData.startedAt,
            sentCount: lockData.sentCount || 0,
          });
        }
        if (lockData.status === "running" && lockData.startedAt) {
          const startedTime = new Date(lockData.startedAt).getTime();
          if (Date.now() - startedTime < 10 * 60 * 1000) {
            return NextResponse.json({
              success: true,
              skipped: true,
              message: `Pengingat SPP bulan ${yearMonth} sedang dalam proses pengiriman pada instance lain. Menghindari tumpang-tindih.`,
            });
          }
        }
      }
    }

    // Tandai status 'running' di cron_logs
    await setDoc(lockDocRef, {
      month: yearMonth,
      status: "running",
      startedAt: new Date().toISOString(),
      isForce,
    }, { merge: true });

    // 1. Ambil SEMUA tagihan yang masih berstatus 'Aktif' (Belum Lunas) dari koleksi 'invoices'
    const invoicesSnap = await getDocs(
      query(collection(db, "invoices"), where("status", "==", "Aktif"))
    );

    if (invoicesSnap.empty) {
      return NextResponse.json({ success: true, message: "Alhamdulillah, tidak ada tagihan aktif yang menunggak." });
    }

    // 2. Kelompokkan invoice aktif berdasarkan studentId
    const pendingByStudent = new Map<string, any[]>();
    invoicesSnap.docs.forEach(d => {
      const inv = { id: d.id, ...d.data() } as any;
      if (inv.studentId) {
        if (!pendingByStudent.has(inv.studentId)) {
          pendingByStudent.set(inv.studentId, []);
        }
        pendingByStudent.get(inv.studentId)!.push(inv);
      }
    });

    // 3. Ambil data siswa
    const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "siswa")));
    const students = usersSnap.docs.map(d => ({ id: d.id, ...d.data() } as any));

    const emailsToSend = [];

    for (const [studentId, invoices] of Array.from(pendingByStudent.entries())) {
      const student = students.find(s => s.id === studentId);
      if (!student || !student.email || student.receiveReminders === false) {
        continue;
      }

      const totalAmount = invoices.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const invoiceListHtml = invoices.map(item => `
        <li style="margin-bottom: 8px;">
          <strong>${item.itemName || item.type || 'Tagihan Akademik'}</strong>: 
          Rp ${(Number(item.amount) || 0).toLocaleString('id-ID')}
          ${item.dueDate ? `<span style="color: #64748b; font-size: 12px;"> (Jatuh Tempo: ${item.dueDate})</span>` : ''}
        </li>
      `).join('');

      const mailOptions = {
        from: `"Portal Sahabat Ilmu" <${process.env.EMAIL_USER}>`,
        to: student.email,
        subject: `[Pemberitahuan Tagihan] Rincian Administrasi Sahabat Ilmu - ${student.name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; rounded: 16px; background-color: #ffffff;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h2 style="color: #07364B; margin: 0;">Portal Akademik Sahabat Ilmu</h2>
              <p style="color: #64748b; margin-top: 4px; font-size: 14px;">Pengingat Tagihan & Administrasi Siswa</p>
            </div>
            
            <p>Assalamu'alaikum Warahmatullahi Wabarakatuh,</p>
            <p>Yth. Wali Murid / Ananda <strong>${student.name}</strong> (${student.className || 'Siswa'}),</p>
            
            <p>Berikut adalah rincian tagihan administrasi yang berstatus aktif dan belum terselesaikan:</p>
            
            <div style="background-color: #f8fafc; padding: 16px; border-radius: 12px; margin: 16px 0; border: 1px solid #e2e8f0;">
              <ul style="padding-left: 20px; margin: 0; color: #1e293b; font-size: 14px;">
                ${invoiceListHtml}
              </ul>
              <div style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-weight: bold; font-size: 15px; color: #0f172a; text-align: right;">
                Total: Rp ${totalAmount.toLocaleString('id-ID')}
              </div>
            </div>
            
            <p style="font-size: 13px; color: #64748b;">
              Mohon abaikan email ini jika Anda telah melakukan konfirmasi pembayaran kepada pihak bendahara sekolah.
            </p>
            
            <div style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #94a3b8; text-align: center;">
              Sahabat Ilmu & Ma'had Ta'shil Ilmu • Automated SPP Reminder
            </div>
          </div>
        `
      };

      emailsToSend.push(transporter.sendMail(mailOptions));
    }

    await Promise.all(emailsToSend);

    // Tandai status 'completed' di cron_logs
    await setDoc(lockDocRef, {
      month: yearMonth,
      status: "completed",
      completedAt: new Date().toISOString(),
      sentCount: emailsToSend.length,
      isForce,
    }, { merge: true });

    return NextResponse.json({
      success: true,
      month: yearMonth,
      sentCount: emailsToSend.length,
      message: `Berhasil mengirimkan pengingat kepada ${emailsToSend.length} siswa yang memiliki tagihan aktif untuk bulan ${yearMonth}.`
    });

  } catch (error: any) {
    console.error("Cron SPP error:", error);
    try {
      if (lockDocRef) {
        await setDoc(lockDocRef, {
          status: "failed",
          failedAt: new Date().toISOString(),
          error: error.message || "Unknown error",
        }, { merge: true });
      }
    } catch (_) {}
    return NextResponse.json({ error: error.message || "Gagal memproses cron SPP" }, { status: 500 });
  }
}
