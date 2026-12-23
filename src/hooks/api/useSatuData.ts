import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { unwrapData } from "@/lib/cms";
import type {
  SatuDataAdminResponse,
  SatuDataPublikResponse,
} from "@/types/cms";

export const satuDataKeys = {
  all: ["satu-data"] as const,
  admin: ["satu-data", "admin"] as const,
  public: ["satu-data", "public"] as const,
};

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
