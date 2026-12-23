import type { PermissionItem } from "./types";

export interface PermissionGroupDefinition {
  id: string;
  label: string;
  description: string;
  match: (code: string) => boolean;
}

export interface GroupedPermissionSection {
  id: string;
  label: string;
  description: string;
  permissions: PermissionItem[];
}

const ROLE_DISPLAY_NAMES: Record<string, string> = {
  SUPER_ADMIN: "Super Admin (DPP)",
  ADMIN_DPP: "Admin DPP",
  ADMIN_CABANG: "Admin Cabang",
  ADMIN_DPC: "Admin DPC",
  KETUA_CABANG: "Ketua Cabang",
  USER: "Anggota / User",
  MEMBER: "Anggota",
};

export function isSystemLockedRole(namaRole?: string | null): boolean {
  return (namaRole || "").toUpperCase() === "SUPER_ADMIN";
}

export function formatRoleDisplayName(namaRole: string): string {
  const upper = namaRole.toUpperCase();
  if (ROLE_DISPLAY_NAMES[upper]) return ROLE_DISPLAY_NAMES[upper];
  return namaRole
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function normalizeRoleCodeInput(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_\s]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_");
}

const ACTION_LABELS: Record<string, string> = {
  READ: "Lihat",
  CREATE: "Buat",
  UPDATE: "Ubah",
  DELETE: "Hapus",
  ARCHIVE: "Arsipkan",
  APPROVE: "Setujui / Verifikasi",
  REJECT: "Tolak",
  PUBLISH: "Terbitkan",
  MANAGE: "Kelola Penuh",
  EXPORT: "Ekspor",
  ASSIGN: "Tugaskan",
};

const RESOURCE_LABELS: Record<string, string> = {
  SENIOR: "Data Anggota",
  ANGGOTA: "Data Anggota",
  REGISTRASI: "Registrasi & Verifikasi",
  CABANG: "Wilayah & Cabang",
  AKUN: "Akun Admin",
  ROLE: "Role & Hak Akses",
  NEWS_UTAMA: "Berita Utama",
  NEWS_KATEGORI: "Kategori Berita",
  NEWS_TAG: "Tag Berita",
  STRUKTUR: "Kepengurusan & Struktur",
  PROGRAM: "Program Kerja",
  AGENDA: "Agenda Kegiatan",
  GALERI: "Galeri & Dokumentasi",
  FAQ: "Pertanyaan Umum (FAQ)",
  SEJARAH: "Linimasa Sejarah",
  APP_SETTING: "Pengaturan Landing Page",
  BIDANG_PROFESI: "Bidang Profesi & Pekerjaan",
  ARSIP: "Arsip Dokumen",
  PENGADUAN: "Pengaduan",
  GRIT: "Data GRIT",
};

const PERMISSION_EXACT_LABELS: Record<string, string> = {
  MANAGE_ALL_CABANG: "Akses Seluruh Wilayah (Nasional / DPP)",
  MANAGE_PAGE_SETTINGS: "Kelola Pengaturan Halaman Publik",
  SEJARAH_MANAGE: "Kelola Linimasa Sejarah",
  APP_SETTING_MANAGE: "Kelola Pengaturan Landing Page",
  BIDANG_PROFESI_MANAGE: "Kelola Bidang Profesi & Pekerjaan",
};

export function formatPermissionLabel(code: string): string {
  const upper = code.toUpperCase();
  if (PERMISSION_EXACT_LABELS[upper]) return PERMISSION_EXACT_LABELS[upper];

  const parts = upper.split("_");
  if (parts.length < 2) return code;

  const action = parts[parts.length - 1];
  const resource = parts.slice(0, -1).join("_");

  const actionText = ACTION_LABELS[action];
  const resourceText = RESOURCE_LABELS[resource];

  if (actionText && resourceText) {
    return `${actionText} ${resourceText}`;
  }

  return parts
    .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
    .join(" ");
}

export const PERMISSION_GROUPS: readonly PermissionGroupDefinition[] = [
  {
    id: "keanggotaan",
    label: "Keanggotaan & Verifikasi",
    description: "Akses database anggota, profil KTA, dan verifikasi pendaftar baru.",
    match: (code) =>
      code.startsWith("SENIOR_") ||
      code.startsWith("ANGGOTA_") ||
      code.startsWith("REGISTRASI_"),
  },
  {
    id: "wilayah",
    label: "Wilayah & Cabang",
    description: "Pengelolaan cakupan nasional (DPP), struktur DPD, DPC, dan profil cabang.",
    match: (code) =>
      code === "MANAGE_ALL_CABANG" || code.startsWith("CABANG_"),
  },
  {
    id: "akun_role",
    label: "Akun & Hak Akses",
    description: "Pembuatan akun admin, penugasan role, serta konfigurasi matriks izin.",
    match: (code) => code.startsWith("AKUN_") || code.startsWith("ROLE_"),
  },
  {
    id: "berita",
    label: "Berita, Kategori & Tag",
    description: "Ruang redaksi berita utama beserta master kategori dan tag berita.",
    match: (code) =>
      code.startsWith("NEWS_UTAMA_") ||
      code.startsWith("NEWS_KATEGORI_") ||
      code.startsWith("NEWS_TAG_"),
  },
  {
    id: "kepengurusan",
    label: "Kepengurusan & Struktur",
    description: "Periode kepengurusan, struktur organisasi, dan master bidang kepengurusan.",
    match: (code) => code.startsWith("STRUKTUR_"),
  },
  {
    id: "program_agenda",
    label: "Program Kerja & Agenda",
    description: "Publikasi dan pembaruan program kerja serta jadwal agenda kegiatan.",
    match: (code) => code.startsWith("PROGRAM_") || code.startsWith("AGENDA_"),
  },
  {
    id: "konten_publik",
    label: "Galeri, FAQ & Landing Page",
    description: "Dokumentasi foto/video, pertanyaan umum, linimasa sejarah, dan konten beranda.",
    match: (code) =>
      code.startsWith("GALERI_") ||
      code.startsWith("FAQ_") ||
      code.startsWith("SEJARAH_") ||
      code.startsWith("APP_SETTING_") ||
      code === "MANAGE_PAGE_SETTINGS",
  },
  {
    id: "bidang_profesi",
    label: "Bidang Profesi",
    description: "Master bidang profesi anggota dan katalog pekerjaan.",
    match: (code) => code.startsWith("BIDANG_PROFESI"),
  },
  {
    id: "lainnya",
    label: "Arsip, Pengaduan & Lainnya",
    description: "Hak akses arsip dokumen, layanan pengaduan, GRIT, dan modul pendukung lainnya.",
    match: () => true,
  },
];

export function groupPermissionsByModule(
  permissions: PermissionItem[],
): GroupedPermissionSection[] {
  const buckets = new Map<string, PermissionItem[]>();
  for (const group of PERMISSION_GROUPS) {
    buckets.set(group.id, []);
  }

  const sorted = [...permissions].sort((a, b) =>
    a.namaPermission.localeCompare(b.namaPermission, "id"),
  );

  for (const perm of sorted) {
    const code = perm.namaPermission.toUpperCase();
    const matched =
      PERMISSION_GROUPS.find((g) => g.match(code)) ??
      PERMISSION_GROUPS[PERMISSION_GROUPS.length - 1];
    buckets.get(matched.id)?.push(perm);
  }

  return PERMISSION_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    description: group.description,
    permissions: buckets.get(group.id) ?? [],
  })).filter((section) => section.permissions.length > 0);
}
