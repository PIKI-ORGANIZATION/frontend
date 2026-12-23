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
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import type { SatuDataAdminResponse } from "@/types/cms";
import type { SatuDataDrilldownTarget } from "./SatuDataDrilldownSheet";
import { StatusBreakdownCard } from "./status-breakdown-card";

interface DemografiChartsProps {
  satuData?: SatuDataAdminResponse;
  isLoading?: boolean;
  onDrilldown?: (target: SatuDataDrilldownTarget) => void;
}

const profesiConfig = {
  jumlah: {
    label: "Anggota",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export function DemografiCharts({
  satuData,
  isLoading = false,
  onDrilldown,
}: DemografiChartsProps) {
  const { user } = useCurrentUser();
  const [hoveredProfesiIdx, setHoveredProfesiIdx] = useState<number | null>(
    null,
  );

  const canAccessBidangProfesi = canAccessDashboardPath(
    "/dashboard/bidang-profesi",
    user,
  );
  const canAccessVerifikasi = canAccessDashboardPath(
    "/dashboard/verifikasi",
    user,
  );

  const profesiData = useMemo(() => {
    const raw = satuData?.anggota.perBidangProfesi ?? [];
    const mapped = raw
      .filter((item) => item.uuid !== null)
      .sort((a, b) => b.jumlah - a.jumlah);
    const unmapped = raw.find((item) => item.uuid === null);
    const combined =
      unmapped && unmapped.jumlah > 0 ? [...mapped, unmapped] : mapped;

    return combined.map((item) => ({
      uuid: item.uuid,
      nama: item.nama,
      namaSingkat:
        item.nama.length > 22 ? `${item.nama.slice(0, 21)}…` : item.nama,
      jumlah: item.jumlah,
      isUnmapped: item.uuid === null,
    }));
  }, [satuData?.anggota.perBidangProfesi]);

  const profesiChartHeight = Math.max(
    240,
    Math.min(420, profesiData.length * 36),
  );

  const triggerProfesiDrilldown = (entry: (typeof profesiData)[number]) => {
    if (!onDrilldown) return;
    onDrilldown({
      kind: "anggota",
      title: entry.isUnmapped
        ? "Anggota Belum Terpetakan Profesi"
        : `Anggota · ${entry.nama}`,
      subtitle: entry.isUnmapped
        ? "Anggota yang belum memiliki pekerjaan atau pekerjaannya belum dipetakan ke bidang profesi."
        : `Daftar anggota dengan pekerjaan yang tergabung dalam bidang profesi ${entry.nama}.`,
      badge: `${entry.jumlah.toLocaleString("id-ID")} Anggota`,
      params: {
        bidangProfesiUuid: entry.uuid ?? "unmapped",
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Bidang Profesi + Donut Status KTA */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DashboardSurfaceCard
            title="Anggota per Bidang Profesi"
            description={
              onDrilldown
                ? "Klik batang bidang profesi untuk melihat daftar anggota di klaster keahlian tersebut."
                : "Distribusi keahlian anggota berdasarkan pemetaan master pekerjaan ke bidang profesi."
            }
            action={
              canAccessBidangProfesi ? (
                <Link
                  href="/dashboard/bidang-profesi"
                  className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted/80"
                >
                  <span>Kelola Profesi</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : undefined
            }
            className="h-full [content-visibility:auto] [contain-intrinsic-size:auto_360px]"
          >
            {isLoading ? (
              <Skeleton className="h-[260px] w-full rounded-xl" />
            ) : profesiData.length === 0 ? (
              <div className="flex h-[260px] flex-col items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 text-center text-[13px] text-muted-foreground dark:bg-muted/30">
                <p>Belum ada data sebaran bidang profesi.</p>
                {canAccessBidangProfesi ? (
                  <Link
                    href="/dashboard/bidang-profesi"
                    className="mt-2 text-xs font-medium text-primary hover:underline"
                  >
                    Buat &amp; petakan bidang profesi sekarang →
                  </Link>
                ) : null}
              </div>
            ) : (
              <figure
                aria-label="Grafik jumlah anggota per bidang profesi"
                className="w-full"
              >
                <ChartContainer
                  config={profesiConfig}
                  className="w-full"
                  style={{ height: `${profesiChartHeight}px` }}
                >
                  <BarChart
                    data={profesiData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                    onMouseLeave={() => setHoveredProfesiIdx(null)}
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
                      width={156}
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
                          hint={
                            onDrilldown
                              ? "Klik untuk lihat daftar anggota →"
                              : undefined
                          }
                        />
                      }
                    />
                    <Bar
                      dataKey="jumlah"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={22}
                      className={onDrilldown ? "cursor-pointer" : undefined}
                      onMouseEnter={(_, index) => setHoveredProfesiIdx(index)}
                      onClick={(_, index) => {
                        const row = profesiData[index];
                        if (row) triggerProfesiDrilldown(row);
                      }}
                    >
                      {profesiData.map((entry, idx) => (
                        <Cell
                          key={entry.uuid ?? "__unmapped__"}
                          fill={
                            entry.isUnmapped ? "#94a3b8" : "var(--chart-1)"
                          }
                          opacity={
                            hoveredProfesiIdx !== null &&
                            hoveredProfesiIdx !== idx
                              ? 0.42
                              : 1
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
        </div>

        <div className="lg:col-span-5">
          <StatusBreakdownCard
            title="Komposisi Status KTA"
            description={
              onDrilldown
                ? "Klik segmen atau baris status untuk melihat daftar anggota."
                : "Proporsi keaktifan kartu tanda anggota digital."
            }
            domain="kta"
            items={satuData?.anggota.perStatusKta ?? []}
            variant="donut"
            unitLabel="anggota"
            emptyText="Belum ada data status KTA."
            isLoading={isLoading}
            className="h-full"
            onSelectItem={
              onDrilldown
                ? (item) =>
                    onDrilldown({
                      kind: "anggota",
                      title: `Anggota · ${item.label}`,
                      subtitle: `Daftar anggota dengan status KTA "${item.label}".`,
                      badge: `${item.value.toLocaleString("id-ID")} Anggota`,
                      params: { statusKta: item.key },
                    })
                : undefined
            }
          />
        </div>
      </div>

      {/* Row 2: Status Keanggotaan + Status Verifikasi Registrasi */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <StatusBreakdownCard
          title="Status Keanggotaan"
          description={
            onDrilldown
              ? "Klik kategori untuk melihat daftar anggota pada status tersebut."
              : "Rincian klasifikasi status keanggotaan dalam cakupan Anda."
          }
          domain="keanggotaan"
          items={satuData?.anggota.perStatusKeanggotaan ?? []}
          variant="bars"
          unitLabel="anggota"
          emptyText="Belum ada data status keanggotaan."
          isLoading={isLoading}
          onSelectItem={
            onDrilldown
              ? (item) =>
                  onDrilldown({
                    kind: "anggota",
                    title: `Anggota · ${item.label}`,
                    subtitle: `Daftar anggota dengan status keanggotaan "${item.label}".`,
                    badge: `${item.value.toLocaleString("id-ID")} Anggota`,
                    params: { statusKeanggotaan: item.key },
                  })
              : undefined
          }
        />

        <StatusBreakdownCard
          title="Status Verifikasi Pendaftaran"
          description={
            onDrilldown
              ? "Klik tahapan verifikasi untuk melihat daftar pendaftar."
              : "Sebaran tahapan verifikasi berkas pendaftar baru."
          }
          domain="verifikasi"
          items={satuData?.registrasi.perStatusVerifikasi ?? []}
          variant="bars"
          unitLabel="pendaftar"
          emptyText="Belum ada data verifikasi pendaftaran."
          action={
            canAccessVerifikasi ? (
              <Link
                href="/dashboard/verifikasi"
                className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted/80"
              >
                <span>Verifikasi</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : undefined
          }
          isLoading={isLoading}
          onSelectItem={
            onDrilldown
              ? (item) =>
                  onDrilldown({
                    kind: "registrasi",
                    title: `Pendaftar · ${item.label}`,
                    subtitle: `Daftar berkas pendaftaran dengan status "${item.label}".`,
                    badge: `${item.value.toLocaleString("id-ID")} Pendaftar`,
                    statusVerifikasi: item.key,
                  })
              : undefined
          }
        />
      </div>
    </div>
  );
}
