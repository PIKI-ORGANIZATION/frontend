"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CalendarRange,
  RotateCcw,
} from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { usePublicWilayahStats } from "@/components/landing/profil/peta/usePublicWilayahStats";
import { useSatuDataAdmin } from "@/hooks/api/useSatuData";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { extractCmsErrorMessage } from "@/lib/cms";
import {
  canAccessDashboardPath,
  hasAnyPermission,
  isSuperAdmin,
} from "@/lib/rbac";
import { DataExportDialog } from "./components/data-export-dialog";
import { DemografiCharts } from "./components/demografi-charts";
import { MemberGrowthChart } from "./components/member-growth-chart";
import { OverviewStatsCards } from "./components/overview-stats-cards";
import { ProgramAgendaAnalytics } from "./components/program-agenda-analytics";
import { RecentRegistrations } from "./components/recent-registrations";
import {
  SatuDataDrilldownSheet,
  type SatuDataDrilldownTarget,
} from "./components/SatuDataDrilldownSheet";
import { StatusBreakdownCard } from "./components/status-breakdown-card";
import { UpcomingAgendasCard } from "./components/upcoming-agendas-card";
import { WilayahBarChart } from "./components/wilayah-bar-chart";

export function DashboardFeature() {
  const { user, isReady } = useCurrentUser();
  const queryClient = useQueryClient();
  const [drilldown, setDrilldown] = useState<SatuDataDrilldownTarget | null>(
    null,
  );

  const isDpp = isSuperAdmin(user);
  const canReadAnggota = hasAnyPermission(user, [
    "ANGGOTA_READ",
    "SENIOR_READ",
    "MANAGE_ALL_CABANG",
  ]);
  const canAccessVerifikasi = canAccessDashboardPath(
    "/dashboard/verifikasi",
    user,
  );

  const satuDataQuery = useSatuDataAdmin({ enabled: isReady });
  const wilayahStats = usePublicWilayahStats({ enabled: isReady && isDpp });

  const isLoading = !isReady || satuDataQuery.isLoading;
  const isRefreshing = satuDataQuery.isRefetching;
  const satuData = satuDataQuery.data;

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["satu-data"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["anggota"] });
    if (isDpp) {
      void queryClient.invalidateQueries({
        queryKey: ["public", "statistik-wilayah"],
      });
    }
  };

  const scopeLabel =
    satuData?.tingkat === "DPP" || isDpp
      ? "Cakupan Nasional (DPP)"
      : satuData?.tingkat === "DPD" || user?.tingkat === "DPD"
        ? `Cakupan DPD ${user?.cabang || ""}`.trim()
        : satuData?.tingkat === "DPC" || user?.tingkat === "DPC"
          ? `Cakupan DPC ${user?.cabang || ""}`.trim()
          : "Cakupan Aktif";

  return (
    <DashboardPageShell>
      {/* 1. Page Header & Actions */}
      <DashboardPageHeader
        title="Satu Data PIKI"
        description={
          <>
            Ringkasan analitik keanggotaan, profesi, program kerja, dan agenda
            kegiatan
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
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="h-10 gap-2 rounded-full border border-black/[0.04] bg-card px-4 text-[13.5px] font-medium text-foreground hover:bg-card/80 dark:border-border/60 cursor-pointer"
            >
              <RotateCcw
                className={`h-4 w-4 text-muted-foreground ${
                  isRefreshing ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              <span>Segarkan</span>
            </Button>
            {canReadAnggota ? <DataExportDialog /> : null}
          </>
        }
      />

      {/* Error State jika endpoint Satu Data gagal */}
      {satuDataQuery.isError ? (
        <FormAlert
          variant="error"
          title="Gagal memuat data analitik Satu Data"
          message={extractCmsErrorMessage(
            satuDataQuery.error,
            "Terjadi kesalahan saat menghubungi server. Klik Segarkan untuk mencoba kembali.",
          )}
        />
      ) : null}

      {/* 2. KPI Utama + Ringkasan Wilayah Nasional (DPP) */}
      <OverviewStatsCards satuData={satuData} isLoading={isLoading} />

      {/* 3. Tabbed Analytics Workspace */}
      <Tabs defaultValue="overview" className="space-y-5">
        <div className="flex items-center">
          <DashboardTabsList aria-label="Kategori analitik Satu Data PIKI">
            <DashboardTabsTrigger value="overview">
              <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ringkasan &amp; Pertumbuhan</span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="profesi">
              <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Keanggotaan &amp; Profesi</span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="program">
              <CalendarRange className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Program &amp; Agenda</span>
            </DashboardTabsTrigger>
          </DashboardTabsList>
        </div>

        {/* Tab 1: Ringkasan & Pertumbuhan */}
        <TabsContent value="overview" className="mt-0 space-y-4">
          {/* Row A: Tren 12 Bulan + 5 Agenda Terdekat */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <MemberGrowthChart
                data={satuData?.anggota.pertumbuhanBulanan ?? []}
                isLoading={isLoading}
                onDrilldown={canReadAnggota ? setDrilldown : undefined}
              />
            </div>
            <div className="lg:col-span-4">
              <UpcomingAgendasCard
                items={satuData?.agenda.mendatang ?? []}
                isLoading={isLoading}
              />
            </div>
          </div>

          {/* Row B: Sebaran DPD (DPP) atau Verifikasi Lokal (DPD/DPC) + 5 Anggota Terbaru */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {isDpp ? (
                <WilayahBarChart
                  dpdList={wilayahStats.dataset.dpdList}
                  isLoading={wilayahStats.isLoadingStats}
                  onDrilldown={canReadAnggota ? setDrilldown : undefined}
                />
              ) : (
                <StatusBreakdownCard
                  title="Status Verifikasi Pendaftaran"
                  description="Klik baris tahapan verifikasi untuk melihat daftar pendaftar di wilayah Anda."
                  domain="verifikasi"
                  items={satuData?.registrasi.perStatusVerifikasi ?? []}
                  variant="bars"
                  unitLabel="pendaftar"
                  emptyText="Belum ada data verifikasi pendaftaran di wilayah Anda."
                  action={
                    canAccessVerifikasi ? (
                      <Link
                        href="/dashboard/verifikasi"
                        className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted/80"
                      >
                        <span>Verifikasi</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    ) : undefined
                  }
                  isLoading={isLoading}
                  className="h-full"
                  onSelectItem={
                    canAccessVerifikasi
                      ? (item) =>
                          setDrilldown({
                            kind: "registrasi",
                            title: `Pendaftar · ${item.label}`,
                            subtitle: `Daftar berkas pendaftaran dengan status "${item.label}".`,
                            badge: `${item.value.toLocaleString("id-ID")} Pendaftar`,
                            statusVerifikasi: item.key,
                          })
                      : undefined
                  }
                />
              )}
            </div>
            <div className="lg:col-span-5">
              <RecentRegistrations />
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Keanggotaan & Profesi */}
        <TabsContent value="profesi" className="mt-0">
          <DemografiCharts
            satuData={satuData}
            isLoading={isLoading}
            onDrilldown={canReadAnggota ? setDrilldown : undefined}
          />
        </TabsContent>

        {/* Tab 3: Program & Agenda */}
        <TabsContent value="program" className="mt-0">
          <ProgramAgendaAnalytics
            satuData={satuData}
            isLoading={isLoading}
            onDrilldown={setDrilldown}
          />
        </TabsContent>
      </Tabs>

      {/* Slide-Over Drill-Down Drawer untuk seluruh grafik Satu Data */}
      <SatuDataDrilldownSheet
        target={drilldown}
        onClose={() => setDrilldown(null)}
      />
    </DashboardPageShell>
  );
}
