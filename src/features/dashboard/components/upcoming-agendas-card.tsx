"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import type { AgendaMendatangItem } from "@/types/cms";
import {
  JENIS_KEGIATAN_LABEL,
  STATUS_PUBLIKASI_META,
  formatAgendaDateBadge,
} from "./satu-data.constants";

interface UpcomingAgendasCardProps {
  items: AgendaMendatangItem[];
  isLoading?: boolean;
}

export function UpcomingAgendasCard({
  items,
  isLoading = false,
}: UpcomingAgendasCardProps) {
  const { user } = useCurrentUser();
  const canAccessAgenda = canAccessDashboardPath("/dashboard/agenda", user);

  return (
    <DashboardSurfaceCard
      title="Agenda Terdekat"
      description="5 jadwal kegiatan mendatang sesuai cakupan wilayah."
      footer={
        canAccessAgenda ? (
          <Link
            href="/dashboard/agenda"
            className="flex h-10 w-full items-center justify-between rounded-xl bg-dashboard-surface px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-muted/80 dark:bg-muted/60 dark:hover:bg-muted"
          >
            <span>Kelola seluruh agenda kegiatan</span>
            <ArrowRight
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        ) : undefined
      }
      className="h-full"
    >
      {isLoading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 py-1">
              <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 py-8 text-center dark:bg-muted/30">
          <Calendar
            className="mb-2 size-5 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-[13.5px] font-medium text-foreground">
            Belum ada agenda mendatang
          </p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Jadwal kegiatan yang akan datang akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/50">
          {items.map((item) => {
            const { day, month, time } = formatAgendaDateBadge(
              item.tanggalMulai,
            );
            const pubMeta =
              STATUS_PUBLIKASI_META[item.statusPublikasi] ??
              STATUS_PUBLIKASI_META.DRAFT;
            const jenisLabel =
              JENIS_KEGIATAN_LABEL[item.jenisKegiatan] ?? item.jenisKegiatan;
            const subtitle =
              item.lokasi?.trim() || item.cabang?.namaCabang || "Pusat (DPP)";

            const content = (
              <div className="flex items-start gap-3.5">
                <div
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-dashboard-surface text-center dark:bg-muted/70"
                >
                  <span className="font-mono text-[15px] font-semibold leading-none tabular-nums text-foreground">
                    {day}
                  </span>
                  <span className="mt-1 text-[10px] font-semibold tracking-wider text-muted-foreground">
                    {month}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-[13.5px] font-medium text-foreground transition-colors group-hover:text-primary">
                      {item.namaAgenda}
                    </p>
                    <StatusDotPill label={pubMeta.label} tone={pubMeta.tone} />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="size-3" aria-hidden="true" />
                      <span>{time}</span>
                    </span>
                    <span className="rounded-md bg-dashboard-surface px-1.5 py-0.5 text-[11px] font-medium text-foreground/80 dark:bg-muted">
                      {jenisLabel}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-1 truncate">
                      <MapPin className="size-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{subtitle}</span>
                    </span>
                  </div>
                </div>
              </div>
            );

            return (
              <li key={item.uuid} className="py-3 first:pt-0 last:pb-0">
                {canAccessAgenda ? (
                  <Link
                    href={`/dashboard/agenda/${item.uuid}/edit`}
                    className="group block rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {content}
                  </Link>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
      )}
    </DashboardSurfaceCard>
  );
}
