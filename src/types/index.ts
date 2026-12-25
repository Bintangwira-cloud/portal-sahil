export type SchoolCategory = "SMA" | "MTI" | "Marwah" | "SD" | "TK" | "Tahsina" | "Umum" | "Lainnya";

export interface ClassDefinition {
  id: string; // e.g. "SMA-1", "MTI-1"
  name: string; // Canonical name e.g. "SMA Kelas 1", "MTI - Angkatan 1"
  category: string;
  level: number;
}

export interface User {
  id?: string;
  username: string;
  nomorInduk?: string;
  name: string;
  role: "admin" | "guru" | "wali_kelas" | "pengajar_tahsina" | "siswa" | "wali_murid";
  className?: string;
  category?: string;
  email?: string;
  phone?: string;
  address?: string;
  birthDate?: string;
  gender?: "L" | "P" | string;
  isWaliKelas?: boolean;
  waliKelasFor?: string;
  createdAt?: number;
  receiveReminders?: boolean;
  session?: string;
  notes?: string;
}

export interface Attendance {
  id?: string;
  studentId: string;
  studentName: string;
  category?: string;
  className: string;
  date: string; // YYYY-MM-DD (Asia/Jakarta)
  timestamp: number;
  time?: string; // HH:mm:ss (Asia/Jakarta)
  status: "hadir" | "terlambat" | "izin" | "sakit" | "alpa" | "libur" | "belum" | "hadir_rekaman" | string;
  note?: string;
  recordedBy?: string;
  // Kepulangan (Departure) Fields
  departureStatus?: "pulang" | "belum_pulang" | "ekskul" | "dijemput" | "menunggu" | string;
  departureTime?: string;
  departureNote?: string;
  departureRecordedBy?: string;
  departureTimestamp?: number;
}

export interface LeaveRequest {
  id?: string;
  studentId: string;
  studentName: string;
  category?: string;
  className: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: "sakit" | "izin" | "lainnya";
  description: string;
  status: "pending" | "approved" | "rejected";
  timestamp: number;
}

export interface ScheduleItem {
  id?: string;
  classId?: string;
  className: string;
  category?: string;
  hari: string;
  slotId: string;
  slotName: string;
  time: string;
  subject: string;
  teacherId?: string;
  teacherName: string;
  notes?: string;
}

export interface DailyProgress {
  id?: string;
  teacherId: string;
  teacherName: string;
  category?: string;
  classId?: string;
  className: string;
  slotId?: string;
  subject: string;
  topic?: string;
  chapter?: string;
  pageOrAyah?: string;
  attendanceCount?: number;
  obstacle?: string;
  solution?: string;
  notes: string;
  date: string;
  timestamp?: number;
  createdAt?: number;
  updatedAt?: number;
  syllabusId?: string;
  meetingNo?: number;
  // Online / Recording fields for MTI & Hybrid classes
  mediaType?: "audio_gdrive" | "video_gdrive" | "youtube" | "link";
  mediaUrl?: string;
  mediaLinks?: MediaLinkItem[];
  durationStr?: string;
  recordingSummary?: string;
}

export interface MediaLinkItem {
  label: string;
  url: string;
  mediaType?: "audio_gdrive" | "video_gdrive" | "youtube" | "link" | "gdrive" | "audio" | "none";
}

export interface DailyProgressListener {
  id?: string;
  journalId: string;
  studentId: string;
  studentName: string;
  className: string;
  category?: string;
  date: string;
  listenedAt: number;
  faedah: string;
}

export interface Quiz {
  id?: string;
  title?: string;
  subject: string;
  angkatan?: string;
  category?: string;
  className?: string;
  quizType: "pilgan" | "bs" | string;
  questions: any[];
  createdBy?: string;
  ustadzName: string;
  teacherId?: string;
  timestamp?: number;
  createdAt?: string | number;
  temaPembahasan?: string;
  updatedAt?: number;
}

