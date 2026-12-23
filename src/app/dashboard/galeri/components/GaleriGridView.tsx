"use client";

import Image from "next/image";
import {
  Camera,
  Film,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Globe,
  Star,
  MoreVertical,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  GaleriItem,
  formatTanggalIndo,
  getSafeImageSrc,
} from "@/features/galeri/types";
import { cn } from "@/lib/utils";

interface GaleriGridViewProps {
  items: GaleriItem[];
  canManage?: boolean;
  canManageItem?: (item: GaleriItem) => boolean;
  cabangNameMap?: Record<string, string>;
  onInspect: (item: GaleriItem) => void;
  onEdit: (item: GaleriItem) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onToggleFeatured: (id: string) => void;
}

const FORMAT_LABEL: Record<GaleriItem["type"], string> = {
  PHOTO: "Foto",
  VIDEO: "Video",
  INSTAGRAM: "Instagram",
};

export function GaleriGridView({
  items,
  canManage = true,
  canManageItem,
  cabangNameMap,
  onInspect,
  onEdit,
  onDelete,
  onToggleStatus,
  onToggleFeatured,
}: GaleriGridViewProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-black/[0.04] bg-card px-6 py-16 text-center dark:border-border/60">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70 dark:bg-muted/60">
          <Camera className="size-5" aria-hidden="true" />
        </div>
        <h4 className="mt-1 text-sm font-semibold text-foreground">
          Tidak ada dokumentasi ditemukan
        </h4>
        <p className="max-w-sm text-[13px] text-muted-foreground">
          Belum ada aset galeri yang sesuai dengan kata kunci pencarian atau
          filter yang sedang aktif.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const itemCanManage =
          canManage && (canManageItem ? canManageItem(item) : true);
        const cabangLabel = item.cabangUuid
          ? cabangNameMap?.[item.cabangUuid] || "Wilayah Cabang"
          : "Pusat (DPP)";
        const statusTone =
          item.status === "PUBLISHED"
            ? "positive"
            : item.status === "ARCHIVED"
              ? "neutral"
              : "warning";
        const statusLabel =
          item.status === "PUBLISHED"
            ? "Tayang"
            : item.status === "ARCHIVED"
              ? "Arsip"
              : "Draf";

        return (
          <article
            key={item.id}
            className="@container group relative flex h-full flex-col overflow-hidden rounded-2xl border border-black/[0.04] bg-card transition-colors hover:border-primary/30 dark:border-border/60"
          >
            {/* 1. Media Thumbnail Container */}
            <div
              className="relative aspect-16/9 w-full cursor-pointer overflow-hidden bg-dashboard-surface dark:bg-muted/60"
              onClick={() => onInspect(item)}
            >
              <Image
                src={getSafeImageSrc(item.thumbnailUrl)}
                alt={item.title}
                fill
                loading="lazy"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                unoptimized
              />

              {/* Subtle Top-Left Format Pill */}
              <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                  {item.type === "PHOTO" && <Camera className="size-3" />}
                  {item.type === "VIDEO" && <Film className="size-3" />}
                  {item.type === "INSTAGRAM" && (
                    <FaInstagram className="size-3" />
                  )}
                  <span>{FORMAT_LABEL[item.type]}</span>
                </span>

                {item.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-medium text-white">
                    <Star className="size-3 fill-white" />
                    <span>Unggulan</span>
                  </span>
                )}
              </div>

              {/* Video Duration */}
              {item.duration && (
                <div className="absolute right-3 bottom-3 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-white backdrop-blur-xs">
                  {item.duration}
                </div>
              )}
            </div>

            {/* 2. Card Content Details */}
            <div className="flex flex-1 flex-col justify-between gap-3.5 p-4 sm:p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="truncate font-medium text-foreground/75">
                    {item.kategoriKegiatan}
                  </span>
                  <span className="shrink-0 font-mono text-[11.5px] tabular-nums">
                    {formatTanggalIndo(item.tanggal)}
                  </span>
                </div>

                <h3
                  onClick={() => onInspect(item)}
                  className="line-clamp-2 cursor-pointer text-[15px] font-semibold leading-snug text-foreground transition-colors hover:text-primary"
                >
                  {item.title}
                </h3>

                {item.deskripsi && (
                  <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                    {item.deskripsi}
                  </p>
                )}

                {(item.lokasi || cabangNameMap) && (
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-0.5 text-xs text-muted-foreground">
                    {item.lokasi ? (
                      <span className="max-w-[180px] truncate">
                        {item.lokasi}
                      </span>
                    ) : null}
                    {item.lokasi && cabangNameMap ? (
                      <span aria-hidden="true" className="text-border">
                        ·
                      </span>
                    ) : null}
                    {cabangNameMap ? (
                      <span className="truncate">{cabangLabel}</span>
                    ) : null}
                  </p>
                )}
              </div>

              {/* 3. Action Footer */}
              <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-3">
                <StatusDotPill label={statusLabel} tone={statusTone} />

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Menu aksi galeri: ${item.title}`}
                        className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                      />
                    }
                  >
                    <MoreVertical className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="min-w-44 rounded-xl"
                  >
                    <DropdownMenuItem
                      className="cursor-pointer rounded-lg"
                      onClick={() => onInspect(item)}
                    >
                      <Eye className="size-4 shrink-0" />
                      <span>Lihat Detail</span>
                    </DropdownMenuItem>
                    {itemCanManage && (
                      <>
                        <DropdownMenuItem
                          className="cursor-pointer rounded-lg"
                          onClick={() => onEdit(item)}
                        >
                          <Edit2 className="size-4 shrink-0" />
                          <span>Edit Media</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer rounded-lg"
                          onClick={() => onToggleStatus(item.id)}
                        >
                          {item.status === "PUBLISHED" ? (
                            <EyeOff className="size-4 shrink-0" />
                          ) : (
                            <Globe className="size-4 shrink-0" />
                          )}
                          <span>
                            {item.status === "PUBLISHED"
                              ? "Jadikan Draf"
                              : item.status === "ARCHIVED"
                                ? "Terbitkan dari Arsip"
                                : "Publikasikan"}
                          </span>
                        </DropdownMenuItem>
                        {item.type === "VIDEO" &&
                          item.status !== "ARCHIVED" && (
                            <DropdownMenuItem
                              className="cursor-pointer rounded-lg"
                              onClick={() => onToggleFeatured(item.id)}
                            >
                              <Star
                                className={cn(
                                  "size-4 shrink-0",
                                  item.featured &&
                                    "fill-amber-500 text-amber-500",
                                )}
                              />
                              <span>
                                {item.featured
                                  ? "Hapus dari Unggulan"
                                  : "Jadikan Unggulan"}
                              </span>
                            </DropdownMenuItem>
                          )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="cursor-pointer rounded-lg"
                          onClick={() => onDelete(item.id)}
                        >
                          <Trash2 className="size-4 shrink-0" />
                          <span>Hapus Media</span>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
