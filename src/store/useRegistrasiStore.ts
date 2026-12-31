import { create } from "zustand";
import type {
  JenisPengajuan,
  LingkupWilayah,
  TingkatKeanggotaan,
} from "@/lib/kta-display";

export interface StructuredAddressData {
  kodeProvinsi: string;
  namaProvinsi: string;
  kodeKabupaten: string;
  namaKabupaten: string;
  kodeKecamatan: string;
  namaKecamatan: string;
  kodeKelurahan: string;
  namaKelurahan: string;
  detailAlamat: string;
}

export const EMPTY_STRUCTURED_ADDRESS: StructuredAddressData = {
  kodeProvinsi: "",
  namaProvinsi: "",
  kodeKabupaten: "",
  namaKabupaten: "",
  kodeKecamatan: "",
  namaKecamatan: "",
  kodeKelurahan: "",
  namaKelurahan: "",
  detailAlamat: "",
};

export function formatStructuredAddress(addr: StructuredAddressData): string {
  const parts: string[] = [];
  if (addr.detailAlamat.trim()) parts.push(addr.detailAlamat.trim());
  if (addr.namaKelurahan.trim()) parts.push(`Kel/Desa ${addr.namaKelurahan.trim()}`);
  if (addr.namaKecamatan.trim()) parts.push(`Kec. ${addr.namaKecamatan.trim()}`);
  if (addr.namaKabupaten.trim()) parts.push(addr.namaKabupaten.trim());
  if (addr.namaProvinsi.trim()) parts.push(`Prov. ${addr.namaProvinsi.trim()}`);
  return parts.join(", ");
}

export interface RegistrasiData {
  // Step 1
  nik: string;
  isOcrValid: boolean;
  namaLengkap: string;
  tanggalLahir: string;
  email: string;
  confirmEmail: string;
  noWa: string;
  alamatKtpDetail?: StructuredAddressData;
  alamatSamaDenganKtp?: boolean;
  alamatDomisiliDetail?: StructuredAddressData;
  alamatKtp: string;
  alamatDomisili: string;
  kotaDomisili?: string;
  kodeProvinsiKtp?: string;
  provinsiKtp?: string;
  kodeKabupatenKtp?: string;
  kabupatenKotaKtp?: string;

  // Step 2
  tingkatPendidikan: string;
  pekerjaan: string;
  pekerjaanUuid?: string;
  pekerjaanSelectValue?: string;
  pekerjaanLainnya?: string;
  minatBidang: string;
  bidangProfesiSelectValue?: string;
  bidangProfesiLainnya?: string;
  motivasiBergabung: string;

  // Step 3 (Keanggotaan)
  lingkupWilayah?: LingkupWilayah;
  jenisPengajuan?: JenisPengajuan;
  tingkatKeanggotaan?: TingkatKeanggotaan;
  dpp: string;
  dpc: string;
  dpcId?: string;
  dpdKode?: string;
  kode_provinsi?: string;
  kode_kabupaten?: string;

  // Step 4
  ktpFile: File | null;
  password: string;
  setujuKebenaranData: boolean;
  setujuPengelolaanData: boolean;
  setujuKerahasiaanData: boolean;

  // Step 5 (Pembayaran)
  buktiBayarFile: File | null;
}

interface RegistrasiStore {
  data: Partial<RegistrasiData>;
  updateData: (stepData: Partial<RegistrasiData>) => void;
  resetData: () => void;
}

export const useRegistrasiStore = create<RegistrasiStore>((set) => ({
  data: {},
  updateData: (stepData) =>
    set((state) => ({ data: { ...state.data, ...stepData } })),
  resetData: () => set({ data: {} }),
}));
