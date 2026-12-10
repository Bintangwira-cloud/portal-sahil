"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { getCachedReferenceDataAction } from "@/app/actions/cached-data-actions";
import { useSearchParams } from "next/navigation";
import { getDb } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  Activity,
  Users,
  UserCheck,
  FileText,
  Calendar,
  Clock,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit2,
  Save,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  UserX,
  ShieldAlert,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Coffee,
  BookOpen,
  Layers,
  GraduationCap,
  Check,
  Bell,
  BellOff,
  FileSpreadsheet,
  ChevronDown,
  Info,
  Megaphone,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import * as XLSX from "xlsx";
import {
  MATA_PELAJARAN,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  KELAS_SD,
  KELAS_TK,
  HARI,
  normalizeClassName,
  normalizeTeacherName,
  getCategoryFromClassName,
  DAFTAR_ASATIDZAH_STANDAR,
} from "@/lib/constants";
import { getWIBDate, getWIBDateString, getWIBDayName } from "@/lib/utils/date";
import { isMtiOrMarwahClass, resolveMtiAttendanceRecord, getTriangulationBadgeMeta } from "@/lib/utils/mti-attendance";
import {
  createUserAction,
  updateUserAction,
  deleteUserAction,
  toggleUserReminderAction,
} from "@/app/actions/user-actions";
import {
  STANDARDIZED_ROLE_OPTIONS,
  STANDARDIZED_ROLE_FILTER_OPTIONS,
  getStandardRoleLabel,
  getRoleBadgeTheme,
} from "@/lib/utils/role";
import { Attendance, LeaveRequest, User as UserType } from "@/types";
import { AdminTausiyahManager } from "@/components/AdminTausiyahManager";
import { SlidingSegmentedTabs } from "@/components/ui/SlidingSegmentedTabs";

type TabMode = "overview" | "guru" | "siswa" | "tausiyah" | "users";
type StudentSubTab = "attendance" | "leaves";

