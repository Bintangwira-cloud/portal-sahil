"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  limit,
  writeBatch,
} from "firebase/firestore";
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Calendar,
  Users,
  UserCheck,
  Plus,
  Search,
  Filter,
  Download,
  RefreshCw,
  Eye,
  Edit3,
  Trash2,
  X,
  Check,
  Loader2,
  FileSpreadsheet,
  MapPin,
  ShieldAlert,
  FileText,
  ChevronRight,
  Info,
  CalendarDays,
  UserX,
  Layers,
  GraduationCap,
  Coffee,
  HelpCircle,
  LogIn,
  LogOut,
  Save,
  Car,
  Home,
  CheckCheck,
  Lock,
} from "lucide-react";
import {
  SCHEDULE_TEMPLATES,
  normalizeClassName,
  normalizeTeacherName,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  getCategoryFromClassName,
  getScheduleSlots,
  ScheduleSlot,
  isTeacherAssignedToSlot,
} from "@/lib/constants";
import {
  getWIBDate,
  getWIBDateString,
  getWIBTimeString,
  getWIBDayName,
  formatIndonesianDate,
  isLateForSchool,
  INDONESIAN_MONTHS,
  compareScheduleSlots,
} from "@/lib/utils/date";
import {
  fetchMtiClassAttendanceAction,
  saveMtiTeacherAttendanceAction,
  ScheduledMtiSlotSummary,
} from "@/app/actions/mti-attendance-actions";
import {
  fetchTahsinaProgressAction,
  saveTahsinaProgressAction,
} from "@/app/actions/tahsina-actions";
import {
  isMtiOrMarwahClass,
  getTriangulationBadgeMeta,
  resolveMtiAttendanceRecord,
  OfflineAttendanceStatus,
  SelfAttendanceStatus,
  TriangulationCode,
} from "@/lib/utils/mti-attendance";
import * as XLSX from "xlsx";

interface TeacherAttendanceRecord {
  id?: string;
  teacherId: string;
  teacherName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm or HH.mm WIB
  status: "hadir" | "terlambat" | "izin" | "sakit" | string;
  session?: string;
  note?: string;
  location?: string;
  timestamp: number;
}

interface StudentMonitorItem {
  id: string;
  name: string;
  username: string;
  className: string;
  category: string;
  session?: string;
  tahsinMaterial?: string;
  tahsinPages?: string;
  tahsinGrade?: string;
  attendanceDocId?: string;
  // Morning (Masuk) Attendance
  status: "hadir" | "terlambat" | "izin" | "sakit" | "alpa" | "libur" | "belum";
  time?: string;
  note?: string;
  recordedBy?: string;
  // Departure (Kepulangan) Attendance
  departureStatus?: "pulang" | "belum_pulang" | "ekskul" | "dijemput" | "menunggu" | string;
  departureTime?: string;
  departureNote?: string;
  departureRecordedBy?: string;
  // MTI Triangulation Fields
  offlineStatus?: OfflineAttendanceStatus;
  offlineMarkedBy?: string;
  offlineTime?: string;
  offlineNote?: string;
  offlineSubject?: string;
  selfStatus?: SelfAttendanceStatus;
  selfTime?: string;
  selfNote?: string;
  triangulation?: TriangulationCode;
}

interface TeacherLeaveItem {
  id?: string;
  teacherId: string;
  teacherName: string;
  startDate: string;
  endDate: string;
  reason: string;
  description: string;
  substituteTeacher?: string;
  status: "pending" | "approved" | "rejected";
  timestamp: number;
}

