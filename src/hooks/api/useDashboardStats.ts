import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

export interface DashboardStatsData {
  totalAnggota: number;
  totalBerita: number;
  totalKelasGrit: number;
  pendingApprovalCount: number;
  totalProgram?: number;
  totalAgendaMendatang?: number;
  totalBidangProfesi?: number;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: async () => {
      const json = await apiFetch<{ data: DashboardStatsData }>(
        "/dashboard/stats",
      );
      return json.data;
    },
    staleTime: 1000 * 60 * 2, // 2 menit
  });
}
