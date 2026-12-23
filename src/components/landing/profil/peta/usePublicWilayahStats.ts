"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type {
  DpcWilayahStat,
  DpdWilayahStat,
  NationalStatsSummary,
  WilayahStatsDataset,
} from "./types";

interface PublicWilayahStatsApiResponse {
  success: boolean;
  data: {
    summary: NationalStatsSummary;
    dpdList: DpdWilayahStat[];
  };
}

const EMPTY_DATASET: WilayahStatsDataset = {
  summary: {
    totalAnggota: 0,
    totalDpdAktif: 0,
    totalProvinsi: 38,
    totalDpcAktif: 0,
  },
  dpdList: [],
  dpdByCode: {},
  dpcByCode: {},
};

export function usePublicWilayahStats(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: ["public", "statistik-wilayah"],
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const res = await apiFetch<PublicWilayahStatsApiResponse>(
        "/dashboard/public/statistik-wilayah",
      );
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });

  const dataset = useMemo<WilayahStatsDataset>(() => {
    if (!query.data) return EMPTY_DATASET;

    const dpdByCode: Record<string, DpdWilayahStat> = {};
    const dpcByCode: Record<string, DpcWilayahStat> = {};

    for (const dpd of query.data.dpdList) {
      dpdByCode[dpd.kodeProvinsi] = dpd;
      for (const dpc of dpd.dpcList) {
        dpcByCode[dpc.kodeKabupaten] = dpc;
      }
    }

    return {
      summary: query.data.summary,
      dpdList: query.data.dpdList,
      dpdByCode,
      dpcByCode,
    };
  }, [query.data]);

  return {
    dataset,
    isLoadingStats: query.isLoading,
    isErrorStats: query.isError,
  };
}
