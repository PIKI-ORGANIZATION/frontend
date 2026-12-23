"use client";

import React from "react";
import { RotateCcw, BarChart3, Users2, ShieldCheck } from "lucide-react";
import { OverviewStatsCards } from "./components/overview-stats-cards";
import { WilayahBarChart } from "./components/wilayah-bar-chart";
import { DemografiCharts } from "./components/demografi-charts";
import { RecentRegistrations } from "./components/recent-registrations";
import { DataExportDialog } from "./components/data-export-dialog";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardSurfaceCard,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useDashboardStats } from "@/hooks/api/useDashboardStats";
import { useGetDaftarAnggota } from "@/hooks/api/useAnggota";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { hasAnyPermission, isSuperAdmin } from "@/lib/rbac";

const COMPLIANCE_METRICS = [
  {
    title: "Tingkat Verifikasi",
    value: "94,2%",
    description:
      "Persentase berkas pendaftaran yang berhasil diverifikasi dan disetujui pengurus.",
    progress: 94.2,
  },
  {
    title: "Rata-Rata Waktu Penerbitan",
    value: "1,8 Hari",
    description:
      "Kecepatan rata-rata proses persetujuan sejak berkas pendaftaran dinyatakan lengkap.",
    progress: 70,
  },
  {
    title: "Integrasi QR Verifikasi",
    value: "100%",
    description:
      "Setiap KTA aktif langsung terhubung ke halaman verifikasi keanggotaan resmi.",
    progress: 100,
  },
];

export function DashboardFeature() {
  const { user, isReady } = useCurrentUser();
  const canReadAnggota = hasAnyPermission(user, [
    "ANGGOTA_READ",
    "SENIOR_READ",
    "MANAGE_ALL_CABANG",
  ]);

  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
    isRefetching,
  } = useDashboardStats();

  const { data: activeKtaData } = useGetDaftarAnggota(
    {
      statusKta: "ACTIVE",
      pageSize: 1,
    },
    { enabled: isReady && canReadAnggota },
  );

  const scopeLabel = isSuperAdmin(user)
    ? "Cakupan Nasional (DPP)"
    : user?.tingkat === "DPD"
      ? `Cakupan DPD ${user.cabang || ""}`.trim()
      : user?.tingkat === "DPC"
        ? `Cakupan DPC ${user.cabang || ""}`.trim()
        : "Cakupan Nasional";

  const totalAnggota = stats?.totalAnggota || 0;
  const pendingVerifikasi = stats?.pendingApprovalCount || 0;
  const totalKtaAktif =
    activeKtaData?.pagination?.total ||
    Math.max(0, totalAnggota - pendingVerifikasi);

  return (
    <DashboardPageShell>
      {/* 1. Page Header & Actions */}
      <DashboardPageHeader
        title="Satu Data PIKI"
        description={
          <>
            Ringkasan analitik keanggotaan, sebaran wilayah, dan penerbitan KTA
            digital
            <span className="mx-2 text-border" aria-hidden="true">
              •
            </span>
            <span className="font-medium text-foreground/80">{scopeLabel}</span>
          </>
        }
        actions={
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => refetchStats()}
              disabled={isRefetching}
              className="h-10 gap-2 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground border border-black/[0.04] dark:border-border/60 hover:bg-card/80 cursor-pointer"
            >
              <RotateCcw
                className={`h-4 w-4 text-muted-foreground ${
                  isRefetching ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              <span>Segarkan</span>
            </Button>
            {canReadAnggota && <DataExportDialog />}
          </>
        }
      />

      {/* 2. Overview Metric Cards */}
      <OverviewStatsCards
        totalAnggota={totalAnggota}
        totalKtaAktif={totalKtaAktif}
        pendingVerifikasi={pendingVerifikasi}
        totalCabang={34}
        isLoading={isStatsLoading}
      />

      {/* 3. Tabbed Analytics Sections */}
      <Tabs defaultValue="overview" className="space-y-5">
        <div className="flex items-center">
          <DashboardTabsList aria-label="Kategori analitik Satu Data PIKI">
            <DashboardTabsTrigger value="overview">
              <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ringkasan &amp; Wilayah</span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="demografi">
              <Users2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Demografi &amp; Profesi</span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="insight">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kepatuhan &amp; KTA</span>
            </DashboardTabsTrigger>
          </DashboardTabsList>
        </div>

        {/* Tab 1: Ringkasan & Wilayah */}
        <TabsContent value="overview" className="mt-0">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <WilayahBarChart />
            </div>
            <div className="lg:col-span-4">
              <RecentRegistrations />
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Demografi & Profesi */}
        <TabsContent value="demografi" className="mt-0">
          <DemografiCharts />
        </TabsContent>

        {/* Tab 3: Kepatuhan & KTA */}
        <TabsContent value="insight" className="mt-0">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {COMPLIANCE_METRICS.map((metric) => (
              <DashboardSurfaceCard key={metric.title}>
                <div className="flex h-full flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <h3 className="text-[13.5px] font-medium text-muted-foreground">
                      {metric.title}
                    </h3>
                    <div className="text-3xl font-semibold tracking-tight tabular-nums text-foreground leading-none">
                      {metric.value}
                    </div>
                    <p className="text-[13px] text-muted-foreground leading-relaxed">
                      {metric.description}
                    </p>
                  </div>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-dashboard-surface dark:bg-muted"
                    role="progressbar"
                    aria-valuenow={metric.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={metric.title}
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${metric.progress}%` }}
                    />
                  </div>
                </div>
              </DashboardSurfaceCard>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </DashboardPageShell>
  );
}
