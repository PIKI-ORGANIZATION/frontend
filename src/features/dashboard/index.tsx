"use client";

import React, { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FormAlert } from "@/components/ui/form-alert";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { usePublicWilayahStats } from "@/components/landing/profil/peta/usePublicWilayahStats";
import {
  appendDemografiFilterParams,
  useSatuDataAdmin,
  useSatuDataDemografi,
} from "@/hooks/api/useSatuData";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { extractCmsErrorMessage } from "@/lib/cms";
import {
  canAccessDashboardPath,
  hasAnyPermission,
  isSuperAdmin,
} from "@/lib/rbac";
import type { SatuDataDemografiFilter } from "@/types/cms";
import { DataExportDialog } from "./components/data-export-dialog";
import { DemografiCharts } from "./components/demografi-charts";
import {
  countActiveDemografiFilters,
  formatAgeRangeLabel,
} from "./components/demografi-filter-bar";
import { MemberGrowthChart } from "./components/member-growth-chart";
import { OverviewStatsCards } from "./components/overview-stats-cards";
import { ProgramAgendaAnalytics } from "./components/program-agenda-analytics";
import { RecentRegistrations } from "./components/recent-registrations";
import {
  SatuDataDrilldownSheet,
  type SatuDataDrilldownTarget,
} from "./components/SatuDataDrilldownSheet";
import { StatusBreakdownCard } from "./components/status-breakdown-card";
import { resolveStatusMeta } from "./components/satu-data.constants";
import { UpcomingAgendasCard } from "./components/upcoming-agendas-card";
import { WilayahBarChart } from "./components/wilayah-bar-chart";

type DashboardTab = "overview" | "profesi" | "program";

