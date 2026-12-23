"use client";

import React from "react";
import {
  DashboardMetricCard,
  DashboardMetricCardSkeleton,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";

interface OverviewStatsCardsProps {
  totalAnggota?: number;
  totalKtaAktif?: number;
  pendingVerifikasi?: number;
  totalCabang?: number;
  isLoading?: boolean;
}

export function OverviewStatsCards({
  totalAnggota = 0,
  totalKtaAktif = 0,
  pendingVerifikasi = 0,
  totalCabang = 34,
  isLoading = false,
}: OverviewStatsCardsProps) {
  const { user } = useCurrentUser();

  const canAccessAnggota = canAccessDashboardPath("/dashboard/anggota", user);
  const canAccessVerifikasi = canAccessDashboardPath(
    "/dashboard/verifikasi",
    user,
  );
  const canAccessWilayah = canAccessDashboardPath("/dashboard/wilayah", user);

  if (isLoading) {
    return <DashboardMetricCardSkeleton count={4} />;
  }

  const activeRatio =
    totalAnggota > 0 ? Math.round((totalKtaAktif / totalAnggota) * 100) : 0;

  return (
    <section
      aria-label="Ringkasan statistik keanggotaan"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <DashboardMetricCard
        label="Total Anggota Terdaftar"
        value={totalAnggota.toLocaleString("id-ID")}
        helper="Seluruh anggota dalam cakupan aktif"
        href={canAccessAnggota ? "/dashboard/anggota" : undefined}
        hrefLabel={`Lihat seluruh ${totalAnggota} anggota terdaftar`}
      />

      <DashboardMetricCard
        label="KTA Digital Aktif"
        value={totalKtaAktif.toLocaleString("id-ID")}
        badgeText={`${activeRatio}%`}
        badgeTone={activeRatio > 0 ? "positive" : "neutral"}
        helper="Dari total anggota terdaftar"
        href={canAccessAnggota ? "/dashboard/anggota" : undefined}
        hrefLabel={`Lihat ${totalKtaAktif} anggota KTA aktif`}
      />

      <DashboardMetricCard
        label="Antrean Verifikasi"
        value={pendingVerifikasi.toLocaleString("id-ID")}
        badgeText={pendingVerifikasi > 0 ? "Perlu ditinjau" : "Tuntas"}
        badgeTone={pendingVerifikasi > 0 ? "warning" : "positive"}
        helper={
          pendingVerifikasi > 0 ? "Menunggu persetujuan" : "Tidak ada tertunda"
        }
        href={canAccessVerifikasi ? "/dashboard/verifikasi" : undefined}
        hrefLabel={`Buka ${pendingVerifikasi} antrean verifikasi`}
      />

      <DashboardMetricCard
        label="Jaringan DPD & DPC"
        value={totalCabang.toLocaleString("id-ID")}
        helper="Wilayah kepengurusan terdaftar"
        href={canAccessWilayah ? "/dashboard/wilayah" : undefined}
        hrefLabel={`Kelola ${totalCabang} jaringan DPD dan DPC`}
      />
    </section>
  );
}