export default function DataKehadiranCommandCenter() {
  const { user } = useAuth();
  const toast = useToast();
  const searchParams = useSearchParams();
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabMode>("overview");

  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    if (tabParam === "tausiyah") setActiveTab("tausiyah");
    else if (tabParam === "guru") setActiveTab("guru");
    else if (tabParam === "siswa") setActiveTab("siswa");
    else if (tabParam === "users") setActiveTab("users");
  }, [searchParams]);

  // Global Loading State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Live Clock
  const [currentTimeStr, setCurrentTimeStr] = useState("");

  // Master Data Collections
  const [usersList, setUsersList] = useState<any[]>([]);
  const [schedulesList, setSchedulesList] = useState<any[]>([]);
  const [teacherAttendances, setTeacherAttendances] = useState<any[]>([]);
  const [studentAttendances, setStudentAttendances] = useState<any[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);

  // ---------------------------------------------------------------------------
  // TAB 2: GURU ATTENDANCE CONTROLS
  // ---------------------------------------------------------------------------
  const [guruFilterDate, setGuruFilterDate] = useState(getWIBDateString());
  const [guruFilterStatus, setGuruFilterStatus] = useState<"ALL" | "HADIR" | "IZIN" | "BELUM">("ALL");
  const [guruSearch, setGuruSearch] = useState("");
  const [isGuruModalOpen, setIsGuruModalOpen] = useState(false);
  const [guruModalData, setGuruModalData] = useState({
    teacherId: "",
    teacherName: "",
    status: "hadir",
    time: "07:30",
    note: "",
    session: "Sesi Pagi",
  });

  // ---------------------------------------------------------------------------
  // TAB 3: SISWA ATTENDANCE & LEAVES CONTROLS
  // ---------------------------------------------------------------------------
  const [siswaSubTab, setSiswaSubTab] = useState<StudentSubTab>("attendance");
  const [siswaFilterCategory, setSiswaFilterCategory] = useState("all");
  const [siswaFilterClass, setSiswaFilterClass] = useState("all");
  const [siswaFilterStatus, setSiswaFilterStatus] = useState("all");
  const [siswaFilterDate, setSiswaFilterDate] = useState(getWIBDateString());
  const [siswaSearch, setSiswaSearch] = useState("");
  const [siswaMonth, setSiswaMonth] = useState(getWIBDate().getMonth() + 1);
  const [siswaYear, setSiswaYear] = useState(getWIBDate().getFullYear());

  // Siswa Modals
  const [isSiswaAttModalOpen, setIsSiswaAttModalOpen] = useState(false);
  const [siswaAttFormData, setSiswaAttFormData] = useState({
    studentId: "",
    date: getWIBDateString(),
    time: "07:30",
    status: "hadir",
    note: "",
  });

  // Edit Existing Student Attendance State
  const [editingStudentAttendance, setEditingStudentAttendance] = useState<any | null>(null);
  const [editStudentStatus, setEditStudentStatus] = useState<string>("hadir");
  const [editStudentNote, setEditStudentNote] = useState<string>("");
  const [editStudentTime, setEditStudentTime] = useState<string>("");
  const [isSavingStudentEdit, setIsSavingStudentEdit] = useState(false);

  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveFormData, setLeaveFormData] = useState({
    studentId: "",
    type: "izin",
    startDate: getWIBDateString(),
    endDate: getWIBDateString(),
    reason: "",
  });

  // ---------------------------------------------------------------------------
  // TAB 4: USERS MANAGEMENT CONTROLS
  // ---------------------------------------------------------------------------
  const [userFilterRole, setUserFilterRole] = useState("all");
  const [userFilterCategory, setUserFilterCategory] = useState("all");
  const [userFilterClass, setUserFilterClass] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const userPageSize = 12;

  // User Modals State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [userActionLoading, setUserActionLoading] = useState(false);
  const [userFormData, setUserFormData] = useState({
    name: "",
    username: "",
    password: "",
    role: "siswa" as "admin" | "guru" | "wali_kelas" | "siswa" | "wali_murid",
    category: "SMA",
    className: getClassesForCategory("SMA")[0] || "",
    receiveReminders: true,
    isTahfidz: false,
    isWaliKelas: false,
    waliKelasFor: "",
  });

  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [editUserFormError, setEditUserFormError] = useState<string | null>(null);

  const [editingUser, setEditingUser] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    name: "",
    username: "",
    password: "",
    role: "siswa" as "admin" | "guru" | "wali_kelas" | "siswa" | "wali_murid",
    category: "SMA",
    className: getClassesForCategory("SMA")[0] || "",
    receiveReminders: true,
    isTahfidz: false,
    isWaliKelas: false,
    waliKelasFor: "",
  });

  const [resettingUser, setResettingUser] = useState<any>(null);
  const [newPasswordValue, setNewPasswordValue] = useState("");
  const [showPasswordText, setShowPasswordText] = useState(false);

  // ---------------------------------------------------------------------------
  // INITIALIZATION & REALTIME CLOCK
  // ---------------------------------------------------------------------------
  useEffect(() => {
    setIsMounted(true);
    const updateTime = () => {
      const wib = getWIBDate();
      const h = String(wib.getHours()).padStart(2, "0");
      const m = String(wib.getMinutes()).padStart(2, "0");
      const s = String(wib.getSeconds()).padStart(2, "0");
      setCurrentTimeStr(`${h}:${m}:${s} WIB`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (editingStudentAttendance) {
        setEditingStudentAttendance(null);
      } else if (isLeaveModalOpen) {
        setIsLeaveModalOpen(false);
      } else if (isSiswaAttModalOpen) {
        setIsSiswaAttModalOpen(false);
      } else if (isGuruModalOpen) {
        setIsGuruModalOpen(false);
      } else if (resettingUser) {
        setResettingUser(null);
      } else if (editingUser) {
        setEditingUser(null);
      } else if (isAddUserOpen) {
        setIsAddUserOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    editingStudentAttendance,
    isLeaveModalOpen,
    isSiswaAttModalOpen,
    isGuruModalOpen,
    resettingUser,
    editingUser,
    isAddUserOpen,
  ]);

  // ---------------------------------------------------------------------------
  // FETCH ALL DATA (UNIFIED AGGREGATION)
  // ---------------------------------------------------------------------------
  const fetchAllData = async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      // 1. Fetch Users
      const uSnap = await getDocs(collection(db, "users"));
      const uList = uSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setUsersList(uList);

      // 2. Fetch Schedules via Vercel cache
      const refRes = await getCachedReferenceDataAction(["schedules"]);
      const sList = refRes.success && refRes.data?.schedules ? refRes.data.schedules : [];
      setSchedulesList(sList);

      // 3. Fetch Teacher Attendance (Last 60 Days)
      const gSnap = await getDocs(
        query(collection(db, "teacher_attendance"), orderBy("timestamp", "desc"), limit(500))
      );
      const gList = gSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setTeacherAttendances(gList);

      // 4. Fetch Student Attendance (Last 60 Days)
      const aSnap = await getDocs(
        query(collection(db, "attendance"), orderBy("timestamp", "desc"), limit(1000))
      );
      const aList = aSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setStudentAttendances(aList);

      // 5. Fetch Leave Requests (Safe query to include records with timestamp or createdAt)
      const lSnap = await getDocs(
        query(collection(db, "leave_requests"), limit(500))
      );
      const lList = lSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.createdAt || b.timestamp || 0) - (a.createdAt || a.timestamp || 0));
      setLeaveRequests(lList);
    } catch (err) {
      console.error("Gagal memuat data kehadiran:", err);
      toast?.error("Gagal menyinkronkan data kehadiran.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchAllData();
  };

  // ---------------------------------------------------------------------------
  // COMPUTED: OVERVIEW KPI & CHARTS
  // ---------------------------------------------------------------------------
  const totalSiswa = useMemo(() => usersList.filter((u) => u.role === "siswa").length, [usersList]);
  const totalGuru = useMemo(() => usersList.filter((u) => u.role === "guru").length, [usersList]);

  const todayStr = getWIBDateString();
  const todayDayName = getWIBDayName();

  // Student Attendance Today
  const studentAttToday = useMemo(() => {
    return studentAttendances.filter((a) => a.date === todayStr);
  }, [studentAttendances, todayStr]);

  const studentHadirTodayCount = useMemo(() => {
    return studentAttToday.filter((a) => a.status === "hadir" || a.status === "terlambat").length;
  }, [studentAttToday]);

  const studentIzinTodayCount = useMemo(() => {
    return studentAttToday.filter((a) => a.status === "izin" || a.status === "sakit").length;
  }, [studentAttToday]);

  // Teacher Attendance Today
  const teacherAttToday = useMemo(() => {
    return teacherAttendances.filter((a) => a.date === todayStr);
  }, [teacherAttendances, todayStr]);

  const teacherHadirTodayCount = useMemo(() => {
    return teacherAttToday.filter((a) => a.status === "hadir" || a.status === "terlambat").length;
  }, [teacherAttToday]);

  const teacherIzinTodayCount = useMemo(() => {
    return teacherAttToday.filter((a) => a.status === "izin" || a.status === "sakit").length;
  }, [teacherAttToday]);

  // Scheduled Teachers Today from Schedules
  const scheduledTeachersToday = useMemo(() => {
    const set = new Set<string>();
    schedulesList.forEach((sch) => {
      if (sch.hari === todayDayName && sch.slots) {
        Object.values(sch.slots).forEach((s: any) => {
          if (s && s.teacher && s.teacher !== "-" && s.teacher.trim() !== "") {
            const norm = normalizeTeacherName(s.teacher);
            if (norm !== "-") set.add(norm);
          }
        });
      }
    });
    return Array.from(set);
  }, [schedulesList, todayDayName]);

  // Attendance by Jenjang Today
  const jenjangAttendanceToday = useMemo(() => {
    const categories = ["SMA", "MTI", "Marwah", "SD", "TK", "Tahsina"];
    return categories.map((cat) => {
      const catStudents = usersList.filter(
        (u) => u.role === "siswa" && (u.category === cat || getCategoryFromClassName(u.className || "") === cat)
      );
      const catStudentIds = new Set(catStudents.map((u) => u.id));
      const presentCount = studentAttToday.filter(
        (a) => catStudentIds.has(a.studentId) && (a.status === "hadir" || a.status === "terlambat")
      ).length;
      const totalInCat = catStudents.length;
      const pct = totalInCat > 0 ? Math.round((presentCount / totalInCat) * 100) : 0;

      return {
        category: cat,
        present: presentCount,
        total: totalInCat,
        percentage: pct,
      };
    });
  }, [usersList, studentAttToday]);

  // Attendance Trend (Last 7 Days)
  const attendanceTrendData = useMemo(() => {
    const days: any[] = [];
    const baseDate = getWIBDate();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(d.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${dt}`;
      const dayLabel = `${d.getDate()}/${d.getMonth() + 1}`;

      const sHadir = studentAttendances.filter(
        (a) => a.date === dateStr && (a.status === "hadir" || a.status === "terlambat")
      ).length;
      const gHadir = teacherAttendances.filter(
        (a) => a.date === dateStr && (a.status === "hadir" || a.status === "terlambat")
      ).length;

      days.push({
        date: dateStr,
        label: dayLabel,
        SiswaHadir: sHadir,
        GuruHadir: gHadir,
      });
    }

    return days;
  }, [studentAttendances, teacherAttendances]);

  // ---------------------------------------------------------------------------
  // TAB 2 COMPUTED: GURU ATTENDANCE ANALYSIS
  // ---------------------------------------------------------------------------
  const guruDateInfo = useMemo(() => {
    if (!guruFilterDate) return { dayName: "Senin", formatted: "" };
    const [y, m, d] = guruFilterDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayIdx = dateObj.getDay();
    const HARI_MAP = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const dayName = HARI_MAP[dayIdx] || "Senin";
    const formatted = dateObj.toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    return { dayName, formatted };
  }, [guruFilterDate]);

  // Shift date helper
  const shiftGuruDate = (days: number) => {
    const [y, m, d] = guruFilterDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + days);
    const newY = date.getFullYear();
    const newM = String(date.getMonth() + 1).padStart(2, "0");
    const newD = String(date.getDate()).padStart(2, "0");
    setGuruFilterDate(`${newY}-${newM}-${newD}`);
  };

  const guruDayRecords = useMemo(() => {
    return teacherAttendances.filter((a) => a.date === guruFilterDate);
  }, [teacherAttendances, guruFilterDate]);

  // Cross-reference teachers scheduled on guruFilterDate vs submitted attendance
  const guruScheduledList = useMemo(() => {
    const map = new Map<
      string,
      {
        teacherName: string;
        classes: string[];
        subjects: string[];
        slotsCount: number;
        attendanceRecord?: any;
        status: "HADIR" | "IZIN" | "BELUM";
      }
    >();

    // 1. Gather from schedule
    schedulesList.forEach((sch) => {
      if (sch.hari === guruDateInfo.dayName && sch.slots) {
        Object.values(sch.slots).forEach((s: any) => {
          if (s && s.teacher && s.teacher !== "-" && s.teacher.trim() !== "") {
            const canonical = normalizeTeacherName(s.teacher);
            if (canonical === "-") return;

            if (!map.has(canonical)) {
              map.set(canonical, {
                teacherName: canonical,
                classes: [],
                subjects: [],
                slotsCount: 0,
                status: "BELUM",
              });
            }

            const item = map.get(canonical)!;
            const cls = normalizeClassName(sch.angkatan || sch.className || "");
            if (cls && !item.classes.includes(cls)) item.classes.push(cls);
            if (s.subject && !item.subjects.includes(s.subject)) item.subjects.push(s.subject);
            item.slotsCount++;
          }
        });
      }
    });

    // 2. Cross-check with submitted attendances
    guruDayRecords.forEach((att) => {
      const canonical = normalizeTeacherName(att.teacherName || "");
      if (canonical !== "-") {
        if (!map.has(canonical)) {
          map.set(canonical, {
            teacherName: canonical,
            classes: [],
            subjects: [],
            slotsCount: 0,
            status: "HADIR",
          });
        }
        const item = map.get(canonical)!;
        item.attendanceRecord = att;
        const st = (att.status || "").toLowerCase();
        if (st === "hadir" || st === "terlambat") {
          item.status = "HADIR";
        } else if (st === "izin" || st === "sakit") {
          item.status = "IZIN";
        }
      }
    });

    let result = Array.from(map.values());

    // Filter by search
    if (guruSearch.trim()) {
      const q = guruSearch.toLowerCase();
      result = result.filter(
        (g) =>
          g.teacherName.toLowerCase().includes(q) ||
          g.subjects.some((s) => s.toLowerCase().includes(q)) ||
          g.classes.some((c) => c.toLowerCase().includes(q))
      );
    }

    // Filter by status tab
    if (guruFilterStatus !== "ALL") {
      result = result.filter((g) => g.status === guruFilterStatus);
    }

    return result;
  }, [schedulesList, guruDateInfo, guruDayRecords, guruSearch, guruFilterStatus]);

  // ---------------------------------------------------------------------------
  // TAB 3 COMPUTED: SISWA ATTENDANCE & LEAVES
  // ---------------------------------------------------------------------------
  const studentUsersMap = useMemo(() => {
    const map = new Map<string, any>();
    usersList
      .filter((u) => u.role === "siswa")
      .forEach((u) => {
        map.set(u.id, u);
      });
    return map;
  }, [usersList]);

  const filteredStudentAttendances = useMemo(() => {
    return studentAttendances.filter((att) => {
      const stUser = studentUsersMap.get(att.studentId);
      const studentName = (att.studentName || stUser?.name || "").toLowerCase();
      const rawClass = att.className || stUser?.className || "";
      const cat = att.category || stUser?.category || getCategoryFromClassName(rawClass);

      // Search Query
      if (siswaSearch.trim() && !studentName.includes(siswaSearch.toLowerCase())) {
        return false;
      }

      // Filter Category
      if (siswaFilterCategory !== "all" && cat !== siswaFilterCategory) {
        return false;
      }

      // Filter Class
      if (siswaFilterClass !== "all" && normalizeClassName(rawClass) !== normalizeClassName(siswaFilterClass)) {
        return false;
      }

      // Filter Status
      if (siswaFilterStatus !== "all" && att.status !== siswaFilterStatus) {
        return false;
      }

      // Filter Date
      if (siswaFilterDate && att.date !== siswaFilterDate) {
        return false;
      }

      return true;
    });
  }, [
    studentAttendances,
    studentUsersMap,
    siswaSearch,
    siswaFilterCategory,
    siswaFilterClass,
    siswaFilterStatus,
    siswaFilterDate,
  ]);

  const filteredLeaveRequests = useMemo(() => {
    return leaveRequests.filter((l) => {
      const stUser = studentUsersMap.get(l.studentId);
      const studentName = (l.studentName || stUser?.name || "").toLowerCase();
      const rawClass = l.className || stUser?.className || "";
      const cat = stUser?.category || getCategoryFromClassName(rawClass);

      if (siswaSearch.trim() && !studentName.includes(siswaSearch.toLowerCase())) {
        return false;
      }
      if (siswaFilterCategory !== "all" && cat !== siswaFilterCategory) {
        return false;
      }
      if (siswaFilterClass !== "all" && normalizeClassName(rawClass) !== normalizeClassName(siswaFilterClass)) {
        return false;
      }

      return true;
    });
  }, [leaveRequests, studentUsersMap, siswaSearch, siswaFilterCategory, siswaFilterClass]);

  // ---------------------------------------------------------------------------
  // TAB 4 COMPUTED: USERS MANAGEMENT
  // ---------------------------------------------------------------------------
  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const name = (u.name || "").toLowerCase();
      const username = (u.username || "").toLowerCase();
      const q = userSearch.toLowerCase();

      if (userSearch.trim() && !name.includes(q) && !username.includes(q)) {
        return false;
      }

      if (userFilterRole !== "all") {
        if (userFilterRole === "wali_kelas") {
          if (u.role !== "wali_kelas" && !u.isWaliKelas) return false;
        } else if (u.role !== userFilterRole) {
          return false;
        }
      }

      if (userFilterCategory !== "all") {
        const cat = u.category || getCategoryFromClassName(u.className || "");
        if (cat !== userFilterCategory) return false;
      }

      if (userFilterClass !== "all") {
        if (normalizeClassName(u.className || "") !== normalizeClassName(userFilterClass)) {
          return false;
        }
      }

      return true;
    });
  }, [usersList, userSearch, userFilterRole, userFilterCategory, userFilterClass]);

  const totalUserPages = Math.ceil(filteredUsers.length / userPageSize) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (userPage - 1) * userPageSize;
    return filteredUsers.slice(start, start + userPageSize);
  }, [filteredUsers, userPage, userPageSize]);

  // ---------------------------------------------------------------------------
  // HANDLERS: USER ACTIONS (CREATE, EDIT, DELETE, RESET PASSWORD)
  // ---------------------------------------------------------------------------
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    // Client-side validation
    if (userFormData.name.trim().length < 2) {
      setUserFormError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (userFormData.username.trim().length < 3) {
      setUserFormError("Username minimal 3 karakter (hanya huruf, angka, titik, underscore, atau strip).");
      return;
    }
    if (userFormData.password.length < 6) {
      setUserFormError("Password minimal 6 karakter demi keamanan akun.");
      return;
    }

    setUserActionLoading(true);
    try {
      const res = await createUserAction({
        name: userFormData.name.trim(),
        username: userFormData.username.trim(),
        password: userFormData.password,
        role: userFormData.role,
        category: userFormData.category,
        className: userFormData.className,
        receiveReminders: userFormData.receiveReminders,
        isTahfidz: userFormData.isTahfidz,
        isWaliKelas: Boolean(userFormData.isWaliKelas || userFormData.role === "wali_kelas"),
        waliKelasFor: userFormData.waliKelasFor || (userFormData.role === "wali_kelas" ? userFormData.className : ""),
      });

      if (res.success) {
        toast?.success(res.message || "Pengguna berhasil dibuat!");
        setIsAddUserOpen(false);
        setUserFormError(null);
        setUserFormData({
          name: "",
          username: "",
          password: "",
          role: "siswa",
          category: "SMA",
          className: getClassesForCategory("SMA")[0] || "",
          receiveReminders: true,
          isTahfidz: false,
          isWaliKelas: false,
          waliKelasFor: "",
        });
        fetchAllData();
      } else {
        setUserFormError(res.error || "Gagal membuat pengguna.");
        toast?.error(res.error || "Gagal membuat pengguna.");
      }
    } catch (err: any) {
      setUserFormError(err.message || "Terjadi kesalahan sistem.");
      toast?.error(err.message || "Terjadi kesalahan.");
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditUserFormError(null);

    if (editFormData.name.trim().length < 2) {
      setEditUserFormError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (editFormData.username.trim().length < 3) {
      setEditUserFormError("Username minimal 3 karakter.");
      return;
    }
    if (editFormData.password && editFormData.password.length < 6) {
      setEditUserFormError("Password baru minimal 6 karakter.");
      return;
    }

    setUserActionLoading(true);
    try {
      const res = await updateUserAction({
        id: editingUser.id,
        name: editFormData.name.trim(),
        username: editFormData.username.trim(),
        password: editFormData.password || undefined,
        role: editFormData.role,
        category: editFormData.category,
        className: editFormData.className,
        receiveReminders: editFormData.receiveReminders,
        isTahfidz: editFormData.isTahfidz,
        isWaliKelas: Boolean(editFormData.isWaliKelas || editFormData.role === "wali_kelas"),
        waliKelasFor: editFormData.waliKelasFor || (editFormData.role === "wali_kelas" ? editFormData.className : ""),
      });

      if (res.success) {
        toast?.success(res.message || "Pengguna berhasil diperbarui!");
        setEditingUser(null);
        setEditUserFormError(null);
        fetchAllData();
      } else {
        setEditUserFormError(res.error || "Gagal memperbarui pengguna.");
        toast?.error(res.error || "Gagal memperbarui pengguna.");
      }
    } catch (err: any) {
      setEditUserFormError(err.message || "Terjadi kesalahan sistem.");
      toast?.error(err.message || "Terjadi kesalahan.");
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus akun "${userName}"? Data yang sudah dihapus tidak dapat dipulihkan.`)) {
      return;
    }
    try {
      const res = await deleteUserAction(userId);
      if (res.success) {
        toast?.success(res.message || "Pengguna berhasil dihapus.");
        fetchAllData();
      } else {
        toast?.error(res.error || "Gagal menghapus pengguna.");
      }
    } catch (err: any) {
      toast?.error(err.message || "Terjadi kesalahan.");
    }
  };

  const handleToggleReminder = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await toggleUserReminderAction(userId, !currentStatus);
      if (res.success) {
        toast?.success(res.message || "Status pengingat berhasil diubah.");
        fetchAllData();
      } else {
        toast?.error(res.error || "Gagal mengubah pengingat.");
      }
    } catch (err: any) {
      toast?.error(err.message || "Terjadi kesalahan.");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingUser || !newPasswordValue.trim()) return;
    setUserActionLoading(true);
    try {
      const res = await updateUserAction({
        id: resettingUser.id,
        name: resettingUser.name,
        username: resettingUser.username,
        password: newPasswordValue.trim(),
        role: resettingUser.role,
        category: resettingUser.category,
        className: resettingUser.className,
        receiveReminders: resettingUser.receiveReminders,
        isTahfidz: resettingUser.isTahfidz,
      });

      if (res.success) {
        toast?.success(`Password untuk "${resettingUser.name}" berhasil direset.`);
        setResettingUser(null);
        setNewPasswordValue("");
        fetchAllData();
      } else {
        toast?.error(res.error || "Gagal mereset password.");
      }
    } catch (err: any) {
      toast?.error(err.message || "Terjadi kesalahan.");
    } finally {
      setUserActionLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // HANDLERS: STUDENT ATTENDANCE & LEAVES
  // ---------------------------------------------------------------------------
  const handleSaveSiswaAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db || !siswaAttFormData.studentId) return;

    const stUser = studentUsersMap.get(siswaAttFormData.studentId);
    if (!stUser) {
      toast?.error("Data siswa tidak ditemukan.");
      return;
    }

    try {
      await addDoc(collection(db, "attendance"), {
        studentId: stUser.id,
        studentName: stUser.name,
        className: stUser.className || "",
        category: stUser.category || getCategoryFromClassName(stUser.className || ""),
        date: siswaAttFormData.date,
        time: siswaAttFormData.time,
        status: siswaAttFormData.status,
        note: siswaAttFormData.note || "Input Manual Admin",
        location: "Ma'had Sahil (Admin Input)",
        timestamp: Date.now(),
      });

      toast?.success(`Absensi siswa "${stUser.name}" berhasil dicatat.`);
      setIsSiswaAttModalOpen(false);
      setSiswaAttFormData({
        studentId: "",
        date: getWIBDateString(),
        time: "07:30",
        status: "hadir",
        note: "",
      });
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menyimpan absensi siswa.");
    }
  };

  const handleOpenEditStudentAttendance = (att: any) => {
    const stUser = studentUsersMap.get(att.studentId);
    setEditingStudentAttendance({
      ...att,
      studentName: att.studentName || stUser?.name || "Siswa",
      className: att.className || stUser?.className || "-",
      category: att.category || stUser?.category || "SMA",
    });
    setEditStudentStatus(att.status || "hadir");
    setEditStudentNote(att.note || "");
    setEditStudentTime(att.time || "");
  };

  const handleSaveEditStudentAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudentAttendance) return;
    setIsSavingStudentEdit(true);

    try {
      const res = await fetch("/api/admin/attendance/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingStudentAttendance.id,
          studentId: editingStudentAttendance.studentId,
          studentName: editingStudentAttendance.studentName,
          className: editingStudentAttendance.className,
          category: editingStudentAttendance.category,
          date: editingStudentAttendance.date,
          status: editStudentStatus,
          note: editStudentNote,
          time: editStudentTime,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui status absensi siswa.");
      }

      toast?.success(data.message || "Status kehadiran siswa berhasil disimpan!");
      setEditingStudentAttendance(null);
      fetchAllData();
    } catch (err: any) {
      toast?.error(err.message || "Terjadi kesalahan saat menyimpan kehadiran.");
    } finally {
      setIsSavingStudentEdit(false);
    }
  };

  const handleApproveLeave = async (leaveId: string, status: "approved" | "rejected") => {
    const db = getDb();
    if (!db) return;
    try {
      const finalStatus = status === "approved" ? "disetujui" : "ditolak";
      const leaveDoc = leaveRequests.find((l) => l.id === leaveId);

      await updateDoc(doc(db, "leave_requests", leaveId), {
        status: finalStatus,
        approvedAt: Date.now(),
        approvedBy: user?.name || "Admin",
      });

      // Synchronize to attendance collection
      if (leaveDoc && leaveDoc.studentId && leaveDoc.startDate) {
        const sDate = new Date(leaveDoc.startDate);
        const eDate = new Date(leaveDoc.endDate || leaveDoc.startDate);
        const oneDayMs = 24 * 60 * 60 * 1000;
        const daysDiff = Math.max(0, Math.round((eDate.getTime() - sDate.getTime()) / oneDayMs));
        const daysCount = Math.min(daysDiff + 1, 30);

        const batch = writeBatch(db);
        for (let i = 0; i < daysCount; i++) {
          const curD = new Date(sDate.getTime() + i * oneDayMs);
          const y = curD.getFullYear();
          const m = String(curD.getMonth() + 1).padStart(2, "0");
          const d = String(curD.getDate()).padStart(2, "0");
          const dateStr = `${y}-${m}-${d}`;

          const attDocId = `${leaveDoc.studentId}_${dateStr}`;
          const attRef = doc(db, "attendance", attDocId);

          if (finalStatus === "disetujui") {
            const reasonType = (leaveDoc.reason || leaveDoc.type || "izin").toLowerCase();
            const attStatus = reasonType.includes("sakit") ? "sakit" : "izin";
            batch.set(attRef, {
              studentId: leaveDoc.studentId,
              studentName: leaveDoc.studentName || "",
              className: leaveDoc.className || "",
              category: leaveDoc.category || "",
              date: dateStr,
              status: attStatus,
              note: `[Disetujui Admin] ${leaveDoc.description || leaveDoc.reason || ""}`.trim(),
              time: "07:30",
              timestamp: Date.now(),
              markedBy: "admin",
              approvedBy: user?.name || "Admin",
            }, { merge: true });
          } else {
            // If rejected, remove any pending attendance created for this leave
            batch.delete(attRef);
          }
        }
        await batch.commit();
      }

      toast?.success(
        `Permohonan izin berhasil di-${status === "approved" ? "setujui" : "tolak"}.`
      );
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal memperbarui status permohonan izin.");
    }
  };

  const handleDeleteLeave = async (leaveId: string) => {
    if (!confirm("Hapus permohonan izin ini?")) return;
    const db = getDb();
    if (!db) return;
    try {
      const leaveDoc = leaveRequests.find((l) => l.id === leaveId);
      await deleteDoc(doc(db, "leave_requests", leaveId));

      // Also clean up any synced attendance doc if present
      if (leaveDoc && leaveDoc.studentId && leaveDoc.startDate) {
        const sDate = new Date(leaveDoc.startDate);
        const eDate = new Date(leaveDoc.endDate || leaveDoc.startDate);
        const oneDayMs = 24 * 60 * 60 * 1000;
        const daysDiff = Math.max(0, Math.round((eDate.getTime() - sDate.getTime()) / oneDayMs));
        const daysCount = Math.min(daysDiff + 1, 30);

        const batch = writeBatch(db);
        for (let i = 0; i < daysCount; i++) {
          const curD = new Date(sDate.getTime() + i * oneDayMs);
          const y = curD.getFullYear();
          const m = String(curD.getMonth() + 1).padStart(2, "0");
          const d = String(curD.getDate()).padStart(2, "0");
          const dateStr = `${y}-${m}-${d}`;
          batch.delete(doc(db, "attendance", `${leaveDoc.studentId}_${dateStr}`));
        }
        await batch.commit();
      }

      toast?.success("Permohonan izin berhasil dihapus.");
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menghapus izin.");
    }
  };

  // ---------------------------------------------------------------------------
  // HANDLERS: TEACHER ATTENDANCE (MANUAL RECORD)
  // ---------------------------------------------------------------------------
  const handleSaveGuruAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db || !guruModalData.teacherName) return;

    try {
      const canonicalTeacher = normalizeTeacherName(guruModalData.teacherName);
      await addDoc(collection(db, "teacher_attendance"), {
        teacherId: guruModalData.teacherId || "manual_admin",
        teacherName: canonicalTeacher,
        date: guruFilterDate,
        time: guruModalData.time,
        status: guruModalData.status,
        session: guruModalData.session,
        note: guruModalData.note || "Input Manual Admin",
        location: "Kampus Sahil",
        timestamp: Date.now(),
      });

      toast?.success(`Kehadiran Ustadz "${canonicalTeacher}" berhasil dicatat.`);
      setIsGuruModalOpen(false);
      setGuruModalData({
        teacherId: "",
        teacherName: "",
        status: "hadir",
        time: "07:30",
        note: "",
        session: "Sesi Pagi",
      });
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast?.error("Gagal menyimpan kehadiran guru.");
    }
  };

  // ---------------------------------------------------------------------------
  // EXPORT TO EXCEL HELPERS
  // ---------------------------------------------------------------------------
  const exportGuruAttendanceExcel = () => {
    const rows = guruScheduledList.map((g, idx) => ({
      No: idx + 1,
      "Nama Ustadz": g.teacherName,
      Tanggal: guruDateInfo.formatted,
      Status: g.status,
      "Jam Masuk": g.attendanceRecord?.time || "-",
      "Mata Pelajaran": g.subjects.join(", "),
      "Rombel / Kelas": g.classes.join(", "),
      Keterangan: g.attendanceRecord?.note || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Absensi Asatidzah");
    XLSX.writeFile(wb, `Rekap_Absensi_Guru_${guruFilterDate}.xlsx`);
    toast?.success("Rekap Absensi Ustadz berhasil diexport ke Excel.");
  };

  const exportStudentAttendanceExcel = () => {
    const rows = filteredStudentAttendances.map((a, idx) => {
      const stUser = studentUsersMap.get(a.studentId);
      return {
        No: idx + 1,
        "Nama Siswa": a.studentName || stUser?.name || "-",
        Kelas: a.className || stUser?.className || "-",
        Jenjang: a.category || stUser?.category || "-",
        Tanggal: a.date,
        Jam: a.time || "-",
        Status: a.status.toUpperCase(),
        Keterangan: a.note || "-",
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Absensi Siswa");
    XLSX.writeFile(wb, `Rekap_Absensi_Siswa_${siswaFilterDate || "Filtered"}.xlsx`);
    toast?.success("Rekap Absensi Siswa berhasil diexport ke Excel.");
  };

  if (!isMounted) return null;

  return (
    <div className="w-full space-y-6 pb-16">
      
      {/* ===================================================================== */}
      {/* 1. EXECUTIVE COMMAND HEADER BAR                                       */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline flex flex-col md:flex-row md:items-center justify-between gap-5 transition-colors">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
              Pusat Data &amp; Kehadiran
            </span>
            <span className="text-xs font-medium text-m3-onSurfaceVariant">
              • Ma&apos;had Sahil
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-m3-onSurface flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-mti-navy text-white flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            Data &amp; Kehadiran
          </h1>
          <p className="text-m3-onSurfaceVariant font-medium text-xs md:text-sm mt-1 max-w-2xl">
            Monitoring absensi guru, presensi siswa, izin cuti, dan akun pengguna.
          </p>
        </div>

        {/* Live Clock & Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 bg-m3-surfaceLow border border-m3-outline px-3.5 py-2 rounded-xl text-m3-onSurface">
            <Clock className="w-4 h-4 text-m3-primary" />
            <div className="flex flex-col">
              <span className="text-xs font-medium text-m3-onSurfaceVariant">Waktu Lokal</span>
              <span className="text-xs font-semibold font-mono tabular-nums text-m3-onSurface">{currentTimeStr || "Memuat..."}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={loading || refreshing}
            className="flex items-center gap-2 px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline rounded-xl font-semibold text-xs text-m3-onSurface transition-colors disabled:opacity-50 cursor-pointer"
            title="Muat ulang seluruh data kehadiran"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-m3-onSurfaceVariant ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Menyinkronkan..." : "Sinkronkan"}</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. PRIMARY TAB SWITCHER WITH SLIDING PILL                             */}
      {/* ===================================================================== */}
      <div className="border-b border-m3-outline pb-2">
        <SlidingSegmentedTabs<TabMode>
          activeId={activeTab}
          onChange={(id) => setActiveTab(id)}
          ariaLabel="Navigasi Pusat Data Kehadiran"
          tabs={[
            {
              id: "overview",
              label: "Ringkasan",
              icon: Activity,
            },
            {
              id: "guru",
              label: "Absensi Ustadz",
              icon: UserCheck,
              badge: (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
                  {teacherHadirTodayCount} Hadir
                </span>
              ),
            },
            {
              id: "siswa",
              label: "Absensi Siswa",
              icon: GraduationCap,
              badge: (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer tabular-nums">
                  {studentHadirTodayCount} Hadir
                </span>
              ),
            },
            {
              id: "tausiyah",
              label: "Tausiyah SMA",
              icon: Megaphone,
              pillClassName: "bg-m3-error text-white",
              badge: (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-errorContainer text-m3-onErrorContainer">
                  Khusus SMA
                </span>
              ),
            },
            {
              id: "users",
              label: "Akun Pengguna",
              icon: Users,
              badge: (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurface border border-m3-outline tabular-nums">
                  {usersList.length} Akun
                </span>
              ),
            },
          ]}
        />
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: OVERVIEW & ANALYTICS                                           */}
      {/* ===================================================================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          
          {/* KPI Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Total Siswa */}
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Total Siswa Aktif
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-onSurface mt-1 tabular-nums">
                  {totalSiswa} <span className="text-xs font-medium text-m3-onSurfaceVariant">Siswa</span>
                </h3>
                <span className="text-xs font-medium text-m3-primary mt-1 block">
                  SMA, MTI, Marwah, SD, TK
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
                <GraduationCap className="w-6 h-6" />
              </div>
            </div>

            {/* Card 2: Total Guru */}
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Asatidzah &amp; Pegawai
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-onSurface mt-1 tabular-nums">
                  {totalGuru} <span className="text-xs font-medium text-m3-onSurfaceVariant">Pengajar</span>
                </h3>
                <span className="text-xs font-medium text-m3-secondary mt-1 block">
                  Terdaftar di Database
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                <UserCheck className="w-6 h-6" />
              </div>
            </div>

            {/* Card 3: Kehadiran Siswa Hari Ini */}
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Presensi Siswa Hari Ini
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-primary mt-1 tabular-nums">
                  {studentHadirTodayCount}{" "}
                  <span className="text-xs font-medium text-m3-onSurfaceVariant">
                    / {totalSiswa > 0 ? `${Math.round((studentHadirTodayCount / totalSiswa) * 100)}%` : "-"}
                  </span>
                </h3>
                <span className="text-xs font-medium text-m3-primary mt-1 block tabular-nums">
                  {studentIzinTodayCount} Izin / Sakit
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            {/* Card 4: Kehadiran Guru Hari Ini */}
            <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline flex items-center justify-between transition-colors">
              <div>
                <span className="text-xs font-medium text-m3-onSurfaceVariant block">
                  Presensi Guru Hari Ini
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-m3-secondary mt-1 tabular-nums">
                  {teacherHadirTodayCount}{" "}
                  <span className="text-xs font-medium text-m3-onSurfaceVariant">
                    / {scheduledTeachersToday.length} Terjadwal
                  </span>
                </h3>
                <span className="text-xs font-medium text-m3-secondary mt-1 block tabular-nums">
                  {teacherIzinTodayCount} Izin / Sakit
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                <Coffee className="w-6 h-6" />
              </div>
            </div>

          </div>

          {/* Middle Row: Trend Chart + Jenjang Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Cols: 7-Day Attendance Trend Chart */}
            <div className="lg:col-span-2 bg-m3-surface rounded-2xl p-6 border border-m3-outline space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
                <div>
                  <h3 className="text-base font-bold text-m3-onSurface flex items-center gap-2">
                    <Activity className="w-4 h-4 text-m3-primary" />
                    Tren Kehadiran (7 Hari Terakhir)
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                    Grafik komparasi kehadiran siswa dan ustadz per tanggal aktif
                  </p>
                </div>
              </div>

              <div className="w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={attendanceTrendData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE3E8" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #DDE3E8",
                        backgroundColor: "#07364B",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: "10px", fontSize: "12px", fontWeight: "600" }} />
                    <Line
                      name="Siswa Hadir"
                      type="monotone"
                      dataKey="SiswaHadir"
                      stroke="#07364B"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#07364B" }}
                      activeDot={{ r: 5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      name="Guru Hadir"
                      type="monotone"
                      dataKey="GuruHadir"
                      stroke="#006B36"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#006B36" }}
                      activeDot={{ r: 5 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Right 1 Col: Kehadiran per Jenjang Hari Ini */}
            <div className="bg-m3-surface rounded-2xl p-6 border border-m3-outline space-y-4 flex flex-col justify-between transition-colors">
              <div>
                <div className="pb-3 border-b border-m3-outline flex items-center justify-between">
                  <h3 className="text-base font-bold text-m3-onSurface flex items-center gap-2">
                    <Layers className="w-4 h-4 text-m3-primary" />
                    Kehadiran per Jenjang
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                    Hari Ini
                  </span>
                </div>

                <div className="space-y-3.5 mt-4">
                  {jenjangAttendanceToday.map((j) => (
                    <div key={j.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-m3-onSurface">{j.category}</span>
                        <span className="text-m3-onSurfaceVariant tabular-nums">
                          {j.present}/{j.total} ({j.percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-m3-surfaceLow rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            j.percentage >= 80
                              ? "bg-m3-secondary"
                              : j.percentage >= 50
                              ? "bg-m3-primary"
                              : "bg-m3-tertiary"
                          }`}
                          style={{ width: `${Math.min(100, j.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-m3-outline flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab("siswa")}
                  className="text-m3-primary font-semibold hover:underline flex items-center gap-1 text-xs cursor-pointer"
                >
                  Buka Rincian Presensi Siswa <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

          {/* Bottom Quick Navigation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            
            <button
              type="button"
              onClick={() => setActiveTab("guru")}
              className="bg-m3-surface p-6 rounded-2xl border border-m3-outline hover:border-m3-secondary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center group-hover:bg-m3-secondary group-hover:text-m3-onSecondary transition-colors">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-base">Rekap Absen Ustadz</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Validasi jadwal &amp; kehadiran ustadz</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-secondary">
                Buka Tab Guru <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("siswa")}
              className="bg-m3-surface p-6 rounded-2xl border border-m3-outline hover:border-m3-primary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-xl bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center group-hover:bg-mti-navy group-hover:text-white transition-colors">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-base">Rekap Absen &amp; Izin Siswa</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Laporan kehadiran siswa &amp; persetujuan cuti</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-primary">
                Buka Tab Siswa <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className="bg-m3-surface p-6 rounded-2xl border border-m3-outline hover:border-m3-primary/50 transition-colors cursor-pointer group text-left"
            >
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-xl bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center justify-center group-hover:bg-m3-tertiary group-hover:text-white transition-colors">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-m3-onSurface text-base">Kelola Akun Pengguna</h4>
                  <p className="text-xs text-m3-onSurfaceVariant font-medium">Tambah, edit akun &amp; reset password</p>
                </div>
              </div>
              <div className="flex items-center text-xs font-semibold text-m3-tertiary">
                Buka Tab Pengguna <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </button>

          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: GURU ATTENDANCE CONTROLLER                                     */}
      {/* ===================================================================== */}
      {activeTab === "guru" && (
        <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Header Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            <div>
              <h3 className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-m3-secondary" />
                Kontrol &amp; Rekap Absensi Asatidzah
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                Sinkronisasi otomatis antara Jadwal Pelajaran ({guruDateInfo.dayName}) dengan absensi asatidzah
              </p>
            </div>

            {/* Actions: Date Picker & Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              
              {/* Date Nav */}
              <div className="flex items-center bg-m3-surfaceLow rounded-xl p-1 border border-m3-outline">
                <button
                  type="button"
                  onClick={() => shiftGuruDate(-1)}
                  aria-label="Hari Sebelumnya"
                  className="p-1.5 hover:bg-m3-surface rounded-lg transition-colors text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <input
                  type="date"
                  value={guruFilterDate}
                  onChange={(e) => setGuruFilterDate(e.target.value)}
                  className="bg-transparent font-semibold text-base sm:text-xs px-2 text-m3-onSurface outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => shiftGuruDate(1)}
                  aria-label="Hari Berikutnya"
                  className="p-1.5 hover:bg-m3-surface rounded-lg transition-colors text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setGuruFilterDate(getWIBDateString())}
                className="px-3 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface rounded-xl font-semibold text-xs transition-colors cursor-pointer border border-m3-outline"
              >
                Hari Ini
              </button>

              <button
                type="button"
                onClick={() => setIsGuruModalOpen(true)}
                className="px-3.5 py-2 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Input Absen Ustadz
              </button>

              <button
                type="button"
                onClick={exportGuruAttendanceExcel}
                className="px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline text-m3-onSurface rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-m3-secondary" /> Export Excel
              </button>
            </div>
          </div>

          {/* Status Tabs & Search Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(["ALL", "HADIR", "IZIN", "BELUM"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setGuruFilterStatus(st)}
                  className={`px-3.5 py-1.5 rounded-xl font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    guruFilterStatus === st
                      ? "bg-mti-navy text-white"
                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                  }`}
                >
                  {st === "ALL" && "Semua Guru"}
                  {st === "HADIR" && "Hadir"}
                  {st === "IZIN" && "Izin / Sakit"}
                  {st === "BELUM" && "Belum Absen"}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-m3-onSurfaceVariant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={guruSearch}
                onChange={(e) => setGuruSearch(e.target.value)}
                placeholder="Cari ustadz / mapel..."
                className="w-full pl-9 pr-3 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
              />
            </div>
          </div>

          {/* Guru Cross-Reference Attendance Table */}
          <div className="border border-m3-outline rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                  <tr>
                    <th className="py-3 px-4">Nama Asatidzah</th>
                    <th className="py-3 px-4">Mata Pelajaran Hari Ini</th>
                    <th className="py-3 px-4">Rombel Terjadwal</th>
                    <th className="py-3 px-4">Jam Masuk</th>
                    <th className="py-3 px-4">Status Kehadiran</th>
                    <th className="py-3 px-4">Keterangan / Lokasi</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {guruScheduledList.length > 0 ? (
                    guruScheduledList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-m3-surfaceLow transition-colors">
                        <td className="py-3 px-4 font-semibold text-m3-onSurface">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-mti-navy text-white font-semibold text-xs flex items-center justify-center shrink-0">
                              {item.teacherName.charAt(0)}
                            </div>
                            <span>{item.teacherName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-m3-onSurface">
                          <div className="flex flex-wrap gap-1">
                            {item.subjects.length > 0 ? (
                              item.subjects.map((sub, sIdx) => (
                                <span key={sIdx} className="px-2 py-0.5 rounded-md bg-m3-surfaceLow font-medium text-xs text-m3-onSurface border border-m3-outline">
                                  {sub}
                                </span>
                              ))
                            ) : (
                              <span className="text-m3-onSurfaceVariant italic">Tidak ada jadwal KBM</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">
                          {item.classes.length > 0 ? item.classes.join(", ") : "-"}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-m3-onSurface">
                          {item.attendanceRecord?.time || "-"}
                        </td>
                        <td className="py-3 px-4">
                          {item.status === "HADIR" && (
                            <span className="px-2.5 py-1 rounded-full font-semibold text-xs bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center gap-1 w-max">
                              <CheckCircle2 className="w-3 h-3" /> Hadir
                            </span>
                          )}
                          {item.status === "IZIN" && (
                            <span className="px-2.5 py-1 rounded-full font-semibold text-xs bg-m3-tertiaryContainer text-m3-onTertiaryContainer flex items-center gap-1 w-max">
                              <AlertTriangle className="w-3 h-3" /> Izin / Sakit
                            </span>
                          )}
                          {item.status === "BELUM" && (
                            <span className="px-2.5 py-1 rounded-full font-semibold text-xs bg-m3-errorContainer text-m3-onErrorContainer flex items-center gap-1 w-max">
                              <UserX className="w-3 h-3" /> Belum Absen
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">
                          {item.attendanceRecord?.note || item.attendanceRecord?.location || "-"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {item.status === "BELUM" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setGuruModalData({
                                  teacherId: "",
                                  teacherName: item.teacherName,
                                  status: "hadir",
                                  time: "07:30",
                                  note: "Input Manual oleh Admin",
                                  session: "Sesi Pagi",
                                });
                                setIsGuruModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-m3-secondaryContainer hover:bg-m3-secondaryContainer/80 text-m3-onSecondaryContainer font-semibold text-xs transition-colors cursor-pointer"
                            >
                              Rekam Hadir
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-m3-onSurfaceVariant">Tercatat</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                        Tidak ada data ustadz yang cocok dengan filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: SISWA ATTENDANCE & LEAVES                                      */}
      {/* ===================================================================== */}
      {activeTab === "siswa" && (
        <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Top Bar with Sub-Tab Switcher & Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            
            {/* Sub-tabs */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSiswaSubTab("attendance")}
                className={`px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer tabular-nums ${
                  siswaSubTab === "attendance"
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                }`}
              >
                Catatan Presensi Harian ({filteredStudentAttendances.length})
              </button>
              <button
                type="button"
                onClick={() => setSiswaSubTab("leaves")}
                className={`px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer tabular-nums ${
                  siswaSubTab === "leaves"
                    ? "bg-mti-navy text-white"
                    : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30 border border-m3-outline"
                }`}
              >
                Permohonan Izin / Cuti Siswa ({filteredLeaveRequests.length})
              </button>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {siswaSubTab === "attendance" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsSiswaAttModalOpen(true)}
                    className="px-3.5 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Input Absen Siswa
                  </button>
                  <button
                    type="button"
                    onClick={exportStudentAttendanceExcel}
                    className="px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 border border-m3-outline text-m3-onSurface rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-m3-primary" /> Export Excel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(true)}
                  className="px-3.5 py-2 bg-m3-tertiary hover:bg-m3-tertiary/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Ajukan Izin Siswa
                </button>
              )}
            </div>
          </div>

          {/* Multi-Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            
            {/* Filter Jenjang */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Jenjang
              </label>
              <select
                value={siswaFilterCategory}
                onChange={(e) => {
                  setSiswaFilterCategory(e.target.value);
                  setSiswaFilterClass("all");
                }}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Jenjang</option>
                {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Class */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Rombel / Kelas
              </label>
              <select
                value={siswaFilterClass}
                onChange={(e) => setSiswaFilterClass(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Kelas</option>
                {getClassesForCategory(siswaFilterCategory === "all" ? "SMA" : siswaFilterCategory).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Status (Only for attendance) */}
            {siswaSubTab === "attendance" && (
              <div>
                <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                  Status
                </label>
                <select
                  value={siswaFilterStatus}
                  onChange={(e) => setSiswaFilterStatus(e.target.value)}
                  className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                >
                  <option value="all">Semua Status</option>
                  <option value="hadir">Hadir</option>
                  <option value="terlambat">Terlambat</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="alpa">Alpa</option>
                </select>
              </div>
            )}

            {/* Filter Date */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={siswaFilterDate}
                onChange={(e) => setSiswaFilterDate(e.target.value)}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              />
            </div>

            {/* Search Input */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Cari Siswa
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={siswaSearch}
                  onChange={(e) => setSiswaSearch(e.target.value)}
                  placeholder="Nama siswa..."
                  className="w-full pl-8 pr-2 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>
            </div>

          </div>

          {/* SUB-VIEW 1: ATTENDANCE RECORDS TABLE */}
          {siswaSubTab === "attendance" && (
            <div className="border border-m3-outline rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                    <tr>
                      <th className="py-3 px-4">Nama Siswa</th>
                      <th className="py-3 px-4">Rombel Kelas</th>
                      <th className="py-3 px-4">Jenjang</th>
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Jam</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Keterangan</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-outline">
                    {filteredStudentAttendances.length > 0 ? (
                      filteredStudentAttendances.slice(0, 50).map((att) => {
                        const stUser = studentUsersMap.get(att.studentId);
                        const sName = att.studentName || stUser?.name || "Siswa";
                        const sClass = att.className || stUser?.className || "-";
                        const sCat = att.category || stUser?.category || "-";

                        return (
                          <tr key={att.id} className="hover:bg-m3-surfaceLow transition-colors">
                            <td className="py-3 px-4 font-semibold text-m3-onSurface">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold text-xs flex items-center justify-center shrink-0">
                                  {sName.charAt(0)}
                                </div>
                                <span>{sName}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-m3-onSurface font-medium">{sClass}</td>
                            <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">{sCat}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-m3-onSurface">{att.date}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-m3-onSurface">{att.time || "-"}</td>
                            <td className="py-3 px-4">
                              <div className="flex flex-col gap-1 items-start">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-semibold text-xs capitalize ${
                                    att.status === "hadir"
                                      ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                      : att.status === "hadir_rekaman"
                                      ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                      : att.status === "terlambat"
                                      ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                      : att.status === "izin" || att.status === "sakit"
                                      ? "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                                      : "bg-m3-errorContainer text-m3-onErrorContainer"
                                  }`}
                                >
                                  {att.status === "hadir_rekaman" ? "Hadir (Rekaman)" : att.status}
                                </span>
                                {isMtiOrMarwahClass(sClass, sCat) && (() => {
                                  const resolved = resolveMtiAttendanceRecord(att);
                                  const triMeta = getTriangulationBadgeMeta(resolved.triangulation, resolved.selfStatus);
                                  return (
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${triMeta.badgeClass}`}>
                                      {triMeta.shortLabel}
                                      {att.offlineMarkedBy ? ` • ${att.offlineMarkedBy}` : ""}
                                    </span>
                                  );
                                })()}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-m3-onSurfaceVariant max-w-xs truncate">{att.note || "-"}</td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditStudentAttendance(att)}
                                  aria-label="Edit Kehadiran Siswa"
                                  className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary rounded-lg transition-colors cursor-pointer"
                                  title="Edit Kehadiran Siswa"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirm(`Hapus catatan absensi ${sName}?`)) return;
                                    const db = getDb();
                                    if (!db) return;
                                    await deleteDoc(doc(db, "attendance", att.id));
                                    toast?.success("Catatan absensi dihapus.");
                                    fetchAllData();
                                  }}
                                  aria-label="Hapus Catatan Absensi"
                                  className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg transition-colors cursor-pointer"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                          Tidak ditemukan catatan presensi siswa yang cocok.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-VIEW 2: LEAVE REQUESTS & APPROVALS */}
          {siswaSubTab === "leaves" && (
            <div className="border border-m3-outline rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                    <tr>
                      <th className="py-3 px-4">Nama Siswa</th>
                      <th className="py-3 px-4">Kelas</th>
                      <th className="py-3 px-4">Jenis Izin</th>
                      <th className="py-3 px-4">Rentang Waktu</th>
                      <th className="py-3 px-4">Alasan &amp; Catatan</th>
                      <th className="py-3 px-4">Status Approval</th>
                      <th className="py-3 px-4 text-right">Aksi Persetujuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-outline">
                    {filteredLeaveRequests.length > 0 ? (
                      filteredLeaveRequests.map((l) => {
                        const stUser = studentUsersMap.get(l.studentId);
                        const sName = l.studentName || stUser?.name || "Siswa";
                        const sClass = l.className || stUser?.className || "-";
                        const isPending = !l.status || l.status === "pending";
                        const isApproved = l.status === "approved" || l.status === "disetujui";
                        const isRejected = l.status === "rejected" || l.status === "ditolak";

                        return (
                          <tr key={l.id} className="hover:bg-m3-surfaceLow transition-colors">
                            <td className="py-3 px-4 font-semibold text-m3-onSurface">{sName}</td>
                            <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">{sClass}</td>
                            <td className="py-3 px-4 font-semibold text-m3-onSurface capitalize">
                              {l.type || l.reason || "Izin"}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-m3-onSurfaceVariant">
                              {l.startDate} s.d {l.endDate || l.startDate}
                            </td>
                            <td className="py-3 px-4 text-m3-onSurfaceVariant max-w-xs truncate" title={l.description || l.reason || ""}>
                              {l.description || l.reason || "-"}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-semibold text-xs ${
                                  isApproved
                                    ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                    : isRejected
                                    ? "bg-m3-errorContainer text-m3-onErrorContainer"
                                    : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                                }`}
                              >
                                {isApproved ? "Disetujui" : isRejected ? "Ditolak" : "Pending"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleApproveLeave(l.id, "approved")}
                                      className="px-2.5 py-1 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                                      title="Setujui Izin"
                                    >
                                      Setujui
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleApproveLeave(l.id, "rejected")}
                                      className="px-2.5 py-1 bg-m3-errorContainer hover:bg-m3-errorContainer/80 text-m3-onErrorContainer font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                                      title="Tolak Izin"
                                    >
                                      Tolak
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLeave(l.id)}
                                  aria-label="Hapus Permohonan Izin"
                                  className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                          Tidak ada permohonan izin siswa.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: TAUSIYAH KEDISIPLINAN SANTRI SMA                               */}
      {/* ===================================================================== */}
      {activeTab === "tausiyah" && (
        <AdminTausiyahManager />
      )}

      {/* ===================================================================== */}
      {/* TAB 5: USERS & IDENTITIES MANAGEMENT                                 */}
      {/* ===================================================================== */}
      {activeTab === "users" && (
        <div className="bg-m3-surface rounded-2xl p-6 md:p-8 border border-m3-outline space-y-6 transition-colors">
          
          {/* Header & Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-m3-outline">
            <div>
              <h3 className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <Users className="w-5 h-5 text-m3-primary" />
                Manajemen Pengguna &amp; Identitas
              </h3>
              <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5">
                Kelola akun siswa, asatidzah, wali murid, reset password, dan status pengingat WA
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddUserOpen(true)}
                className="px-4 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tambah Pengguna Baru
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Filter Role */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Role Akun
              </label>
              <select
                value={userFilterRole}
                onChange={(e) => {
                  setUserFilterRole(e.target.value);
                  setUserPage(1);
                }}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                {STANDARDIZED_ROLE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Category */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Kategori Jenjang
              </label>
              <select
                value={userFilterCategory}
                onChange={(e) => {
                  setUserFilterCategory(e.target.value);
                  setUserFilterClass("all");
                  setUserPage(1);
                }}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Jenjang</option>
                {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Class */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Rombel Kelas
              </label>
              <select
                value={userFilterClass}
                onChange={(e) => {
                  setUserFilterClass(e.target.value);
                  setUserPage(1);
                }}
                className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
              >
                <option value="all">Semua Kelas</option>
                {getClassesForCategory(userFilterCategory === "all" ? "SMA" : userFilterCategory).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div>
              <label className="text-xs font-medium text-m3-onSurfaceVariant block mb-1">
                Pencarian Pengguna
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-m3-onSurfaceVariant absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Nama / Username..."
                  className="w-full pl-8 pr-2 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>
            </div>

          </div>

          {/* User Accounts Table */}
          <div className="border border-m3-outline rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant font-semibold">
                  <tr>
                    <th className="py-3 px-4">Nama Lengkap</th>
                    <th className="py-3 px-4">Username / Akun</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Rombel Kelas</th>
                    <th className="py-3 px-4">Pengingat WA</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {paginatedUsers.length > 0 ? (
                    paginatedUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-m3-surfaceLow transition-colors">
                        <td className="py-3 px-4 font-semibold text-m3-onSurface">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold text-xs flex items-center justify-center shrink-0">
                              {(u.name || "U").charAt(0)}
                            </div>
                            <div>
                              <span>{u.name}</span>
                              {u.isTahfidz && (
                                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-m3-secondaryContainer text-m3-onSecondaryContainer">
                                  Tahfidz
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-m3-onSurface font-medium">{u.username}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold text-xs ${getRoleBadgeTheme(u.isWaliKelas || u.role === 'wali_kelas' ? 'wali_kelas' : u.role).badgeClass}`}
                          >
                            {getStandardRoleLabel(u.role, u.category, u.isWaliKelas, u.waliKelasFor)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-m3-onSurfaceVariant font-medium">
                          {u.className ? `${u.className} (${u.category || "SMA"})` : "-"}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleReminder(u.id, u.receiveReminders !== false)}
                            className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                              u.receiveReminders !== false
                                ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer border-m3-secondary/30"
                                : "bg-m3-surfaceLow text-m3-onSurfaceVariant border-m3-outline"
                            }`}
                          >
                            {u.receiveReminders !== false ? (
                              <>
                                <Bell className="w-3 h-3" /> Aktif
                              </>
                            ) : (
                              <>
                                <BellOff className="w-3 h-3" /> Mati
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(u);
                                setEditFormData({
                                  name: u.name || "",
                                  username: u.username || "",
                                  password: "",
                                  role: u.role || "siswa",
                                  category: u.category || (u.role === "wali_kelas" ? "SD" : "SMA"),
                                  className: u.className || "",
                                  receiveReminders: u.receiveReminders !== false,
                                  isTahfidz: !!u.isTahfidz,
                                  isWaliKelas: Boolean(u.isWaliKelas || u.role === "wali_kelas"),
                                  waliKelasFor: u.waliKelasFor || (u.role === "wali_kelas" ? u.className : ""),
                                });
                              }}
                              aria-label="Edit Pengguna"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary rounded-lg transition-colors cursor-pointer"
                              title="Edit Pengguna"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResettingUser(u);
                                setNewPasswordValue("");
                              }}
                              aria-label="Reset Password"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-tertiary rounded-lg transition-colors cursor-pointer"
                              title="Reset Password"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              aria-label="Hapus Pengguna"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg transition-colors cursor-pointer"
                              title="Hapus Pengguna"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-m3-onSurfaceVariant font-medium">
                        Tidak ditemukan pengguna yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalUserPages > 1 && (
              <div className="px-4 py-3 bg-m3-surfaceLow border-t border-m3-outline flex items-center justify-between text-xs tabular-nums">
                <span className="text-m3-onSurfaceVariant font-medium">
                  Menampilkan {(userPage - 1) * userPageSize + 1} -{" "}
                  {Math.min(userPage * userPageSize, filteredUsers.length)} dari {filteredUsers.length} pengguna
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Halaman Sebelumnya"
                    onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                    disabled={userPage === 1}
                    className="p-1.5 rounded-lg border border-m3-outline bg-m3-surface hover:bg-m3-outline/30 text-m3-onSurface disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-semibold px-2 text-m3-onSurface">
                    {userPage} / {totalUserPages}
                  </span>
                  <button
                    type="button"
                    aria-label="Halaman Berikutnya"
                    onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                    disabled={userPage === totalUserPages}
                    className="p-1.5 rounded-lg border border-m3-outline bg-m3-surface hover:bg-m3-outline/30 text-m3-onSurface disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: TAMBAH PENGGUNA BARU                                         */}
      {/* ===================================================================== */}
      {isAddUserOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-add-user-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-m3-3 border border-m3-outline space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="dk-add-user-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <Users className="w-5 h-5 text-m3-primary" />
                Tambah Pengguna Baru
              </h3>
              <button
                type="button"
                aria-label="Tutup modal tambah pengguna"
                onClick={() => setIsAddUserOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inline Error Alert */}
            {userFormError && (
              <div className="p-3 bg-m3-errorContainer border border-m3-error/30 rounded-xl text-m3-onErrorContainer font-semibold text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Gagal Mendaftarkan Pengguna</p>
                  <p className="text-xs font-medium mt-0.5">{userFormError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="Contoh: Muhammad Fatih"
                  value={userFormData.name}
                  onChange={(e) => {
                    setUserFormData({ ...userFormData, name: e.target.value });
                    setUserFormError(null);
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Username (Login)</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="fatih_sma1"
                    value={userFormData.username}
                    onChange={(e) => {
                      setUserFormData({ ...userFormData, username: e.target.value });
                      setUserFormError(null);
                    }}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Hanya huruf, angka, titik, strip</span>
                </div>
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Min 6 karakter"
                    value={userFormData.password}
                    onChange={(e) => {
                      setUserFormData({ ...userFormData, password: e.target.value });
                      setUserFormError(null);
                    }}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Wajib minimal 6 karakter</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Role Akun</label>
                <select
                  value={userFormData.role}
                  onChange={(e: any) => {
                    const newRole = e.target.value;
                    const isWaliRole = newRole === "wali_kelas";
                    const currentTarget = userFormData.waliKelasFor || "SD Kelas 1";
                    const isTk = currentTarget.toUpperCase().includes("TK");
                    setUserFormData({
                      ...userFormData,
                      role: newRole,
                      category: isWaliRole ? (isTk ? "TK" : "SD") : newRole === "guru" ? "Semua Jenjang" : "SMA",
                      className: isWaliRole ? currentTarget : newRole === "guru" ? "" : (getClassesForCategory("SMA")[0] || ""),
                      isWaliKelas: isWaliRole ? true : userFormData.isWaliKelas,
                      waliKelasFor: isWaliRole ? currentTarget : userFormData.waliKelasFor
                    });
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                >
                  {STANDARDIZED_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {userFormData.role === "wali_kelas" && (
                <div className="space-y-3 p-3.5 bg-m3-primaryContainer/40 rounded-xl border border-m3-primary/30">
                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Kelas Binaan (Tugas Wali Kelas)</label>
                    <select
                      value={userFormData.waliKelasFor || "SD Kelas 1"}
                      onChange={(e) => {
                        const val = e.target.value;
                        const isTk = val.toUpperCase().includes("TK");
                        setUserFormData({ ...userFormData, waliKelasFor: val, className: val, category: isTk ? "TK" : "SD", isWaliKelas: true });
                      }}
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      <optgroup label="Taman Kanak-kanak (TK)">
                        {KELAS_TK.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Sekolah Dasar (SD)">
                        {KELAS_SD.filter(cls => cls !== "Lainnya").map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </optgroup>
                    </select>
                    <p className="text-xs text-m3-onSurfaceVariant mt-1 font-medium">
                      Wali Kelas memiliki hak penuh mengabsen kehadiran (pagi) &amp; kepulangan (siang/sore) siswa kelas ini.
                    </p>
                  </div>
                </div>
              )}

              {userFormData.role === "guru" && (
                <div className="space-y-3 p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Kategori / Jenjang Mengajar Utama</label>
                    <select
                      value={userFormData.category || "Semua Jenjang"}
                      onChange={(e) => setUserFormData({ ...userFormData, category: e.target.value })}
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      <option value="Semua Jenjang">Semua Jenjang (Lintas Unit)</option>
                      <option value="SD">SD (Sekolah Dasar)</option>
                      <option value="SMA">SMA (Sekolah Menengah Atas)</option>
                      <option value="MTI">MTI (Ma&apos;had Ta&apos;shil Ilmu)</option>
                      <option value="Marwah">Marwah</option>
                      <option value="TK">TK</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-m3-onSurface">
                    <input
                      type="checkbox"
                      checked={userFormData.isTahfidz}
                      onChange={(e) => setUserFormData({ ...userFormData, isTahfidz: e.target.checked })}
                      className="w-4 h-4 rounded accent-m3-primary"
                    />
                    <span>Guru Pengampu Mapel Tahfidz</span>
                  </label>
                </div>
              )}

              {(userFormData.role === "siswa" || userFormData.role === "wali_murid") && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Jenjang</label>
                    <select
                      value={userFormData.category}
                      onChange={(e) =>
                        setUserFormData({
                          ...userFormData,
                          category: e.target.value,
                          className: getClassesForCategory(e.target.value)[0] || "",
                        })
                      }
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Rombel Kelas</label>
                    <select
                      value={userFormData.className}
                      onChange={(e) => setUserFormData({ ...userFormData, className: e.target.value })}
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      {getClassesForCategory(userFormData.category).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer font-semibold text-m3-onSurface">
                  <input
                    type="checkbox"
                    checked={userFormData.receiveReminders}
                    onChange={(e) => setUserFormData({ ...userFormData, receiveReminders: e.target.checked })}
                    className="w-4 h-4 rounded accent-m3-primary mt-0.5"
                  />
                  <div>
                    <span>Aktifkan Notifikasi &amp; Pengingat Sistem</span>
                    <p className="text-xs text-m3-onSurfaceVariant font-normal mt-0.5">
                      Mengaktifkan email pengingat otomatis untuk jadwal, tugas, dan presensi.
                    </p>
                  </div>
                </label>

                {userFormData.role === "siswa" && (
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-m3-onSurface mt-2">
                    <input
                      type="checkbox"
                      checked={userFormData.isTahfidz}
                      onChange={(e) => setUserFormData({ ...userFormData, isTahfidz: e.target.checked })}
                      className="w-4 h-4 rounded accent-m3-primary"
                    />
                    <span>Siswa Program Tahfidz</span>
                  </label>
                )}
              </div>

              <div className="pt-4 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={userActionLoading}
                  className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {userActionLoading ? "Menyimpan..." : "Daftarkan Pengguna"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: EDIT PENGGUNA                                                */}
      {/* ===================================================================== */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-edit-user-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-m3-3 border border-m3-outline space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="dk-edit-user-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-m3-primary" />
                Edit Akun: {editingUser.name}
              </h3>
              <button
                type="button"
                aria-label="Tutup modal edit pengguna"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inline Error Alert */}
            {editUserFormError && (
              <div className="p-3 bg-m3-errorContainer border border-m3-error/30 rounded-xl text-m3-onErrorContainer font-semibold text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Gagal Memperbarui Pengguna</p>
                  <p className="text-xs font-medium mt-0.5">{editUserFormError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleUpdateUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editFormData.name}
                  onChange={(e) => {
                    setEditFormData({ ...editFormData, name: e.target.value });
                    setEditUserFormError(null);
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Username (Login)</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editFormData.username}
                  onChange={(e) => {
                    setEditFormData({ ...editFormData, username: e.target.value });
                    setEditUserFormError(null);
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Password Baru (Opsional)</label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="Kosongkan jika tidak ingin ganti password"
                  value={editFormData.password}
                  onChange={(e) => {
                    setEditFormData({ ...editFormData, password: e.target.value });
                    setEditUserFormError(null);
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
                <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Minimal 6 karakter jika ingin mengganti password</span>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Role Akun</label>
                <select
                  value={editFormData.role}
                  onChange={(e: any) => {
                    const newRole = e.target.value;
                    const isWaliRole = newRole === "wali_kelas";
                    setEditFormData({
                      ...editFormData,
                      role: newRole,
                      category: isWaliRole ? "SD" : newRole === "guru" ? (editFormData.category || "Semua Jenjang") : (editFormData.category || "SMA"),
                      className: isWaliRole ? (editFormData.waliKelasFor || "SD Kelas 1") : newRole === "guru" ? "" : editFormData.className,
                      isWaliKelas: isWaliRole ? true : editFormData.isWaliKelas,
                      waliKelasFor: isWaliRole ? (editFormData.waliKelasFor || "SD Kelas 1") : editFormData.waliKelasFor
                    });
                  }}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                >
                  <option value="siswa">Siswa / Santri</option>
                  <option value="guru">Guru / Asatidzah</option>
                  <option value="wali_kelas">Wali Kelas SD (Akses Absen &amp; Kepulangan)</option>
                  <option value="wali_murid">Wali Murid (SD / TK)</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {editFormData.role === "wali_kelas" && (
                <div className="space-y-3 p-3.5 bg-m3-primaryContainer/40 rounded-xl border border-m3-primary/30">
                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Kelas SD Binaan (Tugas Wali Kelas)</label>
                    <select
                      value={editFormData.waliKelasFor || "SD Kelas 1"}
                      onChange={(e) => setEditFormData({ ...editFormData, waliKelasFor: e.target.value, className: e.target.value, category: "SD", isWaliKelas: true })}
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      {KELAS_SD.filter(cls => cls !== "Lainnya").map(cls => (
                        <option key={cls} value={cls}>{cls}</option>
                      ))}
                    </select>
                    <p className="text-xs text-m3-onSurfaceVariant mt-1 font-medium">
                      Wali Kelas memiliki hak penuh mengabsen kehadiran (pagi) &amp; kepulangan (siang/sore) siswa kelas ini.
                    </p>
                  </div>
                </div>
              )}

              {editFormData.role === "guru" && (
                <div className="space-y-3 p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Kategori / Jenjang Mengajar Utama</label>
                    <select
                      value={editFormData.category || "Semua Jenjang"}
                      onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      <option value="Semua Jenjang">Semua Jenjang (Lintas Unit)</option>
                      <option value="SD">SD (Sekolah Dasar)</option>
                      <option value="SMA">SMA (Sekolah Menengah Atas)</option>
                      <option value="MTI">MTI (Ma&apos;had Ta&apos;shil Ilmu)</option>
                      <option value="Marwah">Marwah</option>
                      <option value="TK">TK</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-m3-onSurface">
                    <input
                      type="checkbox"
                      checked={editFormData.isTahfidz}
                      onChange={(e) => setEditFormData({ ...editFormData, isTahfidz: e.target.checked })}
                      className="w-4 h-4 rounded accent-m3-primary"
                    />
                    <span>Guru Pengampu Mapel Tahfidz</span>
                  </label>
                </div>
              )}

              {(editFormData.role === "siswa" || editFormData.role === "wali_murid") && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Jenjang</label>
                    <select
                      value={editFormData.category}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          category: e.target.value,
                          className: getClassesForCategory(e.target.value)[0] || "",
                        })
                      }
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      {KATEGORI_SEKOLAH.filter((k) => k !== "Lainnya").map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-m3-onSurface mb-1">Rombel Kelas</label>
                    <select
                      value={editFormData.className}
                      onChange={(e) => setEditFormData({ ...editFormData, className: e.target.value })}
                      className="w-full p-2 bg-m3-surface border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none"
                    >
                      {getClassesForCategory(editFormData.category).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer font-semibold text-m3-onSurface">
                  <input
                    type="checkbox"
                    checked={editFormData.receiveReminders}
                    onChange={(e) => setEditFormData({ ...editFormData, receiveReminders: e.target.checked })}
                    className="w-4 h-4 rounded accent-m3-primary mt-0.5"
                  />
                  <div>
                    <span>Aktifkan Notifikasi &amp; Pengingat Sistem</span>
                    <p className="text-xs text-m3-onSurfaceVariant font-normal mt-0.5">
                      Mengaktifkan email pengingat otomatis untuk jadwal, tugas, dan presensi.
                    </p>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-m3-outline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={userActionLoading}
                  className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {userActionLoading ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: RESET PASSWORD PENGGUNA                                      */}
      {/* ===================================================================== */}
      {resettingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-reset-pw-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="dk-reset-pw-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-m3-tertiary" />
                Reset Password
              </h3>
              <button
                type="button"
                aria-label="Tutup modal reset password"
                onClick={() => setResettingUser(null)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-m3-onSurfaceVariant font-medium">
              Masukkan password baru untuk akun <strong className="text-m3-onSurface">{resettingUser.name}</strong> ({resettingUser.username}):
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div className="relative">
                <input
                  type={showPasswordText ? "text" : "password"}
                  required
                  placeholder="Password Baru (min 6 karakter)"
                  value={newPasswordValue}
                  onChange={(e) => setNewPasswordValue(e.target.value)}
                  className="w-full p-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl font-mono text-base sm:text-sm outline-none focus:ring-2 focus:ring-m3-tertiary"
                />
                <button
                  type="button"
                  aria-label={showPasswordText ? "Sembunyikan password" : "Lihat password"}
                  onClick={() => setShowPasswordText(!showPasswordText)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-m3-onSurfaceVariant hover:text-m3-onSurface cursor-pointer"
                >
                  {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResettingUser(null)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={userActionLoading || newPasswordValue.length < 6}
                  className="px-5 py-2.5 bg-m3-tertiary hover:bg-m3-tertiary/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {userActionLoading ? "Mereset..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: INPUT ABSENSI MANUAL GURU                                    */}
      {/* ===================================================================== */}
      {isGuruModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-guru-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="dk-guru-modal-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-m3-secondary" />
                Rekam Absensi Ustadz
              </h3>
              <button
                type="button"
                aria-label="Tutup modal absensi ustadz"
                onClick={() => setIsGuruModalOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGuruAttendance} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Nama Ustadz / Pengajar</label>
                <input
                  type="text"
                  required
                  list="teachers-list-modal"
                  placeholder="Pilih nama ustadz..."
                  value={guruModalData.teacherName}
                  onChange={(e) => setGuruModalData({ ...guruModalData, teacherName: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-secondary"
                />
                <datalist id="teachers-list-modal">
                  {DAFTAR_ASATIDZAH_STANDAR.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Jam Masuk</label>
                  <input
                    type="time"
                    required
                    value={guruModalData.time}
                    onChange={(e) => setGuruModalData({ ...guruModalData, time: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-secondary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Status</label>
                  <select
                    value={guruModalData.status}
                    onChange={(e) => setGuruModalData({ ...guruModalData, status: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-secondary"
                  >
                    <option value="hadir">Hadir Tepat Waktu</option>
                    <option value="terlambat">Hadir Terlambat</option>
                    <option value="izin">Izin</option>
                    <option value="sakit">Sakit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Keterangan / Catatan</label>
                <input
                  type="text"
                  placeholder="Catatan kehadiran..."
                  value={guruModalData.note}
                  onChange={(e) => setGuruModalData({ ...guruModalData, note: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-secondary"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsGuruModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Simpan Presensi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: INPUT ABSENSI MANUAL SISWA                                  */}
      {/* ===================================================================== */}
      {isSiswaAttModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-siswa-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="dk-siswa-modal-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-m3-primary" />
                Input Absensi Siswa
              </h3>
              <button
                type="button"
                aria-label="Tutup modal input absensi siswa"
                onClick={() => setIsSiswaAttModalOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSiswaAttendance} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Pilih Siswa</label>
                <select
                  required
                  value={siswaAttFormData.studentId}
                  onChange={(e) => setSiswaAttFormData({ ...siswaAttFormData, studentId: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {usersList
                    .filter((u) => u.role === "siswa")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.className || "Tanpa Kelas"})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={siswaAttFormData.date}
                    onChange={(e) => setSiswaAttFormData({ ...siswaAttFormData, date: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Status Kehadiran</label>
                  <select
                    value={siswaAttFormData.status}
                    onChange={(e) => setSiswaAttFormData({ ...siswaAttFormData, status: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-primary"
                  >
                    <option value="hadir">Hadir Tepat Waktu</option>
                    <option value="terlambat">Hadir Terlambat</option>
                    <option value="izin">Izin</option>
                    <option value="sakit">Sakit</option>
                    <option value="alpa">Alpa</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Catatan / Keterangan</label>
                <input
                  type="text"
                  placeholder="Contoh: Izin urusan keluarga..."
                  value={siswaAttFormData.note}
                  onChange={(e) => setSiswaAttFormData({ ...siswaAttFormData, note: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-primary"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSiswaAttModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Simpan Presensi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 6: AJUKAN IZIN / CUTI SISWA                                    */}
      {/* ===================================================================== */}
      {isLeaveModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-leave-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-m3-3 border border-m3-outline space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline">
              <h3 id="dk-leave-modal-title" className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
                <FileText className="w-5 h-5 text-m3-tertiary" />
                Formulir Izin / Cuti Siswa
              </h3>
              <button
                type="button"
                aria-label="Tutup modal izin siswa"
                onClick={() => setIsLeaveModalOpen(false)}
                className="p-1.5 rounded-full text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const db = getDb();
                if (!db || !leaveFormData.studentId) return;

                const stUser = studentUsersMap.get(leaveFormData.studentId);
                if (!stUser) return;

                try {
                  const finalStatus = "disetujui";
                  const leaveType = leaveFormData.type || "izin";
                  const leaveReason = leaveFormData.reason || leaveFormData.type || "Izin";

                  await addDoc(collection(db, "leave_requests"), {
                    studentId: stUser.id,
                    studentName: stUser.name,
                    className: stUser.className || "",
                    category: stUser.category || "",
                    type: leaveType,
                    reason: leaveType,
                    description: leaveReason,
                    startDate: leaveFormData.startDate,
                    endDate: leaveFormData.endDate,
                    status: finalStatus,
                    approvedBy: user?.name || "Admin",
                    approvedAt: Date.now(),
                    createdAt: Date.now(),
                    timestamp: Date.now(),
                  });

                  // Sync to attendance collection
                  const sDate = new Date(leaveFormData.startDate);
                  const eDate = new Date(leaveFormData.endDate || leaveFormData.startDate);
                  const oneDayMs = 24 * 60 * 60 * 1000;
                  const daysDiff = Math.max(0, Math.round((eDate.getTime() - sDate.getTime()) / oneDayMs));
                  const daysCount = Math.min(daysDiff + 1, 30);

                  const batch = writeBatch(db);
                  for (let i = 0; i < daysCount; i++) {
                    const curD = new Date(sDate.getTime() + i * oneDayMs);
                    const y = curD.getFullYear();
                    const m = String(curD.getMonth() + 1).padStart(2, "0");
                    const d = String(curD.getDate()).padStart(2, "0");
                    const dateStr = `${y}-${m}-${d}`;
                    const attDocId = `${stUser.id}_${dateStr}`;
                    const attRef = doc(db, "attendance", attDocId);
                    const attStatus = leaveType.toLowerCase().includes("sakit") ? "sakit" : "izin";

                    batch.set(attRef, {
                      studentId: stUser.id,
                      studentName: stUser.name,
                      className: stUser.className || "",
                      category: stUser.category || "",
                      date: dateStr,
                      status: attStatus,
                      note: `[Dicatat Admin] ${leaveReason}`,
                      time: "07:30",
                      timestamp: Date.now(),
                      markedBy: "admin",
                      approvedBy: user?.name || "Admin",
                    }, { merge: true });
                  }
                  await batch.commit();

                  toast?.success(`Izin siswa "${stUser.name}" berhasil dicatat.`);
                  setIsLeaveModalOpen(false);
                  setLeaveFormData({
                    studentId: "",
                    type: "izin",
                    startDate: getWIBDateString(),
                    endDate: getWIBDateString(),
                    reason: "",
                  });
                  fetchAllData();
                } catch (err) {
                  console.error(err);
                  toast?.error("Gagal mengajukan izin.");
                }
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Pilih Siswa</label>
                <select
                  required
                  value={leaveFormData.studentId}
                  onChange={(e) => setLeaveFormData({ ...leaveFormData, studentId: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-tertiary"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {usersList
                    .filter((u) => u.role === "siswa")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.className || "Tanpa Kelas"})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Jenis Izin</label>
                <select
                  value={leaveFormData.type}
                  onChange={(e) => setLeaveFormData({ ...leaveFormData, type: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-tertiary"
                >
                  <option value="izin">Izin Pulang / Urusan Keluarga</option>
                  <option value="sakit">Sakit / Rawat</option>
                  <option value="dinas">Tugas / Lomba Ma&apos;had</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    required
                    value={leaveFormData.startDate}
                    onChange={(e) => setLeaveFormData({ ...leaveFormData, startDate: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-tertiary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-m3-onSurface mb-1">Tanggal Selesai</label>
                  <input
                    type="date"
                    required
                    value={leaveFormData.endDate}
                    onChange={(e) => setLeaveFormData({ ...leaveFormData, endDate: e.target.value })}
                    className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold outline-none focus:ring-2 focus:ring-m3-tertiary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-m3-onSurface mb-1">Alasan Izin</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Tuliskan alasan izin lengkap..."
                  value={leaveFormData.reason}
                  onChange={(e) => setLeaveFormData({ ...leaveFormData, reason: e.target.value })}
                  className="w-full p-2.5 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-medium outline-none focus:ring-2 focus:ring-m3-tertiary"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-m3-onSurfaceVariant hover:bg-m3-surfaceLow cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-m3-tertiary hover:bg-m3-tertiary/90 text-white rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Simpan Izin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT STATUS KEHADIRAN SISWA */}
      {editingStudentAttendance && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dk-edit-att-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-m3-background/70 backdrop-blur-md"
        >
          <div className="bg-m3-surface border border-m3-outline rounded-2xl shadow-m3-3 w-full max-w-md overflow-hidden transition-colors">
            <div className="flex justify-between items-center p-5 border-b border-m3-outline">
              <div>
                <h2 id="dk-edit-att-title" className="text-base sm:text-lg font-bold text-m3-onSurface">
                  Edit Status Kehadiran Siswa
                </h2>
                <p className="text-xs text-m3-onSurfaceVariant">
                  {editingStudentAttendance.studentName} ({editingStudentAttendance.className || "-"})
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal edit kehadiran"
                onClick={() => setEditingStudentAttendance(null)}
                className="text-m3-onSurfaceVariant hover:text-m3-onSurface p-1 rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditStudentAttendance} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-m3-onSurfaceVariant mb-1">
                  Tanggal Presensi
                </label>
                <input
                  type="date"
                  disabled
                  value={editingStudentAttendance.date || ""}
                  className="w-full px-3.5 py-2 border border-m3-outline bg-m3-surfaceLow text-m3-onSurfaceVariant rounded-xl text-base sm:text-xs font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Status Kehadiran *
                </label>
                <select
                  value={editStudentStatus}
                  onChange={(e) => setEditStudentStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl text-base sm:text-xs font-semibold focus:ring-2 focus:ring-m3-primary outline-none cursor-pointer"
                >
                  <option value="hadir">Hadir (Tatap Muka)</option>
                  <option value="hadir_rekaman">Hadir (Menyimak Rekaman)</option>
                  <option value="terlambat">Terlambat</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="alpa">Alpa (Tanpa Keterangan)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Jam Kehadiran (Opsional)
                </label>
                <input
                  type="text"
                  value={editStudentTime}
                  onChange={(e) => setEditStudentTime(e.target.value)}
                  placeholder="Contoh: 07:15"
                  className="w-full px-3.5 py-2 border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl text-base sm:text-xs focus:ring-2 focus:ring-m3-primary outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                  Catatan / Keterangan (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={editStudentNote}
                  onChange={(e) => setEditStudentNote(e.target.value)}
                  placeholder="Contoh: Terlambat karena kendala transportasi / Sudah dikonfirmasi wali santri"
                  className="w-full px-3.5 py-2 border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl text-base sm:text-xs placeholder:text-m3-onSurfaceVariant focus:ring-2 focus:ring-m3-primary outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setEditingStudentAttendance(null)}
                  className="px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingStudentEdit}
                  className="px-5 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingStudentEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

