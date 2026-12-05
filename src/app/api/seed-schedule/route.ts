import { NextRequest, NextResponse } from 'next/server';
import { getServerDb } from '@/lib/server/db';
import { doc, setDoc, getDocs, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import bcrypt from 'bcryptjs';
import { AUTH_COOKIE_NAME, verifySessionToken } from '@/lib/server/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  // Authorization check: Admin only or CRON_SECRET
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
    return NextResponse.json({ error: "Unauthorized. Fitur ini hanya untuk Administrator." }, { status: 401 });
  }

  const db = getServerDb();
  if (!db) return NextResponse.json({ error: 'No DB' }, { status: 500 });

  try {
    const results: any = {
      teachersCreated: [],
      teachersExisting: [],
      schedulesCount: 0,
    };

    // -------------------------------------------------------------------------
    // 1. ENSURE ALL TEACHER ACCOUNTS EXIST
    // -------------------------------------------------------------------------
    const teachersToEnsure = [
      {
        code: "UM",
        name: "Ustadzah Maryam Dzubyan, S.E",
        username: "maryam",
        role: "guru",
        category: "SD",
        isTahfidz: true,
        duty: "Wali Kelas & Pengampu Aqidah, Fiqh, B. Indo, Seni, Tahsin, Hadits, Tahfidz"
      },
      {
        code: "US",
        name: "Ustadz Mohammed Shamim Hanif, Lc",
        username: "shamim",
        role: "guru",
        category: "Semua Jenjang",
        isTahfidz: false,
        duty: "Guru Bahasa Arab & Inggris"
      },
      {
        code: "UU",
        name: "Ustadz Muhammad Nur Udin",
        username: "nurudin",
        role: "guru",
        category: "Semua Jenjang",
        isTahfidz: true,
        duty: "Guru Tahfidz dan Bahasa Jawa"
      },
      {
        code: "UN",
        name: "Ustadzah Nisa Taqina, S.Pd",
        username: "nisataqina",
        role: "guru",
        category: "SD",
        isTahfidz: false,
        duty: "Guru Pancasila"
      },
      {
        code: "UJ",
        name: "Ustadz Drs. Sujarwoto",
        username: "sujarwoto",
        role: "guru",
        category: "Semua Jenjang",
        isTahfidz: false,
        duty: "Guru Matematika"
      },
      {
        code: "UA",
        name: "Ustadzah Ayunda Risma Rayisyafitri, S.Or",
        username: "ayunda",
        role: "guru",
        category: "SD",
        isTahfidz: false,
        duty: "Guru Pendidikan Jasmani, Olahraga, Dan Kesehatan (PJOK)"
      },
      {
        code: "UD",
        name: "Ustadzah Farida Nur Azizah",
        username: "faridanur",
        role: "guru",
        category: "SD",
        isTahfidz: true,
        duty: "Guru Tahsin"
      },
      {
        code: "UI",
        name: "Ustadzah Izzul Islami",
        username: "izzulislami",
        role: "guru",
        category: "SD",
        isTahfidz: true,
        duty: "Guru Tahsin"
      },
      {
        code: "UF",
        name: "Ustadz Faiz",
        username: "ustfaiz",
        role: "guru",
        category: "SD",
        isTahfidz: true,
        duty: "Guru Tahfidz"
      }
    ];

    const usersSnap = await getDocs(collection(db, "users"));
    const existingUsers = new Map<string, any>();
    usersSnap.forEach(d => {
      const u = d.data();
      if (u.username) existingUsers.set(u.username.toLowerCase(), { id: d.id, ...u });
      if (u.name) existingUsers.set(u.name.toLowerCase(), { id: d.id, ...u });
    });

    const defaultPasswordHash = await bcrypt.hash("password123", 10);

    for (const t of teachersToEnsure) {
      const hasByUsername = existingUsers.has(t.username.toLowerCase());
      const hasByName = existingUsers.has(t.name.toLowerCase());
      const hasByAlias =
        (t.code === "US" && existingUsers.has("shamim")) ||
        (t.code === "UU" && (existingUsers.has("nurudin") || existingUsers.has("nur udin"))) ||
        (t.code === "UJ" && (existingUsers.has("sujarwoto") || existingUsers.has("sujarwoto3")));

      if (hasByUsername || hasByName || hasByAlias) {
        const found =
          existingUsers.get(t.username.toLowerCase()) ||
          existingUsers.get(t.name.toLowerCase()) ||
          (t.code === "US" ? existingUsers.get("shamim") : null) ||
          (t.code === "UU" ? (existingUsers.get("nurudin") || existingUsers.get("nur udin")) : null) ||
          (t.code === "UJ" ? (existingUsers.get("sujarwoto") || existingUsers.get("sujarwoto3")) : null);

        if (found) {
          // Update category to Semua Jenjang for multi-level teachers
          const userDocRef = doc(db, "users", found.id);
          await setDoc(userDocRef, {
            name: t.name,
            category: t.category,
            duty: t.duty,
            isTahfidz: t.isTahfidz ?? found.isTahfidz ?? false,
            updatedAt: serverTimestamp()
          }, { merge: true });

          results.teachersExisting.push({ name: t.name, username: found.username, id: found.id, category: t.category });
        }
      } else {
        const docRef = await addDoc(collection(db, "users"), {
          name: t.name,
          username: t.username,
          usernameLower: t.username.toLowerCase(),
          passwordHash: defaultPasswordHash,
          role: t.role,
          category: t.category,
          isTahfidz: t.isTahfidz,
          duty: t.duty,
          receiveReminders: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        results.teachersCreated.push({ name: t.name, username: t.username, id: docRef.id });
      }
    }

    // -------------------------------------------------------------------------
    // 2. SD KELAS 1 SCHEDULE (TAHUN AJARAN 2026/2027)
    // -------------------------------------------------------------------------
    const slotDefsSDSeninKamis = [
      { id: "sd_1", name: "Jam 1", time: "07.00 - 07.30 WIB", target: ["SD Kelas 1"] },
      { id: "sd_2", name: "Jam 2", time: "07.30 - 08.00 WIB", target: ["SD Kelas 1"] },
      { id: "sd_3", name: "Jam 3", time: "08.00 - 08.35 WIB", target: ["SD Kelas 1"] },
      { id: "sd_4", name: "Jam 4", time: "08.35 - 09.10 WIB", target: ["SD Kelas 1"] },
      { id: "sd_break", name: "Istirahat", time: "09.10 - 09.30 WIB", target: ["SD Kelas 1"] },
      { id: "sd_5", name: "Jam 5", time: "09.30 - 10.05 WIB", target: ["SD Kelas 1"] },
      { id: "sd_6", name: "Jam 6", time: "10.05 - 10.40 WIB", target: ["SD Kelas 1"] },
      { id: "sd_7", name: "Jam 7", time: "10.40 - 11.15 WIB", target: ["SD Kelas 1"] },
      { id: "sd_8", name: "Jam 8", time: "11.15 - 11.50 WIB", target: ["SD Kelas 1"] },
      { id: "sd_9", name: "Jam 9", time: "11.50 - 12.10 WIB", target: ["SD Kelas 1"] },
    ];

    const slotDefsSDJumat = [
      { id: "sd_1", name: "Jam 1", time: "07.00 - 07.30 WIB", target: ["SD Kelas 1"] },
      { id: "sd_2", name: "Jam 2", time: "07.30 - 08.00 WIB", target: ["SD Kelas 1"] },
      { id: "sd_3", name: "Jam 3", time: "08.00 - 08.35 WIB", target: ["SD Kelas 1"] },
      { id: "sd_4", name: "Jam 4", time: "08.35 - 09.10 WIB", target: ["SD Kelas 1"] },
      { id: "sd_break", name: "Istirahat", time: "09.10 - 09.30 WIB", target: ["SD Kelas 1"] },
      { id: "sd_5", name: "Jam 5", time: "09.30 - 10.05 WIB", target: ["SD Kelas 1"] },
      { id: "sd_6", name: "Jam 6", time: "10.05 - 10.40 WIB", target: ["SD Kelas 1"] },
      { id: "sd_7", name: "Jam 7", time: "10.40 - 11.00 WIB", target: ["SD Kelas 1"] },
    ];

    const sdSchedules = [
      {
        hari: "Senin",
        slotDefs: slotDefsSDSeninKamis,
        slots: {
          sd_1: { subject: "Dzikir dan Tahfidz", teacher: "Ustadzah Maryam Dzubyan, S.E / Ust. Nur Udin / Ustadz Faiz" },
          sd_2: { subject: "Aqidah Akhlak", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_3: { subject: "Fiqh", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_4: { subject: "Fiqh", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_break: { subject: "Istirahat", teacher: "-" },
          sd_5: { subject: "Bahasa Arab", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_6: { subject: "Bahasa Arab", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_7: { subject: "Tahsin", teacher: "Ustadzah Maryam Dzubyan, S.E / Ustadzah Izzul Islami / Ustadzah Farida Nur Azizah" },
          sd_8: { subject: "Hadits", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_9: { subject: "Do'a, Sholat Dzuhur dan Pulang", teacher: "Ustadzah Maryam Dzubyan, S.E" },
        }
      },
      {
        hari: "Selasa",
        slotDefs: slotDefsSDSeninKamis,
        slots: {
          sd_1: { subject: "Dzikir dan Tahfidz", teacher: "Ustadzah Maryam Dzubyan, S.E / Ust. Nur Udin / Ustadz Faiz" },
          sd_2: { subject: "Bahasa Indonesia", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_3: { subject: "Bahasa Indonesia", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_4: { subject: "Bahasa Jawa", teacher: "Ustadz Muhammad Nur Udin" },
          sd_break: { subject: "Istirahat", teacher: "-" },
          sd_5: { subject: "Bahasa Arab", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_6: { subject: "Bahasa Arab", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_7: { subject: "Tahsin", teacher: "Ustadzah Maryam Dzubyan, S.E / Ustadzah Izzul Islami / Ustadzah Farida Nur Azizah" },
          sd_8: { subject: "Tahsin", teacher: "Ustadzah Maryam Dzubyan, S.E / Ustadzah Izzul Islami / Ustadzah Farida Nur Azizah" },
          sd_9: { subject: "Do'a, Sholat Dzuhur dan Pulang", teacher: "Ustadzah Maryam Dzubyan, S.E" },
        }
      },
      {
        hari: "Rabu",
        slotDefs: slotDefsSDSeninKamis,
        slots: {
          sd_1: { subject: "Dzikir dan Tahfidz", teacher: "Ustadzah Maryam Dzubyan, S.E / Ust. Nur Udin / Ustadz Faiz" },
          sd_2: { subject: "PJOK", teacher: "Ustadzah Ayunda Risma Rayisyafitri, S.Or" },
          sd_3: { subject: "PJOK", teacher: "Ustadzah Ayunda Risma Rayisyafitri, S.Or" },
          sd_4: { subject: "Seni", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_break: { subject: "Istirahat", teacher: "-" },
          sd_5: { subject: "Bahasa Arab", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_6: { subject: "Bahasa Arab", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_7: { subject: "Pancasila", teacher: "Ustadzah Nisa Taqina, S.Pd" },
          sd_8: { subject: "Pancasila", teacher: "Ustadzah Nisa Taqina, S.Pd" },
          sd_9: { subject: "Do'a, Sholat Dzuhur dan Pulang", teacher: "Ustadzah Maryam Dzubyan, S.E" },
        }
      },
      {
        hari: "Kamis",
        slotDefs: slotDefsSDSeninKamis,
        slots: {
          sd_1: { subject: "Dzikir dan Tahfidz", teacher: "Ustadzah Maryam Dzubyan, S.E / Ust. Nur Udin / Ustadz Faiz" },
          sd_2: { subject: "Aqidah Akhlak", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_3: { subject: "Aqidah Akhlak", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_4: { subject: "Matematika", teacher: "Ustadz Drs. Sujarwoto" },
          sd_break: { subject: "Istirahat", teacher: "-" },
          sd_5: { subject: "Matematika", teacher: "Ustadz Drs. Sujarwoto" },
          sd_6: { subject: "Bahasa Inggris", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_7: { subject: "Bahasa Inggris", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_8: { subject: "Tahsin", teacher: "Ustadzah Maryam Dzubyan, S.E / Ustadzah Izzul Islami / Ustadzah Farida Nur Azizah" },
          sd_9: { subject: "Do'a, Sholat Dzuhur dan Pulang", teacher: "Ustadzah Maryam Dzubyan, S.E" },
        }
      },
      {
        hari: "Jumat",
        slotDefs: slotDefsSDJumat,
        slots: {
          sd_1: { subject: "Sholat Dhuha", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_2: { subject: "Hadits", teacher: "Ustadzah Maryam Dzubyan, S.E" },
          sd_3: { subject: "Matematika", teacher: "Ustadz Drs. Sujarwoto" },
          sd_4: { subject: "Matematika", teacher: "Ustadz Drs. Sujarwoto" },
          sd_break: { subject: "Istirahat", teacher: "-" },
          sd_5: { subject: "Bahasa Inggris", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_6: { subject: "Bahasa Inggris", teacher: "Ustadz Mohammed Shamim Hanif, Lc" },
          sd_7: { subject: "Tahsin dilanjutkan pulang", teacher: "Ustadzah Maryam Dzubyan, S.E / Ustadzah Izzul Islami / Ustadzah Farida Nur Azizah" },
        }
      }
    ];

    for (const sched of sdSchedules) {
      const payload = {
        angkatan: "SD Kelas 1",
        classId: "SD-1",
        className: "SD Kelas 1",
        category: "SD",
        hari: sched.hari,
        slotDefs: sched.slotDefs,
        slots: sched.slots,
        updatedAt: Date.now(),
        updatedBy: "System"
      };

      await setDoc(doc(db, "schedules", `SD-1_${sched.hari}`), payload, { merge: true });
      results.schedulesCount += 1;
    }

    // -------------------------------------------------------------------------
    // 3. SMA SCHEDULES (ACCURATE & STANDARDIZED)
    // -------------------------------------------------------------------------
    const smaSchedules = [
      // SMA KELAS 1
      {
        id: "SMA_Kelas_1_Senin",
        data: {
          angkatan: "SMA Kelas 1", hari: "Senin",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Pengantar Nahwu - Nahwu Dasar", teacher: "Ust Hasyim" },
            s2: { subject: "Khat - Imla'", teacher: "Ust Hasyim" },
            s3: { subject: "Hiwar/Ta'bir", teacher: "Ust Shamim" },
            s4: { subject: "Bahasa Indonesia", teacher: "Ust Ryan" },
            s5: { subject: "Sejarah Indonesia", teacher: "Ust Dzulfikar" },
            s6: { subject: "", teacher: "Kosong" }
          }
        }
      },
      {
        id: "SMA_Kelas_1_Selasa",
        data: {
          angkatan: "SMA Kelas 1", hari: "Selasa",
          slots: {
            s0: { subject: "Olahraga", teacher: "Coach Nurudin" },
            s1: { subject: "Pengantar Nahwu - Nahwu Dasar", teacher: "Ust Hasyim" },
            s2: { subject: "Khat - Imla'", teacher: "Ust Hasyim" },
            s3: { subject: "Hiwar/Ta'bir", teacher: "Ust Shamim" },
            s4: { subject: "Pendidikan Agama dan Budi Pekerti", teacher: "Ust Nurudin" },
            s5: { subject: "Bahasa Inggris", teacher: "Ust Shamim" },
            s6: { subject: "Fisika", teacher: "Ust Dzulfikar" }
          }
        }
      },
      {
        id: "SMA_Kelas_1_Rabu",
        data: {
          angkatan: "SMA Kelas 1", hari: "Rabu",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Pengantar Nahwu - Nahwu Dasar", teacher: "Ust Hasyim" },
            s2: { subject: "Khat - Imla'", teacher: "Ust Hasyim" },
            s3: { subject: "Hiwar/Ta'bir", teacher: "Ust Shamim" },
            s4: { subject: "Pendidikan Pancasila", teacher: "Coach Fajar" },
            s5: { subject: "Matematika", teacher: "Pak Sujarwoto" },
            s6: { subject: "Biologi", teacher: "Ust Ryan" }
          }
        }
      },
      {
        id: "SMA_Kelas_1_Kamis",
        data: {
          angkatan: "SMA Kelas 1", hari: "Kamis",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Pengantar Nahwu - Nahwu Dasar", teacher: "Ust Hasyim" },
            s2: { subject: "Khat - Imla'", teacher: "Ust Hasyim" },
            s3: { subject: "Hiwar/Ta'bir", teacher: "Ust Shamim" },
            s4: { subject: "Informatika", teacher: "Coach Mohhamad" },
            s5: { subject: "Seni Budaya/Prakarya", teacher: "Coach Rifan" },
            s6: { subject: "Kimia", teacher: "Ust Bintang" }
          }
        }
      },
      {
        id: "SMA_Kelas_1_Jumat",
        data: {
          angkatan: "SMA Kelas 1", hari: "Jumat",
          slots: {
            j1: { subject: "Olahraga", teacher: "Coach Nurudin" },
            j2: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            j3: { subject: "Pendidikan Kewirausahaan", teacher: "Coach Bayu" },
            j4_sma: { subject: "Ekonomi, Geografi dan Sosiologi", teacher: "Ust Bintang" },
            j5: { subject: "Pendalaman & Latihan Soal IPS", teacher: "Ust Bintang" }
          }
        }
      },

      // SMA KELAS 2
      {
        id: "SMA_Kelas_2_Senin",
        data: {
          angkatan: "SMA Kelas 2", hari: "Senin",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal", teacher: "Ust Dzulfikar" },
            s2: { subject: "Hadits 02 / Musthalah Hadits", teacher: "Ust Bintang" },
            s3: { subject: "Aqidah 03 / Syarah Kitab Tauhid", teacher: "Ust Nurudin" }
          }
        }
      },
      {
        id: "SMA_Kelas_2_Selasa",
        data: {
          angkatan: "SMA Kelas 2", hari: "Selasa",
          slots: {
            s0: { subject: "Olahraga", teacher: "Coach Nurudin" },
            s1: { subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal", teacher: "Ust Dzulfikar" },
            s2: { subject: "Akhlaq-Adab / Al-Baraq Syarh Mandhumah Akhlaq", teacher: "Ust Ryan" },
            s3: { subject: "Hadits 02 / Musthalah Hadits", teacher: "Ust Bintang" }
          }
        }
      },
      {
        id: "SMA_Kelas_2_Rabu",
        data: {
          angkatan: "SMA Kelas 2", hari: "Rabu",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal", teacher: "Ust Dzulfikar" },
            s2: { subject: "Akhlaq-Adab / Al-Baraq Syarh Mandhumah Akhlaq", teacher: "Ust Ryan" },
            s3: { subject: "Aqidah 03 / Syarah Kitab Tauhid", teacher: "Ust Nurudin" }
          }
        }
      },
      {
        id: "SMA_Kelas_2_Kamis",
        data: {
          angkatan: "SMA Kelas 2", hari: "Kamis",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal", teacher: "Ust Dzulfikar" },
            s2: { subject: "Tahfiz Matan / Ushul Tsalatsah, Al-Qawaid Al-Arba', Kitab Tauhid, Al-Aqidah Al-Wasithiyah, Mandhumah Ahsanul Akhlak, Matan Al-Ajuramiyah", teacher: "Ust Nurudin" },
            s3: { subject: "Aqidah 03 / Syarah Kitab Tauhid", teacher: "Ust Nurudin" }
          }
        }
      },
      {
        id: "SMA_Kelas_2_Jumat",
        data: {
          angkatan: "SMA Kelas 2", hari: "Jumat",
          slots: {
            j1: { subject: "Olahraga", teacher: "Coach Nurudin" },
            j2: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            j3: { subject: "Bahasa Inggris", teacher: "Ust Shamim" },
            j4_mti: { subject: "Bahasa Inggris", teacher: "Ust Shamim" }
          }
        }
      },

      // SMA KELAS 3
      {
        id: "SMA_Kelas_3_Senin",
        data: {
          angkatan: "SMA Kelas 3", hari: "Senin",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Sirah / Khulashah Nur Al-Yaqin", teacher: "Ust Arifin" },
            s2: { subject: "Balaghah / Syarh Durus Balaghah", teacher: "Ust Ryan" },
            s3: { subject: "Balaghah / Syarh Durus Balaghah", teacher: "Ust Ryan" }
          }
        }
      },
      {
        id: "SMA_Kelas_3_Selasa",
        data: {
          angkatan: "SMA Kelas 3", hari: "Selasa",
          slots: {
            s0: { subject: "Olahraga", teacher: "Coach Nurudin" },
            s1: { subject: "Fiqh 01 (Syarh Manhajus Salikin)", teacher: "Ust Bintang" },
            s2: { subject: "Fiqh 01 (Syarh Manhajus Salikin)", teacher: "Ust Bintang" },
            s3: { subject: "Al-Istima' Wa Tafrigh", teacher: "Ust Nurudin" }
          }
        }
      },
      {
        id: "SMA_Kelas_3_Rabu",
        data: {
          angkatan: "SMA Kelas 3", hari: "Rabu",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Ushul Fiqh / Al-Ushul Min Ilmil Ushul", teacher: "Ust Arifin" },
            s2: { subject: "Ushul Fiqh / Al-Ushul Min Ilmil Ushul", teacher: "Ust Arifin" },
            s3: { subject: "Al-Istima' Wa Tafrigh", teacher: "Ust Ryan" }
          }
        }
      },
      {
        id: "SMA_Kelas_3_Kamis",
        data: {
          angkatan: "SMA Kelas 3", hari: "Kamis",
          slots: {
            s0: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            s1: { subject: "Balaghah / Syarh Durus Balaghah", teacher: "Ust Ryan" },
            s2: { subject: "Fiqh 01 (Syarh Manhajus Salikin)", teacher: "Ust Bintang" },
            s3: { subject: "Fiqh 01 (Syarh Manhajus Salikin)", teacher: "Ust Bintang" }
          }
        }
      },
      {
        id: "SMA_Kelas_3_Jumat",
        data: {
          angkatan: "SMA Kelas 3", hari: "Jumat",
          slots: {
            j1: { subject: "Olahraga", teacher: "Coach Nurudin" },
            j2: { subject: "Tahfidz Al-Qur'an", teacher: "Ust Nurudin dan Team Tahfizh" },
            j3: { subject: "Bahasa Inggris", teacher: "Ust Shamim" },
            j4_mti: { subject: "Bahasa Inggris", teacher: "Ust Shamim" }
          }
        }
      }
    ];

    for (const schedule of smaSchedules) {
      const classId = schedule.data.angkatan === "SMA Kelas 1" ? "SMA-1" : schedule.data.angkatan === "SMA Kelas 2" ? "SMA-2" : "SMA-3";
      const canonicalDocRef = doc(db, "schedules", `${classId}_${schedule.data.hari}`);
      await setDoc(canonicalDocRef, { ...schedule.data, classId, className: schedule.data.angkatan, updatedAt: Date.now(), updatedBy: "System" }, { merge: true });
      results.schedulesCount++;
    }

    // -------------------------------------------------------------------------
    // 4. CLEAN UP LEGACY DUPLICATE SCHEDULE DOCUMENTS
    // -------------------------------------------------------------------------
    const legacyDocIds = [
      "Kelas_1_Senin", "Kelas_1_Selasa", "Kelas_1_Rabu", "Kelas_1_Kamis", "Kelas_1_Jumat",
      "Kelas_2_Senin", "Kelas_2_Selasa", "Kelas_2_Rabu", "Kelas_2_Kamis", "Kelas_2_Jumat",
      "Kelas_3_Senin", "Kelas_3_Selasa", "Kelas_3_Rabu", "Kelas_3_Kamis", "Kelas_3_Jumat",
      "SMA_Kelas_1_Senin", "SMA_Kelas_1_Selasa", "SMA_Kelas_1_Rabu", "SMA_Kelas_1_Kamis", "SMA_Kelas_1_Jumat",
      "SMA_Kelas_2_Senin", "SMA_Kelas_2_Selasa", "SMA_Kelas_2_Rabu", "SMA_Kelas_2_Kamis", "SMA_Kelas_2_Jumat",
      "SMA_Kelas_3_Senin", "SMA_Kelas_3_Selasa", "SMA_Kelas_3_Rabu", "SMA_Kelas_3_Kamis", "SMA_Kelas_3_Jumat",
      "SD_Kelas_1_Senin", "SD_Kelas_1_Selasa", "SD_Kelas_1_Rabu", "SD_Kelas_1_Kamis", "SD_Kelas_1_Jumat",
      "Angkatan_1_Senin", "Angkatan_1_Selasa", "Angkatan_1_Rabu", "Angkatan_1_Kamis",
      "Angkatan_2_Senin", "Angkatan_2_Selasa", "Angkatan_2_Rabu", "Angkatan_2_Kamis",
      "Angkatan_3_Senin", "Angkatan_3_Selasa", "Angkatan_3_Rabu", "Angkatan_3_Kamis",
      "Angkatan_4_Senin", "Angkatan_4_Selasa", "Angkatan_4_Rabu", "Angkatan_4_Kamis",
      "Angkatan_5_Senin", "Angkatan_5_Selasa", "Angkatan_5_Rabu", "Angkatan_5_Kamis",
    ];

    const { deleteDoc: delDoc } = await import("firebase/firestore");
    let deletedCount = 0;
    for (const lId of legacyDocIds) {
      try {
        await delDoc(doc(db, "schedules", lId));
        deletedCount++;
      } catch (err) {
        // ignore if not exists
      }
    }
    // -------------------------------------------------------------------------
    // 5. ENSURE ALL STUDENT_ANSWERS HAVE TIMESTAMP & SUBMITTEDAT
    // -------------------------------------------------------------------------
    const { updateDoc: updDoc } = await import("firebase/firestore");
    const ansSnap = await getDocs(collection(db, "student_answers"));
    let ansMigrated = 0;
    for (const aDoc of ansSnap.docs) {
      const d = aDoc.data();
      if (!d.timestamp || !d.submittedAt) {
        await updDoc(doc(db, "student_answers", aDoc.id), {
          timestamp: d.timestamp || d.submittedAt || Date.now(),
          submittedAt: d.submittedAt || d.timestamp || Date.now()
        });
        ansMigrated++;
      }
    }
    results.studentAnswersMigrated = ansMigrated;

    return NextResponse.json({
      success: true,
      message: "Sinkronisasi akun ustadz, jadwal SD/SMA & data evaluasi berhasil!",
      results
    });
  } catch (error: any) {
    console.error("Error in seed-schedule:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
