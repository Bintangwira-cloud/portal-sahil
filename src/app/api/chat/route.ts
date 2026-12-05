import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import { getServerDb } from "@/lib/server/db";
import { collection, getDocs, query, where, limit, addDoc } from "firebase/firestore";
import { getWIBDateString, getWIBDayName, getWIBWeekInfo, formatIndonesianDateWithDay } from "@/lib/utils/date";
import { AI_FUNCTION_DECLARATIONS, executeAITool } from "@/lib/server/ai-tools";

export const maxDuration = 45; // 45 seconds serverless limit

// Urutan model Gemini modern dengan prioritas kecepatan, efisiensi & stabilitas
const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite", // 15 RPM
  "gemini-3.6-flash",      // 5 RPM
  "gemini-3.5-flash",      // 5 RPM
  "gemini-3.8-flash",      // 5 RPM
  "gemini-3-flash",        // 5 RPM
  "gemini-2.5-flash",      // 5 RPM
  "gemini-2.0-flash",
  "gemini-1.5-flash",
];

const PORTAL_URL = "https://portal-sahil.vercel.app";

function cleanTeacherTitle(name: string): string {
  return name.replace(/^(ust\.|ustadz|ustadzah|guru|coach|pak|ibu)\s+/i, "").trim();
}

function matchTeacher(guruStr: string, searchKw?: string): boolean {
  if (!searchKw || searchKw.trim().length < 3) return true;
  const lowerGuru = guruStr.toLowerCase();
  const normKw = searchKw.toLowerCase().replace(/^(ust\.|ustadz|ustadzah|coach|pak|ibu)\s+/i, "").trim();
  const aliases: Record<string, string[]> = {
    riyan: ["ryan", "ahnaf"],
    ryan: ["ryan", "riyan", "ahnaf"],
    nurudin: ["nur udin", "nurudin"],
    "nur udin": ["nur udin", "nurudin"],
    uwais: ["uwais", "dzubyan"],
    dzubyan: ["uwais", "dzubyan"],
    dzulfikar: ["dzulfikar", "zulfikar", "ibrahim"],
    zulfikar: ["dzulfikar", "zulfikar", "ibrahim"],
    shamim: ["shamim", "samim", "hanif"]
  };
  const candidates = [normKw, ...(aliases[normKw] || [])];
  return candidates.some((c) => lowerGuru.includes(c));
}

function detectDayFromQuery(text: string, currentDay: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("besok")) {
    const days = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const currentIdx = days.indexOf(currentDay);
    return days[(currentIdx + 1) % 7];
  }
  if (lower.includes("kemarin")) {
    const days = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const currentIdx = days.indexOf(currentDay);
    return days[(currentIdx + 6) % 7];
  }
  if (lower.includes("senin")) return "Senin";
  if (lower.includes("selasa")) return "Selasa";
  if (lower.includes("rabu")) return "Rabu";
  if (lower.includes("kamis")) return "Kamis";
  if (lower.includes("jumat") || lower.includes("jum'at")) return "Jumat";
  if (lower.includes("sabtu")) return "Sabtu";
  if (lower.includes("ahad") || lower.includes("minggu")) return "Ahad";
  return currentDay;
}

function detectFeedbackCategory(text: string): "permintaan_pengingat" | "kendala_teknis" | "keluhan" | "saran" | null {
  const lower = text.toLowerCase();

  // 1. Permintaan Pengingat Khusus
  if (
    lower.includes("ingatkan") ||
    lower.includes("ingetin") ||
    lower.includes("jadwalkan pengingat") ||
    lower.includes("beri tahu saya") ||
    lower.includes("minta diingatkan") ||
    lower.includes("pengingat")
  ) {
    return "permintaan_pengingat";
  }

  // 2. Kendala Teknis / Bug / Error
  if (
    lower.includes("rusak") ||
    lower.includes("error") ||
    lower.includes("bug") ||
    lower.includes("tidak bisa") ||
    lower.includes("ga bisa") ||
    lower.includes("ngga bisa") ||
    lower.includes("gagal") ||
    lower.includes("macet") ||
    lower.includes("loading terus") ||
    lower.includes("blank") ||
    lower.includes("hilang") ||
    lower.includes("salah hitung") ||
    lower.includes("tidak muncul") ||
    lower.includes("ga muncul") ||
    lower.includes("ngelag") ||
    lower.includes("crash")
  ) {
    return "kendala_teknis";
  }

  // 3. Keluhan / Komplain Pengguna
  if (
    lower.includes("keluhan") ||
    lower.includes("kecewa") ||
    lower.includes("komplain") ||
    lower.includes("tolong perbaiki") ||
    lower.includes("keberatan") ||
    lower.includes("susah sekali") ||
    lower.includes("ribet") ||
    lower.includes("sulit")
  ) {
    return "keluhan";
  }

  // 4. Usulan, Saran, Ide Fitur, Permintaan Integrasi & Penambahan Fitur
  if (
    lower.includes("usul") ||
    lower.includes("saran") ||
    lower.includes("masukan") ||
    lower.includes("ide") ||
    lower.includes("bagaimana kalau") ||
    lower.includes("gimana kalau") ||
    lower.includes("fitur") ||
    lower.includes("tambahkan") ||
    lower.includes("tambah") ||
    lower.includes("pengembangan") ||
    lower.includes("kembangkan") ||
    lower.includes("bisa tidak") ||
    lower.includes("bisa ga") ||
    lower.includes("bisa gak") ||
    lower.includes("apakah bisa") ||
    lower.includes("bisakah") ||
    lower.includes("tolong buatkan") ||
    lower.includes("minta tolong ditambahkan") ||
    lower.includes("request") ||
    lower.includes("rekomendasi") ||
    lower.includes("alangkah baiknya") ||
    lower.includes("bagus kalau") ||
    lower.includes("enak kalau") ||
    lower.includes("pengen") ||
    lower.includes("ingin")
  ) {
    return "saran";
  }

  return null;
}

