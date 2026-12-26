import type { FormStepItem } from "@/components/ui/form-stepper";
import type { StatusAkun } from "@/features/akun/types";

export type AkunStepIndex = 0 | 1;

export type AkunFieldKey =
  | "email"
  | "username"
  | "password"
  | "cabangUuid"
  | "roles";

export type AkunFormErrors = Partial<Record<AkunFieldKey, string>>;

export interface AkunFormState {
  email: string;
  username: string;
  password: string;
  statusAkun: StatusAkun;
  cabangUuid: string;
}

export const AKUN_WIZARD_STEPS: readonly FormStepItem[] = [
  {
    id: "kredensial",
    label: "Kredensial Akun",
    description: "Email login, username unik, dan kata sandi akses.",
  },
  {
    id: "akses",
    label: "Role & Wilayah",
    description:
      "Cakupan wilayah (DPP / DPD / DPC), status aktif, dan role hak akses.",
  },
] as const;

export const STATUS_AKUN_CARDS: readonly {
  value: StatusAkun;
  label: string;
  description: string;
}[] = [
  { value: "ACTIVE", label: "Aktif", description: "Akun dapat login" },
  { value: "INACTIVE", label: "Nonaktif", description: "Akses diblokir" },
] as const;

export const ROLE_DESCRIPTIONS: Record<string, string> = {
  SUPER_ADMIN:
    "Akses penuh nasional (DPP), manajemen wilayah, cabang, akun, & seluruh CMS.",
  ADMIN_CABANG:
    "Admin operasional DPD/DPC: verifikasi anggota wilayah, CMS Sejarah, Galeri, & Berita.",
  KETUA_CABANG:
    "Pimpinan DPD/DPC: hak verifikasi anggota wilayah & pengelolaan konten.",
  USER: "Akses dasar Portal Anggota & KTA Digital (wajib dipertahankan untuk akun anggota).",
};

export const AKUN_FIELD_STEP_MAP: Record<AkunFieldKey, AkunStepIndex> = {
  email: 0,
  username: 0,
  password: 0,
  cabangUuid: 1,
  roles: 1,
};

export const AKUN_FIELD_DOM_ID_MAP: Record<AkunFieldKey, string> = {
  email: "akun-email",
  username: "akun-username",
  password: "akun-password",
  cabangUuid: "akun-cabang",
  roles: "akun-roles-group",
};
