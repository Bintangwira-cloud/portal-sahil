import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  setDoc,
  doc,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import bcrypt from "bcryptjs";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

export const dynamic = "force-dynamic";

interface TahsinaParticipantSeed {
  name: string;
  username: string;
  phone: string;
  className: "Tahsina - Pra I'dad A" | "Tahsina - Pra I'dad B";
  session: "Sesi Pagi (09.00 - 10.30 WIB)" | "Sesi Sore (15.30 - 17.00 WIB)";
  notes: string;
}

const TAHSINA_PARTICIPANTS: TahsinaParticipantSeed[] = [
  // Kelas Pra I'dad A (Senin & Jumat)
  {
    name: "Dian Nurhadiyanti (Dian)",
    username: "tahsina.dian",
    phone: "081477040071",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Sore (15.30 - 17.00 WIB)",
    notes: "Usia: 45 thn | Pendidikan: S1 | Pekerjaan: Jual online masakan rumahan",
  },
  {
    name: "Kurniati Silvana",
    username: "tahsina.kurniati",
    phone: "081325768399",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Sore (15.30 - 17.00 WIB)",
    notes: "Usia: 60 thn | Pendidikan: D3 | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Riwayati (Ari)",
    username: "tahsina.riwayati",
    phone: "08995009007",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 31 thn | Pendidikan: SMP | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Astuti Handayani (Asti)",
    username: "tahsina.astuti",
    phone: "081391197791",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 40 thn | Pendidikan: D3 | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Mulyatik",
    username: "tahsina.mulyatik",
    phone: "0895325710418",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 29 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Itsna Amaliatun Khanasah (Itsna)",
    username: "tahsina.itsna",
    phone: "08156939421",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 29 thn | Pendidikan: S2 | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Bu Endang",
    username: "tahsina.endang",
    phone: "085102963125",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 61 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Rahmawati",
    username: "tahsina.rahmawati",
    phone: "082221120599",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 40 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Wahyu Sulistyaningsih",
    username: "tahsina.wahyu",
    phone: "081326579896",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 59 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Nazila Attamimi",
    username: "tahsina.nazila",
    phone: "089609222288",
    className: "Tahsina - Pra I'dad A",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 30 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },

  // Kelas Pra I'dad B (Rabu & Kamis)
  {
    name: "Veronika Indah Yuliati",
    username: "tahsina.veronika",
    phone: "082326208365",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Sore (15.30 - 17.00 WIB)",
    notes: "Usia: 52 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Dini Yulaecha (Dini)",
    username: "tahsina.dini",
    phone: "081392141909",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Sore (15.30 - 17.00 WIB)",
    notes: "Usia: 42 thn | Pendidikan: S1 | Pekerjaan: Tenaga kesehatan",
  },
  {
    name: "Fitriantini Indah Sari (Ummu Arumi Ahza)",
    username: "tahsina.fitriantini",
    phone: "087838542875",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Sore (15.30 - 17.00 WIB)",
    notes: "Usia: 44 thn | Pendidikan: S1 | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Yuni Wulandari",
    username: "tahsina.yuni",
    phone: "087872394725",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Sore (15.30 - 17.00 WIB)",
    notes: "Usia: 51 thn | Pendidikan: S1 | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Siti Khanif",
    username: "tahsina.sitikhanif",
    phone: "6285729399029",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 45 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Nina Dian Surya",
    username: "tahsina.nina",
    phone: "081575777100",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 47 thn | Pendidikan: SMA/STM | Pekerjaan: Ibu Rumah Tangga",
  },
  {
    name: "Robbi Sriawan / Uti",
    username: "tahsina.robbi",
    phone: "089608553807",
    className: "Tahsina - Pra I'dad B",
    session: "Sesi Pagi (09.00 - 10.30 WIB)",
    notes: "Usia: 58 thn | Pendidikan: S1 | Pekerjaan: Ibu Rumah Tangga",
  },
];

export async function GET(req: NextRequest) {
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
    return NextResponse.json(
      { error: "Unauthorized. Fitur ini hanya untuk Administrator." },
      { status: 401 }
    );
  }

  const db = getServerDb();
  if (!db) {
    return NextResponse.json({ error: "Database tidak tersedia" }, { status: 500 });
  }

  try {
    const usersRef = collection(db, "users");
    const defaultPasswordHash = await bcrypt.hash("tahsina2026", 10);
    const teacherPasswordHash = await bcrypt.hash("azizah.tahsina", 10);

    let teacherCreated = false;
    const teacherSnap = await getDocs(
      query(usersRef, where("usernameLower", "==", "azizah.tahsina"), limit(1))
    );
    if (teacherSnap.empty) {
      await addDoc(usersRef, {
        name: "Ustadzah Azizah",
        username: "azizah.tahsina",
        usernameLower: "azizah.tahsina",
        passwordHash: teacherPasswordHash,
        role: "pengajar_tahsina",
        category: "Tahsina",
        className: "Tahsina - Pra I'dad A",
        waliKelasFor: "Tahsina - Pra I'dad A",
        isWaliKelas: false,
        receiveReminders: true,
        createdAt: Date.now(),
        createdAtTimestamp: serverTimestamp(),
      });
      teacherCreated = true;
    }

    const createdParticipants: string[] = [];
    const skippedParticipants: string[] = [];

    for (const p of TAHSINA_PARTICIPANTS) {
      const uLower = p.username.toLowerCase();
      const existing = await getDocs(
        query(usersRef, where("usernameLower", "==", uLower), limit(1))
      );
      if (!existing.empty) {
        skippedParticipants.push(p.name);
        continue;
      }

      await addDoc(usersRef, {
        name: p.name,
        username: p.username,
        usernameLower: uLower,
        passwordHash: defaultPasswordHash,
        role: "siswa",
        category: "Tahsina",
        className: p.className,
        phone: p.phone,
        gender: "P",
        session: p.session,
        notes: p.notes,
        createdAt: Date.now(),
        createdAtTimestamp: serverTimestamp(),
      });
      createdParticipants.push(p.name);
    }

    const scheduleDefs = [
      { id: "tahsina_a_senin", angkatan: "Tahsina - Pra I'dad A", hari: "Senin" },
      { id: "tahsina_a_jumat", angkatan: "Tahsina - Pra I'dad A", hari: "Jumat" },
      { id: "tahsina_b_rabu", angkatan: "Tahsina - Pra I'dad B", hari: "Rabu" },
      { id: "tahsina_b_kamis", angkatan: "Tahsina - Pra I'dad B", hari: "Kamis" },
    ];

    for (const sch of scheduleDefs) {
      await setDoc(
        doc(db, "schedules", sch.id),
        {
          angkatan: sch.angkatan,
          className: sch.angkatan,
          category: "Tahsina",
          hari: sch.hari,
          slots: {
            tahsina_pagi: {
              subject: "Tahsin Al-Qur'an (Sesi Pagi)",
              teacher: "Ustadzah Azizah",
              time: "09.00 - 10.30 WIB",
            },
            tahsina_sore: {
              subject: "Tahsin Al-Qur'an (Sesi Sore)",
              teacher: "Ustadzah Azizah",
              time: "15.30 - 17.00 WIB",
            },
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    return NextResponse.json({
      success: true,
      teacherCreated,
      createdCount: createdParticipants.length,
      skippedCount: skippedParticipants.length,
      createdParticipants,
      skippedParticipants,
      schedulesSeeded: scheduleDefs.length,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
