"use client";

import Image from "next/image";
import Link from "next/link";
import { Archive, Edit2, EyeOff, Globe, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DashboardDetailSheet,
  DetailField,
  DetailSection,
  StatusDotPill,
  drawerDestructiveButtonClass,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-sheet";
import { getSafeImageSrc } from "@/features/galeri/types";
import type { ProgramKerja } from "@/types/cms";
import {
  STATUS_PROGRAM_META,
  STATUS_PUBLIKASI_META,
  formatProgramDateRange,
  getToggleActionLabel,
  hasHtmlContent,
} from "./program-kerja.constants";

interface ProgramKerjaDetailDrawerProps {
  item: ProgramKerja | null;
  canWrite: boolean;
  isToggling?: boolean;
  onClose: () => void;
  onToggleStatus: (item: ProgramKerja) => void;
  onArchive: (item: ProgramKerja) => void;
  onDelete: (item: ProgramKerja) => void;
}

export function ProgramKerjaDetailDrawer({
  item,
  canWrite,
  isToggling = false,
  onClose,
  onToggleStatus,
  onArchive,
  onDelete,
}: ProgramKerjaDetailDrawerProps) {
  const pubMeta = item
    ? (STATUS_PUBLIKASI_META[item.statusPublikasi] ??
      STATUS_PUBLIKASI_META.DRAFT)
    : null;
  const progMeta = item
    ? (STATUS_PROGRAM_META[item.statusProgram] ?? STATUS_PROGRAM_META.AKTIF)
    : null;
  const thumb = item?.thumbnail ? getSafeImageSrc(item.thumbnail, "") : "";
  const safeProgress = item ? Math.max(0, Math.min(100, item.progres ?? 0)) : 0;
  const agendaCount = item?._count?.agendaList ?? 0;

  return (
    <DashboardDetailSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      title={item?.namaProgram || "Detail Program Kerja"}
      description={
        item
          ? `${item.tahun} · ${item.cabang?.namaCabang || "Pusat (DPP)"}`
          : "Informasi dan progres pelaksanaan program kerja."
      }
      headerExtra={
        item && pubMeta && progMeta ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusDotPill label={pubMeta.label} tone={pubMeta.tone} />
            <StatusDotPill label={progMeta.label} tone={progMeta.tone} />
            <span className="inline-flex items-center rounded-full bg-dashboard-surface px-2.5 py-1 font-mono text-xs tabular-nums text-muted-foreground dark:bg-muted/70">
              {agendaCount} agenda tertaut
            </span>
          </div>
        ) : undefined
      }
      footer={
        item && canWrite ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onClose();
                onDelete(item);
              }}
              className={drawerDestructiveButtonClass}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              <span>Hapus</span>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={isToggling}
                onClick={() => onToggleStatus(item)}
                className={drawerGhostButtonClass}
              >
                {isToggling ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : item.statusPublikasi === "PUBLISHED" ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Globe className="size-4" aria-hidden="true" />
                )}
                <span>{getToggleActionLabel(item.statusPublikasi)}</span>
              </Button>

              {item.statusPublikasi !== "ARCHIVED" ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    onClose();
                    onArchive(item);
                  }}
                  className={drawerGhostButtonClass}
                >
                  <Archive className="size-4" aria-hidden="true" />
                  <span>Arsipkan</span>
                </Button>
              ) : null}

              <Button
                type="button"
                className={drawerPrimaryButtonClass}
                nativeButton={false}
                render={
                  <Link href={`/dashboard/program-kerja/${item.uuid}/edit`} />
                }
              >
                <Edit2 className="size-4" aria-hidden="true" />
                <span>Sunting Program</span>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {item ? (
        <div className="space-y-6">
          {thumb ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-black/[0.04] bg-dashboard-surface dark:border-transparent">
              <Image
                src={thumb}
                alt={item.namaProgram}
                fill
                sizes="(max-width: 640px) 100vw, 680px"
                unoptimized
                className="object-cover"
              />
            </div>
          ) : null}

          {/* Progres Strip */}
          <div className="space-y-2.5 rounded-2xl bg-dashboard-surface/75 p-4 dark:bg-muted/35 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-foreground">
                Progres Pelaksanaan
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                {safeProgress}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-card dark:bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${safeProgress}%` }}
              />
            </div>
          </div>

          {/* Informasi Program */}
          <DetailSection title="Informasi Program">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField label="Tahun" value={String(item.tahun)} mono />
              <DetailField
                label="Rentang Tanggal"
                value={formatProgramDateRange(
                  item.tanggalMulai,
                  item.tanggalSelesai,
                )}
              />
              <DetailField
                label="Bidang Kepengurusan"
                value={item.bidangRef?.namaBidang || item.bidang || "Umum"}
              />
              <DetailField
                label="Periode Kepengurusan"
                value={item.periode?.namaPeriode || "-"}
              />
              <DetailField
                label="Wilayah / Cabang"
                value={item.cabang?.namaCabang || "Pusat / Nasional (DPP)"}
              />
              <DetailField
                label="Urutan Tampil"
                value={item.urutan !== null ? `#${item.urutan}` : "Otomatis"}
                mono
              />
              <DetailField
                label="Slug Publik"
                value={item.slug ? `/program-kerja/${item.slug}` : "-"}
                mono
              />
              <DetailField
                label="Terakhir Diperbarui"
                value={
                  item.update_at
                    ? new Date(item.update_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "-"
                }
              />
            </dl>
          </DetailSection>

          {/* Narasi Program */}
          {hasHtmlContent(item.deskripsi) ? (
            <DetailSection title="Deskripsi Program">
              <div
                className="prose prose-sm max-w-none text-foreground/90 dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: item.deskripsi || "" }}
              />
            </DetailSection>
          ) : null}

          {hasHtmlContent(item.tujuan) ? (
            <DetailSection title="Tujuan">
              <div
                className="prose prose-sm max-w-none text-foreground/90 dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: item.tujuan || "" }}
              />
            </DetailSection>
          ) : null}

          {hasHtmlContent(item.sasaran) ? (
            <DetailSection title="Sasaran">
              <div
                className="prose prose-sm max-w-none text-foreground/90 dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: item.sasaran || "" }}
              />
            </DetailSection>
          ) : null}
        </div>
      ) : null}
    </DashboardDetailSheet>
  );
}
