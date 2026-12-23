import { ApiError, apiFetch } from "@/lib/api";
import type { CmsPagination, PaginatedList } from "@/types/cms";

const DEFAULT_PAGINATION: CmsPagination = {
  currentPage: 1,
  pageSize: 10,
  total: 0,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Menyusun query string dari objek parameter, mengabaikan undefined, null, dan string kosong.
 */
export function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

/**
 * Mengekstrak `{ items, pagination }` dari envelope `{ success, message, data: { result, pagination } }`.
 */
export function unwrapPaginated<T>(payload: unknown): PaginatedList<T> {
  if (!isRecord(payload)) {
    return { items: [], pagination: { ...DEFAULT_PAGINATION } };
  }

  const container = isRecord(payload.data) ? payload.data : payload;
  const rawItems = Array.isArray(container.result)
    ? (container.result as T[])
    : Array.isArray(container.items)
      ? (container.items as T[])
      : [];

  const rawPagination = isRecord(container.pagination)
    ? container.pagination
    : null;

  const pagination: CmsPagination = rawPagination
    ? {
        currentPage:
          typeof rawPagination.currentPage === "number"
            ? rawPagination.currentPage
            : DEFAULT_PAGINATION.currentPage,
        pageSize:
          typeof rawPagination.pageSize === "number"
            ? rawPagination.pageSize
            : DEFAULT_PAGINATION.pageSize,
        total:
          typeof rawPagination.total === "number"
            ? rawPagination.total
            : rawItems.length,
      }
    : {
        currentPage: 1,
        pageSize: rawItems.length || DEFAULT_PAGINATION.pageSize,
        total: rawItems.length,
      };

  return { items: rawItems, pagination };
}

/**
 * Mengekstrak properti `data` dari envelope `{ success?, message?, data }` secara aman.
 */
export function unwrapData<T>(payload: unknown): T {
  if (isRecord(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
}

/**
 * Mengekstrak pesan error yang ramah pengguna dari ApiError atau validasi Zod backend.
 */
export function extractCmsErrorMessage(
  error: unknown,
  fallback = "Terjadi kesalahan",
): string {
  if (error instanceof ApiError) {
    if (isRecord(error.data) && isRecord(error.data.errors)) {
      const fieldErrors = error.data.errors.fieldErrors;
      if (isRecord(fieldErrors)) {
        const messages: string[] = [];
        for (const [field, value] of Object.entries(fieldErrors)) {
          if (Array.isArray(value)) {
            const joined = value
              .filter((item): item is string => typeof item === "string")
              .join(", ");
            if (joined) messages.push(`${field}: ${joined}`);
          }
        }
        if (messages.length > 0) return messages.join("; ");
      }
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

/**
 * Mengekstrak map error per-field (`field -> message`) dari respons validasi Zod backend (400).
 */
export function extractCmsFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  if (!isRecord(error.data) || !isRecord(error.data.errors)) return {};

  const fieldErrors = error.data.errors.fieldErrors;
  if (!isRecord(fieldErrors)) return {};

  const result: Record<string, string> = {};
  for (const [field, value] of Object.entries(fieldErrors)) {
    if (Array.isArray(value)) {
      const first = value.find(
        (item): item is string => typeof item === "string" && item.trim().length > 0,
      );
      if (first) result[field] = first;
    }
  }
  return result;
}

/**
 * Mengonversi ISO date string menjadi format `YYYY-MM-DDTHH:mm` (timezone lokal) untuk `<input type="datetime-local">`.
 */
export function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Mengonversi nilai `<input type="datetime-local">` menjadi ISO string untuk backend.
 */
export function fromDatetimeLocalToIso(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/**
 * Menormalisasi string kosong menjadi null untuk payload opsional backend.
 */
export function emptyToNull(value?: string | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Mengunggah berkas gambar/media CMS ke endpoint `POST /upload`.
 */
export async function uploadCmsMedia(
  file: File,
): Promise<{ url: string; filename?: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiFetch<unknown>("/upload", {
    method: "POST",
    body: formData,
  });

  if (isRecord(response) && typeof response.url === "string" && response.url) {
    return {
      url: response.url,
      filename:
        typeof response.filename === "string" ? response.filename : undefined,
    };
  }

  throw new Error("Respons unggahan tidak menyertakan URL berkas.");
}
