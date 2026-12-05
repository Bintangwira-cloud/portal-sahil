import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { collection, query, where, getDocs, doc, updateDoc, deleteField, limit } from "firebase/firestore";
import bcrypt from "bcryptjs";
import { signSessionToken, AUTH_COOKIE_NAME, SessionUser } from "@/lib/server/jwt";
import { z } from "zod";

const loginSchema = z.object({
  username: z.string().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi")
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = loginSchema.safeParse(body);
    
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { username, password } = parseResult.data;
    const cleanUsername = username.trim();
    const cleanUsernameLower = cleanUsername.toLowerCase();

    const db = getServerDb();
    const usersRef = collection(db, "users");

    // 1. Precise indexed query by usernameLower first
    let userDoc: any = null;
    let userData: any = null;

    const lowerQuery = query(usersRef, where("usernameLower", "==", cleanUsernameLower), limit(1));
    const lowerSnap = await getDocs(lowerQuery);

    if (!lowerSnap.empty) {
      userDoc = lowerSnap.docs[0];
      userData = userDoc.data();
    } else {
      // Fallback query for existing database records where usernameLower has not yet been populated
      const exactQuery = query(usersRef, where("username", "==", cleanUsername), limit(1));
      const exactSnap = await getDocs(exactQuery);
      
      if (!exactSnap.empty) {
        userDoc = exactSnap.docs[0];
        userData = userDoc.data();
      }
    }

    // Zero full-table scan fallback: If not found by indexed queries, reject immediately
    if (!userDoc || !userData) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 }
      );
    }

    // 2. Verify password securely
    let isPasswordValid = false;

    if (userData.passwordHash) {
      isPasswordValid = await bcrypt.compare(password, userData.passwordHash);
    } else if (userData.password) {
      // Legacy plaintext comparison during transition grace window
      isPasswordValid = (userData.password.trim() === password.trim()) || (userData.password === password);
      
      // Auto-migrate legacy user to bcrypt hash and add usernameLower seamlessly on successful login
      if (isPasswordValid) {
        try {
          const newHash = await bcrypt.hash(password, 10);
          const userDocRef = doc(db, "users", userDoc.id);
          await updateDoc(userDocRef, {
            passwordHash: newHash,
            usernameLower: cleanUsernameLower,
            password: deleteField() // Remove plaintext password from database!
          });
        } catch (updateErr) {
          console.error("Auto-hash migration warning:", updateErr);
        }
      }
    }

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 }
      );
    }

    // 3. Build sanitized session user (never return passwords or password hashes!)
    const sessionUser: SessionUser = {
      id: userDoc.id,
      username: userData.username || cleanUsername,
      name: userData.name || cleanUsername,
      role: userData.role || "siswa",
      className: userData.className || undefined,
      category: userData.category || undefined,
      email: userData.email || undefined,
      phone: userData.phone || undefined,
      address: userData.address || undefined,
      birthDate: userData.birthDate || undefined,
      gender: userData.gender || undefined,
      isWaliKelas: Boolean(userData.isWaliKelas || userData.role === "wali_kelas"),
      waliKelasFor: userData.waliKelasFor || userData.className || undefined
    };

    // 4. Sign JWT session token
    const token = await signSessionToken(sessionUser);

    // 5. Create secure HTTP-only response
    const response = NextResponse.json({
      success: true,
      user: sessionUser
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return response;
  } catch (error: any) {
    console.error("Login API error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
