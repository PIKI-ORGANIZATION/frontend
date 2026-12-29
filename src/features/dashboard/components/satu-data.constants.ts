import type { StatusPillTone } from "@/components/dashboard/ui/dashboard-sheet";
import type {
  JenisKegiatan,
  LabelCountItem,
  StatusPublikasi,
} from "@/types/cms";

export type StatusDomain =
  | "keanggotaan"
  | "kta"
  | "verifikasi"
  | "program"
  | "publikasi"
  | "agenda"
  | "sumber";

interface StatusMeta {
  label: string;
  color: string;
  tone: StatusPillTone;
}

const DOMAIN_STATUS_META: Record<StatusDomain, Record<string, StatusMeta>> = {
  keanggotaan: {
    MEMBER: { label: "Anggota Resmi", color: "var(--chart-1)", tone: "positive" },
    NON_MEMBER: {
      label: "Calon / Non-Anggota",
      color: "var(--chart-4)",
      tone: "neutral",
    },
    ALUMNI: { label: "Alumni", color: "var(--chart-2)", tone: "info" },
    TIDAK_DIISI: { label: "Belum Diisi", color: "#94a3b8", tone: "neutral" },
  },
  kta: {
    ACTIVE: { label: "KTA Aktif", color: "#10b981", tone: "positive" },
    INACTIVE: { label: "Belum Aktif", color: "var(--chart-4)", tone: "warning" },
    PENDING: { label: "Menunggu Terbit", color: "#f59e0b", tone: "warning" },
    EXPIRED: { label: "Kedaluwarsa", color: "#f43f5e", tone: "danger" },
    REVOKED: { label: "Dicabut", color: "#e11d48", tone: "danger" },
    TIDAK_DIISI: { label: "Belum Diisi", color: "#94a3b8", tone: "neutral" },
  },
  verifikasi: {
    PENDING_VERIFIKASI_DPC: {
      label: "Menunggu DPC",
      color: "#f59e0b",
      tone: "warning",
    },
    PENDING_VERIFIKASI_DPD: {
      label: "Menunggu DPD",
      color: "#eab308",
      tone: "warning",
    },
    PENDING_VERIFIKASI_DPP: {
      label: "Menunggu DPP",
      color: "var(--chart-2)",
      tone: "info",
    },
    BYPASSED_TO_DPD: {
      label: "Eskalasi ke DPD",
      color: "#8b5cf6",
      tone: "info",
    },
    APPROVED: { label: "Disetujui", color: "#10b981", tone: "positive" },
    APPROVED_DPC: { label: "Disetujui DPC", color: "#10b981", tone: "positive" },
    APPROVED_DPD: { label: "Disetujui DPD", color: "#10b981", tone: "positive" },
    APPROVED_DPP: { label: "Disetujui DPP", color: "#10b981", tone: "positive" },
    VERIFIED: { label: "Terverifikasi", color: "#10b981", tone: "positive" },
    REJECTED: { label: "Ditolak", color: "#f43f5e", tone: "danger" },
    DITOLAK: { label: "Ditolak", color: "#f43f5e", tone: "danger" },
    TIDAK_DIISI: { label: "Belum Diisi", color: "#94a3b8", tone: "neutral" },
  },
  program: {
    RENCANA: { label: "Rencana", color: "var(--chart-2)", tone: "info" },
    AKTIF: { label: "Aktif Berjalan", color: "var(--chart-1)", tone: "positive" },
    SELESAI: { label: "Selesai", color: "#10b981", tone: "positive" },
    DITUNDA: { label: "Ditunda", color: "#f59e0b", tone: "warning" },
    TIDAK_DIISI: { label: "Belum Diisi", color: "#94a3b8", tone: "neutral" },
  },
  publikasi: {
    PUBLISHED: { label: "Tayang", color: "#10b981", tone: "positive" },
    DRAFT: { label: "Draf", color: "#f59e0b", tone: "warning" },
    ARCHIVED: { label: "Arsip", color: "#94a3b8", tone: "neutral" },
  },
  agenda: {
    SEGERA: { label: "Segera", color: "var(--chart-1)", tone: "info" },
    BERLANGSUNG: { label: "Berlangsung", color: "#10b981", tone: "positive" },
    SELESAI: { label: "Selesai", color: "var(--chart-3)", tone: "neutral" },
    DITUNDA: { label: "Ditunda", color: "#f59e0b", tone: "warning" },
    DIBATALKAN: { label: "Dibatalkan", color: "#f43f5e", tone: "danger" },
    TIDAK_DIISI: { label: "Belum Diisi", color: "#94a3b8", tone: "neutral" },
  },
  sumber: {
    WEB_REGISTRASI: {
      label: "Registrasi Website",
      color: "var(--chart-1)",
      tone: "info",
    },
    CMS_MANUAL: {
      label: "Input Manual CMS",
      color: "var(--chart-3)",
      tone: "neutral",
    },
    CMS_BULK_IMPORT: {
      label: "Import Massal CMS",
      color: "var(--chart-5)",
      tone: "positive",
    },
    TIDAK_DIISI: { label: "Belum Diisi", color: "#94a3b8", tone: "neutral" },
  },
};

