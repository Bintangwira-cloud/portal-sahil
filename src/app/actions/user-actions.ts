"use server";

import { cookies } from "next/headers";
import { getServerDb } from "@/lib/server/db";
import { AUTH_COOKIE_NAME, verifySessionToken, SessionUser } from "@/lib/server/jwt";
import { collection, query, where, getDocs, doc, addDoc, updateDoc, deleteDoc, limit, serverTimestamp } from "firebase/firestore";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { normalizeClassName, getCategoryFromClassName } from "@/lib/constants";

// Schema validasi input pengguna
const createUserSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  username: z.string().min(3, "Username minimal 3 karakter").regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, underscore, atau strip"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["admin", "guru", "wali_kelas", "pengajar_tahsina", "siswa", "wali_murid"]),
  category: z.string().optional(),
  className: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  isWaliKelas: z.boolean().optional(),
  waliKelasFor: z.string().optional(),
  receiveReminders: z.boolean().optional(),
  isTahfidz: z.boolean().optional()
});

const updateUserSchema = z.object({
  id: z.string().min(1, "ID pengguna wajib diisi"),
  name: z.string().min(2, "Nama minimal 2 karakter"),
  username: z.string().min(3, "Username minimal 3 karakter").regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, underscore, atau strip"),
  password: z.string().optional(), // Opsional jika tidak ingin mengubah password
  role: z.enum(["admin", "guru", "wali_kelas", "pengajar_tahsina", "siswa", "wali_murid"]),
  category: z.string().optional(),
  className: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  isWaliKelas: z.boolean().optional(),
  waliKelasFor: z.string().optional(),
  receiveReminders: z.boolean().optional(),
  isTahfidz: z.boolean().optional()
});

/**
 * Helper internal untuk memverifikasi bahwa pemanggil aksi adalah Admin
 */
async function verifyAdminAuth(): Promise<{ success: boolean; error?: string; user?: SessionUser }> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, error: "Sesi tidak ditemukan. Silakan login kembali." };
  }

  const sessionUser = await verifySessionToken(token);
  if (!sessionUser || sessionUser.role !== "admin") {
    return { success: false, error: "Akses ditolak. Operasi ini hanya untuk Administrator." };
  }

  return { success: true, user: sessionUser };
}

/**
 * Server Action: Tambah Pengguna Baru
 */
export async function createUserAction(formData: z.infer<typeof createUserSchema>) {
  try {
    const authCheck = await verifyAdminAuth();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    const parseResult = createUserSchema.safeParse(formData);
    if (!parseResult.success) {
      return { success: false, error: parseResult.error.issues[0]?.message || "Data input tidak valid" };
    }

    const { name, username, password, role, category, className, email, phone, isWaliKelas, waliKelasFor, receiveReminders, isTahfidz } = parseResult.data;
    const cleanUsername = username.trim();
    const cleanUsernameLower = cleanUsername.toLowerCase();

    const db = getServerDb();
    const usersRef = collection(db, "users");

    // 1. Cek keunikan username di server (zero full-table scan)
    const existingSnap = await getDocs(query(usersRef, where("usernameLower", "==", cleanUsernameLower), limit(1)));
    if (!existingSnap.empty) {
      return { success: false, error: `Username "${cleanUsername}" sudah digunakan. Silakan pilih username lain.` };
    }

    // 2. Hash password dengan bcrypt
    const passwordHash = await bcrypt.hash(password, 10);

    // 3. Normalisasi kategori dan kelas (Mendukung Wali Kelas SD maupun TK)
    const targetWaliClass = waliKelasFor || className || (role === "wali_kelas" ? "SD Kelas 1" : "");
    let targetCategory = category || "";
    if (role === "wali_kelas") {
      if (!targetCategory) {
        targetCategory = targetWaliClass.toUpperCase().includes("TK") ? "TK" : "SD";
      }
    } else if (role === "guru") {
      if (!targetCategory) targetCategory = "Semua Jenjang";
    } else if (className) {
      if (!targetCategory) targetCategory = getCategoryFromClassName(className);
    } else if (!targetCategory) {
      targetCategory = "SMA";
    }

    if (targetCategory === "Umum" && role !== "guru" && role !== "wali_kelas") targetCategory = "SMA";
    const assignedClass = isWaliKelas || role === "wali_kelas" ? targetWaliClass : (role === "siswa" || role === "wali_murid" ? normalizeClassName(className || "", targetCategory) : "");

    const cleanPhone = phone ? phone.trim() : "";

    // 4. Simpan ke Firestore tanpa menyimpan plaintext password
    const newDocRef = await addDoc(usersRef, {
      name: name.trim(),
      username: cleanUsername,
      usernameLower: cleanUsernameLower,
      passwordHash: passwordHash,
      role: role,
      category: targetCategory,
      className: assignedClass,
      email: email ? email.trim().toLowerCase() : "",
      phone: cleanPhone,
      whatsapp: cleanPhone,
      noHp: cleanPhone,
      isWaliKelas: Boolean(isWaliKelas || role === "wali_kelas"),
      waliKelasFor: (isWaliKelas || role === "wali_kelas") ? targetWaliClass : "",
      receiveReminders: receiveReminders !== false,
      isTahfidz: isTahfidz || false,
      createdAt: serverTimestamp(),
      createdBy: authCheck.user?.username || "admin"
    });

    return { 
      success: true, 
      id: newDocRef.id,
      message: `Pengguna "${name}" (${cleanUsername}) berhasil didaftarkan.` 
    };

  } catch (error: any) {
    console.error("Error in createUserAction:", error);
    return { success: false, error: error.message || "Gagal membuat pengguna di server" };
  }
}

