import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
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
  tanggalLahir?: string | null;
  noWa: string;
  provinsi: string;
  kotaDomisili: string;
  jenisPengajuan?: "ANGGOTA" | "PENGURUS";
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
  kodeProvinsiKtp?: string | null;
  provinsiKtp?: string | null;
  kodeKabupatenKtp?: string | null;
  kabupatenKotaKtp?: string | null;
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
  pendidikanRef?: {
    uuid: string;
    nama: string;
  } | null;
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
  statusKta?: string | string[];
  statusKeanggotaan?: string | string[];
  jenisPengajuan?: "ANGGOTA" | "PENGURUS" | string;
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC" | string;
  sumberPendaftaran?: SumberPendaftaran | string | string[];
  importBatchId?: string;
  approvalStatus?: "pending" | "approved";
  wilayahProvinsi?: string | string[];
  kodeProvinsi?: string | string[];
  provinsi?: string;
  kodeKabupaten?: string | string[];
  dpc?: string;
  bulan?: string;
  bidangProfesiUuid?: string | string[];
  pendidikanUuid?: string | string[];
  pekerjaanUuid?: string | string[];
  usiaMin?: number;
  usiaMax?: number;
  usiaBelumDiisi?: boolean;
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
      const appendSingleOrList = (key: string, val?: string | string[]) => {
        if (!val) return;
        if (Array.isArray(val)) {
          if (val.length > 0) queryParams.append(key, val.join(","));
          return;
        }
        queryParams.append(key, val);
      };

      if (params?.search) queryParams.append("search", params.search);
      if (params?.cabangUuid)
        queryParams.append("cabangUuid", params.cabangUuid);
      appendSingleOrList("statusKta", params?.statusKta);
      if (params?.jenisPengajuan) {
        queryParams.append("jenisPengajuan", params.jenisPengajuan);
      }
      if (params?.tingkatKeanggotaan) {
        queryParams.append("tingkatKeanggotaan", params.tingkatKeanggotaan);
      }
      appendSingleOrList("statusKeanggotaan", params?.statusKeanggotaan);
      appendSingleOrList("sumberPendaftaran", params?.sumberPendaftaran);
      if (params?.importBatchId)
        queryParams.append("importBatchId", params.importBatchId);
      if (params?.approvalStatus)
        queryParams.append("approvalStatus", params.approvalStatus);
      appendSingleOrList("wilayahProvinsi", params?.wilayahProvinsi);
      appendSingleOrList("kodeProvinsi", params?.kodeProvinsi);
      if (params?.provinsi) queryParams.append("provinsi", params.provinsi);
      appendSingleOrList("kodeKabupaten", params?.kodeKabupaten);
      if (params?.dpc) queryParams.append("dpc", params.dpc);
      if (params?.bulan) queryParams.append("bulan", params.bulan);
      appendSingleOrList("bidangProfesiUuid", params?.bidangProfesiUuid);
      appendSingleOrList("pendidikanUuid", params?.pendidikanUuid);
      appendSingleOrList("pekerjaanUuid", params?.pekerjaanUuid);
      if (params?.usiaBelumDiisi) {
        queryParams.append("usiaBelumDiisi", "true");
      } else {
        if (params?.usiaMin !== undefined) {
          queryParams.append("usiaMin", String(params.usiaMin));
        }
        if (params?.usiaMax !== undefined) {
          queryParams.append("usiaMax", String(params.usiaMax));
        }
      }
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

export interface UpdateAnggotaPayload {
  tanggalLahir?: string | null;
  pendidikanUuid?: string | null;
  pekerjaanUuid?: string | null;
  jenisPengajuan?: "ANGGOTA" | "PENGURUS";
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
  kodeProvinsiKtp?: string | null;
  provinsiKtp?: string | null;
  kodeKabupatenKtp?: string | null;
  kabupatenKotaKtp?: string | null;
}

export function useUpdateAnggota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      uuid,
      payload,
    }: {
      uuid: string;
      payload: UpdateAnggotaPayload;
    }) => {
      return apiFetch<{ message: string; data?: Record<string, unknown> }>(
        `/anggotas/${uuid}`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["anggota", "detail", variables.uuid],
      });
      queryClient.invalidateQueries({ queryKey: ["anggota"] });
      queryClient.invalidateQueries({ queryKey: ["satu-data"] });
    },
  });
}
