"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import {
  DashboardMetricCard,
  DashboardMetricCardSkeleton,
} from "@/components/dashboard/ui/dashboard-primitives";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import type { SatuDataAdminResponse } from "@/types/cms";
import { countMatchingLabels } from "./satu-data.constants";

interface OverviewStatsCardsProps {
  satuData?: SatuDataAdminResponse;
  pendingFallback?: number;
  isLoading?: boolean;
}

export function OverviewStatsCards({
  satuData,
  pendingFallback = 0,
  isLoading = false,
}: OverviewStatsCardsProps) {
  const { user } = useCurrentUser();

  const canAccessAnggota = canAccessDashboardPath("/dashboard/anggota", user);
  const canAccessVerifikasi = canAccessDashboardPath(
    "/dashboard/verifikasi",
    user,
  );
  const canAccessProgram = canAccessDashboardPath(
    "/dashboard/program-kerja",
    user,
  );
  const canAccessAgenda = canAccessDashboardPath("/dashboard/agenda", user);
  const canAccessWilayah = canAccessDashboardPath("/dashboard/wilayah", user);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <DashboardMetricCardSkeleton count={4} />
        <Skeleton className="h-12 w-full rounded-2xl" />
      </div>
    );
  }

  const ringkasan = satuData?.ringkasan;
  const totalAnggota = ringkasan?.totalAnggota ?? 0;
  const anggotaTerverifikasi = ringkasan?.anggotaTerverifikasi ?? 0;
  const totalRegistrasi = ringkasan?.totalRegistrasi ?? 0;
  const totalProgram = ringkasan?.totalProgram ?? 0;
  const totalAgenda = ringkasan?.totalAgenda ?? 0;
  const agendaMendatang = ringkasan?.agendaMendatang ?? 0;

  const verifiedRatio =
    totalAnggota > 0
      ? Math.round((anggotaTerverifikasi / totalAnggota) * 100)
      : 0;

  const pendingRegistrasi = satuData
    ? countMatchingLabels(satuData.registrasi.perStatusVerifikasi, (label) =>
        label.includes("PENDING"),
      )
    : pendingFallback;

  const programAktif = countMatchingLabels(
    satuData?.program.perStatusProgram,
    (label) => label === "AKTIF",
  );
  const programPublished = countMatchingLabels(
    satuData?.program.perStatusPublikasi,
    (label) => label === "PUBLISHED",
  );

  const wilayah = satuData?.wilayah ?? null;
  const wilayahMappedRatio =
    wilayah && wilayah.totalAnggota > 0
      ? Math.round((wilayah.mappedAnggota / wilayah.totalAnggota) * 100)
      : 0;

  return (
    <section
      aria-label="Ringkasan statistik utama Satu Data PIKI"
      className="space-y-3.5"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardMetricCard
          label="Total Anggota"
          value={totalAnggota.toLocaleString("id-ID")}
          badgeText={`${verifiedRatio}% terverifikasi`}
          badgeTone={verifiedRatio > 0 ? "positive" : "neutral"}
          helper={`${anggotaTerverifikasi.toLocaleString("id-ID")} disetujui DPC & DPP`}
          href={canAccessAnggota ? "/dashboard/anggota" : undefined}
          hrefLabel={`Lihat seluruh ${totalAnggota} anggota terdaftar`}
        />

        <DashboardMetricCard
          label="Antrean Verifikasi"
          value={pendingRegistrasi.toLocaleString("id-ID")}
          badgeText={pendingRegistrasi > 0 ? "Perlu ditinjau" : "Tuntas"}
          badgeTone={pendingRegistrasi > 0 ? "warning" : "positive"}
          helper={`Dari ${totalRegistrasi.toLocaleString("id-ID")} total pendaftaran masuk`}
          href={canAccessVerifikasi ? "/dashboard/verifikasi" : undefined}
          hrefLabel={`Buka ${pendingRegistrasi} antrean verifikasi pendaftaran`}
        />

        <DashboardMetricCard
          label="Program Kerja"
          value={totalProgram.toLocaleString("id-ID")}
          badgeText={`${programAktif.toLocaleString("id-ID")} aktif`}
          badgeTone={programAktif > 0 ? "positive" : "neutral"}
          helper={`${programPublished.toLocaleString("id-ID")} program tayang di publik`}
          href={canAccessProgram ? "/dashboard/program-kerja" : undefined}
          hrefLabel={`Kelola ${totalProgram} program kerja`}
        />

        <DashboardMetricCard
          label="Agenda Mendatang"
          value={agendaMendatang.toLocaleString("id-ID")}
          badgeText={`Total ${totalAgenda.toLocaleString("id-ID")}`}
          badgeTone="neutral"
          helper="Jadwal kegiatan yang akan datang"
          href={canAccessAgenda ? "/dashboard/agenda" : undefined}
          hrefLabel={`Lihat ${agendaMendatang} agenda mendatang`}
        />
      </div>

      {/* Ringkasan Jaringan Wilayah Nasional (khusus DPP saat data.wilayah tersedia) */}
      {wilayah ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.04] bg-card px-5 py-3.5 text-[13px] dark:border-transparent">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-2 font-medium text-foreground">
              <MapPin
                className="size-4 text-primary"
                aria-hidden="true"
              />
              <span>Jaringan Wilayah Nasional</span>
            </span>

            <span className="text-muted-foreground">
              DPD Aktif:{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {wilayah.totalDpdAktif.toLocaleString("id-ID")}/
                {wilayah.totalProvinsi.toLocaleString("id-ID")}
              </strong>{" "}
              provinsi
            </span>

            <span className="text-muted-foreground">
              DPC Aktif:{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {wilayah.totalDpcAktif.toLocaleString("id-ID")}
              </strong>{" "}
              kab/kota
            </span>

            <span className="text-muted-foreground">
              Terpetakan wilayah:{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {wilayah.mappedAnggota.toLocaleString("id-ID")} (
                {wilayahMappedRatio}%)
              </strong>
            </span>
          </div>

          {canAccessWilayah ? (
            <Link
              href="/dashboard/wilayah"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:underline"
            >
              <span>Kelola Wilayah</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
