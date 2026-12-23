"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";
import type { DpdWilayahStat } from "@/components/landing/profil/peta/types";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import type { SatuDataDrilldownTarget } from "./SatuDataDrilldownSheet";

interface WilayahBarChartProps {
  dpdList: DpdWilayahStat[];
  isLoading?: boolean;
  onDrilldown?: (target: SatuDataDrilldownTarget) => void;
}

const chartConfig = {
  jumlahAnggota: {
    label: "Jumlah Anggota",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const SHORT_PROVINCE_LABELS: Record<string, string> = {
  "daerah khusus ibukota jakarta": "DKI Jakarta",
  "daerah istimewa yogyakarta": "DI Yogyakarta",
  "kepulauan bangka belitung": "Kep. Babel",
  "kepulauan riau": "Kep. Riau",
  "nusa tenggara barat": "NTB",
  "nusa tenggara timur": "NTT",
};

function formatShortProvince(name: string): string {
  const mapped = SHORT_PROVINCE_LABELS[name.trim().toLowerCase()];
  if (mapped) return mapped;
  return name.length > 15 ? `${name.slice(0, 14)}…` : name;
}

export function WilayahBarChart({
  dpdList,
  isLoading = false,
  onDrilldown,
}: WilayahBarChartProps) {
  const { user } = useCurrentUser();
  const canAccessWilayah = canAccessDashboardPath("/dashboard/wilayah", user);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    return [...dpdList]
      .filter((d) => d.jumlahAnggota > 0)
      .sort((a, b) => b.jumlahAnggota - a.jumlahAnggota)
      .slice(0, 10)
      .map((dpd) => ({
        dpd,
        provinsi: dpd.namaProvinsi,
        provinsiSingkat: formatShortProvince(dpd.namaProvinsi),
        jumlahAnggota: dpd.jumlahAnggota,
        jumlahDpc: dpd.jumlahDpcAktif,
      }));
  }, [dpdList]);

  const triggerDpdDrilldown = (dpd: DpdWilayahStat) => {
    if (!onDrilldown) return;
    onDrilldown({
      kind: "anggota",
      title: `Anggota DPD ${dpd.namaProvinsi}`,
      subtitle: `Daftar anggota terdaftar di wilayah ${dpd.namaDpd} (${dpd.jumlahDpcAktif} DPC aktif).`,
      badge: `${dpd.jumlahAnggota.toLocaleString("id-ID")} Anggota`,
      params: {
        kodeProvinsi: dpd.kodeProvinsi,
        provinsi: dpd.namaProvinsi,
      },
      dpcOptions: dpd.dpcList,
    });
  };

  return (
    <DashboardSurfaceCard
      title="Sebaran Anggota per DPD"
      description={
        onDrilldown
          ? "Klik batang provinsi untuk melihat daftar anggota dan menyaring per DPC."
          : "Hingga 10 provinsi dengan konsentrasi anggota terverifikasi terbanyak."
      }
      action={
        canAccessWilayah ? (
          <Link
            href="/dashboard/wilayah"
            className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted/80"
          >
            <span>Wilayah</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : undefined
      }
      className="h-full [content-visibility:auto] [contain-intrinsic-size:auto_390px]"
    >
      {isLoading ? (
        <Skeleton className="h-[310px] w-full rounded-xl" />
      ) : chartData.length === 0 ? (
        <div className="flex h-[310px] items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 text-center text-[13px] text-muted-foreground dark:bg-muted/30">
          Belum ada data sebaran anggota per DPD yang terpetakan.
        </div>
      ) : (
        <figure
          aria-label="Grafik sebaran anggota terverifikasi per DPD"
          className="w-full"
        >
          <ChartContainer config={chartConfig} className="h-[310px] w-full">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 4, bottom: 28 }}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                opacity={0.45}
              />
              <XAxis
                dataKey="provinsiSingkat"
                stroke="var(--muted-foreground)"
                fontSize={11.5}
                tickLine={false}
                axisLine={false}
                angle={-24}
                textAnchor="end"
                interval={0}
                height={54}
              />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <ChartTooltip
                cursor={{ fill: "var(--muted)", opacity: 0.3 }}
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as
                        | { provinsi?: string }
                        | undefined;
                      return row?.provinsi ?? "";
                    }}
                    subtitleFormatter={(payload) => {
                      const row = payload?.[0]?.payload as
                        | { jumlahDpc?: number }
                        | undefined;
                      return `${row?.jumlahDpc ?? 0} DPC aktif di wilayah ini`;
                    }}
                    hint={onDrilldown ? "Klik batang untuk lihat daftar anggota →" : undefined}
                  />
                }
              />
              <Bar
                dataKey="jumlahAnggota"
                fill="var(--color-jumlahAnggota)"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
                className={onDrilldown ? "cursor-pointer" : undefined}
                onMouseEnter={(_, index) => setHoveredIdx(index)}
                onClick={(_, index) => {
                  const row = chartData[index];
                  if (row) triggerDpdDrilldown(row.dpd);
                }}
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={entry.dpd.kodeProvinsi}
                    fill="var(--color-jumlahAnggota)"
                    opacity={
                      hoveredIdx !== null && hoveredIdx !== idx ? 0.42 : 1
                    }
                    className="transition-opacity duration-150"
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </figure>
      )}
    </DashboardSurfaceCard>
  );
}