async function getScheduleContext(targetDay: string, filterClass?: string, filterTeacher?: string): Promise<string> {
  try {
    const db = getServerDb();
    const q = query(collection(db, "schedules"), where("hari", "==", targetDay), limit(25));
    const snap = await getDocs(q);

    if (snap.empty) {
      return `Tidak ada data jadwal resmi di database untuk hari ${targetDay}.`;
    }

    const lines: string[] = [];
    const lowerTeacher = (filterTeacher || "").toLowerCase().replace(/^(ust\.|ustadz|ustadzah|coach|pak|ibu)\s+/i, "").trim();

    snap.forEach((d) => {
      const data = d.data();
      const schedClass = data.className || data.angkatan || data.kelas || d.id.split("_")[0];
      if (filterClass && !schedClass.toLowerCase().includes(filterClass.toLowerCase())) {
        return;
      }

      const classLines: string[] = [];

      // Format data.slots (Object map baku di Firestore Sahil)
      if (data.slots && typeof data.slots === "object" && !Array.isArray(data.slots)) {
        const slotDefsMap: Record<string, string> = {};
        if (Array.isArray(data.slotDefs)) {
          data.slotDefs.forEach((sd: any) => {
            if (sd.id) slotDefsMap[sd.id] = sd.time || sd.name || "";
          });
        }

        Object.entries(data.slots).forEach(([slotId, slotVal]: [string, any]) => {
          if (!slotVal || typeof slotVal !== "object") return;
          const mapel = slotVal.subject || slotVal.mapel || "";
          if (!mapel || mapel === "Kosong" || mapel === "-") return;
          const guru = slotVal.teacher || slotVal.guru || "";
          
          if (!matchTeacher(guru, filterTeacher)) return;

          const jam = slotDefsMap[slotId] || slotVal.time || slotVal.jam || (slotId.includes("mti") ? "Ba'da Maghrib" : slotId);
          classLines.push(`   - ${jam}: ${mapel}${guru ? ` (Pengampu: ${guru})` : ""}`);
        });
      } else if (Array.isArray(data.slots)) {
        data.slots.forEach((s: any, idx: number) => {
          const jam = s.jam || s.time || `Sesi ${idx + 1}`;
          const mapel = s.mapel || s.subject || "-";
          const guru = s.guru || s.teacher || s.ustadz || "";
          if (!matchTeacher(guru, filterTeacher)) return;
          classLines.push(`   - ${jam}: ${mapel}${guru ? ` (Pengampu: ${guru})` : ""}`);
        });
      }

      if (classLines.length > 0) {
        lines.push(`• Kelas: ${schedClass}`);
        lines.push(...classLines);
      }
    });

    return lines.length > 0
      ? `JADWAL RESMI HARI ${targetDay.toUpperCase()}:\n` + lines.join("\n")
      : `Tidak ada jadwal yang cocok ${filterClass ? `untuk kelas ${filterClass}` : ""} ${filterTeacher ? `untuk pengampu ${filterTeacher}` : ""} pada hari ${targetDay}.`;
  } catch (err) {
    console.error("[getScheduleContext error]", err);
    return "";
  }
}

interface AttendanceCheckResult {
  notPermitted?: boolean;
  rejectMessage?: string;
  contextText?: string;
}

