import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { buildQueryString, unwrapData, unwrapPaginated } from "@/lib/cms";
import type {
  BidangProfesi,
  BidangProfesiQueryParams,
  CreateBidangProfesiInput,
  PekerjaanOption,
  UpdateBidangProfesiInput,
} from "@/types/cms";

export const bidangProfesiKeys = {
  all: ["bidang-profesi"] as const,
  publicList: (params?: BidangProfesiQueryParams) =>
    ["bidang-profesi", "public", params] as const,
  adminList: (params?: BidangProfesiQueryParams) =>
    ["bidang-profesi", "admin", params] as const,
  bySlug: (slug: string) => ["bidang-profesi", "slug", slug] as const,
  byId: (uuid: string) => ["bidang-profesi", "detail", uuid] as const,
  pekerjaanOptions: ["bidang-profesi", "pekerjaan-options"] as const,
};

function invalidateBidangProfesi(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  queryClient.invalidateQueries({ queryKey: bidangProfesiKeys.all });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  queryClient.invalidateQueries({ queryKey: ["satu-data"] });
}

export function usePublicBidangProfesiList(
  params?: BidangProfesiQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: bidangProfesiKeys.publicList(params),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const qs = buildQueryString(params as Record<string, unknown>);
      const res = await apiFetch<unknown>(`/bidang-profesi${qs}`, {
        skipAuth: true,
      });
      return unwrapPaginated<BidangProfesi>(res);
    },
  });
}

export function useAdminBidangProfesiList(
  params?: BidangProfesiQueryParams,
  options?: { enabled?: boolean },
) {
  const effectiveParams: BidangProfesiQueryParams = {
    ...params,
    ...(!params?.status && !params?.fixed ? { fixed: "all" } : {}),
  };

  return useQuery({
    queryKey: bidangProfesiKeys.adminList(effectiveParams),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const qs = buildQueryString(effectiveParams as Record<string, unknown>);
      const res = await apiFetch<unknown>(`/bidang-profesi${qs}`);
      return unwrapPaginated<BidangProfesi>(res);
    },
  });
}

export function useBidangProfesiBySlug(
  slug: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: bidangProfesiKeys.bySlug(slug),
    enabled: Boolean(slug) && (options?.enabled ?? true),
    queryFn: async () => {
      const res = await apiFetch<unknown>(
        `/bidang-profesi/slug/${encodeURIComponent(slug)}`,
        { skipAuth: true },
      );
      return unwrapData<BidangProfesi>(res);
    },
  });
}

export function useBidangProfesiById(
  uuid: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: bidangProfesiKeys.byId(uuid),
    enabled: Boolean(uuid) && (options?.enabled ?? true),
    queryFn: async () => {
      const res = await apiFetch<unknown>(`/bidang-profesi/${uuid}`);
      return unwrapData<BidangProfesi>(res);
    },
  });
}

export function usePekerjaanOptions(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: bidangProfesiKeys.pekerjaanOptions,
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const res = await apiFetch<unknown>("/bidang-profesi/pekerjaan-options");
      const data = unwrapData<PekerjaanOption[]>(res);
      return Array.isArray(data) ? data : [];
    },
  });
}

export function useCreateBidangProfesi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: CreateBidangProfesiInput | CreateBidangProfesiInput[],
    ) => {
      return apiFetch<unknown>("/bidang-profesi", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

export function useUpdateBidangProfesi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      values,
    }: {
      uuid: string;
      values: UpdateBidangProfesiInput;
    }) => {
      return apiFetch<unknown>(`/bidang-profesi/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(values),
      });
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

export function useToggleBidangProfesiStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/bidang-profesi/${uuid}/toggle-status`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

export function useArchiveBidangProfesi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/bidang-profesi/${uuid}/archive`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

export function useDeleteBidangProfesi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/bidang-profesi/${uuid}/delete`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

/* ============================================================================
 * Master Pekerjaan CRUD (terhubung ke Bidang Profesi)
 * ========================================================================== */
export interface CreateMasterPekerjaanInput {
  nama: string;
  bidangProfesiUuid?: string | null;
}

export interface UpdateMasterPekerjaanInput {
  nama?: string;
  bidangProfesiUuid?: string | null;
}

export function useCreateMasterPekerjaan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateMasterPekerjaanInput) => {
      const res = await apiFetch<unknown>("/master/pekerjaan", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return unwrapData<PekerjaanOption>(res);
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

export function useUpdateMasterPekerjaan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      values,
    }: {
      uuid: string;
      values: UpdateMasterPekerjaanInput;
    }) => {
      const res = await apiFetch<unknown>(`/master/pekerjaan/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(values),
      });
      return unwrapData<PekerjaanOption>(res);
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}

export interface PublicMasterPekerjaanItem {
  uuid: string;
  nama: string;
  bidangProfesiUuid: string | null;
  bidangProfesi: {
    uuid: string;
    nama: string;
  } | null;
}

export function usePublicMasterPekerjaan(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["master", "pekerjaan", "public"],
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await apiFetch<unknown>("/master/pekerjaan", {
        skipAuth: true,
      });
      return Array.isArray(res) ? (res as PublicMasterPekerjaanItem[]) : [];
    },
  });
}

export function useDeleteMasterPekerjaan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/master/pekerjaan/${uuid}/delete`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateBidangProfesi(queryClient),
  });
}
