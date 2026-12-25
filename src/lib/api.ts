import Cookies from "js-cookie";
import { notifyAuthChange } from "@/hooks/useCurrentUser";
import { decodeToken } from "@/lib/utils";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

const ACCESS_TOKEN_COOKIE = "token";
const SESSION_HINT_COOKIE = "piki_session";
const PROACTIVE_REFRESH_BUFFER_MS = 90_000; // Perbarui otomatis bila sisa <= 90 detik

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export interface ApiFetchOptions extends RequestInit {
  /** Jika true, header Authorization & silent refresh tidak digunakan (untuk endpoint publik) */
  skipAuth?: boolean;
}

function getCookieBaseOptions() {
  return {
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

/**
 * Menyimpan accessToken jangka pendek dan penanda sesi (non-sensitif) untuk
 * koordinasi dengan Next.js middleware dan silent refresh.
 */
export function setSessionCookies(
  accessToken: string,
  remember?: boolean,
): void {
  const base = getCookieBaseOptions();
  const prevHint = Cookies.get(SESSION_HINT_COOKIE);
  const isRemember =
    remember !== undefined ? remember : prevHint === "30";
  const hintDays = isRemember ? 30 : 7;

  Cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    ...base,
    expires: 1,
  });
  Cookies.set(SESSION_HINT_COOKIE, isRemember ? "30" : "1", {
    ...base,
    expires: hintDays,
  });
  notifyAuthChange();
}

export function clearSessionCookies(): void {
  Cookies.remove(ACCESS_TOKEN_COOKIE);
  Cookies.remove(SESSION_HINT_COOKIE);
  notifyAuthChange();
}

export function hasRefreshableSession(): boolean {
  return Boolean(Cookies.get(SESSION_HINT_COOKIE));
}

function isTokenExpiringSoon(token: string, bufferMs = 0): boolean {
  const payload = decodeToken(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000 - bufferMs;
}

function redirectToExpiredLogin(): void {
  if (typeof window !== "undefined") {
    if (!window.location.pathname.startsWith("/login")) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login?expired=true";
    }
  }
}

// Single-flight promise agar banyak request 401 paralel hanya mengirim 1 POST /auth/refresh
let inflightRefresh: Promise<string | null> | null = null;

/**
 * Menukar HttpOnly refresh token cookie (`piki_rt`) di server dengan accessToken baru.
 * Aman terhadap pemanggilan paralel (single-flight queue).
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionCookies();
        return null;
      }

      if (!res.ok) {
        return null;
      }

      const data = (await res.json().catch(() => null)) as {
        accessToken?: string;
      } | null;

      if (!data?.accessToken) {
        clearSessionCookies();
        return null;
      }

      setSessionCookies(data.accessToken);
      return data.accessToken;
    } catch {
      // Kegagalan jaringan sementara: jangan langsung menghapus cookie sesi
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

/**
 * Memastikan accessToken tersedia dan belum hampir kedaluwarsa.
 * Cocok dipanggil proaktif (misalnya sebelum upload XHR CKEditor atau saat tab kembali aktif).
 */
export async function ensureFreshAccessToken(): Promise<string | null> {
  const current = Cookies.get(ACCESS_TOKEN_COOKIE);

  if (current && !isTokenExpiringSoon(current, PROACTIVE_REFRESH_BUFFER_MS)) {
    return current;
  }

  if (!current && !hasRefreshableSession()) {
    return null;
  }

  const refreshed = await refreshAccessToken();
  if (refreshed) return refreshed;

  // Bila token saat ini belum benar-benar expired (misal hanya gagal jaringan saat proaktif), tetap gunakan
  if (current && !isTokenExpiringSoon(current, 0)) {
    return current;
  }

  return null;
}

/**
 * Wrapper fetch terautentikasi tingkat rendah yang mengembalikan raw `Response`.
 * Cocok untuk unduhan biner/PDF (`res.blob()`) sekaligus tetap menikmati silent refresh otomatis.
 */
export async function authorizedFetch(
  endpoint: string,
  options: ApiFetchOptions = {},
): Promise<Response> {
  const { skipAuth = false, ...fetchOptions } = options;
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE}${cleanEndpoint}`;

  const buildHeaders = (token?: string | null) => {
    const headers = new Headers(fetchOptions.headers || {});
    if (
      !headers.has("Content-Type") &&
      !(fetchOptions.body instanceof FormData)
    ) {
      headers.set("Content-Type", "application/json");
    }
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  };

  let token: string | null = null;
  if (!skipAuth) {
    token = await ensureFreshAccessToken();
  }

  let res = await fetch(url, {
    ...fetchOptions,
    credentials: skipAuth ? fetchOptions.credentials : "include",
    headers: buildHeaders(token),
  });

  // Jika 401 pada endpoint terautentikasi, coba silent refresh 1 kali lalu ulangi request
  if (res.status === 401 && !skipAuth) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      res = await fetch(url, {
        ...fetchOptions,
        credentials: "include",
        headers: buildHeaders(refreshedToken),
      });
    }
  }

  // Jika tetap 401 setelah upaya refresh, cabut sesi lokal & arahkan ke /login?expired=true
  if (res.status === 401 && !skipAuth) {
    clearSessionCookies();
    redirectToExpiredLogin();
    throw new ApiError(
      "Sesi Anda telah kedaluwarsa. Silakan masuk kembali.",
      401,
    );
  }

  return res;
}

/**
 * Client fetch terpusat untuk komunikasi JSON dengan backend API PIKI.
 * - Otomatis menyisipkan Authorization: Bearer <token> + credentials: "include".
 * - Melakukan silent refresh otomatis saat token mendekati expired atau menerima 401.
 * - Mendukung FormData (Content-Type dibiarkan otomatis oleh browser).
 * - Menangani 403 Forbidden dan error payload backend secara konsisten.
 */
export async function apiFetch<T>(
  endpoint: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const res = await authorizedFetch(endpoint, options);

  if (res.status === 403) {
    const forbiddenData = await res.json().catch(() => null);
    const forbiddenMsg =
      forbiddenData?.message ||
      "Anda tidak memiliki izin untuk mengakses sumber daya ini.";
    throw new ApiError(forbiddenMsg, 403, forbiddenData);
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const errorMsg =
      data?.message ||
      data?.error ||
      (typeof data === "string"
        ? data
        : `Terjadi kesalahan (Kode: ${res.status})`);
    throw new ApiError(errorMsg, res.status, data);
  }

  return data as T;
}

/**
 * Mengakhiri sesi login perangkat saat ini secara aman:
 * 1. Memanggil POST /api/v1/auth/logout untuk mencabut RefreshToken di DB,
 *    menghapus cookie HttpOnly `piki_rt`, dan mem-blacklist accessToken di Redis.
 * 2. Selalu menghapus cookie lokal pada blok `finally`.
 */
export async function logoutSession(): Promise<void> {
  const token = Cookies.get(ACCESS_TOKEN_COOKIE);
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch {
    // Abaikan kegagalan jaringan saat logout agar pencabutan sesi lokal tetap berjalan
  } finally {
    clearSessionCookies();
  }
}

/**
 * Mengakhiri seluruh sesi login di semua perangkat secara bersamaan:
 * - Memanggil POST /api/v1/auth/logout-all (menaikkan tokenVersion + mencabut semua RefreshToken).
 * - Menghapus cookie lokal pada blok `finally`.
 */
export async function logoutAllSessions(): Promise<void> {
  try {
    const token = await ensureFreshAccessToken();
    await fetch(`${API_BASE}/auth/logout-all`, {
      method: "POST",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } finally {
    clearSessionCookies();
  }
}
