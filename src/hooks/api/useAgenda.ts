import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { buildQueryString, unwrapData, unwrapPaginated } from "@/lib/cms";
import type {
  Agenda,
  AgendaQueryParams,
  CreateAgendaInput,
  UpdateAgendaInput,
} from "@/types/cms";

export const agendaKeys = {
  all: ["agenda"] as const,
  publicList: (params?: AgendaQueryParams) =>
    ["agenda", "public", params] as const,
  adminList: (params?: AgendaQueryParams) =>
    ["agenda", "admin", params] as const,
  bySlug: (slug: string) => ["agenda", "slug", slug] as const,
  byId: (uuid: string) => ["agenda", "detail", uuid] as const,
};

function invalidateAgenda(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: agendaKeys.all });
  queryClient.invalidateQueries({ queryKey: ["program-kerja"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  queryClient.invalidateQueries({ queryKey: ["satu-data"] });
}

export function usePublicAgendaList(
  params?: AgendaQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: agendaKeys.publicList(params),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const qs = buildQueryString(params as Record<string, unknown>);
      const res = await apiFetch<unknown>(`/agenda${qs}`, {
        skipAuth: true,
      });
      return unwrapPaginated<Agenda>(res);
    },
  });
}

export function useAdminAgendaList(
  params?: AgendaQueryParams,
  options?: { enabled?: boolean },
) {
  const effectiveParams: AgendaQueryParams = {
    ...params,
    ...(!params?.status && !params?.fixed ? { fixed: "all" } : {}),
  };

  return useQuery({
    queryKey: agendaKeys.adminList(effectiveParams),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const qs = buildQueryString(effectiveParams as Record<string, unknown>);
      const res = await apiFetch<unknown>(`/agenda${qs}`);
      return unwrapPaginated<Agenda>(res);
    },
  });
}

export function useAgendaBySlug(slug: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: agendaKeys.bySlug(slug),
    enabled: Boolean(slug) && (options?.enabled ?? true),
    queryFn: async () => {
      const res = await apiFetch<unknown>(
        `/agenda/slug/${encodeURIComponent(slug)}`,
        { skipAuth: true },
      );
      return unwrapData<Agenda>(res);
    },
  });
}

export function useAgendaById(uuid: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: agendaKeys.byId(uuid),
    enabled: Boolean(uuid) && (options?.enabled ?? true),
    queryFn: async () => {
      const res = await apiFetch<unknown>(`/agenda/${uuid}`);
      return unwrapData<Agenda>(res);
    },
  });
}

export function useCreateAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateAgendaInput | CreateAgendaInput[]) => {
      return apiFetch<unknown>("/agenda", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    onSuccess: () => invalidateAgenda(queryClient),
  });
}

export function useUpdateAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      values,
    }: {
      uuid: string;
      values: UpdateAgendaInput;
    }) => {
      return apiFetch<unknown>(`/agenda/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(values),
      });
    },
    onSuccess: () => invalidateAgenda(queryClient),
  });
}

export function useToggleAgendaStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/agenda/${uuid}/toggle-status`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateAgenda(queryClient),
  });
}

export function useArchiveAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/agenda/${uuid}/archive`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateAgenda(queryClient),
  });
}

export function useDeleteAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<unknown>(`/agenda/${uuid}/delete`, {
        method: "POST",
      });
    },
    onSuccess: () => invalidateAgenda(queryClient),
  });
}
