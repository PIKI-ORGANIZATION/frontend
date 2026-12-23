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
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import type {
  SatuDataAdminResponse,
  StatusAgenda,
  StatusProgram,
} from "@/types/cms";
import type { SatuDataDrilldownTarget } from "./SatuDataDrilldownSheet";
import {
  countMatchingLabels,
  resolveStatusMeta,
  sumLabelCounts,
} from "./satu-data.constants";

interface ProgramAgendaAnalyticsProps {
  satuData?: SatuDataAdminResponse;
  isLoading?: boolean;
  onDrilldown?: (target: SatuDataDrilldownTarget) => void;
}

const countChartConfig = {
  jumlah: {
    label: "Jumlah",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const VALID_PROGRAM_STATUSES = new Set<StatusProgram>([
  "RENCANA",
  "AKTIF",
  "SELESAI",
  "DITUNDA",
]);

const VALID_AGENDA_STATUSES = new Set<StatusAgenda>([
  "SEGERA",
  "BERLANGSUNG",
  "SELESAI",
  "DITUNDA",
  "DIBATALKAN",
]);

export function ProgramAgendaAnalytics({
  satuData,
  isLoading = false,
  onDrilldown,
}: ProgramAgendaAnalyticsProps) {
  const { user } = useCurrentUser();
  const [hoveredProgramIdx, setHoveredProgramIdx] = useState<number | null>(
    null,
  );
  const [hoveredAgendaIdx, setHoveredAgendaIdx] = useState<number | null>(null);

  const canAccessProgram = canAccessDashboardPath(
    "/dashboard/program-kerja",
    user,
  );
  const canAccessAgenda = canAccessDashboardPath("/dashboard/agenda", user);

  const programChartData = useMemo(() => {
    const raw = satuData?.program.perStatusProgram ?? [];
    return raw.map((item, idx) => {
      const meta = resolveStatusMeta("program", item.label, idx);
      return {
        key: item.label,
        label: meta.label,
        jumlah: item.jumlah,
        fill: meta.color,
      };
    });
  }, [satuData?.program.perStatusProgram]);

  const publikasiPills = useMemo(() => {
    const raw = satuData?.program.perStatusPublikasi ?? [];
    return raw.map((item, idx) => {
      const meta = resolveStatusMeta("publikasi", item.label, idx);
      return {
        key: item.label,
        label: `${meta.label}: ${item.jumlah.toLocaleString("id-ID")}`,
        tone: meta.tone,
      };
    });
  }, [satuData?.program.perStatusPublikasi]);

  const agendaChartData = useMemo(() => {
    const raw = satuData?.agenda.perStatusAgenda ?? [];
    return raw.map((item, idx) => {
      const meta = resolveStatusMeta("agenda", item.label, idx);
      return {
        key: item.label,
        label: meta.label,
        jumlah: item.jumlah,
        fill: meta.color,
      };
    });
  }, [satuData?.agenda.perStatusAgenda]);

  // 3 indikator operasional berbasis data real
  const operationalMetrics = useMemo(() => {
    const totalAnggota = satuData?.ringkasan.totalAnggota ?? 0;
    const anggotaTerverifikasi = satuData?.ringkasan.anggotaTerverifikasi ?? 0;
    const verifikasiPct =
      totalAnggota > 0
        ? Math.round((anggotaTerverifikasi / totalAnggota) * 100)
        : 0;

    const totalProgram = satuData?.ringkasan.totalProgram ?? 0;
    const publishedProgram = countMatchingLabels(
      satuData?.program.perStatusPublikasi,
      (l) => l === "PUBLISHED",
    );
    const programPubPct =
      totalProgram > 0
        ? Math.round((publishedProgram / totalProgram) * 100)
        : 0;

    const profesiItems = satuData?.anggota.perBidangProfesi ?? [];
    const totalProfesi = profesiItems.reduce((sum, i) => sum + i.jumlah, 0);
    const mappedProfesi = profesiItems
      .filter((i) => i.uuid !== null)
      .reduce((sum, i) => sum + i.jumlah, 0);
    const profesiMappedPct =
      totalProfesi > 0 ? Math.round((mappedProfesi / totalProfesi) * 100) : 0;

    return [
      {
        title: "Rasio Verifikasi Anggota",
        value: `${verifikasiPct}%`,
        description: `${anggotaTerverifikasi.toLocaleString("id-ID")} dari ${totalAnggota.toLocaleString("id-ID")} anggota telah disetujui penuh oleh DPC dan DPP.`,
        progress: verifikasiPct,
      },
      {
        title: "Publikasi Program Kerja",
        value: `${programPubPct}%`,
        description: `${publishedProgram.toLocaleString("id-ID")} dari ${totalProgram.toLocaleString("id-ID")} program kerja telah berstatus Tayang di portal publik.`,
        progress: programPubPct,
      },
      {
        title: "Cakupan Pemetaan Profesi",
        value: `${profesiMappedPct}%`,
        description: `${mappedProfesi.toLocaleString("id-ID")} dari ${totalProfesi.toLocaleString("id-ID")} anggota telah terklasifikasi ke bidang profesi.`,
        progress: profesiMappedPct,
      },
    ];
  }, [satuData]);

  const totalProgramInChart = sumLabelCounts(
    satuData?.program.perStatusProgram,
  );
  const totalAgendaInChart = sumLabelCounts(satuData?.agenda.perStatusAgenda);

  return (
    <div className="space-y-4">
      {/* Row 1: Program Kerja & Agenda Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DashboardSurfaceCard
          title="Status Pelaksanaan Program Kerja"
          description={
            onDrilldown
              ? "Klik batang status untuk melihat daftar program kerja pada tahap tersebut."
              : "Distribusi program kerja berdasarkan progres pelaksanaan dan status publikasi."
          }
          action={
            canAccessProgram ? (
              <Link
                href="/dashboard/program-kerja"
                className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted/80"
              >
                <span>Program</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : undefined
          }
          footer={
            publikasiPills.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  Status publikasi:
                </span>
                {publikasiPills.map((pill) => (
                  <StatusDotPill
                    key={pill.key}
                    label={pill.label}
                    tone={pill.tone}
                  />
                ))}
              </div>
            ) : undefined
          }
          className="[content-visibility:auto] [contain-intrinsic-size:auto_350px]"
        >
          {isLoading ? (
            <Skeleton className="h-[240px] w-full rounded-xl" />
          ) : programChartData.length === 0 || totalProgramInChart === 0 ? (
            <div className="flex h-[240px] items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 text-center text-[13px] text-muted-foreground dark:bg-muted/30">
              Belum ada program kerja dalam cakupan wilayah ini.
            </div>
          ) : (
            <figure
              aria-label="Grafik program kerja berdasarkan status pelaksanaan"
              className="w-full"
            >
              <ChartContainer
                config={countChartConfig}
                className="h-[240px] w-full"
              >
                <BarChart
                  data={programChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                  onMouseLeave={() => setHoveredProgramIdx(null)}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.45}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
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
                        hint={
                          onDrilldown
                            ? "Klik untuk lihat daftar program →"
                            : undefined
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey="jumlah"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                    className={onDrilldown ? "cursor-pointer" : undefined}
                    onMouseEnter={(_, index) => setHoveredProgramIdx(index)}
                    onClick={(_, index) => {
                      const row = programChartData[index];
                      if (!row || !onDrilldown) return;
                      const statusKey = row.key.toUpperCase() as StatusProgram;
                      if (!VALID_PROGRAM_STATUSES.has(statusKey)) return;
                      onDrilldown({
                        kind: "program",
                        title: `Program Kerja · ${row.label}`,
                        subtitle: `Daftar program kerja dengan status pelaksanaan "${row.label}".`,
                        badge: `${row.jumlah.toLocaleString("id-ID")} Program`,
                        statusProgram: statusKey,
                      });
                    }}
                  >
                    {programChartData.map((entry, idx) => (
                      <Cell
                        key={entry.key}
                        fill={entry.fill}
                        opacity={
                          hoveredProgramIdx !== null &&
                          hoveredProgramIdx !== idx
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

        <DashboardSurfaceCard
          title="Distribusi Status Agenda Kegiatan"
          description={
            onDrilldown
              ? "Klik batang status untuk melihat daftar agenda kegiatan pada status tersebut."
              : "Rekap seluruh agenda kegiatan menurut status pelaksanaannya."
          }
          action={
            canAccessAgenda ? (
              <Link
                href="/dashboard/agenda"
                className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted/80"
              >
                <span>Agenda</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : undefined
          }
          footer={
            !isLoading ? (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Agenda akan datang dalam cakupan aktif</span>
                <strong className="font-mono tabular-nums text-foreground">
                  {(satuData?.ringkasan.agendaMendatang ?? 0).toLocaleString(
                    "id-ID",
                  )}{" "}
                  agenda
                </strong>
              </div>
            ) : undefined
          }
          className="[content-visibility:auto] [contain-intrinsic-size:auto_350px]"
        >
          {isLoading ? (
            <Skeleton className="h-[240px] w-full rounded-xl" />
          ) : agendaChartData.length === 0 || totalAgendaInChart === 0 ? (
            <div className="flex h-[240px] items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 text-center text-[13px] text-muted-foreground dark:bg-muted/30">
              Belum ada agenda kegiatan dalam cakupan wilayah ini.
            </div>
          ) : (
            <figure
              aria-label="Grafik agenda kegiatan berdasarkan status pelaksanaan"
              className="w-full"
            >
              <ChartContainer
                config={countChartConfig}
                className="h-[240px] w-full"
              >
                <BarChart
                  data={agendaChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                  onMouseLeave={() => setHoveredAgendaIdx(null)}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.45}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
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
                        hint={
                          onDrilldown
                            ? "Klik untuk lihat daftar agenda →"
                            : undefined
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey="jumlah"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                    className={onDrilldown ? "cursor-pointer" : undefined}
                    onMouseEnter={(_, index) => setHoveredAgendaIdx(index)}
                    onClick={(_, index) => {
                      const row = agendaChartData[index];
                      if (!row || !onDrilldown) return;
                      const statusKey = row.key.toUpperCase() as StatusAgenda;
                      if (!VALID_AGENDA_STATUSES.has(statusKey)) return;
                      onDrilldown({
                        kind: "agenda",
                        title: `Agenda Kegiatan · ${row.label}`,
                        subtitle: `Daftar agenda kegiatan dengan status "${row.label}".`,
                        badge: `${row.jumlah.toLocaleString("id-ID")} Agenda`,
                        statusAgenda: statusKey,
                      });
                    }}
                  >
                    {agendaChartData.map((entry, idx) => (
                      <Cell
                        key={entry.key}
                        fill={entry.fill}
                        opacity={
                          hoveredAgendaIdx !== null && hoveredAgendaIdx !== idx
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

      {/* Row 2: Indikator Kesehatan Data Real */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {operationalMetrics.map((metric) => (
          <DashboardSurfaceCard key={metric.title}>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <h3 className="text-[13.5px] font-medium text-muted-foreground">
                    {metric.title}
                  </h3>
                  <div className="font-mono text-3xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
                    {metric.value}
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {metric.description}
                  </p>
                </div>

                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-dashboard-surface dark:bg-muted"
                  role="progressbar"
                  aria-valuenow={metric.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${metric.title}: ${metric.value}`}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${metric.progress}%` }}
                  />
                </div>
              </div>
            )}
          </DashboardSurfaceCard>
        ))}
      </div>
    </div>
  );
}
