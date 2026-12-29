"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  Star,
  Trash2,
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
import {
  GaleriItem,
  formatTanggalIndo,
  getSafeImageSrc,
} from "@/features/galeri/types";
import { cn } from "@/lib/utils";

interface GaleriDetailDrawerProps {
  item: GaleriItem | null;
  allItems?: GaleriItem[];
  canManage?: boolean;
  canManageItem?: (item: GaleriItem) => boolean;
  onClose: () => void;
  onEdit: (item: GaleriItem) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onNavigate?: (item: GaleriItem) => void;
}

const FORMAT_LABEL: Record<GaleriItem["type"], string> = {
  PHOTO: "Foto",
  VIDEO: "Liputan Video",
  INSTAGRAM: "Instagram",
};

export function GaleriDetailDrawer({
  item,
  allItems = [],
  canManage = true,
  canManageItem,
  onClose,
  onEdit,
  onDelete,
  onToggleStatus,
  onToggleFeatured,
  onNavigate,
}: GaleriDetailDrawerProps) {
  const [selectedViewMode, setSelectedViewMode] = useState<{
    itemId: string;
    mode: "embed" | "cover";
  } | null>(null);

  const igViewMode =
    selectedViewMode && selectedViewMode.itemId === item?.id
      ? selectedViewMode.mode
      : "embed";

  const setIgViewMode = (mode: "embed" | "cover") => {
    if (!item) return;
    setSelectedViewMode({ itemId: item.id, mode });
  };

  const igEmbedUrl = useMemo(() => {
    if (!item || item.type !== "INSTAGRAM") return null;
    if (item.embedUrl) return item.embedUrl;
    const targetUrl = item.instagramUrl || item.url || "";
    const match = targetUrl.match(
      /instagram\.com\/(?:[\w.]+\/)?(p|reels?|tv)\/([a-zA-Z0-9_-]+)/i,
    );
    if (!match) return null;
    const postType = match[1].toLowerCase().startsWith("reel") ? "reel" : "p";
    return `https://www.instagram.com/${postType}/${match[2]}/embed`;
  }, [item]);

  const currentIndex = item
    ? allItems.findIndex((m) => m.id === item.id)
    : -1;
  const isVideoFile =
    Boolean(item) &&
    item?.type === "VIDEO" &&
    !item.youtubeVideoId &&
    Boolean(item?.url);
  const isBlobOrData =
    item?.url?.startsWith("data:") ||
    item?.url?.startsWith("blob:") ||
    item?.thumbnailUrl?.startsWith("data:") ||
    item?.thumbnailUrl?.startsWith("blob:");

  const itemCanManage = Boolean(
    item && canManage && (canManageItem ? canManageItem(item) : true),
  );
  const canToggleFeatured =
    Boolean(item) &&
    item?.type === "VIDEO" &&
    item?.status !== "ARCHIVED";

  const statusTone =
    item?.status === "PUBLISHED"
      ? "positive"
      : item?.status === "ARCHIVED"
        ? "neutral"
        : "warning";
  const statusLabel =
    item?.status === "PUBLISHED"
      ? "Tayang Publik"
      : item?.status === "ARCHIVED"
        ? "Diarsipkan"
        : "Draf Internal";

  return (
    <DashboardDetailSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      title={item?.title || "Detail Dokumentasi"}
      description={
        item
          ? `${item.kategoriKegiatan} · ${formatTanggalIndo(item.tanggal, { month: "long" })}`
          : "Pratinjau dan metadata dokumentasi galeri."
      }
      headerExtra={
        item ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusDotPill label={statusLabel} tone={statusTone} />
            <StatusDotPill label={FORMAT_LABEL[item.type]} tone="info" />
            {item.featured ? (
              <StatusDotPill label="Unggulan" tone="warning" />
            ) : null}

            {allItems.length > 1 && currentIndex >= 0 ? (
              <div className="ml-auto inline-flex items-center gap-0.5 rounded-xl bg-dashboard-surface p-0.5 font-mono text-xs tabular-nums text-foreground/70 dark:bg-dashboard-surface">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={() =>
                    currentIndex > 0 && onNavigate?.(allItems[currentIndex - 1])
                  }
                  aria-label="Dokumentasi sebelumnya"
                  className="flex min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <span className="px-1.5">
                  {currentIndex + 1}/{allItems.length}
                </span>
                <button
                  type="button"
                  disabled={currentIndex >= allItems.length - 1}
                  onClick={() =>
                    currentIndex < allItems.length - 1 &&
                    onNavigate?.(allItems[currentIndex + 1])
                  }
                  aria-label="Dokumentasi selanjutnya"
                  className="flex min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ) : undefined
      }
      footer={
        item && itemCanManage ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onClose();
                onDelete(item.id);
              }}
              className={drawerDestructiveButtonClass}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              <span>Hapus</span>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {canToggleFeatured && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onToggleFeatured(item.id)}
                  className={drawerGhostButtonClass}
                >
                  <Star
                    className={cn(
                      "size-4",
                      item.featured && "fill-amber-500 text-amber-500",
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {item.featured ? "Hapus Unggulan" : "Jadikan Unggulan"}
                  </span>
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                onClick={() => onToggleStatus(item.id)}
                className={drawerGhostButtonClass}
              >
                {item.status === "PUBLISHED" ? (
                  <>
                    <EyeOff className="size-4" aria-hidden="true" />
                    <span>Jadikan Draf</span>
                  </>
                ) : item.status === "ARCHIVED" ? (
                  <>
                    <Eye className="size-4" aria-hidden="true" />
                    <span>Terbitkan</span>
                  </>
                ) : (
                  <>
                    <Eye className="size-4" aria-hidden="true" />
                    <span>Tayangkan</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(item);
                }}
                className={drawerPrimaryButtonClass}
              >
                <Edit2 className="size-4" aria-hidden="true" />
                <span>Ubah Data</span>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {item ? (
        <div className="space-y-6">
          {/* 1. Media Preview Showcase */}
          <div
            className={cn(
              "relative w-full overflow-hidden rounded-2xl border border-black/[0.04] bg-black dark:border-transparent",
              item.type === "INSTAGRAM" && igViewMode === "embed"
                ? "aspect-4/5 max-h-[520px] sm:aspect-square"
                : "aspect-video",
            )}
          >
            {item.type === "INSTAGRAM" && igEmbedUrl && item.thumbnailUrl && (
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-full bg-black/75 p-1 text-white backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setIgViewMode("embed")}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                    igViewMode === "embed"
                      ? "bg-primary text-primary-foreground"
                      : "text-white/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  Live Embed
                </button>
                <button
                  type="button"
                  onClick={() => setIgViewMode("cover")}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                    igViewMode === "cover"
                      ? "bg-primary text-primary-foreground"
                      : "text-white/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  Sampul
                </button>
              </div>
            )}

            {item.type === "VIDEO" && item.youtubeVideoId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${item.youtubeVideoId}?rel=0`}
                title={item.title}
                className="h-full w-full border-0"
                allowFullScreen
              />
            ) : isVideoFile ? (
              <video
                src={item.url}
                controls
                playsInline
                poster={item.thumbnailUrl}
                className="h-full w-full object-contain"
              >
                Peramban Anda tidak mendukung pemutar video HTML5.
              </video>
            ) : item.type === "INSTAGRAM" ? (
              igViewMode === "embed" && igEmbedUrl ? (
                <iframe
                  key={igEmbedUrl}
                  src={igEmbedUrl}
                  title={item.title}
                  className="h-full w-full border-0 bg-background"
                  loading="lazy"
                />
              ) : (
                <Image
                  src={getSafeImageSrc(item.thumbnailUrl)}
                  alt={item.title}
                  fill
                  className="object-cover"
                  unoptimized={isBlobOrData}
                  sizes="(max-width: 640px) 100vw, 680px"
                />
              )
            ) : (
              <Image
                src={getSafeImageSrc(item.url || item.thumbnailUrl)}
                alt={item.title}
                fill
                className="object-cover"
                unoptimized={isBlobOrData}
                sizes="(max-width: 640px) 100vw, 680px"
              />
            )}
          </div>

          {/* 2. Ringkasan Kegiatan */}
          {item.deskripsi ? (
            <DetailSection title="Ringkasan Kegiatan">
              <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap text-foreground/90">
                {item.deskripsi}
              </p>
            </DetailSection>
          ) : null}

          {/* 3. Informasi & Metadata (Grid 2-Kolom Semantik) */}
          <DetailSection
            title="Informasi & Metadata"
            action={
              item.instagramUrl || (item.type === "VIDEO" && item.url) ? (
                <a
                  href={item.instagramUrl || item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <span>
                    {item.type === "INSTAGRAM"
                      ? "Buka Instagram"
                      : item.youtubeVideoId
                        ? "Buka YouTube"
                        : "Buka Sumber"}
                  </span>
                  <ExternalLink className="size-3" />
                </a>
              ) : undefined
            }
          >
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField
                label="Tanggal Kegiatan"
                value={formatTanggalIndo(item.tanggal, { month: "long" })}
              />
              <DetailField
                label="Kategori Kegiatan"
                value={item.kategoriKegiatan}
              />
              <DetailField
                label="Lokasi Kegiatan"
                value={item.lokasi || "Tidak dicantumkan"}
              />
              {item.duration ? (
                <DetailField
                  label="Durasi Tayang"
                  value={item.duration}
                  mono
                />
              ) : null}
              <DetailField
                label="Penerbit / Pengunggah"
                value="Sekretariat DPP PIKI"
              />
              <DetailField
                label="Terakhir Diubah"
                value={
                  item.updatedAt
                    ? new Date(item.updatedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "Baru saja"
                }
              />
            </dl>
          </DetailSection>
        </div>
      ) : null}
    </DashboardDetailSheet>
  );
}
