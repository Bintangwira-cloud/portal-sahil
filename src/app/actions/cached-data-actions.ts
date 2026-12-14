"use server";

import { cookies } from "next/headers";
import { unstable_cache, revalidateTag } from "next/cache";
import { getServerDb } from "@/lib/server/db";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from "firebase/firestore";

const STAFF_ROLES = new Set(["admin", "guru", "wali_kelas"]);
const HEAVY_FIELDS = new Set([
  "password",
  "questions",
  "answers",
  "attachments",
  "photoUrl",
  "pasPhotoUrl",
  "content",
  "htmlContent",
]);

function toPlainValue(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val !== "object") return val;
  if (Array.isArray(val)) return val.map(toPlainValue);
  const record = val as Record<string, unknown>;
  if (typeof record.seconds === "number" && typeof record.nanoseconds === "number") {
    return { seconds: record.seconds, nanoseconds: record.nanoseconds };
  }
  if (val instanceof Date) {
    return val.toISOString();
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    if (!HEAVY_FIELDS.has(k)) {
      out[k] = toPlainValue(v);
    }
  }
  return out;
}

function sanitizeDoc(id: string, data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(data)) {
    if (!HEAVY_FIELDS.has(k)) {
      out[k] = toPlainValue(v);
    }
  }
  return out;
}

function pickFields(
  id: string,
  data: Record<string, unknown>,
  fields: readonly string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = { id };
  for (const key of fields) {
    if (data[key] !== undefined) {
      out[key] = toPlainValue(data[key]);
    }
  }
  return out;
}

async function verifySession(): Promise<SessionUser | null> {
  const token = cookies().get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

const fetchCachedStudents = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(
      query(collection(db, "users"), where("role", "in", ["siswa", "wali_murid"]))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name || "Tanpa Nama",
        username: data.username || d.id,
        nomorInduk: typeof data.nomorInduk === "string" ? data.nomorInduk : "",
        className: data.className || "Umum",
        category: data.category || "SMA",
        gender: data.gender || "L",
        birthDate: data.birthDate || "",
        address: data.address || "",
      };
    });
  },
  ["rapot-students-v1"],
  { revalidate: 1800, tags: ["rapot-dataset"] }
);

const ATTENDANCE_SUMMARY_FIELDS = [
  "studentId",
  "username",
  "studentName",
  "date",
  "status",
  "className",
  "category",
] as const;

const fetchCachedAttendance = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "attendance"));
    return snap.docs.map((d) =>
      pickFields(d.id, d.data() as Record<string, unknown>, ATTENDANCE_SUMMARY_FIELDS)
    );
  },
  ["rapot-attendance-v2"],
  { revalidate: 1800, tags: ["rapot-dataset"] }
);

const LEAVE_SUMMARY_FIELDS = [
  "studentId",
  "username",
  "studentName",
  "startDate",
  "endDate",
  "reason",
  "status",
] as const;

const fetchCachedApprovedLeaves = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(
      query(collection(db, "leave_requests"), where("status", "in", ["approved", "disetujui"]))
    );
    return snap.docs.map((d) =>
      pickFields(d.id, d.data() as Record<string, unknown>, LEAVE_SUMMARY_FIELDS)
    );
  },
  ["rapot-leaves-v2"],
  { revalidate: 1800, tags: ["rapot-dataset"] }
);

const ASSIGNMENT_SUMMARY_FIELDS = [
  "quizId",
  "quizTitle",
  "title",
  "subject",
  "category",
  "type",
  "quizType",
  "targetClass",
  "targetClasses",
  "className",
  "timestamp",
] as const;

const fetchCachedAssignments = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "assignments"));
    return snap.docs.map((d) =>
      pickFields(d.id, d.data() as Record<string, unknown>, ASSIGNMENT_SUMMARY_FIELDS)
    );
  },
  ["rapot-assignments-v2"],
  { revalidate: 1800, tags: ["rapot-dataset"] }
);

const ANSWER_SUMMARY_FIELDS = [
  "studentId",
  "username",
  "studentName",
  "assignmentId",
  "quizId",
  "quizTitle",
  "subject",
  "category",
  "type",
  "score",
  "finalScore",
  "grade",
  "submittedAt",
  "timestamp",
] as const;

