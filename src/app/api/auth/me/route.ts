import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import { getServerDb } from "@/lib/server/db";
import { doc, getDoc } from "firebase/firestore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const sessionUser = await verifySessionToken(token);
    if (!sessionUser) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    // Optionally fetch freshest profile data from Firestore with 800ms timeout race
    try {
      const db = getServerDb();
      const userDocRef = doc(db, "users", sessionUser.id);
      const userSnap: any = await Promise.race([
        getDoc(userDocRef),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 800))
      ]);

      if (userSnap && userSnap.exists()) {
        const d = userSnap.data();
        const freshUser: SessionUser = {
          id: userSnap.id,
          username: d.username || sessionUser.username,
          nomorInduk: typeof d.nomorInduk === "string" && d.nomorInduk.trim() ? d.nomorInduk.trim() : undefined,
          name: d.name || sessionUser.name,
          role: d.role || sessionUser.role,
          className: d.className || undefined,
          category: d.category || undefined,
          email: d.email || undefined,
          phone: d.phone || undefined,
          address: d.address || undefined,
          birthDate: d.birthDate || undefined,
          gender: d.gender || undefined,
          isWaliKelas: Boolean(d.isWaliKelas || d.role === "wali_kelas"),
          waliKelasFor: d.waliKelasFor || d.className || undefined
        };
        return NextResponse.json({ user: freshUser });
      }
    } catch (dbErr) {
      // Fallback immediately to signed JWT payload if db read fails or times out
    }

    return NextResponse.json({ user: sessionUser });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ user: null }, { status: 401 });
  }
}
