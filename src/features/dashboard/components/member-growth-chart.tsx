"use client";

import React, { useId, useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";
import type { PertumbuhanBulananItem } from "@/types/cms";
import { formatMonthLong, formatMonthShort } from "./satu-data.constants";
import type { SatuDataDrilldownTarget } from "./SatuDataDrilldownSheet";

interface MemberGrowthChartProps {
  data: PertumbuhanBulananItem[];
  isLoading?: boolean;
  onDrilldown?: (target: SatuDataDrilldownTarget) => void;
}

const chartConfig = {
  jumlah: {
    label: "Anggota Baru",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export function MemberGrowthChart({
  data,
  isLoading = false,
  onDrilldown,
}: MemberGrowthChartProps) {
  const gradientId = useId();

  const chartData = useMemo(
    () =>
      data.map((item) => ({
        bulan: item.bulan,
        labelSingkat: formatMonthShort(item.bulan),
        labelLengkap: formatMonthLong(item.bulan),
        jumlah: item.jumlah,
      })),
    [data],
  );

  const summary = useMemo(() => {
    const total12Bulan = data.reduce((sum, item) => sum + item.jumlah, 0);
    const bulanTerakhir = data.length > 0 ? data[data.length - 1] : null;
    return {
      total12Bulan,
      bulanTerakhir,
      bulanTerakhirJumlah: bulanTerakhir?.jumlah ?? 0,
      bulanTerakhirNama: bulanTerakhir
        ? formatMonthShort(bulanTerakhir.bulan)
        : "",
    };
  }, [data]);

  const triggerMonthDrilldown = (row: {
    bulan: string;
    labelLengkap: string;
    jumlah: number;
  }) => {
    if (!onDrilldown) return;
    onDrilldown({
      kind: "anggota",
      title: `Anggota Baru · ${row.labelLengkap}`,
      subtitle: `Daftar anggota yang tercatat bergabung pada bulan ${row.labelLengkap}.`,
      badge: `${row.jumlah.toLocaleString("id-ID")} Anggota`,
      params: { bulan: row.bulan },
    });
  };

  return (
    <DashboardSurfaceCard
      title="Pertumbuhan Anggota (12 Bulan Terakhir)"
      description={
        onDrilldown
          ? "Klik titik atau area bulan pada grafik untuk melihat daftar anggota yang bergabung di bulan tersebut."
          : "Jumlah anggota baru yang tercatat per bulan sesuai cakupan wilayah Anda."
      }
      action={
        !isLoading && data.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-muted-foreground">
              12 bulan:{" "}
              <strong className="font-mono tabular-nums text-foreground">
                +{summary.total12Bulan.toLocaleString("id-ID")}
              </strong>
            </span>
            {summary.bulanTerakhir ? (
              <button
                type="button"
                onClick={() =>
                  triggerMonthDrilldown({
                    bulan: summary.bulanTerakhir!.bulan,
                    labelLengkap: formatMonthLong(summary.bulanTerakhir!.bulan),
                    jumlah: summary.bulanTerakhir!.jumlah,
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-2.5 py-1 font-mono text-[11.5px] font-medium tabular-nums text-foreground transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted cursor-pointer"
              >
                <span>{summary.bulanTerakhirNama}:</span>
                <span>
                  {summary.bulanTerakhirJumlah.toLocaleString("id-ID")}
                </span>
              </button>
            ) : null}
          </div>
        ) : undefined
      }
      className="h-full [content-visibility:auto] [contain-intrinsic-size:auto_380px]"
    >
      {isLoading ? (
        <Skeleton className="h-[290px] w-full rounded-xl" />
      ) : chartData.length === 0 ? (
        <div className="flex h-[290px] items-center justify-center rounded-xl bg-dashboard-surface/60 text-[13px] text-muted-foreground dark:bg-muted/30">
          Belum ada data pertumbuhan anggota dalam 12 bulan terakhir.
        </div>
      ) : (
        <figure
          aria-label="Grafik tren pertumbuhan anggota 12 bulan terakhir"
          className="w-full"
        >
          <ChartContainer config={chartConfig} className="h-[290px] w-full">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -16, bottom: 4 }}
              className={onDrilldown ? "cursor-pointer" : undefined}
              onClick={(state) => {
                if (!onDrilldown) return;
                const rawIdx = state?.activeTooltipIndex;
                const idx =
                  typeof rawIdx === "number" ? rawIdx : Number(rawIdx);
                if (!Number.isNaN(idx) && chartData[idx]) {
                  triggerMonthDrilldown(chartData[idx]);
                }
              }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-jumlah)"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-jumlah)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                opacity={0.45}
              />
              <XAxis
                dataKey="labelSingkat"
                stroke="var(--muted-foreground)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={16}
              />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <ChartTooltip
                cursor={{
                  stroke: "var(--primary)",
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                  strokeOpacity: 0.45,
                }}
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as
                        | { labelLengkap?: string }
                        | undefined;
                      return row?.labelLengkap ?? "";
                    }}
                    hint={
                      onDrilldown
                        ? "Klik untuk lihat anggota bulan ini →"
                        : undefined
                    }
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="jumlah"
                stroke="var(--color-jumlah)"
                strokeWidth={2.25}
                fill={`url(#${gradientId})`}
                activeDot={{
                  r: 5.5,
                  strokeWidth: 2,
                  stroke: "var(--card)",
                  className: onDrilldown ? "cursor-pointer" : undefined,
                }}
              />
            </AreaChart>
          </ChartContainer>
        </figure>
      )}
    </DashboardSurfaceCard>
  );
}