export interface Assignment {
  id?: string;
  quizId: string;
  quizTitle: string;
  subject?: string;
  temaPembahasan?: string;
  acknowledgementText?: string;
  teacherId: string;
  teacherName: string;
  targetCategory?: string;
  targetClass: string;
  category?: string;
  status: "aktif" | "belum_dibuka" | "ditutup" | string;
  questions?: any[];
  totalQuestions?: number;
  timestamp?: number;
  updatedAt?: number;
}

export interface QuestionCorrection {
  note?: string; // Catatan / koreksi khusus guru untuk nomor ini
  isCorrect?: boolean; // Override kebenaran jika guru menyesuaikan secara manual
  overridden?: boolean; // Penanda bahwa nomor ini di-override secara manual
}

export interface StudentAnswer {
  id?: string;
  assignmentId: string;
  quizId: string;
  studentId: string;
  studentName: string;
  category?: string;
  className: string;
  answers: any;
  details?: Record<string | number, any>;
  score: number;
  originalScore?: number;
  correctCount?: number;
  submittedAt?: number;
  recalculatedAt?: number;
  totalQuestions?: number;
  timeSpent?: number;
  timestamp?: number;
  // Catatan & koreksi dari pengajar:
  teacherFeedback?: string;
  corrections?: Record<string | number, QuestionCorrection>;
  gradedBy?: string;
  gradedAt?: number;
  updatedAt?: number;
}

export interface InventoryItem {
  id?: string;
  itemCode?: string;
  name: string;
  brand?: string;
  category: "Buku" | "Sarpras";
  subCategory?: string;
  allocationType: "mapel" | "kelas" | "gudang";
  allocationValue: string;
  quantity: number;
  minStock?: number;
  unit: string;
  price?: number;
  variant?: string;
  lastUpdated: number;
  updatedBy: string;
  notes?: string;
}

export interface KaldikEvent {
  id?: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  type: "libur" | "ujian" | "kegiatan" | "lainnya";
  isTentative: boolean;
  notes: string;
  timestamp: number;
  targetLevel?: "Semua" | "SMA" | "MTI" | "Marwah" | string;
  exemptJournal?: boolean;
  pic?: string;
  location?: string;
  academicYear?: string;
  semester?: "Ganjil" | "Genap" | string;
}

export interface MutabaahTahfizh {
  id?: string;
  studentId: string;
  studentName: string;
  className: string;
  semesterId: number;
  pekan: number;
  halaman: string;
  suratAyat: string;
  predikat: string;
  notes?: string;
  teacherName: string;
  teacherId?: string;
  timestamp: number;
}

export interface StudentBookRecord {
  id?: string;
  studentId: string;
  studentName: string;
  className: string;
  category?: string;
  bookId: string; // ID item inventaris
  bookName: string;
  price: number;
  distributionStatus: "belum_diterima" | "siap_ambil" | "sudah_diterima";
  receivedAt?: number;
  invoiceStatus: "draf_internal" | "ditagihkan" | "lunas";
  paymentMethod?: "transfer" | "cash" | string;
  invoiceId?: string;
  notes?: string;
  updatedAt?: number;
}

export interface Invoice {
  id?: string;
  invoiceNumber?: string;
  studentId: string;
  studentName: string;
  className: string;
  type: "SPP" | "Buku" | "Seragam" | "Kitab" | "Uang Pangkal" | "Dauroh" | "Lainnya" | string;
  itemName: string;
  amount: number;
  status: "Estimasi" | "Aktif" | "Lunas" | "Batal" | string;
  date?: string;
  dueDate?: string;
  paidDate?: string;
  paidAt?: string | number | null;
  paymentMethod?: "transfer" | "cash" | "qris" | string;
  method?: "transfer" | "cash" | "qris" | string;
  notes?: string;
  timestamp?: number;
  createdAt?: number;
  createdBy?: string;
  inventoryId?: string;
  distributionStatus?: "belum_diterima" | "siap_ambil" | "sudah_diterima";
}

