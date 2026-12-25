import type { PermissionItem } from "./types";

export type CrudActionKey = "read" | "create" | "update" | "delete";

export interface SpecialPermissionEntry {
  permission: PermissionItem;
  shortLabel: string;
}

export interface MatrixResourceRow {
  id: string;
  label: string;
  description: string;
  crud: Partial<Record<CrudActionKey, PermissionItem>>;
  special: SpecialPermissionEntry[];
  allPermissions: PermissionItem[];
}

export interface MatrixDomainGroup {
  id: string;
  label: string;
  rows: MatrixResourceRow[];
  allPermissions: PermissionItem[];
}

const ROLE_DISPLAY_NAMES: Record<string, string> = {
  SUPER_ADMIN: "Super Admin (DPP)",
  ADMIN_DPP: "Admin DPP",
  ADMIN_CABANG: "Admin Cabang",
  ADMIN_DPC: "Admin DPC",
  KETUA_CABANG: "Ketua Cabang",
  USER: "Anggota",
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

interface ResourceBlueprint {
  id: string;
  label: string;
  description: string;
  crudCodes?: Partial<Record<CrudActionKey, string>>;
  specialCodes?: Array<{ code: string; shortLabel: string }>;
}

interface DomainBlueprint {
  id: string;
  label: string;
  resources: ResourceBlueprint[];
}

const MATRIX_BLUEPRINTS: readonly DomainBlueprint[] = [
  {
    id: "keanggotaan_wilayah",
    label: "Keanggotaan & Wilayah",
    resources: [
      {
        id: "anggota",
        label: "Data Anggota",
        description: "Database anggota, profil KTA, dan persetujuan anggota.",
        crudCodes: {
          read: "SENIOR_READ",
          create: "SENIOR_CREATE",
          update: "SENIOR_UPDATE",
          delete: "SENIOR_DELETE",
        },
        specialCodes: [{ code: "SENIOR_APPROVE", shortLabel: "Verifikasi" }],
      },
      {
        id: "registrasi",
        label: "Registrasi & Verifikasi",
        description: "Antrean pendaftar baru dan persetujuan keanggotaan.",
        crudCodes: {
          read: "REGISTRASI_READ",
          create: "REGISTRASI_CREATE",
          update: "REGISTRASI_UPDATE",
          delete: "REGISTRASI_DELETE",
        },
        specialCodes: [{ code: "REGISTRASI_APPROVE", shortLabel: "Setujui" }],
      },
      {
        id: "cabang",
        label: "Wilayah & Cabang",
        description: "Struktur wilayah DPD, DPC, dan profil cabang daerah.",
        crudCodes: {
          read: "CABANG_READ",
          create: "CABANG_CREATE",
          update: "CABANG_UPDATE",
          delete: "CABANG_DELETE",
        },
        specialCodes: [
          { code: "MANAGE_ALL_CABANG", shortLabel: "Akses Nasional" },
        ],
      },
      {
        id: "struktur",
        label: "Kepengurusan & Struktur",
        description: "Periode jabatan, pengurus, dan bidang kepengurusan.",
        crudCodes: {
          read: "STRUKTUR_READ",
          create: "STRUKTUR_CREATE",
          update: "STRUKTUR_UPDATE",
          delete: "STRUKTUR_DELETE",
        },
      },
    ],
  },
  {
    id: "akun_akses",
    label: "Akun & Hak Akses",
    resources: [
      {
        id: "akun",
        label: "Akun Admin",
        description: "Pembuatan akun pengurus, reset akses, dan penautan cabang.",
        crudCodes: {
          read: "AKUN_READ",
          create: "AKUN_CREATE",
          update: "AKUN_UPDATE",
          delete: "AKUN_DELETE",
        },
      },
      {
        id: "role",
        label: "Role & Matriks Izin",
        description: "Pengaturan peran pengguna dan distribusi hak akses.",
        crudCodes: {
          read: "ROLE_READ",
          create: "ROLE_CREATE",
          update: "ROLE_UPDATE",
          delete: "ROLE_DELETE",
        },
      },
    ],
  },
  {
    id: "publikasi_berita",
    label: "Publikasi & Berita",
    resources: [
      {
        id: "news_utama",
        label: "Berita Utama",
        description: "Penulisan, penerbitan, dan pengarsipan artikel berita.",
        crudCodes: {
          read: "NEWS_UTAMA_READ",
          create: "NEWS_UTAMA_CREATE",
          update: "NEWS_UTAMA_UPDATE",
          delete: "NEWS_UTAMA_DELETE",
        },
        specialCodes: [
          { code: "NEWS_UTAMA_PUBLISH", shortLabel: "Terbitkan" },
          { code: "NEWS_UTAMA_ARCHIVE", shortLabel: "Arsip" },
        ],
      },
      {
        id: "news_kategori",
        label: "Kategori Berita",
        description: "Master klasifikasi topik artikel berita.",
        crudCodes: {
          read: "NEWS_KATEGORI_READ",
          create: "NEWS_KATEGORI_CREATE",
          update: "NEWS_KATEGORI_UPDATE",
          delete: "NEWS_KATEGORI_DELETE",
        },
      },
      {
        id: "news_tag",
        label: "Tag Berita",
        description: "Label kata kunci pendukung pencarian berita.",
        crudCodes: {
          read: "NEWS_TAG_READ",
          create: "NEWS_TAG_CREATE",
          update: "NEWS_TAG_UPDATE",
          delete: "NEWS_TAG_DELETE",
        },
      },
    ],
  },
  {
    id: "program_konten",
    label: "Program, Agenda & Konten Publik",
    resources: [
      {
        id: "program",
        label: "Program Kerja",
        description: "Rencana strategis dan progres pelaksanaan program.",
        crudCodes: {
          read: "PROGRAM_READ",
          create: "PROGRAM_CREATE",
          update: "PROGRAM_UPDATE",
          delete: "PROGRAM_DELETE",
        },
        specialCodes: [{ code: "PROGRAM_MANAGE", shortLabel: "Kelola CMS" }],
      },
      {
        id: "agenda",
        label: "Agenda Kegiatan",
        description: "Jadwal kegiatan, lokasi acara, dan pendaftaran publik.",
        crudCodes: {
          read: "AGENDA_READ",
          create: "AGENDA_CREATE",
          update: "AGENDA_UPDATE",
          delete: "AGENDA_DELETE",
        },
        specialCodes: [{ code: "AGENDA_MANAGE", shortLabel: "Kelola CMS" }],
      },
      {
        id: "galeri",
        label: "Galeri & Dokumentasi",
        description: "Foto kegiatan, liputan video, dan unggahan Instagram.",
        crudCodes: {
          read: "GALERI_READ",
          create: "GALERI_CREATE",
          update: "GALERI_UPDATE",
          delete: "GALERI_DELETE",
        },
        specialCodes: [{ code: "GALERI_MANAGE", shortLabel: "Kelola CMS" }],
      },
      {
        id: "faq",
        label: "Pertanyaan Umum (FAQ)",
        description: "Daftar tanya jawab informasi organisasi untuk publik.",
        crudCodes: {
          read: "FAQ_READ",
          create: "FAQ_CREATE",
          update: "FAQ_UPDATE",
          delete: "FAQ_DELETE",
        },
        specialCodes: [
          { code: "FAQ_ARCHIVE", shortLabel: "Arsip" },
          { code: "FAQ_MANAGE", shortLabel: "Kelola CMS" },
        ],
      },
      {
        id: "bidang_profesi",
        label: "Bidang Profesi & Pekerjaan",
        description: "Master klasifikasi bidang profesi dan katalog pekerjaan.",
        specialCodes: [
          { code: "BIDANG_PROFESI_MANAGE", shortLabel: "Kelola Master" },
        ],
      },
      {
        id: "landing_page",
        label: "Halaman Beranda & Sejarah",
        description: "Hero section, visi misi, dan linimasa sejarah PIKI.",
        specialCodes: [
          { code: "SEJARAH_MANAGE", shortLabel: "Linimasa Sejarah" },
          { code: "APP_SETTING_MANAGE", shortLabel: "Pengaturan Beranda" },
          { code: "MANAGE_PAGE_SETTINGS", shortLabel: "Konten Halaman" },
        ],
      },
    ],
  },
  {
    id: "arsip_layanan",
    label: "Arsip, Pengaduan & Layanan Lain",
    resources: [
      {
        id: "arsip",
        label: "Arsip Kegiatan",
        description: "Penyimpanan dokumen dan arsip administrasi organisasi.",
        crudCodes: {
          read: "ARSIP_READ",
          create: "ARSIP_CREATE",
          update: "ARSIP_UPDATE",
          delete: "ARSIP_DELETE",
        },
      },
      {
        id: "pengaduan",
        label: "Layanan Pengaduan",
        description: "Penerimaan laporan dan tindak lanjut pengaduan.",
        crudCodes: {
          read: "PENGADUAN_READ",
          update: "PENGADUAN_UPDATE",
        },
        specialCodes: [{ code: "PENGADUAN_RESPOND", shortLabel: "Tanggapi" }],
      },
      {
        id: "grit",
        label: "Program GRIT",
        description: "Pengelolaan layanan, mentor, kelas, dan pendaftaran GRIT.",
        crudCodes: {
          read: "GRIT_PENDAFTARAN_READ",
        },
        specialCodes: [
          { code: "GRIT_LAYANAN_MANAGE", shortLabel: "Layanan" },
          { code: "GRIT_MENTOR_MANAGE", shortLabel: "Mentor" },
          { code: "GRIT_KELAS_MANAGE", shortLabel: "Kelas" },
        ],
      },
    ],
  },
];

function formatFallbackSpecialLabel(code: string): string {
  return code
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function buildPermissionMatrix(
  permissions: PermissionItem[],
): MatrixDomainGroup[] {
  const byCode = new Map<string, PermissionItem>();
  for (const perm of permissions) {
    byCode.set(perm.namaPermission.toUpperCase(), perm);
  }

  const claimedCodes = new Set<string>();
  const domains: MatrixDomainGroup[] = [];

  for (const domain of MATRIX_BLUEPRINTS) {
    const rows: MatrixResourceRow[] = [];

    for (const res of domain.resources) {
      const crud: Partial<Record<CrudActionKey, PermissionItem>> = {};
      const allRowPerms: PermissionItem[] = [];

      if (res.crudCodes) {
        const crudKeys: CrudActionKey[] = ["read", "create", "update", "delete"];
        for (const key of crudKeys) {
          const code = res.crudCodes[key];
          if (!code) continue;
          const found = byCode.get(code.toUpperCase());
          if (found) {
            crud[key] = found;
            allRowPerms.push(found);
            claimedCodes.add(code.toUpperCase());
          }
        }
      }

      const special: SpecialPermissionEntry[] = [];
      if (res.specialCodes) {
        for (const spec of res.specialCodes) {
          const found = byCode.get(spec.code.toUpperCase());
          if (found) {
            special.push({ permission: found, shortLabel: spec.shortLabel });
            allRowPerms.push(found);
            claimedCodes.add(spec.code.toUpperCase());
          }
        }
      }

      if (allRowPerms.length > 0) {
        rows.push({
          id: res.id,
          label: res.label,
          description: res.description,
          crud,
          special,
          allPermissions: allRowPerms,
        });
      }
    }

    if (rows.length > 0) {
      domains.push({
        id: domain.id,
        label: domain.label,
        rows,
        allPermissions: rows.flatMap((r) => r.allPermissions),
      });
    }
  }

  // Catch-all for any future permission added in DB so nothing is ever hidden
  const remaining = permissions
    .filter((p) => !claimedCodes.has(p.namaPermission.toUpperCase()))
    .sort((a, b) => a.namaPermission.localeCompare(b.namaPermission, "id"));

  if (remaining.length > 0) {
    const extraRow: MatrixResourceRow = {
      id: "lainnya",
      label: "Hak Akses Tambahan",
      description: "Izin sistem tambahan di luar modul standar.",
      crud: {},
      special: remaining.map((p) => ({
        permission: p,
        shortLabel: formatFallbackSpecialLabel(p.namaPermission),
      })),
      allPermissions: remaining,
    };

    const lastDomain = domains[domains.length - 1];
    if (lastDomain && lastDomain.id === "arsip_layanan") {
      lastDomain.rows.push(extraRow);
      lastDomain.allPermissions = [...lastDomain.allPermissions, ...remaining];
    } else {
      domains.push({
        id: "tambahan",
        label: "Lainnya",
        rows: [extraRow],
        allPermissions: remaining,
      });
    }
  }

  return domains;
}
