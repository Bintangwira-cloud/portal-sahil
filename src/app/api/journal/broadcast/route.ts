import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getWIBDateString } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    if (sessionUser.role !== "guru" && sessionUser.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya asatidzah dan admin yang berwenang membagikan jurnal ke grup kelas." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const {
      id,
      date,
      className,
      category,
      subject,
      chapter,
      topic,
      pageOrAyah,
      attendanceCount,
      notes,
      teacherName,
      mediaUrl,
      mediaLinks,
      durationStr,
    } = body;

    if (!className || !subject) {
      return NextResponse.json(
        { success: false, error: "Nama kelas dan mata pelajaran wajib diisi." },
        { status: 400 }
      );
    }

    const payload = {
      id: id || "",
      date: date || getWIBDateString(),
      className,
      category: category || "",
      subject,
      chapter: chapter || topic || "",
      topic: topic || chapter || "",
      pageOrAyah: pageOrAyah || "",
      attendanceCount: attendanceCount ? Number(attendanceCount) : 0,
      notes: notes || "",
      teacherName: teacherName || sessionUser.name,
      mediaUrl: mediaUrl || "",
      mediaLinks: Array.isArray(mediaLinks) ? mediaLinks : [],
      durationStr: durationStr || "",
    };

    const botBaseUrl = (process.env.WA_BOT_URL || "https://sahil-wa-bot.onrender.com").replace(/\/$/, "");

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const botRes = await fetch(`${botBaseUrl}/broadcast-journal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await botRes.json().catch(() => ({}));

      if (!botRes.ok) {
        return NextResponse.json(
          {
            success: false,
            status: botRes.status,
            message: data.error || data.message || "Gagal mengirim pesan ke WhatsApp Bot.",
            details: data,
          },
          { status: botRes.status }
        );
      }

      return NextResponse.json({
        success: true,
        message: data.message || "Laporan jurnal berhasil dikirim ke Grup WhatsApp Kelas!",
        groupName: data.groupName,
        groupJid: data.groupJid,
      });
    } catch (botErr: any) {
      console.warn("Koneksi ke WA Bot gagal:", botErr?.message || botErr);
      return NextResponse.json(
        {
          success: false,
          offline: true,
          error: "Server WhatsApp Bot sedang tidak merespons atau offline.",
        },
        { status: 504 }
      );
    }
  } catch (err: any) {
    console.error("Terjadi error pada route journal broadcast:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error." },
      { status: 500 }
    );
  }
}
