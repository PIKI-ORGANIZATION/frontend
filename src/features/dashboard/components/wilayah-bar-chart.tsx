"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";

const dataWilayah = [
  { wilayah: "Sumatera Utara", total: 420, ktaAktif: 380 },
  { wilayah: "DKI Jakarta", total: 340, ktaAktif: 310 },
  { wilayah: "Nusa Tenggara Timur", total: 290, ktaAktif: 250 },
  { wilayah: "Jawa Barat", total: 240, ktaAktif: 210 },
  { wilayah: "Papua", total: 210, ktaAktif: 180 },
  { wilayah: "Sulawesi Utara", total: 195, ktaAktif: 175 },
  { wilayah: "Jawa Timur", total: 160, ktaAktif: 140 },
  { wilayah: "Kalimantan Barat", total: 130, ktaAktif: 110 },
  { wilayah: "Maluku", total: 115, ktaAktif: 95 },
  { wilayah: "DI Yogyakarta", total: 90, ktaAktif: 85 },
];

const chartConfig = {
  total: {
    label: "Total Pendaftar",
    color: "var(--chart-1)",
  },
  ktaAktif: {
    label: "KTA Aktif",
    color: "#10b981",
  },
} satisfies ChartConfig;

export function WilayahBarChart() {
  return (
    <DashboardSurfaceCard
      title="Sebaran Anggota per DPD"
      description="10 provinsi dengan konsentrasi anggota dan penerbitan KTA terbanyak."
      action={
        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground pt-0.5">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
            Total Pendaftar
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            KTA Aktif
          </span>
        </div>
      }
      className="h-full"
    >
      <ChartContainer config={chartConfig} className="h-[340px] w-full">
        <BarChart
          data={dataWilayah}
          margin={{ top: 8, right: 8, left: -12, bottom: 28 }}
          barGap={4}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
            opacity={0.45}
          />
          <XAxis
            dataKey="wilayah"
            stroke="var(--muted-foreground)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            angle={-25}
            textAnchor="end"
            interval={0}
            height={52}
          />
          <YAxis
            stroke="var(--muted-foreground)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="total"
            fill="var(--color-total)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="ktaAktif"
            fill="var(--color-ktaAktif)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ChartContainer>
    </DashboardSurfaceCard>
  );
}