/**
 * Server Action: Update Data Pengguna
 */
export async function updateUserAction(formData: z.infer<typeof updateUserSchema>) {
  try {
    const authCheck = await verifyAdminAuth();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    const parseResult = updateUserSchema.safeParse(formData);
    if (!parseResult.success) {
      return { success: false, error: parseResult.error.issues[0]?.message || "Data input tidak valid" };
    }

    const { id, name, username, password, role, category, className, email, phone, isWaliKelas, waliKelasFor, receiveReminders, isTahfidz } = parseResult.data;
    const cleanUsername = username.trim();
    const cleanUsernameLower = cleanUsername.toLowerCase();

    const db = getServerDb();
    const usersRef = collection(db, "users");

    // 1. Cek apakah username dipakai oleh akun lain
    const existingSnap = await getDocs(query(usersRef, where("usernameLower", "==", cleanUsernameLower), limit(2)));
    const otherUser = existingSnap.docs.find(d => d.id !== id);
    if (otherUser) {
      return { success: false, error: `Username "${cleanUsername}" sudah dipakai oleh pengguna lain.` };
    }

    // 2. Normalisasi kelas & kategori (Mendukung Wali Kelas SD maupun TK)
    const targetWaliClass = waliKelasFor || className || (role === "wali_kelas" ? "SD Kelas 1" : "");
    let targetCategory = category || "";
    if (role === "wali_kelas") {
      if (!targetCategory) {
        targetCategory = targetWaliClass.toUpperCase().includes("TK") ? "TK" : "SD";
      }
    } else if (role === "guru") {
      if (!targetCategory) targetCategory = "Semua Jenjang";
    } else if (className) {
      if (!targetCategory) targetCategory = getCategoryFromClassName(className);
    } else if (!targetCategory) {
      targetCategory = "SMA";
    }

    if (targetCategory === "Umum" && role !== "guru" && role !== "wali_kelas") targetCategory = "SMA";
    const assignedClass = isWaliKelas || role === "wali_kelas" ? targetWaliClass : (role === "siswa" || role === "wali_murid" ? normalizeClassName(className || "", targetCategory) : "");

    const updatePayload: Record<string, any> = {
      name: name.trim(),
      username: cleanUsername,
      usernameLower: cleanUsernameLower,
      role: role,
      category: targetCategory,
      className: assignedClass,
      isWaliKelas: Boolean(isWaliKelas || role === "wali_kelas"),
      waliKelasFor: (isWaliKelas || role === "wali_kelas") ? targetWaliClass : "",
      receiveReminders: receiveReminders !== false,
      isTahfidz: isTahfidz || false,
      updatedAt: serverTimestamp(),
      updatedBy: authCheck.user?.username || "admin"
    };

    if (email !== undefined) {
      updatePayload.email = email ? email.trim().toLowerCase() : "";
    }
    if (phone !== undefined) {
      const cleanPhone = phone ? phone.trim() : "";
      updatePayload.phone = cleanPhone;
      updatePayload.whatsapp = cleanPhone;
      updatePayload.noHp = cleanPhone;
    }

    // 3. Jika admin mengisi password baru, hash dan update passwordHash
    if (password && password.trim().length >= 6) {
      updatePayload.passwordHash = await bcrypt.hash(password.trim(), 10);
    }

    await updateDoc(doc(db, "users", id), updatePayload);

    return { 
      success: true, 
      message: `Data pengguna "${name}" berhasil diperbarui.` 
    };

  } catch (error: any) {
    console.error("Error in updateUserAction:", error);
    return { success: false, error: error.message || "Gagal memperbarui pengguna di server" };
  }
}

