/**
 * Unified Multi-Domain AI Tool Calling & Dynamic RAG Engine
 * Portal Belajar Sahil (Sahabat Ilmu & Ma'had Ta'shil Ilmu)
 * 
 * Enforces strict Server-First RBAC, Asia/Jakarta (WIB) timezone,
 * and zero-hallucination dynamic Firestore querying.
 */

import { collection, getDocs, query, where, limit } from "firebase/firestore";
import { getServerDb } from "./db";
import { SessionUser } from "./jwt";
import {
  getWIBDateString,
  getWIBDayName,
  getWIBWeekInfo,
  formatIndonesianDateWithDay,
  formatIndonesianDate
} from "@/lib/utils/date";

export interface ToolResult {
  allowed: boolean;
  rejectReason?: string;
  data?: any;
  summaryText: string;
}

function cleanTeacherTitle(name: string): string {
  return name.replace(/^(ust\.|ustadz|ustadzah|guru|coach|pak|ibu)\s+/i, "").trim();
}

function normalizePhonetic(str: string): string {
  return str
    .toLowerCase()
    .replace(/qor/g, "qar")
    .replace(/qur/g, "qar")
    .replace(/zulf/g, "dzulf")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export const AI_FUNCTION_DECLARATIONS = [
  {
    name: "getStudentAttendance",
    description:
      "Mendapatkan data kehadiran, absensi harian/mingguan, status keterlambatan, atau rekapitulasi kedisiplinan santri dari database Sahil. Gunakan untuk menanyakan santri perorangan (misal: 'cek kehadiran dzulqarnain minggu ini', 'apakah ananda hadir hari ini') maupun rekap daftar santri (misal: 'siapa santri terlambat hari ini').",
    parameters: {
      type: "OBJECT",
      properties: {
        queryType: {
          type: "STRING",
          enum: ["daftar_terlambat", "rekap_harian", "santri_spesifik", "status_kedisiplinan"],
          description: "Jenis pencarian presensi. Pilih 'santri_spesifik' jika menanyakan kehadiran santri perorangan tertentu."
        },
        targetDate: {
          type: "STRING",
          description: "Tanggal atau rentang waktu presensi: YYYY-MM-DD, 'hari ini', 'kemarin', 'minggu ini', 'pekan ini'"
        },
        studentName: {
          type: "STRING",
          description: "Nama santri jika menanyakan santri perorangan"
        },
        className: {
          type: "STRING",
          description: "Filter jenjang kelas jika ada (misal: 'SMA Kelas 3', 'MTI')"
        }
      },
      required: ["queryType"]
    }
  },
  {
    name: "getKbmSchedule",
    description:
      "Mendapatkan jadwal resmi KBM di ma'had dari database Sahil (mata pelajaran, pengampu, kelas, jam sesi, dan lokasi mengajar). Gunakan untuk pertanyaan jadwal hari ini, besok, jadwal ustadz tertentu, maupun pertanyaan guru seperti 'sekarang saya ngajar dimana', 'jadwal mengajar saya hari ini', atau jadwal kelas tertentu.",
    parameters: {
      type: "OBJECT",
      properties: {
        targetDay: {
          type: "STRING",
          description: "Nama hari: Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Ahad, hari ini, besok"
        },
        teacherName: {
          type: "STRING",
          description: "Nama ustadz / guru pengampu jika mencari jadwal guru tertentu"
        },
        className: {
          type: "STRING",
          description: "Nama kelas / angkatan santri jika mencari jadwal kelas tertentu"
        }
      }
    }
  },
  {
    name: "getAssignmentsAndQuizzes",
    description:
      "Mendapatkan daftar tugas, kuis, soal evaluasi KBM, atau penugasan santri yang aktif di portal.",
    parameters: {
      type: "OBJECT",
      properties: {
        className: {
          type: "STRING",
          description: "Filter nama kelas atau angkatan santri"
        },
        subject: {
          type: "STRING",
          description: "Mata pelajaran yang dicari (misal: Nahwu, Fiqih, Balaghah)"
        }
      }
    }
  },
  {
    name: "getStudentExamScores",
    description:
      "Mendapatkan rekapitulasi nilai ujian, skor pengerjaan kuis, atau hasil tugas santri dari database.",
    parameters: {
      type: "OBJECT",
      properties: {
        studentName: {
          type: "STRING",
          description: "Nama santri yang dicari nilainya"
        },
        subject: {
          type: "STRING",
          description: "Mata pelajaran kuis/tugas"
        }
      }
    }
  },
  {
    name: "getBillingAndSpp",
    description:
      "Mendapatkan catatan arsip tagihan SPP santri. PERHATIAN: Pembayaran SPP tidak dilakukan di portal belajar, melainkan melalui aplikasi resmi YISS (https://app.yissofficial.com/).",
    parameters: {
      type: "OBJECT",
      properties: {
        studentName: {
          type: "STRING",
          description: "Nama santri yang dicek tagihannya"
        },
        status: {
          type: "STRING",
          enum: ["belum_lunas", "lunas", "semua"],
          description: "Filter status pembayaran"
        }
      }
    }
  },
  {
    name: "getInventoryStock",
    description:
      "Mendapatkan informasi stok buku pelajaran, kitab ajar, atau inventaris ma'had di gudang.",
    parameters: {
      type: "OBJECT",
      properties: {
        itemName: {
          type: "STRING",
          description: "Nama barang atau judul kitab/buku (misal: 'Jurumiyyah', 'Balaghoh', 'Kasyfu Subhat')"
        }
      }
    }
  },
  {
    name: "getAcademicCalendar",
    description:
      "Mendapatkan kalender pendidikan akademik (kaldik), agenda ma'had, tanggal libur, dauroh, atau pekan ujian.",
    parameters: {
      type: "OBJECT",
      properties: {
        month: {
          type: "STRING",
          description: "Bulan atau topik agenda (misal: 'November 2026', 'Desember 2026', 'libur')"
        }
      }
    }
  },
  {
    name: "getTeacherTeachingJournals",
    description:
      "Mendapatkan data presensi mengajar asatidzah dan status pengisian jurnal KBM harian guru.",
    parameters: {
      type: "OBJECT",
      properties: {
        teacherName: {
          type: "STRING",
          description: "Nama ustadz / guru pengampu"
        },
        targetDate: {
          type: "STRING",
          description: "Tanggal KBM (YYYY-MM-DD, 'hari ini', 'kemarin')"
        }
      }
    }
  },
  {
    name: "getDaurohInfo",
    description:
      "Mendapatkan informasi program Dauroh Ilmiah bersertifikat di Portal Belajar Sahil (judul, kuota, materi, passing grade).",
    parameters: {
      type: "OBJECT",
      properties: {
        daurohTitle: {
          type: "STRING",
          description: "Judul dauroh jika mencari program spesifik"
        }
      }
    }
  }
];

export async function executeAITool(
  toolName: string,
  args: Record<string, any>,
  sessionUser: SessionUser | null
): Promise<ToolResult> {
  const db = getServerDb();
  const todayWIB = getWIBDateString();

  switch (toolName) {
    // -------------------------------------------------------------
    // 1. PRESENSI & KETERLAMBATAN SANTRI
    // -------------------------------------------------------------
    case "getStudentAttendance": {
      const isGuruOrAdmin =
        sessionUser?.role === "admin" ||
        sessionUser?.role === "guru" ||
        sessionUser?.role === "wali_kelas";

      // Resolusi tanggal
      let targetDate = todayWIB;
      const rawDate = (args.targetDate || "").toLowerCase();
      if (rawDate.includes("kemarin")) {
        const [y, m, day] = todayWIB.split("-").map(Number);
        const d = new Date(y, m - 1, day - 1, 12, 0, 0);
        targetDate = getWIBDateString(d);
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(args.targetDate || "")) {
        targetDate = args.targetDate;
      }

      const isStudentSpecific =
        args.queryType === "santri_spesifik" || (args.studentName && args.studentName.trim().length >= 3);

      // A. Query Santri Spesifik
      if (isStudentSpecific) {
        // RBAC: Siswa hanya boleh lihat diri sendiri
        if (sessionUser?.role === "siswa") {
          const sNameNorm = normalizePhonetic(sessionUser.name);
          const qNameNorm = normalizePhonetic(args.studentName || "");
          if (!sNameNorm.includes(qNameNorm) && !qNameNorm.includes(sNameNorm)) {
            return {
              allowed: false,
              rejectReason:
                "Afwan Akhi, demi menjaga privasi dan adab santri, data presensi santri lain hanya dapat diakses oleh Asatidzah dan Pengurus.",
              summaryText: "Akses ditolak: Santri tidak berhak melihat data presensi santri lain."
            };
          }
        } else if (!sessionUser) {
          return {
            allowed: false,
            rejectReason:
              "Afwan, data presensi santri bersifat rahasia dan hanya dapat diakses oleh Asatidzah atau Pengurus yang telah login.",
            summaryText: "Akses ditolak: Tamu belum login."
          };
        }

        // Cari santri di users
        const uSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "siswa"), limit(100))
        );
        let matched: any = null;
        const normQ = normalizePhonetic(args.studentName || "");

        uSnap.forEach((docSnap) => {
          if (matched) return;
          const u = { id: docSnap.id, ...docSnap.data() };
          const uNorm = normalizePhonetic((u as any).name || "");
          if (uNorm.includes(normQ) || normQ.includes(uNorm)) {
            matched = u;
          }
        });

        if (!matched) {
          return {
            allowed: true,
            summaryText: `Santri dengan nama '${args.studentName}' tidak ditemukan di database siswa aktif Sahil.`
          };
        }

        // Ambil riwayat attendance santri
        const attSnap = await getDocs(
          query(collection(db, "attendance"), where("studentId", "==", matched.id))
        );
        const records = attSnap.docs.map((d) => d.data() as any);
        records.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

        const week = getWIBWeekInfo(0);
        const weekRecords = records.filter(
          (r) => r.date >= week.startDateStr && r.date <= week.endDateStr
        );
        const lateRecords = weekRecords.filter((r) => r.status === "terlambat");
        const hadirRecords = weekRecords.filter((r) => r.status === "hadir");

        const lateLines = weekRecords
          .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
          .map((r) => `• ${formatIndonesianDateWithDay(r.date)}: ${(r.status || "HADIR").toUpperCase()} ${r.time ? `(Pukul ${r.time} WIB)` : ""} ${r.note ? `[${r.note}]` : ""}`.trim())
          .join("\n");

        const isSMA = (matched.className || "").toUpperCase().includes("SMA");
        let evalDisiplin = "";
        if (isSMA) {
          if (lateRecords.length === 0) evalDisiplin = "Tertib Tepat Waktu (0x terlambat).";
          else if (lateRecords.length === 1) evalDisiplin = "Waspada: 1x terlambat. Sisa toleransi: 1x lagi di pekan ini.";
          else if (lateRecords.length === 2) evalDisiplin = "PERINGATAN KRITIS: 2x terlambat. Kuota toleransi pekan ini telah HABIS! Terlambat 1x lagi akan mewajibkan santri bertugas tausiyah/kultum di masjid.";
          else evalDisiplin = `TINDAKAN DISIPLIN: Melebihi toleransi (${lateRecords.length}x terlambat, batas toleransi 2x). Santri dikenakan sanksi membawakan kultum/tausiyah Ba'da Dzuhur di masjid.`;
        } else {
          evalDisiplin = `Total keterlambatan pekan ini: ${lateRecords.length}x.`;
        }

        return {
          allowed: true,
          data: { student: matched.name, weekLabel: week.formattedRange, lateCount: lateRecords.length, records: weekRecords },
          summaryText: `
[DATA PRESENSI SANTRI DARI DATABASE SAHIL]:
• Nama: ${matched.name} (${matched.className || "Santri"})
• Periode: Pekan Ini (${week.formattedRange})
• Rincian Presensi:
${lateLines || "• Belum ada catatan presensi pada pekan ini."}
• Rekap: Hadir Tepat Waktu: ${hadirRecords.length} hari, Terlambat: ${lateRecords.length} kali.
• Evaluasi Kedisiplinan Keterlambatan SMA (Batas Maksimal 2x): ${evalDisiplin}
`
        };
      }

      // B. Query Rekap Harian / Daftar Santri Terlambat Hari Ini
      if (!isGuruOrAdmin) {
        return {
          allowed: false,
          rejectReason: "Afwan, rekap presensi seluruh santri hanya dapat diakses oleh Asatidzah dan Pengurus.",
          summaryText: "Akses ditolak: Bukan guru atau admin."
        };
      }

      const dailySnap = await getDocs(
        query(collection(db, "attendance"), where("date", "==", targetDate))
      );
      const records = dailySnap.docs.map((d) => d.data() as any);
      const late = records.filter((r) => r.status === "terlambat");
      const hadir = records.filter((r) => r.status === "hadir");

      const lateList = late.length > 0
        ? late.map((r, i) => `${i + 1}. **${r.studentName}** (${r.className || "SMA"}) - Pukul **${r.time || "07:30"} WIB**${r.note ? ` [${r.note}]` : ""}`).join("\n")
        : "Alhamdulillah, tidak ada santri yang terlambat pada tanggal ini (seluruhnya tertib).";

      const hadirList = hadir.length > 0
        ? hadir.map((r, i) => `${i + 1}. ${r.studentName} (${r.className || "SMA"}) - Pukul ${r.time || "07:30"} WIB`).join("\n")
        : "Belum ada santri tercatat hadir.";

      return {
        allowed: true,
        data: { targetDate, total: records.length, lateCount: late.length, lateStudents: late },
        summaryText: `
[DATA RESMI PRESENSI & KETERLAMBATAN REAL-TIME DARI DATABASE SAHIL]:
• Hari & Tanggal: ${formatIndonesianDateWithDay(targetDate)} (WIB)
• Total Santri Masuk Presensi: ${records.length} santri
• Ringkasan Jumlah: Terlambat ${late.length} santri, Hadir Tepat Waktu ${hadir.length} santri.

• DAFTAR SANTRI TERLAMBAT HARI INI (${late.length} Santri):
${lateList}

• DAFTAR SANTRI HADIR TEPAT WAKTU (${hadir.length} Santri):
${hadirList}

• STANDAR DISIPLIN: Jam batas masuk normal adalah 07:30 WIB. Santri di daftar terlambat tiba setelah 07:30 WIB.
`
      };
    }

    // -------------------------------------------------------------
    // 2. JADWAL KBM RESMI
    // -------------------------------------------------------------
    case "getKbmSchedule": {
      let targetDay = args.targetDay || getWIBDayName();
      if (targetDay.toLowerCase() === "hari ini") targetDay = getWIBDayName();
      else if (targetDay.toLowerCase() === "besok") {
        const days = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        targetDay = days[(new Date().getDay() + 1) % 7];
      }

      const qSched = query(
        collection(db, "schedules"),
        where("hari", "==", targetDay),
        limit(25)
      );
      const snap = await getDocs(qSched);
      if (snap.empty) {
        return {
          allowed: true,
          summaryText: `Tidak ada jadwal resmi di database untuk hari ${targetDay}.`
        };
      }

      const lines: string[] = [];
      const rawTeacher = args.teacherName || (sessionUser?.role === "guru" ? sessionUser.name : "");
      const teacherFilter = rawTeacher.toLowerCase().replace(/^(ust\.|ustadz|guru|coach|pak|ibu)\s+/i, "").trim();

      const nowWIB = new Date();
      const timeStrWIB =
        nowWIB.toLocaleTimeString("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit"
        }) + " WIB";

      snap.forEach((d) => {
        const data = d.data();
        const schedClass = data.className || data.angkatan || d.id;
        if (args.className && !schedClass.toLowerCase().includes(args.className.toLowerCase())) {
          return;
        }

        const slotDefsMap: Record<string, string> = {};
        if (Array.isArray(data.slotDefs)) {
          data.slotDefs.forEach((sd: any) => {
            if (sd.id) slotDefsMap[sd.id] = sd.time || sd.name || "";
          });
        }

        const classLines: string[] = [];
        if (data.slots && typeof data.slots === "object") {
          Object.entries(data.slots).forEach(([slotId, slotVal]: [string, any]) => {
            if (!slotVal || typeof slotVal !== "object") return;
            const mapel = slotVal.subject || slotVal.mapel || "";
            if (!mapel || mapel === "Kosong" || mapel === "-") return;
            const guru = slotVal.teacher || slotVal.guru || "";
            if (teacherFilter && !guru.toLowerCase().includes(teacherFilter)) return;
            const jam = slotDefsMap[slotId] || slotVal.time || slotVal.jam || (slotId.includes("mti") ? "Ba'da Maghrib" : slotId);
            classLines.push(`   - ${jam}: ${mapel} (${guru || "Pengampu Terjadwal"})`);
          });
        }

        if (classLines.length > 0) {
          lines.push(`• Kelas: ${schedClass}`);
          lines.push(...classLines);
        }
      });

      return {
        allowed: true,
        summaryText: lines.length > 0
          ? `[WAKTU SERVER SAAT INI: Hari ${targetDay}, Pukul ${timeStrWIB}]
[JADWAL RESMI HARI ${targetDay.toUpperCase()} DI DATABASE SAHIL]:\n` + lines.join("\n") +
            `\n\nPetunjuk Khusus: Jika pengguna menanyakan sesi saat ini atau 'sekarang saya ngajar dimana', cocokkan jam saat ini (${timeStrWIB}) dengan rentang jam di atas dan sebutkan secara langsung nama kelas dan mapelnya.`
          : `Tidak ada jadwal KBM yang cocok untuk filter '${rawTeacher || args.className || ""}' pada hari ${targetDay}.`
      };
    }

    // -------------------------------------------------------------
    // 3. TUGAS & KUIS AKADEMIK
    // -------------------------------------------------------------
    case "getAssignmentsAndQuizzes": {
      const qSnap = await getDocs(query(collection(db, "quizzes"), limit(30)));
      if (qSnap.empty) {
        return {
          allowed: true,
          summaryText: "Belum ada data tugas atau kuis aktif di database portal."
        };
      }

      const quizzes = qSnap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      let filtered = quizzes;

      if (sessionUser?.role === "siswa" && sessionUser.className) {
        filtered = filtered.filter((q) =>
          (q.angkatan || q.className || "").toLowerCase().includes(sessionUser.className!.toLowerCase())
        );
      } else if (args.className) {
        filtered = filtered.filter((q) =>
          (q.angkatan || q.className || "").toLowerCase().includes(args.className.toLowerCase())
        );
      }

      if (args.subject) {
        filtered = filtered.filter((q) =>
          (q.subject || "").toLowerCase().includes(args.subject.toLowerCase())
        );
      }

      const list = filtered.slice(0, 10).map((q, i) => {
        const qCount = Array.isArray(q.questions) ? q.questions.length : "-";
        return `${i + 1}. **${q.subject || "Tugas"}** (${q.angkatan || q.className || "Umum"}) - Pengampu: ${q.ustadzName || "Asatidzah"} [${qCount} Soal]`;
      });

      return {
        allowed: true,
        summaryText: list.length > 0
          ? `[DAFTAR TUGAS & KUIS AKTIF DI DATABASE PORTAL SAHIL]:\n` + list.join("\n")
          : `Tidak ditemukan tugas/kuis yang cocok dengan kriteria '${args.subject || args.className || ""}'.`
      };
    }

    // -------------------------------------------------------------
    // 4. NILAI & HASIL UJIAN SANTRI
    // -------------------------------------------------------------
    case "getStudentExamScores": {
      // RBAC
      if (sessionUser?.role === "siswa") {
        const sNameNorm = normalizePhonetic(sessionUser.name);
        const qNameNorm = normalizePhonetic(args.studentName || "");
        if (qNameNorm && !sNameNorm.includes(qNameNorm) && !qNameNorm.includes(sNameNorm)) {
          return {
            allowed: false,
            rejectReason: "Afwan, santri hanya dapat melihat rekapitulasi nilai ujian pribadi.",
            summaryText: "Akses ditolak: Santri tidak boleh mengintip nilai santri lain."
          };
        }
      } else if (!sessionUser) {
        return {
          allowed: false,
          rejectReason: "Afwan, data nilai ujian hanya dapat diakses setelah login.",
          summaryText: "Akses ditolak: Tamu belum login."
        };
      }

      const targetStudent = args.studentName || (sessionUser?.role === "siswa" ? sessionUser.name : "");
      const answersSnap = await getDocs(query(collection(db, "student_answers"), limit(100)));
      const allAnswers = answersSnap.docs.map((d) => d.data() as any);

      let filtered = allAnswers;
      if (targetStudent) {
        const tNorm = normalizePhonetic(targetStudent);
        filtered = filtered.filter((a) => normalizePhonetic(a.studentName || "").includes(tNorm));
      }

      if (filtered.length === 0) {
        return {
          allowed: true,
          summaryText: `Belum ada catatan nilai ujian masuk di database untuk santri '${targetStudent}'.`
        };
      }

      const list = filtered.slice(0, 10).map((a, i) => {
        return `${i + 1}. **${a.studentName}** - Nilai: **${a.score ?? "-"}** (${a.correctCount ?? "-"}/${a.totalQuestions ?? "-"} Soal Benar) - Tanggal: ${a.date || a.submittedAt || "-"}`;
      });

      return {
        allowed: true,
        summaryText: `[DATA HASIL UJIAN & NILAI KUIS DARI DATABASE SAHIL]:\n` + list.join("\n")
      };
    }

    // -------------------------------------------------------------
    // 5. TAGIHAN KEUANGAN & SPP
    // -------------------------------------------------------------
    case "getBillingAndSpp": {
      // RBAC
      if (sessionUser?.role === "siswa") {
        const sNameNorm = normalizePhonetic(sessionUser.name);
        const qNameNorm = normalizePhonetic(args.studentName || "");
        if (qNameNorm && !sNameNorm.includes(qNameNorm) && !qNameNorm.includes(sNameNorm)) {
          return {
            allowed: false,
            rejectReason: "Afwan, santri hanya dapat melihat tagihan SPP milik pribadi.",
            summaryText: "Akses ditolak: Santri tidak boleh melihat tagihan santri lain."
          };
        }
      } else if (!sessionUser) {
        return {
          allowed: false,
          rejectReason: "Afwan, data keuangan dan SPP santri hanya dapat diakses setelah login.",
          summaryText: "Akses ditolak: Tamu belum login."
        };
      }

      const targetStudent = args.studentName || (sessionUser?.role === "siswa" ? sessionUser.name : "");
      const invSnap = await getDocs(query(collection(db, "invoices"), limit(100)));
      const invoices = invSnap.docs.map((d) => d.data() as any);

      let filtered = invoices;
      if (targetStudent) {
        const tNorm = normalizePhonetic(targetStudent);
        filtered = filtered.filter((i) => normalizePhonetic(i.studentName || "").includes(tNorm));
      }

      if (args.status && args.status !== "semua") {
        const stLower = args.status.toLowerCase();
        filtered = filtered.filter((i) => (i.status || "").toLowerCase().includes(stLower));
      }

      if (filtered.length === 0) {
        return {
          allowed: true,
          summaryText: targetStudent
            ? `Alhamdulillah, tidak ada tagihan SPP / iuran ${args.status || ""} yang tercatat untuk santri '${targetStudent}'.`
            : "Tidak ada tagihan yang cocok dengan filter."
        };
      }

      const list = filtered.slice(0, 10).map((inv, idx) => {
        const rp = new Intl.NumberFormat("id-ID").format(inv.amount || 0);
        return `${idx + 1}. **${inv.studentName}** - ${inv.itemName || "SPP"}: **Rp ${rp}** [Status: ${(inv.status || "Belum Lunas").toUpperCase()}] (Jatuh Tempo: ${inv.dueDate || "-"})`;
      });

      return {
        allowed: true,
        summaryText:
          `[DATA ARSIP TAGIHAN KEUANGAN & SPP]:\n` +
          list.join("\n") +
          `\n\n[PENTING - ALUR PEMBAYARAN RESMI]:\nPortal Belajar Sahil HANYA berfungsi sebagai platform LMS KBM dan TIDAK MELAYANI transaksi pembayaran. Pembayaran SPP dan administrasi keuangan santri dilakukan secara resmi melalui Aplikasi YISS di: https://app.yissofficial.com/. Silakan arahkan santri/wali untuk membuka aplikasi tersebut.`
      };
    }

    // -------------------------------------------------------------
    // 6. STOK BUKU & INVENTARIS
    // -------------------------------------------------------------
    case "getInventoryStock": {
      const invSnap = await getDocs(collection(db, "inventory"));
      if (invSnap.empty) {
        return {
          allowed: true,
          summaryText: "Data inventaris belum tersedia di database."
        };
      }

      const items = invSnap.docs.map((d) => d.data() as any);
      let filtered = items;

      if (args.itemName) {
        const kw = args.itemName.toLowerCase().trim();
        filtered = filtered.filter((it) => (it.name || "").toLowerCase().includes(kw));
      }

      if (filtered.length === 0) {
        return {
          allowed: true,
          summaryText: `Barang atau kitab '${args.itemName}' tidak ditemukan dalam katalog inventaris ma'had.`
        };
      }

      const list = filtered.slice(0, 15).map((it, idx) => {
        return `${idx + 1}. **${it.name}** — Sisa Stok: **${it.quantity} ${it.unit || "Buku"}** (Kategori: ${it.category || "Kitab"})`;
      });

      return {
        allowed: true,
        summaryText: `[DATA RESMI STOK BUKU & INVENTARIS MA'HAD SAHIL]:\n` + list.join("\n")
      };
    }

    // -------------------------------------------------------------
    // 7. KALENDER AKADEMIK & AGENDA
    // -------------------------------------------------------------
    case "getAcademicCalendar": {
      const kaldikSnap = await getDocs(collection(db, "kaldik"));
      if (kaldikSnap.empty) {
        return {
          allowed: true,
          summaryText: "Belum ada agenda kalender akademik resmi yang tersimpan."
        };
      }

      const events = kaldikSnap.docs.map((d) => d.data() as any);
      let filtered = events;

      if (args.month) {
        const m = args.month.toLowerCase();
        filtered = filtered.filter((e) =>
          (e.title || "").toLowerCase().includes(m) ||
          (e.startDate || "").includes(m) ||
          (e.notes || "").toLowerCase().includes(m)
        );
      }

      // Urutkan berdasarkan tanggal mulai
      filtered.sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));

      const list = (filtered.length > 0 ? filtered : events).slice(0, 8).map((e, idx) => {
        return `${idx + 1}. **${e.title}** (Tanggal: ${formatIndonesianDate(e.startDate)} s.d. ${formatIndonesianDate(e.endDate)}) [Tipe: ${e.type || "Kegiatan"}]`;
      });

      return {
        allowed: true,
        summaryText: `[AGENDA RESMI KALENDER PENDIDIKAN SAHIL]:\n` + list.join("\n")
      };
    }

    // -------------------------------------------------------------
    // 8. JURNAL MENGAJAR ASATIDZAH
    // -------------------------------------------------------------
    case "getTeacherTeachingJournals": {
      if (sessionUser && sessionUser.role !== "admin" && sessionUser.role !== "guru") {
        return {
          allowed: false,
          rejectReason: "Afwan, data jurnal mengajar hanya dapat diakses oleh Asatidzah dan Pengurus.",
          summaryText: "Akses ditolak: Bukan guru atau admin."
        };
      }

      const targetDate = args.targetDate || todayWIB;
      const tSnap = await getDocs(
        query(collection(db, "teacher_attendance"), where("date", "==", targetDate))
      );
      const records = tSnap.docs.map((d) => d.data() as any);

      if (records.length === 0) {
        return {
          allowed: true,
          summaryText: `Belum ada presensi jurnal mengajar asatidzah yang tercatat pada tanggal ${targetDate}.`
        };
      }

      const list = records.map((r, i) => `${i + 1}. **${r.teacherName}** - Sesi: ${r.sessionType || "KBM"} [Status: ${(r.status || "Hadir").toUpperCase()}] ${r.notes ? `(${r.notes})` : ""}`);

      return {
        allowed: true,
        summaryText: `[DATA RESMI JURNAL MENGAJAR GURU TANGGAL ${targetDate}]:\n` + list.join("\n")
      };
    }

    // -------------------------------------------------------------
    // 9. DAUROH ILMIAH
    // -------------------------------------------------------------
    case "getDaurohInfo": {
      const dSnap = await getDocs(collection(db, "dauroh"));
      if (dSnap.empty) {
        return {
          allowed: true,
          summaryText: "Saat ini belum ada program dauroh yang sedang aktif."
        };
      }

      const daurohs = dSnap.docs.map((d) => d.data() as any);
      const list = daurohs.map((d, i) => {
        return `${i + 1}. **${d.title}** (Tanggal: ${d.date || "-"}) — Passing Grade Ujian: ${d.examPassingGrade || 70} [Kuota: ${d.quota || "Umum"}]`;
      });

      return {
        allowed: true,
        summaryText: `[PROGRAM DAUROH ILMIAH BERSERTIFIKAT SAHIL]:\n` + list.join("\n")
      };
    }

    default:
      return {
        allowed: true,
        summaryText: `Tool ${toolName} belum didukung.`
      };
  }
}
