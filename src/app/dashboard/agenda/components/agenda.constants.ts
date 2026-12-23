import type { StatusPillTone } from "@/components/dashboard/ui/dashboard-sheet";
import type {
  Agenda,
  JenisKegiatan,
  StatusAgenda,
  StatusPublikasi,
} from "@/types/cms";

export const STATUS_PUBLIKASI_META: Record<
  StatusPublikasi,
  { label: string; tone: StatusPillTone }
> = {
  PUBLISHED: { label: "Tayang", tone: "positive" },
  DRAFT: { label: "Draf", tone: "warning" },
  ARCHIVED: { label: "Arsip", tone: "neutral" },
};

export const JENIS_KEGIATAN_META: Record<
  JenisKegiatan,
  { label: string; shortLabel: string; description: string }
> = {
  OFFLINE: {
    label: "Luring (Tatap Muka)",
    shortLabel: "Luring",
    description: "Lokasi fisik",
  },
  ONLINE: {
    label: "Daring (Online)",
    shortLabel: "Daring",
    description: "Tautan meeting",
  },
  HYBRID: {
    label: "Hibrida (Hybrid)",
    shortLabel: "Hibrida",
    description: "Lokasi & online",
  },
};

export const STATUS_AGENDA_OPTIONS: {
  value: StatusAgenda;
  label: string;
}[] = [
  { value: "SEGERA", label: "Segera" },
  { value: "BERLANGSUNG", label: "Berlangsung" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DITUNDA", label: "Ditunda" },
  { value: "DIBATALKAN", label: "Dibatalkan" },
];

/**
 * Menghitung badge status efektif sesuai kontrak §6.1:
 * dihitung dari tanggalMulai/tanggalSelesai, lalu ditimpa bila statusAgenda = DITUNDA / DIBATALKAN.
 */
export function resolveAgendaEffectiveStatus(
  item: Pick<Agenda, "tanggalMulai" | "tanggalSelesai" | "statusAgenda">,
): { label: string; tone: StatusPillTone } {
  if (item.statusAgenda === "DITUNDA") {
    return { label: "Ditunda", tone: "warning" };
  }
  if (item.statusAgenda === "DIBATALKAN") {
    return { label: "Dibatalkan", tone: "danger" };
  }

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const start = new Date(item.tanggalMulai);
  const end = item.tanggalSelesai ? new Date(item.tanggalSelesai) : null;

  if (Number.isNaN(start.getTime())) {
    return { label: "Segera", tone: "info" };
  }

  if (start > now) {
    return { label: "Mendatang", tone: "info" };
  }

  if ((end && end < now) || (!end && start < startOfToday)) {
    return { label: "Selesai", tone: "neutral" };
  }

  return { label: "Berlangsung", tone: "positive" };
}

function formatTimeHm(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatAgendaSchedule(
  mulai: string,
  selesai?: string | null,
): { dateText: string; timeText: string } {
  const start = new Date(mulai);
  if (Number.isNaN(start.getTime())) {
    return { dateText: "—", timeText: "" };
  }

  const startDate = start.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const startTime = formatTimeHm(start);

  if (!selesai) {
    return { dateText: startDate, timeText: `${startTime} WIB` };
  }

  const end = new Date(selesai);
  if (Number.isNaN(end.getTime())) {
    return { dateText: startDate, timeText: `${startTime} WIB` };
  }

  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  if (sameDay) {
    return {
      dateText: startDate,
      timeText: `${startTime}–${formatTimeHm(end)} WIB`,
    };
  }

  const endDate = end.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return {
    dateText: `${startDate} – ${endDate}`,
    timeText: `${startTime}–${formatTimeHm(end)} WIB`,
  };
}

export function formatAgendaFullDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const dateLabel = date.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `${dateLabel}, ${formatTimeHm(date)} WIB`;
}

export function slugifyAgendaName(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    new URL(trimmed);
    return true;
  } catch {
    return false;
  }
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

export function getToggleAgendaLabel(status: StatusPublikasi): string {
  if (status === "PUBLISHED") return "Jadikan Draf";
  if (status === "ARCHIVED") return "Terbitkan Kembali";
  return "Terbitkan";
}
