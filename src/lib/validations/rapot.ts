import { z } from "zod";

export const rapotAttendanceOverrideSchema = z.object({
  enabled: z.boolean().default(false),
  hadir: z.number().min(0, "Jumlah hadir tidak boleh negatif").max(365),
  terlambat: z.number().min(0, "Jumlah terlambat tidak boleh negatif").max(365),
  sakit: z.number().min(0, "Jumlah sakit tidak boleh negatif").max(365),
  izin: z.number().min(0, "Jumlah izin tidak boleh negatif").max(365),
  alpa: z.number().min(0, "Jumlah alpa tidak boleh negatif").max(365),
});

export const sdReportGradeOverrideSchema = z.object({
  subject: z.string().min(1, "Nama mata pelajaran wajib diisi"),
  group: z.enum(["A", "B"]),
  tugasAvg: z.number().min(0, "Nilai tugas minimal 0").max(100, "Nilai tugas maksimal 100"),
  ujianAvg: z.number().min(0, "Nilai ujian minimal 0").max(100, "Nilai ujian maksimal 100"),
  finalScore: z.number().min(0, "Nilai akhir minimal 0").max(100, "Nilai akhir maksimal 100"),
  achievementNote: z.string().max(600).optional(),
});

export const sdReportPrintMetaSchema = z.object({
  datePlace: z.string().max(120).default("Semarang, 20 Desember 2024"),
  waliKelasName: z.string().max(120).default(""),
  kepsekName: z.string().max(120).default(""),
  catatanWali: z.string().max(1500).default(""),
  showAttendance: z.boolean().optional(),
});

export const sdHabituationItemSchema = z.object({
  aspect: z.string().min(1, "Aspek pembiasaan wajib diisi").max(160),
  rating: z.string().min(1, "Capaian/predikat wajib diisi").max(80),
  note: z.string().max(300).optional().default(""),
});

export const sdReportOverrideSchema = z.object({
  studentId: z.string().min(1, "ID siswa wajib diisi"),
  studentName: z.string().min(1, "Nama siswa wajib diisi"),
  className: z.string().min(1, "Kelas wajib diisi"),
  academicYear: z.string().min(1, "Tahun ajaran wajib diisi"),
  semester: z.union([z.literal(1), z.literal(2), z.literal("1"), z.literal("2")]).transform((v) =>
    Number(v) === 2 ? (2 as const) : (1 as const)
  ),
  grades: z.array(sdReportGradeOverrideSchema).min(1, "Minimal 1 mata pelajaran wajib diisi"),
  habituationRows: z.array(sdHabituationItemSchema).max(20).optional(),
  attendanceOverride: rapotAttendanceOverrideSchema.optional(),
  printMeta: sdReportPrintMetaSchema.optional(),
});

export const diniyahReportGradeOverrideSchema = z.object({
  subjectKey: z.string().min(1, "Kunci mata pelajaran wajib diisi"),
  lessonName: z.string().min(1, "Nama pelajaran wajib diisi"),
  bookName: z.string().min(1, "Nama kitab wajib diisi"),
  tugasAvg: z.number().min(0).max(100).optional(),
  ujianAvg: z.number().min(0).max(100).optional(),
  kehadiranScore: z.number().min(0).max(100).optional(),
  adabScore: z.number().min(0).max(100).optional(),
  ujianScores: z.array(z.number().min(0).max(100)).max(12).optional(),
  score: z.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
  isManualScore: z.boolean().optional(),
  source: z.enum(["guru_mapel", "admin_override"]).optional(),
  gradedByName: z.string().max(120).optional(),
  gradedAt: z.number().optional(),
});

export const diniyahTahfidzRowSchema = z.object({
  desc: z.string().min(1, "Keterangan tahfidz tidak boleh kosong").max(300),
  score: z.string().min(1, "Nilai tahfidz tidak boleh kosong").max(20),
  predicate: z.string().min(1, "Predikat tahfidz tidak boleh kosong").max(80),
});

