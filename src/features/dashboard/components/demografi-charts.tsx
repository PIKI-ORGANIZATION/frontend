"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { extractCmsErrorMessage } from "@/lib/cms";
import { canAccessDashboardPath } from "@/lib/rbac";
import type {
  SatuDataDemografiFilter,
  SatuDataDemografiResponse,
} from "@/types/cms";
import {
  DemografiFilterBar,
  countActiveDemografiFilters,
  formatAgeRangeLabel,
} from "./demografi-filter-bar";
import {
  InteractiveAgeHistogram,
  InteractiveBarList,
  SegmentedDistributionBar,
  type BarListEntry,
  type SegmentedEntry,
} from "./demografi-visuals";
import type { SatuDataDrilldownTarget } from "./SatuDataDrilldownSheet";
import { resolveStatusMeta } from "./satu-data.constants";

interface DemografiChartsProps {
  filters: SatuDataDemografiFilter;
  onChangeFilters: (next: SatuDataDemografiFilter) => void;
  demografiData?: SatuDataDemografiResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  canReadAnggota?: boolean;
  onDrilldown?: (target: SatuDataDrilldownTarget) => void;
  onOpenExport?: () => void;
}

function toggleListValue(list: string[] | undefined, value: string): string[] {
  const current = list ?? [];
  return current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value];
}

function toAnggotaDrilldownParams(filters: SatuDataDemografiFilter) {
  return {
    pendidikanUuid: filters.pendidikanUuid?.length
      ? filters.pendidikanUuid
      : undefined,
    bidangProfesiUuid: filters.bidangProfesiUuid?.length
      ? filters.bidangProfesiUuid
      : undefined,
    pekerjaanUuid: filters.pekerjaanUuid?.length
      ? filters.pekerjaanUuid
      : undefined,
    wilayahProvinsi: filters.wilayahProvinsi?.length
      ? filters.wilayahProvinsi
      : undefined,
    kodeProvinsi: filters.kodeProvinsi?.length
      ? filters.kodeProvinsi
      : undefined,
    kodeKabupaten: filters.kodeKabupaten?.length
      ? filters.kodeKabupaten
      : undefined,
    statusKta: filters.statusKta?.length ? filters.statusKta : undefined,
    statusKeanggotaan: filters.statusKeanggotaan?.length
      ? filters.statusKeanggotaan
      : undefined,
    sumberPendaftaran: filters.sumberPendaftaran?.length
      ? filters.sumberPendaftaran
      : undefined,
    usiaMin: filters.usiaBelumDiisi ? undefined : filters.usiaMin,
    usiaMax: filters.usiaBelumDiisi ? undefined : filters.usiaMax,
    usiaBelumDiisi: filters.usiaBelumDiisi || undefined,
  };
}

function findDominantLabel(
  items: Array<{ label: string; count: number; mutedTone?: boolean }>,
): string | null {
  const valid = items.filter((i) => !i.mutedTone && i.count > 0);
  if (valid.length === 0) return null;
  const total = valid.reduce((sum, i) => sum + i.count, 0);
  const top = [...valid].sort((a, b) => b.count - a.count)[0];
  if (!top || total === 0) return null;
  const pct = Math.round((top.count / total) * 100);
  return `Dominan: ${top.label} (${pct}%)`;
}

