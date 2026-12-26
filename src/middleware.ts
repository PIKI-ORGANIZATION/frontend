import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decodeToken } from "@/lib/utils";
import {
  canAccessDashboardPath,
  hasRole,
  isDashboardAdmin,
  ROLE_GROUPS,
} from "@/lib/rbac";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const hasSessionHint = Boolean(request.cookies.get("piki_session")?.value);
  const pathname = request.nextUrl.pathname;
  const isDashboard = pathname.startsWith("/dashboard");
  const isPortal = pathname.startsWith("/portal");
  const isLogin = pathname === "/login";

  // 1. Jika mencoba masuk ke area terproteksi tanpa token maupun sesi refresh
  if ((isDashboard || isPortal) && !token && !hasSessionHint) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  let user = null;
  let isTokenExpired = false;

  if (token) {
    user = decodeToken(token);

    // Token rusak / gagal didekode
    if (!user) {
      if (isDashboard || isPortal) {
        if (hasSessionHint) {
          // Biarkan AuthSessionGuard mencoba silent refresh sebelum redirect
          const response = NextResponse.next();
          response.cookies.delete("token");
          return response;
        }
        const response = NextResponse.redirect(
          new URL("/login?expired=true", request.url),
        );
        response.cookies.delete("token");
        response.cookies.delete("piki_session");
        return response;
      }
      const response = NextResponse.next();
      response.cookies.delete("token");
      return response;
    }

    // Cek masa berlaku JWT (exp dalam detik)
    if (user.exp && Date.now() >= user.exp * 1000) {
      isTokenExpired = true;
      if (isDashboard || isPortal) {
        if (hasSessionHint) {
          // Access token 15m habis, tapi HttpOnly refresh token masih ada:
          // biarkan halaman memuat agar AuthSessionGuard melakukan silent refresh tanpa menendang user.
          return NextResponse.next();
        }
        const response = NextResponse.redirect(
          new URL("/login?expired=true", request.url),
        );
        response.cookies.delete("token");
        response.cookies.delete("piki_session");
        return response;
      }
      // Di halaman auth/publik, bersihkan access token yang sudah basi
      const response = NextResponse.next();
      response.cookies.delete("token");
      return response;
    }
  } else if ((isDashboard || isPortal) && hasSessionHint) {
    // Access token belum ada tapi sesi refresh masih ada → biarkan AuthSessionGuard bootstrap
    return NextResponse.next();
  }

  const hasValidToken = Boolean(token && user && !isTokenExpired);
  const isAdmin = isDashboardAdmin(user);
  const isMember = hasRole(user, ROLE_GROUPS.USERS);

  // 2. Jika sudah login valid dan membuka /login
  if (isLogin && hasValidToken) {
    if (isAdmin) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  // 3. Route Protection, Isolation & Centralized Deny-by-Default RBAC
  if (hasValidToken && user) {
    // Blokir Anggota tanpa role Admin dari Dashboard Admin
    if (isDashboard && !isAdmin) {
      return NextResponse.redirect(new URL("/portal", request.url));
    }

    // Blokir Admin murni (tanpa role USER/MEMBER) dari Portal Anggota
    if (isPortal && isAdmin && !isMember) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Enforce Centralized Deny-by-Default Permission Policy pada /dashboard/*
    if (isDashboard && isAdmin && pathname !== "/dashboard") {
      if (!canAccessDashboardPath(pathname, user)) {
        const deniedUrl = new URL("/dashboard", request.url);
        deniedUrl.searchParams.set("denied", "1");
        deniedUrl.searchParams.set("from", pathname);
        return NextResponse.redirect(deniedUrl);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/portal/:path*", "/login", "/"],
};
