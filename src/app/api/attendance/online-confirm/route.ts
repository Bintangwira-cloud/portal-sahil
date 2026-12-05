import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, setDoc, updateDoc, increment } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getWIBTimeHourMinute } from "@/lib/utils/date";
import { normalizeClassName } from "@/lib/constants";
import { resolveMtiAttendanceRecord } from "@/lib/utils/mti-attendance";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json(
        { error: "Sesi telah berakhir atau tidak valid. Silakan masuk kembali." },
        { status: 401 }
      );
    }

    if (sessionUser.role !== "siswa" && sessionUser.role !== "admin") {
      return NextResponse.json(
        { error: "Hanya akun santri atau pengurus yang dapat mengonfirmasi kehadiran rekaman." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { journalId, date, faedah, isSworn } = body;

    if (!journalId || typeof journalId !== "string") {
      return NextResponse.json({ error: "ID jurnal pembelajaran wajib disertakan." }, { status: 400 });
    }

    if (!date || typeof date !== "string") {
      return NextResponse.json({ error: "Tanggal pembelajaran wajib disertakan." }, { status: 400 });
    }

    if (!faedah || typeof faedah !== "string" || faedah.trim().length < 5) {
      return NextResponse.json(
        { error: "Harap tuliskan ringkasan atau faedah materi yang telah antum simak (minimal 5 karakter)." },
        { status: 400 }
      );
    }

    if (!isSworn) {
      return NextResponse.json(
        { error: "Harap centang sumpah kejujuran bahwa antum telah menyimak rekaman materi dengan seksama." },
        { status: 400 }
      );
    }

    const db = getServerDb();

    // 1. Verifikasi Jurnal KBM
    const journalRef = doc(db, "daily_progress", journalId);
    const journalSnap = await getDoc(journalRef);
    if (!journalSnap.exists()) {
      return NextResponse.json({ error: "Jurnal pembelajaran tidak ditemukan." }, { status: 404 });
    }

    const journalData = journalSnap.data();
    const canonicalClass = normalizeClassName(sessionUser.className || journalData.className || "");
    const timeWIB = getWIBTimeHourMinute();

    // 2. Cek Dokumen Kehadiran Harian Siswa
    const attDocId = `${sessionUser.id}_${date}`;
    const attRef = doc(db, "attendance", attDocId);
    const attSnap = await getDoc(attRef);
    const existingAtt = attSnap.exists() ? attSnap.data() : null;
    const resolvedExisting = resolveMtiAttendanceRecord(existingAtt);
    const wasAlreadyPresent =
      resolvedExisting.unifiedStatus === "hadir" || resolvedExisting.unifiedStatus === "hadir_rekaman";

    const nextResolved = resolveMtiAttendanceRecord({
      ...(existingAtt || {}),
      selfStatus: "hadir_rekaman",
    });

    const now = Date.now();
    // 3. Simpan / Perbarui Presensi Kehadiran (tanpa menghapus offlineStatus guru jika ada)
    const attendancePayload = {
      studentId: sessionUser.id,
      studentName: sessionUser.name,
      category: sessionUser.category || journalData.category || "MTI",
      className: canonicalClass,
      date: date,
      time: timeWIB,
      timestamp: existingAtt?.timestamp || now,
      status: nextResolved.unifiedStatus,
      selfStatus: "hadir_rekaman",
      selfTime: `${timeWIB} WIB`,
      selfTimestamp: now,
      triangulation: nextResolved.triangulation,
      note: `Faedah Rekaman: ${faedah.trim()}`,
      recordedBy:
        nextResolved.triangulation === "terverifikasi" ? "triangulasi_guru_siswa" : "online_listening",
      journalId: journalId,
      updatedAt: now,
    };

    await setDoc(attRef, attendancePayload, { merge: true });

    // 4. Catat Log Santri Penyimak di koleksi pelacak
    const listenerDocId = `${journalId}_${sessionUser.id}`;
    const listenerRef = doc(db, "daily_progress_listeners", listenerDocId);
    await setDoc(
      listenerRef,
      {
        journalId,
        studentId: sessionUser.id,
        studentName: sessionUser.name,
        className: canonicalClass,
        category: sessionUser.category || "MTI",
        date,
        listenedAt: Date.now(),
        faedah: faedah.trim(),
      },
      { merge: true }
    );

    // 5. Update Counter Kehadiran di Jurnal jika sebelumnya belum tercatat hadir
    if (!wasAlreadyPresent) {
      try {
        await updateDoc(journalRef, {
          attendanceCount: increment(1),
          onlineListenersCount: increment(1),
        });
      } catch (countErr) {
        console.error("Non-fatal: Gagal update counter attendance jurnal:", countErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Alhamdulillah, kehadiran antum via rekaman kajian berhasil dicatat!",
      status: "hadir_rekaman",
      data: attendancePayload,
    });
  } catch (error: any) {
    console.error("Error online attendance confirmation:", error);
    return NextResponse.json(
      { error: error.message || "Gagal memproses konfirmasi kehadiran rekaman." },
      { status: 500 }
    );
  }
}
