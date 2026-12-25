"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import {
  getCachedReferenceDataAction,
  invalidateAllCachesAction,
} from "@/app/actions/cached-data-actions";
import { useToast } from "@/context/ToastContext";
import { CopyMorph } from "@/components/ui/CopyMorph";
import {
  BookOpen,
  ClipboardList,
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  CheckCircle2,
  Edit3,
  Trash2,
  Download,
  RefreshCw,
  Eye,
  X,
  Layers,
  GraduationCap,
  Copy,
  Check,
  Loader2,
  FileSpreadsheet,
  AlertCircle,
  CalendarDays,
  CalendarCheck,
  PenTool,
  Send,
  Upload,
  Library,
  History,
  FileText,
  BarChart3,
  Users,
  Award,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  CheckCircle,
  FileEdit,
  SlidersHorizontal,
  Lock,
  Unlock,
  Video,
  Radio,
  Headphones,
  PlayCircle,
  ExternalLink,
  ClipboardCheck,
  UserCheck,
  ArrowLeft,
} from "lucide-react";
import {
  getEmbedMediaInfo,
  normalizeMediaLinks,
  getShortRecordingUrl,
  getShortAssignmentUrl,
} from "@/lib/utils/media";
import { DailyProgress, Assignment, Quiz, StudentAnswer, SchoolCategory, Syllabus, SyllabusTopic } from "@/types";
import GuruSyllabusTab from "@/components/syllabus/GuruSyllabusTab";
import SubmissionCorrectionModal from "@/components/quiz/SubmissionCorrectionModal";
import { DEFAULT_SEED_SYLLABI, SEED_KASYFU_SYUBHAT_TOPICS, findMatchingSyllabus } from "@/lib/syllabus";
import { MUQORROR_CATALOG, isMuqorrorBookId, getMuqorrorById, findMuqorrorForSubject } from "@/lib/muqorror-catalog";
import KasyfuSyubhatJournalShortcut from "@/components/syllabus/KasyfuSyubhatJournalShortcut";
import MuqorrorJournalShortcut from "@/components/syllabus/MuqorrorJournalShortcut";
import MtiJournalAttendanceSection, { MtiJournalDraftRecord } from "@/components/MtiJournalAttendanceSection";
import { saveMtiTeacherAttendanceAction } from "@/app/actions/mti-attendance-actions";
import { isMtiOrMarwahClass } from "@/lib/utils/mti-attendance";
import { extractAnswerScore } from "@/lib/utils/rapot";
import {
  isKaldikEventJournalExempt,
  isKaldikEventActiveOnDate,
  findJournalExemptKaldikEvent,
  getKaldikExemptLabel,
  KaldikJournalExemptEventLike,
} from "@/lib/utils/kaldik";
import {
  MATA_PELAJARAN,
  isDaurohSubject,
  KELAS_ANGKATAN,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  getSubjectListForCategory,
  getCategoryFromClassName,
  normalizeTeacherName,
  normalizeClassName,
  getScheduleSlots,
  getClassId,
  DAFTAR_ASATIDZAH_STANDAR,
  CURRICULUM_SUBJECT_BOOK_MAPPINGS,
  matchSlotsToJournals,
  isTeacherAssignedToSlot,
} from "@/lib/constants";
import {
  getWIBDateString,
  getWIBDayName,
  formatIndonesianDate,
  getWIBDate,
  INDONESIAN_MONTHS,
  compareScheduleSlots,
  formatIndonesianMonthYear,
} from "@/lib/utils/date";
import { normalizeQuizType, getQuestionItemType, getQuestionCorrectKey, calculateQuizScore } from "@/lib/utils/quiz";
import { sliceBookByPages } from "@/lib/utils/book-extractor";
import { parseQuestionsFromText, detectIfExamText } from "@/lib/utils/quiz-parser";
import { getClassStudentCountsAction } from "@/app/actions/user-actions";
import * as XLSX from "xlsx";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

interface ScheduleSlot {
  id?: string;
  hari: string;
  slotId: string;
  slotName: string;
  timeStr: string;
  className: string;
  category: string;
  subject: string;
  teacherName: string;
  hasJournal: boolean;
  journalData?: DailyProgress;
}

export interface TaughtCombination {
  category: SchoolCategory;
  className: string;
  classId: string;
  subject: string;
  days: string[];
}

const REVIEW_PAGE_SIZE = 4;

type ArabicFontScale = "md" | "lg" | "xl";

const hasArabicChars = (text?: string): boolean =>
  typeof text === "string" && /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);

const ARABIC_TEXTAREA_SCALE: Record<ArabicFontScale, string> = {
  md: "font-arabic text-lg sm:text-xl leading-[2] text-right",
  lg: "font-arabic text-xl sm:text-2xl leading-[2.15] text-right",
  xl: "font-arabic text-2xl sm:text-3xl leading-[2.25] text-right",
};

const ARABIC_INPUT_SCALE: Record<ArabicFontScale, string> = {
  md: "font-arabic text-base sm:text-lg leading-relaxed text-right py-2.5",
  lg: "font-arabic text-lg sm:text-xl leading-relaxed text-right py-2.5",
  xl: "font-arabic text-xl sm:text-2xl leading-relaxed text-right py-3",
};

