import React from "react";
import {
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Code2,
  Compass,
  Cpu,
  Factory,
  FlaskConical,
  Globe,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Megaphone,
  Palette,
  Scale,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { StatusPillTone } from "@/components/dashboard/ui/dashboard-sheet";
import { getSafeImageSrc } from "@/features/galeri/types";
import type { StatusPublikasi } from "@/types/cms";

export const STATUS_PUBLIKASI_META: Record<
  StatusPublikasi,
  { label: string; tone: StatusPillTone }
> = {
  PUBLISHED: { label: "Tayang", tone: "positive" },
  DRAFT: { label: "Draf", tone: "warning" },
  ARCHIVED: { label: "Arsip", tone: "neutral" },
};

export interface BidangProfesiIconOption {
  name: string;
  label: string;
  icon: LucideIcon;
}

export const BIDANG_PROFESI_ICON_OPTIONS: readonly BidangProfesiIconOption[] = [
  { name: "Briefcase", label: "Bisnis & Manajemen", icon: Briefcase },
  { name: "Cpu", label: "Teknologi Informasi", icon: Cpu },
  { name: "Code2", label: "Rekayasa Perangkat Lunak", icon: Code2 },
  { name: "Stethoscope", label: "Kesehatan & Medis", icon: Stethoscope },
  { name: "Scale", label: "Hukum & Advokasi", icon: Scale },
  { name: "GraduationCap", label: "Pendidikan & Akademisi", icon: GraduationCap },
  { name: "Landmark", label: "Pemerintahan & Kebijakan", icon: Landmark },
  { name: "Calculator", label: "Keuangan & Akuntansi", icon: Calculator },
  { name: "Building2", label: "Arsitektur & Properti", icon: Building2 },
  { name: "Wrench", label: "Teknik & Infrastruktur", icon: Wrench },
  { name: "Sprout", label: "Pertanian & Lingkungan", icon: Sprout },
  { name: "FlaskConical", label: "Sains & Riset", icon: FlaskConical },
  { name: "Palette", label: "Seni & Industri Kreatif", icon: Palette },
  { name: "Megaphone", label: "Komunikasi & Media", icon: Megaphone },
  { name: "HeartHandshake", label: "Sosial & Pelayanan", icon: HeartHandshake },
  { name: "BookOpen", label: "Teologi & Literasi", icon: BookOpen },
  { name: "Factory", label: "Industri & Manufaktur", icon: Factory },
  { name: "ShieldCheck", label: "Keamanan & Pertahanan", icon: ShieldCheck },
  { name: "Globe", label: "Hubungan Internasional", icon: Globe },
  { name: "Compass", label: "Kewirausahaan", icon: Compass },
];

const ICON_LOOKUP = new Map<string, LucideIcon>(
  BIDANG_PROFESI_ICON_OPTIONS.map((opt) => [opt.name.toLowerCase(), opt.icon]),
);

export function isImageIconValue(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
  );
}

export function resolveLucideIcon(
  name: string | null | undefined,
): LucideIcon | null {
  if (!name) return null;
  return ICON_LOOKUP.get(name.trim().toLowerCase()) ?? null;
}

export function BidangProfesiIcon({
  ikon,
  alt,
  className = "size-4",
}: {
  ikon: string | null | undefined;
  alt?: string;
  className?: string;
}) {
  const trimmed = ikon?.trim() || "";

  if (trimmed && isImageIconValue(trimmed)) {
    const safeSrc = getSafeImageSrc(trimmed, "");
    if (safeSrc) {
      return React.createElement("img", {
        src: safeSrc,
        alt: alt || "Ikon bidang profesi",
        className: `${className} object-contain`,
      });
    }
  }

  const IconComponent = resolveLucideIcon(trimmed) ?? Briefcase;
  return React.createElement(IconComponent, {
    className,
    "aria-hidden": true,
  });
}

export function slugifyBidangProfesiName(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 140);
}

export function hasHtmlContent(html: string | null | undefined): boolean {
  if (!html) return false;
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim().length > 0;
}

export function stripHtmlPreview(
  html: string | null | undefined,
  maxLength = 96,
): string {
  if (!html) return "";
  const plain = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}…`;
}

export function formatIndonesianDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getToggleBidangProfesiLabel(status: StatusPublikasi): string {
  if (status === "PUBLISHED") return "Jadikan Draf";
  if (status === "ARCHIVED") return "Terbitkan Kembali";
  return "Terbitkan";
}

export function isValidIconValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (isImageIconValue(trimmed)) {
    if (trimmed.startsWith("/")) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }
  return /^[A-Za-z][A-Za-z0-9-]{0,63}$/.test(trimmed);
}
