import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getWIBTimeHourMinute } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Hanya Admin yang memiliki akses mengubah status kehadiran." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { id, studentId, studentName, className, category, date, status, time, note } = body;

    if (!studentId || !date || !status) {
      return NextResponse.json({ error: "Data studentId, date, dan status wajib diisi." }, { status: 400 });
    }

    const validStatuses = ["hadir", "hadir_rekaman", "terlambat", "izin", "sakit", "alpa"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: `Status ${status} tidak valid. Pilihan: ${validStatuses.join(", ")}` }, { status: 400 });
    }

    const db = getServerDb();
    const timeWIB = time || getWIBTimeHourMinute();
    const now = Date.now();

    // If an existing doc id is provided and not synthetic (not starting with 'alpa-' or 'leave-')
    if (id && !id.startsWith("alpa-") && !id.startsWith("leave-")) {
      const docRef = doc(db, "attendance", id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        await updateDoc(docRef, {
          status,
          note: note !== undefined ? note : (snap.data().note || ""),
          time: timeWIB,
          updatedAt: now,
          updatedBy: sessionUser.name || "Admin",
          markedBy: "admin",
        });
        return NextResponse.json({
          success: true,
          message: "Data kehadiran berhasil diperbarui.",
          id
        });
      }
    }

    // Otherwise create or upsert using the standard document ID: `${studentId}_${date}`
    const targetDocId = `${studentId}_${date}`;
    const docRef = doc(db, "attendance", targetDocId);

    const docData: Record<string, any> = {
      studentId,
      date,
      status,
      time: timeWIB,
      note: note || "",
      timestamp: now,
      updatedAt: now,
      markedBy: "admin",
      updatedBy: sessionUser.name || "Admin",
    };

    if (studentName) docData.studentName = studentName;
    if (className) docData.className = className;
    if (category) docData.category = category;

    await setDoc(docRef, docData, { merge: true });

    return NextResponse.json({
      success: true,
      message: "Data kehadiran berhasil disimpan.",
      id: targetDocId
    });
  } catch (error: any) {
    console.error("Error in /api/admin/attendance/update:", error);
    return NextResponse.json({ error: error.message || "Gagal memperbarui status kehadiran." }, { status: 500 });
  }
}