const fetchCachedAnswerSummaries = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "student_answers"));
    return snap.docs.map((d) =>
      pickFields(d.id, d.data() as Record<string, unknown>, ANSWER_SUMMARY_FIELDS)
    );
  },
  ["rapot-answers-v2"],
  { revalidate: 1800, tags: ["rapot-dataset"] }
);

const fetchCachedSchedules = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "schedules"));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  },
  ["ref-schedules-v1"],
  { revalidate: 3600, tags: ["reference-data"] }
);

export async function getCachedRapotDatasetAction(forceRefresh = false) {
  const user = await verifySession();
  if (!user || !STAFF_ROLES.has(user.role)) {
    return { success: false as const, error: "Akses ditolak." };
  }

  if (forceRefresh) {
    revalidateTag("rapot-dataset");
    revalidateTag("reference-data");
  }

  const [students, attendance, leaves, assignments, answers, schedules] = await Promise.all([
    fetchCachedStudents(),
    fetchCachedAttendance(),
    fetchCachedApprovedLeaves(),
    fetchCachedAssignments(),
    fetchCachedAnswerSummaries(),
    fetchCachedSchedules(),
  ]);

  return {
    success: true as const,
    data: { students, attendance, leaves, assignments, answers, schedules },
  };
}

const fetchCachedKaldik = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "kaldik"));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  },
  ["ref-kaldik-v1"],
  { revalidate: 3600, tags: ["reference-data"] }
);

const fetchCachedSyllabi = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "syllabi"));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  },
  ["ref-syllabi-v1"],
  { revalidate: 3600, tags: ["reference-data"] }
);

const fetchCachedBooks = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "books"));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  },
  ["ref-books-v1"],
  { revalidate: 3600, tags: ["reference-data"] }
);

async function safeCache<T>(cachedFn: () => Promise<T>, directFn: () => Promise<T>): Promise<T> {
  try {
    return await cachedFn();
  } catch (err) {
    console.warn("Vercel cache fallback triggered:", err);
    return directFn();
  }
}

export async function getCachedReferenceDataAction(
  keys: Array<"schedules" | "kaldik" | "syllabi" | "books">,
  forceRefresh = false
) {
  const user = await verifySession();
  if (!user) {
    return { success: false as const, error: "Sesi tidak valid." };
  }

  if (forceRefresh) {
    revalidateTag("reference-data");
  }

  const result: {
    schedules?: Record<string, unknown>[];
    kaldik?: Record<string, unknown>[];
    syllabi?: Record<string, unknown>[];
    books?: Record<string, unknown>[];
  } = {};

  const db = getServerDb();
  const readDirect = async (col: string) => {
    const snap = await getDocs(collection(db, col));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  };

  await Promise.all(
    keys.map(async (key) => {
      if (key === "schedules") result.schedules = await safeCache(fetchCachedSchedules, () => readDirect("schedules"));
      if (key === "kaldik") result.kaldik = await safeCache(fetchCachedKaldik, () => readDirect("kaldik"));
      if (key === "syllabi") result.syllabi = await safeCache(fetchCachedSyllabi, () => readDirect("syllabi"));
      if (key === "books") result.books = await safeCache(fetchCachedBooks, () => readDirect("books"));
    })
  );

  return { success: true as const, data: result };
}

const fetchCachedDaurohRegistrations = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "dauroh_registrations"));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  },
  ["public-dauroh-regs-v1"],
  { revalidate: 300, tags: ["dauroh-regs"] }
);

export async function searchDaurohCertificatesAction(waQuery: string) {
  const cleanWa = waQuery.trim().replace(/[^0-9]/g, "");
  if (!cleanWa) {
    return { success: true as const, registrations: [], daurohs: {} as Record<string, unknown> };
  }

  const db = getServerDb();
  const candidates = Array.from(
    new Set([
      cleanWa,
      cleanWa.startsWith("62") ? `0${cleanWa.slice(2)}` : cleanWa,
      cleanWa.startsWith("0") ? `62${cleanWa.slice(1)}` : cleanWa,
      cleanWa.startsWith("0") ? `+62${cleanWa.slice(1)}` : `+${cleanWa}`,
    ])
  ).slice(0, 10);

  let regs: Record<string, unknown>[] = [];
  const indexedSnap = await getDocs(
    query(collection(db, "dauroh_registrations"), where("whatsapp", "in", candidates))
  );
  if (!indexedSnap.empty) {
    regs = indexedSnap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  } else {
    const allRegs = await fetchCachedDaurohRegistrations();
    regs = allRegs.filter((r) => {
      const rWa = String(r.whatsapp || "").replace(/[^0-9]/g, "");
      return rWa === cleanWa || (cleanWa.length >= 8 && rWa.endsWith(cleanWa.slice(-8)));
    });
  }

  const daurohIds = Array.from(
    new Set(regs.map((r) => String(r.daurohId || "")).filter(Boolean))
  );
  const daurohs: Record<string, unknown> = {};
  await Promise.all(
    daurohIds.map(async (id) => {
      const dSnap = await getDoc(doc(db, "dauroh", id));
      if (dSnap.exists()) {
        daurohs[id] = sanitizeDoc(dSnap.id, dSnap.data() as Record<string, unknown>);
      }
    })
  );

  return { success: true as const, registrations: regs, daurohs };
}