export const diniyahReportPrintMetaSchema = z.object({
  program: z.string().max(80).default("MTI"),
  semester: z.string().max(80).default("Semester 6"),
  angkatan: z.string().max(80).default("Angkatan 1"),
  academicYear: z.string().max(80).default("2025/2026"),
  datePlace: z.string().max(120).default("Semarang, 03 Januari 2026"),
  pembinaName: z.string().max(120).default("Ustadz Abu Utsman Arifin"),
  mudirName: z.string().max(120).default("Ustadz Ryan R Hakim, S.pd"),
  waliSantriName: z.string().max(120).optional(),
  adabStatus: z.string().max(80).default("Baik"),
  kedisiplinanStatus: z.string().max(80).default("Baik"),
});

export const diniyahReportOverrideSchema = z.object({
  studentId: z.string().min(1, "ID santri wajib diisi"),
  studentName: z.string().min(1, "Nama santri wajib diisi"),
  className: z.string().min(1, "Kelas wajib diisi"),
  grades: z.array(diniyahReportGradeOverrideSchema),
  hiddenSubjectKeys: z.array(z.string().min(1).max(120)).max(40).optional(),
  attendanceOverride: rapotAttendanceOverrideSchema.optional(),
  tahfidzQuranRows: z.array(diniyahTahfidzRowSchema).optional(),
  tahfidzMutunRows: z.array(diniyahTahfidzRowSchema).optional(),
  printMeta: diniyahReportPrintMetaSchema.optional(),
});

export const saveDiniyahPrintMetaSchema = z.object({
  studentId: z.string().min(1, "ID santri wajib diisi"),
  studentName: z.string().min(1, "Nama santri wajib diisi"),
  className: z.string().min(1, "Kelas wajib diisi"),
  printMeta: diniyahReportPrintMetaSchema,
  fallbackGrades: z.array(diniyahReportGradeOverrideSchema).optional(),
});

export const saveSDPrintMetaSchema = z.object({
  studentId: z.string().min(1, "ID siswa wajib diisi"),
  studentName: z.string().min(1, "Nama siswa wajib diisi"),
  className: z.string().min(1, "Kelas wajib diisi"),
  academicYear: z.string().min(1, "Tahun ajaran wajib diisi"),
  semester: z.union([z.literal(1), z.literal(2), z.literal("1"), z.literal("2")]).transform((v) =>
    Number(v) === 2 ? (2 as const) : (1 as const)
  ),
  printMeta: sdReportPrintMetaSchema,
  fallbackGrades: z.array(sdReportGradeOverrideSchema).optional(),
});

export const rapotKopUnitSchema = z.object({
  foundationName: z.string().min(1, "Nama yayasan / lembaga wajib diisi").max(160),
  schoolName: z.string().min(1, "Nama sekolah / ma'had wajib diisi").max(160),
  subtitle: z.string().max(240).optional().default(""),
  address: z.string().min(1, "Alamat sekolah wajib diisi").max(260),
  contactLine: z.string().max(200).optional().default(""),
  documentTitle: z.string().min(1, "Judul dokumen rapot wajib diisi").max(160),
  city: z.string().max(80).optional().default(""),
  principalTitle: z.string().max(120).optional().default(""),
  principalName: z.string().max(120).optional().default(""),
  signatureDate: z.string().trim().regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Format tanggal TTD rapot harus YYYY-MM-DD").optional().default(""),
});

export const rapotKopSettingsSchema = z.object({
  sd: rapotKopUnitSchema,
  tk: rapotKopUnitSchema,
  sma: rapotKopUnitSchema,
  mti: rapotKopUnitSchema,
});

export const studentNomorIndukItemSchema = z.object({
  studentId: z.string().trim().min(1, "ID siswa wajib diisi."),
  nomorInduk: z.string().trim().max(40, "Nomor Induk maksimal 40 karakter."),
});

export const bulkStudentNomorIndukSchema = z.object({
  entries: z
    .array(studentNomorIndukItemSchema)
    .min(1, "Minimal 1 siswa yang disimpan.")
    .max(300, "Maksimal 300 siswa dalam satu kali penyimpanan."),
});

export const studentPrintIdentitySchema = z.object({
  studentId: z.string().trim().min(1, "ID siswa wajib diisi."),
  name: z.string().trim().min(2, "Nama santri minimal 2 karakter.").max(120, "Nama maksimal 120 karakter."),
  nomorInduk: z.string().trim().max(40, "Nomor Induk maksimal 40 karakter."),
  address: z.string().trim().max(300, "Alamat maksimal 300 karakter.").optional().default(""),
});
