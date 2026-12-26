"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { dashboardGhostButtonClass } from "@/components/dashboard/ui/dashboard-primitives";
import { StatistikSection } from "@/components/landing/profil/StatistikSection";
import { Button } from "@/components/ui/button";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { PageHeader } from "@/components/ui/page-header";
import { BlurRevealText, ScrollReveal } from "@/components/ui/blur-reveal-text";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicSatuData } from "@/hooks/api/useSatuData";
import { cn } from "@/lib/utils";

const profesiChartConfig = {
  jumlah: {
    label: "Anggota Terverifikasi",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export function SatuDataPublicView() {
  const query = usePublicSatuData();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = query.data;
  const ringkasan = data?.ringkasan;

  const profesiData = useMemo(() => {
    const raw = data?.anggotaPerBidangProfesi ?? [];
    const mapped = raw
      .filter((item) => item.uuid !== null)
      .sort((a, b) => b.jumlah - a.jumlah);
    const unmapped = raw.find((item) => item.uuid === null);
    const combined =
      unmapped && unmapped.jumlah > 0 ? [...mapped, unmapped] : mapped;

    return combined.map((item) => ({
      uuid: item.uuid,
      slug: item.slug,
      nama: item.nama,
      namaSingkat:
        item.nama.length > 24 ? `${item.nama.slice(0, 23)}…` : item.nama,
      jumlah: item.jumlah,
      isUnmapped: item.uuid === null,
    }));
  }, [data?.anggotaPerBidangProfesi]);

  const statCards = [
    {
      label: "Anggota Terverifikasi",
      value: ringkasan?.totalAnggota ?? 0,
      helper: "Disetujui DPC & DPP",
      href: undefined,
    },
    {
      label: "DPD Provinsi Aktif",
      value: ringkasan?.totalDpdAktif ?? 0,
      helper: "Kepengurusan tingkat provinsi",
      href: undefined,
    },
    {
      label: "DPC Kab / Kota Aktif",
      value: ringkasan?.totalDpcAktif ?? 0,
      helper: "Kepengurusan tingkat daerah",
      href: undefined,
    },
    {
      label: "Program Kerja Tayang",
      value: ringkasan?.totalProgram ?? 0,
      helper: "Agenda strategis dipublikasikan",
      href: "/program-kerja",
    },
    {
      label: "Agenda Mendatang",
      value: ringkasan?.agendaMendatang ?? 0,
      helper: "Jadwal kegiatan akan datang",
      href: "/agenda",
    },
    {
      label: "Bidang Profesi",
      value: ringkasan?.totalBidangProfesi ?? 0,
      helper: "Klaster keahlian nasional",
      href: undefined,
    },
  ];

  const chartHeight = Math.max(260, Math.min(460, profesiData.length * 40));

  return (
    <main className="min-h-screen bg-background">
      {/* Top Header + National Summary Cards + Profesi Chart */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-16 pt-32 md:px-10 md:pb-24 md:pt-40">
        <PageHeader
          eyebrow="Transparansi Organisasi"
          title="Satu Data PIKI"
          description="Ringkasan statistik agregat nasional keanggotaan terverifikasi, persebaran wilayah, bidang profesi, program kerja, dan agenda kegiatan PIKI."
        />

        {/* Error Alert */}
        {query.isError ? (
          <div
            role="alert"
            className="mb-10 rounded-2xl border border-black/[0.04] bg-card px-6 py-10 text-center dark:border-transparent"
          >
            <p className="text-base font-semibold text-foreground">
              Gagal memuat ringkasan Satu Data publik
            </p>
            <Button
              type="button"
              variant="ghost"
              onClick={() => query.refetch()}
              className={cn(dashboardGhostButtonClass, "mt-4")}
            >
              Coba Lagi
            </Button>
          </div>
        ) : null}

        {/* 6 National KPI Cards (selaras DashboardMetricCard, tanpa ikon kotak dekoratif) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card, idx) => {
            const inner = (
              <article
                className={cn(
                  "flex h-full flex-col justify-between rounded-2xl border border-black/[0.04] bg-card p-5 sm:p-6 dark:border-transparent transition-colors duration-200",
                  card.href && "group-hover:border-primary/35",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-[13.5px] font-medium leading-snug text-muted-foreground">
                    {card.label}
                  </h2>
                  {card.href ? (
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                    >
                      <ArrowUpRight className="size-4" />
                    </span>
                  ) : null}
                </div>

                <div className="mt-4">
                  {query.isLoading ? (
                    <Skeleton className="h-9 w-24" />
                  ) : (
                    <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-foreground sm:text-[34px] leading-none">
                      {card.value.toLocaleString("id-ID")}
                    </p>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {card.helper}
                  </p>
                </div>
              </article>
            );

            return card.href ? (
              <ScrollReveal key={card.label} delay={idx * 0.05} y={18} className="h-full">
                <Link
                  href={card.href}
                  aria-label={`${card.label}: ${card.value.toLocaleString("id-ID")}`}
                  className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {inner}
                </Link>
              </ScrollReveal>
            ) : (
              <ScrollReveal key={card.label} delay={idx * 0.05} y={18} className="h-full">
                {inner}
              </ScrollReveal>
            );
          })}
        </div>

        {/* Sebaran Bidang Profesi Chart */}
        <ScrollReveal delay={0.12} y={24}>
        <div className="mt-10 rounded-2xl border border-black/[0.04] bg-card p-6 sm:p-8 dark:border-transparent">
          <div className="flex flex-col gap-2 border-b border-border/40 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <BlurRevealText
                as="h2"
                text="Sebaran Anggota per Bidang Profesi"
                className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              />
              <p className="mt-1 text-sm text-muted-foreground">
                Distribusi anggota terverifikasi berdasarkan klasifikasi bidang
                profesi nasional PIKI.
              </p>
            </div>
          </div>

          <div className="pt-6">
            {query.isLoading ? (
              <Skeleton className="h-[280px] w-full rounded-xl" />
            ) : profesiData.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center rounded-2xl bg-dashboard-surface px-4 text-center text-sm text-muted-foreground">
                Belum ada data sebaran bidang profesi yang dipublikasikan.
              </div>
            ) : (
              <figure
                aria-label="Grafik sebaran anggota terverifikasi per bidang profesi"
                className="w-full [&_*:focus]:outline-none"
              >
                <ChartContainer
                  config={profesiChartConfig}
                  className="w-full"
                  style={{ height: `${chartHeight}px` }}
                >
                  <BarChart
                    data={profesiData}
                    layout="vertical"
                    margin={{ top: 6, right: 24, left: 8, bottom: 6 }}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--border)"
                      opacity={0.4}
                    />
                    <XAxis
                      type="number"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="namaSingkat"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      width={170}
                    />
                    <ChartTooltip
                      cursor={{ fill: "var(--muted)", opacity: 0.3 }}
                      content={
                        <ChartTooltipContent
                          labelFormatter={(_, payload) => {
                            const row = payload?.[0]?.payload as
                              | { nama?: string }
                              | undefined;
                            return row?.nama ?? "";
                          }}
                          subtitleFormatter={(payload) => {
                            const row = payload?.[0]?.payload as
                              | { isUnmapped?: boolean }
                              | undefined;
                            return row?.isUnmapped
                              ? "Anggota yang belum dipetakan ke bidang profesi"
                              : "Anggota terverifikasi nasional";
                          }}
                        />
                      }
                    />
                    <Bar
                      dataKey="jumlah"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={24}
                      onMouseEnter={(_, idx) => setHoveredIdx(idx)}
                    >
                      {profesiData.map((entry, idx) => (
                        <Cell
                          key={entry.uuid ?? "__unmapped__"}
                          fill={
                            entry.isUnmapped ? "#94a3b8" : "var(--chart-1)"
                          }
                          opacity={
                            hoveredIdx !== null && hoveredIdx !== idx ? 0.4 : 1
                          }
                          className="transition-opacity duration-150"
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </figure>
            )}
          </div>
        </div>
        </ScrollReveal>

        {/* Privacy Notice */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-black/[0.04] bg-card px-5 py-4 text-xs text-muted-foreground dark:border-transparent">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Seluruh angka pada halaman Satu Data PIKI merupakan statistik
            agregat dari data anggota terverifikasi dan konten publik. Tidak ada
            data pribadi anggota yang ditampilkan demi melindungi privasi sesuai
            kebijakan pelindungan data pribadi (PDP).
          </p>
        </div>
      </section>

      {/* Interactive Indonesia Map (DPD -> DPC Drill-down) */}
      <StatistikSection />
    </main>
  );
}