export interface SystemSettings {
  id?: string;
  keuanganEnabled: boolean;
  betaTesters: string[];
  hideBookBillingFromStudents?: boolean;
}

export interface SyllabusTopic {
  meetingNo: number; // 1, 2, 3, ...
  title: string; // e.g. "Babul Kalam: Ta'riful Kalam"
  referencePage?: string; // e.g. "Hal. 5 - 12"
  subTopics?: string[]; // e.g. ["Ta'riful Kalam", "Aqsaamul Kalam"]
  description?: string;
  notes?: string;
}

export interface Syllabus {
  id: string;
  category: "SMA" | "MTI" | "Marwah" | "SD" | "TK" | string;
  className: string; // e.g. "SMA Kelas 1" or "MTI - Angkatan 1"
  classId: string; // e.g. "SMA-1" or "MTI-1"
  subject: string; // e.g. "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah"
  semester: number; // 1 | 2
  academicYear?: string; // e.g. "2025/2026"
  kitabRujukan?: string; // e.g. "Al-Khulashah Nahwiyah Min Al-Muqaddimah Al-Ajurumiyah wa Ziyaadaat"
  description?: string; // Deskripsi Pelajaran
  learningObjectives?: string[]; // Capaian Pembelajaran
  targetMeetings: number; // e.g. 25
  topics: SyllabusTopic[];
  teacherId?: string;
  teacherName?: string;
  createdAt?: number;
  updatedAt?: number;
  createdBy?: string;
}

// ============================================================================
// TK / PAUD ISLAMIC REPORT INTERFACES
// ============================================================================
export type TKDevelopmentRating = "BM" | "MM" | "M";

export interface TKAspectItem {
  rating: TKDevelopmentRating;
  notes: string;
}

export interface TKAspectRow {
  id: string;
  title: string;
  subtitle?: string;
  rating: TKDevelopmentRating;
  notes: string;
  photoUrl?: string;
}

export interface TKReport {
  id?: string;
  studentId: string;
  studentName: string;
  studentNis?: string;
  className: "TK A" | "TK B" | string;
  category: "TK";
  academicYear: string; // e.g. "2024/2025" or "2025/2026"
  semester: 1 | 2;
  status: "draft" | "published";

  // 1. Tumbuh Kembang & Kesehatan Fisik
  physicalGrowth: {
    weightKg: number;
    heightCm: number;
    headCircumferenceCm?: number;
    healthNotes?: string;
    mata?: string;
    gigi?: string;
    telinga?: string;
    kuku?: string;
  };

  // 2. Lingkup Aspek Perkembangan Standar PAUD/TK Islam
  aspects: {
    agamaMoral: TKAspectItem;       // Nilai Agama & Moral (Al-Islam, Adab, Doa, Sholat)
    motorikKasar: TKAspectItem;     // Fisik Motorik Kasar (Melompat, Keseimbangan, Senam)
    motorikHalus: TKAspectItem;     // Fisik Motorik Halus (Menulis, Menggunting, Mewarnai)
    kognitif: TKAspectItem;         // Kognitif & Logika Dasar (Angka, Warna, Bentuk Geometri)
    bahasaHijaiyah: TKAspectItem;   // Bahasa & Pengenalan Hijaiyah
    sosialEmosional: TKAspectItem;  // Sosial Emosional & Kemandirian (Berbagi, Antre, Mandiri)
    seniKreativitas: TKAspectItem;  // Seni & Kreativitas (Nasyid, Origami, Plastisin)
  };
  aspectRows?: TKAspectRow[];

  // 3. Capaian Hafalan (Tahfidz & Doa Harian)
  memorization: {
    suratList: string[]; // Daftar surat yang dihafal
    doaList: string[];   // Daftar doa harian yang dikuasai
    haditsList?: string[]; // Hadits pendek pilihan
  };