export async function invalidateAllCachesAction() {
  const user = await verifySession();
  if (!user) {
    return { success: false as const, error: "Sesi tidak valid." };
  }
  revalidateTag("rapot-dataset");
  revalidateTag("reference-data");
  revalidateTag("dauroh-regs");
  revalidateTag("dauroh-data");
  revalidateTag("admin-charts");
  return { success: true as const };
}

const fetchCachedDaurohList = unstable_cache(
  async () => {
    const db = getServerDb();
    const snap = await getDocs(collection(db, "dauroh"));
    return snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));
  },
  ["public-dauroh-list-v1"],
  { revalidate: 3600, tags: ["dauroh-data"] }
);

export async function getCachedDaurohListAction() {
  const list = await fetchCachedDaurohList();
  return { success: true as const, data: list };
}

const fetchCachedAdminChartsRaw = unstable_cache(
  async (
    timeframe: string,
    todayStr: string,
    targetStartDate: string,
    sevenDaysAgoStr: string
  ) => {
    const db = getServerDb();
    const toList = (snap: { docs: Array<{ id: string; data: () => unknown }> }) =>
      snap.docs.map((d) => sanitizeDoc(d.id, d.data() as Record<string, unknown>));

    const results = await Promise.allSettled([
      getDocs(query(collection(db, "users"), where("role", "==", "siswa"))),
      getDocs(query(collection(db, "users"), where("role", "in", ["guru", "wali_kelas", "admin"]))),
      getDocs(
        timeframe === "today"
          ? query(collection(db, "attendance"), where("date", "==", todayStr))
          : query(collection(db, "attendance"), where("date", ">=", targetStartDate))
      ),
      getDocs(
        query(
          collection(db, "leave_requests"),
          where("status", "in", ["disetujui", "approved", "pending"]),
          limit(100)
        )
      ),
      getDocs(collection(db, "schedules")),
      getDocs(query(collection(db, "teacher_attendance"), limit(100))),
      getDocs(query(collection(db, "mutabaah_tahfizh"), limit(100))),
      getDocs(query(collection(db, "daily_progress"), orderBy("date", "desc"), limit(300))),
      getDocs(query(collection(db, "quizzes"), limit(30))),
      getDocs(query(collection(db, "student_answers"), limit(100))),
      getDocs(query(collection(db, "assignments"), limit(30))),
      getDocs(query(collection(db, "invoices"), limit(100))),
      getDocs(query(collection(db, "attendance"), where("date", ">=", sevenDaysAgoStr))),
      getDocs(collection(db, "kaldik")),
    ]);

    return results.map((res) =>
      res.status === "fulfilled"
        ? { ok: true as const, docs: toList(res.value) }
        : { ok: false as const, docs: [] as Record<string, unknown>[] }
    );
  },
  ["admin-charts-raw-v1"],
  { revalidate: 900, tags: ["admin-charts"] }
);

export async function getCachedAdminChartsRawAction(
  timeframe: string,
  todayStr: string,
  targetStartDate: string,
  sevenDaysAgoStr: string,
  forceRefresh = false
) {
  const user = await verifySession();
  if (!user || !STAFF_ROLES.has(user.role)) {
    return { success: false as const, error: "Akses ditolak." };
  }
  if (forceRefresh) {
    revalidateTag("admin-charts");
  }
  const data = await fetchCachedAdminChartsRaw(
    timeframe,
    todayStr,
    targetStartDate,
    sevenDaysAgoStr
  );
  return { success: true as const, data };
}
