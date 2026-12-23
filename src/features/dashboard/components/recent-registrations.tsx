"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";
import { useGetDaftarAnggota } from "@/hooks/api/useAnggota";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath, hasAnyPermission } from "@/lib/rbac";

export function RecentRegistrations() {
  const { user, isReady } = useCurrentUser();
  const canReadAnggota = hasAnyPermission(user, [
    "ANGGOTA_READ",
    "SENIOR_READ",
    "MANAGE_ALL_CABANG",
  ]);
  const canAccessVerifikasi = canAccessDashboardPath(
    "/dashboard/verifikasi",
    user,
  );
  const canAccessAnggota = canAccessDashboardPath("/dashboard/anggota", user);

  const { data, isLoading } = useGetDaftarAnggota(
    {
      pageSize: 5,
    },
    { enabled: isReady && canReadAnggota },
  );

  const anggotaList = data?.data || [];

  return (
    <DashboardSurfaceCard
      title="Pendaftar & Anggota Terbaru"
      description="5 pengajuan KTA yang paling baru masuk."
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
      footer={
        canAccessAnggota ? (
          <Link
            href="/dashboard/anggota"
            className="flex h-10 w-full items-center justify-between rounded-xl bg-dashboard-surface px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-muted/80 dark:bg-muted/60 dark:hover:bg-muted"
          >
            <span>Buka seluruh database anggota</span>
            <ArrowRight
              className="h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        ) : undefined
      }
      className="h-full"
    >
      {isLoading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : anggotaList.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-muted-foreground">
          Belum ada data pendaftar terbaru yang tercatat.
        </div>
      ) : (
        <ul className="divide-y divide-border/50">
          {anggotaList.map((item) => {
            const initials = item.namaLengkap
              ? item.namaLengkap
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()
              : "PI";

            const isActive = item.statusKta === "ACTIVE";

            return (
              <li
                key={item.uuid}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarFallback className="bg-dashboard-surface text-xs font-semibold text-foreground/80 dark:bg-muted">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-foreground truncate">
                      {item.namaLengkap}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {item.cabang?.namaCabang ||
                        item.provinsi ||
                        "DPP Nasional"}
                    </p>
                  </div>
                </div>

                <span
                  className={
                    isActive
                      ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-400"
                      : "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-medium text-amber-700 dark:text-amber-400"
                  }
                >
                  <span
                    aria-hidden="true"
                    className={
                      isActive
                        ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
                        : "h-1.5 w-1.5 rounded-full bg-amber-500"
                    }
                  />
                  {isActive ? "KTA Aktif" : "Menunggu"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardSurfaceCard>
  );
}
