import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import { collection, getDocs, addDoc, query, where } from "firebase/firestore";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";
import bcrypt from "bcryptjs";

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

  try {
    const attSnap = await getDocs(collection(db, "attendance"));
    const studentsMap = new Map<string, string>();

    attSnap.docs.forEach(doc => {
      const data = doc.data();
      if (data.studentName && data.className) {
        studentsMap.set(data.studentName, data.className);
      }
    });

    const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "siswa")));
    const existingNames = new Set<string>();
    const existingUsernames = new Set<string>();

    usersSnap.docs.forEach(doc => {
      const data = doc.data();
      if (data.name) existingNames.add(data.name.toLowerCase());
      if (data.username) existingUsernames.add(data.username.toLowerCase());
    });

    const createdUsers = [];

    for (const [name, className] of Array.from(studentsMap.entries())) {
      if (!existingNames.has(name.toLowerCase())) {
        const firstWord = name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
        let username = firstWord;
        let counter = 1;
        
        while (existingUsernames.has(username)) {
          username = `${firstWord}${counter}`;
          counter++;
        }

        existingUsernames.add(username);

        // Secure password hashing
        const passwordHash = await bcrypt.hash(username, 10);

        const newUser = {
          username: username,
          usernameLower: username.toLowerCase(),
          passwordHash: passwordHash,
          name: name,
          role: "siswa",
          className: className,
          createdAt: Date.now()
        };

        const docRef = await addDoc(collection(db, "users"), newUser);
        createdUsers.push({ id: docRef.id, username, name, className });
        existingNames.add(name.toLowerCase());
      }
    }

    return NextResponse.json({
      message: "Sukses membuat akun siswa",
      totalCreated: createdUsers.length,
      users: createdUsers
    });

  } catch (error: any) {
    console.error("Error creating students:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed. Use POST with admin authorization." }, { status: 405 });
}
