"use client";

import Image from "next/image";
import {
  Camera,
  Film,
  Edit2,
  Trash2,
  Eye,
  Star,
  MoreVertical,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

interface GaleriTableViewProps {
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

export function GaleriTableView({
  items,
  canManage = true,
  canManageItem,
  cabangNameMap,
  onInspect,
  onEdit,
  onDelete,
  onToggleStatus,
  onToggleFeatured,
}: GaleriTableViewProps) {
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
          Belum ada aset galeri yang sesuai dengan filter yang dipilih.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-border/60">
      <Table>
        <TableHeader className="bg-dashboard-surface/60 dark:bg-muted/30">
          <TableRow className="border-b border-border/50 hover:bg-transparent">
            <TableHead className="w-24 py-3.5 pl-5 text-[13px] font-medium text-muted-foreground">
              Media
            </TableHead>
            <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
              Judul &amp; Kegiatan
            </TableHead>
            <TableHead className="w-28 py-3.5 text-[13px] font-medium text-muted-foreground">
              Format
            </TableHead>
            <TableHead className="w-40 py-3.5 text-[13px] font-medium text-muted-foreground">
              Waktu &amp; Lokasi
            </TableHead>
            <TableHead className="w-28 py-3.5 text-center text-[13px] font-medium text-muted-foreground">
              Status
            </TableHead>
            <TableHead className="w-24 py-3.5 text-center text-[13px] font-medium text-muted-foreground">
              Unggulan
            </TableHead>
            <TableHead className="w-20 py-3.5 pr-5 text-right text-[13px] font-medium text-muted-foreground">
              Aksi
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border/40">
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
              <TableRow
                key={item.id}
                onClick={() => onInspect(item)}
                className="cursor-pointer border-0 transition-colors hover:bg-dashboard-surface/55"
              >
                {/* Thumbnail */}
                <TableCell className="py-3.5 pl-5">
                  <div className="relative aspect-video w-20 overflow-hidden rounded-lg bg-dashboard-surface dark:bg-muted/60">
                    <Image
                      src={getSafeImageSrc(item.thumbnailUrl)}
                      alt={item.title}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                </TableCell>

                {/* Judul & Kategori */}
                <TableCell className="py-3.5">
                  <div className="min-w-0 space-y-1">
                    <p className="line-clamp-1 text-[14px] font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                      <span>{item.kategoriKegiatan}</span>
                      {cabangNameMap ? (
                        <>
                          <span aria-hidden="true" className="text-border">
                            ·
                          </span>
                          <span>{cabangLabel}</span>
                        </>
                      ) : null}
                      {item.duration ? (
                        <>
                          <span aria-hidden="true" className="text-border">
                            ·
                          </span>
                          <span className="font-mono tabular-nums">
                            {item.duration}
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </TableCell>

                {/* Format Media */}
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    {item.type === "PHOTO" && (
                      <>
                        <Camera className="size-3.5 text-primary" />
                        <span>Foto</span>
                      </>
                    )}
                    {item.type === "VIDEO" && (
                      <>
                        <Film className="size-3.5 text-rose-600 dark:text-rose-400" />
                        <span>Video</span>
                      </>
                    )}
                    {item.type === "INSTAGRAM" && (
                      <>
                        <FaInstagram className="size-3.5 text-pink-600 dark:text-pink-400" />
                        <span>Instagram</span>
                      </>
                    )}
                  </div>
                </TableCell>

                {/* Waktu & Lokasi */}
                <TableCell className="py-3.5 text-[13px] text-muted-foreground">
                  <p className="font-mono text-xs font-medium tabular-nums text-foreground">
                    {formatTanggalIndo(item.tanggal)}
                  </p>
                  {item.lokasi && (
                    <p className="mt-0.5 max-w-[150px] truncate text-xs">
                      {item.lokasi}
                    </p>
                  )}
                </TableCell>

                {/* Status Publikasi */}
                <TableCell
                  className="py-3.5 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={!itemCanManage}
                    onClick={() => itemCanManage && onToggleStatus(item.id)}
                    title={
                      itemCanManage
                        ? "Klik untuk ubah status"
                        : "Mode baca saja"
                    }
                    className={cn(
                      "inline-flex rounded-full",
                      itemCanManage ? "cursor-pointer" : "cursor-default",
                    )}
                  >
                    <StatusDotPill label={statusLabel} tone={statusTone} />
                  </button>
                </TableCell>

                {/* Unggulan (Khusus Video) */}
                <TableCell
                  className="py-3.5 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={
                      !itemCanManage ||
                      item.type !== "VIDEO" ||
                      item.status === "ARCHIVED"
                    }
                    onClick={() => itemCanManage && onToggleFeatured(item.id)}
                    title={
                      !itemCanManage
                        ? "Mode baca saja"
                        : item.type !== "VIDEO"
                          ? "Hanya video yang dapat dijadikan unggulan"
                          : item.status === "ARCHIVED"
                            ? "Item arsip tidak dapat dijadikan unggulan"
                            : item.featured
                              ? "Hapus dari Unggulan"
                              : "Jadikan Unggulan"
                    }
                    className={cn(
                      "inline-flex size-8 items-center justify-center rounded-full transition-colors",
                      !itemCanManage ||
                        item.type !== "VIDEO" ||
                        item.status === "ARCHIVED"
                        ? "cursor-not-allowed text-muted-foreground opacity-25"
                        : item.featured
                          ? "cursor-pointer bg-amber-500/15 text-amber-500"
                          : "cursor-pointer text-muted-foreground/45 hover:bg-dashboard-surface hover:text-muted-foreground",
                    )}
                  >
                    <Star
                      className={cn("size-4", item.featured && "fill-amber-500")}
                    />
                  </button>
                </TableCell>

                {/* Aksi */}
                <TableCell
                  className="py-3.5 pr-5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-end">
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
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