/**
 * Server Action: Hapus Pengguna
 */
export async function deleteUserAction(userId: string) {
  try {
    const authCheck = await verifyAdminAuth();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    if (!userId) {
      return { success: false, error: "ID pengguna tidak valid" };
    }

    const db = getServerDb();
    await deleteDoc(doc(db, "users", userId));

    return { 
      success: true, 
      message: "Pengguna berhasil dihapus dari sistem." 
    };

  } catch (error: any) {
    console.error("Error in deleteUserAction:", error);
    return { success: false, error: error.message || "Gagal menghapus pengguna" };
  }
}

/**
 * Server Action: Toggle Pengingat WA
 */
export async function toggleUserReminderAction(userId: string, newStatus: boolean) {
  try {
    const authCheck = await verifyAdminAuth();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    if (!userId) {
      return { success: false, error: "ID pengguna tidak valid" };
    }

    const db = getServerDb();
    await updateDoc(doc(db, "users", userId), {
      receiveReminders: newStatus,
      updatedAt: serverTimestamp()
    });

    return { 
      success: true, 
      message: `Status pengingat berhasil diubah ke: ${newStatus ? 'Aktif' : 'Non-aktif'}` 
    };

  } catch (error: any) {
    console.error("Error in toggleUserReminderAction:", error);
    return { success: false, error: error.message || "Gagal mengubah status pengingat" };
  }
}

/**
 * Server Action: Update No Telepon Pengguna (Khusus Admin)
 */
export async function updateUserPhoneAction(userId: string, phone: string) {
  try {
    const authCheck = await verifyAdminAuth();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    if (!userId) {
      return { success: false, error: "ID pengguna tidak valid" };
    }

    const cleanPhone = phone ? phone.trim() : "";
    const db = getServerDb();
    await updateDoc(doc(db, "users", userId), {
      phone: cleanPhone,
      whatsapp: cleanPhone,
      noHp: cleanPhone,
      updatedAt: serverTimestamp()
    });

    return { success: true, message: "Nomor telepon berhasil diperbarui." };
  } catch (error: any) {
    console.error("Error in updateUserPhoneAction:", error);
    return { success: false, error: error.message || "Gagal memperbarui nomor telepon" };
  }
}

// Schema validasi reset password oleh admin
const resetUserPasswordSchema = z.object({
  userId: z.string().min(1, "ID pengguna wajib diisi"),
  newPassword: z.string().min(6, "Password baru minimal 6 karakter")
});

/**
 * Server Action: Reset Password Pengguna (Khusus Admin)
 */
export async function resetUserPasswordAction(formData: z.infer<typeof resetUserPasswordSchema>) {
  try {
    const authCheck = await verifyAdminAuth();
    if (!authCheck.success) {
      return { success: false, error: authCheck.error };
    }

    const parseResult = resetUserPasswordSchema.safeParse(formData);
    if (!parseResult.success) {
      return { success: false, error: parseResult.error.issues[0]?.message || "Data input tidak valid" };
    }

    const { userId, newPassword } = parseResult.data;
    const passwordHash = await bcrypt.hash(newPassword.trim(), 10);

    const db = getServerDb();
    await updateDoc(doc(db, "users", userId), {
      passwordHash: passwordHash,
      updatedAt: serverTimestamp(),
      updatedBy: authCheck.user?.username || "admin"
    });

    return { 
      success: true, 
      message: "Password pengguna berhasil direset." 
    };

  } catch (error: any) {
    console.error("Error in resetUserPasswordAction:", error);
    return { success: false, error: error.message || "Gagal mereset password di server" };
  }
}

let cachedStudentCounts: { data: Record<string, number>; timestamp: number } | null = null;

export async function getClassStudentCountsAction(): Promise<Record<string, number>> {
  const now = Date.now();
  if (cachedStudentCounts && now - cachedStudentCounts.timestamp < 5 * 60 * 1000) {
    return cachedStudentCounts.data;
  }

  try {
    const db = getServerDb();
    const snap = await getDocs(
      query(collection(db, "users"), where("role", "in", ["siswa", "wali_murid"]))
    );
    const counts: Record<string, number> = {};
    snap.forEach((d) => {
      const data = d.data();
      const norm = normalizeClassName(data.className || "");
      if (norm) {
        counts[norm] = (counts[norm] || 0) + 1;
      }
    });

    cachedStudentCounts = { data: counts, timestamp: now };
    return counts;
  } catch (error) {
    console.error("Error in getClassStudentCountsAction:", error);
    return cachedStudentCounts?.data || {};
  }
  }