function QuestionPaginationBar({
  totalCount,
  currentPage,
  onPageChange,
  showAll,
  onToggleShowAll,
  arabicFontScale,
  onChangeFontScale,
  variant = "top",
}: {
  totalCount: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  showAll: boolean;
  onToggleShowAll?: () => void;
  arabicFontScale?: ArabicFontScale;
  onChangeFontScale?: (scale: ArabicFontScale) => void;
  variant?: "top" | "bottom";
}) {
  if (totalCount === 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalCount / REVIEW_PAGE_SIZE));
  const safePage = Math.min(Math.max(0, currentPage), totalPages - 1);
  const startNum = showAll ? 1 : safePage * REVIEW_PAGE_SIZE + 1;
  const endNum = showAll ? totalCount : Math.min(totalCount, (safePage + 1) * REVIEW_PAGE_SIZE);

  return (
    <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-m3-onSurface tabular-nums">
          Menampilkan soal {startNum}–{endNum} dari {totalCount}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {variant === "top" && arabicFontScale && onChangeFontScale && (
            <div className="flex items-center gap-1 bg-m3-surface border border-m3-outline rounded-lg p-0.5">
              <span className="text-[11px] font-medium text-m3-onSurfaceVariant px-1.5">
                Arab:
              </span>
              {(
                [
                  { id: "md", label: "A" },
                  { id: "lg", label: "A+" },
                  { id: "xl", label: "A++" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFontScale(opt.id)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                    arabicFontScale === opt.id
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {variant === "top" && onToggleShowAll && totalCount > REVIEW_PAGE_SIZE && (
            <button
              type="button"
              onClick={onToggleShowAll}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-m3-outline bg-m3-surface text-m3-onSurface hover:bg-m3-primaryContainer cursor-pointer transition-colors"
            >
              {showAll ? "4 per Halaman" : "Tampilkan Semua"}
            </button>
          )}
        </div>
      </div>

      {!showAll && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-m3-outline/60">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => onPageChange(Math.max(0, safePage - 1))}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-m3-outline bg-m3-surface text-m3-onSurface hover:bg-m3-primaryContainer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>4 Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5 custom-scrollbar">
            {Array.from({ length: totalPages }, (_, pIdx) => {
              const pStart = pIdx * REVIEW_PAGE_SIZE + 1;
              const pEnd = Math.min(totalCount, (pIdx + 1) * REVIEW_PAGE_SIZE);
              const isActive = pIdx === safePage;
              return (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => onPageChange(pIdx)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tabular-nums border cursor-pointer transition-colors shrink-0 ${
                    isActive
                      ? "bg-mti-navy text-white border-mti-navy"
                      : "bg-m3-surface text-m3-onSurfaceVariant border-m3-outline hover:bg-m3-primaryContainer hover:text-m3-onSurface"
                  }`}
                >
                  {pStart}–{pEnd}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-m3-outline bg-m3-surface text-m3-onSurface hover:bg-m3-primaryContainer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>4 Selanjutnya</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function GuruAkademikPage() {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Active Main Tab: "jurnal" | "tugas" | "buat_kuis" | "silabus"
  const [activeTab, setActiveTab] = useState<"jurnal" | "tugas" | "buat_kuis" | "silabus">("jurnal");
  const [syllabi, setSyllabi] = useState<Syllabus[]>([]);
  const deepLinkHandledRef = useRef<boolean>(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "tugas" || tabParam === "assignments") {
      setActiveTab("tugas");
    } else if (tabParam === "buat" || tabParam === "create") {
      setActiveTab("buat_kuis");
    } else if (tabParam === "silabus" || tabParam === "kurikulum") {
      setActiveTab("silabus");
    } else if (tabParam === "jurnal") {
      setActiveTab("jurnal");
    }

    const periodParam = searchParams.get("period");
    if (periodParam) {
      setSelectedPeriod(periodParam);
    }
  }, [searchParams]);

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // 1. DATA STATE: JURNAL KBM
  // ---------------------------------------------------------------------------
  const [journals, setJournals] = useState<DailyProgress[]>([]);
  const [todaySchedule, setTodaySchedule] = useState<ScheduleSlot[]>([]);
  const [kaldikEvents, setKaldikEvents] = useState<KaldikJournalExemptEventLike[]>([]);
  const [myTaughtCombinations, setMyTaughtCombinations] = useState<TaughtCombination[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");
  const [customMonth, setCustomMonth] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  // Jurnal Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [selectedJournal, setSelectedJournal] = useState<DailyProgress | null>(null);
  const [journalToDelete, setJournalToDelete] = useState<DailyProgress | null>(null);
  const [isSubmittingJournal, setIsSubmittingJournal] = useState<boolean>(false);
  const [autoBroadcastWA, setAutoBroadcastWA] = useState<boolean>(true);
  const [broadcastingJournalId, setBroadcastingJournalId] = useState<string | null>(null);

  // Form Jurnal Data
  const initialFormState = {
    id: "",
    date: getWIBDateString(),
    category: "SMA" as SchoolCategory,
    classId: "SMA-1",
    className: "SMA Kelas 1",
    slotId: "",
    subject: MATA_PELAJARAN[0],
    chapter: "",
    pageOrAyah: "",
    attendanceCount: "",
    notes: "",
    obstacle: "",
    solution: "",
    teacherName: user?.name || "",
    syllabusId: "",
    meetingNo: undefined as number | undefined,
    mediaUrl: "",
    mediaLinks: [{ label: "Sesi Utama", url: "" }] as Array<{ label: string; url: string }>,
    mediaType: "youtube" as "youtube" | "audio_gdrive" | "video_gdrive" | "link",
    durationStr: "",
    recordingSummary: "",
  };
  const [formData, setFormData] = useState(initialFormState);
  const [mtiAttendanceRecords, setMtiAttendanceRecords] = useState<MtiJournalDraftRecord[]>([]);

  const handleMtiPresentCountSync = useCallback((presentCount: number) => {
    setFormData((prev) => {
      const nextVal = String(presentCount);
      return prev.attendanceCount === nextVal ? prev : { ...prev, attendanceCount: nextVal };
    });
  }, []);

  // ---------------------------------------------------------------------------
  // 2. DATA STATE: TUGAS, KUIS & UJIAN
  // ---------------------------------------------------------------------------
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [assignmentFilterClass, setAssignmentFilterClass] = useState<string>("all");
  const [assignmentFilterCategory, setAssignmentFilterCategory] = useState<string>("all");
  const [assignmentSearch, setAssignmentSearch] = useState<string>("");
  const [submissionStats, setSubmissionStats] = useState<Record<string, { count: number; avgScore: number; targetCount: number }>>({});
  const [tugasLoaded, setTugasLoaded] = useState<boolean>(false);
  const [loadingTugas, setLoadingTugas] = useState<boolean>(false);
  const [booksLoaded, setBooksLoaded] = useState<boolean>(false);
  const [loadingBooks, setLoadingBooks] = useState<boolean>(false);

  // Assignment Detail Modal State
  const [selectedAssignmentDetail, setSelectedAssignmentDetail] = useState<Assignment | null>(null);
  const [selectedAssignmentQuiz, setSelectedAssignmentQuiz] = useState<Quiz | null>(null);
  const [selectedAssignmentAnswers, setSelectedAssignmentAnswers] = useState<StudentAnswer[]>([]);
  const [loadingAssignmentDetail, setLoadingAssignmentDetail] = useState<boolean>(false);
  const [isAssignmentDetailModalOpen, setIsAssignmentDetailModalOpen] = useState<boolean>(false);
  const [selectedStudentAnswerModal, setSelectedStudentAnswerModal] = useState<StudentAnswer | null>(null);

  // Edit Quiz Questions & Assignment Details Modal
  const [isEditQuestionsModalOpen, setIsEditQuestionsModalOpen] = useState<boolean>(false);
  const [editAssignmentTitle, setEditAssignmentTitle] = useState<string>("");
  const [editAssignmentSubject, setEditAssignmentSubject] = useState<string>("");
  const [editAssignmentTargetClass, setEditAssignmentTargetClass] = useState<string>("");
  const [editAssignmentTema, setEditAssignmentTema] = useState<string>("");
  const [editAssignmentAcknowledgement, setEditAssignmentAcknowledgement] = useState<string>("");
  const [editQuestionsList, setEditQuestionsList] = useState<any[]>([]);
  const [savingQuestions, setSavingQuestions] = useState<boolean>(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selectedStudentAnswerModal) return;
      if (isEditQuestionsModalOpen) {
        setIsEditQuestionsModalOpen(false);
      } else if (isAssignmentDetailModalOpen) {
        setIsAssignmentDetailModalOpen(false);
      } else if (isDeleteModalOpen) {
        setIsDeleteModalOpen(false);
      } else if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
      } else if (isFormModalOpen) {
        setIsFormModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectedStudentAnswerModal,
    isEditQuestionsModalOpen,
    isAssignmentDetailModalOpen,
    isDeleteModalOpen,
    isDetailModalOpen,
    isFormModalOpen,
  ]);

  // ---------------------------------------------------------------------------
  // 3. DATA STATE: GENERATOR KUIS (AI & MANUAL)
  // ---------------------------------------------------------------------------
  const [quizType, setQuizType] = useState<"mc" | "tf" | "short" | "mix">("mc");
  const [quizCategory, setQuizCategory] = useState<"Tugas Akhir Pekan" | "Ujian">("Tugas Akhir Pekan");
  const [createMode, setCreateMode] = useState<"import_text" | "bank" | "custom">("import_text");
  const [importTextContent, setImportTextContent] = useState<string>("");
  const [showImportFormatHelp, setShowImportFormatHelp] = useState<boolean>(false);
  const [selectedBook, setSelectedBook] = useState("");
  const [books, setBooks] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [genSubject, setGenSubject] = useState(MATA_PELAJARAN[0]);
  const [genTemaPembahasan, setGenTemaPembahasan] = useState("");
  const [genAcknowledgementText, setGenAcknowledgementText] = useState("");
  const [genAngkatan, setGenAngkatan] = useState(KELAS_ANGKATAN[0]);
  const [genNumQuestions, setGenNumQuestions] = useState("10");
  const [isCustomNumQuestions, setIsCustomNumQuestions] = useState(false);
  const [genStartPage, setGenStartPage] = useState("");
  const [genEndPage, setGenEndPage] = useState("");
  const [genLanguage, setGenLanguage] = useState<"id" | "ar">("id");
  const [loadingGen, setLoadingGen] = useState(false);
  const [genProgress, setGenProgress] = useState<{ current: number; total: number; message: string } | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<any[]>([]);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewPage, setReviewPage] = useState<number>(0);
  const [reviewShowAll, setReviewShowAll] = useState<boolean>(false);
  const [editModalPage, setEditModalPage] = useState<number>(0);
  const [editModalShowAll, setEditModalShowAll] = useState<boolean>(false);
  const [arabicFontScale, setArabicFontScale] = useState<ArabicFontScale>("lg");
  const [isEditingQuestionIdx, setIsEditingQuestionIdx] = useState<number | null>(null);
  const [isSavingQuiz, setIsSavingQuiz] = useState(false);

  const canonicalTeacher = normalizeTeacherName(user?.name || "");
  const todayWIBName = getWIBDayName();

  // ---------------------------------------------------------------------------
  // 4. FAST INITIAL FETCH: JURNAL, JADWAL & SILABUS (Hanya 3 Koleksi Terarah!)
  // ---------------------------------------------------------------------------
  const fetchJournalAndScheduleData = async () => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setLoading(true);

      const journalQuery =
        user.role === "admin"
          ? query(collection(db, "daily_progress"), orderBy("date", "desc"), limit(200))
          : query(collection(db, "daily_progress"), where("teacherId", "==", user.id));

      const [snapJurnal, refRes] = await Promise.all([
        getDocs(journalQuery),
        getCachedReferenceDataAction(["schedules", "syllabi", "kaldik"]),
      ]);

      const loadedKaldik = (
        refRes.success && refRes.data?.kaldik ? refRes.data.kaldik : []
      ) as KaldikJournalExemptEventLike[];
      setKaldikEvents(loadedKaldik);

      // A. Process Journals
      let journalList: DailyProgress[] = [];
      snapJurnal.forEach((docSnap) => {
        const data = docSnap.data();
        const tNorm = normalizeTeacherName(data.teacherName || "");
        if (user.role === "admin" || tNorm === canonicalTeacher || data.teacherId === user.id) {
          journalList.push({
            id: docSnap.id,
            ...data,
          } as DailyProgress);
        }
      });

      journalList.sort((a, b) => {
        const timeA = new Date(a.date).getTime() || 0;
        const timeB = new Date(b.date).getTime() || 0;
        return timeB - timeA;
      });
      setJournals(journalList);

      // B. Process Schedules
      const todayDateStr = getWIBDateString();
      const slotsForToday: ScheduleSlot[] = [];
      const seenTodaySlotKeys = new Set<string>();

      const comboMap = new Map<
        string,
        {
          category: SchoolCategory;
          className: string;
          classId: string;
          subject: string;
          days: Set<string>;
        }
      >();

      (refRes.success && refRes.data?.schedules ? refRes.data.schedules : []).forEach((d: any) => {
        const rawHari = (d.hari || d.day || "").trim();
        const schedHari = rawHari.replace(/['`]/g, "").toLowerCase();
        const targetHari = todayWIBName.replace(/['`]/g, "").toLowerCase();
        const isToday = schedHari === targetHari;

        const angkatan = d.angkatan || d.className || "";
        const normClass = normalizeClassName(angkatan);
        const classId = d.classId || getClassId(angkatan);

        const category: SchoolCategory = normClass.includes("MTI")
          ? "MTI"
          : normClass.includes("Marwah")
          ? "Marwah"
          : normClass.includes("SD")
          ? "SD"
          : normClass.includes("TK")
          ? "TK"
          : "SMA";

        const isSlotExemptToday = Boolean(
          findJournalExemptKaldikEvent(loadedKaldik, todayDateStr, category) ||
            findJournalExemptKaldikEvent(loadedKaldik, todayDateStr, normClass)
        );

        if (d.slots) {
          const hasSlotDefs = Array.isArray(d.slotDefs) && d.slotDefs.length > 0;
          const validSlotIds = hasSlotDefs ? new Set(d.slotDefs.map((s: any) => s.id)) : null;

          Object.entries(d.slots).forEach(([slotId, slotData]: [string, any]) => {
            if (validSlotIds && !validSlotIds.has(slotId)) return;
            if (slotData && (slotData.teacher || slotData.subject)) {
              const teacherNorm = normalizeTeacherName(slotData.teacher || "");

              const isStrictTeacherMatch = isTeacherAssignedToSlot(
                slotData.teacher,
                user,
                slotData.substituteTeacher,
                slotData.teacherId
              );

              const isTeacherMatch = user.role === "admin" ? true : isStrictTeacherMatch;

              // 1. Collect Today's Slots
              if (isToday && !isSlotExemptToday && isTeacherMatch) {
                const slotKey = `${normClass}__${slotId}__${(slotData.subject || "").toLowerCase()}`;
                if (!seenTodaySlotKeys.has(slotKey)) {
                  seenTodaySlotKeys.add(slotKey);

                  let timeStr = "";
                  let slotName = "";

                  if (d.slotDefs && Array.isArray(d.slotDefs)) {
                    const def = d.slotDefs.find((s: any) => s.id === slotId);
                    if (def) {
                      timeStr = def.time || "";
                      slotName = def.name || "";
                    }
                  }

                  if (!timeStr || !slotName) {
                    const fallbackDefs = getScheduleSlots(todayWIBName, angkatan);
                    const def = fallbackDefs.find((s) => s.id === slotId);
                    if (def) {
                      timeStr = def.time || timeStr;
                      slotName = def.name || slotName;
                    }
                  }

                  if (!timeStr) timeStr = "07.30 - 09.00 WIB";
                  if (!slotName) slotName = slotId;

                  slotsForToday.push({
                    id: `${d.id}_${slotId}`,
                    hari: todayWIBName,
                    slotId,
                    slotName,
                    timeStr,
                    className: angkatan,
                    category,
                    subject: slotData.subject || "Mata Pelajaran",
                    teacherName: teacherNorm,
                    hasJournal: false,
                    journalData: undefined,
                  });
                }
              }

              // 2. Collect Weekly Teaching Combinations for this Teacher
              if (isStrictTeacherMatch || (user.role !== "admin" && isTeacherMatch)) {
                const rawSub = (slotData.subject || "").trim();
                if (rawSub && rawSub !== "-" && !rawSub.toLowerCase().includes("istirahat")) {
                  const comboKey = `${category}__${normClass}__${rawSub.toLowerCase()}`;
                  if (!comboMap.has(comboKey)) {
                    comboMap.set(comboKey, {
                      category,
                      className: angkatan,
                      classId,
                      subject: rawSub,
                      days: new Set<string>(),
                    });
                  }
                  if (rawHari) {
                    comboMap.get(comboKey)!.days.add(rawHari);
                  }
                }
              }
            }
          });
        }
      });

      // Format & Sort Teaching Combinations
      const combinations: TaughtCombination[] = Array.from(comboMap.values()).map((c) => ({
        category: c.category,
        className: c.className,
        classId: c.classId,
        subject: c.subject,
        days: Array.from(c.days),
      }));
      combinations.sort(
        (a, b) => a.className.localeCompare(b.className) || a.subject.localeCompare(b.subject)
      );
      setMyTaughtCombinations(combinations);

      // Strictly match today's scheduled slots against submitted journals 1-to-1
      const todayJournals = journalList.filter((j) => j.date === todayDateStr);
      const { filledSlots } = matchSlotsToJournals(slotsForToday, todayJournals);

      slotsForToday.forEach((slot, idx) => {
        if (filledSlots.has(idx)) {
          slot.hasJournal = true;
          slot.journalData = filledSlots.get(idx);
        }
      });

      slotsForToday.sort(compareScheduleSlots);
      setTodaySchedule(slotsForToday);

      // C. Process Syllabi
      let syllabiList: Syllabus[] = (
        refRes.success && refRes.data?.syllabi ? refRes.data.syllabi : []
      ) as unknown as Syllabus[];
      if (syllabiList.length === 0) {
        syllabiList = DEFAULT_SEED_SYLLABI;
      }
      setSyllabi(syllabiList);
    } catch (err) {
      console.error("Gagal memuat data akademik:", err);
      toast.error("Gagal memuat data aktivitas akademik.");
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 5. LAZY FETCH: TUGAS & STATISTIK PENGERJAAN SISWA
  // ---------------------------------------------------------------------------
  const fetchTugasData = async () => {
    if (!user || loadingTugas) return;
    const db = getDb();
    if (!db) return;

    try {
      setLoadingTugas(true);

      const assignQuery =
        user.role === "admin"
          ? query(collection(db, "assignments"), orderBy("timestamp", "desc"))
          : query(collection(db, "assignments"), where("teacherId", "==", user.id));

      const [qSnapshot, snapAllAssignments, classCounts] = await Promise.all([
        getDocs(query(collection(db, "quizzes"), orderBy("createdAt", "desc"))),
        getDocs(assignQuery),
        getClassStudentCountsAction(),
      ]);

      setQuizzes(qSnapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Quiz)));

      const aData = snapAllAssignments.docs
        .map((d) => ({ id: d.id, ...d.data() } as Assignment))
        .filter((a) => {
          if (user.role === "admin") return true;
          const tNorm = normalizeTeacherName(a.teacherName || "");
          return a.teacherId === user.id || tNorm === canonicalTeacher;
        });
      aData.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setAssignments(aData);

      // Targeted answers fetch strictly for the teacher's displayed assignments
      const targetQueryIds = Array.from(
        new Set(aData.flatMap((a) => [a.id, a.quizId].filter(Boolean) as string[]))
      );

      let allAns: any[] = [];
      if (targetQueryIds.length > 0) {
        const chunks: string[][] = [];
        for (let i = 0; i < targetQueryIds.length; i += 30) {
          chunks.push(targetQueryIds.slice(i, i + 30));
        }
        const [assignSnaps, quizSnaps] = await Promise.all([
          Promise.all(
            chunks.map((chunk) =>
              getDocs(query(collection(db, "student_answers"), where("assignmentId", "in", chunk)))
            )
          ),
          Promise.all(
            chunks.map((chunk) =>
              getDocs(query(collection(db, "student_answers"), where("quizId", "in", chunk)))
            )
          ),
        ]);
        const ansById = new Map<string, any>();
        [...assignSnaps, ...quizSnaps]
          .flatMap((s) => s.docs)
          .forEach((d) => {
            ansById.set(d.id, { id: d.id, ...d.data() });
          });
        allAns = Array.from(ansById.values());
      }

      const statsMap: Record<string, { count: number; avgScore: number; targetCount: number }> = {};
      aData.forEach((a) => {
        if (!a.id) return;
        const matchingAns = allAns.filter(
          (ans: any) =>
            ans.assignmentId === a.id ||
            (a.quizId && ans.quizId === a.quizId) ||
            (ans.assignmentId && a.quizId && ans.assignmentId === a.quizId) ||
            (ans.quizTitle && ((a as any).title === ans.quizTitle || a.quizTitle === ans.quizTitle))
        );
        const count = matchingAns.length;
        const totalScore = matchingAns.reduce((acc, curr: any) => acc + (extractAnswerScore(curr) ?? 0), 0);
        const avgScore = count > 0 ? Math.round(totalScore / count) : 0;
        const normTarget = normalizeClassName(a.targetClass || "");
        const targetStudents = classCounts[normTarget] || 0;

        statsMap[a.id] = {
          count,
          avgScore,
          targetCount: targetStudents || 0,
        };
      });
      setSubmissionStats(statsMap);
      setTugasLoaded(true);
    } catch (err) {
      console.error("Gagal memuat data penugasan:", err);
    } finally {
      setLoadingTugas(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 6. LAZY FETCH: BUKU / MUQORROR (Hanya saat tab Buat Kuis dibuka)
  // ---------------------------------------------------------------------------
  const fetchBooksData = async () => {
    if (!user || loadingBooks) return;
    const db = getDb();
    if (!db) return;

    try {
      setLoadingBooks(true);
      const refRes = await getCachedReferenceDataAction(["books"]);
      setBooks(refRes.success && refRes.data?.books ? refRes.data.books : []);
      setBooksLoaded(true);
    } catch (err) {
      console.error("Gagal memuat buku:", err);
    } finally {
      setLoadingBooks(false);
    }
  };

  // Master refresh function
  const fetchAllData = async () => {
    await fetchJournalAndScheduleData();
    if (tugasLoaded || activeTab === "tugas") {
      fetchTugasData();
    }
    if (booksLoaded || activeTab === "buat_kuis") {
      fetchBooksData();
    }
  };

  useEffect(() => {
    fetchJournalAndScheduleData();
  }, [user]);

  // Tab switch listener: Lazy-load required tab data on-demand
  useEffect(() => {
    if (activeTab === "tugas" && !tugasLoaded && !loadingTugas) {
      fetchTugasData();
    } else if (activeTab === "buat_kuis" && !booksLoaded && !loadingBooks) {
      fetchBooksData();
    }
  }, [activeTab, tugasLoaded, loadingTugas, booksLoaded, loadingBooks]);

  // Background pre-fetch: after 2.5 seconds of idle time, pre-fetch Tugas data quietly
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!tugasLoaded && !loadingTugas) {
        fetchTugasData();
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [tugasLoaded, loadingTugas]);

  // ---------------------------------------------------------------------------
  // 5. STATS & KPI CALCULATION
  // ---------------------------------------------------------------------------
  const stats = useMemo(() => {
    const totalJournals = journals.length;
    const currentMonthPrefix = getWIBDateString().slice(0, 7);
    const thisMonthJournals = journals.filter((j) => (j.date || "").startsWith(currentMonthPrefix)).length;

    const totalActiveAssignments = assignments.filter((a) => a.status === "aktif" || !a.status).length;
    const totalQuizzesCreated = quizzes.filter((q) => normalizeTeacherName(q.ustadzName || "") === canonicalTeacher).length;

    return {
      totalJournals,
      thisMonthJournals,
      totalActiveAssignments,
      totalQuizzesCreated,
      totalAssignments: assignments.length,
    };
  }, [journals, assignments, quizzes, canonicalTeacher]);

  // Count of syllabi relevant to this teacher's assigned subjects
  const mySyllabiCount = useMemo(() => {
    if (user?.role === "admin") return syllabi.length;
    if (!myTaughtCombinations || myTaughtCombinations.length === 0) return 0;
    const count = syllabi.filter((s) => {
      return myTaughtCombinations.some((combo) => {
        const normComboClass = normalizeClassName(combo.className);
        const normSyllabusClass = normalizeClassName(s.className || "");
        const classMatches =
          normComboClass === normSyllabusClass || (combo.classId && s.classId === combo.classId);
        if (!classMatches) return false;
        const matched = findMatchingSyllabus([s], combo.className, combo.classId, combo.subject);
        if (matched && matched.id === s.id) return true;
        const sSub = (s.subject || "").toLowerCase().trim();
        const cSub = (combo.subject || "").toLowerCase().trim();
        return sSub.includes(cSub) || cSub.includes(sSub) || (s.kitabRujukan && s.kitabRujukan.toLowerCase().includes(cSub));
      });
    }).length;
    return count > 0 ? count : myTaughtCombinations.length;
  }, [syllabi, myTaughtCombinations, user?.role]);

  // ---------------------------------------------------------------------------
  // 5b. AVAILABLE ACADEMIC MONTHS FOR JOURNAL FILTER
  // ---------------------------------------------------------------------------
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const currentMonth = getWIBDateString().slice(0, 7);
    monthSet.add(currentMonth);

    journals.forEach((j) => {
      if (j.date && j.date.length >= 7) {
        monthSet.add(j.date.slice(0, 7));
      }
    });

    const now = getWIBDate();
    for (let i = 1; i <= 6; i++) {
      const prev = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prevStr = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
      monthSet.add(prevStr);
    }

    return Array.from(monthSet)
      .sort()
      .reverse()
      .map((ym) => ({
        value: ym,
        label: formatIndonesianMonthYear(ym),
      }));
  }, [journals]);

  // ---------------------------------------------------------------------------
  // 6. FILTERED JURNAL LIST
  // ---------------------------------------------------------------------------
  const filteredJournals = useMemo(() => {
    return journals.filter((j) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSubject = (j.subject || "").toLowerCase().includes(q);
        const matchChapter = (j.chapter || "").toLowerCase().includes(q);
        const matchNotes = (j.notes || "").toLowerCase().includes(q);
        const matchClass = (j.className || "").toLowerCase().includes(q);
        if (!matchSubject && !matchChapter && !matchNotes && !matchClass) {
          return false;
        }
      }

      if (selectedCategory !== "all" && j.category !== selectedCategory) {
        return false;
      }

      if (selectedClass !== "all" && normalizeClassName(j.className) !== normalizeClassName(selectedClass)) {
        return false;
      }

      if (selectedSubject !== "all" && j.subject !== selectedSubject) {
        return false;
      }

      if (selectedPeriod === "today") {
        if (j.date !== getWIBDateString()) return false;
      } else if (selectedPeriod === "this_month") {
        const currentMonth = getWIBDateString().slice(0, 7);
        if (!j.date.startsWith(currentMonth)) return false;
      } else if (selectedPeriod === "last_7_days") {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const jDate = new Date(j.date);
        if (jDate < sevenDaysAgo) return false;
      } else if (selectedPeriod.startsWith("month_")) {
        const targetMonth = selectedPeriod.replace("month_", "");
        if (!j.date.startsWith(targetMonth)) return false;
      } else if (selectedPeriod === "custom_month") {
        if (customMonth && !j.date.startsWith(customMonth)) return false;
      } else if (/^\d{4}-\d{2}$/.test(selectedPeriod)) {
        if (!j.date.startsWith(selectedPeriod)) return false;
      }

      return true;
    });
  }, [journals, searchQuery, selectedCategory, selectedClass, selectedSubject, selectedPeriod, customMonth]);

  // ---------------------------------------------------------------------------
  // 7. FILTERED ASSIGNMENTS LIST
  // ---------------------------------------------------------------------------
  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      if (assignmentFilterClass !== "all" && a.targetClass !== assignmentFilterClass) {
        return false;
      }
      if (assignmentFilterCategory !== "all" && a.category !== assignmentFilterCategory) {
        return false;
      }
      if (assignmentSearch.trim()) {
        const q = assignmentSearch.toLowerCase();
        const matchTitle = (a.quizTitle || "").toLowerCase().includes(q);
        const matchTema = (a.temaPembahasan || "").toLowerCase().includes(q);
        const matchClass = (a.targetClass || "").toLowerCase().includes(q);
        if (!matchTitle && !matchTema && !matchClass) return false;
      }
      return true;
    });
  }, [assignments, assignmentFilterClass, assignmentFilterCategory, assignmentSearch]);

  // ---------------------------------------------------------------------------
  // 8. JURNAL ACTION HANDLERS & SILABUS MATCHING
  // ---------------------------------------------------------------------------
  const syllabiForCurrentClass = useMemo(() => {
    if (!formData.className) return [];
    const normClass = normalizeClassName(formData.className);
    return syllabi.filter((s) => {
      const sNorm = normalizeClassName(s.className || "");
      return sNorm === normClass || (formData.classId && s.classId === formData.classId);
    });
  }, [syllabi, formData.className, formData.classId]);

  const autoMatchedSyllabus = useMemo(() => {
    return findMatchingSyllabus(syllabi, formData.className, formData.classId, formData.subject);
  }, [syllabi, formData.className, formData.classId, formData.subject]);

  const currentActiveSyllabus = useMemo(() => {
    if (formData.syllabusId === "none") return null;
    if (formData.syllabusId) {
      const found = syllabiForCurrentClass.find((s) => s.id === formData.syllabusId);
      if (found) return found;
    }
    // Default to autoMatch if syllabusId not explicitly set or not found
    return autoMatchedSyllabus;
  }, [formData.syllabusId, syllabiForCurrentClass, autoMatchedSyllabus]);

  const matchingSyllabus = currentActiveSyllabus;

  // ---------------------------------------------------------------------------
  // KASYFU SYUBHAT SHORTCUT LOGIC & TOPIC AUTOFILL
  // ---------------------------------------------------------------------------
  const isKasyfuSyubhatSubject = useMemo(() => {
    const sub = (formData.subject || "").toLowerCase();
    return sub.includes("kasyfu") || sub.includes("syubhat") || sub.includes("aqidah 04");
  }, [formData.subject]);

  const coveredKasyfuMeetings = useMemo(() => {
    const set = new Set<number>();
    journals.forEach((j) => {
      const sub = (j.subject || "").toLowerCase();
      if ((sub.includes("kasyfu") || sub.includes("syubhat")) && typeof j.meetingNo === "number") {
        set.add(j.meetingNo);
      }
    });
    return set;
  }, [journals]);

  const coveredActiveSyllabusMeetings = useMemo(() => {
    const set = new Set<number>();
    if (!currentActiveSyllabus) return set;
    journals.forEach((j) => {
      if (j.syllabusId === currentActiveSyllabus.id && typeof j.meetingNo === "number") {
        set.add(j.meetingNo);
      }
    });
    return set;
  }, [journals, currentActiveSyllabus]);

  const nextKasyfuMeeting = useMemo(() => {
    return (
      SEED_KASYFU_SYUBHAT_TOPICS.find((t) => !coveredKasyfuMeetings.has(t.meetingNo)) ||
      SEED_KASYFU_SYUBHAT_TOPICS[0]
    );
  }, [coveredKasyfuMeetings]);

  const handleSelectKasyfuTopic = (topic: SyllabusTopic) => {
    setFormData((prev) => {
      const sub = (prev.subject || "").toLowerCase();
      const updatedSubject =
        sub.includes("kasyfu") || sub.includes("syubhat")
          ? prev.subject
          : "Aqidah 04 / Kasyfu Syubhat";

      return {
        ...prev,
        subject: updatedSubject,
        chapter: `Pertemuan ${topic.meetingNo}: ${topic.title}`,
        pageOrAyah: topic.referencePage || prev.pageOrAyah,
        notes: topic.description
          ? `${topic.description}${topic.subTopics?.length ? "\n\nSub-pembahasan:\n" + topic.subTopics.map((st) => "• " + st).join("\n") : ""}`
          : topic.subTopics?.join(", ") || prev.notes || "",
        meetingNo: topic.meetingNo,
        syllabusId:
          prev.syllabusId && prev.syllabusId !== "none"
            ? prev.syllabusId
            : "syllabus_mti_1_aqidah_kasyfu_syubhat",
      };
    });
    toast.success(`Topik Pertemuan ${topic.meetingNo} Kasyfu Syubhat berhasil dimuat!`);
  };

  const handleOpenKasyfuSyubhatJournal = (meeting?: SyllabusTopic) => {
    const taughtKasyf = myTaughtCombinations.find(
      (c) =>
        c.subject.toLowerCase().includes("kasyfu") ||
        c.subject.toLowerCase().includes("syubhat") ||
        c.subject.toLowerCase().includes("aqidah 04")
    );
    const targetCategory: SchoolCategory =
      taughtKasyf?.category || (formData.category === "MTI" ? "MTI" : "MTI");
    const targetClass =
      taughtKasyf?.className ||
      (formData.className.includes("MTI") ? formData.className : "MTI - Angkatan 1");
    const targetClassId = taughtKasyf?.classId || getClassId(targetClass);

    const targetMeeting = meeting || nextKasyfuMeeting;

    setFormData({
      ...initialFormState,
      id: "",
      date: getWIBDateString(),
      category: targetCategory,
      classId: targetClassId,
      className: targetClass,
      subject: "Aqidah 04 / Kasyfu Syubhat",
      teacherName: user?.name || "",
      chapter: `Pertemuan ${targetMeeting.meetingNo}: ${targetMeeting.title}`,
      pageOrAyah: targetMeeting.referencePage || "Hal. 583–585",
      notes: targetMeeting.description
        ? `${targetMeeting.description}${targetMeeting.subTopics?.length ? "\n\nSub-pembahasan:\n" + targetMeeting.subTopics.map((st) => "• " + st).join("\n") : ""}`
        : "",
      meetingNo: targetMeeting.meetingNo,
      syllabusId: `syllabus_${targetCategory.toLowerCase()}_1_aqidah_kasyfu_syubhat`,
    });
    setIsFormModalOpen(true);
  };

  // ---------------------------------------------------------------------------
  // TAILORED CLASSES & SUBJECTS FOR JOURNAL MODAL
  // ---------------------------------------------------------------------------
  const taughtClassesForCategory = useMemo(() => {
    const list = myTaughtCombinations
      .filter((c) => c.category === formData.category)
      .map((c) => c.className);
    return Array.from(new Set(list));
  }, [myTaughtCombinations, formData.category]);

  const otherClassesForCategory = useMemo(() => {
    const allClasses = getClassesForCategory(formData.category);
    return allClasses.filter((cls) => !taughtClassesForCategory.includes(cls));
  }, [formData.category, taughtClassesForCategory]);

  const taughtSubjectsForCurrentClass = useMemo(() => {
    const normCurrentClass = normalizeClassName(formData.className);
    return Array.from(
      new Set(
        myTaughtCombinations
          .filter((c) => normalizeClassName(c.className) === normCurrentClass)
          .map((c) => c.subject)
      )
    );
  }, [myTaughtCombinations, formData.className]);

  const otherTaughtSubjectsInCategory = useMemo(() => {
    return Array.from(
      new Set(
        myTaughtCombinations
          .filter(
            (c) =>
              c.category === formData.category &&
              !taughtSubjectsForCurrentClass.includes(c.subject)
          )
          .map((c) => c.subject)
      )
    );
  }, [myTaughtCombinations, formData.category, taughtSubjectsForCurrentClass]);

  const remainingCurriculumSubjects = useMemo(() => {
    const allSub = getSubjectListForCategory(formData.category || "SMA");
    const alreadyHandled = new Set([
      ...taughtSubjectsForCurrentClass,
      ...otherTaughtSubjectsInCategory,
      formData.subject,
    ]);
    return allSub.filter((sub) => !alreadyHandled.has(sub));
  }, [formData.category, taughtSubjectsForCurrentClass, otherTaughtSubjectsInCategory, formData.subject]);

  const handleOpenCreateJournal = (slot?: ScheduleSlot) => {
    if (slot) {
      setFormData({
        ...initialFormState,
        id: "",
        date: getWIBDateString(),
        category: (slot.category as SchoolCategory) || "SMA",
        classId: getClassId(slot.className),
        className: slot.className,
        slotId: slot.slotId || "",
        subject: slot.subject || MATA_PELAJARAN[0],
        teacherName: user?.name || "",
      });
    } else {
      // Smart Auto-default:
      // 1. Priority 1: First uncompleted slot from today's schedule
      const uncompletedSlot = todaySchedule.find((s) => !s.hasJournal);
      // 2. Priority 2: First combination from teacher's weekly taught list
      const firstCombo = myTaughtCombinations[0];

      if (uncompletedSlot) {
        setFormData({
          ...initialFormState,
          id: "",
          date: getWIBDateString(),
          category: (uncompletedSlot.category as SchoolCategory) || "SMA",
          classId: getClassId(uncompletedSlot.className),
          className: uncompletedSlot.className,
          slotId: uncompletedSlot.slotId || "",
          subject: uncompletedSlot.subject || MATA_PELAJARAN[0],
          teacherName: user?.name || "",
        });
      } else if (firstCombo) {
        setFormData({
          ...initialFormState,
          id: "",
          date: getWIBDateString(),
          category: firstCombo.category,
          classId: firstCombo.classId,
          className: firstCombo.className,
          slotId: "",
          subject: firstCombo.subject,
          teacherName: user?.name || "",
        });
      } else {
        setFormData({
          ...initialFormState,
          id: "",
          date: getWIBDateString(),
          category: "SMA",
          classId: "SMA-1",
          className: "SMA Kelas 1",
          slotId: "",
          subject: MATA_PELAJARAN[0],
          teacherName: user?.name || "",
        });
      }
    }
    setIsFormModalOpen(true);
  };

  // ---------------------------------------------------------------------------
  // DEEP LINKING: AUTO-OPEN JOURNAL MODAL FROM URL QUERY (E.G. FROM JADWAL PAGE)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!loading && searchParams.get("action") === "new" && !deepLinkHandledRef.current) {
      deepLinkHandledRef.current = true;
      const classParam = searchParams.get("class") || "";
      const subjectParam = searchParams.get("subject") || "";
      const slotIdParam = searchParams.get("slotId") || "";

      if (classParam || subjectParam) {
        const normClass = normalizeClassName(classParam);
        const category: SchoolCategory = normClass.includes("MTI")
          ? "MTI"
          : normClass.includes("Marwah")
          ? "Marwah"
          : normClass.includes("SD")
          ? "SD"
          : normClass.includes("TK")
          ? "TK"
          : "SMA";

        setFormData({
          ...initialFormState,
          id: "",
          date: getWIBDateString(),
          category,
          classId: getClassId(classParam),
          className: classParam || "SMA Kelas 1",
          slotId: slotIdParam,
          subject: subjectParam || MATA_PELAJARAN[0],
          teacherName: user?.name || "",
        });
        setIsFormModalOpen(true);
      } else {
        handleOpenCreateJournal();
      }
    }
  }, [searchParams, loading, user, todaySchedule, myTaughtCombinations]);

  const handleOpenEditJournal = (journal: DailyProgress) => {
    const existingLinks = normalizeMediaLinks(journal);
    setFormData({
      id: journal.id || "",
      date: journal.date || getWIBDateString(),
      category: (journal.category as SchoolCategory) || "SMA",
      classId: journal.classId || "SMA-1",
      className: journal.className || "SMA Kelas 1",
      slotId: journal.slotId || "",
      subject: journal.subject || MATA_PELAJARAN[0],
      chapter: journal.chapter || journal.topic || "",
      pageOrAyah: journal.pageOrAyah || "",
      attendanceCount: journal.attendanceCount !== undefined ? String(journal.attendanceCount) : "",
      notes: journal.notes || "",
      obstacle: journal.obstacle || "",
      solution: journal.solution || "",
      teacherName: journal.teacherName || user?.name || "",
      syllabusId: journal.syllabusId || "",
      meetingNo: journal.meetingNo,
      mediaUrl: journal.mediaUrl || "",
      mediaLinks:
        existingLinks.length > 0
          ? existingLinks.map((m) => ({ label: m.label, url: m.url }))
          : [{ label: "Sesi Utama", url: journal.mediaUrl || "" }],
      mediaType: (journal.mediaType as any) || "youtube",
      durationStr: journal.durationStr || "",
      recordingSummary: journal.recordingSummary || "",
    });
    setIsFormModalOpen(true);
  };

  const handleOpenJournalForMeeting = (syllabus: Syllabus, meeting: SyllabusTopic) => {
    setFormData({
      id: "",
      date: getWIBDateString(),
      category: (syllabus.category as SchoolCategory) || "SMA",
      classId: syllabus.classId || getClassId(syllabus.className),
      className: syllabus.className,
      slotId: "",
      subject: syllabus.subject,
      chapter: `Pertemuan ${meeting.meetingNo}: ${meeting.title}`,
      pageOrAyah: meeting.referencePage || "",
      attendanceCount: "",
      notes: meeting.description || (meeting.subTopics ? meeting.subTopics.join(", ") : ""),
      obstacle: "",
      solution: "",
      teacherName: user?.name || "",
      syllabusId: syllabus.id,
      meetingNo: meeting.meetingNo,
      mediaUrl: "",
      mediaLinks: [{ label: "Sesi Utama", url: "" }],
      mediaType: "youtube",
      durationStr: "",
      recordingSummary: "",
    });
    setIsFormModalOpen(true);
  };

  const getJournalExemptEvent = (dateStr: string, category: string, className: string) => {
    return (
      findJournalExemptKaldikEvent(kaldikEvents, dateStr, category) ||
      findJournalExemptKaldikEvent(kaldikEvents, dateStr, className)
    );
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const db = getDb();
    if (!db) return;

    const targetDateStr = formData.date || getWIBDateString();
    const normClassCheck = normalizeClassName(formData.className || "SMA Kelas 1");
    const catCheck = formData.category || getCategoryFromClassName(normClassCheck);
    const exemptEvent = getJournalExemptEvent(targetDateStr, catCheck, normClassCheck);
    if (exemptEvent && user.role !== "admin") {
      toast.warning(
        `Tanggal ${targetDateStr} masuk agenda ${getKaldikExemptLabel(exemptEvent)} (${exemptEvent.title || "Kalender Akademik"}). Pengisian jurnal untuk ${catCheck} dinonaktifkan.`
      );
      return;
    }

    try {
      setIsSubmittingJournal(true);
      const chapterVal = (formData.chapter || "").trim();
      const normClass = normalizeClassName(formData.className || "SMA Kelas 1");
      const classIdVal = formData.classId || getClassId(normClass);
      const normTeacher = normalizeTeacherName(user.name || "");
      const catVal = formData.category || getCategoryFromClassName(normClass);
      const subVal = formData.subject || MATA_PELAJARAN[0];

      const rawLinks =
        Array.isArray(formData.mediaLinks) && formData.mediaLinks.length > 0
          ? formData.mediaLinks
          : [{ label: "Sesi Utama", url: formData.mediaUrl || "" }];

      const cleanedLinks = rawLinks
        .map((item, idx) => {
          const cleanUrl = (item.url || "").trim();
          const detected = getEmbedMediaInfo(cleanUrl);
          return {
            label:
              (item.label || "").trim() ||
              (rawLinks.length > 1 ? `Bagian ${idx + 1}` : "Sesi Utama"),
            url: cleanUrl,
            mediaType: detected.type !== "none" ? detected.type : "youtube",
          };
        })
        .filter((item) => item.url.length > 0);

      const primaryUrl =
        cleanedLinks.length > 0 ? cleanedLinks[0].url : (formData.mediaUrl || "").trim();
      const primaryMediaType =
        getEmbedMediaInfo(primaryUrl).type !== "none"
          ? getEmbedMediaInfo(primaryUrl).type
          : formData.mediaType || "youtube";

      const payload: any = {
        date: formData.date || getWIBDateString(),
        category: catVal,
        classId: classIdVal,
        className: normClass,
        slotId: formData.slotId || "",
        subject: subVal,
        chapter: chapterVal,
        topic: chapterVal,
        pageOrAyah: (formData.pageOrAyah || "").trim(),
        attendanceCount: formData.attendanceCount ? parseInt(String(formData.attendanceCount), 10) : 0,
        notes: (formData.notes || "").trim(),
        obstacle: (formData.obstacle || "").trim(),
        solution: (formData.solution || "").trim(),
        teacherId: user.id,
        teacherName: normTeacher,
        updatedAt: Date.now(),
        ...(currentActiveSyllabus ? { syllabusId: currentActiveSyllabus.id } : { syllabusId: "" }),
        ...(currentActiveSyllabus && formData.meetingNo !== undefined ? { meetingNo: formData.meetingNo } : { meetingNo: null }),
        mediaUrl: primaryUrl,
        mediaLinks: cleanedLinks,
        mediaType: primaryMediaType,
        durationStr: (formData.durationStr || "").trim(),
        recordingSummary: (formData.recordingSummary || "").trim(),
      };

      let savedDocId = formData.id;
      if (formData.id) {
        await updateDoc(doc(db, "daily_progress", formData.id), {
          ...payload,
          timestamp: selectedJournal?.timestamp || Date.now(),
        });
      } else {
        const newDocRef = await addDoc(collection(db, "daily_progress"), {
          ...payload,
          timestamp: Date.now(),
          createdAt: Date.now(),
        });
        savedDocId = newDocRef.id;
      }

      if (isMtiOrMarwahClass(normClass) && mtiAttendanceRecords.length > 0) {
        const mtiAttRes = await saveMtiTeacherAttendanceAction({
          className: normClass,
          date: formData.date || getWIBDateString(),
          subject: subVal,
          viaJournal: true,
          records: mtiAttendanceRecords,
        });
        if (mtiAttRes.success) {
          toast.success(
            `Absensi fisik ${normClass} (${mtiAttRes.savedCount} santri) tersimpan & tertriangulasi.`
          );
        } else {
          toast.warning(
            mtiAttRes.error || "Jurnal tersimpan, namun absensi fisik santri MTI gagal disinkronkan."
          );
        }
      }

      copyJournalSummary({
        id: savedDocId,
        ...payload,
      });

      // Auto-broadcast to WhatsApp class group if checked
      if (autoBroadcastWA) {
        try {
          const broadcastRes = await fetch("/api/journal/broadcast", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: savedDocId,
              ...payload,
            }),
          });
          const bData = await broadcastRes.json().catch(() => ({}));
          if (bData.success) {
            toast.success(`Jurnal tersimpan & berhasil diteruskan ke Grup WA "${bData.groupName || normClass}"! 📲`);
          } else if (broadcastRes.status === 404 || bData.notLinked) {
            toast.info(
              `Jurnal tersimpan! Grup WA ${normClass} belum ditautkan (ketik "!linkgrup ${normClass}" di grup WA). Ringkasan telah disalin ke clipboard.`,
              "Pemberitahuan WA"
            );
          }
        } catch (bErr) {
          console.warn("Gagal auto-broadcast WA:", bErr);
        }
      }

      setIsFormModalOpen(false);
      setMtiAttendanceRecords([]);
      fetchAllData();
    } catch (err) {
      console.error("Gagal menyimpan jurnal:", err);
      toast.error("Gagal menyimpan data jurnal.");
    } finally {
      setIsSubmittingJournal(false);
    }
  };

  const handleDeleteJournal = async () => {
    if (!journalToDelete || !journalToDelete.id) return;
    const db = getDb();
    if (!db) return;

    try {
      await deleteDoc(doc(db, "daily_progress", journalToDelete.id));
      toast.success("Jurnal KBM telah dihapus.", "Jurnal Dihapus");
      setIsDeleteModalOpen(false);
      setJournalToDelete(null);
      fetchAllData();
    } catch (err) {
      console.error("Gagal menghapus jurnal:", err);
      toast.error("Gagal menghapus jurnal.");
    }
  };

  const copyJournalSummary = (j: DailyProgress) => {
    const links = normalizeMediaLinks(j);
    const mediaText =
      links.length > 1
        ? links
            .map(
              (m, idx) =>
                `🎥 *Rekaman (${m.label || `Bagian ${idx + 1}`}):* ${getShortRecordingUrl(
                  j.id,
                  idx + 1,
                  links.length,
                  m.url
                )}`
            )
            .join("\n") +
          "\n" +
          (j.durationStr ? `⏱️ *Durasi:* ${j.durationStr}\n` : "")
        : links.length === 1
        ? `🎥 *Rekaman Kajian:* ${getShortRecordingUrl(j.id, 1, 1, links[0].url)}\n${
            j.durationStr ? `⏱️ *Durasi:* ${j.durationStr}\n` : ""
          }`
        : "";

    const text = `📋 *LAPORAN JURNAL KBM - SAHIL*\n` +
      `📅 *Tanggal:* ${formatIndonesianDate(j.date)}\n` +
      `🏫 *Kelas:* ${j.className}\n` +
      `📖 *Mata Pelajaran:* ${j.subject}\n` +
      `🎯 *Materi / Pembahasan:* ${j.chapter || j.topic || "-"}\n` +
      `📄 *Halaman / Ayat:* ${j.pageOrAyah || "-"}\n` +
      `👥 *Kehadiran:* ${j.attendanceCount ? j.attendanceCount + " Siswa Hadir" : "-"}\n` +
      `📝 *Catatan:* ${j.notes || "-"}\n` +
      mediaText +
      `👨‍🏫 *Pengampu:* ${j.teacherName}`;

    navigator.clipboard.writeText(text);
    setCopiedId(j.id || null);
    toast.success("Ringkasan jurnal + shortlink rekaman berhasil disalin ke clipboard!");
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleBroadcastToClassGroup = async (j: DailyProgress) => {
    if (!j) return;
    try {
      setBroadcastingJournalId(j.id || null);
      const res = await fetch("/api/journal/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(j),
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        toast.success(`Alhamdulillah, laporan jurnal berhasil dikirim ke grup WhatsApp "${data.groupName || j.className}"! 🚀`);
      } else if (res.status === 404 || data.notLinked) {
        copyJournalSummary(j);
        toast.warning(
          `Grup WhatsApp untuk "${j.className}" belum ditautkan ke Bot Sahil. Buka grup kelas di WhatsApp lalu ketik: !linkgrup ${j.className} (Teks jurnal telah disalin ke clipboard)`,
          "Grup Belum Terhubung"
        );
      } else {
        toast.error(data.message || data.error || "Gagal membagikan ke grup WhatsApp.");
      }
    } catch {
      toast.error("Gagal terhubung ke server WhatsApp Bot.");
    } finally {
      setBroadcastingJournalId(null);
    }
  };

  const copyAssignmentReminder = (a: Assignment, quizData?: Quiz | null) => {
    const isExam =
      (a.category || "").toLowerCase().includes("ujian") ||
      (a.quizTitle || "").toLowerCase().includes("ujian");
    const labelType = isExam ? "UJIAN" : "TUGAS";
    const studentUrl = getShortAssignmentUrl(a.id);
    const statusText = a.status === "ditutup" ? "Ditutup" : "Sedang Dibuka / Aktif";

    let text = `📢 *PENGUMUMAN ${labelType} - PORTAL SAHIL*\n\n` +
      `Bismillah,\n` +
      `Diberitahukan kepada santriwan/santriwati kelas *${a.targetClass}*:\n\n` +
      `📌 *${labelType}:* ${a.quizTitle || "Tugas Belajar"}\n` +
      `🏫 *Kelas:* ${a.targetClass}\n`;

    if (a.temaPembahasan && a.temaPembahasan !== a.quizTitle) {
      text += `🎯 *Tema:* ${a.temaPembahasan}\n`;
    }

    if ((a as any).deadline) {
      text += `⏳ *Batas Waktu:* ${formatIndonesianDate((a as any).deadline)}\n`;
    }

    text += `🔒 *Status:* ${statusText}\n\n` +
      `Silakan login dan kerjakan melalui tautan berikut:\n` +
      `🔗 ${studentUrl}\n\n` +
      `_Baarakallahu fiikum. Kerjakan dengan jujur dan sungguh-sungguh._`;

    navigator.clipboard.writeText(text);
    setCopiedId(a.id || "assignment");
    toast.success(`Format pengumuman ${labelType.toLowerCase()} berhasil disalin ke clipboard!`, "Pesan WA Siap Kirim");
    setTimeout(() => setCopiedId(null), 2500);
  };

  // ---------------------------------------------------------------------------
  // 9. ASSIGNMENT ACTION HANDLERS
  // ---------------------------------------------------------------------------
  const handleOpenAssignmentDetail = async (assignment: Assignment) => {
    const db = getDb();
    if (!db) return;

    try {
      setSelectedAssignmentDetail(assignment);
      setIsAssignmentDetailModalOpen(true);
      setLoadingAssignmentDetail(true);

      // Fetch Associated Quiz
      if (assignment.quizId) {
        const quizDoc = await getDoc(doc(db, "quizzes", assignment.quizId));
        if (quizDoc.exists()) {
          setSelectedAssignmentQuiz({ id: quizDoc.id, ...quizDoc.data() } as Quiz);
        } else {
          setSelectedAssignmentQuiz(null);
        }
      }

      // Fetch Student Answers targeted by assignmentId OR quizId
      const targetQueryIds = Array.from(new Set([assignment.id, assignment.quizId].filter(Boolean) as string[]));
      let answersList: StudentAnswer[] = [];
      if (targetQueryIds.length > 0) {
        const [byAssignSnap, byQuizSnap] = await Promise.all([
          getDocs(query(collection(db, "student_answers"), where("assignmentId", "in", targetQueryIds))),
          getDocs(query(collection(db, "student_answers"), where("quizId", "in", targetQueryIds))),
        ]);
        const ansMap = new Map<string, StudentAnswer>();
        [...byAssignSnap.docs, ...byQuizSnap.docs].forEach((d) => {
          ansMap.set(d.id, { id: d.id, ...d.data() } as StudentAnswer);
        });
        answersList = Array.from(ansMap.values())
          .filter(
            (ans: any) =>
              ans.assignmentId === assignment.id ||
              (assignment.quizId && (ans.quizId === assignment.quizId || ans.assignmentId === assignment.quizId))
          );
        answersList.sort((a, b) => (b.submittedAt || b.timestamp || 0) - (a.submittedAt || a.timestamp || 0));
      }
      setSelectedAssignmentAnswers(answersList);
    } catch (err) {
      console.error("Gagal memuat rincian tugas:", err);
      toast.error("Gagal memuat data jawaban siswa.");
    } finally {
      setLoadingAssignmentDetail(false);
    }
  };

  const handleToggleAssignmentStatus = async (assignmentId: string, nextStatus?: string) => {
    const db = getDb();
    if (!db) return;
    const newStatus = nextStatus === "ditutup" || nextStatus === "belum_dibuka" || nextStatus === "aktif"
      ? nextStatus
      : "aktif";
    try {
      await updateDoc(doc(db, "assignments", assignmentId), { status: newStatus });
      const toastMsg =
        newStatus === "ditutup"
          ? "Pengerjaan tugas/ujian ditutup. Siswa tidak dapat mengerjakan lagi."
          : newStatus === "belum_dibuka"
          ? "Status diatur ke Belum Dibuka. Siswa melihat info menunggu jadwal tanpa panik."
          : "Pengerjaan tugas/ujian dibuka untuk siswa.";
      const toastTitle =
        newStatus === "ditutup"
          ? "Tugas Ditutup"
          : newStatus === "belum_dibuka"
          ? "Belum Dibuka"
          : "Tugas Dibuka";
      toast.success(toastMsg, toastTitle);
      if (selectedAssignmentDetail && selectedAssignmentDetail.id === assignmentId) {
        setSelectedAssignmentDetail({ ...selectedAssignmentDetail, status: newStatus });
      }
      fetchAllData();
    } catch (err) {
      console.error("Gagal mengubah status tugas:", err);
      toast.error("Gagal mengubah status pengerjaan tugas.");
    }
  };

  const handleDeleteAssignment = async (assignmentId: string, title: string) => {
    if (!confirm(`Yakin ingin menghapus tugas/ujian "${title}"? Data tidak akan tampil lagi di siswa.`)) return;
    const db = getDb();
    if (!db) return;

    try {
      await deleteDoc(doc(db, "assignments", assignmentId));
      invalidateAllCachesAction().catch(() => undefined);
      toast.success("Tugas / Ujian berhasil dihapus.", "Tugas Dihapus");
      if (selectedAssignmentDetail?.id === assignmentId) {
        setIsAssignmentDetailModalOpen(false);
      }
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast.error("Gagal menghapus tugas.");
    }
  };

  const handleOpenEditQuestions = () => {
    if (!selectedAssignmentDetail) {
      toast.error("Data penugasan belum dipilih.");
      return;
    }
    setEditAssignmentTitle(selectedAssignmentDetail.quizTitle || selectedAssignmentQuiz?.title || "");
    setEditAssignmentSubject(selectedAssignmentDetail.subject || selectedAssignmentQuiz?.subject || "");
    setEditAssignmentTargetClass(selectedAssignmentDetail.targetClass || selectedAssignmentQuiz?.angkatan || "");
    setEditAssignmentTema(selectedAssignmentDetail.temaPembahasan || (selectedAssignmentQuiz as any)?.temaPembahasan || "");
    setEditAssignmentAcknowledgement(selectedAssignmentDetail.acknowledgementText || "");

    let qArr = selectedAssignmentQuiz?.questions || [];
    if (!Array.isArray(qArr)) {
      qArr = Object.values(qArr);
    }
    setEditQuestionsList(JSON.parse(JSON.stringify(qArr)));
    setEditModalPage(0);
    setEditModalShowAll(false);
    setIsEditQuestionsModalOpen(true);
  };

  const handleAddNewQuestion = (targetType?: "pilgan" | "bs" | "isian") => {
    const fallback = normalizeQuizType(selectedAssignmentQuiz?.quizType || "pilgan");
    const type = targetType || (fallback === "mix" ? "pilgan" : fallback);
    const num = editQuestionsList.length + 1;
    const newQ =
      type === "isian"
        ? {
            type: "short",
            text: `Soal Jawaban Singkat #${num}`,
            question: `Soal Jawaban Singkat #${num}`,
            expectedAnswer: "",
            correctAnswer: "",
            answer: "",
          }
        : type === "bs"
        ? {
            type: "tf",
            text: `Soal Benar/Salah #${num}`,
            question: `Soal Benar/Salah #${num}`,
            isTrue: true,
            correctAnswer: "Benar",
            answer: true,
          }
        : {
            type: "mc",
            text: `Soal Pilihan Ganda #${num}`,
            question: `Soal Pilihan Ganda #${num}`,
            options: ["Pilihan A", "Pilihan B", "Pilihan C"],
            correctIndex: 0,
            correctAnswer: "A",
            answer: "A",
          };
    const nextList = [...editQuestionsList, newQ];
    setEditQuestionsList(nextList);
    setEditModalPage(Math.floor((nextList.length - 1) / REVIEW_PAGE_SIZE));
  };

  const handleDeleteQuestion = (idx: number) => {
    if (editQuestionsList.length <= 1) {
      toast.warning("Kuis harus memiliki minimal 1 butir soal.");
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus butir soal #${idx + 1}?`)) return;
    const updated = [...editQuestionsList];
    updated.splice(idx, 1);
    setEditQuestionsList(updated);
  };

  const handleSaveEditedQuestions = async () => {
    if (!selectedAssignmentDetail?.id) return;
    const db = getDb();
    if (!db) return;

    if (!editAssignmentTargetClass.trim()) {
      toast.error("Target kelas tidak boleh kosong.");
      return;
    }
    if (!editAssignmentSubject.trim()) {
      toast.error("Mata pelajaran tidak boleh kosong.");
      return;
    }
    if (!editAssignmentTitle.trim()) {
      toast.error("Judul tugas tidak boleh kosong.");
      return;
    }

    try {
      setSavingQuestions(true);

      const targetQuizId = selectedAssignmentDetail.quizId || selectedAssignmentQuiz?.id;

      // 1. Update Quiz Doc (if exists)
      if (targetQuizId) {
        await updateDoc(doc(db, "quizzes", targetQuizId), {
          title: editAssignmentTitle.trim(),
          subject: editAssignmentSubject.trim(),
          angkatan: editAssignmentTargetClass.trim(),
          temaPembahasan: editAssignmentTema.trim(),
          questions: editQuestionsList,
          updatedAt: Date.now(),
        });
      }

      // 2. Update Assignment Doc
      await updateDoc(doc(db, "assignments", selectedAssignmentDetail.id), {
        quizTitle: editAssignmentTitle.trim(),
        subject: editAssignmentSubject.trim(),
        targetClass: editAssignmentTargetClass.trim(),
        temaPembahasan: editAssignmentTema.trim(),
        acknowledgementText: editAssignmentAcknowledgement.trim(),
        updatedAt: Date.now(),
      });

      // 3. Recalculate submitted answers ONLY if question list actually changed, skipping manually corrected records
      const questionsChanged =
        JSON.stringify(editQuestionsList) !==
        JSON.stringify(selectedAssignmentQuiz?.questions || []);

      if (questionsChanged) {
        const ansSnap = await getDocs(
          query(collection(db, "student_answers"), where("assignmentId", "==", selectedAssignmentDetail.id))
        );

        for (const ansDoc of ansSnap.docs) {
          const ansData = ansDoc.data() as StudentAnswer & { gradedAt?: number };
          if (ansData.gradedAt) continue;
          const studentRawAnswers = ansData.answers || {};

          const { score: newScore, correctCount, total, details } = calculateQuizScore(
            editQuestionsList,
            studentRawAnswers,
            selectedAssignmentQuiz?.quizType || "pilgan"
          );

          await updateDoc(doc(db, "student_answers", ansDoc.id), {
            score: newScore,
            correctCount,
            totalQuestions: total,
            details,
            recalculatedAt: Date.now(),
          });
        }
      }

      invalidateAllCachesAction().catch(() => undefined);

      const updatedAssignment: Assignment = {
        ...selectedAssignmentDetail,
        quizTitle: editAssignmentTitle.trim(),
        subject: editAssignmentSubject.trim(),
        targetClass: editAssignmentTargetClass.trim(),
        temaPembahasan: editAssignmentTema.trim(),
        acknowledgementText: editAssignmentAcknowledgement.trim(),
      };
      setSelectedAssignmentDetail(updatedAssignment);

      if (selectedAssignmentQuiz) {
        setSelectedAssignmentQuiz({
          ...selectedAssignmentQuiz,
          title: editAssignmentTitle.trim(),
          subject: editAssignmentSubject.trim(),
          angkatan: editAssignmentTargetClass.trim(),
          temaPembahasan: editAssignmentTema.trim(),
          questions: editQuestionsList,
        });
      }

      // Update in assignments list
      setAssignments((prev) =>
        prev.map((a) => (a.id === selectedAssignmentDetail.id ? updatedAssignment : a))
      );

      toast.success("Informasi tugas, kelas, mapel, dan butir soal berhasil diperbarui!", "Perubahan Disimpan");
      setIsEditQuestionsModalOpen(false);
      handleOpenAssignmentDetail(updatedAssignment);
    } catch (err) {
      console.error("Gagal menyimpan perubahan tugas & soal:", err);
      toast.error("Gagal memperbarui data tugas dan butir soal.");
    } finally {
      setSavingQuestions(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 10. AI & MANUAL QUIZ GENERATOR ACTIONS
  // ---------------------------------------------------------------------------
  const handleBookChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const bookId = e.target.value;
    setSelectedBook(bookId);
    if (isMuqorrorBookId(bookId)) {
      const asset = getMuqorrorById(bookId);
      if (asset) {
        setGenSubject(asset.subject);
        setGenStartPage(String(asset.minPage));
        setGenEndPage(String(asset.maxPage));
      }
      return;
    }
    const bookObj = books.find((b) => b.id === bookId);
    if (bookObj && bookObj.subject) setGenSubject(bookObj.subject);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    try {
      const text = await selected.text();
      setImportTextContent(text);
      // Auto detect title if present in top lines
      const firstLines = text.split("\n").slice(0, 3).join(" ");
      const titleMatch = firstLines.match(/(?:Ujian|Ulangan|Tugas|Soal|Materi)\s+([^\n\r\.]+)/i);
      if (titleMatch && !genTemaPembahasan) {
        setGenTemaPembahasan(titleMatch[0].trim());
      }
    } catch (err: any) {
      toast.error("Gagal membaca file teks: " + (err?.message || "Format tidak valid"));
    }
  };

  const handleProcessDirectImport = () => {
    const raw = importTextContent.trim();
    if (!raw) {
      toast.warning("Silakan unggah file .txt atau tempel (paste) naskah soal Anda terlebih dahulu.");
      return;
    }
    if (!genSubject || !genAngkatan) {
      toast.warning("Harap pilih Target Kelas dan Mata Pelajaran terlebih dahulu.");
      return;
    }

    const result = parseQuestionsFromText(raw);
    if (result.questions.length === 0) {
      toast.error(
        "Format soal belum terdeteksi. Pastikan naskah memiliki nomor soal (contoh: 1. Pertanyaan...) dan opsi pilihan (contoh: A. Pilihan...).",
        "Format Tidak Dikenali"
      );
      setShowImportFormatHelp(true);
      return;
    }

    setGeneratedQuestions(result.questions);
    setQuizType(result.detectedQuizType);
    setReviewPage(0);
    setReviewShowAll(false);
    setReviewMode(true);

    if (result.warnings.length > 0) {
      toast.warning(
        `Berhasil mengimpor ${result.questions.length} butir soal! Catatan: ${result.warnings[0]}`,
        "Impor Selesai (Perlu Review)"
      );
    } else {
      toast.success(
        `Alhamdulillah! ${result.questions.length} butir soal dan kunci jawaban dari Notepad berhasil dimasukkan. Silakan tinjau dan terbitkan.`,
        "Impor Sukses"
      );
    }
  };

  const handleGenerateAI = async () => {
    if (createMode === "custom" && !file && !importTextContent.trim()) {
      toast.warning("Silakan unggah file materi .txt atau ketik/tempel teks materi.");
      return;
    }
    if (createMode === "bank" && !selectedBook) {
      toast.warning("Silakan pilih buku rujukan.");
      return;
    }
    if (!genSubject || !genAngkatan || !genNumQuestions || (createMode === "bank" && (!genStartPage || !genEndPage))) {
      toast.warning("Harap lengkapi semua kolom wajib!");
      return;
    }

    setLoadingGen(true);
    setGenProgress(null);
    try {
      const useServerMuqorror = createMode === "bank" && isMuqorrorBookId(selectedBook);
      let text = "";
      if (createMode === "custom") {
        let rawCustom = "";
        if (file) {
          rawCustom = await file.text();
        } else if (importTextContent.trim()) {
          rawCustom = importTextContent.trim();
        }
        const extraction = sliceBookByPages(rawCustom, genStartPage, genEndPage, genTemaPembahasan);
        text = extraction.text;
      } else if (createMode === "bank" && selectedBook && !useServerMuqorror) {
        const db = getDb();
        if (!db) return;
        const docSnap = await getDoc(doc(db, "books_content", selectedBook));
        if (docSnap.exists()) {
          const bData = docSnap.data();
          const rawText = bData.chunks && Array.isArray(bData.chunks) ? bData.chunks.join("") : bData.content || "";
          const extraction = sliceBookByPages(rawText, genStartPage, genEndPage, genTemaPembahasan);
          text = extraction.text;
        } else {
          throw new Error("Konten teks buku belum tersedia di database.");
        }
      }

      const totalQuestionsRequested = Math.min(Math.max(parseInt(genNumQuestions) || 10, 1), 50);
      // For up to 25 questions, Gemini 3.8 Flash can generate in a single unified call (ultra-fast 3-5s, 0% duplicate questions)
      // For > 25 questions (e.g. 30, 40, 50), divide into sequential batches of at most 25 questions
      const BATCH_SIZE = 25;
      
      // Divide requests into batches of at most 25 questions
      const batches: number[] = [];
      let remaining = totalQuestionsRequested;
      while (remaining > 0) {
        const take = Math.min(remaining, BATCH_SIZE);
        batches.push(take);
        remaining -= take;
      }

      setGenProgress({
        current: 0,
        total: totalQuestionsRequested,
        message: batches.length > 1 
          ? `Menyiapkan ${batches.length} paket pembuatan soal (${totalQuestionsRequested} soal)...`
          : `Meracik ${totalQuestionsRequested} butir soal dengan Gemini 3.8 Flash...`
      });

      const accumulatedQuestions: any[] = [];
      const batchErrors: string[] = [];

      // Helper to fetch one batch safely with prior questions to prevent duplicates
      const fetchBatch = async (count: number, bIndex: number, totalB: number, priorQuestions: string[] = []) => {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookId: useServerMuqorror ? selectedBook : undefined,
            text: useServerMuqorror ? undefined : text,
            subject: genSubject,
            topic: genTemaPembahasan.trim(),
            startPage: genStartPage,
            endPage: genEndPage,
            numQuestions: count,
            quizType,
            language: genLanguage,
            batchIndex: bIndex,
            totalBatches: totalB,
            existingQuestions: priorQuestions,
          }),
        });

        if (!res.ok) {
          let errDesc = `Error ${res.status}`;
          try {
            const errJson = await res.json();
            if (errJson.error) errDesc = errJson.error;
          } catch {
            if (res.status === 504) {
              errDesc = "Server timeout (504). Beban model AI sedang padat.";
            }
          }
          throw new Error(errDesc);
        }

        const data = await res.json();
        if (!data.questions || !Array.isArray(data.questions)) {
          throw new Error(data.error || "Gagal mendapatkan butir soal dari AI.");
        }
        return data.questions;
      };

      // Execute batches SEQUENTIALLY to prevent rate limit (429 concurrency) and pass prior questions to prevent duplicates
      for (let i = 0; i < batches.length; i++) {
        const count = batches[i];
        if (batches.length > 1) {
          setGenProgress({
            current: accumulatedQuestions.length,
            total: totalQuestionsRequested,
            message: `Meracik paket ${i + 1}/${batches.length} (${accumulatedQuestions.length}/${totalQuestionsRequested} butir soal siap)...`
          });
        }

        try {
          const priorQuestions = accumulatedQuestions.map((q: any) => String(q.question || ''));
          const qs = await fetchBatch(count, i, batches.length, priorQuestions);
          accumulatedQuestions.push(...qs);
          setGenProgress({
            current: accumulatedQuestions.length,
            total: totalQuestionsRequested,
            message: batches.length > 1
              ? `Paket ${i + 1}/${batches.length} selesai (${accumulatedQuestions.length}/${totalQuestionsRequested} butir soal siap)...`
              : `Selesai meracik ${accumulatedQuestions.length} butir soal!`
          });
        } catch (err: any) {
          console.error(`Batch ${i + 1} failed:`, err);
          batchErrors.push(`Paket ${i + 1}: ${err.message}`);
        }
      }

      if (accumulatedQuestions.length > 0) {
        setGeneratedQuestions(accumulatedQuestions);
        setReviewPage(0);
        setReviewShowAll(false);
        setReviewMode(true);
        if (accumulatedQuestions.length === totalQuestionsRequested) {
          toast.success(`Berhasil meracik ${accumulatedQuestions.length} butir soal dengan AI!`, "Kuis Siap Ditinjau");
        } else {
          toast.warning(
            `Berhasil meracik ${accumulatedQuestions.length} dari ${totalQuestionsRequested} butir soal. Anda dapat menambahkan sisa soal secara manual atau meninjau yang sudah ada.`,
            "Sebagian Soal Siap Ditinjau"
          );
        }
      } else {
        const firstError = batchErrors[0] || "Gagal membuat soal dari AI. Silakan coba kembali.";
        toast.error(firstError, "Gagal Generate Soal");
      }
    } catch (err: any) {
      toast.error("Error: " + err.message);
    } finally {
      setLoadingGen(false);
      setGenProgress(null);
    }
  };

  const startManualMode = () => {
    if (!genSubject || !genAngkatan) {
      toast.warning("Harap isi Mata Pelajaran dan Kelas.");
      return;
    }
    setReviewPage(0);
    setReviewShowAll(false);
    setReviewMode(true);
    if (quizType === "mix") {
      setGeneratedQuestions([
        {
          type: "mc",
          question: "Contoh pertanyaan Pilihan Ganda (3 Opsi)",
          options: ["Pilihan A", "Pilihan B", "Pilihan C"],
          answer: "A",
        },
        {
          type: "tf",
          question: "Contoh pernyataan Benar / Salah",
          answer: true,
        },
        {
          type: "short",
          question: "Contoh pertanyaan Jawaban Singkat (Dikoreksi Ustadz)",
          answer: "Pedoman jawaban singkat",
        },
      ]);
    } else if (quizType === "short") {
      setGeneratedQuestions([
        {
          type: "short",
          question: "Contoh pertanyaan Jawaban Singkat (Dikoreksi Ustadz)",
          answer: "Pedoman jawaban singkat",
        },
      ]);
    } else if (quizType === "tf") {
      setGeneratedQuestions([
        { type: "tf", question: "Contoh pertanyaan Benar/Salah", answer: true },
      ]);
    } else {
      setGeneratedQuestions([
        {
          type: "mc",
          question: "Contoh pertanyaan Pilihan Ganda (3 Opsi)",
          options: ["Pilihan A", "Pilihan B", "Pilihan C"],
          answer: "A",
        },
      ]);
    }
  };

  const handleSaveAndPublishQuiz = async () => {
    if (generatedQuestions.length === 0) {
      toast.warning("Daftar pertanyaan tidak boleh kosong!");
      return;
    }
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setIsSavingQuiz(true);

      const formattedQuestions = generatedQuestions.map((q) => {
        const itemType = getQuestionItemType(q, quizType);
        const questionText = q.question || q.text || "";
        if (itemType === "isian") {
          const refKey = String(q.answer ?? q.expectedAnswer ?? q.correctAnswer ?? "").trim();
          return {
            type: "short",
            text: questionText,
            question: questionText,
            expectedAnswer: refKey,
            correctAnswer: refKey,
            answer: refKey,
          };
        } else if (itemType === "bs") {
          const isTrueVal = q.answer === true || q.answer === "true" || q.answer === "Benar" || q.isTrue === true;
          return {
            type: "tf",
            text: questionText,
            question: questionText,
            isTrue: isTrueVal,
            correctAnswer: isTrueVal ? "Benar" : "Salah",
            answer: isTrueVal,
          };
        } else {
          const opts = Array.isArray(q.options) && q.options.length > 0 ? q.options : ["", "", ""];
          const ansLetter = String(q.answer || q.correctAnswer || "A").toUpperCase();
          const cIdx = ["A", "B", "C", "D", "E"].indexOf(ansLetter);
          return {
            type: "mc",
            text: questionText,
            question: questionText,
            options: opts,
            correctIndex: cIdx !== -1 ? cIdx : 0,
            correctAnswer: ansLetter,
            answer: ansLetter,
          };
        }
      });

      const hasMultipleTypes = new Set(formattedQuestions.map((fq) => fq.type)).size > 1;
      const savedQuizType = hasMultipleTypes || quizType === "mix"
        ? "mix"
        : quizType === "short"
        ? "isian"
        : quizType === "tf"
        ? "bs"
        : "pilgan";

      // 1. Simpan ke Bank Soal (Quizzes)
      const docRef = await addDoc(collection(db, "quizzes"), {
        subject: genSubject,
        angkatan: genAngkatan,
        ustadzName: user.name,
        quizType: savedQuizType,
        questions: formattedQuestions,
        createdAt: new Date().toISOString(),
      });

      // 2. Langsung Terbitkan ke Kelas (Assignments)
      await addDoc(collection(db, "assignments"), {
        quizId: docRef.id,
        quizTitle: genSubject,
        temaPembahasan: genTemaPembahasan.trim() || `Tugas ${genSubject}`,
        acknowledgementText: genAcknowledgementText.trim(),
        teacherId: user.id,
        teacherName: user.name,
        targetClass: genAngkatan,
        category: quizCategory,
        status: "aktif",
        timestamp: Date.now(),
      });

      invalidateAllCachesAction().catch(() => undefined);
      toast.success(`Tugas & Kuis berhasil diterbitkan ke kelas ${genAngkatan}!`, "Tugas Diterbitkan");
      setReviewMode(false);
      setGeneratedQuestions([]);
      setGenAcknowledgementText("");
      setActiveTab("tugas");
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan kuis. Periksa koneksi internet.");
    } finally {
      setIsSavingQuiz(false);
    }
  };

  // Export Jurnal to Excel
  const exportJournalsExcel = () => {
    if (filteredJournals.length === 0) {
      toast.warning("Belum ada data jurnal untuk diekspor.");
      return;
    }

    const wsData = filteredJournals.map((j, idx) => ({
      No: idx + 1,
      Tanggal: j.date,
      Kelas: j.className,
      Jenjang: j.category,
      "Mata Pelajaran": j.subject,
      "Materi / Bab": j.chapter || "-",
      "Halaman / Ayat": j.pageOrAyah || "-",
      "Siswa Hadir": j.attendanceCount || "-",
      "Kendala KBM": j.obstacle || "-",
      "Solusi / Penanganan": j.solution || "-",
      "Catatan Guru": j.notes || "-",
      "Guru Pengampu": j.teacherName,
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jurnal KBM");
    XLSX.writeFile(wb, `Jurnal_KBM_${canonicalTeacher.replace(/\s+/g, "_")}_${getWIBDateString()}.xlsx`);
    toast.success("Data jurnal berhasil diekspor ke Excel!", "Ekspor Selesai");
  };

  // Export Student Answers to Excel
  const exportAssignmentAnswersExcel = () => {
    if (selectedAssignmentAnswers.length === 0 || !selectedAssignmentDetail) {
      toast.warning("Belum ada data nilai siswa untuk diekspor.");
      return;
    }

    const wsData = selectedAssignmentAnswers.map((ans, idx) => ({
      No: idx + 1,
      "Nama Siswa": ans.studentName,
      "NISN / ID": ans.studentId,
      Kelas: selectedAssignmentDetail.targetClass,
      "Mata Pelajaran": selectedAssignmentDetail.quizTitle,
      "Tema Pembahasan": selectedAssignmentDetail.temaPembahasan || "-",
      Nilai: ans.score,
      "Waktu Selesai": ans.submittedAt ? new Date(ans.submittedAt).toLocaleString("id-ID") : "-",
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rekap Nilai Siswa");
    XLSX.writeFile(
      wb,
      `Rekap_Nilai_${selectedAssignmentDetail.targetClass.replace(/\s+/g, "_")}_${selectedAssignmentDetail.quizTitle.replace(/\s+/g, "_")}.xlsx`
    );
    toast.success("Rekap nilai siswa berhasil diekspor ke Excel!", "Ekspor Selesai");
  };

  if (!user || (user.role !== "guru" && user.role !== "wali_kelas" && user.role !== "admin")) {
    return (
      <div className="p-8 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 max-w-md mx-auto my-12">
        <h2 className="text-lg font-bold text-m3-onSurface">Akses Ditolak</h2>
        <p className="text-xs text-m3-onSurfaceVariant mt-1">
          Halaman ini khusus diperuntukkan bagi Asatidzah & Guru Sahil.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6 pb-16 w-full">

      {/* ----------------------------------------------------------------- */}
      {/* 1. EXECUTIVE HERO HEADER & CONTEXTUAL ACTIONS                     */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 bg-m3-surface rounded-2xl p-4 sm:p-6 border border-m3-outline shadow-m3-1">
        <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
          <div className="p-2 sm:p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-bold text-m3-onSurface tracking-tight">
                Akademik &amp; Evaluasi
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-[11px] font-mono font-semibold tabular-nums text-m3-onSurfaceVariant border border-m3-outline">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                {todayWIBName}, {getWIBDateString()}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-m3-onSurfaceVariant font-medium">
              Kelola KBM harian, tugas &amp; ujian, serta rekap nilai mata pelajaran.
            </p>
          </div>
        </div>

        {/* Contextual Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => handleOpenCreateJournal()}
            className="flex-1 sm:flex-none justify-center min-h-[44px] px-3 sm:px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tulis Jurnal</span>
          </button>

          {activeTab === "buat_kuis" ? (
            <button
              type="button"
              onClick={() => setActiveTab("tugas")}
              className="flex-1 sm:flex-none justify-center min-h-[44px] px-3 sm:px-4 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Tugas</span>
              <span className="hidden sm:inline">Kembali ke Tugas &amp; Ujian</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveTab("buat_kuis");
                setReviewMode(false);
              }}
              className="flex-1 sm:flex-none justify-center min-h-[44px] px-3 sm:px-4 py-2 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <PenTool className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Buat Tugas</span>
              <span className="hidden sm:inline">Buat Tugas / Soal</span>
            </button>
          )}

          {activeTab === "jurnal" && (
            <button
              type="button"
              onClick={exportJournalsExcel}
              aria-label="Ekspor Excel Jurnal KBM"
              className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              title="Unduh Excel Jurnal KBM"
            >
              <FileSpreadsheet className="w-4 h-4 text-m3-secondary shrink-0" />
              <span className="hidden sm:inline">Ekspor</span>
            </button>
          )}

          <button
            type="button"
            onClick={fetchAllData}
            disabled={loading}
            aria-label="Segarkan data akademik"
            className="min-w-[44px] min-h-[44px] p-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center justify-center cursor-pointer shrink-0"
            title="Segarkan Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 2. PATH-BASED 2-GROUP NEUMORPHIC WORKSPACE HUB                    */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        {/* Group 1: KBM & Kebutuhan Harian */}
        <section
          aria-label="Alur KBM dan kebutuhan harian"
          className="lg:col-span-7 bg-m3-surfaceLow rounded-2xl p-2.5 sm:p-4 border border-m3-outline space-y-2 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-m3-onSurfaceVariant">
              KBM &amp; Kebutuhan Harian
            </h2>
            <span className="text-[11px] font-medium text-m3-onSurfaceVariant tabular-nums">
              {todaySchedule.length > 0
                ? `${todaySchedule.filter((s) => s.hasJournal).length}/${todaySchedule.length} sesi hari ini`
                : "Alur harian guru"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            {/* Tile 1: Jurnal KBM */}
            <button
              type="button"
              onClick={() => {
                setActiveTab("jurnal");
                setSelectedPeriod("all");
              }}
              className={`min-h-[68px] sm:min-h-[84px] rounded-xl p-2.5 sm:p-3.5 border transition flex flex-col justify-between text-left cursor-pointer ${
                activeTab === "jurnal"
                  ? "bg-mti-navy text-white border-mti-navy shadow-m3-2"
                  : "bg-m3-surface text-m3-onSurface border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <BookOpen
                  className={`w-4 h-4 shrink-0 sm:order-2 ${
                    activeTab === "jurnal" ? "text-white/90" : "text-m3-primary"
                  }`}
                />
                <span className="hidden sm:inline text-xs font-semibold sm:order-1">Jurnal KBM</span>
                <span
                  className={`sm:hidden text-xs font-bold tabular-nums ${
                    activeTab === "jurnal" ? "text-white" : "text-m3-onSurface"
                  }`}
                >
                  {stats.thisMonthJournals}
                </span>
              </div>
              <div className="pt-1.5 sm:pt-2">
                <div className="sm:hidden text-[11px] font-bold leading-tight truncate">
                  Jurnal KBM
                </div>
                <div className="hidden sm:block text-lg font-bold tabular-nums leading-tight">
                  {stats.thisMonthJournals}{" "}
                  <span
                    className={`text-xs font-medium ${
                      activeTab === "jurnal" ? "text-white/80" : "text-m3-onSurfaceVariant"
                    }`}
                  >
                    bulan ini
                  </span>
                </div>
                <span
                  className={`hidden sm:block text-[11px] tabular-nums truncate mt-0.5 ${
                    activeTab === "jurnal" ? "text-white/80" : "text-m3-onSurfaceVariant"
                  }`}
                >
                  {todaySchedule.length > 0
                    ? `${todaySchedule.filter((s) => s.hasJournal).length}/${todaySchedule.length} sesi hari ini`
                    : `${stats.totalJournals} arsip`}
                </span>
              </div>
            </button>

            {/* Tile 2: Mapel Diampu / Silabus Mapel */}
            <button
              type="button"
              onClick={() => setActiveTab("silabus")}
              className={`min-h-[68px] sm:min-h-[84px] rounded-xl p-2.5 sm:p-3.5 border transition flex flex-col justify-between text-left cursor-pointer ${
                activeTab === "silabus"
                  ? "bg-mti-navy text-white border-mti-navy shadow-m3-2"
                  : "bg-m3-surface text-m3-onSurface border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <Layers
                  className={`w-4 h-4 shrink-0 sm:order-2 ${
                    activeTab === "silabus" ? "text-white/90" : "text-m3-secondary"
                  }`}
                />
                <span className="hidden sm:inline text-xs font-semibold sm:order-1">
                  {user?.role === "admin" ? "Silabus Mapel" : "Mapel Diampu"}
                </span>
                <span
                  className={`sm:hidden text-xs font-bold tabular-nums ${
                    activeTab === "silabus" ? "text-white" : "text-m3-onSurface"
                  }`}
                >
                  {user?.role === "admin" ? syllabi.length : mySyllabiCount}
                </span>
              </div>
              <div className="pt-1.5 sm:pt-2">
                <div className="sm:hidden text-[11px] font-bold leading-tight truncate">
                  {user?.role === "admin" ? "Silabus" : "Mapel"}
                </div>
                <div className="hidden sm:block text-lg font-bold tabular-nums leading-tight">
                  {user?.role === "admin" ? syllabi.length : mySyllabiCount}{" "}
                  <span
                    className={`text-xs font-medium ${
                      activeTab === "silabus" ? "text-white/80" : "text-m3-onSurfaceVariant"
                    }`}
                  >
                    mapel
                  </span>
                </div>
                <span
                  className={`hidden sm:block text-[11px] truncate mt-0.5 ${
                    activeTab === "silabus" ? "text-white/80" : "text-m3-onSurfaceVariant"
                  }`}
                >
                  Target &amp; capaian
                </span>
              </div>
            </button>

            {/* Tile 3: Presensi & Absensi */}
            <Link
              href="/dashboard/guru/absen"
              className="min-h-[68px] sm:min-h-[84px] rounded-xl p-2.5 sm:p-3.5 border bg-m3-surface text-m3-onSurface border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow transition flex flex-col justify-between text-left group"
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <span className="hidden sm:inline text-xs font-semibold">Presensi &amp; Absensi</span>
                <span className="inline-flex items-center justify-between sm:justify-end gap-0.5 text-m3-secondary w-full sm:w-auto shrink-0">
                  <UserCheck className="w-4 h-4" />
                  <ChevronRight className="w-3.5 h-3.5 text-m3-onSurfaceVariant group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
              <div className="pt-1.5 sm:pt-2">
                <div className="sm:hidden text-[11px] font-bold leading-tight truncate">
                  Presensi
                </div>
                <div className="hidden sm:block text-lg font-bold leading-tight">Harian</div>
                <span className="hidden sm:block text-[11px] text-m3-onSurfaceVariant truncate mt-0.5">
                  Absen guru &amp; kelas
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Group 2: Evaluasi, Tugas & Nilai */}
        <section
          aria-label="Alur evaluasi, tugas, dan nilai"
          className="lg:col-span-5 bg-m3-surfaceLow rounded-2xl p-2.5 sm:p-4 border border-m3-outline space-y-2 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-m3-onSurfaceVariant">
              Evaluasi, Tugas &amp; Nilai
            </h2>
            <span className="text-[11px] font-medium text-m3-onSurfaceVariant">
              Penugasan hingga rapot
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {/* Tile 1: Tugas & Ujian */}
            <button
              type="button"
              onClick={() => setActiveTab("tugas")}
              className={`min-h-[68px] sm:min-h-[84px] rounded-xl p-2.5 sm:p-3.5 border transition flex flex-col justify-between text-left cursor-pointer ${
                activeTab === "tugas" || activeTab === "buat_kuis"
                  ? "bg-mti-navy text-white border-mti-navy shadow-m3-2"
                  : "bg-m3-surface text-m3-onSurface border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <ClipboardList
                  className={`w-4 h-4 shrink-0 sm:order-2 ${
                    activeTab === "tugas" || activeTab === "buat_kuis"
                      ? "text-white/90"
                      : "text-m3-primary"
                  }`}
                />
                <span className="hidden sm:inline text-xs font-semibold sm:order-1">Tugas &amp; Ujian</span>
                <span
                  className={`sm:hidden text-[11px] font-bold tabular-nums ${
                    activeTab === "tugas" || activeTab === "buat_kuis"
                      ? "text-white/90"
                      : "text-m3-onSurfaceVariant"
                  }`}
                >
                  {stats.totalActiveAssignments} aktif
                </span>
              </div>
              <div className="pt-1.5 sm:pt-2">
                <div className="sm:hidden text-xs font-bold leading-tight truncate">
                  Tugas &amp; Ujian
                </div>
                <div className="hidden sm:block text-lg font-bold tabular-nums leading-tight">
                  {stats.totalActiveAssignments}{" "}
                  <span
                    className={`text-xs font-medium ${
                      activeTab === "tugas" || activeTab === "buat_kuis"
                        ? "text-white/80"
                        : "text-m3-onSurfaceVariant"
                    }`}
                  >
                    aktif
                  </span>
                </div>
                <span
                  className={`hidden sm:block text-[11px] tabular-nums truncate mt-0.5 ${
                    activeTab === "tugas" || activeTab === "buat_kuis"
                      ? "text-white/80"
                      : "text-m3-onSurfaceVariant"
                  }`}
                >
                  {stats.totalAssignments} tugas, ujian &amp; soal AI
                </span>
              </div>
            </button>

            {/* Tile 2: Input Nilai Mapel */}
            <Link
              href="/dashboard/guru/nilai-mapel"
              className="min-h-[68px] sm:min-h-[84px] rounded-xl p-2.5 sm:p-3.5 border bg-m3-surface text-m3-onSurface border-m3-outline shadow-m3-1 hover:bg-m3-surfaceLow transition flex flex-col justify-between text-left group"
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <span className="hidden sm:inline text-xs font-semibold">Input Nilai Mapel</span>
                <span className="inline-flex items-center justify-between sm:justify-end gap-1 text-m3-primary w-full sm:w-auto shrink-0">
                  <ClipboardCheck className="w-4 h-4" />
                  <span className="sm:hidden text-[11px] font-bold text-m3-onSurfaceVariant">SMA · MTI</span>
                  <ChevronRight className="w-3.5 h-3.5 text-m3-onSurfaceVariant hidden sm:inline group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
              <div className="pt-1.5 sm:pt-2">
                <div className="sm:hidden text-xs font-bold leading-tight truncate">
                  Input Nilai Mapel
                </div>
                <div className="hidden sm:block text-lg font-bold leading-tight">SMA &amp; MTI</div>
                <span className="text-[10px] sm:text-[11px] text-m3-onSurfaceVariant tabular-nums block truncate mt-0.5">
                  40 · 30 · 20 · 10
                </span>
              </div>
            </Link>
          </div>
        </section>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 4. TAB 1: JURNAL BELAJAR GURU                                     */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "jurnal" && (
        <div className="space-y-5">
          {(() => {
            const todayStr = getWIBDateString();
            const activeTodayExempt = kaldikEvents.filter(
              (ev) => isKaldikEventJournalExempt(ev) && isKaldikEventActiveOnDate(ev, todayStr)
            );
            if (activeTodayExempt.length === 0) return null;
            return (
              <div className="rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div className="space-y-0.5">
                  {activeTodayExempt.map((ev, idx) => (
                    <p key={ev.id || `${ev.title || "ev"}-${idx}`}>
                      <strong className="font-semibold">
                        {getKaldikExemptLabel(ev)} ({ev.targetLevel || "Semua Jenjang"}):
                      </strong>{" "}
                      {ev.title || "Agenda Kalender Akademik"} — pengisian jurnal untuk jenjang tersebut diliburkan otomatis.
                    </p>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Banner 1-Klik: Jadwal Hari Ini */}
          {todaySchedule.length > 0 && (
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-m3-outline">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-m3-secondary" />
                  <h3 className="font-bold text-m3-onSurface text-sm sm:text-base">
                    Jadwal Mengajar Hari Ini ({todayWIBName})
                  </h3>
                </div>
                <span className="text-xs font-semibold tabular-nums text-m3-onSurfaceVariant">
                  {todaySchedule.filter((s) => s.hasJournal).length} / {todaySchedule.length} Sesi Terisi
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {todaySchedule.map((slot, idx) => (
                  <div
                    key={slot.id || idx}
                    className={`p-3.5 rounded-xl border transition flex flex-col justify-between gap-2.5 ${
                      slot.hasJournal
                        ? "bg-m3-secondaryContainer/30 border-m3-secondary/40"
                        : "bg-m3-surfaceLow border-m3-outline"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-semibold font-mono tabular-nums text-m3-onSurfaceVariant">
                          {slot.timeStr}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          slot.hasJournal
                            ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                            : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                        }`}>
                          {slot.hasJournal ? "Sudah Terisi" : "Belum Diisi"}
                        </span>
                      </div>

                      <h4 className="font-bold text-m3-onSurface text-sm leading-snug">
                        {slot.subject}
                      </h4>
                      <p className="text-xs text-m3-onSurfaceVariant font-medium">
                        {slot.className} ({slot.category}) &bull; {slot.slotName}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-m3-outline flex items-center justify-between">
                      {slot.hasJournal && slot.journalData ? (
                        <button
                          onClick={() => {
                            setSelectedJournal(slot.journalData!);
                            setIsDetailModalOpen(true);
                          }}
                          className="text-xs font-semibold text-m3-secondary hover:underline cursor-pointer flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Jurnal</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenCreateJournal(slot)}
                          className="text-xs font-semibold text-m3-primary hover:underline cursor-pointer flex items-center gap-1"
                        >
                          <PenTool className="w-3.5 h-3.5" />
                          <span>Isi Sekarang</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {/* Search */}
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari materi, bab, catatan, atau kelas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Kategori Jenjang */}
              <div>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedClass("all");
                  }}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  <option value="all">Semua Jenjang</option>
                  {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kelas */}
              <div>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  <option value="all">Semua Kelas</option>
                  {(selectedCategory === "all"
                    ? KELAS_ANGKATAN
                    : getClassesForCategory(selectedCategory)
                  ).map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              {/* Periode / Bulan */}
              <div>
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  <option value="all">Semua Periode</option>
                  <option value="today">Hari Ini ({todayWIBName})</option>
                  <option value="last_7_days">7 Hari Terakhir</option>
                  <optgroup label="Filter Berdasarkan Bulan">
                    {availableMonths.map((m) => {
                      const isCurrent = m.value === getWIBDateString().slice(0, 7);
                      return (
                        <option key={m.value} value={`month_${m.value}`}>
                          Bulan {m.label} {isCurrent ? "(Bulan Ini)" : ""}
                        </option>
                      );
                    })}
                  </optgroup>
                  <option value="custom_month">Pilih Bulan Kalender...</option>
                </select>
              </div>
            </div>

            {/* Custom Month Picker Input */}
            {selectedPeriod === "custom_month" && (
              <div className="flex items-center gap-2 pt-1 border-t border-m3-outline">
                <span className="text-xs font-semibold text-m3-onSurface flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-m3-primary" />
                  <span>Pilih Bulan & Tahun:</span>
                </span>
                <input
                  type="month"
                  value={customMonth}
                  onChange={(e) => setCustomMonth(e.target.value)}
                  className="py-1 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                />
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant pt-1 tabular-nums">
              <div className="flex items-center gap-2 flex-wrap">
                <span>
                  Menampilkan <strong className="text-m3-onSurface">{filteredJournals.length}</strong> dari <strong className="text-m3-onSurface">{journals.length}</strong> catatan jurnal
                </span>
                {selectedPeriod.startsWith("month_") && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>Bulan: {formatIndonesianMonthYear(selectedPeriod.replace("month_", ""))}</span>
                  </span>
                )}
                {selectedPeriod === "custom_month" && customMonth && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>Bulan: {formatIndonesianMonthYear(customMonth)}</span>
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setSelectedClass("all");
                  setSelectedPeriod("all");
                  setCustomMonth("");
                }}
                className="text-m3-primary font-semibold hover:underline cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          </div>

          {/* Feed List Jurnal */}
          {loading ? (
            <div className="p-12 text-center text-xs text-m3-onSurfaceVariant space-y-2">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-m3-primary" />
              <p>Memuat catatan jurnal KBM...</p>
            </div>
          ) : filteredJournals.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
              <BookOpen className="w-10 h-10 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-sm">
                Belum Ada Catatan Jurnal Sesuai Filter
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Silakan tulis jurnal baru setelah menyelesaikan sesi pembelajaran antum.
              </p>
              <button
                onClick={() => handleOpenCreateJournal()}
                className="px-4 py-2 bg-mti-navy text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-m3-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tulis Jurnal Baru</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredJournals.map((j) => (
                <div
                  key={j.id}
                  onClick={() => {
                    setSelectedJournal(j);
                    setIsDetailModalOpen(true);
                  }}
                  className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 hover:shadow-m3-2 space-y-3 flex flex-col justify-between transition cursor-pointer group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                        {j.className}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-m3-onSurfaceVariant flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-m3-surfaceLow text-m3-primary border border-m3-outline">
                          {getWIBDayName(j.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-m3-onSurfaceVariant" />
                          {formatIndonesianDate(j.date)}
                        </span>
                      </span>
                    </div>

                    <h4 className="font-bold text-m3-onSurface text-sm sm:text-base group-hover:text-m3-primary transition leading-snug">
                      {j.subject}
                    </h4>

                    <div className="space-y-1 text-xs text-m3-onSurfaceVariant">
                      {j.chapter && (
                        <p className="line-clamp-2">
                          Materi: <strong className="text-m3-onSurface">{j.chapter}</strong>
                        </p>
                      )}
                      {j.pageOrAyah && (
                        <p className="text-[11px] text-m3-onSurfaceVariant">
                          Halaman / Ayat: <strong className="text-m3-onSurface">{j.pageOrAyah}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className="pt-2.5 border-t border-m3-outline flex items-center justify-between text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleBroadcastToClassGroup(j)}
                        disabled={broadcastingJournalId === j.id}
                        className="text-m3-secondary hover:opacity-80 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title="Kirim ke Grup WA Kelas via Bot Sahil"
                      >
                        {broadcastingJournalId === j.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span className="text-[11px]">Kirim WA</span>
                      </button>

                      <button
                        onClick={() => copyJournalSummary(j)}
                        className="text-m3-onSurfaceVariant hover:text-m3-primary font-semibold flex items-center gap-1 cursor-pointer"
                        title="Salin Pesan WA"
                      >
                        <CopyMorph
                          copied={copiedId === j.id}
                          label="Salin"
                          copiedLabel="Tersalin"
                          labelClassName="text-[11px]"
                          copiedLabelClassName="text-m3-secondary text-[11px]"
                        />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditJournal(j)}
                        className="p-1.5 bg-m3-surfaceLow hover:bg-m3-tertiaryContainer text-m3-onSurfaceVariant hover:text-m3-onTertiaryContainer border border-m3-outline rounded-lg transition cursor-pointer"
                        title="Edit Jurnal"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          setJournalToDelete(j);
                          setIsDeleteModalOpen(true);
                        }}
                        className="p-1.5 bg-m3-surfaceLow hover:bg-m3-errorContainer text-m3-onSurfaceVariant hover:text-m3-onErrorContainer border border-m3-outline rounded-lg transition cursor-pointer"
                        title="Hapus Jurnal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 5. TAB 2: TUGAS, KUIS & EVALUASI SISWA                           */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "tugas" && (
        <div className="space-y-5">

          {/* Header Action & Filter */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-m3-outline">
              <div className="space-y-0.5">
                <h3 className="font-bold text-m3-onSurface text-base sm:text-lg flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-m3-primary" />
                  Daftar Penugasan & Evaluasi
                </h3>
              </div>

              <button
                onClick={() => {
                  setActiveTab("buat_kuis");
                  setReviewMode(false);
                }}
                className="min-h-[44px] px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer self-start sm:self-center"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Tugas / Soal AI</span>
              </button>
            </div>

            {/* Selectors Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari judul mapel atau tema tugas..."
                  value={assignmentSearch}
                  onChange={(e) => setAssignmentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Kelas */}
              <div>
                <select
                  value={assignmentFilterClass}
                  onChange={(e) => setAssignmentFilterClass(e.target.value)}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  <option value="all">Semua Kelas Target</option>
                  {KELAS_ANGKATAN.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kategori */}
              <div>
                <select
                  value={assignmentFilterCategory}
                  onChange={(e) => setAssignmentFilterCategory(e.target.value)}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                >
                  <option value="all">Semua Kategori (TAP & Ujian)</option>
                  <option value="Tugas Akhir Pekan">Tugas Akhir Pekan</option>
                  <option value="Ujian">Ujian</option>
                </select>
              </div>
            </div>
          </div>

          {/* Assignment Cards Feed */}
          {(loading || loadingTugas) ? (
            <div className="p-12 text-center text-xs text-m3-onSurfaceVariant space-y-2">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-m3-primary" />
              <p>Memuat daftar tugas & ujian...</p>
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
              <ClipboardList className="w-10 h-10 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-sm">
                Belum Ada Penugasan Terdaftar
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Silakan buat tugas akhir pekan atau kuis ujian baru menggunakan generator AI Sahil.
              </p>
              <button
                onClick={() => {
                  setActiveTab("buat_kuis");
                  setReviewMode(false);
                }}
                className="px-4 py-2 bg-mti-navy text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-m3-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Kuis Sekarang</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredAssignments.map((a) => {
                const stat = submissionStats[a.id!] || { count: 0, avgScore: 0, targetCount: 0 };
                const isUjian = (a.category || "").toLowerCase().includes("ujian") || ((a as any).title || "").toLowerCase().includes("ujian");
                const percent = stat.targetCount > 0 ? Math.round((stat.count / stat.targetCount) * 100) : stat.count > 0 ? 100 : 0;

                return (
                  <div
                    key={a.id}
                    onClick={() => handleOpenAssignmentDetail(a)}
                    className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 hover:shadow-m3-2 space-y-3.5 flex flex-col justify-between transition cursor-pointer group"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isUjian
                              ? "bg-m3-errorContainer text-m3-onErrorContainer"
                              : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                          }`}>
                            {a.targetClass}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                            {a.category || "Tugas Akhir Pekan"}
                          </span>
                        </div>

                        {/* Status Badge */}
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 shrink-0 ${
                          a.status === "ditutup"
                            ? "bg-m3-errorContainer text-m3-onErrorContainer"
                            : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                        }`}>
                          {a.status === "ditutup" ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                          {a.status === "ditutup" ? "Ditutup" : "Aktif"}
                        </span>
                      </div>

                      <h4 className="font-bold text-m3-onSurface text-sm sm:text-base group-hover:text-m3-primary transition leading-snug">
                        {a.quizTitle || (a as any).title || "Tugas KBM"}
                      </h4>

                      {a.temaPembahasan && (
                        <p className="text-xs text-m3-onSurfaceVariant line-clamp-1">
                          Tema: <strong className="text-m3-onSurface">{a.temaPembahasan}</strong>
                        </p>
                      )}

                      {/* Visual Meter Pengumpulan & Nilai */}
                      <div className="space-y-1.5 pt-2 border-t border-m3-outline tabular-nums">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Pengumpulan</span>
                            <span className="font-bold text-m3-onSurface text-xs">
                              {stat.count} {stat.targetCount > 0 ? `/ ${stat.targetCount}` : ""} Siswa
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Rata-Rata</span>
                            <span className={`font-bold text-xs ${
                              stat.avgScore >= 80 ? "text-m3-secondary" : stat.avgScore >= 60 ? "text-m3-primary" : "text-m3-tertiary"
                            }`}>
                              {stat.count > 0 ? `${stat.avgScore} Poin` : "Belum Ada"}
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-m3-surfaceLow h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              percent >= 80 ? "bg-m3-secondary" : percent >= 50 ? "bg-m3-primary" : "bg-mti-navy"
                            }`}
                            style={{ width: `${Math.min(percent, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      className="pt-2 border-t border-m3-outline flex items-center justify-between gap-2 text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => handleOpenAssignmentDetail(a)}
                        className="text-m3-primary font-semibold hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Rincian & Nilai</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => copyAssignmentReminder(a)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1 cursor-pointer bg-m3-surfaceLow hover:bg-m3-secondaryContainer text-m3-onSurfaceVariant hover:text-m3-onSecondaryContainer border-m3-outline"
                          title="Salin Pesan WA Siap Kirim"
                        >
                          <CopyMorph
                            copied={copiedId === a.id}
                            label="Salin WA"
                            copiedLabel="Tersalin"
                            labelClassName="text-[11px]"
                            copiedLabelClassName="text-m3-secondary text-[11px]"
                          />
                        </button>

                        <select
                          aria-label={`Status tugas ${a.quizTitle}`}
                          value={a.status || "aktif"}
                          onChange={(e) => handleToggleAssignmentStatus(a.id!, e.target.value)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border border-m3-outline transition cursor-pointer ${
                            a.status === "ditutup"
                              ? "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                              : a.status === "belum_dibuka"
                              ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                          }`}
                        >
                          <option value="aktif">Dibuka (Aktif)</option>
                          <option value="belum_dibuka">Belum Dibuka</option>
                          <option value="ditutup">Ditutup</option>
                        </select>

                        <button
                          onClick={() => handleDeleteAssignment(a.id!, a.quizTitle)}
                          className="p-1.5 bg-m3-surfaceLow hover:bg-m3-errorContainer text-m3-onSurfaceVariant hover:text-m3-onErrorContainer border border-m3-outline rounded-lg transition cursor-pointer"
                          title="Hapus Penugasan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 6. TAB 3: GENERATOR AI & BANK SOAL (QUIZ MAKER)                   */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "buat_kuis" && (
        <div className="space-y-6">
          {!reviewMode ? (
            <div className="bg-m3-surface rounded-2xl p-5 sm:p-7 border border-m3-outline shadow-m3-1 max-w-3xl mx-auto space-y-6">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-m3-outline">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
                    <PenTool className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-m3-onSurface text-base sm:text-lg">
                      Pembuat Soal &amp; Evaluasi KBM
                    </h3>
                    <p className="text-xs text-m3-onSurfaceVariant">
                      Impor naskah soal siap saji dari Notepad atau racik soal otomatis dari kitab rujukan dengan AI.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("tugas")}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-m3-surfaceLow hover:bg-m3-surfaceContainer border border-m3-outline text-xs font-semibold text-m3-onSurface flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Tugas &amp; Ujian</span>
                </button>
              </div>

              {/* Form Generator */}
              <div className="space-y-4 text-xs">

                {/* 3 Mode Pembuatan Soal */}
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1.5">
                    Pilih Metode Pembuatan Kuis / Soal:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Tab 1: Impor Naskah Soal Mandiri */}
                    <button
                      type="button"
                      onClick={() => setCreateMode("import_text")}
                      className={`p-3 rounded-2xl border text-left flex flex-col justify-between gap-2 transition cursor-pointer relative overflow-hidden ${
                        createMode === "import_text"
                          ? "bg-m3-secondaryContainer/50 border-m3-secondary shadow-m3-1"
                          : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                          createMode === "import_text" ? "bg-m3-secondary text-white" : "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                        }`}>
                          <FileText className="w-4 h-4" />
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                          100% Sesuai Ketikan
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-xs text-m3-onSurface block">
                          Impor Naskah (.txt / Copas)
                        </span>
                        <span className="text-[11px] text-m3-onSurfaceVariant leading-tight block mt-0.5">
                          Soal &amp; kunci jawaban langsung dipetakan tanpa campur tangan AI.
                        </span>
                      </div>
                    </button>

                    {/* Tab 2: Kitab Kurikulum Sahil (AI) */}
                    <button
                      type="button"
                      onClick={() => setCreateMode("bank")}
                      className={`p-3 rounded-2xl border text-left flex flex-col justify-between gap-2 transition cursor-pointer relative overflow-hidden ${
                        createMode === "bank"
                          ? "bg-m3-primaryContainer/50 border-m3-primary shadow-m3-1"
                          : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                          createMode === "bank" ? "bg-mti-navy text-white" : "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                        }`}>
                          <Library className="w-4 h-4" />
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                          Buku Sahil (AI)
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-xs text-m3-onSurface block">
                          Dari Kitab Kurikulum
                        </span>
                        <span className="text-[11px] text-m3-onSurfaceVariant leading-tight block mt-0.5">
                          Pilih buku &amp; halaman, AI yang meracik pertanyaan baru.
                        </span>
                      </div>
                    </button>

                    {/* Tab 3: Rangkuman Materi Eksternal (AI) */}
                    <button
                      type="button"
                      onClick={() => setCreateMode("custom")}
                      className={`p-3 rounded-2xl border text-left flex flex-col justify-between gap-2 transition cursor-pointer relative overflow-hidden ${
                        createMode === "custom"
                          ? "bg-m3-primaryContainer/50 border-m3-primary shadow-m3-1"
                          : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceLow"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                          createMode === "custom" ? "bg-mti-navy text-white" : "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                        }`}>
                          <FileEdit className="w-4 h-4" />
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                          Materi Baru (AI)
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-xs text-m3-onSurface block">
                          Dari Rangkuman Materi
                        </span>
                        <span className="text-[11px] text-m3-onSurfaceVariant leading-tight block mt-0.5">
                          AI membuatkan soal baru dari artikel atau materi bacaan.
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Panel Konten Berdasarkan Mode */}
                {createMode === "import_text" ? (
                  <div className="space-y-3 p-4 sm:p-5 bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-m3-secondary" />
                        <span className="font-bold text-xs text-m3-onSurface">
                          Naskah Soal Notepad / File Teks (Tanpa AI)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowImportFormatHelp(!showImportFormatHelp)}
                        className="text-[11px] font-semibold text-m3-secondary hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{showImportFormatHelp ? "Tutup Contoh Format" : "Lihat Contoh Format Notepad"}</span>
                      </button>
                    </div>

                    {/* Panduan Format Accordion */}
                    {showImportFormatHelp && (() => {
                      const sampleText = `1. Siapakah nabi terakhir yang diutus oleh Allah Ta'ala?
A. Nabi Musa 'alaihissalam
B. Nabi Isa 'alaihissalam
*C. Nabi Muhammad shallallahu 'alaihi wa sallam
D. Nabi Ibrahim 'alaihissalam
Pembahasan: Nabi Muhammad adalah penutup para nabi.

2. Rukun iman yang kelima adalah iman kepada hari akhir. (Benar / Salah)
Kunci: Benar

3. Sebutkan nama kitab suci yang diturunkan kepada Nabi Daud!
Kunci: Kitab Zabur

4. Hukum membaca Al-Fatihah di setiap rakaat sholat adalah...
A. Sunnah
B. Wajib (Rukun)
C. Makruh
D. Mubah

Kunci Jawaban:
4. B`;

                      return (
                        <div className="p-3 sm:p-4 bg-m3-surface rounded-xl border border-m3-outline text-[11px] space-y-2.5 text-m3-onSurfaceVariant">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <p className="font-bold text-m3-onSurface text-xs">
                              Format Naskah Soal yang Dikenali Sistem:
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setImportTextContent(sampleText);
                                  toast.success("Contoh naskah soal dimasukkan ke kotak teks!");
                                }}
                                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-mti-navy hover:opacity-95 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ClipboardList className="w-3.5 h-3.5" />
                                <span>Pakai Contoh Ini</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const blob = new Blob([sampleText], { type: "text/plain;charset=utf-8" });
                                  const url = URL.createObjectURL(blob);
                                  const a = document.createElement("a");
                                  a.href = url;
                                  a.download = "template-soal-sahil.txt";
                                  a.click();
                                  URL.revokeObjectURL(url);
                                }}
                                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer border border-m3-outline font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Unduh Template .txt</span>
                              </button>
                            </div>
                          </div>

                          <pre className="p-2.5 bg-m3-surfaceLow rounded-lg font-mono text-[11px] leading-relaxed overflow-x-auto text-m3-onSurface">
{sampleText}
                          </pre>

                          <ul className="space-y-1 list-disc pl-4 text-[11px] text-m3-onSurfaceVariant leading-relaxed">
                            <li>
                              <strong className="text-m3-onSurface">Nomor Soal:</strong> mendukung <code className="font-mono bg-m3-surfaceLow px-1 rounded">1.</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">1)</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">No. 1</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">[1]</code>, maupun angka Arab (<code className="font-mono bg-m3-surfaceLow px-1 rounded">١.</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">٢.</code>).
                            </li>
                            <li>
                              <strong className="text-m3-onSurface">Pilihan Ganda:</strong> opsi <code className="font-mono bg-m3-surfaceLow px-1 rounded">A.</code>–<code className="font-mono bg-m3-surfaceLow px-1 rounded">E.</code> atau huruf Arab (<code className="font-mono bg-m3-surfaceLow px-1 rounded">أ.</code>–<code className="font-mono bg-m3-surfaceLow px-1 rounded">هـ.</code>). Kunci bisa pakai <code className="font-mono bg-m3-surfaceLow px-1 rounded">Kunci: C</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">Jawaban: C</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">الإجابة: ج</code>, atau tanda bintang <code className="font-mono bg-m3-surfaceLow px-1 rounded">*C.</code>.
                            </li>
                            <li>
                              <strong className="text-m3-onSurface">Benar / Salah:</strong> pakai <code className="font-mono bg-m3-surfaceLow px-1 rounded">Kunci: Benar</code> / <code className="font-mono bg-m3-surfaceLow px-1 rounded">Salah</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">صح</code> / <code className="font-mono bg-m3-surfaceLow px-1 rounded">خطأ</code>, atau penanda <code className="font-mono bg-m3-surfaceLow px-1 rounded">( ✓ / ✗ )</code>.
                            </li>
                            <li>
                              <strong className="text-m3-onSurface">Kunci Terpisah di Bawah:</strong> boleh menulis semua soal dulu lalu buat bagian <code className="font-mono bg-m3-surfaceLow px-1 rounded">Kunci Jawaban:</code> (atau <code className="font-mono bg-m3-surfaceLow px-1 rounded">مفتاح الإجابة</code>) berisi <code className="font-mono bg-m3-surfaceLow px-1 rounded">1. C</code>, <code className="font-mono bg-m3-surfaceLow px-1 rounded">2. Benar</code>, dst.
                            </li>
                          </ul>
                        </div>
                      );
                    })()}

                    {/* Input File Upload */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-m3-onSurfaceVariant block">
                        Opsi 1: Unggah File .txt dari Notepad
                      </label>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept=".txt"
                        onChange={handleImportFileChange}
                        className="w-full p-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-m3-secondary file:text-white"
                      />
                    </div>

                    {/* Input Textarea Copas */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-m3-onSurfaceVariant">
                          Opsi 2: Atau Langsung Tempel (Copas) Teks Soal di Bawah Ini:
                        </label>
                        {importTextContent && (
                          <button
                            type="button"
                            onClick={() => setImportTextContent("")}
                            className="text-[11px] font-semibold text-m3-error hover:underline cursor-pointer"
                          >
                            Hapus Teks
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={6}
                        value={importTextContent}
                        onChange={(e) => setImportTextContent(e.target.value)}
                        placeholder="Contoh:&#10;1. Siapakah nabi terakhir...?&#10;A. Nabi Musa&#10;B. Nabi Isa&#10;C. Nabi Muhammad&#10;Kunci: C"
                        className="w-full p-3 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-mono text-m3-onSurface outline-none leading-relaxed placeholder:font-sans placeholder:text-m3-onSurfaceVariant"
                      />
                      {importTextContent.trim() && (
                        <div className="text-[11px] text-m3-secondary font-semibold flex items-center justify-between tabular-nums">
                          <span>
                            {importTextContent.trim().split("\n").length} baris teks siap diproses
                          </span>
                          <span className="text-[11px] text-m3-onSurfaceVariant font-normal">
                            Sistem akan menempatkan nomor soal, opsi, dan kunci jawaban secara otomatis.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : createMode === "bank" ? (
                  <div className="space-y-3 p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline">
                    <div>
                      <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                        Pilih Kitab / Modul Rujukan <span className="text-m3-error">*</span>
                      </label>
                      <select
                        value={selectedBook}
                        onChange={handleBookChange}
                        className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                      >
                        <option value="">-- Pilih Buku / Kitab --</option>
                        <optgroup label="Kitab Muqorror MTI & SMA (16 Kitab Siap Pakai)">
                          {MUQORROR_CATALOG.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.title} (hlm. {asset.minPage}–{asset.maxPage})
                            </option>
                          ))}
                        </optgroup>
                        {books.some((b) => isDaurohSubject(b.subject)) && (
                          <optgroup label="Materi Pelajaran Dauroh (Bebas Jadwal)">
                            {books
                              .filter((b) => isDaurohSubject(b.subject))
                              .map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.title} ({b.subject})
                                </option>
                              ))}
                          </optgroup>
                        )}
                        <optgroup label="Materi Pelajaran Sekolah / Ma'had">
                          {books
                            .filter((b) => !isDaurohSubject(b.subject))
                            .map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.title} ({b.subject})
                              </option>
                            ))}
                        </optgroup>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                          Halaman Awal
                        </label>
                        <input
                          type="number"
                          value={genStartPage}
                          onChange={(e) => setGenStartPage(e.target.value)}
                          placeholder="Contoh: 5"
                          className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                          Halaman Akhir
                        </label>
                        <input
                          type="number"
                          value={genEndPage}
                          onChange={(e) => setGenEndPage(e.target.value)}
                          placeholder="Contoh: 15"
                          className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                        />
                      </div>
                    </div>

                    {isMuqorrorBookId(selectedBook) && (() => {
                      const activeAsset = getMuqorrorById(selectedBook);
                      if (!activeAsset) return null;
                      return (
                        <div className="pt-2 border-t border-m3-outline/60 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-m3-onSurfaceVariant">
                            <span className="font-semibold text-m3-onSurface">Klik Cepat Bab / Rentang Halaman:</span>
                            <button
                              type="button"
                              onClick={() => {
                                setGenStartPage(String(activeAsset.minPage));
                                setGenEndPage(String(activeAsset.maxPage));
                              }}
                              className="text-m3-primary font-semibold hover:underline cursor-pointer tabular-nums"
                            >
                              Seluruh Kitab ({activeAsset.minPage}–{activeAsset.maxPage})
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeAsset.quickSections.map((sec) => {
                              const isActiveSec =
                                genStartPage === String(sec.startPage) &&
                                genEndPage === String(sec.endPage);
                              return (
                                <button
                                  key={`${activeAsset.id}-${sec.label}`}
                                  type="button"
                                  onClick={() => {
                                    setGenStartPage(String(sec.startPage));
                                    setGenEndPage(String(sec.endPage));
                                    setGenTemaPembahasan(sec.label);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer text-left tabular-nums ${
                                    isActiveSec
                                      ? "bg-mti-navy text-white border-mti-navy"
                                      : "bg-m3-surface text-m3-onSurface border-m3-outline hover:bg-m3-primaryContainer"
                                  }`}
                                >
                                  {sec.label} ({sec.startPage}–{sec.endPage})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                        Unggah File Rangkuman Materi (.txt)
                      </label>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept=".txt"
                        onChange={handleImportFileChange}
                        className="w-full p-2 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                      />
                    </div>

                    {/* Smart Detection Banner */}
                    {importTextContent.trim() && detectIfExamText(importTextContent) && (
                      <div className="p-3 bg-m3-tertiaryContainer border border-m3-outline rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-0.5">
                          <span className="font-bold text-m3-onTertiaryContainer flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            Teks ini terdeteksi sebagai naskah soal jadi.
                          </span>
                          <p className="text-[11px] text-m3-onTertiaryContainer">
                            Jika Anda ingin soal ini langsung dimasukkan tanpa diubah/diacak oleh AI, gunakan tombol Impor Langsung.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleProcessDirectImport}
                          className="px-3.5 py-1.5 bg-mti-navy text-white rounded-lg font-semibold text-xs shrink-0 cursor-pointer transition"
                        >
                          Impor Langsung
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Target Kelas & Mapel */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                      Target Kelas <span className="text-m3-error">*</span>
                    </label>
                    <select
                      value={genAngkatan}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGenAngkatan(val);
                        const cat = getCategoryFromClassName(val);
                        const subs = getSubjectListForCategory(cat);
                        if (!subs.includes(genSubject)) {
                          setGenSubject(subs[0] || MATA_PELAJARAN[0]);
                        }
                      }}
                      className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                    >
                      {KELAS_ANGKATAN.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                      Mata Pelajaran <span className="text-m3-error">*</span>
                    </label>
                    <select
                      value={genSubject}
                      onChange={(e) => {
                        const newSub = e.target.value;
                        setGenSubject(newSub);
                        if (createMode === "bank" && (!selectedBook || isMuqorrorBookId(selectedBook))) {
                          const matched = findMuqorrorForSubject(newSub);
                          if (matched) {
                            setSelectedBook(matched.id);
                            setGenStartPage(String(matched.minPage));
                            setGenEndPage(String(matched.maxPage));
                          }
                        }
                      }}
                      className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                    >
                      {getSubjectListForCategory(getCategoryFromClassName(genAngkatan)).map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Tema Pembahasan */}
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Tema / Judul Tugas (Opsional)
                  </label>
                  <input
                    type="text"
                    value={genTemaPembahasan}
                    onChange={(e) => setGenTemaPembahasan(e.target.value)}
                    placeholder="Contoh: Bab 3 - Kaidah Isim Isyarah"
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>

                {/* Pernyataan / Acknowledgement Sebelum Mengerjakan */}
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Pernyataan / Acknowledgement Sebelum Mengerjakan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={genAcknowledgementText}
                    onChange={(e) => setGenAcknowledgementText(e.target.value)}
                    placeholder="Contoh: Saya berjanji mengerjakan ujian ini dengan jujur, mandiri, dan tidak membuka catatan."
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  />
                  <p className="text-[11px] text-m3-onSurfaceVariant mt-1">
                    Jika diisi, siswa wajib mencentang persetujuan ini sebelum soal ujian terbuka.
                  </p>
                </div>

                {/* Bahasa & Kategori (Serta Model / Jumlah jika bukan impor) */}
                <div className={`grid grid-cols-1 sm:grid-cols-2 ${createMode === "import_text" ? "lg:grid-cols-2" : "lg:grid-cols-4"} gap-3`}>
                  <div>
                    <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                      Bahasa Soal
                    </label>
                    <select
                      value={genLanguage}
                      onChange={(e) => setGenLanguage(e.target.value as "id" | "ar")}
                      className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                    >
                      <option value="id">Bahasa Indonesia</option>
                      <option value="ar">Bahasa Arab (العربية)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                      Kategori
                    </label>
                    <select
                      value={quizCategory}
                      onChange={(e) => setQuizCategory(e.target.value as any)}
                      className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                    >
                      <option value="Tugas Akhir Pekan">Tugas Akhir Pekan (TAP)</option>
                      <option value="Ujian">Ujian Resmi</option>
                    </select>
                  </div>

                  {createMode !== "import_text" && (
                    <>
                      <div>
                        <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                          Model / Tipe Soal
                        </label>
                        <select
                          value={quizType}
                          onChange={(e) => setQuizType(e.target.value as any)}
                          className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-[13px] sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                        >
                          <option value="mc">Pilihan Ganda (3 Opsi: A, B, C)</option>
                          <option value="tf">Benar / Salah</option>
                          <option value="short">Jawaban Singkat (Dikoreksi Ustadz)</option>
                          <option value="mix">Campuran / Mix (A-B-C + B/S + Singkat)</option>
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-m3-onSurfaceVariant">
                            Jumlah Soal
                          </label>
                          {isCustomNumQuestions && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsCustomNumQuestions(false);
                                setGenNumQuestions("10");
                              }}
                              className="text-[11px] text-m3-primary font-semibold hover:underline cursor-pointer"
                            >
                              Pilihan Cepat
                            </button>
                          )}
                        </div>
                        {isCustomNumQuestions ? (
                          <div className="relative">
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={genNumQuestions}
                              onChange={(e) => setGenNumQuestions(e.target.value)}
                              placeholder="Ketik jumlah (1-50)"
                              className="w-full p-2.5 bg-m3-surfaceLow border border-m3-primary rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none"
                            />
                            <span className="absolute right-3 top-2.5 text-[11px] font-semibold text-m3-onSurfaceVariant">Butir</span>
                          </div>
                        ) : (
                          <select
                            value={["10", "15", "20", "25", "30"].includes(genNumQuestions) ? genNumQuestions : "custom"}
                            onChange={(e) => {
                              if (e.target.value === "custom") {
                                setIsCustomNumQuestions(true);
                              } else {
                                setGenNumQuestions(e.target.value);
                              }
                            }}
                            className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                          >
                            <option value="10">10 Soal</option>
                            <option value="15">15 Soal</option>
                            <option value="20">20 Soal</option>
                            <option value="25">25 Soal</option>
                            <option value="30">30 Soal</option>
                            <option value="custom">Custom (Ketik Sendiri...)</option>
                          </select>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Live AI Generation Progress Indicator */}
                {loadingGen && genProgress && (
                  <div className="p-4 rounded-2xl bg-m3-primaryContainer/40 border border-m3-outline space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-m3-onSurface">
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-m3-primary" />
                        {genProgress.message}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer text-[11px] font-semibold tabular-nums">
                        {genProgress.current} / {genProgress.total} Soal
                      </span>
                    </div>
                    <div className="w-full bg-m3-surfaceLow h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-mti-navy h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.max(6, Math.round((genProgress.current / genProgress.total) * 100))}%`
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-m3-onSurfaceVariant">
                      Diproses dalam paket paralel agar cepat dan bebas dari kendala timeout.
                    </p>
                  </div>
                )}

              {/* Actions */}
                <div className="pt-4 border-t border-m3-outline flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={startManualMode}
                    className="w-full sm:w-auto px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileEdit className="w-4 h-4" />
                    <span>Susun Soal Kosong Manual</span>
                  </button>

                  {createMode === "import_text" ? (
                    <button
                      type="button"
                      onClick={handleProcessDirectImport}
                      className="w-full sm:w-auto px-6 py-2.5 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Download className="w-4 h-4" />
                      <span>Masukkan Soal ke Lembar Ujian (Tanpa AI)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={loadingGen}
                      onClick={handleGenerateAI}
                      className="w-full sm:w-auto px-6 py-2.5 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition"
                    >
                      {loadingGen ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>AI Sedang Meracik Soal...</span>
                        </>
                      ) : (
                        <>
                          <PenTool className="w-4 h-4" />
                          <span>Generate Soal dengan AI</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

              </div>
            </div>
          ) : (
            /* Review & Edit Generated Questions Mode */
            <div className="bg-m3-surface rounded-2xl p-5 sm:p-7 border border-m3-outline shadow-m3-1 max-w-4xl mx-auto space-y-6">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-m3-outline">
                <div>
                  <h3 className="font-bold text-m3-onSurface text-base sm:text-lg tabular-nums">
                    Tinjau & Terbitkan Kuis ({generatedQuestions.length} Butir Soal)
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Target: <strong className="text-m3-onSurface">{genAngkatan}</strong> &bull; {genSubject} ({quizCategory})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setReviewMode(false)}
                    className="px-3.5 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Kembali
                  </button>

                  <button
                    disabled={isSavingQuiz}
                    onClick={handleSaveAndPublishQuiz}
                    className="px-5 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSavingQuiz ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>Terbitkan ke Kelas</span>
                  </button>
                </div>
              </div>

              {/* Questions List (4 per halaman + huruf Arab besar) */}
              {(() => {
                const totalReviewPages = Math.max(1, Math.ceil(generatedQuestions.length / REVIEW_PAGE_SIZE));
                const safeReviewPage = Math.min(reviewPage, totalReviewPages - 1);
                const visibleReviewQuestions = reviewShowAll
                  ? generatedQuestions.map((q, idx) => ({ q, idx }))
                  : generatedQuestions
                      .slice(
                        safeReviewPage * REVIEW_PAGE_SIZE,
                        (safeReviewPage + 1) * REVIEW_PAGE_SIZE
                      )
                      .map((q, localIdx) => ({
                        q,
                        idx: safeReviewPage * REVIEW_PAGE_SIZE + localIdx,
                      }));

                return (
                  <div className="space-y-4">
                    <QuestionPaginationBar
                      totalCount={generatedQuestions.length}
                      currentPage={safeReviewPage}
                      onPageChange={setReviewPage}
                      showAll={reviewShowAll}
                      onToggleShowAll={() => setReviewShowAll((prev) => !prev)}
                      arabicFontScale={arabicFontScale}
                      onChangeFontScale={setArabicFontScale}
                      variant="top"
                    />

                    {visibleReviewQuestions.map(({ q, idx }) => {
                      const itemType = getQuestionItemType(q, quizType);
                      const opts =
                        itemType === "pilgan"
                          ? Array.isArray(q.options) && q.options.length > 0
                            ? q.options
                            : ["", "", ""]
                          : [];
                      const qText = q.question || q.text || "";
                      const isQArabic = genLanguage === "ar" || hasArabicChars(qText);
                      return (
                        <div
                          key={idx}
                          className="p-4 sm:p-5 bg-m3-surfaceLow rounded-2xl border border-m3-outline space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="w-6 h-6 rounded-full bg-mti-navy text-white font-semibold tabular-nums text-xs flex items-center justify-center">
                                {idx + 1}
                              </span>
                              {/* Selector Tipe Butir Soal */}
                              <select
                                value={itemType}
                                onChange={(e) => {
                                  const nextType = e.target.value as "pilgan" | "bs" | "isian";
                                  const updated = [...generatedQuestions];
                                  if (nextType === "pilgan") {
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: "mc",
                                      options:
                                        Array.isArray(updated[idx].options) && updated[idx].options.length >= 3
                                          ? updated[idx].options.slice(0, 3)
                                          : ["Pilihan A", "Pilihan B", "Pilihan C"],
                                      answer: "A",
                                    };
                                  } else if (nextType === "bs") {
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: "tf",
                                      options: undefined,
                                      answer: true,
                                    };
                                  } else {
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: "short",
                                      options: undefined,
                                      answer:
                                        typeof updated[idx].answer === "string" &&
                                        !["A", "B", "C", "D"].includes(updated[idx].answer)
                                          ? updated[idx].answer
                                          : "",
                                    };
                                  }
                                  setGeneratedQuestions(updated);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-base sm:text-[11px] font-semibold border border-m3-outline outline-none cursor-pointer ${
                                  itemType === "isian"
                                    ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                    : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                }`}
                              >
                                <option value="pilgan">Pilihan Ganda (A, B, C)</option>
                                <option value="bs">Benar / Salah</option>
                                <option value="isian">Jawaban Singkat (Dikoreksi Ustadz)</option>
                              </select>
                            </div>

                            <button
                              onClick={() => {
                                setGeneratedQuestions(generatedQuestions.filter((_, i) => i !== idx));
                              }}
                              className="text-m3-onSurfaceVariant hover:text-m3-error cursor-pointer p-1"
                              title="Hapus Butir Soal"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Question Text */}
                          <div>
                            <textarea
                              rows={isQArabic ? 3 : 2}
                              dir={isQArabic ? "rtl" : "ltr"}
                              value={qText}
                              onChange={(e) => {
                                const updated = [...generatedQuestions];
                                updated[idx].question = e.target.value;
                                updated[idx].text = e.target.value;
                                setGeneratedQuestions(updated);
                              }}
                              placeholder={`Tuliskan pertanyaan nomor ${idx + 1}...`}
                              className={`w-full p-3 bg-m3-surface border border-m3-outline rounded-xl font-medium text-m3-onSurface outline-none focus:border-m3-primary ${
                                isQArabic
                                  ? ARABIC_TEXTAREA_SCALE[arabicFontScale]
                                  : "text-base sm:text-sm leading-relaxed"
                              }`}
                            />
                          </div>

                          {/* Options for MC (Default 3 Options A, B, C) */}
                          {itemType === "pilgan" ? (
                            <div className="space-y-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">
                                  Pilihan Jawaban ({opts.length} Opsi) &amp; Kunci:
                                </span>
                                <div className="flex items-center gap-2">
                                  {opts.length > 3 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...generatedQuestions];
                                        updated[idx].options = opts.slice(0, 3);
                                        if (updated[idx].answer === "D") updated[idx].answer = "A";
                                        setGeneratedQuestions(updated);
                                      }}
                                      className="text-[11px] font-semibold text-m3-tertiary hover:underline cursor-pointer"
                                    >
                                      Jadikan 3 Opsi (A-B-C)
                                    </button>
                                  )}
                                  {opts.length < 4 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...generatedQuestions];
                                        updated[idx].options = [...opts, ""];
                                        setGeneratedQuestions(updated);
                                      }}
                                      className="text-[11px] font-semibold text-m3-primary hover:underline cursor-pointer"
                                    >
                                      + Opsi D
                                    </button>
                                  )}
                                </div>
                              </div>
                              {opts.map((optVal: string, optIdx: number) => {
                                const letter = String.fromCharCode(65 + optIdx);
                                const isOptArabic = genLanguage === "ar" || hasArabicChars(optVal);
                                return (
                                  <div key={letter} className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...generatedQuestions];
                                        updated[idx].answer = letter;
                                        setGeneratedQuestions(updated);
                                      }}
                                      className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer shrink-0 ${
                                        String(q.answer || "A").toUpperCase() === letter
                                          ? "bg-m3-secondary text-white"
                                          : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-secondaryContainer"
                                      }`}
                                      title="Set sebagai kunci jawaban"
                                    >
                                      {letter}
                                    </button>
                                    <input
                                      type="text"
                                      dir={isOptArabic ? "rtl" : "ltr"}
                                      value={optVal || ""}
                                      onChange={(e) => {
                                        const updated = [...generatedQuestions];
                                        if (!Array.isArray(updated[idx].options)) updated[idx].options = [...opts];
                                        updated[idx].options[optIdx] = e.target.value;
                                        setGeneratedQuestions(updated);
                                      }}
                                      placeholder={`Pilihan ${letter}`}
                                      className={`w-full px-3 bg-m3-surface border border-m3-outline rounded-xl font-medium text-m3-onSurface outline-none focus:border-m3-primary ${
                                        isOptArabic
                                          ? ARABIC_INPUT_SCALE[arabicFontScale]
                                          : "py-2 text-base sm:text-sm"
                                      }`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          ) : itemType === "bs" ? (
                            /* True / False Selection */
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Kunci Jawaban:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...generatedQuestions];
                                  updated[idx].answer = true;
                                  setGeneratedQuestions(updated);
                                }}
                                className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition ${
                                  q.answer === true || q.answer === "Benar"
                                    ? "bg-m3-secondary text-white"
                                    : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline"
                                }`}
                              >
                                Benar (True)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...generatedQuestions];
                                  updated[idx].answer = false;
                                  setGeneratedQuestions(updated);
                                }}
                                className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition ${
                                  q.answer === false || q.answer === "Salah"
                                    ? "bg-m3-error text-white"
                                    : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline"
                                }`}
                              >
                                Salah (False)
                              </button>
                            </div>
                          ) : (
                            /* Jawaban Singkat / Isian (Dikoreksi Ustadz) */
                            (() => {
                              const shortVal = typeof q.answer === "string" ? q.answer : q.expectedAnswer || "";
                              const isShortArabic = genLanguage === "ar" || hasArabicChars(shortVal);
                              return (
                                <div className="space-y-1.5 text-xs bg-m3-tertiaryContainer/40 p-3 rounded-xl border border-m3-outline">
                                  <label className="block text-[11px] font-semibold text-m3-onTertiaryContainer">
                                    Pedoman / Kunci Jawaban Singkat (Untuk Pegangan Koreksi Ustadz):
                                  </label>
                                  <input
                                    type="text"
                                    dir={isShortArabic ? "rtl" : "ltr"}
                                    value={shortVal}
                                    onChange={(e) => {
                                      const updated = [...generatedQuestions];
                                      updated[idx].answer = e.target.value;
                                      updated[idx].expectedAnswer = e.target.value;
                                      setGeneratedQuestions(updated);
                                    }}
                                    placeholder="Ketik pedoman jawaban singkat yang diharapkan (tidak ditampilkan ke santri saat ujian)..."
                                    className={`w-full px-3 bg-m3-surface border border-m3-outline rounded-xl font-medium text-m3-onSurface outline-none focus:border-m3-primary ${
                                      isShortArabic
                                        ? ARABIC_INPUT_SCALE[arabicFontScale]
                                        : "py-2 text-base sm:text-sm"
                                    }`}
                                  />
                                </div>
                              );
                            })()
                          )}
                        </div>
                      );
                    })}

                    {!reviewShowAll && totalReviewPages > 1 && (
                      <QuestionPaginationBar
                        totalCount={generatedQuestions.length}
                        currentPage={safeReviewPage}
                        onPageChange={setReviewPage}
                        showAll={reviewShowAll}
                        variant="bottom"
                      />
                    )}
                  </div>
                );
              })()}

              {/* Add New Blank Question (Support Multi-Model / Mixed Session) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextList = [
                      ...generatedQuestions,
                      { type: "mc", question: "", options: ["", "", ""], answer: "A" },
                    ];
                    setGeneratedQuestions(nextList);
                    setReviewPage(Math.floor((nextList.length - 1) / REVIEW_PAGE_SIZE));
                  }}
                  className="py-2.5 px-3 bg-m3-primaryContainer/50 hover:bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl text-xs font-semibold border border-dashed border-m3-outline flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Soal Pilgan (A, B, C)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextList = [
                      ...generatedQuestions,
                      { type: "tf", question: "", answer: true },
                    ];
                    setGeneratedQuestions(nextList);
                    setReviewPage(Math.floor((nextList.length - 1) / REVIEW_PAGE_SIZE));
                  }}
                  className="py-2.5 px-3 bg-m3-secondaryContainer/50 hover:bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl text-xs font-semibold border border-dashed border-m3-outline flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Soal Benar / Salah</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextList = [
                      ...generatedQuestions,
                      { type: "short", question: "", answer: "" },
                    ];
                    setGeneratedQuestions(nextList);
                    setReviewPage(Math.floor((nextList.length - 1) / REVIEW_PAGE_SIZE));
                  }}
                  className="py-2.5 px-3 bg-m3-tertiaryContainer/50 hover:bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-xl text-xs font-semibold border border-dashed border-m3-outline flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Soal Jawaban Singkat</span>
                </button>
              </div>

            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 7. TAB 4: SILABUS MAPEL & CAPAIAN KURIKULUM                       */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "silabus" && (
        <GuruSyllabusTab
          syllabi={syllabi}
          myJournals={journals}
          user={user}
          myTaughtCombinations={myTaughtCombinations}
          onOpenJournalForMeeting={handleOpenJournalForMeeting}
        />
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: FORM CATAT / EDIT JURNAL KBM                                 */}
      {/* ===================================================================== */}
      {isFormModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="akademik-journal-form-title"
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-lg w-full shadow-m3-3 border border-m3-outline max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-m3-outline shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <PenTool className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="akademik-journal-form-title" className="font-bold text-m3-onSurface text-base">
                    {formData.id ? "Edit Jurnal KBM" : "Catat Jurnal Pembelajaran (KBM)"}
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant">
                    Dokumentasikan capaian materi & kehadiran siswa
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup form jurnal"
                onClick={() => setIsFormModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveJournal}
              className="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 overflow-y-auto flex-1 space-y-3.5 text-xs"
            >
              {(() => {
                const exemptEv = getJournalExemptEvent(
                  formData.date || getWIBDateString(),
                  formData.category,
                  formData.className
                );
                if (!exemptEv) return null;
                return (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <p className="font-bold">
                        Agenda {getKaldikExemptLabel(exemptEv)}: {exemptEv.title}
                      </p>
                      <p className="text-[11px] opacity-90">
                        Pengisian jurnal untuk jenjang {exemptEv.targetLevel || formData.category} pada tanggal ini ditiadakan (kecuali input manual oleh Admin).
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Quick-Pick Chips: Jadwal & Mapel yang Diampu Antum */}
              {myTaughtCombinations.length > 0 && (
                <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-m3-onSurface flex items-center gap-1.5">
                      <CalendarCheck className="w-3.5 h-3.5 text-m3-primary" />
                      Pilih Cepat Jadwal yang Diampu:
                    </span>
                    <span className="text-[11px] text-m3-onPrimaryContainer font-semibold tabular-nums bg-m3-primaryContainer px-2 py-0.5 rounded-full">
                      {myTaughtCombinations.length} Jadwal
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {myTaughtCombinations.map((combo, idx) => {
                      const isSelected =
                        formData.className === combo.className &&
                        formData.subject.toLowerCase() === combo.subject.toLowerCase();
                      return (
                        <button
                          key={`${combo.className}-${combo.subject}-${idx}`}
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              category: combo.category,
                              className: combo.className,
                              classId: combo.classId,
                              subject: combo.subject,
                            }));
                          }}
                          className={`text-xs px-2.5 py-1.5 rounded-xl font-semibold transition flex items-center gap-1.5 border cursor-pointer ${
                            isSelected
                              ? "bg-mti-navy text-white border-mti-navy shadow-m3-1"
                              : "bg-m3-surface text-m3-onSurface border-m3-outline hover:bg-m3-surfaceContainer"
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                          <span className="font-bold">{combo.subject}</span>
                          <span
                            className={`text-[11px] px-1.5 py-0.5 rounded-md font-medium shrink-0 ${
                              isSelected
                                ? "bg-white/20 text-white"
                                : "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                            }`}
                          >
                            {combo.className}
                          </span>
                          {combo.days.length > 0 && (
                            <span
                              className={`text-[10px] font-medium shrink-0 ${
                                isSelected ? "text-white/80" : "text-m3-onSurfaceVariant"
                              }`}
                            >
                              ({combo.days.join(", ")})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tanggal & Jenjang */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Tanggal Pembelajaran <span className="text-m3-error">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Jenjang Sekolah <span className="text-m3-error">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      const cat = e.target.value as SchoolCategory;
                      const classes = getClassesForCategory(cat);
                      const subs = getSubjectListForCategory(cat);
                      const taughtInCat = myTaughtCombinations.find((c) => c.category === cat);
                      const targetClass = taughtInCat ? taughtInCat.className : (classes[0] || "SMA Kelas 1");
                      const targetSub = taughtInCat ? taughtInCat.subject : (subs[0] || MATA_PELAJARAN[0]);
                      setFormData({
                        ...formData,
                        category: cat,
                        className: targetClass,
                        classId: getClassId(targetClass),
                        subject: targetSub,
                        syllabusId: "",
                        meetingNo: undefined,
                      });
                    }}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                  >
                    {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Kelas & Mapel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Kelas / Angkatan <span className="text-m3-error">*</span>
                  </label>
                  <select
                    value={formData.className}
                    onChange={(e) => {
                      const cls = e.target.value;
                      const taughtForCls = myTaughtCombinations.find(
                        (c) => normalizeClassName(c.className) === normalizeClassName(cls)
                      );
                      setFormData({
                        ...formData,
                        className: cls,
                        classId: getClassId(cls),
                        subject: taughtForCls ? taughtForCls.subject : formData.subject,
                        syllabusId: "",
                        meetingNo: undefined,
                      });
                    }}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                  >
                    {taughtClassesForCategory.length > 0 && (
                      <optgroup label="Kelas yang Diampu Antum">
                        {taughtClassesForCategory.map((cls) => (
                          <option key={`taught-cls-${cls}`} value={cls}>
                            {cls} (Diampu)
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label={taughtClassesForCategory.length > 0 ? "Seluruh Kelas Lainnya" : "Pilihan Kelas"}>
                      {otherClassesForCategory.map((cls) => (
                        <option key={`other-cls-${cls}`} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Mata Pelajaran <span className="text-m3-error">*</span>
                  </label>
                  <select
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        subject: e.target.value,
                        syllabusId: "",
                        meetingNo: undefined,
                      })
                    }
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer"
                  >
                    {formData.subject &&
                      !taughtSubjectsForCurrentClass.includes(formData.subject) &&
                      !otherTaughtSubjectsInCategory.includes(formData.subject) &&
                      !remainingCurriculumSubjects.includes(formData.subject) && (
                        <option value={formData.subject}>{formData.subject}</option>
                    )}

                    {taughtSubjectsForCurrentClass.length > 0 && (
                      <optgroup label="Mapel yang Diampu di Kelas Ini">
                        {taughtSubjectsForCurrentClass.map((sub) => (
                          <option key={`taught-cur-${sub}`} value={sub}>
                            {sub} (Diampu)
                          </option>
                        ))}
                      </optgroup>
                    )}

                    {otherTaughtSubjectsInCategory.length > 0 && (
                      <optgroup label="Mapel Lain yang Antum Ampu">
                        {otherTaughtSubjectsInCategory.map((sub) => (
                          <option key={`taught-oth-${sub}`} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </optgroup>
                    )}

                    <optgroup
                      label={
                        taughtSubjectsForCurrentClass.length > 0 || otherTaughtSubjectsInCategory.length > 0
                          ? "Seluruh Mapel Lainnya (Guru Pengganti)"
                          : "Pilihan Mata Pelajaran"
                      }
                    >
                      {remainingCurriculumSubjects.map((sub) => (
                        <option key={`cur-${sub}`} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              {/* Syllabus Quick Picker & Kitab Selector */}
              {syllabiForCurrentClass.length > 0 && (
                <div className="p-3 bg-m3-primaryContainer/40 rounded-xl border border-m3-outline space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-m3-onSurface font-bold text-xs">
                      <BookOpen className="w-3.5 h-3.5 text-m3-primary" />
                      <span>Integrasi Silabus & Kitab Rujukan</span>
                    </div>
                    {currentActiveSyllabus ? (
                      <span className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
                        {currentActiveSyllabus.topics.length} Pertemuan Terstruktur
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurfaceVariant">
                        Opsional / Mandiri
                      </span>
                    )}
                  </div>

                  {/* Dropdown 1: Pilih Silabus / Kitab Rujukan */}
                  <div>
                    <label className="text-[11px] font-semibold text-m3-onSurfaceVariant block mb-1">
                      Pilih Silabus / Kitab Rujukan:
                    </label>
                    <select
                      value={currentActiveSyllabus ? currentActiveSyllabus.id : "none"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "none") {
                          setFormData((prev) => ({
                            ...prev,
                            syllabusId: "none",
                            meetingNo: undefined,
                          }));
                        } else {
                          setFormData((prev) => ({
                            ...prev,
                            syllabusId: val,
                            meetingNo: undefined,
                          }));
                        }
                      }}
                      className="w-full p-2 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                    >
                      <option value="none">-- Tanpa Silabus (Materi Bebas / Mapel Umum) --</option>
                      {autoMatchedSyllabus && (
                        <optgroup label="Silabus Sesuai Mata Pelajaran">
                          <option value={autoMatchedSyllabus.id}>
                            {autoMatchedSyllabus.kitabRujukan || autoMatchedSyllabus.subject}
                          </option>
                        </optgroup>
                      )}
                      <optgroup
                        label={
                          autoMatchedSyllabus
                            ? "Silabus Kitab Lain di Kelas Ini"
                            : "Daftar Silabus Kitab di Kelas Ini"
                        }
                      >
                        {syllabiForCurrentClass
                          .filter((s) => !autoMatchedSyllabus || s.id !== autoMatchedSyllabus.id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.kitabRujukan || s.subject}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Dropdown 2: Ambil Topik dari Silabus */}
                  {currentActiveSyllabus && (
                    <div>
                      <label className="text-[11px] font-semibold text-m3-onSurfaceVariant block mb-1">
                        Ambil Topik Pertemuan dari Silabus (Klik untuk Isi Otomatis):
                      </label>
                      <select
                        value={formData.meetingNo || ""}
                        onChange={(e) => {
                          const mNo = Number(e.target.value);
                          if (!mNo) {
                            setFormData((prev) => ({ ...prev, meetingNo: undefined }));
                            return;
                          }
                          const selectedTop = currentActiveSyllabus.topics.find((t) => t.meetingNo === mNo);
                          if (selectedTop) {
                            setFormData((prev) => ({
                              ...prev,
                              chapter: `Pertemuan ${selectedTop.meetingNo}: ${selectedTop.title}`,
                              pageOrAyah: selectedTop.referencePage || prev.pageOrAyah,
                              notes:
                                prev.notes ||
                                selectedTop.description ||
                                selectedTop.subTopics?.join(", ") ||
                                "",
                              syllabusId: currentActiveSyllabus.id,
                              meetingNo: selectedTop.meetingNo,
                            }));
                          }
                        }}
                        className="w-full p-2 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                      >
                        <option value="">-- Pilih Topik Pertemuan dari Silabus --</option>
                        {currentActiveSyllabus.topics.map((t) => (
                          <option key={t.meetingNo} value={t.meetingNo}>
                            Pertemuan {t.meetingNo}: {t.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {(formData.category === "MTI" ||
                formData.category === "SMA" ||
                formData.category === "Marwah" ||
                Boolean(findMuqorrorForSubject(formData.subject))) && (
                <MuqorrorJournalShortcut
                  subject={formData.subject}
                  category={formData.category}
                  activeSyllabus={currentActiveSyllabus}
                  coveredMeetingNos={coveredActiveSyllabusMeetings}
                  currentMeetingNo={formData.meetingNo}
                  onApplyTopic={(payload) => {
                    setFormData((prev) => ({
                      ...prev,
                      subject: payload.subject || prev.subject,
                      chapter: payload.chapter || payload.topic,
                      pageOrAyah: payload.pageOrAyah || prev.pageOrAyah,
                      notes: payload.notes ? payload.notes : prev.notes,
                      meetingNo: payload.meetingNo ?? prev.meetingNo,
                      syllabusId: payload.syllabusId || prev.syllabusId,
                    }));
                    toast.success("Capaian materi muqorror dimuat ke form jurnal!");
                  }}
                />
              )}

              {/* Materi & Halaman */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Materi / Bab Pembahasan <span className="text-m3-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.chapter}
                    onChange={(e) => setFormData({ ...formData, chapter: e.target.value })}
                    placeholder="Contoh: Bab 2 - Tanda I'rab Isim"
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Halaman / Capaian Ayat
                  </label>
                  <input
                    type="text"
                    value={formData.pageOrAyah}
                    onChange={(e) => setFormData({ ...formData, pageOrAyah: e.target.value })}
                    placeholder="Contoh: Halaman 12-18 / Ayat 1-10"
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>
              </div>

              {/* Siswa Hadir */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Jumlah Siswa Hadir (Opsional)
                </label>
                <input
                  type="number"
                  value={formData.attendanceCount}
                  onChange={(e) => setFormData({ ...formData, attendanceCount: e.target.value })}
                  placeholder="Contoh: 18"
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Absensi Fisik Santri MTI langsung di dalam Form Jurnal */}
              <MtiJournalAttendanceSection
                className={formData.className}
                date={formData.date || getWIBDateString()}
                onRecordsChange={setMtiAttendanceRecords}
                onPresentCountChange={handleMtiPresentCountSync}
              />

              {/* Catatan KBM */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Catatan Tambahan & Evaluasi Sesi
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Contoh: Siswa memahami kaidah dengan baik, pekan depan lanjut latihan soal"
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Rekaman Pembelajaran (Multi-Link / Multi-Sesi) */}
              {(() => {
                const links =
                  Array.isArray(formData.mediaLinks) && formData.mediaLinks.length > 0
                    ? formData.mediaLinks
                    : [{ label: "Sesi Utama", url: formData.mediaUrl || "" }];

                const presetLabels = [
                  "Bagian 1 (Ba'da Maghrib)",
                  "Bagian 2 (Ba'da Isya)",
                  "Bagian 3 (Tanya Jawab)",
                ];

                const handleAddLinkRow = () => {
                  const nextIdx = links.length;
                  const updatedFirst =
                    links.length === 1 && (!links[0].label || links[0].label === "Sesi Utama")
                      ? [{ ...links[0], label: "Bagian 1 (Ba'da Maghrib)" }]
                      : [...links];
                  const defaultLabel = presetLabels[nextIdx] || `Bagian ${nextIdx + 1}`;
                  const nextLinks = [...updatedFirst, { label: defaultLabel, url: "" }];
                  setFormData((prev) => ({
                    ...prev,
                    mediaLinks: nextLinks,
                    mediaUrl: nextLinks[0]?.url || "",
                  }));
                };

                const handleUpdateLinkRow = (idx: number, field: "label" | "url", val: string) => {
                  const nextLinks = links.map((item, i) =>
                    i === idx ? { ...item, [field]: val } : item
                  );
                  setFormData((prev) => ({
                    ...prev,
                    mediaLinks: nextLinks,
                    mediaUrl: nextLinks[0]?.url || "",
                  }));
                };

                const handleRemoveLinkRow = (idx: number) => {
                  if (links.length <= 1) {
                    setFormData((prev) => ({
                      ...prev,
                      mediaLinks: [{ label: "Sesi Utama", url: "" }],
                      mediaUrl: "",
                    }));
                    return;
                  }
                  const nextLinks = links.filter((_, i) => i !== idx);
                  setFormData((prev) => ({
                    ...prev,
                    mediaLinks: nextLinks,
                    mediaUrl: nextLinks[0]?.url || "",
                  }));
                };

                return (
                  <div className="p-3.5 bg-m3-secondaryContainer/30 rounded-xl border border-m3-outline space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-m3-onSurface font-bold text-xs">
                        <Video className="w-4 h-4 text-m3-secondary shrink-0" />
                        <span>Rekaman Pembelajaran Online (Google Drive / YouTube)</span>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                        Mendukung Multi-Sesi (1, 2, atau 3+ Link)
                      </span>
                    </div>

                    <p className="text-[11px] text-m3-onSurfaceVariant leading-snug">
                      Tempelkan tautan rekaman kajian. Jika sesi terpotong adzan/sholat Isya atau jeda jaringan, klik{" "}
                      <strong className="text-m3-secondary">+ Tambah Link Sesi</strong> untuk memasukkan Bagian 2, Bagian 3, dst.
                    </p>

                    <div className="space-y-2.5">
                      {links.map((item, idx) => {
                        const media = getEmbedMediaInfo(item.url);
                        return (
                          <div
                            key={idx}
                            className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                                  {links.length > 1 ? `Sesi ${idx + 1}` : "Tautan Rekaman"}
                                </span>
                                {links.length > 1 && (
                                  <div className="flex items-center gap-1 flex-wrap">
                                    {presetLabels.map((preset) => (
                                      <button
                                        key={preset}
                                        type="button"
                                        onClick={() => handleUpdateLinkRow(idx, "label", preset)}
                                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded transition cursor-pointer ${
                                          item.label === preset
                                            ? "bg-m3-secondary text-white"
                                            : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-surfaceContainer"
                                        }`}
                                      >
                                        {preset}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {(links.length > 1 || item.url) && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLinkRow(idx)}
                                  className="text-[11px] font-semibold text-m3-error hover:opacity-80 px-1.5 py-0.5 rounded transition cursor-pointer flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>{links.length > 1 ? "Hapus Sesi" : "Bersihkan"}</span>
                                </button>
                              )}
                            </div>

                            <div className={`grid grid-cols-1 ${links.length > 1 ? "sm:grid-cols-3" : ""} gap-2`}>
                              {links.length > 1 && (
                                <div>
                                  <label className="text-[11px] font-semibold text-m3-onSurfaceVariant block mb-1">
                                    Label Bagian / Sesi
                                  </label>
                                  <input
                                    type="text"
                                    value={item.label}
                                    onChange={(e) => handleUpdateLinkRow(idx, "label", e.target.value)}
                                    placeholder={`Contoh: Bagian ${idx + 1} (Ba'da Isya)`}
                                    className="w-full p-2 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                                  />
                                </div>
                              )}
                              <div className={links.length > 1 ? "sm:col-span-2" : ""}>
                                {links.length > 1 && (
                                  <label className="text-[11px] font-semibold text-m3-onSurfaceVariant block mb-1">
                                    Tautan Google Drive / YouTube (Sesi {idx + 1})
                                  </label>
                                )}
                                <input
                                  type="url"
                                  value={item.url}
                                  onChange={(e) => handleUpdateLinkRow(idx, "url", e.target.value)}
                                  placeholder="https://drive.google.com/file/d/... atau https://youtube.com/watch?v=..."
                                  className="w-full p-2 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                                />
                              </div>
                            </div>

                            {item.url.trim() !== "" && (
                              media.isValid ? (
                                <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
                                  <div className="flex items-center gap-1.5 text-m3-secondary font-semibold truncate">
                                    {media.type === "youtube" ? (
                                      <Video className="w-3.5 h-3.5 shrink-0" />
                                    ) : (
                                      <Headphones className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                    <span className="truncate">
                                      Terdeteksi:{" "}
                                      {media.type === "youtube"
                                        ? "Video YouTube"
                                        : media.type === "gdrive"
                                        ? "Google Drive"
                                        : "Audio / Link"}
                                    </span>
                                  </div>
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-0.5 text-[11px] font-semibold text-m3-onSecondaryContainer bg-m3-secondaryContainer rounded-md hover:opacity-90 inline-flex items-center gap-1 shrink-0"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>Cek Link</span>
                                  </a>
                                </div>
                              ) : (
                                <p className="text-[11px] text-m3-tertiary font-medium">
                                  Pastikan URL diawali https:// (Google Drive atau YouTube).
                                </p>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleAddLinkRow}
                        className="px-3 py-2 bg-m3-surface hover:bg-m3-secondaryContainer text-m3-secondary hover:text-m3-onSecondaryContainer border border-dashed border-m3-outline rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {links.length === 1
                            ? "Tambah Link Sesi Kedua (Misal: Ba'da Isya / Lanjutan)"
                            : `Tambah Link Sesi Ke-${links.length + 1}`}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 sm:w-52">
                        <span className="text-[11px] font-semibold text-m3-onSurfaceVariant shrink-0">
                          Total Durasi:
                        </span>
                        <input
                          type="text"
                          value={formData.durationStr || ""}
                          onChange={(e) => setFormData({ ...formData, durationStr: e.target.value })}
                          placeholder="Contoh: 2 Sesi (75 Menit)"
                          className="w-full p-1.5 bg-m3-surface border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Kendala & Solusi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Kendala KBM (Jika Ada)
                  </label>
                  <input
                    type="text"
                    value={formData.obstacle}
                    onChange={(e) => setFormData({ ...formData, obstacle: e.target.value })}
                    placeholder="Contoh: Beberapa siswa terlambat"
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Solusi / Tindak Lanjut
                  </label>
                  <input
                    type="text"
                    value={formData.solution}
                    onChange={(e) => setFormData({ ...formData, solution: e.target.value })}
                    placeholder="Contoh: Diberikan teguran & review ringkas"
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>
              </div>

              {/* WhatsApp Auto-Broadcast Toggle */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-m3-secondaryContainer/40 border border-m3-outline cursor-pointer transition hover:bg-m3-secondaryContainer/60">
                  <input
                    type="checkbox"
                    checked={autoBroadcastWA}
                    onChange={(e) => setAutoBroadcastWA(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded accent-m3-secondary cursor-pointer shrink-0"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-m3-onSurface flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5 text-m3-secondary" />
                      <span>Otomatis teruskan laporan jurnal ke Grup WhatsApp Kelas</span>
                    </div>
                    <p className="text-[11px] text-m3-onSurfaceVariant mt-0.5 leading-relaxed">
                      Bot WhatsApp Sahil (+62 815-3526-1109) akan membagikan rekap materi, ayat/halaman, catatan, dan link rekaman ke grup kelas terkait.
                    </p>
                  </div>
                </label>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-3 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingJournal}
                  className="px-5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingJournal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{formData.id ? "Simpan Perubahan" : "Terbitkan Jurnal"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: RINCIAN DETAIL JURNAL KBM                                    */}
      {/* ===================================================================== */}
      {isDetailModalOpen && selectedJournal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="akademik-journal-detail-title"
          className="fixed inset-0 !mt-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full shadow-m3-3 border border-m3-outline max-h-[88vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-m3-outline shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="akademik-journal-detail-title" className="font-bold text-m3-onSurface text-base">
                    Rincian Jurnal KBM
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant tabular-nums flex items-center gap-1.5">
                    <span className="font-semibold text-m3-onSurface">{getWIBDayName(selectedJournal.date)},</span>
                    <span>{formatIndonesianDate(selectedJournal.date)}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian jurnal"
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 overflow-y-auto flex-1 space-y-4">
              <div className="space-y-2.5 text-xs bg-m3-surfaceLow p-4 rounded-xl border border-m3-outline">
                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Mata Pelajaran</span>
                  <span className="font-bold text-m3-onSurface text-sm">
                    {selectedJournal.subject}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Kelas / Jenjang</span>
                  <span className="font-semibold text-m3-onSurface">
                    {selectedJournal.className} ({selectedJournal.category})
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Materi / Bab</span>
                  <span className="font-semibold text-m3-primary">
                    {selectedJournal.chapter || "-"}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Halaman / Ayat</span>
                  <span className="font-semibold text-m3-onSurface">
                    {selectedJournal.pageOrAyah || "-"}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Siswa Hadir</span>
                  <span className="font-semibold tabular-nums text-m3-secondary">
                    {selectedJournal.attendanceCount ? `${selectedJournal.attendanceCount} Siswa` : "-"}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                  <span className="text-m3-onSurfaceVariant font-semibold">Guru Pengampu</span>
                  <span className="font-semibold text-m3-onSurface">
                    {selectedJournal.teacherName}
                  </span>
                </div>

                {selectedJournal.notes && (
                  <div className="pt-1">
                    <span className="text-m3-onSurfaceVariant font-semibold block mb-1">Catatan KBM:</span>
                    <p className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline italic text-m3-onSurface">
                      {selectedJournal.notes}
                    </p>
                  </div>
                )}

                {selectedJournal.obstacle && (
                  <div className="pt-1">
                    <span className="text-m3-onSurfaceVariant font-semibold block mb-1">Kendala & Solusi:</span>
                    <p className="p-2.5 bg-m3-errorContainer text-m3-onErrorContainer rounded-xl border border-m3-outline">
                      Kendala: {selectedJournal.obstacle}
                      {selectedJournal.solution && ` | Solusi: ${selectedJournal.solution}`}
                    </p>
                  </div>
                )}

                {(() => {
                  const normalizedLinks = normalizeMediaLinks(selectedJournal);
                  if (normalizedLinks.length === 0) return null;
                  return (
                    <div className="pt-2 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-m3-onSurfaceVariant font-semibold">
                          Rekaman Pembelajaran ({normalizedLinks.length} Sesi):
                        </span>
                        {selectedJournal.durationStr && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer font-semibold tabular-nums">
                            {selectedJournal.durationStr}
                          </span>
                        )}
                      </div>
                      {normalizedLinks.map((linkItem, idx) => {
                        const media = linkItem.parsed;
                        return (
                          <div
                            key={idx}
                            className="p-3 bg-m3-secondaryContainer/30 rounded-xl border border-m3-outline space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs font-semibold text-m3-onSurface">
                              <span className="flex items-center gap-1.5">
                                {media.type === "youtube" ? (
                                  <Video className="w-4 h-4 text-m3-secondary" />
                                ) : (
                                  <Headphones className="w-4 h-4 text-m3-secondary" />
                                )}
                                <span>
                                  {normalizedLinks.length > 1
                                    ? linkItem.label
                                    : media.type === "youtube"
                                    ? "Video YouTube"
                                    : "Audio / Video Google Drive"}
                                </span>
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const shortUrl = getShortRecordingUrl(
                                      selectedJournal.id,
                                      idx + 1,
                                      normalizedLinks.length,
                                      linkItem.url
                                    );
                                    navigator.clipboard.writeText(shortUrl);
                                    toast.success(`Shortlink (${shortUrl}) berhasil disalin.`, "Shortlink Tersalin");
                                  }}
                                  className="px-2 py-0.5 rounded-md bg-m3-surface border border-m3-outline text-[11px] font-semibold text-m3-secondary hover:bg-m3-secondaryContainer inline-flex items-center gap-1 cursor-pointer transition"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>Salin Shortlink</span>
                                </button>
                                <a
                                  href={linkItem.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-m3-secondary hover:underline inline-flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Buka Tab Baru</span>
                                </a>
                              </div>
                            </div>

                            {media.isValid && (
                              <div className="rounded-lg overflow-hidden border border-m3-outline bg-black">
                                {media.type === "youtube" ? (
                                  <iframe
                                    src={media.embedUrl}
                                    className="w-full h-44 rounded-lg"
                                    title={linkItem.label || "Rekaman Pembelajaran"}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                ) : (
                                  <iframe
                                    src={media.embedUrl}
                                    className="w-full h-36 rounded-lg bg-black"
                                    title={linkItem.label || "Google Drive Rekaman"}
                                    allow="autoplay"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Modal Actions */}
              <div className="flex justify-between items-center pt-2 border-t border-m3-outline">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleBroadcastToClassGroup(selectedJournal)}
                    disabled={broadcastingJournalId === selectedJournal.id}
                    className="px-3.5 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-m3-1 disabled:opacity-50"
                  >
                    {broadcastingJournalId === selectedJournal.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Kirim ke Grup WA</span>
                  </button>

                  <button
                    onClick={() => copyJournalSummary(selectedJournal)}
                    className="px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <CopyMorph copied={copiedId === selectedJournal.id} label="Salin WA" copiedLabel="Tersalin" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsDetailModalOpen(false);
                      handleOpenEditJournal(selectedJournal);
                    }}
                    className="px-4 py-2 bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => setIsDetailModalOpen(false)}
                    className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: DETAIL TUGAS & REKAP NILAI SISWA                              */}
      {/* ===================================================================== */}
      {isAssignmentDetailModalOpen && selectedAssignmentDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="akademik-assignment-detail-title"
          className="fixed inset-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-5 max-h-[90vh] overflow-y-auto">

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="akademik-assignment-detail-title" className="font-bold text-m3-onSurface text-base sm:text-lg">
                    {selectedAssignmentDetail.quizTitle}
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Kelas: <strong className="text-m3-onSurface">{selectedAssignmentDetail.targetClass}</strong> &bull; {selectedAssignmentDetail.temaPembahasan || "Tugas Mandiri"}
                  </p>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-2">
                <button
                  onClick={() => copyAssignmentReminder(selectedAssignmentDetail, selectedAssignmentQuiz)}
                  className="px-3 py-1.5 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                  title="Salin Teks Pengumuman WhatsApp Siap Kirim"
                >
                  <CopyMorph
                    copied={copiedId === selectedAssignmentDetail.id}
                    label="Salin WA"
                    copiedLabel="Tersalin"
                    copiedLabelClassName="text-m3-secondary"
                  />
                </button>

                <select
                  aria-label="Ubah status tugas atau ujian"
                  value={selectedAssignmentDetail.status || "aktif"}
                  onChange={(e) => handleToggleAssignmentStatus(selectedAssignmentDetail.id!, e.target.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border border-m3-outline transition cursor-pointer ${
                    selectedAssignmentDetail.status === "ditutup"
                      ? "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                      : selectedAssignmentDetail.status === "belum_dibuka"
                      ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                      : "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                  }`}
                >
                  <option value="aktif">Dibuka (Aktif)</option>
                  <option value="belum_dibuka">Belum Dibuka (Disiapkan)</option>
                  <option value="ditutup">Ditutup (Selesai)</option>
                </select>

                <button
                  onClick={exportAssignmentAnswersExcel}
                  className="px-3 py-1.5 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                  title="Unduh Excel Rekap Nilai"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel Nilai</span>
                </button>

                <button
                  onClick={handleOpenEditQuestions}
                  className="px-3 py-1.5 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                  title="Edit Soal & Kunci Kuis"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Soal</span>
                </button>

                <button
                  type="button"
                  aria-label="Tutup rincian tugas"
                  onClick={() => setIsAssignmentDetailModalOpen(false)}
                  className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {loadingAssignmentDetail ? (
              <div className="p-12 text-center text-xs text-m3-onSurfaceVariant space-y-2">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-m3-primary" />
                <p>Memuat rekap nilai siswa...</p>
              </div>
            ) : (
              <div className="space-y-4">

                {/* Summary Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                  <div className="p-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-center">
                    <span className="text-[11px] font-semibold text-m3-onSurfaceVariant block">Total Pengumpul</span>
                    <span className="text-xl font-bold text-m3-onSurface">
                      {selectedAssignmentAnswers.length}
                    </span>
                  </div>

                  <div className="p-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-center">
                    <span className="text-[11px] font-semibold text-m3-onSurfaceVariant block">Rata-Rata Nilai</span>
                    <span className="text-xl font-bold text-m3-primary">
                      {selectedAssignmentAnswers.length > 0
                        ? Math.round(
                            selectedAssignmentAnswers.reduce((acc, cur) => acc + (cur.score || 0), 0) /
                              selectedAssignmentAnswers.length
                          )
                        : 0}
                    </span>
                  </div>

                  <div className="p-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-center">
                    <span className="text-[11px] font-semibold text-m3-onSurfaceVariant block">Nilai Tertinggi</span>
                    <span className="text-xl font-bold text-m3-secondary">
                      {selectedAssignmentAnswers.length > 0
                        ? Math.max(...selectedAssignmentAnswers.map((a) => a.score || 0))
                        : 0}
                    </span>
                  </div>

                  <div className="p-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-center">
                    <span className="text-[11px] font-semibold text-m3-onSurfaceVariant block">Jumlah Soal</span>
                    <span className="text-xl font-bold text-m3-primary">
                      {selectedAssignmentQuiz?.questions?.length || 0}
                    </span>
                  </div>
                </div>

                {/* Table of Student Submissions */}
                <div className="border border-m3-outline rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 bg-m3-surfaceLow border-b border-m3-outline font-bold text-xs text-m3-onSurface">
                    Rekap Hasil Pengumpulan Siswa
                  </div>

                  {selectedAssignmentAnswers.length === 0 ? (
                    <div className="p-8 text-center text-xs text-m3-onSurfaceVariant">
                      Belum ada siswa yang menyelesaikan penugasan ini.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold text-xs">
                          <tr>
                            <th className="p-3 w-12 text-center">No</th>
                            <th className="p-3">Nama Siswa</th>
                            <th className="p-3 w-28 text-center">Nilai</th>
                            <th className="p-3 w-36 text-right">Waktu Submit</th>
                            <th className="p-3 w-24 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-m3-outline">
                          {selectedAssignmentAnswers.map((ans, idx) => (
                            <tr key={ans.id || idx} className="hover:bg-m3-surfaceLow">
                              <td className="p-3 font-mono tabular-nums font-semibold text-m3-onSurfaceVariant text-center">{idx + 1}</td>
                              <td className="p-3 font-semibold text-m3-onSurface">
                                <div>
                                  <p>{ans.studentName}</p>
                                  {ans.gradedAt ? (
                                    <span className="text-[11px] font-semibold text-m3-secondary flex items-center gap-1 mt-0.5">
                                      Terkoreksi Ustadz
                                    </span>
                                  ) : (ans as any).needsManualGrading ? (
                                    <span className="text-[11px] font-semibold text-m3-tertiary flex items-center gap-1 mt-0.5">
                                      Perlu Koreksi (Jawaban Singkat)
                                    </span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <span className={`px-2.5 py-1 rounded-xl text-xs font-bold tabular-nums ${
                                  (ans.score || 0) >= 80
                                    ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                    : (ans.score || 0) >= 60
                                    ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                    : "bg-m3-errorContainer text-m3-onErrorContainer"
                                }`}>
                                  {ans.score}
                                </span>
                              </td>
                              <td className="p-3 text-right text-m3-onSurfaceVariant font-mono tabular-nums text-[11px]">
                                {ans.submittedAt ? new Date(ans.submittedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "-"}
                              </td>
                              <td className="p-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentAnswerModal(ans)}
                                  className="px-2.5 py-1 text-xs font-semibold text-m3-onPrimaryContainer bg-m3-primaryContainer hover:opacity-90 rounded-lg transition flex items-center gap-1 mx-auto cursor-pointer"
                                  title="Periksa & Beri Koreksi"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Koreksi</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* Modal Actions */}
            <div className="flex justify-between items-center pt-3 border-t border-m3-outline">
              <button
                onClick={() => handleDeleteAssignment(selectedAssignmentDetail.id!, selectedAssignmentDetail.quizTitle)}
                className="px-3.5 py-2 bg-m3-errorContainer text-m3-onErrorContainer rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Tugas</span>
              </button>

              <button
                onClick={() => setIsAssignmentDetailModalOpen(false)}
                className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KOREKSI & PENILAIAN SISWA */}
      <SubmissionCorrectionModal
        isOpen={!!selectedStudentAnswerModal}
        onClose={() => setSelectedStudentAnswerModal(null)}
        answer={selectedStudentAnswerModal}
        quiz={selectedAssignmentQuiz}
        onSaved={(updated) => {
          setSelectedAssignmentAnswers((prev) =>
            prev.map((a) => (a.id === updated.id ? updated : a))
          );
          setSelectedStudentAnswerModal(updated);
        }}
      />

      {/* ===================================================================== */}
      {/* MODAL 4: EDIT TUGAS, KELAS, MAPEL, TEMA & BUTIR SOAL KUIS             */}
      {/* ===================================================================== */}
      {isEditQuestionsModalOpen && selectedAssignmentDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="akademik-edit-questions-title"
          className="fixed inset-0 z-[260] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-5 max-h-[90vh] overflow-y-auto">

            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="akademik-edit-questions-title" className="font-bold text-m3-onSurface text-base">
                    Edit Penugasan & Soal Kuis
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant">
                    Ubah target kelas, mata pelajaran, tema/judul tugas, serta butir soal & kunci jawaban.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup editor soal"
                onClick={() => setIsEditQuestionsModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Informasi Penugasan (Kelas, Mapel, Judul, Tema) */}
            <div className="bg-m3-surfaceLow p-4 rounded-xl border border-m3-outline space-y-3">
              <div className="flex items-center gap-2 text-m3-onSurface font-semibold text-xs">
                <SlidersHorizontal className="w-4 h-4 text-m3-primary" />
                <span>Pengaturan Penugasan (Kelas, Mapel & Tema)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Edit Target Kelas */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
                    Target Kelas yang Ditugaskan <span className="text-m3-error">*</span>
                  </label>
                  <select
                    value={editAssignmentTargetClass}
                    onChange={(e) => setEditAssignmentTargetClass(e.target.value)}
                    className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none transition"
                  >
                    <option value="Semua Kelas">Semua Kelas</option>
                    <optgroup label="Sekolah Menengah Atas (SMA)">
                      {KELAS_ANGKATAN.filter((k) => k.startsWith("SMA")).map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Ma'had Ta'shil Ilmu (MTI)">
                      {KELAS_ANGKATAN.filter((k) => k.startsWith("MTI")).map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Kuttab Marwah">
                      {KELAS_ANGKATAN.filter((k) => k.startsWith("Marwah")).map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Sekolah Dasar (SD)">
                      {KELAS_ANGKATAN.filter((k) => k.startsWith("SD")).map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Taman Kanak-Kanak (TK)">
                      {KELAS_ANGKATAN.filter((k) => k.startsWith("TK")).map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Lainnya">
                      <option value="Alumni">Alumni</option>
                      <option value="Lainnya">Lainnya</option>
                    </optgroup>
                  </select>
                </div>

                {/* 2. Edit Mata Pelajaran */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
                    Mata Pelajaran (Mapel) <span className="text-m3-error">*</span>
                  </label>
                  <input
                    type="text"
                    list="daftar-mapel-list"
                    value={editAssignmentSubject}
                    onChange={(e) => setEditAssignmentSubject(e.target.value)}
                    placeholder="Pilih atau ketik mata pelajaran..."
                    className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none transition"
                  />
                  <datalist id="daftar-mapel-list">
                    {MATA_PELAJARAN.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>

                {/* 3. Edit Judul Tugas */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
                    Judul Tugas / Kuis <span className="text-m3-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={editAssignmentTitle}
                    onChange={(e) => setEditAssignmentTitle(e.target.value)}
                    placeholder="Contoh: Tugas Akhir Pekan Fiqih"
                    className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none transition"
                  />
                </div>

                {/* 4. Edit Tema Pembahasan */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
                    Tema / Bab Pembahasan
                  </label>
                  <input
                    type="text"
                    value={editAssignmentTema}
                    onChange={(e) => setEditAssignmentTema(e.target.value)}
                    placeholder="Contoh: Bab 1 - Rukun Islam & Syahadat"
                    className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none transition"
                  />
                </div>

                {/* 5. Edit Acknowledgement Sebelum Mengerjakan */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-m3-onSurfaceVariant mb-1">
                    Pernyataan / Acknowledgement Sebelum Mengerjakan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={editAssignmentAcknowledgement}
                    onChange={(e) => setEditAssignmentAcknowledgement(e.target.value)}
                    placeholder="Kosongkan jika tidak perlu. Isi dengan pernyataan kejujuran atau tata tertib ujian yang harus dicentang siswa."
                    className="w-full p-2.5 bg-m3-surface border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary transition"
                  />
                </div>
              </div>
            </div>

            {/* Bagian Butir Soal */}
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold text-xs text-m3-onSurface flex items-center gap-1.5 tabular-nums">
                  <ClipboardList className="w-4 h-4 text-m3-primary" />
                  <span>Daftar Butir Soal ({editQuestionsList.length} Soal)</span>
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleAddNewQuestion("pilgan")}
                    className="px-2.5 py-1 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Pilgan (A,B,C)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddNewQuestion("bs")}
                    className="px-2.5 py-1 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Benar/Salah</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddNewQuestion("isian")}
                    className="px-2.5 py-1 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Jawaban Singkat</span>
                  </button>
                </div>
              </div>

              {(() => {
                const totalEditPages = Math.max(1, Math.ceil(editQuestionsList.length / REVIEW_PAGE_SIZE));
                const safeEditPage = Math.min(editModalPage, totalEditPages - 1);
                const visibleEditQuestions = editModalShowAll
                  ? editQuestionsList.map((q, idx) => ({ q, idx }))
                  : editQuestionsList
                      .slice(
                        safeEditPage * REVIEW_PAGE_SIZE,
                        (safeEditPage + 1) * REVIEW_PAGE_SIZE
                      )
                      .map((q, localIdx) => ({
                        q,
                        idx: safeEditPage * REVIEW_PAGE_SIZE + localIdx,
                      }));

                return (
                  <div className="space-y-4">
                    <QuestionPaginationBar
                      totalCount={editQuestionsList.length}
                      currentPage={safeEditPage}
                      onPageChange={setEditModalPage}
                      showAll={editModalShowAll}
                      onToggleShowAll={() => setEditModalShowAll((prev) => !prev)}
                      arabicFontScale={arabicFontScale}
                      onChangeFontScale={setArabicFontScale}
                      variant="top"
                    />

                    {visibleEditQuestions.map(({ q, idx }) => {
                      const type = getQuestionItemType(q, selectedAssignmentQuiz?.quizType);
                      const correctKey = getQuestionCorrectKey(q, type);
                      const qText = q.text || q.question || "";
                      const isQArabic = hasArabicChars(qText);
                      return (
                        <div
                          key={idx}
                          className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold tabular-nums text-xs text-m3-primary">
                                Soal #{idx + 1}
                              </span>
                              <select
                                value={type}
                                onChange={(e) => {
                                  const nextType = e.target.value as "pilgan" | "bs" | "isian";
                                  const updated = [...editQuestionsList];
                                  if (nextType === "pilgan") {
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: "mc",
                                      options:
                                        Array.isArray(updated[idx].options) && updated[idx].options.length >= 3
                                          ? updated[idx].options.slice(0, 3)
                                          : ["Pilihan A", "Pilihan B", "Pilihan C"],
                                      correctIndex: 0,
                                      correctAnswer: "A",
                                      answer: "A",
                                    };
                                  } else if (nextType === "bs") {
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: "tf",
                                      options: undefined,
                                      isTrue: true,
                                      correctAnswer: "Benar",
                                      answer: true,
                                    };
                                  } else {
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: "short",
                                      options: undefined,
                                      expectedAnswer: "",
                                      correctAnswer: "",
                                      answer: "",
                                    };
                                  }
                                  setEditQuestionsList(updated);
                                }}
                                className={`px-2 py-0.5 rounded-lg text-base sm:text-[11px] font-semibold border border-m3-outline outline-none cursor-pointer ${
                                  type === "isian"
                                    ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                    : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                }`}
                              >
                                <option value="pilgan">Pilihan Ganda (A, B, C)</option>
                                <option value="bs">Benar / Salah</option>
                                <option value="isian">Jawaban Singkat</option>
                              </select>
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="flex items-center gap-1.5 text-xs font-semibold text-m3-tertiary cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!!q.isBonus}
                                  onChange={(e) => {
                                    const updated = [...editQuestionsList];
                                    updated[idx].isBonus = e.target.checked;
                                    setEditQuestionsList(updated);
                                  }}
                                  className="rounded cursor-pointer"
                                />
                                <span>Tandai Soal Bonus (Semua Benar)</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => handleDeleteQuestion(idx)}
                                className="p-1 text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer rounded-lg transition cursor-pointer"
                                title="Hapus butir soal ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <textarea
                            rows={isQArabic ? 3 : 2}
                            dir={isQArabic ? "rtl" : "ltr"}
                            value={qText}
                            onChange={(e) => {
                              const updated = [...editQuestionsList];
                              updated[idx].text = e.target.value;
                              updated[idx].question = e.target.value;
                              setEditQuestionsList(updated);
                            }}
                            placeholder={`Tuliskan pertanyaan untuk soal #${idx + 1}...`}
                            className={`w-full p-3 bg-m3-surface border border-m3-outline rounded-xl font-medium text-m3-onSurface outline-none focus:border-m3-primary transition ${
                              isQArabic
                                ? ARABIC_TEXTAREA_SCALE[arabicFontScale]
                                : "text-base sm:text-sm leading-relaxed"
                            }`}
                          />

                          {/* Options & Answer Key */}
                          {type === "pilgan" ? (
                            (() => {
                              const opts =
                                Array.isArray(q.options) && q.options.length > 0
                                  ? q.options
                                  : ["Pilihan A", "Pilihan B", "Pilihan C"];
                              return (
                                <div className="space-y-2 text-xs">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">
                                      Pilihan ({opts.length} Opsi) &amp; Kunci Jawaban:
                                    </span>
                                    <div className="flex items-center gap-2">
                                      {opts.length > 3 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = [...editQuestionsList];
                                            updated[idx].options = opts.slice(0, 3);
                                            if (updated[idx].correctIndex >= 3) {
                                              updated[idx].correctIndex = 0;
                                              updated[idx].correctAnswer = "A";
                                              updated[idx].answer = "A";
                                            }
                                            setEditQuestionsList(updated);
                                          }}
                                          className="text-[11px] font-semibold text-m3-tertiary hover:underline cursor-pointer"
                                        >
                                          Jadikan 3 Opsi (A-B-C)
                                        </button>
                                      )}
                                      {opts.length < 5 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = [...editQuestionsList];
                                            if (!Array.isArray(updated[idx].options)) updated[idx].options = [...opts];
                                            updated[idx].options.push(`Pilihan ${String.fromCharCode(65 + opts.length)}`);
                                            setEditQuestionsList(updated);
                                          }}
                                          className="text-[11px] font-semibold text-m3-primary hover:underline flex items-center gap-1 cursor-pointer"
                                        >
                                          <Plus className="w-3 h-3" /> Tambah Opsi
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  {opts.map((opt: string, optIdx: number) => {
                                    const letter = String.fromCharCode(65 + optIdx);
                                    const isCorrect = correctKey === letter;
                                    const isOptArabic = hasArabicChars(opt);
                                    return (
                                      <div key={optIdx} className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = [...editQuestionsList];
                                            updated[idx].correctIndex = optIdx;
                                            updated[idx].correctAnswer = letter;
                                            updated[idx].answer = letter;
                                            setEditQuestionsList(updated);
                                          }}
                                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer shrink-0 ${
                                            isCorrect
                                              ? "bg-m3-secondary text-white shadow-m3-1"
                                              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-secondaryContainer"
                                          }`}
                                          title="Klik untuk jadikan kunci jawaban"
                                        >
                                          {letter}
                                        </button>
                                        <input
                                          type="text"
                                          dir={isOptArabic ? "rtl" : "ltr"}
                                          value={opt || ""}
                                          onChange={(e) => {
                                            const updated = [...editQuestionsList];
                                            if (!Array.isArray(updated[idx].options)) updated[idx].options = [...opts];
                                            updated[idx].options[optIdx] = e.target.value;
                                            setEditQuestionsList(updated);
                                          }}
                                          placeholder={`Teks pilihan ${letter}`}
                                          className={`w-full px-3 bg-m3-surface border border-m3-outline rounded-xl font-medium text-m3-onSurface outline-none focus:border-m3-primary transition ${
                                            isOptArabic
                                              ? ARABIC_INPUT_SCALE[arabicFontScale]
                                              : "py-2 text-base sm:text-sm"
                                          }`}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()
                          ) : type === "bs" ? (
                            <div className="space-y-2 text-xs">
                              <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Kunci Jawaban Benar / Salah:</span>
                              <div className="grid grid-cols-2 gap-2">
                                {["Benar", "Salah"].map((opt) => {
                                  const isCorrect = correctKey === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => {
                                        const updated = [...editQuestionsList];
                                        const isTrueBool = opt === "Benar";
                                        updated[idx].isTrue = isTrueBool;
                                        updated[idx].correctAnswer = opt;
                                        updated[idx].answer = isTrueBool;
                                        setEditQuestionsList(updated);
                                      }}
                                      className={`p-2.5 rounded-xl font-semibold text-xs border flex items-center justify-center gap-2 transition cursor-pointer ${
                                        isCorrect
                                          ? opt === "Benar"
                                            ? "border-m3-secondary bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                            : "border-m3-error bg-m3-errorContainer text-m3-onErrorContainer"
                                          : "border-m3-outline bg-m3-surface text-m3-onSurfaceVariant"
                                      }`}
                                    >
                                      <span className={`w-2 h-2 rounded-full ${isCorrect ? (opt === "Benar" ? "bg-m3-secondary" : "bg-m3-error") : "bg-m3-outline"}`} />
                                      <span>{opt}</span>
                                      {isCorrect && <CheckCircle2 className="w-3.5 h-3.5" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            /* Jawaban Singkat / Isian (Dikoreksi Ustadz) */
                            (() => {
                              const shortVal =
                                correctKey ||
                                q.expectedAnswer ||
                                (typeof q.answer === "string" ? q.answer : "");
                              const isShortArabic = hasArabicChars(shortVal);
                              return (
                                <div className="space-y-1.5 text-xs bg-m3-tertiaryContainer/40 p-3 rounded-xl border border-m3-outline">
                                  <label className="block text-[11px] font-semibold text-m3-onTertiaryContainer">
                                    Pedoman / Kunci Jawaban Singkat Ustadz:
                                  </label>
                                  <input
                                    type="text"
                                    dir={isShortArabic ? "rtl" : "ltr"}
                                    value={shortVal}
                                    onChange={(e) => {
                                      const updated = [...editQuestionsList];
                                      updated[idx].expectedAnswer = e.target.value;
                                      updated[idx].correctAnswer = e.target.value;
                                      updated[idx].answer = e.target.value;
                                      setEditQuestionsList(updated);
                                    }}
                                    placeholder="Ketik pedoman jawaban singkat untuk pegangan Ustadz saat mengoreksi..."
                                    className={`w-full px-3 bg-m3-surface border border-m3-outline rounded-xl font-medium text-m3-onSurface outline-none focus:border-m3-primary ${
                                      isShortArabic
                                        ? ARABIC_INPUT_SCALE[arabicFontScale]
                                        : "py-2 text-base sm:text-sm"
                                    }`}
                                  />
                                </div>
                              );
                            })()
                          )}
                        </div>
                      );
                    })}

                    {!editModalShowAll && totalEditPages > 1 && (
                      <QuestionPaginationBar
                        totalCount={editQuestionsList.length}
                        currentPage={safeEditPage}
                        onPageChange={setEditModalPage}
                        showAll={editModalShowAll}
                        variant="bottom"
                      />
                    )}
                  </div>
                );
              })()}

              {/* Tambah Soal Baru Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleAddNewQuestion("pilgan")}
                  className="py-2.5 bg-m3-primaryContainer/50 hover:bg-m3-primaryContainer text-m3-onPrimaryContainer border border-dashed border-m3-outline rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Pilgan (A, B, C)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddNewQuestion("bs")}
                  className="py-2.5 bg-m3-secondaryContainer/50 hover:bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-dashed border-m3-outline rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Benar / Salah</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddNewQuestion("isian")}
                  className="py-2.5 bg-m3-tertiaryContainer/50 hover:bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-dashed border-m3-outline rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Jawaban Singkat</span>
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-m3-outline">
              <button
                type="button"
                onClick={() => setIsEditQuestionsModalOpen(false)}
                className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingQuestions}
                onClick={handleSaveEditedQuestions}
                className="px-5 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingQuestions && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Simpan Perubahan & Hitung Ulang Nilai</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: KONFIRMASI HAPUS JURNAL                                      */}
      {/* ===================================================================== */}
      {isDeleteModalOpen && journalToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="akademik-delete-journal-title"
          className="fixed inset-0 z-[260] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">
            <div className="flex items-center gap-3 text-m3-error">
              <div className="p-2.5 rounded-xl bg-m3-errorContainer text-m3-onErrorContainer">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 id="akademik-delete-journal-title" className="font-bold text-m3-onSurface text-base">
                Hapus Jurnal KBM?
              </h3>
            </div>

            <p className="text-xs text-m3-onSurfaceVariant">
              Apakah antum yakin ingin menghapus catatan jurnal untuk <strong className="text-m3-onSurface">{journalToDelete.subject}</strong> ({journalToDelete.className}) tanggal <span className="tabular-nums">{formatIndonesianDate(journalToDelete.date)}</span>?
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-m3-outline">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteJournal}
                className="px-4 py-2 bg-m3-error hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
