import { z } from "zod";

export const subjectGradebookExamColumnSchema = z.object({
  id: z.string().trim().min(1, "ID kolom ujian wajib diisi").max(80),
  label: z.string().trim().min(1, "Label ujian wajib diisi").max(100),
  assignmentId: z.string().max(120).optional(),
  isPortal: z.boolean().optional(),
});

export const subjectGradebookEntrySchema = z.object({
  studentId: z.string().trim().min(1, "ID santri wajib diisi"),
  studentName: z.string().trim().min(1, "Nama santri wajib diisi"),
  examScores: z.record(
    z.string(),
    z.number().min(0, "Nilai ujian minimal 0").max(100, "Nilai ujian maksimal 100").nullable()
  ),
  taskScores: z
    .record(
      z.string(),
      z.number().min(0, "Nilai tugas minimal 0").max(100, "Nilai tugas maksimal 100").nullable()
    )
    .optional(),
  tugasScore: z.number().min(0, "Nilai tugas minimal 0").max(100, "Nilai tugas maksimal 100"),
  kehadiranScore: z.number().min(0, "Nilai kehadiran minimal 0").max(100, "Nilai kehadiran maksimal 100"),
  adabScore: z.number().min(0, "Nilai adab minimal 0").max(100, "Nilai adab maksimal 100"),
  note: z.string().max(300).optional(),
});

export const GRADEBOOK_SMA_CLASSES = [
  "SMA Kelas 1",
  "SMA Kelas 2",
  "SMA Kelas 3",
] as const;

export const GRADEBOOK_MTI_CLASSES = [
  "MTI - Angkatan 1",
  "MTI - Angkatan 2",
  "MTI - Angkatan 3",
  "MTI - Angkatan 4",
  "MTI - Angkatan 5",
  "MTI - Angkatan 6",
  "Marwah - Angkatan 1",
  "Marwah - Angkatan 2",
  "Marwah - Angkatan 3",
  "Marwah - Angkatan 4",
  "Marwah - Angkatan 5",
  "Marwah - Angkatan 6",
] as const;

export const GRADEBOOK_SUPPORTED_CLASSES = [
  ...GRADEBOOK_SMA_CLASSES,
  ...GRADEBOOK_MTI_CLASSES,
] as const;

export type GradebookClassName = (typeof GRADEBOOK_SUPPORTED_CLASSES)[number];

export const saveSubjectGradebookSchema = z.object({
  className: z.enum(GRADEBOOK_SUPPORTED_CLASSES),
  subjectKey: z.string().trim().min(1, "Kunci mata pelajaran wajib diisi").max(180),
  lessonName: z.string().trim().min(1, "Nama pelajaran wajib diisi").max(140),
  bookName: z.string().trim().min(1, "Nama kitab wajib diisi").max(180),
  examColumns: z
    .array(subjectGradebookExamColumnSchema)
    .min(1, "Minimal 1 kolom ujian wajib tersedia")
    .max(12, "Maksimal 12 kolom ujian"),
  taskColumns: z
    .array(subjectGradebookExamColumnSchema)
    .min(1, "Minimal 1 kolom tugas wajib tersedia")
    .max(12, "Maksimal 12 kolom tugas")
    .optional(),
  entries: z
    .array(subjectGradebookEntrySchema)
    .min(1, "Minimal 1 santri wajib dinilai")
    .max(100, "Maksimal 100 santri dalam satu kelas"),
  mergeEntries: z.boolean().optional(),
});

export type SaveSubjectGradebookInput = z.infer<typeof saveSubjectGradebookSchema>;
