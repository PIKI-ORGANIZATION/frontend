export type StatusPublikasi = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type StatusProgram = "RENCANA" | "AKTIF" | "SELESAI" | "DITUNDA";
export type StatusAgenda =
  | "SEGERA"
  | "BERLANGSUNG"
  | "SELESAI"
  | "DITUNDA"
  | "DIBATALKAN";
export type JenisKegiatan = "OFFLINE" | "ONLINE" | "HYBRID";
export type AgendaWaktuFilter = "mendatang" | "berlangsung" | "selesai";

export interface CmsPagination {
  currentPage: number;
  pageSize: number;
  total: number;
}

export interface PaginatedPayload<T> {
  result: T[];
  pagination: CmsPagination;
}

export interface PaginatedList<T> {
  items: T[];
  pagination: CmsPagination;
}

export interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data: T;
}

export interface ApiMutationEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: { message?: string; data?: T } | T;
}

export interface CabangMini {
  uuid: string;
  namaCabang: string;
  provinsi?: string | null;
  kabupatenKota?: string | null;
}

/* ============================================================================
 * Modul B — Program Kerja
 * ========================================================================== */
export interface ProgramKerja {
  uuid: string;
  namaProgram: string;
  slug: string | null;
  deskripsi: string | null;
  tujuan: string | null;
  sasaran: string | null;
  bidang: string | null;
  bidangUuid: string | null;
  periodeUuid: string | null;
  statusProgram: StatusProgram;
  statusPublikasi: StatusPublikasi;
  tahun: number;
  tanggalMulai: string | null;
  tanggalSelesai: string | null;
  progres: number;
  thumbnail: string | null;
  urutan: number | null;
  cabangUuid: string | null;
  published_at: string | null;
  insert_at: string;
  update_at: string;
  cabang: CabangMini | null;
  periode: {
    uuid: string;
    namaPeriode: string;
    tahunMulai: number;
    tahunSelesai: number;
    isAktif: boolean;
  } | null;
  bidangRef: {
    uuid: string;
    namaBidang: string;
  } | null;
  _count: {
    agendaList: number;
  };
  agendaList?: AgendaRingkas[];
}

export interface ProgramKerjaQueryParams {
  search?: string;
  tahun?: number | string;
  statusProgram?: StatusProgram;
  cabangUuid?: string;
  periodeUuid?: string;
  bidangUuid?: string;
  status?: StatusPublikasi;
  fixed?: "all";
  currentPage?: number;
  pageSize?: number;
}

export interface CreateProgramKerjaInput {
  namaProgram: string;
  slug?: string;
  deskripsi?: string | null;
  tujuan?: string | null;
  sasaran?: string | null;
  bidang?: string | null;
  bidangUuid?: string | null;
  periodeUuid?: string | null;
  statusProgram?: StatusProgram;
  tahun: number;
  tanggalMulai?: string | null;
  tanggalSelesai?: string | null;
  progres?: number;
  thumbnail?: string | null;
  urutan?: number | null;
  cabangUuid?: string | null;
  statusPublikasi?: Extract<StatusPublikasi, "DRAFT" | "PUBLISHED">;
}

export interface UpdateProgramKerjaInput {
  namaProgram?: string;
  slug?: string;
  deskripsi?: string | null;
  tujuan?: string | null;
  sasaran?: string | null;
  bidang?: string | null;
  bidangUuid?: string | null;
  periodeUuid?: string | null;
  statusProgram?: StatusProgram;
  tahun?: number;
  tanggalMulai?: string | null;
  tanggalSelesai?: string | null;
  progres?: number;
  thumbnail?: string | null;
  urutan?: number | null;
  cabangUuid?: string | null;
  statusPublikasi?: StatusPublikasi;
}

/* ============================================================================
 * Modul C — Agenda Kegiatan
 * ========================================================================== */
export interface AgendaRingkas {
  uuid: string;
  slug: string | null;
  namaAgenda: string;
  tanggalMulai: string;
  tanggalSelesai: string | null;
  lokasi: string | null;
  jenisKegiatan: JenisKegiatan;
  statusAgenda: StatusAgenda;
  thumbnail: string | null;
}

