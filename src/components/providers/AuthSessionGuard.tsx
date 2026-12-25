"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import {
  clearSessionCookies,
  ensureFreshAccessToken,
  hasRefreshableSession,
  refreshAccessToken,
} from "@/lib/api";
import { decodeToken } from "@/lib/utils";

/**
 * Menjaga kesinambungan sesi di area terproteksi (`/dashboard/*` & `/portal/*`):
 * 1. Saat hard refresh (F5) ketika accessToken sudah kedaluwarsa namun HttpOnly refresh token
 *    masih aktif, otomatis melakukan silent refresh lalu menyegarkan Server Components (`router.refresh()`).
 * 2. Saat pengguna kembali ke tab setelah laptop sleep/idle, otomatis memperbarui token secara diam-diam.
 */
export function AuthSessionGuard() {
  const router = useRouter();
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    const bootstrapSession = async () => {
      const currentToken = Cookies.get("token");
      const payload = currentToken ? decodeToken(currentToken) : null;
      const isExpiredOrMissing =
        !currentToken ||
        !payload ||
        (typeof payload.exp === "number" && Date.now() >= payload.exp * 1000);

      if (isExpiredOrMissing) {
        if (!hasRefreshableSession()) {
          clearSessionCookies();
          router.replace("/login?expired=true");
          return;
        }

        const refreshed = await refreshAccessToken();
        if (refreshed) {
          router.refresh();
        } else {
          clearSessionCookies();
          router.replace("/login?expired=true");
        }
        return;
      }

      // Token masih valid: lakukan pembaruan proaktif jika tinggal <= 90 detik
      const fresh = await ensureFreshAccessToken();
      if (fresh && fresh !== currentToken) {
        router.refresh();
      }
    };

    void bootstrapSession();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void ensureFreshAccessToken();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router]);

  return null;
}
