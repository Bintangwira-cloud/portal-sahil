import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { collection, getDocs, writeBatch, doc, deleteField } from "firebase/firestore";
import bcrypt from "bcryptjs";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    // 1. Authorization check: Admin cookie OR Secret Token
    const authHeader = req.headers.get("authorization");
    const secret = process.env.CRON_SECRET;
    let isAuthorized = Boolean(secret && authHeader === `Bearer ${secret}`);

    if (!isAuthorized) {
      const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
      if (token) {
        const user = await verifySessionToken(token);
        if (user && user.role === "admin") {
          isAuthorized = true;
        }
      }
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const db = getServerDb();
    const usersSnap = await getDocs(collection(db, "users"));

    let migratedCount = 0;
    let alreadyHashedCount = 0;

    let batch = writeBatch(db);
    let operationCount = 0;
    const batchPromises = [];

    for (const userDoc of usersSnap.docs) {
      const data = userDoc.data();
      const rawUsername = String(data.username || "").trim();
      const usernameLower = rawUsername.toLowerCase();
      
      const needsUsernameLower = data.usernameLower !== usernameLower;
      const needsPasswordHash = !data.passwordHash && data.password;

      if (needsUsernameLower || needsPasswordHash) {
        const updates: Record<string, any> = {};

        if (needsUsernameLower) {
          updates.usernameLower = usernameLower;
        }

        if (needsPasswordHash) {
          const rawPassword = String(data.password).trim();
          const hash = await bcrypt.hash(rawPassword, 10);
          updates.passwordHash = hash;
          updates.password = deleteField();
          migratedCount++;
        } else {
          alreadyHashedCount++;
        }

        batch.update(doc(db, "users", userDoc.id), updates);
        operationCount++;

        if (operationCount >= 400) {
          batchPromises.push(batch.commit());
          batch = writeBatch(db);
          operationCount = 0;
        }
      } else {
        alreadyHashedCount++;
      }
    }

    if (operationCount > 0) {
      batchPromises.push(batch.commit());
    }

    await Promise.all(batchPromises);

    return NextResponse.json({
      success: true,
      totalUsers: usersSnap.docs.length,
      migratedCount,
      alreadyHashedCount,
      message: `Berhasil memigrasikan ${migratedCount} akun ke Bcrypt hash.`
    });
  } catch (error: any) {
    console.error("Migration error:", error);
    return NextResponse.json({ error: error.message || "Gagal migrasi password" }, { status: 500 });
  }
}
