import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type {
  CreateRolePayload,
  PermissionItem,
  RoleDetailItem,
  RolesListResponse,
  UpdateRolePayload,
} from "../types";

export const ROLE_MANAGEMENT_KEY = ["role-management"] as const;
export const PERMISSIONS_CATALOG_KEY = ["permissions-catalog"] as const;

export function useRoleManagementList(enabled = true) {
  return useQuery({
    queryKey: [...ROLE_MANAGEMENT_KEY, "list"],
    queryFn: async (): Promise<RoleDetailItem[]> => {
      const res = await apiFetch<RolesListResponse | RoleDetailItem[]>(
        "/roles?pageSize=100",
      );
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.result)) return res.result;
      return [];
    },
    enabled,
    staleTime: 30 * 1000,
  });
}

export function usePermissionCatalog(enabled = true) {
  return useQuery({
    queryKey: PERMISSIONS_CATALOG_KEY,
    queryFn: async (): Promise<PermissionItem[]> => {
      const res = await apiFetch<
        PermissionItem[] | { data?: PermissionItem[]; result?: PermissionItem[] }
      >("/permissions");
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      if (res && Array.isArray(res.result)) return res.result;
      return [];
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateRolePayload) => {
      return apiFetch<RoleDetailItem>("/roles", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROLE_MANAGEMENT_KEY });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ uuid, ...body }: UpdateRolePayload) => {
      return apiFetch<RoleDetailItem>(`/roles/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROLE_MANAGEMENT_KEY });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (uuid: string) => {
      return apiFetch<{ message?: string }>(`/roles/${uuid}/delete`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROLE_MANAGEMENT_KEY });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}
