import type { StatusPillTone } from "@/components/dashboard/ui/dashboard-sheet";
import type { StatusProgram, StatusPublikasi } from "@/types/cms";

export const STATUS_PUBLIKASI_META: Record<
  StatusPublikasi,
  { label: string; tone: StatusPillTone }
> = {
  PUBLISHED: { label: "Tayang", tone: "positive" },
  DRAFT: { label: "Draf", tone: "warning" },
  ARCHIVED: { label: "Arsip", tone: "neutral" },
};

export const STATUS_PROGRAM_META: Record<
  StatusProgram,
  { label: string; tone: StatusPillTone }
> = {
  RENCANA: { label: "Rencana", tone: "info" },
  AKTIF: { label: "Aktif", tone: "positive" },
  SELESAI: { label: "Selesai", tone: "neutral" },
  DITUNDA: { label: "Ditunda", tone: "warning" },
};

export const STATUS_PROGRAM_OPTIONS: {
  value: StatusProgram;
  label: string;
}[] = [
  { value: "RENCANA", label: "Rencana" },
  { value: "AKTIF", label: "Aktif" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DITUNDA", label: "Ditunda" },
];

export function generateYearOptions(): number[] {
  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = currentYear + 3; y >= currentYear - 5; y--) {
    years.push(y);
  }
  return years;
}

export function slugifyProgramName(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function toDateInputValue(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatSingleDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatProgramDateRange(
  mulai?: string | null,
  selesai?: string | null,
): string {
  const startLabel = mulai ? formatSingleDate(mulai) : "";
  const endLabel = selesai ? formatSingleDate(selesai) : "";

  if (startLabel && endLabel) return `${startLabel} – ${endLabel}`;
  if (startLabel) return `Mulai ${startLabel}`;
  if (endLabel) return `Hingga ${endLabel}`;
  return "—";
}

export function hasHtmlContent(html?: string | null): boolean {
  if (!html) return false;
  const plain = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > 0;
}

export function getToggleActionLabel(status: StatusPublikasi): string {
  if (status === "PUBLISHED") return "Jadikan Draf";
  if (status === "ARCHIVED") return "Terbitkan Kembali";
  return "Terbitkan";
}
