import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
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
  const usersSnap = await getDocs(collection(db, "users"));
  const mtiUsers: any[] = [];
  const updates: Promise<any>[] = [];

  for (const userDoc of usersSnap.docs) {
    const d = userDoc.data();
    let newClass = null;
    
    if (d.username && typeof d.username === 'string') {
      if (d.username.endsWith("1")) newClass = "MTI - Angkatan 1";
      else if (d.username.endsWith("2")) newClass = "MTI - Angkatan 2";
      else if (d.username.endsWith("3")) newClass = "MTI - Angkatan 3";
      else if (d.username.endsWith("4")) newClass = "MTI - Angkatan 4";
      else if (d.username.endsWith("5")) newClass = "MTI - Angkatan 5";
      
      const mtiNames = ["Agung", "Bayu", "Fajar", "Ikhwan", "Jishnu", "Rifanzi", "Wahab", "Yudho", "Aditya", "Anton", "Prapto", "Wahyu", "Yoshefa", "Harsanto", "Arif", "Farhan", "Muhammad", "Rofik", "Sujarwoto", "Akhmad", "Lukmanul", "Mohhammad", "Mulyadi", "Nur", "Rohmat", "Sulistyo", "Mokhamad", "Nadita", "Jati", "Dwi", "Helmy", "Zaenal", "Ossy"];
      const isMtiName = d.name && mtiNames.some(n => d.name.includes(n));
      
      if (newClass && isMtiName && d.className !== newClass) {
         mtiUsers.push({ id: userDoc.id, name: d.name, oldClass: d.className, newClass });
         updates.push(updateDoc(doc(db, "users", userDoc.id), { className: newClass }));
      }
    }
  }

  await Promise.all(updates);

  return NextResponse.json({
    totalFixed: updates.length,
    fixedUsers: mtiUsers
  });
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed. Use POST with admin authorization." }, { status: 405 });
}