export function DemografiCharts({
  filters,
  onChangeFilters,
  demografiData,
  isLoading = false,
  isFetching = false,
  isError = false,
  error,
  onRetry,
  canReadAnggota = false,
  onDrilldown,
  onOpenExport,
}: DemografiChartsProps) {
  const { user } = useCurrentUser();

  const canAccessBidangProfesi = canAccessDashboardPath(
    "/dashboard/bidang-profesi",
    user,
  );

  const activeGroupCount = countActiveDemografiFilters(filters);
  const totalTersaring = demografiData?.ringkasan.totalTersaring ?? 0;
  const isFilteredEmpty =
    !isLoading && !isError && activeGroupCount > 0 && totalTersaring === 0;

  // 1. Jenjang Pendidikan (disjunctive counts: opsi lain tetap tampil meredup untuk multi-filter)
  const pendidikanEntries = useMemo<BarListEntry[]>(
    () =>
      (demografiData?.perPendidikan ?? [])
        .filter((item) => item.jumlah > 0 || (filters.pendidikanUuid ?? []).includes(item.uuid ?? "unmapped"))
        .map((item) => {
          const key = item.uuid ?? "unmapped";
          return {
            key,
            label: item.nama,
            count: item.jumlah,
            selected: (filters.pendidikanUuid ?? []).includes(key),
            mutedTone: item.uuid === null,
          };
        }),
    [demografiData?.perPendidikan, filters.pendidikanUuid],
  );

  const pendidikanInsight = useMemo(
    () => findDominantLabel(pendidikanEntries),
    [pendidikanEntries],
  );

  // 2. Kelompok Usia
  const usiaBuckets = useMemo(
    () => demografiData?.perKelompokUsia ?? [],
    [demografiData?.perKelompokUsia],
  );

  const usiaInsight = useMemo(() => {
    const activeAgeLabel = formatAgeRangeLabel(filters);
    if (activeAgeLabel) return `Rentang aktif: ${activeAgeLabel}`;
    const valid = usiaBuckets.filter(
      (b) => b.key !== "UNMAPPED" && b.jumlah > 0,
    );
    if (valid.length === 0) return null;
    const top = [...valid].sort((a, b) => b.jumlah - a.jumlah)[0];
    return top ? `Terbanyak: ${top.label}` : null;
  }, [filters, usiaBuckets]);

  // 3. Bidang Profesi
  const profesiEntries = useMemo<BarListEntry[]>(() => {
    const raw = demografiData?.perBidangProfesi ?? [];
    const mapped = raw
      .filter((item) => item.uuid !== null && (item.jumlah > 0 || (filters.bidangProfesiUuid ?? []).includes(item.uuid)))
      .sort((a, b) => b.jumlah - a.jumlah);
    const unmapped = raw.find((item) => item.uuid === null);
    const combined =
      unmapped &&
      (unmapped.jumlah > 0 ||
        (filters.bidangProfesiUuid ?? []).includes("unmapped"))
        ? [...mapped, unmapped]
        : mapped;

    return combined.map((item) => {
      const key = item.uuid ?? "unmapped";
      return {
        key,
        label: item.nama,
        count: item.jumlah,
        selected: (filters.bidangProfesiUuid ?? []).includes(key),
        mutedTone: item.uuid === null,
      };
    });
  }, [demografiData?.perBidangProfesi, filters.bidangProfesiUuid]);

  const profesiInsight = useMemo(
    () => findDominantLabel(profesiEntries),
    [profesiEntries],
  );

  // 4. Wilayah Segmen
  const wilayahEntries = useMemo<BarListEntry[]>(
    () =>
      (demografiData?.perWilayah ?? []).map((item) => ({
        key: item.kode,
        label: item.nama,
        count: item.jumlah,
        selected:
          item.tingkat === "DPD"
            ? (filters.kodeProvinsi ?? []).includes(item.kode)
            : (filters.kodeKabupaten ?? []).includes(item.kode),
      })),
    [demografiData?.perWilayah, filters.kodeProvinsi, filters.kodeKabupaten],
  );

  const wilayahInsight = useMemo(() => {
    if (wilayahEntries.length === 0) return null;
    const unit = demografiData?.tingkat === "DPD" ? "DPC" : "DPD";
    return `Tersebar di ${wilayahEntries.length} ${unit}`;
  }, [wilayahEntries.length, demografiData?.tingkat]);

  // 5. Segmented Strips: Status KTA, Sumber Pendaftaran, Status Keanggotaan
  const ktaSegments = useMemo<SegmentedEntry[]>(
    () =>
      (demografiData?.perStatusKta ?? []).map((item, idx) => {
        const meta = resolveStatusMeta("kta", item.label, idx);
        return {
          key: item.label,
          label: meta.label,
          count: item.jumlah,
          color: meta.color,
          selected: (filters.statusKta ?? []).includes(item.label),
        };
      }),
    [demografiData?.perStatusKta, filters.statusKta],
  );

  const sumberSegments = useMemo<SegmentedEntry[]>(
    () =>
      (demografiData?.perSumberPendaftaran ?? []).map((item, idx) => {
        const meta = resolveStatusMeta("sumber", item.label, idx);
        return {
          key: item.label,
          label: meta.label,
          count: item.jumlah,
          color: meta.color,
          selected: (filters.sumberPendaftaran ?? []).includes(item.label),
        };
      }),
    [demografiData?.perSumberPendaftaran, filters.sumberPendaftaran],
  );

  const keanggotaanSegments = useMemo<SegmentedEntry[]>(
    () =>
      (demografiData?.perStatusKeanggotaan ?? []).map((item, idx) => {
        const meta = resolveStatusMeta("keanggotaan", item.label, idx);
        return {
          key: item.label,
          label: meta.label,
          count: item.jumlah,
          color: meta.color,
          selected: (filters.statusKeanggotaan ?? []).includes(item.label),
        };
      }),
    [demografiData?.perStatusKeanggotaan, filters.statusKeanggotaan],
  );

  const handleOpenSegmentDrilldown = () => {
    if (!onDrilldown) return;
    const parts: string[] = [];
    if (filters.pendidikanUuid?.length) {
      parts.push(`${filters.pendidikanUuid.length} jenjang pendidikan`);
    }
    const ageLabel = formatAgeRangeLabel(filters);
    if (ageLabel) parts.push(`usia ${ageLabel}`);
    if (filters.bidangProfesiUuid?.length) {
      parts.push(`${filters.bidangProfesiUuid.length} bidang profesi`);
    }
    if (filters.kodeProvinsi?.length || filters.kodeKabupaten?.length) {
      parts.push("wilayah terpilih");
    }

    onDrilldown({
      kind: "anggota",
      title:
        activeGroupCount > 0
          ? "Daftar Anggota Hasil Filter Demografi"
          : "Seluruh Anggota dalam Cakupan",
      subtitle:
        parts.length > 0
          ? `Segmen tersaring berdasarkan ${parts.join(", ")}.`
          : "Menampilkan seluruh anggota sesuai cakupan wilayah akun Anda.",
      badge: `${totalTersaring.toLocaleString("id-ID")} Anggota`,
      params: toAnggotaDrilldownParams(filters),
    });
  };

  return (
    <div className="space-y-4">
      {/* Compact Single-Row Filter Strip + Live Segment Hero */}
      <DemografiFilterBar
        filters={filters}
        onChangeFilters={onChangeFilters}
        data={demografiData}
        isFetching={isFetching}
        canReadAnggota={canReadAnggota}
        onOpenDrilldown={handleOpenSegmentDrilldown}
        onOpenExport={onOpenExport}
      />

      {/* Error State */}
      {isError ? (
        <div className="space-y-3">
          <FormAlert
            variant="error"
            title="Gagal memuat analitik demografi"
            message={extractCmsErrorMessage(
              error,
              "Terjadi kesalahan saat menghitung statistik demografi anggota.",
            )}
          />
          {onRetry ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="cursor-pointer rounded-lg px-4 text-xs"
            >
              Muat Ulang Data
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Filtered-to-zero Empty State */}
      {isFilteredEmpty ? (
        <div
          role="status"
          className="flex flex-col items-center justify-center rounded-2xl border border-black/[0.04] bg-card px-6 py-14 text-center dark:border-transparent"
        >
          <p className="text-base font-semibold text-foreground">
            Tidak ada anggota yang cocok dengan kombinasi filter ini
          </p>
          <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-foreground/70">
            Longgarkan rentang usia atau hapus salah satu filter aktif di atas
            untuk melihat distribusi anggota.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChangeFilters({})}
            className="mt-5 min-h-10 cursor-pointer gap-1.5 rounded-lg border border-border/60 bg-background px-4 text-xs font-medium text-foreground hover:bg-dashboard-surface"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Reset semua filter</span>
          </Button>
        </div>
      ) : !isError ? (
        <>
          {/* Row 1: Jenjang Pendidikan (Interactive Bar List) + Sebaran Usia (Interactive Histogram + Slider) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <DashboardSurfaceCard
                title="Jenjang Pendidikan"
                description={
                  pendidikanInsight ?? "Distribusi pendidikan terakhir anggota"
                }
                className="h-full"
              >
                {isLoading ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-4/5 rounded-xl" />
                  </div>
                ) : (
                  <InteractiveBarList
                    ariaLabel="Sebaran jenjang pendidikan anggota"
                    items={pendidikanEntries}
                    maxVisible={8}
                    emptyText="Belum ada data jenjang pendidikan anggota."
                    onToggle={(key) =>
                      onChangeFilters({
                        ...filters,
                        pendidikanUuid: toggleListValue(
                          filters.pendidikanUuid,
                          key,
                        ),
                      })
                    }
                  />
                )}
              </DashboardSurfaceCard>
            </div>

            <div className="lg:col-span-6">
              <DashboardSurfaceCard
                title="Sebaran Usia"
                description={usiaInsight ?? "Berdasarkan tanggal lahir anggota"}
                className="h-full"
              >
                {isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-36 w-full rounded-xl" />
                    <Skeleton className="h-16 w-full rounded-xl" />
                  </div>
                ) : (
                  <InteractiveAgeHistogram
                    buckets={usiaBuckets}
                    usiaMin={filters.usiaMin}
                    usiaMax={filters.usiaMax}
                    usiaBelumDiisi={filters.usiaBelumDiisi}
                    onChangeAge={(ageNext) =>
                      onChangeFilters({ ...filters, ...ageNext })
                    }
                  />
                )}
              </DashboardSurfaceCard>
            </div>
          </div>

          {/* Row 2: Bidang Profesi + Sebaran Wilayah Segmen (Asymmetric 7/5 atau 12) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div
              className={
                wilayahEntries.length > 0 || isLoading
                  ? "lg:col-span-7"
                  : "lg:col-span-12"
              }
            >
              <DashboardSurfaceCard
                title="Bidang Profesi"
                description={
                  profesiInsight ?? "Klaster keahlian berdasarkan pekerjaan"
                }
                action={
                  canAccessBidangProfesi ? (
                    <Link
                      href="/dashboard/bidang-profesi"
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-dashboard-surface px-2.5 py-1 text-xs font-medium text-foreground/85 transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-muted/80"
                    >
                      <span>Kelola</span>
                      <ArrowUpRight
                        className="size-3.5"
                        aria-hidden="true"
                      />
                    </Link>
                  ) : undefined
                }
                className="h-full"
              >
                {isLoading ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-full rounded-xl" />
                  </div>
                ) : (
                  <InteractiveBarList
                    ariaLabel="Sebaran bidang profesi anggota"
                    items={profesiEntries}
                    maxVisible={6}
                    emptyText="Belum ada data bidang profesi pada segmen ini."
                    onToggle={(key) =>
                      onChangeFilters({
                        ...filters,
                        bidangProfesiUuid: toggleListValue(
                          filters.bidangProfesiUuid,
                          key,
                        ),
                      })
                    }
                  />
                )}
              </DashboardSurfaceCard>
            </div>

            {wilayahEntries.length > 0 || isLoading ? (
              <div className="lg:col-span-5">
                <DashboardSurfaceCard
                  title={
                    demografiData?.tingkat === "DPD"
                      ? "Sebaran Cabang DPC"
                      : "Sebaran Cabang DPD"
                  }
                  description={wilayahInsight ?? "Persebaran cabang segmen"}
                  className="h-full"
                >
                  {isLoading ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-10 w-full rounded-xl" />
                      <Skeleton className="h-10 w-full rounded-xl" />
                      <Skeleton className="h-10 w-full rounded-xl" />
                    </div>
                  ) : (
                    <InteractiveBarList
                      ariaLabel="Sebaran cabang anggota pada segmen aktif"
                      items={wilayahEntries}
                      maxVisible={6}
                      emptyText="Belum ada anggota terpetakan pada cabang."
                      onToggle={(kode) => {
                        if (demografiData?.tingkat === "DPD") {
                          onChangeFilters({
                            ...filters,
                            kodeKabupaten: toggleListValue(
                              filters.kodeKabupaten,
                              kode,
                            ),
                          });
                        } else {
                          onChangeFilters({
                            ...filters,
                            kodeProvinsi: toggleListValue(
                              filters.kodeProvinsi,
                              kode,
                            ),
                          });
                        }
                      }}
                    />
                  )}
                </DashboardSurfaceCard>
              </div>
            ) : null}
          </div>

          {/* Row 3: 3 Segmented Distribution Strips (Status KTA, Sumber Pendaftaran, Keanggotaan) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <DashboardSurfaceCard title="Status KTA" className="h-full">
              {isLoading ? (
                <Skeleton className="h-28 w-full rounded-xl" />
              ) : (
                <SegmentedDistributionBar
                  ariaLabel="Komposisi status KTA digital"
                  items={ktaSegments}
                  emptyText="Belum ada data status KTA."
                  onSelect={(entry) =>
                    onChangeFilters({
                      ...filters,
                      statusKta: toggleListValue(filters.statusKta, entry.key),
                    })
                  }
                />
              )}
            </DashboardSurfaceCard>

            <DashboardSurfaceCard title="Sumber Pendaftaran" className="h-full">
              {isLoading ? (
                <Skeleton className="h-28 w-full rounded-xl" />
              ) : (
                <SegmentedDistributionBar
                  ariaLabel="Sebaran sumber pendaftaran anggota"
                  items={sumberSegments}
                  emptyText="Belum ada data sumber pendaftaran."
                  onSelect={(entry) =>
                    onChangeFilters({
                      ...filters,
                      sumberPendaftaran: toggleListValue(
                        filters.sumberPendaftaran,
                        entry.key,
                      ),
                    })
                  }
                />
              )}
            </DashboardSurfaceCard>

            <DashboardSurfaceCard title="Status Keanggotaan" className="h-full">
              {isLoading ? (
                <Skeleton className="h-28 w-full rounded-xl" />
              ) : (
                <SegmentedDistributionBar
                  ariaLabel="Sebaran status keanggotaan"
                  items={keanggotaanSegments}
                  emptyText="Belum ada data status keanggotaan."
                  onSelect={(entry) =>
                    onChangeFilters({
                      ...filters,
                      statusKeanggotaan: toggleListValue(
                        filters.statusKeanggotaan,
                        entry.key,
                      ),
                    })
                  }
                />
              )}
            </DashboardSurfaceCard>
          </div>
        </>
      ) : null}
    </div>
  );
}
