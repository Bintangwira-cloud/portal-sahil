import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const AUTH_COOKIE_NAME = "sahil_auth_token";

const JWT_SECRET_STRING = process.env.SESSION_SECRET || "sahil-portal-secret-key-super-secure-jwt-2026-fallback-production";
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

export interface SessionUser {
  id: string;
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
  gender?: string;
  isWaliKelas?: boolean;
  waliKelasFor?: string;
}

/**
 * Sign a new JWT session token with 7-day expiration
 */
export async function signSessionToken(user: SessionUser): Promise<string> {
  return await new SignJWT({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    className: user.className || "",
    category: user.category || "",
    email: user.email || "",
    phone: user.phone || "",
    isWaliKelas: user.isWaliKelas || false,
    waliKelasFor: user.waliKelasFor || ""
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

/**
 * Verify a JWT session token and extract sanitized user payload
 */
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (!payload || typeof payload !== "object" || !payload.id || !payload.role) {
      return null;
    }
    return {
      id: String(payload.id),
      username: String(payload.username || ""),
      name: String(payload.name || ""),
      role: payload.role as SessionUser["role"],
      className: payload.className ? String(payload.className) : undefined,
      category: payload.category ? String(payload.category) : undefined,
      email: payload.email ? String(payload.email) : undefined,
      phone: payload.phone ? String(payload.phone) : undefined,
      isWaliKelas: Boolean(payload.isWaliKelas),
      waliKelasFor: payload.waliKelasFor ? String(payload.waliKelasFor) : undefined
    };
  } catch (err) {
    return null;
  }
}
