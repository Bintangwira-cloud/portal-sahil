import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc, updateDoc, deleteField } from "firebase/firestore";
import bcrypt from "bcryptjs";
import { z } from "zod";

const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "Password lama wajib diisi"),
  newPassword: z.string().min(6, "Password baru minimal 6 karakter")
});

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ error: "Sesi telah berakhir. Silakan login kembali." }, { status: 401 });
    }

    const sessionUser = await verifySessionToken(token);
    if (!sessionUser) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const parseResult = changePasswordSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { oldPassword, newPassword } = parseResult.data;

    const db = getServerDb();
    const userRef = doc(db, "users", sessionUser.id);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    const userData = userSnap.data();
    let isOldMatch = false;

    if (userData.passwordHash) {
      isOldMatch = await bcrypt.compare(oldPassword, userData.passwordHash);
    } else if (userData.password) {
      isOldMatch = (userData.password.trim() === oldPassword.trim()) || (userData.password === oldPassword);
    }

    if (!isOldMatch) {
      return NextResponse.json({ error: "Password lama salah!" }, { status: 400 });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await updateDoc(userRef, {
      passwordHash: newHash,
      usernameLower: (userData.username || sessionUser.username).toLowerCase().trim(),
      password: deleteField()
    });

    return NextResponse.json({ success: true, message: "Password berhasil diperbarui!" });
  } catch (error: any) {
    console.error("Change password error:", error);
    return NextResponse.json({ error: "Gagal memperbarui password." }, { status: 500 });
  }
}
