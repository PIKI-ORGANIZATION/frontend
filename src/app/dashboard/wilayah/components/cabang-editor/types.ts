import type { FormStepItem } from "@/components/ui/form-stepper";

export type LinkType = "NONE" | "DPD" | "DPC";
export type StatusCabang = "ACTIVE" | "NON_ACTIVE";
export type CabangStepIndex = 0 | 1 | 2;

export type CabangFieldKey =
  | "targetId"
  | "namaCabang"
  | "provinsi"
  | "kabupatenKota"
  | "email"
  | "noWa"
  | "deskripsiCabang"
  | "visi"
  | "misi";

export type CabangFormErrors = Partial<Record<CabangFieldKey, string>>;

export interface CabangFormState {
  linkType: LinkType;
  targetId: string;
  namaCabang: string;
  selectedKodeProvinsi: string;
  provinsi: string;
  kabupatenKota: string;
  alamat: string;
  statusCabang: StatusCabang;
  email: string;
  noWa: string;
  instagram: string;
  facebook: string;
  youtube: string;
  deskripsiCabang: string;
  visi: string;
  misiList: string[];
}

export const CABANG_WIZARD_STEPS: readonly FormStepItem[] = [
  {
    id: "wilayah",
    label: "Wilayah",
    description: "Tautan organisasi, nama profil, dan lokasi sekretariat.",
  },
  {
    id: "kontak",
    label: "Kontak",
    description: "Email resmi, nomor WhatsApp, dan tautan media sosial.",
  },
  {
    id: "profil",
    label: "Visi & Misi",
    description: "Deskripsi singkat, visi pelayanan, dan poin misi cabang.",
  },
] as const;

export const TINGKAT_TAUTAN_CARDS: readonly {
  value: LinkType;
  label: string;
  description: string;
}[] = [
  {
    value: "NONE",
    label: "Tanpa Tautan",
    description: "Tautkan nanti",
  },
  {
    value: "DPD",
    label: "Tingkat DPD",
    description: "Provinsi",
  },
  {
    value: "DPC",
    label: "Tingkat DPC",
    description: "Kab / Kota",
  },
] as const;

export const STATUS_CABANG_OPTIONS = [
  { value: "ACTIVE", label: "Aktif (Publik)" },
  { value: "NON_ACTIVE", label: "Nonaktif" },
];

/** Pemetaan field ke nomor step & DOM id untuk auto-focus saat validasi gagal. */
export const FIELD_STEP_MAP: Record<CabangFieldKey, CabangStepIndex> = {
  targetId: 0,
  namaCabang: 0,
  provinsi: 0,
  kabupatenKota: 0,
  email: 1,
  noWa: 1,
  deskripsiCabang: 2,
  visi: 2,
  misi: 2,
};

export const FIELD_DOM_ID_MAP: Record<CabangFieldKey, string> = {
  targetId: "cabang-target-select",
  namaCabang: "cabang-nama",
  provinsi: "cabang-provinsi",
  kabupatenKota: "cabang-kabkota",
  email: "cabang-email",
  noWa: "cabang-nowa",
  deskripsiCabang: "cabang-deskripsi",
  visi: "cabang-visi",
  misi: "cabang-misi-0",
};