  // 4. Rekap Kehadiran
  attendanceSummary: {
    hadir: number;
    sakit: number;
    izin: number;
    alpa: number;
    kajianParenting?: number;
  };

  // 5. Catatan Guru & Pengesahan
  teacherNotes: string; // Nasehat & Ulasan Wali Kelas TK
  teacherName: string;
  teacherId?: string;
  teacherNip?: string;
  headmasterName?: string;
  headmasterNip?: string;
  reportDate?: string; // e.g. "2025-06-20"
  biodata?: {
    pasPhotoUrl?: string;
    gender?: string;
    birthDate?: string;
    religion?: string;
    childOrder?: string;
    familyStatus?: string;
    address?: string;
    acceptedDate?: string;
    previousSchool?: string;
    previousSchoolAddress?: string;
    fatherName?: string;
    motherName?: string;
    fatherJob?: string;
    motherJob?: string;
    parentAddress?: string;
    guardianName?: string;
    guardianAddress?: string;
  };
  parentingSessions?: Array<{
    date: string;
    note: string;
  }>;
  createdAt?: number;
  updatedAt?: number;
  publishedAt?: number;
}

// =============================================================================
// PROGRAM KEDISIPLINAN & PENUGASAN TAUSIYAH SANTRI SMA
// =============================================================================
export type TausiyahStatus = "pending" | "scheduled" | "completed" | "cancelled";

export interface TausiyahAssignment {
  id?: string;
  studentId: string;
  studentName: string;
  className: string;
  category: string; // "SMA"
  weekStartDate: string; // YYYY-MM-DD (Senin)
  weekEndDate: string; // YYYY-MM-DD (Jumat/Ahad)
  weekLabel: string; // e.g. "15 Sep - 19 Sep 2026"
  lateCount: number; // e.g. 3, 4, dst.
  lateDates: string[]; // Tanggal terlambat, e.g. ["2026-09-15", "2026-09-17", "2026-09-18"]
  lateTimes?: Record<string, string>; // e.g. { "2026-09-15": "07:42", "2026-09-17": "07:38" }
  scheduledDate?: string; // YYYY-MM-DD pelaksanaan tausiyah
  scheduledSession?: "Ba'da Dzuhur" | string;
  location: string; // Default: "Masjid Baitul Muhsinin"
  topic?: string; // Tema tausiyah yang ditugaskan (opsional, default kosong)
  mentorName?: string; // Ustadz pendamping / penilai (opsional)
  notes?: string; // Catatan tambahan / panduan untuk santri
  status: TausiyahStatus;
  createdAt: number;
  updatedAt: number;
  scheduledBy?: string;
  completedAt?: number;
  reminderDismissed?: boolean;
  reminderDismissedAt?: number;
  reminderDismissedBy?: string;
}

export interface TaughtCombination {
  category: SchoolCategory;
  className: string;
  classId: string;
  subject: string;
  days: string[];
}

export interface SMALateDisciplineStatus {
  studentId: string;
  studentName: string;
  className: string;
  phone?: string;
  parentPhone?: string;
  lateCount: number;
  maxTolerance: number; // 2 kali
  isThresholdExceeded: boolean; // lateCount >= 3 (kena tugas tausiyah)
  level: "safe" | "warning" | "danger" | "action_required" | "completed";
  lateDates: string[];
  lateTimes: Record<string, string>;
  weekStartDate: string;
  weekEndDate: string;
  weekLabel: string;
  assignment?: TausiyahAssignment | null;
  reminderDismissed?: boolean;
}

// =============================================================================
// BUKU RAPOT MANUAL OVERRIDES (SD & DINIYYAH SMA/MTI)
// =============================================================================
export interface SDReportGradeOverride {
  subject: string;
  group: "A" | "B";
  tugasAvg: number;
  ujianAvg: number;
  finalScore: number;
  achievementNote?: string;
}

export interface RapotAttendanceOverride {
  enabled: boolean;
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
}

