import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { collection, addDoc, doc, setDoc } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { normalizeClassName } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 });
    }

    if (sessionUser.role !== "siswa" && sessionUser.role !== "wali_murid" && sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { startDate, endDate, reason, description } = body;

    if (!startDate || !endDate || !reason) {
      return NextResponse.json({ error: "Tanggal mulai, tanggal selesai, dan alasan izin wajib diisi." }, { status: 400 });
    }

    const db = getServerDb();
    const now = Date.now();
    const canonicalClass = normalizeClassName(sessionUser.className || "Umum");
    const isMTI = sessionUser.category === "MTI" || canonicalClass.includes("MTI") || canonicalClass.includes("Marwah");
    const targetCategory = sessionUser.category || (isMTI ? "MTI" : "SMA");
    const leaveType = reason.toLowerCase().includes("sakit") ? "sakit" : "izin";

    // 1. Create leave_requests document
    const leaveDocRef = await addDoc(collection(db, "leave_requests"), {
      studentId: sessionUser.id,
      studentName: sessionUser.name,
      category: targetCategory,
      className: canonicalClass,
      startDate,
      endDate,
      type: leaveType,
      reason: leaveType,
      description: description || "",
      status: "pending",
      timestamp: now,
      createdAt: now,
    });

    // 2. Synchronize with attendance collection
    const sDate = new Date(startDate);
    const eDate = new Date(endDate);
    const oneDayMs = 24 * 60 * 60 * 1000;
    const daysDiff = Math.max(0, Math.round((eDate.getTime() - sDate.getTime()) / oneDayMs));
    const daysCount = Math.min(daysDiff + 1, 14);

    for (let i = 0; i < daysCount; i++) {
      const curD = new Date(sDate.getTime() + i * oneDayMs);
      const y = curD.getFullYear();
      const m = String(curD.getMonth() + 1).padStart(2, "0");
      const d = String(curD.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${d}`;
      const attDocId = `${sessionUser.id}_${dateStr}`;
      const attRef = doc(db, "attendance", attDocId);

      await setDoc(attRef, {
        studentId: sessionUser.id,
        studentName: sessionUser.name,
        className: canonicalClass,
        category: targetCategory,
        date: dateStr,
        status: leaveType,
        note: `[Pengajuan ${leaveType === "sakit" ? "Sakit" : "Izin"}] ${description || ""}`.trim(),
        time: "07:30",
        timestamp: now,
        markedBy: "siswa_izin_pending",
      }, { merge: true });
    }

    return NextResponse.json({
      success: true,
      message: "Pengajuan izin berhasil dikirim dan disinkronkan ke kehadiran.",
      leaveId: leaveDocRef.id,
    });
  } catch (error: any) {
    console.error("Leave submission error:", error);
    return NextResponse.json({ error: error.message || "Gagal mengajukan izin." }, { status: 500 });
  }
}