function normalizePhoneticName(str: string): string {
  return str
    .toLowerCase()
    .replace(/qor/g, "qar")
    .replace(/qur/g, "qar")
    .replace(/zulf/g, "dzulf")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

async function buildStudentAttendanceContext(
  studentId: string,
  studentName: string,
  className?: string,
  sessionUser?: SessionUser | null
): Promise<AttendanceCheckResult> {
  const db = getServerDb();
  const attSnap = await getDocs(
    query(collection(db, "attendance"), where("studentId", "==", studentId))
  );

  const allRecords = attSnap.docs.map((d) => d.data() as any);
  allRecords.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  const weekInfo = getWIBWeekInfo(0); // Pekan ini (Senin - Jumat)

  // Filter presensi pekan ini
  const weekRecords = allRecords.filter(
    (a) => a.date >= weekInfo.startDateStr && a.date <= weekInfo.endDateStr
  );

  const lateRecords = weekRecords.filter((a) => a.status === "terlambat");
  const hadirRecords = weekRecords.filter((a) => a.status === "hadir");
  const izinRecords = weekRecords.filter((a) => a.status === "izin");
  const sakitRecords = weekRecords.filter((a) => a.status === "sakit");
  const alpaRecords = weekRecords.filter((a) => a.status === "alpa");

  const lateCount = lateRecords.length;

  // Evaluasi aturan kedisiplinan SMA (Maksimal 2x toleransi per pekan)
  const isSMA = (className || "").toUpperCase().includes("SMA");
  let statusKedisiplinan = "";
  if (isSMA) {
    if (lateCount === 0) {
      statusKedisiplinan = "Alhamdulillah Tertib (0x terlambat dari batas toleransi 2x per pekan).";
    } else if (lateCount === 1) {
      statusKedisiplinan = "Status Waspada: 1x terlambat. Sisa kuota toleransi: 1x lagi di pekan ini sebelum tugas tausiyah.";
    } else if (lateCount === 2) {
      statusKedisiplinan =
        "PERINGATAN KRITIS: Telah mencapai batas maksimal toleransi keterlambatan (2x terlambat). Kuota toleransi pekan ini telah HABIS! Keterlambatan 1x lagi (ke-3) pada sisa pekan ini akan mewajibkan santri bertugas membawakan kultum/tausiyah Ba'da Dzuhur di masjid.";
    } else {
      statusKedisiplinan =
        `TINDAKAN DISIPLIN: Melebihi batas toleransi keterlambatan (${lateCount}x terlambat, batas maksimal 2x). Santri otomatis dikenakan sanksi membawakan kultum/tausiyah Ba'da Dzuhur di Masjid Baitul Muhsinin.`;
    }
  } else {
    statusKedisiplinan = `Total terlambat pekan ini: ${lateCount}x.`;
  }

  // Format rincian presensi harian pekan ini secara kronologis
  const detailLines: string[] = [];
  if (weekRecords.length === 0) {
    detailLines.push("   - Belum ada catatan presensi yang tercatat pada pekan ini.");
  } else {
    const chronoWeek = [...weekRecords].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    chronoWeek.forEach((r) => {
      const dayName = r.date ? formatIndonesianDateWithDay(r.date) : r.date;
      const statusUpper = (r.status || "HADIR").toUpperCase();
      const jam = r.time ? `(Pukul ${r.time} WIB)` : "";
      const note = r.note ? `[Catatan: ${r.note}]` : "";
      detailLines.push(`   - ${dayName}: ${statusUpper} ${jam} ${note}`.trim());
    });
  }

  const contextText = `
[DATA RESMI KEHADIRAN & KEDISIPLINAN SANTRI DI DATABASE SAHIL]:
• Nama Santri: ${studentName}
• Kelas / Jenjang: ${className || "SMA Kelas 3"}
• Periode Rekap: Pekan Ini (${weekInfo.formattedRange})
• Rincian Presensi Harian Pekan Ini:
${detailLines.join("\n")}
• Rekapitulasi Presensi Pekan Ini:
  - Hadir Tepat Waktu: ${hadirRecords.length} hari
  - Terlambat: ${lateCount} kali
  - Izin: ${izinRecords.length} kali
  - Sakit: ${sakitRecords.length} kali
  - Alpa: ${alpaRecords.length} kali
• Evaluasi SOP Kedisiplinan Keterlambatan SMA:
  - Batas Toleransi Maksimal: 2 kali per pekan
  - Status Evaluasi: ${statusKedisiplinan}
• Catatan Khusus untuk AI:
  - Berikan jawaban transparan, lengkap, dan beradab kepada Ustadz/Admin sesuai data resmi di atas.
  - Sebutkan secara eksplisit rincian hari & jam keterlambatannya (contoh: Senin 02 Nov 2026 jam 09:27 WIB dan Selasa 03 Nov 2026 jam 07:58 WIB).
  - Jelaskan status kedisiplinannya (telah 2x terlambat, batas toleransi telah habis).
  - DILARANG KERAS menyuruh Ustadz/Admin membuka menu manual karena data live telah tersedia di sini!
`;

  return { contextText };
}

async function buildDailyAttendanceSummary(
  targetDate: string,
  sessionUser?: SessionUser | null
): Promise<AttendanceCheckResult> {
  const db = getServerDb();
  const q = query(collection(db, "attendance"), where("date", "==", targetDate));
  const snap = await getDocs(q);

  const records = snap.docs.map((d) => d.data() as any);

  // Pisahkan berdasarkan status
  const lateRecords = records.filter((r) => r.status === "terlambat");
  const hadirRecords = records.filter((r) => r.status === "hadir");
  const izinRecords = records.filter((r) => r.status === "izin");
  const sakitRecords = records.filter((r) => r.status === "sakit");
  const alpaRecords = records.filter((r) => r.status === "alpa");

  const formattedDate = formatIndonesianDateWithDay(targetDate);

  const lateList =
    lateRecords.length > 0
      ? lateRecords
          .map(
            (r, i) =>
              `${i + 1}. **${r.studentName}** (${r.className || "SMA"}) - Pukul **${r.time || "07:30"} WIB**${
                r.note ? ` [Catatan: ${r.note}]` : ""
              }`
          )
          .join("\n")
      : "Alhamdulillah, tidak ada santri yang terlambat pada tanggal ini (seluruhnya tertib tepat waktu).";

  const hadirList =
    hadirRecords.length > 0
      ? hadirRecords
          .map(
            (r, i) =>
              `${i + 1}. **${r.studentName}** (${r.className || "SMA"}) - Pukul ${r.time || "07:30"} WIB`
          )
          .join("\n")
      : "Belum ada santri yang tercatat hadir tepat waktu.";

  const otherList = [...izinRecords, ...sakitRecords, ...alpaRecords]
    .map(
      (r, i) =>
        `${i + 1}. **${r.studentName}** (${r.className || "SMA"}) - Status: ${(
          r.status || ""
        ).toUpperCase()}${r.note ? ` (${r.note})` : ""}`
    )
    .join("\n");

  const requesterTitle = sessionUser?.name
    ? `Ustadz ${cleanTeacherTitle(sessionUser.name)}`
    : "Ustadz";

  const contextText = `
[DATA RESMI PRESENSI & KETERLAMBATAN SANTRI REAL-TIME DARI DATABASE SAHIL]:
• Hari & Tanggal: ${formattedDate} (WIB)
• Total Santri yang Masuk Presensi: ${records.length} santri
• Ringkasan Jumlah:
  - Terlambat: ${lateRecords.length} santri
  - Hadir Tepat Waktu: ${hadirRecords.length} santri
  - Izin: ${izinRecords.length} santri
  - Sakit: ${sakitRecords.length} santri
  - Alpa: ${alpaRecords.length} santri

• DAFTAR SANTRI TERLAMBAT HARI INI (${lateRecords.length} Santri):
${lateList}

• DAFTAR SANTRI HADIR TEPAT WAKTU (${hadirRecords.length} Santri):
${hadirList}
${otherList ? `\n• DAFTAR SANTRI IZIN / SAKIT / ALPA:\n${otherList}` : ""}

• ATURAN & STANDAR OPERASIONAL KEDISIPLINAN:
  - Batas Jam Masuk Normal: 07:30 WIB (Presensi di atas pukul 07:30 WIB otomatis berstatus Terlambat).
  - Santri yang terlambat di atas tiba di ma'had setelah pukul 07:30 WIB.
  - Sampaikan data resmi di atas kepada ${requesterTitle} secara jelas, transparan, lengkap dengan daftar nama dan jam kedatangannya.
  - DILARANG KERAS menyuruh ${requesterTitle} membuka menu manual atau meminta nama santri lagi, karena ${requesterTitle} menanyakan rekap/daftar santri harian dan seluruh data live SUDAH TERSEDIA di atas!
`;

  return { contextText };
}

async function getStudentAttendanceContext(
  sessionUser: SessionUser | null,
  rawMsg: string
): Promise<AttendanceCheckResult | null> {
  const lower = rawMsg.toLowerCase();

  // Deteksi apakah menanyakan kehadiran pribadi atau santri lain
  const isSelfQuery =
    lower.includes("kehadiran saya") ||
    lower.includes("absen saya") ||
    lower.includes("presensi saya") ||
    lower.includes("status saya") ||
    lower.includes("apakah saya terlambat") ||
    lower.includes("tausiyah saya");

  if (isSelfQuery) {
    if (!sessionUser) {
      return {
        notPermitted: true,
        rejectMessage:
          "Afwan, untuk mengecek riwayat kehadiran pribadi, silakan masuk ke akun antum terlebih dahulu melalui halaman login di Portal Belajar Sahil."
      };
    }
    if (sessionUser.role === "siswa") {
      return await buildStudentAttendanceContext(sessionUser.id, sessionUser.name, sessionUser.className, sessionUser);
    }
    return {
      contextText: `Pengguna (${sessionUser.name}, ${sessionUser.role}) menanyakan presensi diri sendiri. Jelaskan bahwa Asatidzah dapat melihat rekap presensi mengajar langsung di menu "Presensi Guru" atau menu "Akademik" (tab Jurnal Pembelajaran).`
    };
  }

  // ATURAN KEAMANAN & PRIVASI (AGENTS.MD):
  // Santri biasa dilarang mengintip presensi santri lain
  if (sessionUser?.role === "siswa") {
    return {
      notPermitted: true,
      rejectMessage:
        "Afwan Akhi, demi menjaga privasi dan ketertiban adab santri, data presensi dan catatan kedisiplinan santri lain hanya dapat diakses oleh Asatidzah, Wali Kelas, dan Admin Pengurus. Antum hanya dapat melihat rekapitulasi kehadiran pribadi antum."
    };
  }

  // Tamu (belum login) tidak boleh mengakses data santri
  if (!sessionUser) {
    return {
      notPermitted: true,
      rejectMessage:
        "Afwan, data presensi dan riwayat kedisiplinan santri bersifat rahasia dan hanya dapat diakses oleh Asatidzah dan Pengurus yang telah terotentikasi login resmi di Portal Belajar Sahil. Silakan login ke akun antum terlebih dahulu."
    };
  }

  // Admin, Guru, Wali Kelas berhak mengakses data santri
  try {
    const todayWIB = getWIBDateString();
    let targetDate = todayWIB;
    if (lower.includes("kemarin")) {
      const d = new Date(todayWIB + "T12:00:00+07:00");
      d.setDate(d.getDate() - 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      targetDate = `${y}-${m}-${day}`;
    }

    // A. Cek apakah pesan merupakan pertanyaan kolektif / rekapitulasi harian
    const isCollectiveQuery =
      lower.includes("daftar") ||
      lower.includes("siapa saja") ||
      lower.includes("siapa yang") ||
      lower.includes("siapa santri") ||
      lower.includes("siapa siswa") ||
      lower.includes("rekap") ||
      lower.includes("semua santri") ||
      lower.includes("semua siswa") ||
      lower.includes("yang terlambat") ||
      lower.includes("yang telat") ||
      lower.includes("yang hadir") ||
      lower.includes("yang izin") ||
      lower.includes("yang sakit") ||
      lower.includes("yang alpa") ||
      lower.includes("keterlambatan hari ini") ||
      lower.includes("terlambat hari ini") ||
      lower.includes("telat hari ini") ||
      lower.includes("absen hari ini") ||
      lower.includes("presensi hari ini");

    if (isCollectiveQuery) {
      return await buildDailyAttendanceSummary(targetDate, sessionUser);
    }

    const db = getServerDb();
    const studentsSnap = await getDocs(
      query(collection(db, "users"), where("role", "==", "siswa"), limit(100))
    );

    if (studentsSnap.empty) {
      return await buildDailyAttendanceSummary(targetDate, sessionUser);
    }

    // Bersihkan kata-kata tanya dan stop words untuk ekstraksi nama
    const cleanLower = lower
      .replace(/^(ust\.|ustadz|ustadzah|pak|ibu|akhi|ukhti)\s+/gi, "")
      .replace(
        /(cekkan|cek|tolong cek|lihat|bagaimana|status|kehadiran|presensi|absen|data|santri|siswa|ananda|kelas|sma|mti|pekan ini|minggu ini|hari ini|kemarin)\s*/gi,
        " "
      )
      .trim();

    const normalizedCleanQuery = normalizePhoneticName(cleanLower);

    let matchedStudent: { id: string; name: string; className?: string } | null = null;

    studentsSnap.forEach((docSnap) => {
      if (matchedStudent) return;
      const data = docSnap.data();
      const sName = (data.name || "").trim();
      const sNameLower = sName.toLowerCase();
      const sNameNorm = normalizePhoneticName(sNameLower);

      // 1. Pencocokan khusus Dzulqarnain / Dzulqornain
      if (
        (normalizedCleanQuery.includes("dzulqar") || lower.includes("dzulqar") || lower.includes("dzulqor")) &&
        (sNameNorm.includes("dzulqar") || sNameLower.includes("dzulqor"))
      ) {
        matchedStudent = { id: docSnap.id, name: sName, className: data.className };
        return;
      }

      // 2. Substring match nama lengkap
      if (cleanLower.length >= 3 && (sNameLower.includes(cleanLower) || cleanLower.includes(sNameLower))) {
        matchedStudent = { id: docSnap.id, name: sName, className: data.className };
        return;
      }

      // 3. Match kata per kata (minimal 3 huruf)
      const nameParts = sNameNorm.split(/\s+/).filter((p: string) => p.length >= 3);
      for (const part of nameParts) {
        if (normalizedCleanQuery.includes(part)) {
          matchedStudent = { id: docSnap.id, name: sName, className: data.className };
          return;
        }
      }
    });

    if (!matchedStudent) {
      // Fallback otomatis ke Rekap Harian jika tidak ada santri spesifik yang dicocokkan
      return await buildDailyAttendanceSummary(targetDate, sessionUser);
    }

    return await buildStudentAttendanceContext(
      (matchedStudent as any).id,
      (matchedStudent as any).name,
      (matchedStudent as any).className,
      sessionUser
    );
  } catch (err) {
    console.error("[getStudentAttendanceContext error]", err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history } = body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
    }

    // 1. Ekstrak sesi otentikasi dari cookies
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser: SessionUser | null = token ? await verifySessionToken(token) : null;

    const wibDay = getWIBDayName();
    const wibDate = getWIBDateString();

    // 2. Format identitas pengguna
    const roleLabel = !sessionUser
      ? "Tamu / Pengunjung Web Portal"
      : sessionUser.role === "guru"
      ? "Asatidzah / Pengampu KBM"
      : sessionUser.role === "admin"
      ? "Admin Pengelola Portal"
      : sessionUser.role === "wali_kelas"
      ? "Wali Kelas"
      : sessionUser.role === "wali_murid"
      ? "Wali Murid / Orang Tua Santri"
      : "Santri / Siswa";

    const cleanName = sessionUser ? cleanTeacherTitle(sessionUser.name) : "";
    const politeDisplayName = sessionUser
      ? sessionUser.role === "guru"
        ? `Ustadz ${cleanName}`
        : sessionUser.role === "admin"
        ? sessionUser.name.toLowerCase().includes("admin")
          ? "Ustadz Administrator"
          : `Ustadz ${cleanName}`
        : sessionUser.name
      : "Tamu";

    const userInfoSummary = sessionUser
      ? `Nama: ${sessionUser.name}\nNama Panggilan Sopan: ${politeDisplayName}\nUsername: ${sessionUser.username}\nRole: ${roleLabel} (${sessionUser.role.toUpperCase()})\nKelas: ${sessionUser.className || "Umum"}\nStatus: Terverifikasi Login Resmi di Portal`
      : `Status: Tamu / Pengunjung Web Portal Sahil (Belum Login)`;

    // 3. Tangani intent langsung cek identitas
    const lowerMsg = message.trim().toLowerCase();
    const isAskingIdentity =
      lowerMsg === "siapa saya" ||
      lowerMsg === "siapa saya?" ||
      lowerMsg === "siapa aku" ||
      lowerMsg === "siapa aku?" ||
      lowerMsg === "profil" ||
      lowerMsg === "!profil" ||
      lowerMsg.includes("kamu tahu saya siapa") ||
      lowerMsg.includes("tahu saya siapa") ||
      lowerMsg.includes("kenal saya") ||
      lowerMsg.includes("kenal aku") ||
      lowerMsg.includes("apakah kamu tahu saya");

    if (isAskingIdentity) {
      if (sessionUser) {
        const reply = `Na'am, tentu saja ana mengenal antum! 😊\n\nDi Portal Belajar Sahil, antum saat ini terotentikasi sebagai:\n\n👤 **Nama Lengkap**: ${sessionUser.name}\n🏷️ **Peran (Role)**: ${roleLabel}\n🏫 **Kelas / Jenjang**: ${sessionUser.className || "Umum"}\n🔑 **Username Akun**: ${sessionUser.username}\n\nAda yang bisa ana bantu terkait KBM, jadwal, materi, atau perizinan hari ini, **${politeDisplayName}**?`;
        return NextResponse.json({ reply, user: sessionUser });
      } else {
        const reply = `Afwan, antum saat ini sedang mengakses web portal sebagai **Tamu (Belum Login)**.\n\nAgar ana dapat mengenali nama, peran, dan kelas antum serta memberikan info KBM pribadi, silakan masuk ke akun antum melalui halaman login:\n👉 [Klik di sini untuk Login](${PORTAL_URL})\n\nJika ada pertanyaan seputar pendaftaran santri baru atau profil Ma'had Ta'shil Ilmu & Sahabat Ilmu, ana siap membantu!`;
        return NextResponse.json({ reply, user: null });
      }
    }

    // 4. Periksa apakah pengguna menanyakan jadwal KBM
    let scheduleInfo = "";
    const isAskingSchedule =
      lowerMsg.includes("jadwal") ||
      lowerMsg.includes("kbm") ||
      lowerMsg.includes("pelajaran") ||
      lowerMsg.includes("mapel") ||
      lowerMsg.includes("besok") ||
      lowerMsg.includes("hari apa") ||
      lowerMsg.includes("ngajar") ||
      lowerMsg.includes("mengajar") ||
      lowerMsg.includes("sekarang") ||
      lowerMsg.includes("dimana") ||
      lowerMsg.includes("di mana") ||
      lowerMsg.includes("kelas apa");

    if (isAskingSchedule) {
      const targetDay = detectDayFromQuery(message, wibDay);
      const filterClass = sessionUser?.role === "siswa" ? sessionUser.className : undefined;
      let teacherNameFilter: string | undefined = undefined;
      if (
        (lowerMsg.includes("jadwal saya") ||
          lowerMsg.includes("jadwalku") ||
          lowerMsg.includes("ngajar") ||
          lowerMsg.includes("mengajar") ||
          lowerMsg.includes("sekarang") ||
          lowerMsg.includes("dimana") ||
          lowerMsg.includes("di mana") ||
          lowerMsg === "jadwal hari ini") &&
        sessionUser?.role === "guru"
      ) {
        teacherNameFilter = sessionUser.name;
      } else {
        const teacherKeywords = [
          "ryan", "riyan", "ahnaf", "uwais", "dzubyan", "maryam", "nur udin", "nurudin",
          "shamim", "sujarwoto", "bintang", "dzulfikar", "hasyim", "arifin", "faiz",
          "fajar", "bayu", "rifan", "mohhamad", "catur", "shofuro", "nailun", "salma"
        ];
        for (const kw of teacherKeywords) {
          if (lowerMsg.includes(kw)) {
            teacherNameFilter = kw;
            break;
          }
        }
      }
      scheduleInfo = await getScheduleContext(targetDay, filterClass, teacherNameFilter);
    }

    // 5. Periksa apakah pengguna menanyakan kehadiran / presensi / kedisiplinan santri
    let attendanceContext = "";
    const isAskingAttendance =
      lowerMsg.includes("kehadiran") ||
      lowerMsg.includes("presensi") ||
      lowerMsg.includes("absen") ||
      lowerMsg.includes("terlambat") ||
      lowerMsg.includes("telat") ||
      lowerMsg.includes("tausiyah") ||
      lowerMsg.includes("kedisiplinan") ||
      lowerMsg.includes("bolos") ||
      lowerMsg.includes("alpa");

    if (isAskingAttendance) {
      const attResult = await getStudentAttendanceContext(sessionUser, message);
      if (attResult?.notPermitted) {
        return NextResponse.json({ reply: attResult.rejectMessage, user: sessionUser });
      }
      if (attResult?.contextText) {
        attendanceContext = attResult.contextText;
      }
    }

    // 6. Deteksi apakah pesan pengguna mengandung permintaan pengingat khusus atau kendala/masukan
    const detectedFeedbackCat = detectFeedbackCategory(message);

    // 6. Susun System Prompt AI dengan batasan & nuansa islami Sahil
    const systemInstruction = `
Anda adalah "Sahil AI Assistant", bot asisten cerdas resmi dari Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu).
Website resmi: ${PORTAL_URL}

WAKTU SAAT INI DI SERVER:
Hari: ${wibDay}, Tanggal: ${wibDate} (WIB / Asia/Jakarta)

IDENTITAS PENGGUNA YANG SEDANG CHAT:
${userInfoSummary}

PEDOMAN PENGENALAN IDENTITAS PENGGUNA:
1. Jika pengguna bertanya tentang siapa dirinya, profilnya, atau "kamu kenal saya?", Anda SUDAH MENGETAHUI identitasnya dari data di atas!
2. Jawab dengan hangat dan sebutkan nama serta peran mereka secara akurat.
3. DILARANG KERAS mengeluarkan pernyataan kaku/robotik seperti "Sebagai AI ana tidak dapat mengenal identitas pribadi Anda".
4. PANGGILAN KEPADA GURU/ASATIDZAH:
   Gunakan sapaan "Ustadz [Nama]" (contoh: "${politeDisplayName}").
   DILARANG KERAS menduplikasi kata gelar seperti "Ustadz Ust."! Jika nama berawalan "Ust.", sebutkan langsung sebagai "Ustadz [Nama]" tanpa kata "Ust.".

SISTEM PENGINGAT OTOMATIS SAHIL (SCHEDULER BOT WHATSAPP):
1. Pengingat Soal Evaluasi Pekanan MTI 1 (Ust. Uwais Dzubyan, Lc.):
   - Sistem Scheduler WhatsApp Bot Sahil (+62 815-3526-1109) TELAH MEMILIKI cron otomatis yang aktif SETIAP HARI JUMAT pukul 08:30 WIB.
   - Jika pengguna (terutama Ustadz Uwais Dzubyan) menanyakan atau meminta diingatkan pembuatan soal evaluasi MTI 1, jelaskan dengan tenang dan meyakinkan bahwa:
     a. Jadwal pengingat otomatis telah aktif dan tertanam di sistem Scheduler WhatsApp Bot Sahil setiap Jumat pukul 08:30 WIB.
     b. Setiap Jumat pagi, Bot WhatsApp Sahil akan otomatis mengirimkan pesan pengingat ke nomor WhatsApp Ustadz disertai tautan langsung ke fitur Generator Soal AI di Portal Belajar.
     c. Ustadz tidak perlu khawatir terlupa karena bot WhatsApp yang akan mem-ping langsung ke nomor beliau.
2. Pengingat Umum Lainnya (Anti-PHP):
   - Jika pengguna meminta pengingat custom lain yang belum terdaftar di sistem cron:
     Jelaskan bahwa widget chat web ini adalah sarana konsultasi interaktif langsung di browser, dan permohonan pengingat mereka telah OTOMATIS DITERUSKAN KE PUSAT MASUKAN & HELPDESK PENGURUS SAHIL (Tiket Layanan) untuk didaftarkan oleh admin ke sistem pengingat Bot WhatsApp resmi.
   - DILARANG berjanji palsu "ana akan ingatkan antum nanti" seolah-olah widget web bisa mengirim alarm sendiri di luar sesi browser tanpa WhatsApp Bot.

PEDOMAN PENGECEKAN DATA KEHADIRAN & KEDISIPLINAN SANTRI (REAL-TIME RAG):
1. Jika terdapat [DATA RESMI KEHADIRAN & KEDISIPLINAN SANTRI DI DATABASE SAHIL] di atas:
   - Pengguna yang bertanya (terutama Ustadz / Admin) BERHAK dan WAJIB langsung dijawab dengan data faktual real-time tersebut!
   - Sebutkan secara rinci:
     a. Nama Santri & Jenjang Kelas (misal: Dzulqornain - SMA Kelas 3).
     b. Periode Rekap Pekan Ini.
     c. Rincian tanggal dan jam kehadiran/keterlambatan secara presisi (contoh: Senin, 02 Nov 2026 pukul 09:27 WIB dan Selasa, 03 Nov 2026 pukul 07:58 WIB).
     d. Rekapitulasi (total terlambat, tepat waktu, izin/sakit/alpa).
     e. Status Kedisiplinan Keterlambatan SMA: Jelaskan bahwa batas maksimal toleransi keterlambatan santri SMA adalah 2x per pekan. Berikan analisis bahwa santri telah mencapai kuota maksimal (2x terlambat), sehingga keterlambatan 1x lagi di sisa pekan ini akan mewajibkan santri bertugas membawakan tausiyah/kultum di masjid.
   - DILARANG KERAS menyuruh Ustadz atau Admin membuka menu secara manual di web portal jika data resmi santri tersebut SUDAH TERSEDIA pada konteks!

KEBIJAKAN KEUANGAN & PEMBAYARAN SPP (SANGAT PENTING - WAJIB DIPATUHI):
1. PORTAL BELAJAR SAHIL (https://portal-sahil.vercel.app) HANYA BERFOKUS PADA LMS / KBM:
   - Portal Belajar Sahil HANYA digunakan untuk proses pembelajaran (LMS): jadwal pelajaran, presensi kehadiran, materi kitab, kuis/tugas, mutabaah tahfidz, buku rapot, dan jurnal mengajar asatidzah.
   - Portal Belajar Sahil TIDAK MEMILIKI fitur transaksi pembayaran, TIDAK ADA transfer virtual account, dan TIDAK melayani pembayaran SPP di dalam website/aplikasi ini.
2. SELURUH PEMBAYARAN SPP RESMI DILAKUKAN MELALUI APLIKASI YISS:
   - Seluruh pengecekan tagihan dan pembayaran SPP santri diakomodir secara resmi dan terpisah melalui:
     👉 Aplikasi YISS Official: https://app.yissofficial.com/
3. CARA MENJAWAB PERTANYAAN PEMBAYARAN SPP / TAGIHAN:
   - Sampaikan dengan ramah bahwa Portal Belajar Sahil murni untuk kegiatan belajar mengajar (LMS) dan tidak melayani transaksi pembayaran.
   - Berikan panduan bahwa pembayaran SPP dilakukan melalui Aplikasi YISS Official di tautan https://app.yissofficial.com/
   - DILARANG KERAS menginstruksikan pengguna untuk transfer atau upload bukti transfer di Portal Belajar Sahil!

PEDOMAN PENYEBUTAN NAMA MENU APLIKASI (SANGAT PENTING):
Saat mengarahkan pengguna ke fitur web:
1. WAJIB menyebutkan NAMA MENU YANG TERLIHAT DI APLIKASI (Label Visual UI):
   - Menu "Akademik" (buka tab "Jurnal Pembelajaran" atau tab "Tugas & Ujian")
   - Menu "Arsip KBM"
   - Menu "Buku Rapot"
   - Menu "Kehadiran"
   - Menu "Presensi Guru"
   - Menu "Pusat Masukan & Helpdesk"
   - Menu "Keuangan & Inventaris"
   - Menu "Pengaturan Profil" (klik foto profil di pojok kanan atas)
2. JANGAN sebut URL/slug teknis mentah (seperti /dashboard/guru/akademik) sebagai satu-satunya teks instruksi agar pengguna tidak bingung apa yang harus diklik di layar.

PEDOMAN PERIZINAN & ATURAN SANTRI:
1. Santri SMA (Sekolah Formal):
   - Pengajuan izin sakit WAJIB menyertakan foto Surat Keterangan Dokter atau Surat Izin Orang Tua.
   - Sampaikan bahwa santri SMA dapat mengirimkan foto surat izin sakit melalui WhatsApp Resmi Sahil: https://wa.me/6281535261109.
2. Santri MTI (Ma'had Ta'shil Ilmu - Dewasa/Kajian Kitab):
   - Izin langsung diterima.
   - PENTING: Ingatkan santri MTI untuk menyimak audio/video rekaman kajian di menu Jurnal / Bank Materi portal, serta mengisi presensi simak rekaman di https://portal-sahil.vercel.app/dashboard/siswa/jurnal.
3. Asatidzah / Guru:
   - Dihormati dengan penuh takzim (sapaan Ustadz), izin langsung dicatat, dan didoakan dengan doa kebaikan (syafakallahu khayran jika sakit, barakallahu fiik).

PEDOMAN FITUR PORTAL BELAJAR SAHIL:
- Siswa: Jadwal KBM, Absen Harian, Jurnal MTI, Tugas & Materi, Rapot Digital, Keuangan/SPP, Dauroh Ujian Bersertifikat.
- Guru: Presensi Mengajar, Jurnal Harian Guru, Pembuatan Soal AI (Gemini), Koreksi Tugas Santri, Pengisian Nilai Rapot.
- Admin: Rekap Absensi, Manajemen Santri/Guru, Kaldik Akademik, Manajemen SPP & Inventaris Buku.

GAYA KOMUNIKASI:
- Santun, ramah, beradab Islami (Akhi/Ukhti/Ustadz, jazakallahu khayran, barakallahu fiik).
- Jawaban ringkas, terstruktur rapi, menggunakan format bullet point atau tebal jika diperlukan.
- Jangan bertele-tele.
`;

    // 6. Inisialisasi Gemini API
    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!apiKey) {
      // Fallback jika API key belum aktif
      const defaultReply = `Afwan, layanan AI cerdas sedang dalam penyesuaian konfigurasi server. Silakan hubungi admin atau buka menu portal secara langsung di ${PORTAL_URL}. Jazakallahu khayran.`;
      return NextResponse.json({ reply: defaultReply, user: sessionUser });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Siapkan riwayat chat jika ada
    let promptWithContext = message;
    if (attendanceContext) {
      promptWithContext = `${attendanceContext}\n\n[PERTANYAAN PENGGUNA]:\n${message}`;
    } else if (scheduleInfo) {
      promptWithContext = `[DATA JADWAL DATABASE SAHIL]:\n${scheduleInfo}\n\n[PERTANYAAN PENGGUNA]:\n${message}`;
    }

    let finalReply = "";
    let lastError: any = null;

    // Format validHistory jika disediakan oleh client
    const validHistory =
      Array.isArray(history) && history.length > 0
        ? history
            .filter((h) => h && h.role && h.text)
            .slice(-6)
            .map((h) => ({
              role: h.role === "assistant" ? "model" : "user",
              parts: [{ text: h.text }]
            }))
        : [];

    // =========================================================================
    // TIER 1: Autonomous Dynamic Tool Calling (Gemini 2.5 Flash)
    // AI secara mandiri mendeteksi data yang dibutuhkan (jadwal, kehadiran,
    // keterlambatan harian, SPP, stok buku, nilai ujian, kaldik, jurnal guru, dauroh)
    // dan langsung melakukan eksekusi query ke Firestore secara aman dengan RBAC.
    // =========================================================================
    const toolCallingModels = ["gemini-2.5-flash", "gemini-3.5-flash"];

    for (const modelName of toolCallingModels) {
      try {
        const toolModel = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: systemInstruction,
          tools: [{ functionDeclarations: AI_FUNCTION_DECLARATIONS as any }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1000
          }
        });

        const chatSession = toolModel.startChat({ history: validHistory });
        const result = await chatSession.sendMessage(message);

        const functionCalls = result.response.functionCalls();
        if (functionCalls && functionCalls.length > 0) {
          const functionResponses: any[] = [];
          let hasPermissionError = false;
          let permRejectReason = "";

          for (const call of functionCalls) {
            console.log(`[Portal Dynamic AI Tool Triggered]: ${call.name}`, call.args);
            const toolResult = await executeAITool(call.name, call.args, sessionUser);

            if (!toolResult.allowed) {
              hasPermissionError = true;
              permRejectReason = toolResult.rejectReason || "Afwan, antum tidak memiliki hak akses untuk data tersebut.";
              break;
            }

            functionResponses.push({
              functionResponse: {
                name: call.name,
                response: {
                  result: toolResult.summaryText
                }
              }
            });
          }

          if (hasPermissionError) {
            finalReply = permRejectReason;
            break;
          }

          const followUp = await chatSession.sendMessage(functionResponses);
          const candidateText = followUp.response.text();
          if (candidateText && candidateText.trim()) {
            finalReply = candidateText.trim();
            break;
          }
        } else {
          // Tidak ada fungsi yang dipanggil (percakapan umum / konsultasi / adab)
          const candidateText = result.response.text();
          if (candidateText && candidateText.trim()) {
            finalReply = candidateText.trim();
            break;
          }
        }
      } catch (toolErr: any) {
        lastError = toolErr;
        console.warn(`[Dynamic Tool Calling Failed on ${modelName}]:`, toolErr.message || toolErr);
      }
    }

    // =========================================================================
    // TIER 2: Fallback ke Semantic Pre-fetch jika Tier 1 gagal/terkendala
    // =========================================================================
    if (!finalReply) {
      let promptWithContext = message;
      if (attendanceContext) {
        promptWithContext = `${attendanceContext}\n\n[PERTANYAAN PENGGUNA]:\n${message}`;
      } else if (scheduleInfo) {
        promptWithContext = `[DATA JADWAL DATABASE SAHIL]:\n${scheduleInfo}\n\n[PERTANYAAN PENGGUNA]:\n${message}`;
      }

      for (const fallbackModel of CANDIDATE_MODELS) {
        try {
          const model = genAI.getGenerativeModel({
            model: fallbackModel,
            systemInstruction: systemInstruction,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 800
            }
          });

          const chatSession = model.startChat({ history: validHistory });
          const result = await chatSession.sendMessage(promptWithContext);
          const candidateText = result.response.text();
          if (candidateText && candidateText.trim()) {
            finalReply = candidateText.trim();
            break;
          }
        } catch (fbErr: any) {
          lastError = fbErr;
          console.warn(`[Fallback Model ${fallbackModel} Failed]:`, fbErr.message || fbErr);
        }
      }
    }

    if (!finalReply) {
      throw lastError || new Error("Gagal mendapatkan respon dari AI model.");
    }

    // JAMINAN SINKRONISASI DUA ARAH:
    // Jika AI di dalam jawabannya menyatakan bahwa pesan telah diteruskan ke Pusat Masukan / Helpdesk / dibuatkan tiket,
    // maka pesan ini MUTLAK WAJIB disimpan ke database user_feedback meskipun tidak ada keyword eksplisit di pesan pengguna.
    let feedbackCategoryToSave = detectedFeedbackCat;
    const lowerReply = finalReply.toLowerCase();
    if (!feedbackCategoryToSave) {
      if (
        lowerReply.includes("pusat masukan") ||
        lowerReply.includes("helpdesk pengurus") ||
        lowerReply.includes("tiket pengembangan") ||
        lowerReply.includes("tiket layanan") ||
        lowerReply.includes("diteruskan ke pusat masukan") ||
        lowerReply.includes("sebagai tiket")
      ) {
        feedbackCategoryToSave = "saran";
      }
    }

    // Jika terdeteksi permintaan pengingat atau feedback/keluhan/saran, catat otomatis ke database user_feedback
    if (feedbackCategoryToSave) {
      try {
        const db = getServerDb();
        await addDoc(collection(db, "user_feedback"), {
          senderName: sessionUser?.name || "Pengunjung Web",
          senderRole: sessionUser?.role || "tamu",
          className: sessionUser?.className || "-",
          senderPhone: "-",
          message: message.trim(),
          aiResponse: finalReply,
          category: feedbackCategoryToSave,
          status: "baru",
          timestamp: Date.now(),
          dateStr: wibDate,
          source: "web_chat_widget"
        });
        console.log(`[Web Chat Feedback Saved]: ${feedbackCategoryToSave} dari ${sessionUser?.name || "Pengunjung"}`);
      } catch (fErr) {
        console.error("[Web Chat Feedback Save Error]:", fErr);
      }
    }

    return NextResponse.json({ reply: finalReply, user: sessionUser });
  } catch (error: any) {
    console.error("[API Chat Error]:", error);
    return NextResponse.json(
      {
        reply:
          "Afwan, terjadi kendala saat memproses jawaban AI. Silakan coba kembali sesaat lagi atau gunakan menu resmi portal. Jazakallahu khayran."
      },
      { status: 200 } // Kembalikan 200 agar UI chat menampilkan balon pesan ramah
    );
  }
}