function parseListParam(val: string | null): string[] | undefined {
  if (!val) return undefined;
  const items = val
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function parseIntParam(val: string | null): number | undefined {
  if (!val) return undefined;
  const num = Number(val);
  return Number.isInteger(num) && num >= 0 && num <= 120 ? num : undefined;
}

function parseFiltersFromSearchParams(
  sp: URLSearchParams,
): SatuDataDemografiFilter {
  const usiaBelumDiisi = sp.get("usiaBelumDiisi") === "true";
  return {
    pendidikanUuid: parseListParam(sp.get("pendidikanUuid")),
    bidangProfesiUuid: parseListParam(sp.get("bidangProfesiUuid")),
    pekerjaanUuid: parseListParam(sp.get("pekerjaanUuid")),
    wilayahProvinsi: parseListParam(sp.get("wilayahProvinsi")),
    kodeProvinsi: parseListParam(sp.get("kodeProvinsi")),
    kodeKabupaten: parseListParam(sp.get("kodeKabupaten")),
    statusKta: parseListParam(sp.get("statusKta")),
    statusKeanggotaan: parseListParam(sp.get("statusKeanggotaan")),
    sumberPendaftaran: parseListParam(sp.get("sumberPendaftaran")),
    usiaMin: usiaBelumDiisi ? undefined : parseIntParam(sp.get("usiaMin")),
    usiaMax: usiaBelumDiisi ? undefined : parseIntParam(sp.get("usiaMax")),
    usiaBelumDiisi: usiaBelumDiisi || undefined,
  };
}

function DashboardFeatureContent() {
  const { user, isReady } = useCurrentUser();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [drilldown, setDrilldown] = useState<SatuDataDrilldownTarget | null>(
    null,
  );
  const [segmentExportOpen, setSegmentExportOpen] = useState(false);

  const rawTab = searchParams.get("tab");
  const activeTab: DashboardTab =
    rawTab === "profesi" || rawTab === "demografi"
      ? "profesi"
      : rawTab === "program"
        ? "program"
        : "overview";

  const demografiFilters = useMemo(
    () => parseFiltersFromSearchParams(searchParams),
    [searchParams],
  );

  const syncUrl = useCallback(
    (nextTab: DashboardTab, nextFilters: SatuDataDemografiFilter) => {
      const params = new URLSearchParams();
      if (nextTab !== "overview") {
        params.set("tab", nextTab === "profesi" ? "demografi" : nextTab);
      }
      if (nextTab === "profesi") {
        appendDemografiFilterParams(params, nextFilters);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const handleTabChange = useCallback(
    (value: string) => {
      const nextTab: DashboardTab =
        value === "profesi"
          ? "profesi"
          : value === "program"
            ? "program"
            : "overview";
      syncUrl(nextTab, demografiFilters);
    },
    [demografiFilters, syncUrl],
  );

  const handleDemografiFiltersChange = useCallback(
    (next: SatuDataDemografiFilter) => {
      syncUrl("profesi", next);
    },
    [syncUrl],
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
  const demografiQuery = useSatuDataDemografi(demografiFilters, {
    enabled: isReady && activeTab === "profesi",
  });
  const wilayahStats = usePublicWilayahStats({ enabled: isReady && isDpp });

  const isLoading = !isReady || satuDataQuery.isLoading;
  const satuData = satuDataQuery.data;

  const scopeLabel =
    satuData?.tingkat === "DPP" || isDpp
      ? "Cakupan Nasional (DPP)"
      : satuData?.tingkat === "DPD" || user?.tingkat === "DPD"
        ? `Cakupan DPD ${user?.cabang || ""}`.trim()
        : satuData?.tingkat === "DPC" || user?.tingkat === "DPC"
          ? `Cakupan DPC ${user?.cabang || ""}`.trim()
          : "Cakupan Aktif";

  const segmentExportSummary = useMemo(() => {
    const opts = demografiQuery.data?.filterOptions;
    const pieces: string[] = [];

    if (demografiFilters.pendidikanUuid?.length) {
      const map = new Map(
        (opts?.pendidikan ?? []).map((o) => [o.value, o.label]),
      );
      pieces.push(
        `Pendidikan: ${demografiFilters.pendidikanUuid.map((v) => map.get(v) ?? v).join(", ")}`,
      );
    }
    const ageLabel = formatAgeRangeLabel(demografiFilters);
    if (ageLabel) pieces.push(`Usia: ${ageLabel}`);
    if (demografiFilters.bidangProfesiUuid?.length) {
      const map = new Map(
        (opts?.bidangProfesi ?? []).map((o) => [o.value, o.label]),
      );
      pieces.push(
        `Profesi: ${demografiFilters.bidangProfesiUuid.map((v) => map.get(v) ?? v).join(", ")}`,
      );
    }
    if (demografiFilters.wilayahProvinsi?.length) {
      const map = new Map(
        (opts?.wilayah ?? []).map((o) => [o.kodeProvinsi, o.nama]),
      );
      pieces.push(
        `Wilayah: ${demografiFilters.wilayahProvinsi.map((v) => map.get(v) ?? v).join(", ")}`,
      );
    }
    if (demografiFilters.kodeProvinsi?.length) {
      pieces.push(`Cabang: ${demografiFilters.kodeProvinsi.length} DPD terpilih`);
    }
    if (demografiFilters.kodeKabupaten?.length) {
      pieces.push(`Cabang: ${demografiFilters.kodeKabupaten.length} DPC terpilih`);
    }
    if (demografiFilters.pekerjaanUuid?.length) {
      pieces.push(`${demografiFilters.pekerjaanUuid.length} pekerjaan terpilih`);
    }
    if (demografiFilters.statusKta?.length) {
      pieces.push(
        `Status KTA: ${demografiFilters.statusKta.map((k) => resolveStatusMeta("kta", k).label).join(", ")}`,
      );
    }
    if (demografiFilters.statusKeanggotaan?.length) {
      pieces.push(
        `Keanggotaan: ${demografiFilters.statusKeanggotaan.map((k) => resolveStatusMeta("keanggotaan", k).label).join(", ")}`,
      );
    }
    if (demografiFilters.sumberPendaftaran?.length) {
      pieces.push(
        `Sumber: ${demografiFilters.sumberPendaftaran.map((k) => resolveStatusMeta("sumber", k).label).join(", ")}`,
      );
    }
    return pieces.join(" · ");
  }, [demografiFilters, demografiQuery.data?.filterOptions]);

  const activeFilterCount = countActiveDemografiFilters(demografiFilters);

  return (
    <DashboardPageShell>
      {/* 1. Page Header & Actions */}
      <DashboardPageHeader
        title="Satu Data PIKI"
        description={
          <>
            Ringkasan analitik keanggotaan, demografi, program kerja, dan agenda
            kegiatan
            <span className="mx-2 text-border" aria-hidden="true">
              •
            </span>
            <span className="font-medium text-foreground/80">{scopeLabel}</span>
          </>
        }
        actions={<>{canReadAnggota ? <DataExportDialog /> : null}</>}
      />

      {/* Error State jika endpoint Satu Data gagal */}
      {satuDataQuery.isError ? (
        <FormAlert
          variant="error"
          title="Gagal memuat data analitik Satu Data"
          message={extractCmsErrorMessage(
            satuDataQuery.error,
            "Terjadi kesalahan saat menghubungi server. Muat ulang halaman untuk mencoba kembali.",
          )}
        />
      ) : null}

      {/* 2. KPI Utama + Ringkasan Wilayah Nasional (DPP) */}
      <OverviewStatsCards satuData={satuData} isLoading={isLoading} />

      {/* 3. Tabbed Analytics Workspace */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-5"
      >
        <div className="flex items-center">
          <DashboardTabsList aria-label="Kategori analitik Satu Data PIKI">
            <DashboardTabsTrigger value="overview">
              <span>Ringkasan &amp; Pertumbuhan</span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="profesi">
              <span>Keanggotaan &amp; Demografi</span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="program">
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

        {/* Tab 2: Keanggotaan & Demografi (Multi-Filter + Cross-Filtered Charts) */}
        <TabsContent value="profesi" className="mt-0">
          <DemografiCharts
            filters={demografiFilters}
            onChangeFilters={handleDemografiFiltersChange}
            demografiData={demografiQuery.data}
            isLoading={!isReady || demografiQuery.isLoading}
            isFetching={demografiQuery.isFetching}
            isError={demografiQuery.isError}
            error={demografiQuery.error}
            onRetry={() => void demografiQuery.refetch()}
            canReadAnggota={canReadAnggota}
            onDrilldown={canReadAnggota ? setDrilldown : undefined}
            onOpenExport={
              canReadAnggota ? () => setSegmentExportOpen(true) : undefined
            }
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

      {/* Dialog Export khusus segmen filter aktif */}
      {canReadAnggota ? (
        <DataExportDialog
          open={segmentExportOpen}
          onOpenChange={setSegmentExportOpen}
          hideTrigger
          segmentFilters={activeFilterCount > 0 ? demografiFilters : undefined}
          segmentSummary={segmentExportSummary || undefined}
          segmentTotal={demografiQuery.data?.ringkasan.totalTersaring}
        />
      ) : null}

      {/* Slide-Over Drill-Down Drawer untuk seluruh grafik Satu Data */}
      <SatuDataDrilldownSheet
        target={drilldown}
        onClose={() => setDrilldown(null)}
      />
    </DashboardPageShell>
  );
}

export function DashboardFeature() {
  return (
    <Suspense fallback={null}>
      <DashboardFeatureContent />
    </Suspense>
  );
}
