import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/server/jwt";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/",
    "/ikhtibar/:path*"
  ]
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = request.headers.get("host") || "";

  // 0. Subdomain rewrite support (e.g. ikhtibar.portal-sahil.vercel.app or tes.sahil.id)
  const isIkhtibarSubdomain =
    hostname.startsWith("ikhtibar.") ||
    hostname.startsWith("tes-lisan.") ||
    hostname.startsWith("arab.") ||
    hostname.startsWith("tes.");

  if (isIkhtibarSubdomain && pathname === "/") {
    return NextResponse.rewrite(new URL("/ikhtibar", request.url));
  }
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;

  // 1. If accessing login landing page ('/') while already authenticated -> redirect to /dashboard
  if (pathname === "/") {
    if (user) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // 2. Protected routes under /dashboard/*
  if (pathname.startsWith("/dashboard")) {
    if (!user) {
      // Unauthenticated -> redirect to login
      const response = NextResponse.redirect(new URL("/", request.url));
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }

    // Role-based Access Control (RBAC) Guard
    if (pathname.startsWith("/dashboard/admin")) {
      const isTeacherViewingRapot = pathname.startsWith("/dashboard/admin/rapot") && (user.role === "guru" || user.role === "wali_kelas");
      if (user.role !== "admin" && !isTeacherViewingRapot) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    } else if (pathname.startsWith("/dashboard/guru")) {
      if (user.role === "pengajar_tahsina" && !pathname.startsWith("/dashboard/guru/absen")) {
        return NextResponse.redirect(new URL("/dashboard/guru/absen?tab=students", request.url));
      }
      if (user.role !== "guru" && user.role !== "wali_kelas" && user.role !== "pengajar_tahsina" && user.role !== "admin") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    } else if (pathname.startsWith("/dashboard/siswa")) {
      if (user.role !== "siswa" && user.role !== "wali_murid" && user.role !== "admin") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }

    // Inject user info headers for server components
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", user.id);
    requestHeaders.set("x-user-role", user.role);
    requestHeaders.set("x-user-name", user.name);

    return NextResponse.next({
      request: {
        headers: requestHeaders
      }
    });
  }

  return NextResponse.next();
}
