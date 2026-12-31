import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { SumberPendaftaran } from "./useAnggota";

export interface RegistrasiItem {
  id: string;
  namaLengkap: string;
  email: string;
  noWa: string;
  statusVerifikasi: string;
  statusPembayaran?: string | null;
  sumberPendaftaran?: SumberPendaftaran;
  importBatchId?: string | null;
  dpd?: string | null;
  dpc?: string | null;
  kode_provinsi?: string | null;
  kode_kabupaten?: string | null;
  kotaDomisili?: string | null;
  jenisPengajuan?: "ANGGOTA" | "PENGURUS";
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
  provinsiKtp?: string | null;
  kabupatenKotaKtp?: string | null;
  dpp?: string;
  cabang?: {
    namaCabang: string;
    provinsi: string;
  } | null;
  created_at: string;
  fileKtpUrl?: string | null;
  buktiBayarUrl?: string | null;
  catatanVerifikasi?: string | null;
  tglVerifikasi?: string | null;
  verifikatorUuid?: string | null;
}

export interface RegistrasiCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface RegistrasiListResponse {
  success: boolean;
  data: RegistrasiItem[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    counts?: RegistrasiCounts;
  };
}

export interface GetRegistrasiParams {
  statusVerifikasi?: "ALL" | "PENDING" | "APPROVED" | "REJECTED" | string;
  search?: string;
  cabangUuid?: string;
  wilayahProvinsi?: string | string[];
  kodeProvinsi?: string | string[];
  provinsi?: string;
  kodeKabupaten?: string | string[];
  dpc?: string;
  jenisPengajuan?: string;
  tingkatKeanggotaan?: string;
  currentPage?: number;
  pageSize?: number;
  enabled?: boolean;
}

export function useGetRegistrasiList(params: GetRegistrasiParams = {}) {
  const {
    statusVerifikasi = "ALL",
    search,
    cabangUuid,
    wilayahProvinsi,
    kodeProvinsi,
    provinsi,
    kodeKabupaten,
    dpc,
    jenisPengajuan,
    tingkatKeanggotaan,
    currentPage = 1,
    pageSize = 50,
    enabled = true,
  } = params;

  return useQuery({
    queryKey: [
      "registrasi",
      statusVerifikasi,
      search,
      cabangUuid,
      wilayahProvinsi,
      kodeProvinsi,
      provinsi,
      kodeKabupaten,
      dpc,
      jenisPengajuan,
      tingkatKeanggotaan,
      currentPage,
      pageSize,
    ],
    enabled,
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      const setSingleOrList = (key: string, val?: string | string[]) => {
        if (!val) return;
        if (Array.isArray(val)) {
          if (val.length > 0) queryParams.set(key, val.join(","));
          return;
        }
        if (val.trim()) queryParams.set(key, val.trim());
      };

      if (statusVerifikasi && statusVerifikasi !== "ALL") {
        queryParams.set("statusVerifikasi", statusVerifikasi);
      }
      if (search && search.trim()) {
        queryParams.set("search", search.trim());
      }
      if (cabangUuid && cabangUuid !== "ALL") {
        queryParams.set("cabangUuid", cabangUuid);
      }
      setSingleOrList("wilayahProvinsi", wilayahProvinsi);
      setSingleOrList("kodeProvinsi", kodeProvinsi);
      if (provinsi) queryParams.set("provinsi", provinsi);
      setSingleOrList("kodeKabupaten", kodeKabupaten);
      if (dpc) queryParams.set("dpc", dpc);
      if (jenisPengajuan && jenisPengajuan !== "ALL") {
        queryParams.set("jenisPengajuan", jenisPengajuan);
      }
      if (tingkatKeanggotaan && tingkatKeanggotaan !== "ALL") {
        queryParams.set("tingkatKeanggotaan", tingkatKeanggotaan);
      }
      if (currentPage) {
        queryParams.set("skip", String((currentPage - 1) * pageSize));
      }
      if (pageSize) {
        queryParams.set("take", String(pageSize));
      }

      const qs = queryParams.toString();
      const endpoint = qs ? `/registrasi?${qs}` : "/registrasi";
      return apiFetch<RegistrasiListResponse>(endpoint);
    },
    staleTime: 15 * 1000,
  });
}

// Alias for backward compatibility
export function useGetRegistrasiPending(statusVerifikasi: string = "PENDING") {
  return useGetRegistrasiList({ statusVerifikasi });
}

export function useApproveRegistrasi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      action,
      catatanVerifikasi,
    }: {
      id: string;
      action: "APPROVE" | "REJECT";
      catatanVerifikasi?: string;
    }) => {
      return apiFetch<{ success: boolean; message: string; data?: unknown }>(
        `/registrasi/${id}/verifikasi`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action,
            catatanVerifikasi,
          }),
        },
      );
    },
    onSuccess: () => {
      // Invalidate seluruh query terdampak agar Anggota, Akun, & Satu Data langsung sinkron
      queryClient.invalidateQueries({ queryKey: ["registrasi"] });
      queryClient.invalidateQueries({ queryKey: ["anggota"] });
      queryClient.invalidateQueries({ queryKey: ["akuns"] });
      queryClient.invalidateQueries({ queryKey: ["satu-data"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