export interface Agenda extends AgendaRingkas {
  deskripsi: string | null;
  linkLokasi: string | null;
  linkMeeting: string | null;
  linkPendaftaran: string | null;
  penyelenggara: string | null;
  statusPublikasi: StatusPublikasi;
  isUnggulan: boolean;
  programUuid: string | null;
  cabangUuid: string | null;
  published_at: string | null;
  insert_at?: string;
  update_at?: string;
  cabang: CabangMini | null;
  program: {
    uuid: string;
    slug: string | null;
    namaProgram: string;
    tahun: number;
  } | null;
}

export interface AgendaQueryParams {
  search?: string;
  waktu?: AgendaWaktuFilter;
  statusAgenda?: StatusAgenda;
  jenisKegiatan?: JenisKegiatan;
  programUuid?: string;
  cabangUuid?: string;
  tanggalDari?: string;
  tanggalSampai?: string;
  unggulan?: boolean;
  status?: StatusPublikasi;
  fixed?: "all";
  currentPage?: number;
  pageSize?: number;
}

export interface CreateAgendaInput {
  namaAgenda: string;
  slug?: string;
  deskripsi?: string | null;
  tanggalMulai: string;
  tanggalSelesai?: string | null;
  lokasi?: string | null;
  linkLokasi?: string | null;
  linkMeeting?: string | null;
  linkPendaftaran?: string | null;
  penyelenggara?: string | null;
  jenisKegiatan?: JenisKegiatan;
  statusAgenda?: StatusAgenda;
  isUnggulan?: boolean;
  thumbnail?: string | null;
  programUuid?: string | null;
  cabangUuid?: string | null;
  statusPublikasi?: Extract<StatusPublikasi, "DRAFT" | "PUBLISHED">;
}

export interface UpdateAgendaInput {
  namaAgenda?: string;
  slug?: string;
  deskripsi?: string | null;
  tanggalMulai?: string;
  tanggalSelesai?: string | null;
  lokasi?: string | null;
  linkLokasi?: string | null;
  linkMeeting?: string | null;
  linkPendaftaran?: string | null;
  penyelenggara?: string | null;
  jenisKegiatan?: JenisKegiatan;
  statusAgenda?: StatusAgenda;
  isUnggulan?: boolean;
  thumbnail?: string | null;
  programUuid?: string | null;
  cabangUuid?: string | null;
  statusPublikasi?: StatusPublikasi;
}

/* ============================================================================
 * Modul E — Bidang Profesi
 * ========================================================================== */
export interface PekerjaanOption {
  uuid: string;
  nama: string;
  bidangProfesiUuid: string | null;
  bidangProfesi: {
    uuid: string;
    nama: string;
  } | null;
  jumlahAnggota: number;
}

export interface BidangProfesi {
  uuid: string;
  nama: string;
  slug: string;
  deskripsi: string | null;
  ikon: string | null;
  gambar: string | null;
  urutan: number | null;
  statusPublikasi: StatusPublikasi;
  published_at: string | null;
  insert_at?: string;
  update_at?: string;
  pekerjaanList: {
    uuid: string;
    nama: string;
    jumlahAnggota: number;
  }[];
  jumlahAnggota: number;
}

export interface BidangProfesiQueryParams {
  search?: string;
  status?: StatusPublikasi;
  fixed?: "all";
  currentPage?: number;
  pageSize?: number;
}

export interface CreateBidangProfesiInput {
  nama: string;
  slug?: string;
  deskripsi?: string | null;
  ikon?: string | null;
  gambar?: string | null;
  urutan?: number | null;
  pekerjaanUuids?: string[];
  statusPublikasi?: Extract<StatusPublikasi, "DRAFT" | "PUBLISHED">;
}

export interface UpdateBidangProfesiInput {
  nama?: string;
  slug?: string;
  deskripsi?: string | null;
  ikon?: string | null;
  gambar?: string | null;
  urutan?: number | null;
  pekerjaanUuids?: string[];
  statusPublikasi?: StatusPublikasi;
}

/* ============================================================================
 * Modul D — Satu Data & Dashboard
 * ========================================================================== */
export interface LabelCountItem {
  label: string;
  jumlah: number;
}

export interface BidangProfesiCountItem {
  uuid: string | null;
  nama: string;
  slug: string | null;
  jumlah: number;
}

export interface PertumbuhanBulananItem {
  bulan: string;
  jumlah: number;
}

