import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getWIBDateString, getWIBTimeHourMinute, isLateForSchool } from "@/lib/utils/date";
import { normalizeClassName } from "@/lib/constants";
import { resolveMtiAttendanceRecord } from "@/lib/utils/mti-attendance";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const isSworn = body.isSworn ?? true;
    if (!isSworn) {
      return NextResponse.json({ error: "Harap centang sumpah kehadiran." }, { status: 400 });
    }

    const db = getServerDb();
    const todayWIB = getWIBDateString();
    const timeWIB = getWIBTimeHourMinute();
    const docId = `${sessionUser.id}_${todayWIB}`;

    const existingSnap = await getDoc(doc(db, "attendance", docId));
    const existingData = existingSnap.exists() ? existingSnap.data() : null;
    const resolvedExisting = resolveMtiAttendanceRecord(existingData);

    if (existingSnap.exists() && resolvedExisting.selfStatus !== "belum") {
      return NextResponse.json({
        success: true,
        message: "Anda sudah melakukan absensi mandiri hari ini.",
        data: existingData
      });
    }

    const canonicalClass = normalizeClassName(sessionUser.className || "");
    const isMTI = sessionUser.category === "MTI" || canonicalClass.includes("MTI") || canonicalClass.includes("Marwah");

    // Evaluate lateness using Server WIB time (07.30 cutoff for SMA)
    let status: "hadir" | "terlambat" = "hadir";
    if (!isMTI && isLateForSchool(timeWIB, "07:30")) {
      status = "terlambat";
    }

    const nextResolved = resolveMtiAttendanceRecord({
      ...(existingData || {}),
      selfStatus: "hadir_mandiri",
      status,
    });

    const now = Date.now();
    const attendanceData: Record<string, any> = {
      studentId: sessionUser.id,
      studentName: sessionUser.name,
      category: sessionUser.category || (isMTI ? "MTI" : "SMA"),
      className: canonicalClass,
      date: todayWIB,
      time: timeWIB,
      selfStatus: "hadir_mandiri",
      selfTime: `${timeWIB} WIB`,
      selfTimestamp: now,
      triangulation: nextResolved.triangulation,
      timestamp: existingData?.timestamp || now,
      status: isMTI ? nextResolved.unifiedStatus : status,
      updatedAt: now,
    };

    if (nextResolved.triangulation === "terverifikasi") {
      attendanceData.recordedBy = "triangulasi_guru_siswa";
    }

    await setDoc(doc(db, "attendance", docId), attendanceData, { merge: true });

    return NextResponse.json({
      success: true,
      message:
        nextResolved.triangulation === "terverifikasi"
          ? "Absensi mandiri tercatat & terverifikasi cocok dengan presensi Ustadz di kelas!"
          : isMTI && existingData?.offlineStatus === "alpa"
          ? "Absensi hadir mandiri/online berhasil dicatat."
          : status === "terlambat"
          ? "Absensi tercatat (Terlambat setelah 07.30 WIB)."
          : "Absensi berhasil dicatat (Tepat Waktu).",
      status: attendanceData.status,
      triangulation: nextResolved.triangulation,
      data: attendanceData
    });

  } catch (error: any) {
    console.error("Attendance submission error:", error);
    return NextResponse.json({ error: error.message || "Gagal mencatat absensi" }, { status: 500 });
  }
}