export default function AbsenGuruPage() {
  const { user } = useAuth();
  const toast = useToast();
  const searchParams = useSearchParams();

  // Active Main Tab - Default to teacher's own attendance ('history'), overridden if ?tab= is provided
  const [activeTab, setActiveTab] = useState<"students" | "history" | "leave">("history");

  // State: Live Clock
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [savingAttendance, setSavingAttendance] = useState<boolean>(false);
  const [submittingLeave, setSubmittingLeave] = useState<boolean>(false);

  // Data States
  const [todaySchedule, setTodaySchedule] = useState<{
    id?: string;
    angkatan: string;
    subject: string;
    time: string;
    slotName: string;
    type: "SMA" | "MTI";
    category: string;
  }[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<TeacherLeaveItem[]>([]);

  // Student Attendance (Input & Kepulangan)
  const [selectedMonitorClass, setSelectedMonitorClass] = useState<string>(
    user?.waliKelasFor || user?.className || (user?.category === "SD" || user?.role === "wali_kelas" ? "SD Kelas 1" : "SMA Kelas 1")
  );
  const [selectedMonitorDate, setSelectedMonitorDate] = useState<string>(getWIBDateString());
  const [studentSession, setStudentSession] = useState<"masuk" | "pulang">("masuk");
  const [studentMonitorSearch, setStudentMonitorSearch] = useState<string>("");
  const [studentList, setStudentList] = useState<StudentMonitorItem[]>([]);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);
  const [savingStudentAttendance, setSavingStudentAttendance] = useState<boolean>(false);
  // MTI Teacher Schedule Permission & Triangulation State
  const [mtiCanEdit, setMtiCanEdit] = useState<boolean>(false);
  const [mtiTargetSubjects, setMtiTargetSubjects] = useState<string[]>([]);
  const [myMtiClassesOnDate, setMyMtiClassesOnDate] = useState<ScheduledMtiSlotSummary[]>([]);

  // Sync with URL query params (?tab=students&session=pulang&class=MTI%20-%20Angkatan%201)
  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    const sessionParam = searchParams?.get("session");
    const classParam = searchParams?.get("class");
    if (tabParam === "students" || tabParam === "history" || tabParam === "leave") {
      setActiveTab(tabParam as any);
    } else if (!tabParam) {
      setActiveTab(user?.role === "pengajar_tahsina" ? "students" : "history");
    }
    if (sessionParam === "masuk" || sessionParam === "pulang") {
      setStudentSession(sessionParam as any);
    }
    if (classParam) {
      setSelectedMonitorClass(normalizeClassName(classParam));
    }
  }, [searchParams, user?.role]);

  // Sync selectedMonitorClass when user data loads (or default to first MTI class taught today)
  useEffect(() => {
    const classParam = searchParams?.get("class");
    if (classParam) return;
    if (user?.role === "pengajar_tahsina") {
      setSelectedMonitorClass("Tahsina - Pra I'dad A");
    } else if (user?.waliKelasFor) {
      setSelectedMonitorClass(user.waliKelasFor);
    } else if (user?.role === "wali_kelas" && user?.className) {
      setSelectedMonitorClass(user.className);
    } else if (user?.category === "Tahsina") {
      setSelectedMonitorClass("Tahsina - Pra I'dad A");
    } else {
      const todayMti = todaySchedule.find((s) => isMtiOrMarwahClass(s.angkatan, s.category));
      if (todayMti) {
        setSelectedMonitorClass(normalizeClassName(todayMti.angkatan));
      }
    }
  }, [user?.waliKelasFor, user?.role, user?.className, user?.category, todaySchedule, searchParams]);

  // Filter & Search (History Tab)
  const [historySearch, setHistorySearch] = useState<string>("");
  const [historyFilterMonth, setHistoryFilterMonth] = useState<number>(getWIBDate().getMonth());
  const [historyFilterYear, setHistoryFilterYear] = useState<number>(getWIBDate().getFullYear());
  const [historyFilterStatus, setHistoryFilterStatus] = useState<string>("all");

  // Modal States
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState<boolean>(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState<boolean>(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isDeleteModalOpen) {
        setIsDeleteModalOpen(false);
        setRecordToDelete(null);
      } else if (isEditModalOpen) {
        setIsEditModalOpen(false);
      } else if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
      } else if (isLeaveModalOpen) {
        setIsLeaveModalOpen(false);
      } else if (isCheckInModalOpen) {
        setIsCheckInModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDeleteModalOpen, isEditModalOpen, isDetailModalOpen, isLeaveModalOpen, isCheckInModalOpen]);

  const [selectedRecord, setSelectedRecord] = useState<TeacherAttendanceRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<TeacherAttendanceRecord | null>(null);

  // Form States
  const [checkInForm, setCheckInForm] = useState<{
    status: "hadir" | "terlambat" | "izin" | "sakit";
    session: string;
    note: string;
    location: string;
  }>({
    status: "hadir",
    session: "Sesi Pagi (SMA)",
    note: "",
    location: "Kampus Sahil",
  });

  const [editForm, setEditForm] = useState<{
    id: string;
    status: "hadir" | "terlambat" | "izin" | "sakit";
    time: string;
    session: string;
    note: string;
    location: string;
  }>({
    id: "",
    status: "hadir",
    time: "07.30 WIB",
    session: "Sesi Pagi (SMA)",
    note: "",
    location: "Kampus Sahil",
  });

  const [leaveForm, setLeaveForm] = useState<{
    startDate: string;
    endDate: string;
    reason: string;
    description: string;
    substituteTeacher: string;
  }>({
    startDate: getWIBDateString(),
    endDate: getWIBDateString(),
    reason: "Sakit",
    description: "",
    substituteTeacher: "",
  });

  // WIB Helpers
  const todayWIBDateStr = getWIBDateString();
  const todayWIBName = getWIBDayName();
  const canonicalTeacher = normalizeTeacherName(user?.name || "");

  // Format Session Time Helper
  const formatSessionTime = (timeKey: string) => {
    if (timeKey === "mti_s5") return "Ba'da Maghrib - Isya / 19.45 WIB";
    for (const group of Object.values(SCHEDULE_TEMPLATES)) {
      const found = (group as any[]).find((s) => s.id === timeKey);
      if (found) return found.time;
    }
    return timeKey;
  };

  // ---------------------------------------------------------------------------
  // 1. FETCH ALL TEACHER ATTENDANCE DATA
  // ---------------------------------------------------------------------------
  const fetchTeacherData = async () => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setLoading(true);

      const qSched = query(collection(db, "schedules"), where("hari", "==", todayWIBName));
      const attQuery =
        user.role === "admin"
          ? query(collection(db, "teacher_attendance"), orderBy("timestamp", "desc"), limit(150))
          : query(collection(db, "teacher_attendance"), where("teacherId", "==", user.id), limit(60));
      const qLeave =
        user.role === "admin"
          ? query(collection(db, "teacher_leave_requests"), orderBy("timestamp", "desc"), limit(60))
          : query(collection(db, "teacher_leave_requests"), where("teacherId", "==", user.id), limit(30));

      const [snapSched, snapAtt, snapLeave] = await Promise.all([
        getDocs(qSched),
        getDocs(attQuery),
        getDocs(qLeave),
      ]);

      // 1. Process Today's Schedules for this Teacher
      const classes: typeof todaySchedule = [];
      const seenClassDays = new Set<string>();
      const seenSlotKeys = new Set<string>();

      snapSched.forEach((d) => {
        const data = d.data();
        const schedHari = (data.hari || data.day || "").replace(/['`]/g, "").toLowerCase();
        const targetHari = todayWIBName.replace(/['`]/g, "").toLowerCase();
        if (schedHari && schedHari !== targetHari) return;

        const angkatan = data.angkatan || data.className || "";
        const canonical = normalizeClassName(angkatan);
        const classDayKey = `${canonical}__${todayWIBName}`;
        if (seenClassDays.has(classDayKey)) return;
        seenClassDays.add(classDayKey);

        const isMTI = canonical.includes("MTI") || canonical.includes("Marwah");
        const type = isMTI ? "MTI" : "SMA";
        const category = isMTI ? "MTI" : "SMA";

        const docTeacher = normalizeTeacherName(data.guru || data.teacherName || "");
        const userNorm = canonicalTeacher;

        const isMatch =
          user.role === "admin" ||
          docTeacher === userNorm ||
          (data.teacherId && data.teacherId === user.id);

        if (isMatch && data.mapel) {
          const slotKey = `${canonical}__main__${(data.mapel || "").toLowerCase()}`;
          if (!seenSlotKeys.has(slotKey)) {
            seenSlotKeys.add(slotKey);
            classes.push({
              id: d.id,
              angkatan,
              subject: data.mapel || data.subject || "Mata Pelajaran",
              time: data.waktu || data.jam || "07.30 - 09.00 WIB",
              slotName: data.jam || "Sesi Mengajar",
              type,
              category,
            });
          }
        } else if (data.slots) {
          const hasSlotDefs = Array.isArray(data.slotDefs) && data.slotDefs.length > 0;
          const validSlotIds = hasSlotDefs ? new Set(data.slotDefs.map((s: any) => s.id)) : null;

          Object.entries(data.slots).forEach(([slotId, slotData]: [string, any]) => {
            if (validSlotIds && !validSlotIds.has(slotId)) return;

            if (slotData && (slotData.teacher || slotData.teacherId || slotData.subject)) {
              const sTeacherNorm = normalizeTeacherName(slotData.teacher || "");
              const substituteNorm = slotData.substituteTeacher
                ? normalizeTeacherName(slotData.substituteTeacher)
                : "";

              const isSlotMatch =
                user.role === "admin" ||
                isTeacherAssignedToSlot(slotData.teacher, user, slotData.substituteTeacher, slotData.teacherId);

              if (isSlotMatch) {
                const slotKey = `${canonical}__${slotId}__${(slotData.subject || "").toLowerCase()}`;
                if (seenSlotKeys.has(slotKey)) return;
                seenSlotKeys.add(slotKey);

                let timeStr = "";
                let slotName = "";
                if (data.slotDefs && Array.isArray(data.slotDefs) && data.slotDefs.length > 0) {
                  const def = data.slotDefs.find((s: any) => s.id === slotId);
                  if (def) {
                    timeStr = def.time || "";
                    slotName = def.name || "";
                  }
                }
                if (!timeStr || !slotName) {
                  const fallbackSlots = getScheduleSlots(todayWIBName, angkatan);
                  const def = fallbackSlots.find((s: ScheduleSlot) => s.id === slotId);
                  if (def) {
                    timeStr = def.time || timeStr;
                    slotName = def.name || slotName;
                  }
                }
                if (!timeStr) timeStr = formatSessionTime(slotId);
                if (!slotName) slotName = slotId;

                classes.push({
                  id: `${d.id}_${slotId}`,
                  angkatan,
                  subject: slotData.subject || "Mata Pelajaran",
                  time: timeStr,
                  slotName: slotName,
                  type,
                  category,
                });
              }
            }
          });
        }
      });
      classes.sort(compareScheduleSlots);
      setTodaySchedule(classes);

      // 2. Process Teacher Attendance Records
      const attList = snapAtt.docs.map(
        (d) => ({ id: d.id, ...d.data() } as TeacherAttendanceRecord)
      );
      attList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setAttendanceRecords(attList);

      // 3. Process Leave Requests
      const leaveList = snapLeave.docs.map(
        (d) => ({ id: d.id, ...d.data() } as TeacherLeaveItem)
      );
      leaveList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setLeaveRequests(leaveList);
    } catch (err) {
      console.error("Gagal memuat data presensi pengajar:", err);
      toast.error("Gagal memuat data presensi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeacherData();
  }, [user]);

  // ---------------------------------------------------------------------------
  // 2. STUDENT MONITORING & ATTENDANCE DATA FETCHER
  // ---------------------------------------------------------------------------
  const fetchStudentMonitoring = async () => {
    const db = getDb();
    if (!db || !selectedMonitorClass) return;

    try {
      setLoadingStudents(true);
      const normClass = normalizeClassName(selectedMonitorClass);

      // KHUSUS MTI / MARWAH: Muat via Server Action Triangulasi (Guru Tatap Muka + Mandiri Siswa)
      if (isMtiOrMarwahClass(normClass)) {
        const res = await fetchMtiClassAttendanceAction({
          className: normClass,
          date: selectedMonitorDate,
        });
        if (res.success && res.data) {
          setMtiCanEdit(res.data.canEdit);
          setMtiTargetSubjects(res.data.targetSubjects);
          setMyMtiClassesOnDate(res.data.myMtiClassesOnDate);
          setStudentList(
            res.data.students.map((s) => ({
              id: s.id,
              name: s.name,
              username: s.username,
              className: s.className,
              category: s.category,
              attendanceDocId: s.attendanceDocId,
              status: (s.status === "hadir_rekaman" ? "hadir" : s.status) as any,
              time: s.offlineTime || s.selfTime || "-",
              note: s.offlineNote || "",
              recordedBy: s.offlineMarkedBy || "-",
              offlineStatus: s.offlineStatus,
              offlineMarkedBy: s.offlineMarkedBy,
              offlineTime: s.offlineTime,
              offlineNote: s.offlineNote,
              offlineSubject: s.offlineSubject,
              selfStatus: s.selfStatus,
              selfTime: s.selfTime,
              selfNote: s.selfNote,
              triangulation: s.triangulation,
            }))
          );
        } else {
          toast.error(res.error || "Gagal memuat data presensi MTI.");
          setStudentList([]);
        }
        return;
      }

      setMtiCanEdit(false);
      setMtiTargetSubjects([]);

      // Check if selected date is Sunday (Ahad / Minggu)
      const monitorDayName = getWIBDayName(selectedMonitorDate);
      const isSunday = monitorDayName === "Minggu" || monitorDayName === "Ahad";

      // 1. Fetch Students in this class
      const qUsers = query(
        collection(db, "users"),
        where("role", "in", ["siswa", "wali_murid"]),
        where("className", "==", normClass)
      );
      const snapUsers = await getDocs(qUsers);
      const students = snapUsers.docs.map((d) => {
        const u = d.data();
        return {
          id: d.id,
          name: u.name || "Siswa",
          username: u.username || "-",
          className: u.className || normClass,
          category: u.category || getCategoryFromClassName(normClass),
          session: u.session || "",
          status: isSunday ? ("libur" as const) : ("belum" as const),
          time: "-",
          note: isSunday ? "Libur Akhir Pekan" : "",
          recordedBy: isSunday ? "Sistem (Libur)" : "-",
          departureStatus: "",
          departureTime: "",
          departureNote: "",
          departureRecordedBy: "",
        };
      });

      // 2. Fetch recorded attendance for this date & class from Firestore
      const qAtt = query(
        collection(db, "attendance"),
        where("className", "==", normClass),
        where("date", "==", selectedMonitorDate)
      );
      const snapAtt = await getDocs(qAtt);
      const existingMap: Record<string, {
        docId: string;
        status: any;
        note?: string;
        time?: string;
        recordedBy?: string;
        departureStatus?: string;
        departureTime?: string;
        departureNote?: string;
        departureRecordedBy?: string;
      }> = {};

      snapAtt.forEach((d) => {
        const data = d.data();
        if (data.studentId) {
          existingMap[data.studentId] = {
            docId: d.id,
            status: data.status,
            note: data.note || "",
            time: data.time || "-",
            recordedBy: data.recordedBy || "Musrif / Wali Kelas",
            departureStatus: data.departureStatus || "",
            departureTime: data.departureTime || "",
            departureNote: data.departureNote || "",
            departureRecordedBy: data.departureRecordedBy || "",
          };
        }
      });

      // If Tahsina class, also load daily tahsin progress
      let tahsinaMap: Record<string, { readingMaterial: string; pagesRead: string; scoreGrade: string }> = {};
      if (normClass.toLowerCase().includes("tahsina")) {
        const tahsinRes = await fetchTahsinaProgressAction({
          className: normClass,
          date: selectedMonitorDate,
        });
        if (tahsinRes.success && tahsinRes.data) {
          tahsinaMap = tahsinRes.data;
        }
      }

      // Merge status based on presence in Firestore
      const mergedList: StudentMonitorItem[] = students.map((s) => {
        const exist = existingMap[s.id];
        const tahsin = tahsinaMap[s.id];
        const tahsinFields = {
          tahsinMaterial: tahsin?.readingMaterial || "",
          tahsinPages: tahsin?.pagesRead || "",
          tahsinGrade: tahsin?.scoreGrade || "",
        };
        if (exist) {
          return {
            ...s,
            ...tahsinFields,
            attendanceDocId: exist.docId,
            status: exist.status || (isSunday ? "libur" : "hadir"),
            note: exist.note || "",
            time: exist.time || "07.30 WIB",
            recordedBy: exist.recordedBy || "Wali Kelas / Piket",
            departureStatus: exist.departureStatus || "",
            departureTime: exist.departureTime || "",
            departureNote: exist.departureNote || "",
            departureRecordedBy: exist.departureRecordedBy || "",
          };
        }

        // If no attendance was submitted:
        if (isSunday) {
          return {
            ...s,
            ...tahsinFields,
            status: "libur",
            note: "Hari Libur Akhir Pekan (Ahad)",
            time: "-",
            recordedBy: "Sistem (Libur)",
            departureStatus: "libur",
            departureTime: "-",
          };
        } else {
          return {
            ...s,
            ...tahsinFields,
            status: "belum",
            note: "",
            time: "-",
            recordedBy: "-",
            departureStatus: "",
            departureTime: "",
          };
        }
      });

      // Sort alphabetically
      mergedList.sort((a, b) => a.name.localeCompare(b.name));
      setStudentList(mergedList);
    } catch (err) {
      console.error("Gagal memuat monitoring siswa:", err);
      toast.error("Gagal memuat status presensi siswa.");
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    if (activeTab === "students") {
      fetchStudentMonitoring();
    }
  }, [activeTab, selectedMonitorClass, selectedMonitorDate]);

  // ---------------------------------------------------------------------------
  // 3. STATS & KPI CALCULATION
  // ---------------------------------------------------------------------------
  const todayRecord = useMemo(() => {
    return (
      attendanceRecords.find(
        (r) =>
          r.date === todayWIBDateStr &&
          ((user?.id && r.teacherId === user.id) || normalizeTeacherName(r.teacherName) === canonicalTeacher)
      ) || null
    );
  }, [attendanceRecords, todayWIBDateStr, user, canonicalTeacher]);

  const isTodaySunday = todayWIBName === "Minggu" || todayWIBName === "Ahad";
  const selectedMonitorDayName = getWIBDayName(selectedMonitorDate);
  const isSelectedMonitorSunday = selectedMonitorDayName === "Minggu" || selectedMonitorDayName === "Ahad";
  const isSDClass = selectedMonitorClass.startsWith("SD") || selectedMonitorClass.includes("SD");
  const isMTIClass = isMtiOrMarwahClass(selectedMonitorClass);
  const isTahsinaClass = selectedMonitorClass.toLowerCase().includes("tahsina");

  // Authorization: Wali Kelas, Admin, Guru Pengajar MTI terjadwal, ATAU Guru Pengajar Tahsina
  const canEditStudentAttendance = useMemo(() => {
    if (!user) return false;
    if (user.role === "admin") return true;

    if (isMTIClass && mtiCanEdit) {
      return true;
    }

    const normSelected = normalizeClassName(selectedMonitorClass || "").toLowerCase();
    const userWaliFor = normalizeClassName(user.waliKelasFor || user.className || "").toLowerCase();

    if (isTahsinaClass && (user.role === "pengajar_tahsina" || user.role === "guru" || user.role === "wali_kelas")) {
      if (user.role === "pengajar_tahsina" || user.category === "Tahsina" || userWaliFor.includes("tahsina")) {
        return true;
      }
    }

    const isWali = Boolean(user.isWaliKelas || user.role === "wali_kelas");
    if (isWali) {
      if (userWaliFor && normSelected && (userWaliFor === normSelected || userWaliFor.includes(normSelected))) {
        return true;
      }
      // If user has role wali_kelas and looking at an SD class, grant access
      if (user.role === "wali_kelas" && (selectedMonitorClass.startsWith("SD") || selectedMonitorClass.includes("SD"))) {
        return true;
      }
    }
    return false;
  }, [user, selectedMonitorClass, isMTIClass, isTahsinaClass, mtiCanEdit]);

  const stats = useMemo(() => {
    const today = getWIBDate();
    const curMonth = today.getMonth();
    const curYear = today.getFullYear();

    const thisMonthRecords = attendanceRecords.filter((r) => {
      const d = r.date ? new Date(r.date) : new Date(r.timestamp);
      return d.getMonth() === curMonth && d.getFullYear() === curYear;
    });

    const presentCount = thisMonthRecords.filter(
      (r) => r.status === "hadir" || r.status === "terlambat"
    ).length;
    const lateCount = thisMonthRecords.filter((r) => r.status === "terlambat").length;
    const onTimeCount = thisMonthRecords.filter((r) => r.status === "hadir").length;
    const leaveCount = thisMonthRecords.filter(
      (r) => r.status === "izin" || r.status === "sakit"
    ).length;

    const totalTracked = thisMonthRecords.length || 1;
    const attendanceRate = Math.min(100, Math.round((presentCount / totalTracked) * 100));

    return {
      totalThisMonth: thisMonthRecords.length,
      presentCount,
      onTimeCount,
      lateCount,
      leaveCount,
      attendanceRate: thisMonthRecords.length === 0 ? 100 : attendanceRate,
    };
  }, [attendanceRecords]);

  // Filtered History
  const filteredHistory = useMemo(() => {
    return attendanceRecords.filter((r) => {
      const d = r.date ? new Date(r.date) : new Date(r.timestamp);
      if (d.getMonth() !== historyFilterMonth || d.getFullYear() !== historyFilterYear) {
        return false;
      }
      if (historyFilterStatus !== "all" && r.status !== historyFilterStatus) {
        return false;
      }
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        const matchNote = (r.note || "").toLowerCase().includes(q);
        const matchSession = (r.session || "").toLowerCase().includes(q);
        const matchTeacher = (r.teacherName || "").toLowerCase().includes(q);
        if (!matchNote && !matchSession && !matchTeacher) return false;
      }
      return true;
    });
  }, [attendanceRecords, historyFilterMonth, historyFilterYear, historyFilterStatus, historySearch]);

  // Filtered Student List
  const filteredStudentList = useMemo(() => {
    if (!studentMonitorSearch.trim()) return studentList;
    const q = studentMonitorSearch.toLowerCase();
    return studentList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        (s.note || "").toLowerCase().includes(q)
    );
  }, [studentList, studentMonitorSearch]);

  // Student Attendance Summary (Masuk & Triangulasi MTI)
  const studentStats = useMemo(() => {
    const total = studentList.length;
    const hadir = studentList.filter((s) => s.status === "hadir").length;
    const terlambat = studentList.filter((s) => s.status === "terlambat").length;
    const izin = studentList.filter((s) => s.status === "izin" || s.offlineStatus === "izin").length;
    const sakit = studentList.filter((s) => s.status === "sakit" || s.offlineStatus === "sakit").length;
    const alpa = studentList.filter((s) => s.status === "alpa" || s.offlineStatus === "alpa").length;
    const libur = studentList.filter((s) => s.status === "libur").length;
    const belum = studentList.filter((s) => (isMTIClass ? (s.offlineStatus || "belum") === "belum" : s.status === "belum")).length;
    // MTI Triangulation KPIs
    const offlineHadir = studentList.filter((s) => s.offlineStatus === "hadir_kelas").length;
    const selfOnline = studentList.filter((s) => s.selfStatus === "hadir_mandiri" || s.selfStatus === "hadir_rekaman").length;
    const verifiedBoth = studentList.filter((s) => s.triangulation === "terverifikasi").length;
    const onlineOnly = studentList.filter((s) => s.triangulation === "hadir_online").length;
    return { total, hadir, terlambat, izin, sakit, alpa, libur, belum, offlineHadir, selfOnline, verifiedBoth, onlineOnly };
  }, [studentList, isMTIClass]);

  // Student Departure Summary (Kepulangan)
  const studentDepartureStats = useMemo(() => {
    let pulang = 0;
    let ekskul = 0;
    let menunggu = 0;
    let belum = 0;

    studentList.forEach((s) => {
      const dep = s.departureStatus;
      if (dep === "pulang" || dep === "dijemput") pulang++;
      else if (dep === "ekskul") ekskul++;
      else if (dep === "menunggu") menunggu++;
      else belum++;
    });

    return {
      total: studentList.length,
      pulang,
      ekskul,
      menunggu,
      belum,
    };
  }, [studentList]);

  // ---------------------------------------------------------------------------
  // 4. ACTION HANDLERS
  // ---------------------------------------------------------------------------

  // Bulk update MTI teacher physical classroom status
  const handleSetAllMtiOfflineStatus = (offlineStatus: "hadir_kelas" | "izin" | "sakit" | "alpa", onlyUnmarked = false) => {
    const defaultTime = getWIBTimeString().slice(0, 5) + " WIB";
    setStudentList((prev) =>
      prev.map((s) => {
        if (onlyUnmarked && s.offlineStatus && s.offlineStatus !== "belum") {
          return s;
        }
        const nextResolved = resolveMtiAttendanceRecord({
          offlineStatus,
          selfStatus: s.selfStatus !== "belum" ? s.selfStatus : undefined,
        });
        return {
          ...s,
          offlineStatus,
          offlineTime: s.offlineTime && s.offlineTime !== "-" ? s.offlineTime : defaultTime,
          status: (nextResolved.unifiedStatus === "hadir_rekaman" ? "hadir" : nextResolved.unifiedStatus) as any,
          triangulation: nextResolved.triangulation,
        };
      })
    );
    toast.info(
      onlyUnmarked
        ? `Santri yang belum diabsen ditandai "${offlineStatus.replace("_", " ").toUpperCase()}". Klik Simpan Presensi.`
        : `Semua santri diatur "${offlineStatus.replace("_", " ").toUpperCase()}". Klik Simpan Presensi.`
    );
  };

  // Bulk update student morning status
  const handleSetAllStudentsStatus = (status: "hadir" | "terlambat" | "izin" | "sakit" | "alpa") => {
    const defaultTime = getWIBTimeString().slice(0, 5) + " WIB";
    setStudentList((prev) =>
      prev.map((s) => ({
        ...s,
        status: status,
        time: s.time && s.time !== "-" ? s.time : defaultTime,
      }))
    );
    toast.info(`Semua siswa diatur status "${status.toUpperCase()}". Klik "Simpan Presensi" untuk menerapkan ke server.`);
  };

  // Bulk update student departure status
  const handleSetAllStudentsDeparture = (status: "pulang" | "belum_pulang" | "ekskul" | "dijemput" | "menunggu") => {
    const defaultTime = getWIBTimeString().slice(0, 5) + " WIB";
    setStudentList((prev) =>
      prev.map((s) => ({
        ...s,
        departureStatus: status,
        departureTime: s.departureTime && s.departureTime !== "-" ? s.departureTime : defaultTime,
      }))
    );
    toast.info(`Semua siswa diatur kepulangan "${status === 'pulang' ? 'SUDAH PULANG' : status.toUpperCase()}". Klik "Simpan Presensi" untuk menerapkan ke server.`);
  };

  // Update single student field
  const handleUpdateStudentField = (id: string, field: keyof StudentMonitorItem, value: any) => {
    setStudentList((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const updated = { ...s, [field]: value };
          if (field === "offlineStatus") {
            const nextResolved = resolveMtiAttendanceRecord({
              offlineStatus: value,
              selfStatus: s.selfStatus !== "belum" ? s.selfStatus : undefined,
            });
            updated.triangulation = nextResolved.triangulation;
            updated.status = (nextResolved.unifiedStatus === "hadir_rekaman" ? "hadir" : nextResolved.unifiedStatus) as any;
            if (!s.offlineTime || s.offlineTime === "-") {
              updated.offlineTime = getWIBTimeString().slice(0, 5) + " WIB";
            }
          }
          if (field === "status" && (!s.time || s.time === "-")) {
            updated.time = getWIBTimeString().slice(0, 5) + " WIB";
          }
          if (field === "departureStatus" && (!s.departureTime || s.departureTime === "-")) {
            updated.departureTime = getWIBTimeString().slice(0, 5) + " WIB";
          }
          return updated;
        }
        return s;
      })
    );
  };

  // Save all student attendances to Firestore
  const handleSaveStudentAttendance = async () => {
    const db = getDb();
    if (!db || !user || studentList.length === 0) return;

    if (!canEditStudentAttendance) {
      toast.error(
        isMTIClass
          ? `Akses ditolak: Hanya guru pengajar ${selectedMonitorClass} pada hari ${selectedMonitorDayName} (atau Admin) yang berhak mengabsen kelas MTI ini.`
          : `Akses ditolak: Hanya Wali Kelas ${selectedMonitorClass} atau Admin yang berhak menyimpan presensi siswa.`
      );
      return;
    }

    const normClass = normalizeClassName(selectedMonitorClass);

    // KHUSUS MTI / MARWAH: Simpan via Server Action Triangulasi
    if (isMTIClass) {
      const markedRecords = studentList
        .filter((s) => s.offlineStatus && s.offlineStatus !== "belum")
        .map((s) => ({
          studentId: s.id,
          studentName: s.name,
          offlineStatus: s.offlineStatus as "hadir_kelas" | "izin" | "sakit" | "alpa",
          note: s.offlineNote || "",
        }));

      if (markedRecords.length === 0) {
        toast.warning("Silakan pilih status kehadiran di kelas untuk minimal 1 santri terlebih dahulu.");
        return;
      }

      try {
        setSavingStudentAttendance(true);
        const res = await saveMtiTeacherAttendanceAction({
          className: normClass,
          date: selectedMonitorDate,
          subject: mtiTargetSubjects.join(", ") || undefined,
          records: markedRecords,
        });
        if (!res.success) {
          throw new Error(res.error || "Gagal menyimpan presensi kelas MTI.");
        }
        toast.success(res.message || "Presensi kelas MTI berhasil disimpan!", "Triangulasi Tersimpan");
        await fetchStudentMonitoring();
      } catch (err: any) {
        console.error("Gagal menyimpan presensi MTI:", err);
        toast.error(err.message || "Gagal menyimpan presensi kelas MTI.");
      } finally {
        setSavingStudentAttendance(false);
      }
      return;
    }

    try {
      setSavingStudentAttendance(true);
      const batch = writeBatch(db);
      const now = Date.now();
      const isDeparture = studentSession === "pulang";

      for (const item of studentList) {
        let docRef;
        if (item.attendanceDocId) {
          docRef = doc(db, "attendance", item.attendanceDocId);
        } else {
          docRef = doc(collection(db, "attendance"));
        }

        const dataToSave: any = {
          studentId: item.id,
          studentName: item.name,
          className: normClass,
          category: item.category || getCategoryFromClassName(normClass),
          date: selectedMonitorDate,
          timestamp: now,
        };

        // Morning Attendance fields
        if (item.status && item.status !== "belum") {
          dataToSave.status = item.status;
          dataToSave.time = item.time && item.time !== "-" ? item.time : getWIBTimeString().slice(0, 5) + " WIB";
          dataToSave.note = item.note || "";
          dataToSave.recordedBy = item.recordedBy && item.recordedBy !== "-" ? item.recordedBy : user.name;
        }

        // Kepulangan fields
        if (item.departureStatus) {
          dataToSave.departureStatus = item.departureStatus;
          dataToSave.departureTime = item.departureTime && item.departureTime !== "-" ? item.departureTime : getWIBTimeString().slice(0, 5) + " WIB";
          dataToSave.departureNote = item.departureNote || "";
          dataToSave.departureRecordedBy = item.departureRecordedBy || user.name;
          dataToSave.departureTimestamp = now;
        }

        // Tahsina daily achievement fields
        if (isTahsinaClass) {
          dataToSave.tahsinMaterial = item.tahsinMaterial || "";
          dataToSave.tahsinPages = item.tahsinPages || "";
          dataToSave.tahsinGrade = item.tahsinGrade || "";
        }

        batch.set(docRef, dataToSave, { merge: true });
      }

      await batch.commit();

      if (isTahsinaClass) {
        await saveTahsinaProgressAction({
          className: normClass,
          date: selectedMonitorDate,
          records: studentList.map((s) => ({
            studentId: s.id,
            studentName: s.name,
            readingMaterial: s.tahsinMaterial || "",
            pagesRead: s.tahsinPages || "",
            scoreGrade: s.tahsinGrade || "",
            note: s.note || "",
          })),
        });
      }

      toast.success(
        isDeparture
          ? `Presensi kepulangan siswa ${normClass} berhasil disimpan ke server!`
          : isTahsinaClass
          ? `Presensi & capaian tahsin harian ${normClass} berhasil disimpan!`
          : `Presensi kehadiran siswa ${normClass} berhasil disimpan ke server!`,
        "Tersimpan di Database"
      );
      await fetchStudentMonitoring();
    } catch (err) {
      console.error("Gagal menyimpan presensi siswa:", err);
      toast.error("Gagal menyimpan presensi siswa ke database.");
    } finally {
      setSavingStudentAttendance(false);
    }
  };

  // Handle Quick Check-In (Hadir / Terlambat)
  const handleQuickCheckIn = async (status: "hadir" | "terlambat" = "hadir") => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setSavingAttendance(true);
      const nowWIB = getWIBDate();
      const timeFormatted = `${String(nowWIB.getHours()).padStart(2, "0")}.${String(
        nowWIB.getMinutes()
      ).padStart(2, "0")} WIB`;

      const autoLate = isLateForSchool(getWIBTimeString().slice(0, 5), "07:30");
      const finalStatus = status === "hadir" && autoLate ? "terlambat" : status;

      const isSDTeacher =
        user.category === "SD" ||
        (user as any)?.isWaliKelas ||
        user.role === "wali_kelas" ||
        canonicalTeacher.toLowerCase().includes("maryam") ||
        todaySchedule.some((s) => s.category === "SD");

      const defaultSessionName =
        todaySchedule[0]?.slotName ||
        (isSDTeacher
          ? "Sesi Mengajar & Wali Kelas SD"
          : isTodaySunday
          ? "Agenda Akhir Pekan / Dauroh"
          : "Sesi Pagi (SMA)");

      const recordData = {
        teacherId: user.id,
        teacherName: canonicalTeacher,
        date: todayWIBDateStr,
        time: timeFormatted,
        status: finalStatus,
        session: defaultSessionName,
        note: finalStatus === "terlambat" ? "Presensi tercatat melewati batas jam 07.30 WIB" : "Hadir Mengajar",
        location: "Kampus Sahil",
        type: isSDTeacher ? "SD" : (user.category || "SMA"),
        timestamp: Date.now(),
      };

      if (todayRecord?.id) {
        await setDoc(doc(db, "teacher_attendance", todayRecord.id), recordData, { merge: true });
      } else {
        await addDoc(collection(db, "teacher_attendance"), recordData);
      }

      toast.success(
        `Alhamdulillah, presensi hari ini berhasil dicatat sebagai ${finalStatus.toUpperCase()}!`,
        "Presensi Berhasil"
      );
      setIsCheckInModalOpen(false);
      fetchTeacherData();
    } catch (err) {
      console.error("Gagal melakukan presensi:", err);
      toast.error("Gagal mencatat presensi.");
    } finally {
      setSavingAttendance(false);
    }
  };

  // Handle Check-In Form Submit
  const handleSaveCheckInForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const db = getDb();
    if (!db) return;

    try {
      setSavingAttendance(true);
      const nowWIB = getWIBDate();
      const timeFormatted = `${String(nowWIB.getHours()).padStart(2, "0")}.${String(
        nowWIB.getMinutes()
      ).padStart(2, "0")} WIB`;

      const recordData = {
        teacherId: user.id,
        teacherName: canonicalTeacher,
        date: todayWIBDateStr,
        time: timeFormatted,
        status: checkInForm.status,
        session: checkInForm.session,
        note: checkInForm.note.trim() || (checkInForm.status === "hadir" ? "Hadir Mengajar" : "-"),
        location: checkInForm.location,
        timestamp: Date.now(),
      };

      if (todayRecord?.id) {
        await setDoc(doc(db, "teacher_attendance", todayRecord.id), recordData, { merge: true });
      } else {
        await addDoc(collection(db, "teacher_attendance"), recordData);
      }

      toast.success("Presensi mengajar berhasil disimpan!", "Presensi Tersimpan");
      setIsCheckInModalOpen(false);
      fetchTeacherData();
    } catch (err) {
      console.error("Gagal simpan presensi:", err);
      toast.error("Gagal menyimpan presensi.");
    } finally {
      setSavingAttendance(false);
    }
  };

  // Handle Edit Record Form Submit
  const handleSaveEditForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.id) return;
    const db = getDb();
    if (!db) return;

    try {
      setSavingAttendance(true);
      const docRef = doc(db, "teacher_attendance", editForm.id);
      await updateDoc(docRef, {
        status: editForm.status,
        time: editForm.time,
        session: editForm.session,
        note: editForm.note.trim(),
        location: editForm.location,
      });

      toast.success("Catatan presensi berhasil diperbarui!", "Presensi Diperbarui");
      setIsEditModalOpen(false);
      if (selectedRecord?.id === editForm.id) {
        setSelectedRecord((prev) => (prev ? { ...prev, ...editForm } : null));
      }
      fetchTeacherData();
    } catch (err) {
      console.error("Gagal update presensi:", err);
      toast.error("Gagal memperbarui catatan presensi.");
    } finally {
      setSavingAttendance(false);
    }
  };

  // Handle Delete Record
  const handleConfirmDelete = async () => {
    if (!recordToDelete?.id) return;
    const db = getDb();
    if (!db) return;

    try {
      setSavingAttendance(true);
      await deleteDoc(doc(db, "teacher_attendance", recordToDelete.id));
      toast.success("Data presensi berhasil dihapus.");
      setIsDeleteModalOpen(false);
      setRecordToDelete(null);
      if (selectedRecord?.id === recordToDelete.id) {
        setIsDetailModalOpen(false);
      }
      fetchTeacherData();
    } catch (err) {
      console.error("Gagal hapus presensi:", err);
      toast.error("Gagal menghapus data presensi.");
    } finally {
      setSavingAttendance(false);
    }
  };

  // Handle Leave Request Submit
  const handleSaveLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const db = getDb();
    if (!db) return;

    if (!leaveForm.description.trim()) {
      toast.warning("Silakan tuliskan keterangan / alasan pengajuan izin.");
      return;
    }

    try {
      setSubmittingLeave(true);
      const leaveData = {
        teacherId: user.id,
        teacherName: canonicalTeacher,
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        reason: leaveForm.reason,
        description: leaveForm.description.trim(),
        substituteTeacher: leaveForm.substituteTeacher.trim() || "-",
        status: "pending" as const,
        timestamp: Date.now(),
      };

      await addDoc(collection(db, "teacher_leave_requests"), leaveData);
      toast.success(
        "Pengajuan izin berhasil dikirim ke pengelola akademik!",
        "Pengajuan Izin Terkirim"
      );
      setIsLeaveModalOpen(false);
      setLeaveForm({
        startDate: todayWIBDateStr,
        endDate: todayWIBDateStr,
        reason: "Sakit",
        description: "",
        substituteTeacher: "",
      });
      fetchTeacherData();
    } catch (err) {
      console.error("Gagal mengajukan izin:", err);
      toast.error("Gagal mengirim pengajuan izin.");
    } finally {
      setSubmittingLeave(false);
    }
  };

  // Export Teacher Attendance History to Excel
  const exportHistoryExcel = () => {
    if (filteredHistory.length === 0) {
      toast.warning("Belum ada data riwayat presensi untuk diekspor.");
      return;
    }

    const wsData = filteredHistory.map((item, idx) => ({
      No: idx + 1,
      Tanggal: item.date,
      "Hari / Waktu": `${formatIndonesianDate(item.date)} • ${item.time || "-"}`,
      "Nama Ustadz": item.teacherName || canonicalTeacher,
      "Sesi Mengajar": item.session || "Sesi Utama",
      Status: item.status?.toUpperCase() || "HADIR",
      Lokasi: item.location || "Kampus Sahil",
      Catatan: item.note || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Riwayat Presensi");
    XLSX.writeFile(
      wb,
      `Rekap_Presensi_Ustadz_${canonicalTeacher.replace(/\s+/g, "_")}_${
        INDONESIAN_MONTHS[historyFilterMonth]
      }_${historyFilterYear}.xlsx`
    );
    toast.success("Rekap presensi berhasil diekspor ke Excel!", "Ekspor Selesai");
  };

  // Export Student Attendance to Excel
  const exportStudentExcel = () => {
    if (studentList.length === 0) {
      toast.warning("Belum ada data siswa untuk diekspor.");
      return;
    }

    const isSDClass = selectedMonitorClass.startsWith("SD") || selectedMonitorClass.includes("SD");
    const isMTI = isMtiOrMarwahClass(selectedMonitorClass);

    const wsData = studentList.map((item, idx) => {
      if (isMTI) {
        const triMeta = getTriangulationBadgeMeta(item.triangulation || "belum", item.selfStatus);
        return {
          No: idx + 1,
          "Nama Santri": item.name,
          "NIS / Username": item.username,
          Kelas: item.className,
          Tanggal: selectedMonitorDate,
          Hari: selectedMonitorDayName,
          "Kehadiran Fisik di Kelas (Guru)":
            item.offlineStatus === "hadir_kelas"
              ? "HADIR DI KELAS"
              : (item.offlineStatus || "BELUM").toUpperCase(),
          "Absen Mandiri / Online (Siswa)":
            item.selfStatus === "hadir_rekaman"
              ? "SIMAK REKAMAN ONLINE"
              : item.selfStatus === "hadir_mandiri"
              ? "HADIR MANDIRI"
              : "BELUM",
          "Hasil Triangulasi": triMeta.label,
          "Guru Pengabsen": item.offlineMarkedBy || "-",
          "Catatan Kelas": item.offlineNote || "-",
          "Catatan / Faedah Online": item.selfNote || "-",
        };
      }

      const row: Record<string, any> = {
        No: idx + 1,
        "Nama Siswa": item.name,
        "NIS / Username": item.username,
        Kelas: item.className,
        Tanggal: selectedMonitorDate,
        Hari: selectedMonitorDayName,
        "Jam Masuk": item.time || "-",
        "Status Kehadiran": item.status?.toUpperCase() || "BELUM",
        "Petugas Presensi": item.recordedBy || "-",
        "Catatan Guru": item.note || "-",
      };

      if (isSDClass) {
        row["Jam Pulang"] = item.departureTime || "-";
        row["Status Kepulangan"] = item.departureStatus ? (item.departureStatus === "pulang" ? "SUDAH PULANG" : item.departureStatus.toUpperCase()) : "BELUM PULANG";
        row["Petugas Kepulangan"] = item.departureRecordedBy || "-";
        row["Keterangan Kepulangan"] = item.departureNote || "-";
      }

      if (selectedMonitorClass.toLowerCase().includes("tahsina")) {
        row["Bacaan / Materi"] = item.tahsinMaterial || "-";
        row["Halaman Dibaca"] = item.tahsinPages || "-";
        row["Nilai Tahsin"] = item.tahsinGrade || "-";
      }

      return row;
    });

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Presensi Siswa");
    XLSX.writeFile(
      wb,
      `Presensi_Siswa_${selectedMonitorClass.replace(/\s+/g, "_")}_${selectedMonitorDate}.xlsx`
    );
    toast.success("Status presensi siswa berhasil diekspor ke Excel!", "Ekspor Selesai");
  };

  if (!user || (user.role !== "guru" && user.role !== "wali_kelas" && user.role !== "pengajar_tahsina" && user.role !== "admin")) {
    return (
      <div className="p-8 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 max-w-md mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-m3-error mx-auto mb-3" />
        <h2 className="text-lg font-bold text-m3-onSurface">Akses Ditolak</h2>
        <p className="text-xs text-m3-onSurfaceVariant mt-1">
          Halaman ini khusus diperuntukkan bagi Asatidzah & Pengelola Akademik.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 w-full">
      {/* ----------------------------------------------------------------- */}
      {/* 1 & 2. EXECUTIVE HERO HEADER & BENTO STATS (Hidden for Tahsina)   */}
      {/* ----------------------------------------------------------------- */}
      {user?.role !== "pengajar_tahsina" && (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
            <CalendarCheck className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-m3-primary">
                Presensi Asatidzah
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-[11px] font-mono font-semibold tabular-nums text-m3-onSurfaceVariant border border-m3-outline">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-secondary" />
                {todayWIBName}, {currentTime.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour12: false, hour: '2-digit', minute: '2-digit' })} WIB
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-m3-onSurface tracking-tight">
              Presensi & Kehadiran
            </h1>
            <p className="text-xs sm:text-sm text-m3-onSurfaceVariant font-medium">
              Kehadiran mengajar mandiri, izin cuti, dan presensi siswa.
            </p>
          </div>
        </div>

        {/* Action Buttons: Prioritized by Primary Action & Utility */}
        <div className="flex items-center gap-2 shrink-0 self-start lg:self-center flex-wrap sm:flex-nowrap">
          {todayRecord ? (
            <button
              onClick={() => {
                setSelectedRecord(todayRecord);
                setIsDetailModalOpen(true);
              }}
              className="px-3.5 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold tabular-nums transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer shrink-0"
              title="Presensi hari ini telah tercatat. Klik untuk melihat rincian."
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Hadir ({todayRecord.time || "Tercatat"})</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleQuickCheckIn("hadir")}
                disabled={savingAttendance}
                className="px-3.5 py-2 bg-m3-secondary hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer shrink-0"
                title="Klik 1x untuk langsung presensi hadir hari ini tanpa memilih sesi"
              >
                {savingAttendance ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Presensi Hadir Sekarang</span>
              </button>

              <button
                onClick={() => {
                  const isSD =
                    user?.category === "SD" ||
                    (user as any)?.isWaliKelas ||
                    user?.role === "wali_kelas" ||
                    canonicalTeacher.toLowerCase().includes("maryam") ||
                    todaySchedule.some((s) => s.category === "SD");
                  setCheckInForm({
                    status: "hadir",
                    session:
                      todaySchedule[0]?.slotName ||
                      (isSD
                        ? "Sesi Mengajar & Wali Kelas SD"
                        : isTodaySunday
                        ? "Agenda Akhir Pekan / Dauroh"
                        : "Sesi Pagi (SMA)"),
                    note: "",
                    location: "Kampus Sahil",
                  });
                  setIsCheckInModalOpen(true);
                }}
                className="px-3 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border border-m3-outline cursor-pointer shrink-0"
                title="Pilih sesi atau catatan presensi manual"
              >
                <span>Opsi Sesi</span>
              </button>
            </div>
          )}

          <button
            onClick={() => setIsLeaveModalOpen(true)}
            className="px-3 py-2 bg-m3-tertiaryContainer hover:opacity-90 text-m3-onTertiaryContainer rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Ajukan Izin</span>
          </button>

          <button
            onClick={exportHistoryExcel}
            className="px-3 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Ekspor Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-m3-secondary" />
            <span>Ekspor</span>
          </button>

          <button
            onClick={fetchTeacherData}
            disabled={loading}
            className="p-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center justify-center cursor-pointer shrink-0"
            title="Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 2. TOP BENTO KPI STATS GRID (1-row horizontal slide on mobile)    */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 no-scrollbar sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pb-0">

        {/* Card 1: Kehadiran Bulan Ini */}
        <div className="min-w-[165px] shrink-0 snap-start sm:min-w-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[96px] sm:min-h-[110px] relative overflow-hidden transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Kehadiran Bulan Ini
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.presentCount}
            </div>
            <span className="text-[11px] font-semibold text-m3-primary">
              Sesi Mengajar Tercatat
            </span>
          </div>
        </div>

        {/* Card 2: Tingkat Kehadiran % */}
        <div className="min-w-[165px] shrink-0 snap-start sm:min-w-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[96px] sm:min-h-[110px] relative overflow-hidden transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Tingkat Kehadiran
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.attendanceRate}%
            </div>
            <span className="text-[11px] font-semibold text-m3-secondary">
              Kedisiplinan Asatidzah
            </span>
          </div>
        </div>

        {/* Card 3: Tepat Waktu */}
        <div className="min-w-[175px] shrink-0 snap-start sm:min-w-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[96px] sm:min-h-[110px] relative overflow-hidden transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Tepat Waktu
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-surfaceLow text-m3-primary border border-m3-outline flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.onTimeCount} <span className="text-xs font-medium text-m3-onSurfaceVariant">/ {stats.lateCount} Terlambat</span>
            </div>
            <span className="text-[11px] font-semibold text-m3-primary">
              Sebelum jam 07.30 WIB
            </span>
          </div>
        </div>

        {/* Card 4: Izin & Sakit */}
        <div className="min-w-[165px] shrink-0 snap-start sm:min-w-0 bg-m3-surface rounded-2xl p-3.5 sm:p-5 border border-m3-outline shadow-m3-1 flex flex-col justify-between min-h-[96px] sm:min-h-[110px] relative overflow-hidden transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-m3-onSurfaceVariant">
              Izin & Sakit
            </span>
            <div className="w-8 h-8 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums text-m3-onSurface">
              {stats.leaveCount}
            </div>
            <span className="text-[11px] font-semibold text-m3-tertiary">
              Pengajuan Dispensasi
            </span>
          </div>
        </div>

      </div>
        </>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 3. MULTI-TAB NAVIGATION BAR                                       */}
      {/* ----------------------------------------------------------------- */}
      {user?.role !== "pengajar_tahsina" && (
        <div className="flex items-center gap-2 border-b border-m3-outline overflow-x-auto no-scrollbar pb-2">

        <button
          onClick={() => setActiveTab("students")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "students"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Presensi Siswa</span>
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "history"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Riwayat Saya</span>
        </button>

        <button
          onClick={() => setActiveTab("leave")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "leave"
              ? "bg-mti-navy text-white shadow-m3-1"
              : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline hover:bg-m3-surfaceLow"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Pengajuan Izin</span>
        </button>

      </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 5. TAB 2: RIWAYAT PRESENSI SAYA                                    */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "history" && (
        <div className="space-y-4">

          {/* Toolbar Search & Filter */}
          <div className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">

              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari catatan / sesi / ustadz..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Filter Month */}
              <div>
                <select
                  value={historyFilterMonth}
                  onChange={(e) => setHistoryFilterMonth(Number(e.target.value))}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  {INDONESIAN_MONTHS.map((m, idx) => (
                    <option key={idx} value={idx}>
                      Bulan {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Year */}
              <div>
                <select
                  value={historyFilterYear}
                  onChange={(e) => setHistoryFilterYear(Number(e.target.value))}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value={2025}>Tahun 2025</option>
                  <option value={2026}>Tahun 2026</option>
                  <option value={2027}>Tahun 2027</option>
                </select>
              </div>

              {/* Filter Status */}
              <div>
                <select
                  value={historyFilterStatus}
                  onChange={(e) => setHistoryFilterStatus(e.target.value)}
                  className="w-full py-2 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="hadir">Hadir</option>
                  <option value="terlambat">Terlambat</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                </select>
              </div>

            </div>

            <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant pt-1 tabular-nums">
              <span>
                Menampilkan <strong className="text-m3-onSurface">{filteredHistory.length}</strong> Riwayat Presensi
              </span>
              {(historySearch || historyFilterStatus !== "all") && (
                <button
                  onClick={() => {
                    setHistorySearch("");
                    setHistoryFilterStatus("all");
                  }}
                  className="text-m3-error font-semibold hover:underline cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          {/* Records Table & Cards */}
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 bg-m3-surfaceLow border border-m3-outline rounded-2xl" />
              ))}
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
              <CalendarCheck className="w-12 h-12 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-base">
                Tidak Ada Riwayat Presensi
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Belum ada data presensi yang sesuai dengan filter bulan atau kata kunci pencarian antum.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedRecord(item);
                    setIsDetailModalOpen(true);
                  }}
                  className="bg-m3-surface rounded-2xl p-4 sm:p-5 border border-m3-outline shadow-m3-1 hover:shadow-m3-2 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 cursor-pointer group"
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    {/* Status Icon */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        item.status === "hadir"
                          ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                          : item.status === "terlambat"
                          ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                          : item.status === "izin"
                          ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                          : "bg-m3-errorContainer text-m3-onErrorContainer"
                      }`}
                    >
                      {item.status === "hadir" ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : item.status === "terlambat" ? (
                        <Clock className="w-5 h-5" />
                      ) : item.status === "izin" ? (
                        <FileText className="w-5 h-5" />
                      ) : (
                        <AlertTriangle className="w-5 h-5" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-m3-onSurface text-sm sm:text-base tabular-nums">
                          {formatIndonesianDate(item.date)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            item.status === "hadir"
                              ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                              : item.status === "terlambat"
                              ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                              : item.status === "izin"
                              ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                              : "bg-m3-errorContainer text-m3-onErrorContainer"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-m3-onSurfaceVariant flex-wrap font-medium">
                        <span className="flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {item.time || "07.30 WIB"}
                        </span>
                        <span>&bull;</span>
                        <span>{item.session || "Sesi Mengajar"}</span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-m3-onSurfaceVariant" />
                          {item.location || "Kampus Sahil"}
                        </span>
                      </div>

                      {item.note && (
                        <p className="text-xs text-m3-onSurfaceVariant italic pt-0.5 line-clamp-1">
                          Catatan: &quot;{item.note}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div
                    className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto sm:self-center shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="sm:hidden text-[11px] font-medium text-m3-onSurfaceVariant">
                      Ketuk kartu untuk rincian
                    </span>
                    <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedRecord(item);
                        setIsDetailModalOpen(true);
                      }}
                      className="p-2 bg-m3-surfaceLow hover:bg-m3-primaryContainer text-m3-onSurfaceVariant hover:text-m3-onPrimaryContainer border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                      title="Lihat Detail"
                    >
                      <Eye className="w-4 h-4" />
                      <span className="hidden sm:inline">Detail</span>
                    </button>

                    <button
                      onClick={() => {
                        setEditForm({
                          id: item.id || "",
                          status: (item.status as any) || "hadir",
                          time: item.time || "07.30 WIB",
                          session: item.session || "Sesi Mengajar",
                          note: item.note || "",
                          location: item.location || "Kampus Sahil",
                        });
                        setIsEditModalOpen(true);
                      }}
                      className="p-2 bg-m3-surfaceLow hover:bg-m3-tertiaryContainer text-m3-onSurfaceVariant hover:text-m3-onTertiaryContainer border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                      title="Edit Presensi"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>

                    <button
                      onClick={() => {
                        setRecordToDelete(item);
                        setIsDeleteModalOpen(true);
                      }}
                      className="p-2 bg-m3-surfaceLow hover:bg-m3-errorContainer text-m3-onSurfaceVariant hover:text-m3-onErrorContainer border border-m3-outline rounded-xl text-xs font-semibold transition cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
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
      {/* 6. TAB 3: PRESENSI & KEPULANGAN SISWA (INPUT & MONITORING)        */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "students" && (
        <div className="space-y-4">
          {/* Class, Date, & Session Switcher Card */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="p-2.5 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                        <UserCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-m3-onSurface text-base sm:text-lg">
                            {isSDClass
                              ? "Presensi & Kepulangan Siswa SD"
                              : isMTIClass
                              ? "Presensi Tatap Muka & Triangulasi MTI"
                              : isTahsinaClass
                              ? "Absensi & Capaian Tahsina"
                              : "Presensi Kehadiran Siswa"}
                          </h3>
                          {isSDClass ? (
                            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                              Khusus SD Sahabat Ilmu (Kedatangan & Kepulangan)
                            </span>
                          ) : isMTIClass ? (
                            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                              Triangulasi MTI (Kelas Offline + Mandiri/Online)
                            </span>
                          ) : (
                            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                              {selectedMonitorClass}
                            </span>
                          )}
                          {user?.role === "admin" ? (
                            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-errorContainer text-m3-onErrorContainer">
                              Administrator (Akses Penuh)
                            </span>
                          ) : canEditStudentAttendance ? (
                            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                              {isMTIClass
                                ? `Pengajar MTI (${mtiTargetSubjects.join(", ") || selectedMonitorDayName})`
                                : isTahsinaClass
                                ? "Pengajar Tahsina"
                                : `Wali Kelas (${selectedMonitorClass})`}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Mode Pantau (Guru)
                            </span>
                          )}
                          {isSelectedMonitorSunday ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                              Libur ({selectedMonitorDayName})
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                              {selectedMonitorDayName}
                            </span>
                          )}
                        </div>
                        <p className="hidden sm:block text-xs text-m3-onSurfaceVariant">
                          {isSDClass
                            ? "Catat presensi kehadiran pagi dan status kepulangan siswa SD secara langsung melalui portal."
                            : isMTIClass
                            ? "Ustadz pengajar hari ini mencatat siapa yang benar-benar hadir fisik di kelas, sementara absensi mandiri/online santri tetap terbaca otomatis untuk triangulasi."
                            : "Catat dan perbarui status kehadiran KBM siswa secara langsung melalui portal."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Class & Date Selectors & Export */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {user?.role === "pengajar_tahsina" ? (
                      <div className="inline-flex p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline gap-1">
                        {[
                          { value: "Tahsina - Pra I'dad A", label: "Pra I'dad A (Senin & Jumat)" },
                          { value: "Tahsina - Pra I'dad B", label: "Pra I'dad B (Rabu & Kamis)" },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setSelectedMonitorClass(opt.value);
                              setStudentSession("masuk");
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                              normalizeClassName(selectedMonitorClass) === opt.value
                                ? "bg-mti-navy text-white shadow-m3-1"
                                : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div>
                        <select
                          value={selectedMonitorClass}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedMonitorClass(val);
                            if (!val.startsWith("SD") && !val.includes("SD")) {
                              setStudentSession("masuk");
                            }
                          }}
                          className="py-2.5 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                        >
                          {KATEGORI_SEKOLAH.filter((c) => c !== "Lainnya").flatMap((cat) =>
                            getClassesForCategory(cat)
                              .filter((cls) => cls !== "Lainnya")
                              .map((cls) => (
                                <option key={`${cat}-${cls}`} value={cls}>
                                  {cls} ({cat})
                                </option>
                              ))
                          )}
                        </select>
                      </div>
                    )}

                    <div>
                      <input
                        type="date"
                        value={selectedMonitorDate}
                        onChange={(e) => setSelectedMonitorDate(e.target.value)}
                        className="py-2.5 px-3 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none cursor-pointer"
                      />
                    </div>

                    <button
                      onClick={exportStudentExcel}
                      className="px-3.5 py-2.5 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border border-m3-outline"
                      title="Unduh Rekap Siswa Kelas"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-m3-secondary" />
                      <span className="hidden sm:inline">Unduh Excel</span>
                    </button>
                  </div>
                </div>

                {/* Quick-Select Kelas MTI yang Diajar pada Tanggal Terpilih */}
                {myMtiClassesOnDate.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap bg-m3-secondaryContainer/40 border border-m3-outline p-3 rounded-xl">
                    <span className="text-xs font-semibold text-m3-onSurface">
                      Jadwal MTI Antum ({selectedMonitorDayName}):
                    </span>
                    {Array.from(new Map(myMtiClassesOnDate.map((m) => [m.className, m])).values()).map((slot) => (
                      <button
                        key={slot.className}
                        type="button"
                        onClick={() => {
                          setSelectedMonitorClass(slot.className);
                          setStudentSession("masuk");
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                          normalizeClassName(selectedMonitorClass) === slot.className
                            ? "bg-mti-navy text-white border-mti-navy shadow-m3-1"
                            : "bg-m3-surface text-m3-onSurface border-m3-outline hover:bg-m3-surfaceLow"
                        }`}
                      >
                        {slot.className} &bull; {slot.subject}
                      </button>
                    ))}
                  </div>
                )}

                {/* Session Switcher & Action Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">

                  {/* Session Selector Pills */}
                  {isSDClass ? (
                    <div className="inline-flex p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline self-start">
                      <button
                        onClick={() => setStudentSession("masuk")}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                          studentSession === "masuk"
                            ? "bg-m3-surface text-m3-primary shadow-m3-1"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Presensi Masuk (Pagi)</span>
                      </button>

                      <button
                        onClick={() => setStudentSession("pulang")}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                          studentSession === "pulang"
                            ? "bg-m3-surface text-m3-secondary shadow-m3-1"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Presensi Kepulangan (Siang/Sore)</span>
                      </button>
                    </div>
                  ) : isMTIClass ? (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-xl text-xs font-semibold self-start">
                      <Users className="w-4 h-4" />
                      <span>Absen Fisik Kelas MTI + Triangulasi Online</span>
                    </div>
                  ) : (
                    <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl text-xs font-semibold self-start">
                      <LogIn className="w-4 h-4" />
                      <span>Presensi Kehadiran Siswa</span>
                    </div>
                  )}

                  {/* Batch Action Buttons & Save CTA / Read-Only Banner */}
                  {canEditStudentAttendance ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      {isMTIClass ? (
                        <>
                          <button
                            onClick={() => handleSetAllMtiOfflineStatus("hadir_kelas", false)}
                            className="px-3 py-2 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Set Semua Hadir di Kelas</span>
                          </button>
                          <button
                            onClick={() => handleSetAllMtiOfflineStatus("alpa", true)}
                            className="px-3 py-2 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                            title="Tandai santri yang belum diceklist sebagai tidak hadir fisik di kelas (Alpa)"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Tandai Sisa sebagai Alpa Fisik</span>
                          </button>
                        </>
                      ) : (!isSDClass || studentSession === "masuk") ? (
                        <button
                          onClick={() => handleSetAllStudentsStatus("hadir")}
                          className="px-3 py-2 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Set Semua Hadir</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSetAllStudentsDeparture("pulang")}
                          className="px-3 py-2 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Car className="w-3.5 h-3.5" />
                          <span>Set Semua Pulang</span>
                        </button>
                      )}

                      <button
                        onClick={handleSaveStudentAttendance}
                        disabled={savingStudentAttendance || studentList.length === 0}
                        className="px-4 py-2 bg-mti-navy hover:opacity-95 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer shadow-m3-1"
                      >
                        {savingStudentAttendance ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>
                              {isMTIClass
                                ? "Simpan Presensi Tatap Muka MTI"
                                : `Simpan Presensi ${(!isSDClass || studentSession === "masuk") ? "Kehadiran" : "Kepulangan"}`}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-xl text-xs font-semibold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        {isMTIClass
                          ? `Mode Pantau: Pengisian presensi fisik ${selectedMonitorClass} khusus untuk Ustadz pengajar pada hari ${selectedMonitorDayName} & Admin.`
                          : `Mode Pantau (Read-Only): Input & simpan presensi khusus untuk Wali Kelas ${selectedMonitorClass} & Admin.`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Mini KPI Bar for Student Status (1-row horizontal slide on mobile) */}
                {isMTIClass ? (
                  <div className="flex overflow-x-auto snap-x snap-mandatory gap-2 pt-1 pb-1 no-scrollbar sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-visible sm:pb-0 tabular-nums">
                    <div className="min-w-[100px] shrink-0 snap-start sm:min-w-0 bg-m3-surfaceLow py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Total Santri</span>
                      <span className="text-base font-bold text-m3-onSurface">{studentStats.total}</span>
                    </div>
                    <div className="min-w-[115px] shrink-0 snap-start sm:min-w-0 bg-m3-secondaryContainer/60 py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSecondaryContainer font-semibold block">Hadir Fisik</span>
                      <span className="text-base font-bold text-m3-onSecondaryContainer">{studentStats.offlineHadir}</span>
                    </div>
                    <div className="min-w-[115px] shrink-0 snap-start sm:min-w-0 bg-m3-primaryContainer/60 py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onPrimaryContainer font-semibold block">Mandiri/Online</span>
                      <span className="text-base font-bold text-m3-onPrimaryContainer">{studentStats.selfOnline}</span>
                    </div>
                    <div className="min-w-[115px] shrink-0 snap-start sm:min-w-0 bg-m3-secondaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSecondaryContainer font-semibold block">Terverifikasi</span>
                      <span className="text-base font-bold text-m3-onSecondaryContainer">{studentStats.verifiedBoth}</span>
                    </div>
                    <div className="min-w-[105px] shrink-0 snap-start sm:min-w-0 bg-m3-primaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onPrimaryContainer font-semibold block">Hanya Online</span>
                      <span className="text-base font-bold text-m3-onPrimaryContainer">{studentStats.onlineOnly}</span>
                    </div>
                    <div className="min-w-[115px] shrink-0 snap-start sm:min-w-0 bg-m3-errorContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onErrorContainer font-semibold block">Izin/Sakit/Alpa</span>
                      <span className="text-base font-bold text-m3-onErrorContainer">
                        {studentStats.izin + studentStats.sakit + studentStats.alpa}
                      </span>
                    </div>
                  </div>
                ) : (!isSDClass || studentSession === "masuk") ? (
                  <div className="flex overflow-x-auto snap-x snap-mandatory gap-2 pt-1 pb-1 no-scrollbar sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:overflow-visible sm:pb-0 tabular-nums">
                    <div className="min-w-[92px] shrink-0 snap-start sm:min-w-0 bg-m3-surfaceLow py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Total</span>
                      <span className="text-base font-bold text-m3-onSurface">{studentStats.total}</span>
                    </div>
                    <div className="min-w-[84px] shrink-0 snap-start sm:min-w-0 bg-m3-secondaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSecondaryContainer font-semibold block">Hadir</span>
                      <span className="text-base font-bold text-m3-onSecondaryContainer">{studentStats.hadir}</span>
                    </div>
                    <div className="min-w-[96px] shrink-0 snap-start sm:min-w-0 bg-m3-tertiaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onTertiaryContainer font-semibold block">Terlambat</span>
                      <span className="text-base font-bold text-m3-onTertiaryContainer">{studentStats.terlambat}</span>
                    </div>
                    <div className="min-w-[78px] shrink-0 snap-start sm:min-w-0 bg-m3-primaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onPrimaryContainer font-semibold block">Izin</span>
                      <span className="text-base font-bold text-m3-onPrimaryContainer">{studentStats.izin}</span>
                    </div>
                    <div className="min-w-[82px] shrink-0 snap-start sm:min-w-0 bg-m3-errorContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onErrorContainer font-semibold block">Sakit</span>
                      <span className="text-base font-bold text-m3-onErrorContainer">{studentStats.sakit}</span>
                    </div>
                    <div className="min-w-[78px] shrink-0 snap-start sm:min-w-0 bg-m3-surfaceLow py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Alpa</span>
                      <span className="text-base font-bold text-m3-onSurface">{studentStats.alpa}</span>
                    </div>
                    <div className="min-w-[105px] shrink-0 snap-start sm:min-w-0 bg-m3-surfaceLow py-2 px-3 sm:p-2.5 rounded-xl border border-dashed border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Belum Absen</span>
                      <span className="text-base font-bold text-m3-onSurfaceVariant">{studentStats.belum}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex overflow-x-auto snap-x snap-mandatory gap-2 pt-1 pb-1 no-scrollbar sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 tabular-nums">
                    <div className="min-w-[96px] shrink-0 snap-start sm:min-w-0 bg-m3-surfaceLow py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSurfaceVariant font-semibold block">Total Siswa</span>
                      <span className="text-base font-bold text-m3-onSurface">{studentDepartureStats.total}</span>
                    </div>
                    <div className="min-w-[125px] shrink-0 snap-start sm:min-w-0 bg-m3-secondaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onSecondaryContainer font-semibold block">Sudah Pulang</span>
                      <span className="text-base font-bold text-m3-onSecondaryContainer">{studentDepartureStats.pulang}</span>
                    </div>
                    <div className="min-w-[115px] shrink-0 snap-start sm:min-w-0 bg-m3-primaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onPrimaryContainer font-semibold block">Ekskul</span>
                      <span className="text-base font-bold text-m3-onPrimaryContainer">{studentDepartureStats.ekskul}</span>
                    </div>
                    <div className="min-w-[125px] shrink-0 snap-start sm:min-w-0 bg-m3-tertiaryContainer py-2 px-3 sm:p-2.5 rounded-xl border border-m3-outline text-center">
                      <span className="text-[11px] text-m3-onTertiaryContainer font-semibold block">Menunggu</span>
                      <span className="text-base font-bold text-m3-onTertiaryContainer">{studentDepartureStats.menunggu}</span>
                    </div>
                  </div>
                )}

                {/* Search Input for Student List */}
                <div className="relative pt-1">
                  <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama atau NIS siswa di kelas ini..."
                    value={studentMonitorSearch}
                    onChange={(e) => setStudentMonitorSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>
              </div>

          {/* Student Status List */}
          {loadingStudents ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-20 bg-m3-surfaceLow border border-m3-outline rounded-2xl" />
              ))}
            </div>
          ) : filteredStudentList.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
              <Users className="w-12 h-12 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-base">
                Tidak Ada Data Siswa
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Belum ada siswa terdaftar pada kelas <strong>{selectedMonitorClass}</strong> atau tidak sesuai dengan kata kunci pencarian.
              </p>
            </div>
          ) : (
            <div className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden shadow-m3-1 divide-y divide-m3-outline">
              {filteredStudentList.map((student, idx) => (
                <div
                  key={student.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-m3-surfaceLow transition"
                >
                  {/* Student Info */}
                  <div className="flex items-start gap-3 min-w-0 lg:w-1/3">
                    <div className="w-8 h-8 rounded-full bg-m3-surfaceLow border border-m3-outline text-m3-onSurfaceVariant font-semibold tabular-nums text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-m3-onSurface text-sm truncate">
                        {student.name}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-m3-onSurfaceVariant flex-wrap">
                        <span className="font-mono tabular-nums">ID: {student.username}</span>
                        <span>&bull;</span>
                        <span>{student.className}</span>
                      </div>

                      {/* Summary status tag (Session + Kehadiran side-by-side) */}
                      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-semibold flex-wrap">
                        {student.session && (
                          <span className="px-2 py-0.5 rounded-md bg-m3-secondaryContainer/60 text-m3-onSecondaryContainer font-medium">
                            {student.session}
                          </span>
                        )}
                        {isMTIClass ? (
                          <>
                            {(() => {
                              const tri = getTriangulationBadgeMeta(student.triangulation || "belum", student.selfStatus);
                              return (
                                <span className={`px-2 py-0.5 rounded-md border ${tri.badgeClass}`}>
                                  {tri.label}
                                </span>
                              );
                            })()}
                            <span
                              className={`px-2 py-0.5 rounded-md border tabular-nums ${
                                student.selfStatus === "hadir_rekaman" || student.selfStatus === "hadir_mandiri"
                                  ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-outline"
                                  : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
                              }`}
                            >
                              {student.selfStatus === "hadir_rekaman"
                                ? `Rekaman (${student.selfTime || "-"})`
                                : student.selfStatus === "hadir_mandiri"
                                ? `Mandiri (${student.selfTime || "-"})`
                                : "Mandiri: Belum"}
                            </span>
                            {student.offlineMarkedBy && (
                              <span className="text-[11px] text-m3-onSurfaceVariant font-medium">
                                &bull; Diabsen: {student.offlineMarkedBy}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className={`px-2 py-0.5 rounded-md tabular-nums ${
                              student.status === "hadir"
                                ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                : student.status === "terlambat"
                                ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                : student.status === "izin"
                                ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                : student.status === "sakit"
                                ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                : "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                            }`}>
                              {selectedMonitorClass.startsWith("SD") ? "Masuk: " : "Kehadiran: "}{student.status ? student.status.toUpperCase() : "BELUM"} ({student.time || "-"})
                            </span>

                            {selectedMonitorClass.startsWith("SD") && (
                              <span className={`px-2 py-0.5 rounded-md tabular-nums ${
                                student.departureStatus === "pulang" || student.departureStatus === "dijemput"
                                  ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                  : student.departureStatus === "ekskul"
                                  ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                  : student.departureStatus === "menunggu"
                                  ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                  : "bg-m3-surfaceLow text-m3-onSurfaceVariant"
                              }`}>
                                Pulang: {student.departureStatus ? (student.departureStatus === "pulang" ? "SUDAH PULANG" : student.departureStatus.toUpperCase()) : "BELUM PULANG"} ({student.departureTime || "-"})
                              </span>
                            )}

                            {isTahsinaClass && (student.tahsinMaterial || student.tahsinPages || student.tahsinGrade) && (
                              <span className="px-2 py-0.5 rounded-md bg-m3-primaryContainer/60 text-m3-onPrimaryContainer border border-m3-outline text-[11px] font-medium">
                                {[
                                  student.tahsinMaterial,
                                  student.tahsinPages ? `${student.tahsinPages}` : "",
                                  student.tahsinGrade ? `Nilai: ${student.tahsinGrade}` : "",
                                ]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Status Selector & Inputs */}
                  {canEditStudentAttendance ? (
                    isMTIClass ? (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 lg:justify-end">
                        {/* MTI Offline Classroom Attendance Buttons */}
                        <div className="inline-flex p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline flex-wrap gap-1">
                          {[
                            { key: "hadir_kelas", label: "Hadir di Kelas", color: "text-m3-onSecondaryContainer bg-m3-secondaryContainer border-m3-outline" },
                            { key: "izin", label: "Izin", color: "text-m3-onPrimaryContainer bg-m3-primaryContainer border-m3-outline" },
                            { key: "sakit", label: "Sakit", color: "text-m3-onErrorContainer bg-m3-errorContainer border-m3-outline" },
                            { key: "alpa", label: "Tidak di Kelas", color: "text-m3-onSurface bg-m3-surface border-m3-outline" },
                          ].map((st) => (
                            <button
                              key={st.key}
                              type="button"
                              onClick={() => handleUpdateStudentField(student.id, "offlineStatus", st.key)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                student.offlineStatus === st.key
                                  ? `${st.color} shadow-m3-1 border`
                                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        {/* Catatan Kelas Ustadz */}
                        <div className="w-full sm:w-48">
                          <input
                            type="text"
                            placeholder="Catatan kelas (opsional)..."
                            value={student.offlineNote || ""}
                            onChange={(e) => handleUpdateStudentField(student.id, "offlineNote", e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none"
                          />
                        </div>
                      </div>
                    ) : studentSession === "masuk" ? (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 lg:justify-end">
                        {/* Status Buttons */}
                        <div className="inline-flex p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline flex-wrap gap-1">
                          {[
                            { key: "hadir", label: "Hadir", color: "text-m3-onSecondaryContainer bg-m3-secondaryContainer border-m3-outline" },
                            { key: "terlambat", label: "Terlambat", color: "text-m3-onTertiaryContainer bg-m3-tertiaryContainer border-m3-outline" },
                            { key: "izin", label: "Izin", color: "text-m3-onPrimaryContainer bg-m3-primaryContainer border-m3-outline" },
                            { key: "sakit", label: "Sakit", color: "text-m3-onErrorContainer bg-m3-errorContainer border-m3-outline" },
                            { key: "alpa", label: "Alpa", color: "text-m3-onSurface bg-m3-surface border-m3-outline" },
                          ].map((st) => (
                            <button
                              key={st.key}
                              onClick={() => handleUpdateStudentField(student.id, "status", st.key)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                student.status === st.key
                                  ? `${st.color} shadow-m3-1 border`
                                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        {/* Jam Masuk & Catatan Masuk (1 baris) */}
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <div className="w-24 shrink-0">
                            <input
                              type="text"
                              placeholder="Jam (WIB)"
                              value={student.time === "-" ? "" : student.time || ""}
                              onChange={(e) => handleUpdateStudentField(student.id, "time", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-mono tabular-nums text-m3-onSurface outline-none"
                            />
                          </div>

                          <div className="flex-1 min-w-0 sm:w-44 sm:flex-initial">
                            <input
                              type="text"
                              placeholder="Catatan / Keterangan..."
                              value={student.note || ""}
                              onChange={(e) => handleUpdateStudentField(student.id, "note", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none"
                            />
                          </div>
                        </div>

                        {/* Capaian Tahsin Harian (Khusus Tahsina - 1 baris) */}
                        {isTahsinaClass && (
                          <div className="grid grid-cols-12 gap-1.5 w-full pt-1.5 border-t border-m3-outline/50 mt-0.5">
                            <input
                              type="text"
                              placeholder="Bacaan / Jilid..."
                              value={student.tahsinMaterial || ""}
                              onChange={(e) => handleUpdateStudentField(student.id, "tahsinMaterial", e.target.value)}
                              className="col-span-5 px-2 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none min-w-0"
                            />
                            <input
                              type="text"
                              placeholder="Jml Hal"
                              value={student.tahsinPages || ""}
                              onChange={(e) => handleUpdateStudentField(student.id, "tahsinPages", e.target.value)}
                              className="col-span-3 px-2 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none min-w-0"
                            />
                            <select
                              value={student.tahsinGrade || ""}
                              onChange={(e) => handleUpdateStudentField(student.id, "tahsinGrade", e.target.value)}
                              className="col-span-4 px-1.5 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-medium text-m3-onSurface outline-none cursor-pointer min-w-0"
                            >
                              <option value="">Nilai</option>
                              <option value="Mumtaz (A)">Mumtaz (A)</option>
                              <option value="Jayyid Jiddan (B+)">Jayyid Jiddan (B+)</option>
                              <option value="Jayyid (B)">Jayyid (B)</option>
                              <option value="Maqbul (C)">Maqbul (C)</option>
                              <option value="Perlu Pengulangan">Ulang</option>
                            </select>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 lg:justify-end">
                        {/* Departure Status Buttons */}
                        <div className="inline-flex p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline flex-wrap gap-1">
                          {[
                            { key: "pulang", label: "Sudah Pulang", color: "text-m3-onSecondaryContainer bg-m3-secondaryContainer border-m3-outline" },
                            { key: "dijemput", label: "Dijemput Wali", color: "text-m3-onSecondaryContainer bg-m3-secondaryContainer border-m3-outline" },
                            { key: "ekskul", label: "Ekskul/Les", color: "text-m3-onPrimaryContainer bg-m3-primaryContainer border-m3-outline" },
                            { key: "menunggu", label: "Menunggu", color: "text-m3-onTertiaryContainer bg-m3-tertiaryContainer border-m3-outline" },
                            { key: "belum_pulang", label: "Belum Pulang", color: "text-m3-onSurface bg-m3-surface border-m3-outline" },
                          ].map((st) => (
                            <button
                              key={st.key}
                              onClick={() => handleUpdateStudentField(student.id, "departureStatus", st.key)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                student.departureStatus === st.key
                                  ? `${st.color} shadow-m3-1 border`
                                  : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        {/* Jam Pulang */}
                        <div className="w-28">
                          <input
                            type="text"
                            placeholder="Jam Pulang"
                            value={student.departureTime === "-" ? "" : student.departureTime || ""}
                            onChange={(e) => handleUpdateStudentField(student.id, "departureTime", e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs font-mono tabular-nums text-m3-onSurface outline-none"
                          />
                        </div>

                        {/* Catatan Penjemput */}
                        <div className="w-full sm:w-44">
                          <input
                            type="text"
                            placeholder="Penjemput / Keterangan..."
                            value={student.departureNote || ""}
                            onChange={(e) => handleUpdateStudentField(student.id, "departureNote", e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-m3-surfaceLow border border-m3-outline rounded-lg text-base sm:text-xs text-m3-onSurface outline-none"
                          />
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 lg:justify-end text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums border ${
                          student.status === "hadir"
                            ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-outline"
                            : student.status === "terlambat"
                            ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-outline"
                            : student.status === "izin"
                            ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-outline"
                            : student.status === "sakit"
                            ? "bg-m3-errorContainer text-m3-onErrorContainer border-m3-outline"
                            : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
                        }`}>
                          Kehadiran: {student.status ? student.status.toUpperCase() : "BELUM"} {student.time && student.time !== "-" ? `(${student.time})` : ""}
                        </span>
                        {isSDClass && (
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums border ${
                            student.departureStatus === "pulang" || student.departureStatus === "dijemput"
                              ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-outline"
                              : student.departureStatus === "ekskul"
                              ? "bg-m3-primaryContainer text-m3-onPrimaryContainer border-m3-outline"
                              : student.departureStatus === "menunggu"
                              ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer border-m3-outline"
                              : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
                          }`}>
                            Kepulangan: {student.departureStatus ? (student.departureStatus === "pulang" ? "SUDAH PULANG" : student.departureStatus.toUpperCase()) : "BELUM PULANG"} {student.departureTime && student.departureTime !== "-" ? `(${student.departureTime})` : ""}
                          </span>
                        )}
                      </div>
                      {student.note && (
                        <div className="text-m3-onSurfaceVariant italic text-xs bg-m3-surfaceLow px-2.5 py-1 rounded-lg border border-m3-outline">
                          Catatan: &ldquo;{student.note}&rdquo;
                        </div>
                      )}
                      {student.departureNote && (
                        <div className="text-m3-onSurfaceVariant italic text-xs bg-m3-surfaceLow px-2.5 py-1 rounded-lg border border-m3-outline">
                          Penjemput: &ldquo;{student.departureNote}&rdquo;
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 7. TAB 4: PENGAJUAN CUTI & IZIN ASATIDZAH                          */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "leave" && (
        <div className="space-y-6">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1">
            <div className="space-y-1">
              <h3 className="font-bold text-m3-onSurface text-base sm:text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-m3-tertiary" />
                Riwayat Pengajuan Dispensasi & Cuti Mengajar
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant">
                Kelola perizinan syar&apos;i, safari dakwah, atau cuti berhalangan mengajar.
              </p>
            </div>

            <button
              onClick={() => setIsLeaveModalOpen(true)}
              className="px-4 py-2.5 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-m3-1 cursor-pointer self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Pengajuan Baru</span>
            </button>
          </div>

          {/* Leave Requests Feed */}
          {leaveRequests.length === 0 ? (
            <div className="p-12 text-center bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 space-y-3">
              <FileText className="w-12 h-12 text-m3-onSurfaceVariant/40 mx-auto" />
              <h3 className="font-bold text-m3-onSurface text-base">
                Belum Ada Pengajuan Izin
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                Antum belum memiliki riwayat pengajuan izin atau cuti mengajar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leaveRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                      {req.reason}
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        req.status === "approved"
                          ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                          : req.status === "rejected"
                          ? "bg-m3-errorContainer text-m3-onErrorContainer"
                          : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                      }`}
                    >
                      {req.status === "approved"
                        ? "Disetujui"
                        : req.status === "rejected"
                        ? "Ditolak"
                        : "Menunggu Verifikasi"}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="font-bold text-m3-onSurface text-sm tabular-nums">
                      Periode: {formatIndonesianDate(req.startDate)}
                      {req.startDate !== req.endDate && ` s/d ${formatIndonesianDate(req.endDate)}`}
                    </h4>
                    <p className="text-xs text-m3-onSurfaceVariant bg-m3-surfaceLow p-3 rounded-xl border border-m3-outline">
                      {req.description}
                    </p>
                  </div>

                  {req.substituteTeacher && req.substituteTeacher !== "-" && (
                    <div className="text-[11px] text-m3-onSurfaceVariant">
                      Ustadz Badal / Pengganti: <strong className="text-m3-onSurface">{req.substituteTeacher}</strong>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: CHECK-IN / PRESENSI MANDIRI DIALOG                           */}
      {/* ===================================================================== */}
      {isCheckInModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="absen-checkin-modal-title"
          className="fixed inset-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">

            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="absen-checkin-modal-title" className="font-bold text-m3-onSurface text-base">
                    Tandai Kehadiran Mengajar
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant tabular-nums">
                    {todayWIBName}, {formatIndonesianDate(todayWIBDateStr)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog presensi"
                onClick={() => setIsCheckInModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {todayRecord && (
              <div className="p-3 rounded-xl bg-m3-secondaryContainer border border-m3-outline text-m3-onSecondaryContainer text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Presensi hari ini sudah tercatat (<strong>{todayRecord.status?.toUpperCase()}</strong> pukul <strong className="tabular-nums">{todayRecord.time}</strong>). Menyimpan formulir ini akan <strong>memperbarui</strong> catatan presensi hari ini.
                </span>
              </div>
            )}

            <form onSubmit={handleSaveCheckInForm} className="space-y-3.5">
              {/* Status Selector */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Status Kehadiran <span className="text-m3-error">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckInForm({ ...checkInForm, status: "hadir" })}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition border cursor-pointer ${
                      checkInForm.status === "hadir"
                        ? "bg-m3-secondary text-white border-m3-secondary"
                        : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline"
                    }`}
                  >
                    Hadir (Tepat Waktu)
                  </button>

                  <button
                    type="button"
                    onClick={() => setCheckInForm({ ...checkInForm, status: "terlambat" })}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition border cursor-pointer ${
                      checkInForm.status === "terlambat"
                        ? "bg-m3-tertiary text-white border-m3-tertiary"
                        : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline"
                    }`}
                  >
                    Terlambat
                  </button>

                  <button
                    type="button"
                    onClick={() => setCheckInForm({ ...checkInForm, status: "izin" })}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition border cursor-pointer ${
                      checkInForm.status === "izin"
                        ? "bg-mti-navy text-white border-mti-navy"
                        : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline"
                    }`}
                  >
                    Izin Syar&apos;i
                  </button>

                  <button
                    type="button"
                    onClick={() => setCheckInForm({ ...checkInForm, status: "sakit" })}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition border cursor-pointer ${
                      checkInForm.status === "sakit"
                        ? "bg-m3-error text-white border-m3-error"
                        : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline"
                    }`}
                  >
                    Sakit
                  </button>
                </div>
              </div>

              {/* Sesi Mengajar */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Sesi Mengajar
                </label>
                <select
                  value={checkInForm.session}
                  onChange={(e) => setCheckInForm({ ...checkInForm, session: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value="Sesi Mengajar & Wali Kelas SD">Sesi Mengajar & Wali Kelas SD</option>
                  <option value="Sesi Pagi (SD Sahabat Ilmu)">Sesi Pagi (SD Sahabat Ilmu)</option>
                  <option value="Sesi Pagi (SMA)">Sesi Pagi (SMA)</option>
                  <option value="Sesi Malam (MTI/Marwah)">Sesi Malam (MTI/Marwah)</option>
                  <option value="Sesi Diniyyah Subuh">Sesi Diniyyah Subuh</option>
                  <option value="Sesi Kuttab & TK">Sesi Kuttab & TK</option>
                  <option value="Agenda Akhir Pekan / Dauroh">Agenda Akhir Pekan / Dauroh</option>
                  <option value="Full Day Mengajar">Full Day Mengajar</option>
                </select>
              </div>

              {/* Catatan / Keterangan */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Catatan / Keterangan (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Hadir di kelas tepat waktu / Izin ada keperluan mendesak..."
                  value={checkInForm.note}
                  onChange={(e) => setCheckInForm({ ...checkInForm, note: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsCheckInModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAttendance}
                  className="px-5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {savingAttendance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{todayRecord ? "Perbarui Presensi" : "Simpan Presensi"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: FORM PENGAJUAN IZIN / CUTI                                   */}
      {/* ===================================================================== */}
      {isLeaveModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="absen-leave-modal-title"
          className="fixed inset-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4 max-h-[88vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="absen-leave-modal-title" className="font-bold text-m3-onSurface text-base">
                    Pengajuan Izin / Cuti Mengajar
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant">
                    Formulir resmi perizinan asatidzah Sahil
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog pengajuan izin"
                onClick={() => setIsLeaveModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLeaveRequest} className="space-y-3.5">
              {/* Date Range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Tanggal Mulai <span className="text-m3-error">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                    Tanggal Selesai <span className="text-m3-error">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveForm.endDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                  />
                </div>
              </div>

              {/* Kategori Izin */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Kategori Izin <span className="text-m3-error">*</span>
                </label>
                <select
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value="Sakit">Sakit</option>
                  <option value="Izin Syar'i">Izin Syar&apos;i</option>
                  <option value="Tugas Dakwah">Tugas Dakwah / Safari</option>
                  <option value="Keperluan Mendesak / Keluarga">Keperluan Mendesak / Keluarga</option>
                  <option value="Cuti Terjadwal">Cuti Terjadwal</option>
                </select>
              </div>

              {/* Ustadz Pengganti / Badal */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Ustadz Badal / Pengganti (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Ust. Dzulfikar / Badal Mandiri"
                  value={leaveForm.substituteTeacher}
                  onChange={(e) => setLeaveForm({ ...leaveForm, substituteTeacher: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Keterangan */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Keterangan & Alasan Pengajuan <span className="text-m3-error">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Tuliskan alasan lengkap perizinan..."
                  value={leaveForm.description}
                  onChange={(e) => setLeaveForm({ ...leaveForm, description: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingLeave}
                  className="px-5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {submittingLeave && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Kirim Pengajuan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: RINCIAN LENGKAP PRESENSI (DETAIL MODAL)                      */}
      {/* ===================================================================== */}
      {isDetailModalOpen && selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="absen-detail-modal-title"
          className="fixed inset-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="absen-detail-modal-title" className="font-bold text-m3-onSurface text-base">
                    Rincian Presensi Mengajar
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant">
                    Informasi detail kehadiran asatidzah
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian presensi"
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs bg-m3-surfaceLow p-4 rounded-xl border border-m3-outline">
              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Nama Pengajar</span>
                <span className="font-bold text-m3-onSurface text-sm">
                  {selectedRecord.teacherName || canonicalTeacher}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Tanggal KBM</span>
                <span className="font-semibold tabular-nums text-m3-onSurface">
                  {formatIndonesianDate(selectedRecord.date)}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Jam Presensi</span>
                <span className="font-semibold tabular-nums text-m3-primary font-mono">
                  {selectedRecord.time || "07.30 WIB"}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Status</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                    selectedRecord.status === "hadir"
                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                      : selectedRecord.status === "terlambat"
                      ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                      : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                  }`}
                >
                  {selectedRecord.status}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-m3-outline">
                <span className="text-m3-onSurfaceVariant font-semibold">Lokasi</span>
                <span className="font-semibold text-m3-onSurface">
                  {selectedRecord.location || "Kampus Sahil"}
                </span>
              </div>

              <div>
                <span className="text-m3-onSurfaceVariant font-semibold block mb-1">Catatan:</span>
                <p className="p-2.5 bg-m3-surface rounded-xl border border-m3-outline italic text-m3-onSurface">
                  {selectedRecord.note || "Tidak ada catatan tambahan."}
                </p>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-m3-outline">
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setEditForm({
                    id: selectedRecord.id || "",
                    status: (selectedRecord.status as any) || "hadir",
                    time: selectedRecord.time || "07.30 WIB",
                    session: selectedRecord.session || "Sesi Mengajar",
                    note: selectedRecord.note || "",
                    location: selectedRecord.location || "Kampus Sahil",
                  });
                  setIsEditModalOpen(true);
                }}
                className="px-4 py-2 bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Presensi Ini</span>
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
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: EDIT PRESENSI USTADZ                                         */}
      {/* ===================================================================== */}
      {isEditModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="absen-edit-modal-title"
          className="fixed inset-0 z-[250] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="absen-edit-modal-title" className="font-bold text-m3-onSurface text-base">
                    Edit Catatan Presensi
                  </h3>
                  <p className="text-[11px] text-m3-onSurfaceVariant">
                    Perbarui status atau keterangan kehadiran
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup editor presensi"
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditForm} className="space-y-3.5">
              {/* Status */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Status <span className="text-m3-error">*</span>
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                >
                  <option value="hadir">Hadir (Tepat Waktu)</option>
                  <option value="terlambat">Terlambat</option>
                  <option value="izin">Izin Syar&apos;i</option>
                  <option value="sakit">Sakit</option>
                </select>
              </div>

              {/* Time */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Jam Presensi <span className="text-m3-error">*</span>
                </label>
                <input
                  type="text"
                  value={editForm.time}
                  onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Sesi */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Sesi Mengajar
                </label>
                <input
                  type="text"
                  value={editForm.session}
                  onChange={(e) => setEditForm({ ...editForm, session: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Catatan */}
              <div>
                <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                  Catatan Keterangan
                </label>
                <textarea
                  rows={2}
                  value={editForm.note}
                  onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-medium text-m3-onSurface outline-none"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAttendance}
                  className="px-5 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl text-xs font-semibold shadow-m3-1 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {savingAttendance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Perbarui Presensi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: KONFIRMASI HAPUS RECORD                                      */}
      {/* ===================================================================== */}
      {isDeleteModalOpen && recordToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="absen-delete-modal-title"
          className="fixed inset-0 z-[260] bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-m3-3 border border-m3-outline space-y-4 text-center">

            <div className="w-12 h-12 rounded-2xl bg-m3-errorContainer text-m3-onErrorContainer mx-auto flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 id="absen-delete-modal-title" className="font-bold text-m3-onSurface text-base">
                Hapus Data Presensi?
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant">
                Apakah antum yakin ingin menghapus data presensi tanggal <strong className="tabular-nums">{formatIndonesianDate(recordToDelete.date)}</strong>? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setRecordToDelete(null);
                }}
                disabled={savingAttendance}
                className="w-1/2 py-2.5 bg-m3-surfaceLow hover:bg-m3-surfaceContainer text-m3-onSurface border border-m3-outline text-xs font-semibold rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={savingAttendance}
                className="w-1/2 py-2.5 bg-m3-error hover:opacity-95 text-white text-xs font-semibold rounded-xl shadow-m3-1 transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingAttendance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Ya, Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
