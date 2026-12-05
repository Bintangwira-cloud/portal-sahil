import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { collection, getDocs, writeBatch } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  // Authorization check: Admin only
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
  const log: string[] = [];
  
  try {
    const snap = await getDocs(collection(db, "users"));
    let batch = writeBatch(db);
    let count = 0;
    
    for (const d of snap.docs) {
      const data = d.data();
      if (data.role === 'siswa' && data.username) {
        const match = data.username.match(/([1-5])$/);
        if (match) {
          const angkatan = match[1];
          batch.update(d.ref, {
            category: "MTI",
            className: `Angkatan ${angkatan}`
          });
          count++;
          log.push(`Fixed MTI: ${data.username} -> Angkatan ${angkatan}`);
        }
      }
    }
    
    if (count > 0) {
      await batch.commit();
    }
    log.push(`Total fixed: ${count}`);
    return NextResponse.json({ success: true, log });
  } catch (e: any) {
    return NextResponse.json({ error: e.message, log }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed. Use POST with admin authorization." }, { status: 405 });
}