export interface AgendaMendatangItem {
  uuid: string;
  slug: string | null;
  namaAgenda: string;
  tanggalMulai: string;
  lokasi: string | null;
  jenisKegiatan: JenisKegiatan;
  statusPublikasi: StatusPublikasi;
  cabang: {
    uuid: string;
    namaCabang: string;
  } | null;
}

export interface WilayahSummary {
  totalAnggota: number;
  totalDpdAktif: number;
  totalProvinsi: number;
  totalDpcAktif: number;
  mappedAnggota: number;
  unmappedAnggota: number;
}

export interface SatuDataAdminResponse {
  tingkat: "DPP" | "DPD" | "DPC" | null;
  ringkasan: {
    totalAnggota: number;
    anggotaTerverifikasi: number;
    totalRegistrasi: number;
    totalProgram: number;
    totalAgenda: number;
    agendaMendatang: number;
  };
  anggota: {
    perStatusKeanggotaan: LabelCountItem[];
    perStatusKta: LabelCountItem[];
    perBidangProfesi: BidangProfesiCountItem[];
    pertumbuhanBulanan: PertumbuhanBulananItem[];
  };
  registrasi: {
    perStatusVerifikasi: LabelCountItem[];
  };
  program: {
    perStatusProgram: LabelCountItem[];
    perStatusPublikasi: LabelCountItem[];
  };
  agenda: {
    perStatusAgenda: LabelCountItem[];
    mendatang: AgendaMendatangItem[];
  };
  wilayah: WilayahSummary | null;
}

export interface SatuDataPublikResponse {
  ringkasan: {
    totalAnggota: number;
    totalProgram: number;
    agendaMendatang: number;
    totalBidangProfesi: number;
    totalDpdAktif: number;
    totalDpcAktif: number;
  };
  anggotaPerBidangProfesi: BidangProfesiCountItem[];
}

export interface SatuDataDemografiFilter {
  pendidikanUuid?: string[];
  bidangProfesiUuid?: string[];
  pekerjaanUuid?: string[];
  wilayahProvinsi?: string[];
  kodeProvinsi?: string[];
  kodeKabupaten?: string[];
  statusKta?: string[];
  statusKeanggotaan?: string[];
  sumberPendaftaran?: string[];
  usiaMin?: number;
  usiaMax?: number;
  usiaBelumDiisi?: boolean;
}

export interface DemografiWilayahOption {
  kodeProvinsi: string;
  nama: string;
  count: number;
}

export interface DemografiFilterOption {
  value: string;
  label: string;
  count: number;
  bidangProfesiUuid?: string | null;
}

export interface DemografiDpcOption {
  kodeKabupaten: string;
  nama: string;
  count: number;
}

export interface DemografiDpdOption {
  kodeProvinsi: string;
  nama: string;
  count: number;
  dpcList: DemografiDpcOption[];
}

export interface DemografiPendidikanItem {
  uuid: string | null;
  nama: string;
  jumlah: number;
}

export interface DemografiUsiaItem {
  key: string;
  label: string;
  min: number | null;
  max: number | null;
  jumlah: number;
}

export interface DemografiPekerjaanItem {
  uuid: string | null;
  nama: string;
  bidangProfesiUuid: string | null;
  jumlah: number;
}

export interface DemografiWilayahItem {
  kode: string;
  nama: string;
  tingkat: "DPD" | "DPC";
  jumlah: number;
}

export interface SatuDataDemografiResponse {
  tingkat: "DPP" | "DPD" | "DPC" | null;
  ringkasan: {
    totalPopulasi: number;
    totalTersaring: number;
    persentasePopulasi: number;
    terverifikasiTersaring: number;
    ktaAktifTersaring: number;
  };
  perPendidikan: DemografiPendidikanItem[];
  perKelompokUsia: DemografiUsiaItem[];
  perBidangProfesi: BidangProfesiCountItem[];
  perPekerjaan: DemografiPekerjaanItem[];
  perWilayah: DemografiWilayahItem[];
  perStatusKta: LabelCountItem[];
  perStatusKeanggotaan: LabelCountItem[];
  perSumberPendaftaran: LabelCountItem[];
  filterOptions: {
    pendidikan: DemografiFilterOption[];
    bidangProfesi: DemografiFilterOption[];
    pekerjaan: DemografiFilterOption[];
    wilayah: DemografiWilayahOption[];
    dpd: DemografiDpdOption[];
    dpc: DemografiDpcOption[];
  };
}
