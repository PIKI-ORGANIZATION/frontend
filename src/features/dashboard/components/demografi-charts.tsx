"use client";

import React, { useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";

const dataPendidikan = [
  { name: "S1 (Sarjana)", value: 520, percent: "48%", fill: "var(--chart-1)" },
  { name: "S2 (Magister)", value: 310, percent: "29%", fill: "var(--chart-2)" },
  { name: "S3 (Doktor)", value: 110, percent: "10%", fill: "var(--chart-3)" },
  {
    name: "Diploma (D3/D4)",
    value: 85,
    percent: "8%",
    fill: "var(--chart-4)",
  },
  {
    name: "SMA / Sederajat",
    value: 55,
    percent: "5%",
    fill: "var(--chart-5)",
  },
];

const pendidikanConfig = {
  value: { label: "Anggota" },
  "S1 (Sarjana)": { label: "S1 (Sarjana)", color: "var(--chart-1)" },
  "S2 (Magister)": { label: "S2 (Magister)", color: "var(--chart-2)" },
  "S3 (Doktor)": { label: "S3 (Doktor)", color: "var(--chart-3)" },
  "Diploma (D3/D4)": { label: "Diploma", color: "var(--chart-4)" },
  "SMA / Sederajat": { label: "SMA", color: "var(--chart-5)" },
} satisfies ChartConfig;

const dataProfesi = [
  { profesi: "Akademisi / Dosen", jumlah: 285 },
  { profesi: "Praktisi Hukum / Advokat", jumlah: 240 },
  { profesi: "ASN & Birokrasi", jumlah: 195 },
  { profesi: "Medis & Tenaga Kesehatan", jumlah: 145 },
  { profesi: "Bisnis / Pengusaha", jumlah: 120 },
  { profesi: "Teknologi & Digital", jumlah: 95 },
];

const profesiConfig = {
  jumlah: {
    label: "Jumlah Anggota",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export function DemografiCharts() {
  const [activeSegment, setActiveSegment] = useState<string | null>(null);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* 1. Komposisi Pendidikan */}
      <DashboardSurfaceCard
        title="Tingkat Pendidikan Anggota"
        description="Distribusi jenjang akademis anggota — 87% berlatar belakang sarjana ke atas."
      >
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
          <div className="flex h-[230px] w-full items-center justify-center sm:col-span-5">
            <ChartContainer
              config={pendidikanConfig}
              className="aspect-square h-full w-full"
            >
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie
                  data={dataPendidikan}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={2}
                  stroke="var(--card)"
                  strokeWidth={2}
                  onMouseEnter={(_, index) =>
                    setActiveSegment(dataPendidikan[index].name)
                  }
                  onMouseLeave={() => setActiveSegment(null)}
                >
                  {dataPendidikan.map((entry) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={entry.fill}
                      opacity={
                        activeSegment && activeSegment !== entry.name ? 0.3 : 1
                      }
                      className="cursor-pointer transition-opacity duration-200"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          </div>

          <ul className="space-y-1.5 sm:col-span-7">
            {dataPendidikan.map((item) => {
              const isHighlighted = activeSegment === item.name;
              return (
                <li
                  key={item.name}
                  onMouseEnter={() => setActiveSegment(item.name)}
                  onMouseLeave={() => setActiveSegment(null)}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors cursor-pointer ${
                    isHighlighted
                      ? "bg-dashboard-surface font-medium dark:bg-muted"
                      : "hover:bg-dashboard-surface/70 dark:hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className="truncate text-foreground/90">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs tabular-nums shrink-0">
                    <span className="text-muted-foreground">{item.value}</span>
                    <span className="w-9 text-right font-semibold text-foreground">
                      {item.percent}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </DashboardSurfaceCard>

      {/* 2. Bidang Profesi & Kepakaran */}
      <DashboardSurfaceCard
        title="Bidang Profesi & Kepakaran"
        description="Sebaran sektor keahlian anggota lintas disiplin publik dan privat."
      >
        <ChartContainer config={profesiConfig} className="h-[230px] w-full">
          <BarChart
            data={dataProfesi}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="var(--border)"
              opacity={0.45}
            />
            <XAxis
              type="number"
              stroke="var(--muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="profesi"
              stroke="var(--muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              width={150}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey="jumlah"
              fill="var(--color-jumlah)"
              radius={[0, 6, 6, 0]}
              maxBarSize={20}
            />
          </BarChart>
        </ChartContainer>
      </DashboardSurfaceCard>
    </div>
  );
}
