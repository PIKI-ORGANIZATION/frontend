"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  Edit2,
  ExternalLink,
  EyeOff,
  Globe,
  Loader2,
  MapPin,
  Trash2,
  Video,
} from "lucide-react";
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
import type { Agenda } from "@/types/cms";
import {
  JENIS_KEGIATAN_META,
  STATUS_PUBLIKASI_META,
  formatAgendaFullDateTime,
  getToggleAgendaLabel,
  hasHtmlContent,
  resolveAgendaEffectiveStatus,
} from "./agenda.constants";

interface AgendaDetailDrawerProps {
  item: Agenda | null;
  canWrite: boolean;
  isBusy?: boolean;
  onClose: () => void;
  onToggleStatus: (item: Agenda) => void;
  onArchive: (item: Agenda) => void;
  onDelete: (item: Agenda) => void;
}

export function AgendaDetailDrawer({
  item,
  canWrite,
  isBusy = false,
  onClose,
  onToggleStatus,
  onArchive,
  onDelete,
}: AgendaDetailDrawerProps) {
  const pubMeta = item
    ? (STATUS_PUBLIKASI_META[item.statusPublikasi] ??
      STATUS_PUBLIKASI_META.DRAFT)
    : null;
  const effStatus = item ? resolveAgendaEffectiveStatus(item) : null;
  const jenisMeta = item
    ? (JENIS_KEGIATAN_META[item.jenisKegiatan] ?? JENIS_KEGIATAN_META.OFFLINE)
    : null;
  const thumb = item?.thumbnail ? getSafeImageSrc(item.thumbnail, "") : "";

  const hasExternalLinks = Boolean(
    item && (item.linkPendaftaran || item.linkMeeting || item.linkLokasi),
  );

  return (
    <DashboardDetailSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      title={item?.namaAgenda || "Detail Agenda Kegiatan"}
      description={
        item && jenisMeta
          ? `${jenisMeta.shortLabel} · ${item.cabang?.namaCabang || "Pusat (DPP)"}`
          : "Informasi jadwal, format, dan tautan agenda kegiatan."
      }
      headerExtra={
        item && pubMeta && effStatus ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusDotPill label={pubMeta.label} tone={pubMeta.tone} />
            <StatusDotPill label={effStatus.label} tone={effStatus.tone} />
            {item.isUnggulan ? (
              <StatusDotPill label="Unggulan" tone="warning" />
            ) : null}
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
                disabled={isBusy}
                onClick={() => onToggleStatus(item)}
                className={drawerGhostButtonClass}
              >
                {isBusy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : item.statusPublikasi === "PUBLISHED" ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Globe className="size-4" aria-hidden="true" />
                )}
                <span>{getToggleAgendaLabel(item.statusPublikasi)}</span>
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
                render={<Link href={`/dashboard/agenda/${item.uuid}/edit`} />}
              >
                <Edit2 className="size-4" aria-hidden="true" />
                <span>Sunting Agenda</span>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {item && jenisMeta ? (
        <div className="space-y-6">
          {thumb ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-black/[0.04] bg-dashboard-surface dark:border-transparent">
              <Image
                src={thumb}
                alt={item.namaAgenda}
                fill
                sizes="(max-width: 640px) 100vw, 680px"
                unoptimized
                className="object-cover"
              />
            </div>
          ) : null}

          {hasExternalLinks ? (
            <div className="flex flex-wrap items-center gap-2">
              {item.linkPendaftaran ? (
                <a
                  href={item.linkPendaftaran}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 sm:min-h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  <span>Buka Pendaftaran</span>
                </a>
              ) : null}

              {item.linkMeeting ? (
                <a
                  href={item.linkMeeting}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 sm:min-h-9 items-center gap-1.5 rounded-xl bg-dashboard-surface px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-dashboard-surface"
                >
                  <Video className="size-3.5" aria-hidden="true" />
                  <span>Buka Tautan Meeting</span>
                </a>
              ) : null}

              {item.linkLokasi ? (
                <a
                  href={item.linkLokasi}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 sm:min-h-9 items-center gap-1.5 rounded-xl bg-dashboard-surface px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-dashboard-surface"
                >
                  <MapPin className="size-3.5" aria-hidden="true" />
                  <span>Buka Google Maps</span>
                </a>
              ) : null}
            </div>
          ) : null}

          <DetailSection title="Informasi Kegiatan">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField
                label="Waktu Mulai"
                value={formatAgendaFullDateTime(item.tanggalMulai)}
              />
              <DetailField
                label="Waktu Selesai"
                value={formatAgendaFullDateTime(item.tanggalSelesai)}
              />
              <DetailField label="Format Kegiatan" value={jenisMeta.label} />
              <DetailField
                label="Penyelenggara"
                value={item.penyelenggara || "-"}
              />
              <DetailField label="Lokasi" value={item.lokasi || "-"} />
              <DetailField
                label="Program Kerja Induk"
                value={
                  item.program
                    ? `${item.program.namaProgram} (${item.program.tahun})`
                    : "-"
                }
              />
              <DetailField
                label="Wilayah / Cabang"
                value={item.cabang?.namaCabang || "Pusat / Nasional (DPP)"}
              />
              <DetailField
                label="Slug Publik"
                value={item.slug ? `/agenda/${item.slug}` : "-"}
                mono
              />
            </dl>
          </DetailSection>

          {hasHtmlContent(item.deskripsi) ? (
            <DetailSection title="Deskripsi Kegiatan">
              <div
                className="prose prose-sm max-w-none text-foreground/90 dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: item.deskripsi || "" }}
              />
            </DetailSection>
          ) : null}
        </div>
      ) : null}
    </DashboardDetailSheet>
  );
}
