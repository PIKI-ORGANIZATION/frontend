import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { unwrapData } from "@/lib/cms";
import type {
  SatuDataAdminResponse,
  SatuDataDemografiFilter,
  SatuDataDemografiResponse,
  SatuDataPublikResponse,
} from "@/types/cms";

export const satuDataKeys = {
  all: ["satu-data"] as const,
  admin: ["satu-data", "admin"] as const,
  demografi: (filters: SatuDataDemografiFilter) =>
    ["satu-data", "demografi", filters] as const,
  public: ["satu-data", "public"] as const,
};

export function appendDemografiFilterParams(
  queryParams: URLSearchParams,
  filters?: SatuDataDemografiFilter,
): URLSearchParams {
  if (!filters) return queryParams;

  const appendArray = (key: string, list?: string[]) => {
    if (!list || list.length === 0) return;
    queryParams.set(key, list.join(","));
  };

  appendArray("pendidikanUuid", filters.pendidikanUuid);
  appendArray("bidangProfesiUuid", filters.bidangProfesiUuid);
  appendArray("pekerjaanUuid", filters.pekerjaanUuid);
  appendArray("wilayahProvinsi", filters.wilayahProvinsi);
  appendArray("kodeProvinsi", filters.kodeProvinsi);
  appendArray("kodeKabupaten", filters.kodeKabupaten);
  appendArray("statusKta", filters.statusKta);
  appendArray("statusKeanggotaan", filters.statusKeanggotaan);
  appendArray("sumberPendaftaran", filters.sumberPendaftaran);

  if (filters.usiaBelumDiisi) {
    queryParams.set("usiaBelumDiisi", "true");
  } else {
    if (filters.usiaMin !== undefined) {
      queryParams.set("usiaMin", String(filters.usiaMin));
    }
    if (filters.usiaMax !== undefined) {
      queryParams.set("usiaMax", String(filters.usiaMax));
    }
  }

  return queryParams;
}

export function useSatuDataAdmin(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: satuDataKeys.admin,
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiFetch<unknown>("/dashboard/satu-data");
      return unwrapData<SatuDataAdminResponse>(res);
    },
  });
}

export function useSatuDataDemografi(
  filters: SatuDataDemografiFilter,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: satuDataKeys.demografi(filters),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const qs = appendDemografiFilterParams(
        new URLSearchParams(),
        filters,
      ).toString();
      const endpoint = qs
        ? `/dashboard/satu-data/demografi?${qs}`
        : "/dashboard/satu-data/demografi";
      const res = await apiFetch<unknown>(endpoint);
      return unwrapData<SatuDataDemografiResponse>(res);
    },
  });
}

export function usePublicSatuData(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: satuDataKeys.public,
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiFetch<unknown>("/dashboard/public/satu-data", {
        skipAuth: true,
      });
      return unwrapData<SatuDataPublikResponse>(res);
    },
  });
}
