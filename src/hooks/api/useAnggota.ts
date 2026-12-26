import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";

export type SumberPendaftaran =
  | "WEB_REGISTRASI"
  | "CMS_MANUAL"
  | "CMS_BULK_IMPORT";

export function getSumberPendaftaranMeta(source?: string | null): {
  label: string;
  shortLabel: string;
  description: string;
} {
  switch (source) {
    case "CMS_MANUAL":
      return {
        label: "Input Manual CMS",
        shortLabel: "Input CMS",
        description: "Ditambahkan satu per satu oleh admin melalui CMS",
      };
    case "CMS_BULK_IMPORT":
      return {
        label: "Import Massal CMS",
        shortLabel: "Import Massal",
        description: "Dibuat secara massal melalui unggah Excel / CSV",
      };
    case "WEB_REGISTRASI":
    default:
      return {
        label: "Registrasi Website",
        shortLabel: "Web Registrasi",
        description: "Daftar mandiri melalui formulir pendaftaran publik",
      };
  }
}

export interface AnggotaItem {
  uuid: string;
  namaLengkap: string;
  noWa: string;
  provinsi: string;
  kotaDomisili: string;
  statusKeanggotaan: string;
  sumberPendaftaran?: SumberPendaftaran;
  importBatchId?: string | null;
  importBatch?: {
    id: string;
    fileName: string;
    createdAt: string;
  } | null;
  noKta?: string;
  statusKta?: string;
  akun?: {
    email: string;
    sumberPendaftaran?: SumberPendaftaran;
    registrasiList?: {
      id?: string;
      dpd?: string | null;
      dpc?: string | null;
      kode_provinsi?: string | null;
      kode_kabupaten?: string | null;
      statusVerifikasi?: string | null;
      sumberPendaftaran?: SumberPendaftaran;
    } | null;
  };
  cabang?: {
    uuid?: string;
    namaCabang: string;
    provinsi: string;
  };
  pekerjaanRef?: {
    uuid: string;
    nama: string;
  } | null;
  created_at?: string;
  insert_at?: string;
}

export interface DaftarAnggotaParams {
  search?: string;
  cabangUuid?: string;
  statusKta?: string;
  statusKeanggotaan?: string;
  sumberPendaftaran?: SumberPendaftaran;
  importBatchId?: string;
  approvalStatus?: "pending" | "approved";
  kodeProvinsi?: string;
  provinsi?: string;
  kodeKabupaten?: string;
  dpc?: string;
  bulan?: string;
  bidangProfesiUuid?: string;
  currentPage?: number;
  pageSize?: number;
}

export function useGetDaftarAnggota(
  params?: DaftarAnggotaParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["anggota", "list", params],
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    retry: (failureCount, err) => {
      if (err instanceof ApiError && [401, 403, 404].includes(err.status)) {
        return false;
      }
      return failureCount < 2;
    },
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      if (params?.search) queryParams.append("search", params.search);
      if (params?.cabangUuid)
        queryParams.append("cabangUuid", params.cabangUuid);
      if (params?.statusKta)
        queryParams.append("statusKta", params.statusKta);
      if (params?.statusKeanggotaan)
        queryParams.append("statusKeanggotaan", params.statusKeanggotaan);
      if (params?.sumberPendaftaran)
        queryParams.append("sumberPendaftaran", params.sumberPendaftaran);
      if (params?.importBatchId)
        queryParams.append("importBatchId", params.importBatchId);
      if (params?.approvalStatus)
        queryParams.append("approvalStatus", params.approvalStatus);
      if (params?.kodeProvinsi)
        queryParams.append("kodeProvinsi", params.kodeProvinsi);
      if (params?.provinsi) queryParams.append("provinsi", params.provinsi);
      if (params?.kodeKabupaten)
        queryParams.append("kodeKabupaten", params.kodeKabupaten);
      if (params?.dpc) queryParams.append("dpc", params.dpc);
      if (params?.bulan) queryParams.append("bulan", params.bulan);
      if (params?.bidangProfesiUuid)
        queryParams.append("bidangProfesiUuid", params.bidangProfesiUuid);
      if (params?.currentPage)
        queryParams.append("currentPage", params.currentPage.toString());
      if (params?.pageSize)
        queryParams.append("pageSize", params.pageSize.toString());

      const qs = queryParams.toString();
      const endpoint = qs ? `/anggotas/?${qs}` : "/anggotas/";

      return apiFetch<{
        success: boolean;
        data: AnggotaItem[];
        pagination: {
          total: number;
          currentPage: number;
          pageSize: number;
          totalPages: number;
        };
      }>(endpoint);
    },
  });
}

export function useGetAnggotaDetail(uuid: string | null) {
  return useQuery({
    queryKey: ["anggota", "detail", uuid],
    retry: (failureCount, err) => {
      if (err instanceof ApiError && [401, 403, 404].includes(err.status)) {
        return false;
      }
      return failureCount < 2;
    },
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return apiFetch<Record<string, any>>(`/anggotas/${uuid}`);
    },
    enabled: !!uuid,
  });
}
