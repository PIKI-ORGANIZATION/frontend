import type { FormStepItem } from "@/components/ui/form-stepper";
import type {
  PenempatanMedia,
  SingleMediaType,
  StatusPublikasi,
  SumberVideo,
} from "@/features/galeri/types";

export type GaleriStepIndex = 0 | 1 | 2;

export type GaleriFieldKey =
  | "url"
  | "thumbnailUrl"
  | "title"
  | "customKategori"
  | "tanggal";

export type GaleriFormErrors = Partial<Record<GaleriFieldKey, string>>;

export interface UploadedVideoInfo {
  originalName?: string;
  size?: number;
}

export interface GaleriFormState {
  type: SingleMediaType;
  sumberVideo: SumberVideo;
  title: string;
  deskripsi: string;
  isCustomCategory: boolean;
  customKategori: string;
  kategori: string;
  url: string;
  thumbnailUrl: string;
  tanggal: string;
  lokasi: string;
  duration: string;
  featured: boolean;
  status: StatusPublikasi;
  penempatan: PenempatanMedia[];
  cabangUuid: string | null;
}

export const GALERI_WIZARD_STEPS: readonly FormStepItem[] = [
  {
    id: "media",
    label: "Tipe & Media",
    description: "Pilih format dokumentasi dan unggah atau tempel tautan media.",
  },
  {
    id: "detail",
    label: "Detail Acara",
    description: "Judul, kategori kegiatan, tanggal pelaksanaan, dan deskripsi.",
  },
  {
    id: "publikasi",
    label: "Publikasi",
    description: "Pengaturan status tayang, penempatan, dan wilayah pemilik.",
  },
] as const;

export const GALERI_FIELD_STEP_MAP: Record<GaleriFieldKey, GaleriStepIndex> = {
  url: 0,
  thumbnailUrl: 0,
  title: 1,
  customKategori: 1,
  tanggal: 1,
};

export const GALERI_FIELD_DOM_ID_MAP: Record<GaleriFieldKey, string> = {
  url: "galeri-media-url",
  thumbnailUrl: "galeri-media-thumb",
  title: "media-title",
  customKategori: "media-custom-kategori",
  tanggal: "media-tanggal",
};

/** Ekstrak ID video YouTube (11 karakter) dari berbagai format URL YouTube. */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp =
    /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

/** Normalisasi URL Post/Reel Instagram dan bersihkan parameter tracking. */
export function normalizeInstagramUrl(rawUrl: string): {
  cleanUrl: string;
  postType: "p" | "reel";
  code: string;
  embedUrl: string;
} | null {
  if (!rawUrl) return null;
  const match = rawUrl
    .trim()
    .match(/instagram\.com\/(?:[\w.]+\/)?(p|reels?|tv)\/([a-zA-Z0-9_-]+)/i);
  if (!match) return null;
  const postType = match[1].toLowerCase().startsWith("reel") ? "reel" : "p";
  const code = match[2];
  return {
    cleanUrl: `https://www.instagram.com/${postType}/${code}/`,
    postType,
    code,
    embedUrl: `https://www.instagram.com/${postType}/${code}/embed`,
  };
}