export interface SDReportPrintMeta {
  datePlace: string;
  waliKelasName: string;
  kepsekName: string;
  catatanWali: string;
  showAttendance?: boolean;
}

export interface SDHabituationItem {
  aspect: string;
  rating: string;
  note?: string;
}

export interface SDReportOverride {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  academicYear: string;
  semester: 1 | 2;
  grades: SDReportGradeOverride[];
  habituationRows?: SDHabituationItem[];
  attendanceOverride?: RapotAttendanceOverride;
  printMeta?: SDReportPrintMeta;
  createdAt?: number;
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
}

export interface SDPredicateScale {
  mumtazMurtafiMin: number;
  mumtazMin: number;
  jayyidJiddanMin: number;
  jayyidMin: number;
  maqbulMin: number;
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
}

export interface DiniyahReportGradeOverride {
  subjectKey: string;
  lessonName: string;
  bookName: string;
  tugasAvg?: number;
  ujianAvg?: number;
  kehadiranScore?: number;
  adabScore?: number;
  ujianScores?: number[];
  score: number;
  isManualScore?: boolean;
  source?: "guru_mapel" | "admin_override";
  gradedByName?: string;
  gradedAt?: number;
}

export interface SubjectGradebookExamColumn {
  id: string;
  label: string;
  assignmentId?: string;
  isPortal?: boolean;
}

export type SubjectGradebookColumn = SubjectGradebookExamColumn;

export interface SubjectGradebookStudentEntry {
  studentId: string;
  studentName: string;
  examScores: Record<string, number | null>;
  taskScores?: Record<string, number | null>;
  ujianAvg: number;
  tugasScore: number;
  kehadiranScore: number;
  adabScore: number;
  finalScore: number;
  note?: string;
}

export interface SubjectGradebookDoc {
  id: string;
  level: "SMA" | "MTI";
  className: string;
  subjectKey: string;
  canonicalKey: string;
  lessonName: string;
  bookName: string;
  examColumns: SubjectGradebookExamColumn[];
  taskColumns?: SubjectGradebookExamColumn[];
  entries: Record<string, SubjectGradebookStudentEntry>;
  updatedAt: number;
  updatedBy: string;
  updatedByName: string;
  createdAt?: number;
}

export interface DiniyahTahfidzRow {
  desc: string;
  score: string;
  predicate: string;
}

export interface DiniyahReportPrintMeta {
  program: string;
  semester: string;
  angkatan: string;
  academicYear: string;
  datePlace: string;
  pembinaName: string;
  mudirName: string;
  waliSantriName?: string;
  adabStatus: string;
  kedisiplinanStatus: string;
}

export interface DiniyahReportOverride {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  grades: DiniyahReportGradeOverride[];
  hiddenSubjectKeys?: string[];
  attendanceOverride?: RapotAttendanceOverride;
  tahfidzQuranRows?: DiniyahTahfidzRow[];
  tahfidzMutunRows?: DiniyahTahfidzRow[];
  printMeta?: DiniyahReportPrintMeta;
  createdAt?: number;
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
}

export interface SDPredicateScale {
  mumtazMurtafiMin: number;
  mumtazMin: number;
  jayyidJiddanMin: number;
  jayyidMin: number;
  maqbulMin: number;
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
}

export type RapotKopUnitKey = "sd" | "tk" | "sma" | "mti";

export interface RapotKopUnitConfig {
  foundationName: string;
  schoolName: string;
  subtitle?: string;
  address: string;
  contactLine?: string;
  documentTitle: string;
  city?: string;
  principalTitle?: string;
  principalName?: string;
  signatureDate?: string;
}

export type RapotKopSettings = Record<RapotKopUnitKey, RapotKopUnitConfig> & {
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
}

export interface SDPredicateScale {
  mumtazMurtafiMin: number;
  mumtazMin: number;
  jayyidJiddanMin: number;
  jayyidMin: number;
  maqbulMin: number;
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
};