export interface AgePresetOption {
  key: string;
  label: string;
  min?: number;
  max?: number;
}

export const AGE_PRESET_RANGES: AgePresetOption[] = [
  { key: "UNDER_20", label: "< 20 th", min: 0, max: 19 },
  { key: "20_25", label: "20-25 th", min: 20, max: 25 },
  { key: "26_35", label: "26-35 th", min: 26, max: 35 },
  { key: "36_45", label: "36-45 th", min: 36, max: 45 },
  { key: "46_55", label: "46-55 th", min: 46, max: 55 },
  { key: "56_PLUS", label: "56+ th", min: 56, max: undefined },
];

export function computeAgeYearsFromIso(iso?: string | null): number | null {
  if (!iso) return null;
  const dob = new Date(iso);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getUTCFullYear();
  const mDiff = now.getMonth() - dob.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

const FALLBACK_CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export const JENIS_KEGIATAN_LABEL: Record<JenisKegiatan, string> = {
  OFFLINE: "Luring",
  ONLINE: "Daring",
  HYBRID: "Hibrida",
};

export const STATUS_PUBLIKASI_META: Record<
  StatusPublikasi,
  { label: string; tone: StatusPillTone }
> = {
  PUBLISHED: { label: "Tayang", tone: "positive" },
  DRAFT: { label: "Draf", tone: "warning" },
  ARCHIVED: { label: "Arsip", tone: "neutral" },
};

export function humanizeFallbackLabel(raw: string): string {
  if (!raw || raw === "TIDAK_DIISI") return "Belum Diisi";
  return raw
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function resolveStatusMeta(
  domain: StatusDomain,
  rawLabel: string,
  index = 0,
): StatusMeta {
  const key = rawLabel?.toUpperCase?.() || "TIDAK_DIISI";
  const mapped = DOMAIN_STATUS_META[domain][key];
  if (mapped) return mapped;
  return {
    label: humanizeFallbackLabel(rawLabel),
    color: FALLBACK_CHART_COLORS[index % FALLBACK_CHART_COLORS.length],
    tone: "neutral",
  };
}

export function sumLabelCounts(items: LabelCountItem[] | undefined): number {
  if (!items || items.length === 0) return 0;
  return items.reduce((sum, item) => sum + (item.jumlah || 0), 0);
}

export function countMatchingLabels(
  items: LabelCountItem[] | undefined,
  predicate: (label: string) => boolean,
): number {
  if (!items || items.length === 0) return 0;
  return items.reduce(
    (sum, item) => (predicate(item.label.toUpperCase()) ? sum + item.jumlah : sum),
    0,
  );
}

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const MONTH_LONG_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatMonthShort(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const year = match[1].slice(2);
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTH_SHORT_ID[monthIdx] ?? match[2];
  return `${monthName} ${year}`;
}

export function formatMonthLong(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTH_LONG_ID[monthIdx] ?? match[2];
  return `${monthName} ${match[1]}`;
}

export function formatAgendaDateBadge(iso: string): {
  day: string;
  month: string;
  time: string;
} {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { day: "--", month: "---", time: "--:--" };
  }
  const day = String(d.getDate()).padStart(2, "0");
  const month = (MONTH_SHORT_ID[d.getMonth()] ?? "").toUpperCase();
  const time = d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { day, month, time };
}
