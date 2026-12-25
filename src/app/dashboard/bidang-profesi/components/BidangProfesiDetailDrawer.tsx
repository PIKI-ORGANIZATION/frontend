"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  Briefcase,
  Edit2,
  EyeOff,
  Globe,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  DashboardDetailSheet,
  DetailField,
  DetailSection,
  StatusDotPill,
} from "@/components/dashboard/ui/dashboard-sheet";
import { getSafeImageSrc } from "@/features/galeri/types";
import type { BidangProfesi } from "@/types/cms";
import {
  BidangProfesiIcon,
  STATUS_PUBLIKASI_META,
  formatIndonesianDate,
  getToggleBidangProfesiLabel,
  hasHtmlContent,
} from "./bidang-profesi.constants";

interface BidangProfesiDetailDrawerProps {
  item: BidangProfesi | null;
  canManage: boolean;
  isBusy?: boolean;
  onClose: () => void;
  onToggleStatus: (item: BidangProfesi) => void;
  onArchive: (item: BidangProfesi) => void;
  onDelete: (item: BidangProfesi) => void;
}

export function BidangProfesiDetailDrawer({
  item,
  canManage,
  isBusy = false,
  onClose,
  onToggleStatus,
  onArchive,
  onDelete,
}: BidangProfesiDetailDrawerProps) {
  const pubMeta = item
    ? (STATUS_PUBLIKASI_META[item.statusPublikasi] ??
      STATUS_PUBLIKASI_META.DRAFT)
    : null;
  const banner = item?.gambar ? getSafeImageSrc(item.gambar, "") : "";

  return (
    <DashboardDetailSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      title={item?.nama || "Detail Bidang Profesi"}
      description={
        item
          ? `Bidang profesi nasional · ${item.pekerjaanList.length} master pekerjaan terpetakan`
          : "Informasi bidang profesi dan daftar master pekerjaan."
      }
      headerExtra={
        item && pubMeta ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusDotPill label={pubMeta.label} tone={pubMeta.tone} />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-2.5 py-0.5 text-xs font-medium text-foreground">
              <BidangProfesiIcon
                ikon={item.ikon}
                alt={item.nama}
                className="size-3.5 text-primary"
              />
              <span className="font-mono tabular-nums">
                {item.jumlahAnggota.toLocaleString("id-ID")} anggota
                terverifikasi
              </span>
            </span>
          </div>
        ) : undefined
      }
      footer={
        item && canManage ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isBusy}
                onClick={() => onDelete(item)}
                className="h-9 rounded-full px-3.5 text-[13px] text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
              >
                <Trash2 className="size-4" />
                <span>Hapus</span>
              </Button>
              {item.statusPublikasi !== "ARCHIVED" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isBusy}
                  onClick={() => onArchive(item)}
                  className={dashboardGhostButtonClass}
                >
                  <Archive className="size-4" />
                  <span>Arsipkan</span>
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => onToggleStatus(item)}
                className="h-9 rounded-full px-4 text-[13px] cursor-pointer"
              >
                {isBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : item.statusPublikasi === "PUBLISHED" ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Globe className="size-4" />
                )}
                <span>{getToggleBidangProfesiLabel(item.statusPublikasi)}</span>
              </Button>
              <Button
                size="sm"
                className={dashboardPrimaryButtonClass}
                nativeButton={false}
                render={
                  <Link href={`/dashboard/bidang-profesi/${item.uuid}/edit`} />
                }
              >
                <Edit2 className="size-4" />
                <span>Ubah Bidang</span>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {item ? (
        <div className="space-y-6">
          {/* Banner */}
          {banner ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-muted">
              <Image
                src={banner}
                alt={item.nama}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover"
              />
            </div>
          ) : null}

          {/* Informasi Dasar */}
          <DetailSection title="Informasi Bidang Profesi">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField
                label="Slug Publik"
                value={item.slug ? `/bidang-profesi/${item.slug}` : "—"}
                mono
              />
              <DetailField
                label="Urutan Tampil"
                value={
                  item.urutan !== null && item.urutan !== undefined
                    ? `#${item.urutan}`
                    : "Otomatis (alfabetis)"
                }
                mono
              />
              <DetailField
                label="Ikon"
                value={
                  <span className="inline-flex items-center gap-2">
                    <BidangProfesiIcon
                      ikon={item.ikon}
                      alt={item.nama}
                      className="size-4 text-primary"
                    />
                    <span className="font-mono text-xs text-muted-foreground">
                      {item.ikon || "Default (Briefcase)"}
                    </span>
                  </span>
                }
              />
              <DetailField
                label="Total Anggota Terverifikasi"
                value={`${item.jumlahAnggota.toLocaleString("id-ID")} anggota`}
                mono
              />
              <DetailField
                label="Tanggal Terbit"
                value={formatIndonesianDate(item.published_at)}
              />
              <DetailField
                label="Terakhir Diperbarui"
                value={formatIndonesianDate(item.update_at || item.insert_at)}
              />
            </dl>
          </DetailSection>

          {/* Pemetaan Master Pekerjaan */}
          <DetailSection
            title={`Master Pekerjaan Terpetakan (${item.pekerjaanList.length})`}
          >
            {item.pekerjaanList.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-muted/35 px-4 py-3.5 text-xs text-muted-foreground">
                <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Belum ada master pekerjaan yang dipetakan ke bidang profesi
                  ini.
                </span>
              </div>
            ) : (
              <div className="divide-y divide-black/[0.04] rounded-xl border border-black/[0.05] bg-background dark:divide-border/50 dark:border-transparent">
                {item.pekerjaanList.map((pek) => (
                  <div
                    key={pek.uuid}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13.5px]"
                  >
                    <span className="truncate font-medium text-foreground">
                      {pek.nama}
                    </span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                      {pek.jumlahAnggota.toLocaleString("id-ID")} anggota
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DetailSection>

          {/* Deskripsi */}
          {hasHtmlContent(item.deskripsi) ? (
            <DetailSection title="Deskripsi Bidang Profesi">
              <div
                className="prose prose-sm max-w-none text-foreground dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: item.deskripsi ?? "" }}
              />
            </DetailSection>
          ) : null}
        </div>
      ) : null}
    </DashboardDetailSheet>
  );
}
