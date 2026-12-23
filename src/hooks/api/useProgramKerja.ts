import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { buildQueryString, unwrapData, unwrapPaginated } from "@/lib/cms";
import type {
  CreateProgramKerjaInput,
  ProgramKerja,
  ProgramKerjaQueryParams,
  UpdateProgramKerjaInput,
} from "@/types/cms";

export const programKerjaKeys = {
  all: ["program-kerja"] as const,
  publicList: (params?: ProgramKerjaQueryParams) =>
    ["program-kerja", "public", params] as const,
  adminList: (params?: ProgramKerjaQueryParams) =>
    ["program-kerja", "admin", params] as const,
  bySlug: (slug: string) => ["program-kerja", "slug", slug] as const,
  byId: (uuid: string) => ["program-kerja", "detail", uuid] as const,
};

function invalidateProgramKerja(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  queryClient.invalidateQueries({ queryKey: programKerjaKeys.all });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  queryClient.invalidateQueries({ queryKey: ["satu-data"] });
}

export function usePublicProgramKerjaList(
  params?: ProgramKerjaQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: programKerjaKeys.publicList(params),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const qs = buildQueryString(params as Record<string, unknown>);
      const res = await apiFetch<unknown>(`/program-kerja${qs}`, {
        skipAuth: true,
      });
      return unwrapPaginated<ProgramKerja>(res);
    },
  });
}

export function useAdminProgramKerjaList(
  params?: ProgramKerjaQueryParams,
  options?: { enabled?: boolean },
) {
  const effectiveParams: ProgramKerjaQueryParams = {
    ...params,
    ...(!params?.status && !params?.fixed ? { fixed: "all" } : {}),
  };

  return useQuery({
    queryKey: programKerjaKeys.adminList(effectiveParams),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const qs = buildQueryString(effectiveParams as Record<string, unknown>);
      const res = await apiFetch<unknown>(`/program-kerja${qs}`);
      return unwrapPaginated<ProgramKerja>(res);
    },
  });
}

export function useProgramKerjaBySlug(
  slug: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: programKerjaKeys.bySlug(slug),
    enabled: Boolean(slug) && (options?.enabled ?? true),
    queryFn: async () => {
      const res = await apiFetch<unknown>(
        `/program-kerja/slug/${encodeURIComponent(slug)}`,
        { skipAuth: true },
      );
      return unwrapData<ProgramKerja>(res);
    },
  });
}

export function useProgramKerjaById(
  uuid: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: programKerjaKeys.byId(uuid),
    enabled: Boolean(uuid) && (options?.enabled ?? true),
    queryFn: async () => {
      const res = await apiFetch<unknown>(`/program-kerja/${uuid}`);
      return unwrapData<ProgramKerja>(res);
    },
  });
}

export function useCreateProgramKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: CreateProgramKerjaInput | CreateProgramKerjaInput[],
    ) => {
      return apiFetch<unknown>("/program-kerja", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    onSuccess: () => invalidateProgramKerja(queryClient),
  });
}

export function useUpdateProgramKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      values,
    }: {
      uuid: string;
      values: UpdateProgramKerjaInput;
    }) => {
      return apiFetch<unknown>(`/program-kerja/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(values),
      });
    },
    onSuccess: () => invalidateProgramKerja(queryClient),
  });
}

export function useToggleProgramKerjaStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/program-kerja/${uuid}/toggle-status`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateProgramKerja(queryClient),
  });
}

export function useArchiveProgramKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/program-kerja/${uuid}/archive`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateProgramKerja(queryClient),
  });
}

export function useDeleteProgramKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/program-kerja/${uuid}/delete`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateProgramKerja(queryClient),
  });
}
