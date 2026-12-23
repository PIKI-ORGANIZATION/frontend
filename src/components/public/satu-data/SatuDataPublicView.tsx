"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Calendar,
  FolderKanban,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatistikSection } from "@/components/landing/profil/StatistikSection";
import { usePublicSatuData } from "@/hooks/api/useSatuData";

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
      icon: Users,
      href: undefined,
    },
    {
      label: "DPD Provinsi Aktif",
      value: ringkasan?.totalDpdAktif ?? 0,
      helper: "Kepengurusan tingkat provinsi",
      icon: MapPin,
      href: undefined,
    },
    {
      label: "DPC Kab / Kota Aktif",
      value: ringkasan?.totalDpcAktif ?? 0,
      helper: "Kepengurusan tingkat daerah",
      icon: MapPin,
      href: undefined,
    },
    {
      label: "Program Kerja Tayang",
      value: ringkasan?.totalProgram ?? 0,
      helper: "Agenda strategis dipublikasikan",
      icon: FolderKanban,
      href: "/program-kerja",
    },
    {
      label: "Agenda Mendatang",
      value: ringkasan?.agendaMendatang ?? 0,
      helper: "Jadwal kegiatan akan datang",
      icon: Calendar,
      href: "/agenda",
    },
    {
      label: "Bidang Profesi",
      value: ringkasan?.totalBidangProfesi ?? 0,
      helper: "Klaster keahlian nasional",
      icon: Briefcase,
      href: undefined,
    },
  ];

  const chartHeight = Math.max(260, Math.min(460, profesiData.length * 40));

  return (
    <main className="min-h-screen bg-background">
      {/* Top Header + National Summary Cards + Profesi Chart */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-16 pt-32 md:px-10 md:pb-24 md:pt-40">
        <PageHeader
          eyebrow={
            <>
              <BarChart3 className="size-4" aria-hidden="true" />
              <span>Transparansi Organisasi</span>
            </>
          }
          title="Satu Data PIKI"
          description="Ringkasan statistik agregat nasional keanggotaan terverifikasi, persebaran wilayah, bidang profesi, program kerja, dan agenda kegiatan PIKI."
        />

        {/* Error Alert */}
        {query.isError ? (
          <div
            role="alert"
            className="mb-10 rounded-2xl border border-border/60 bg-card px-6 py-10 text-center"
          >
            <p className="text-base font-semibold text-foreground">
              Gagal memuat ringkasan Satu Data publik
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => query.refetch()}
              className="mt-4 rounded-full px-5 cursor-pointer"
            >
              Coba Lagi
            </Button>
          </div>
        ) : null}

        {/* 6 National KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => {
            const Icon = card.icon;
            const inner = (
              <div className="flex h-full flex-col justify-between rounded-2xl border border-border/60 bg-card p-6 transition-colors duration-200 group-hover:border-primary/40">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium text-muted-foreground">
                    {card.label}
                  </span>
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted/70 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                </div>

                <div className="mt-5">
                  {query.isLoading ? (
                    <Skeleton className="h-9 w-24" />
                  ) : (
                    <p className="font-mono text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-4xl">
                      {card.value.toLocaleString("id-ID")}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{card.helper}</span>
                    {card.href ? (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-primary">
                        <span>Lihat</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            );

            return card.href ? (
              <Link key={card.label} href={card.href} className="group block">
                {inner}
              </Link>
            ) : (
              <div key={card.label}>{inner}</div>
            );
          })}
        </div>

        {/* Sebaran Bidang Profesi Chart */}
        <div className="mt-10 rounded-3xl border border-border/60 bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-border/50 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Sebaran Anggota per Bidang Profesi
              </h2>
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
              <div className="flex h-[240px] items-center justify-center rounded-2xl bg-muted/30 px-4 text-center text-sm text-muted-foreground">
                Belum ada data sebaran bidang profesi yang dipublikasikan.
              </div>
            ) : (
              <figure
                aria-label="Grafik sebaran anggota terverifikasi per bidang profesi"
                className="w-full"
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
                      opacity={0.45}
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

        {/* Privacy Notice */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-border/50 bg-muted/30 px-5 py-4 text-xs text-muted-foreground">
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
