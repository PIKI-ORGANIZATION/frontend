"use client";

import Image from "next/image";
import {
  Camera,
  Film,
  Sparkles,
  MapPin,
  Clock,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Globe,
  Star,
  MoreVertical,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GaleriItem, formatTanggalIndo, getSafeImageSrc } from "@/features/galeri/types";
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
      <div className="py-20 text-center rounded-2xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center gap-3">
        <Camera className="size-10 text-muted-foreground/40" />
        <h4 className="text-base font-semibold text-foreground">
          Tidak ada dokumentasi ditemukan
        </h4>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-sm">
          Belum ada aset galeri yang sesuai dengan kata kunci pencarian atau
          filter yang sedang aktif.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => {
        const itemCanManage =
          canManage && (canManageItem ? canManageItem(item) : true);
        const cabangLabel = item.cabangUuid
          ? cabangNameMap?.[item.cabangUuid] || "Wilayah Cabang"
          : "Pusat (DPP)";
        return (
          <Card
            key={item.id}
            className="group relative border border-border/80 bg-card overflow-hidden transition-colors duration-200 hover:border-primary/50 flex flex-col h-full p-0 pt-0 gap-0"
          >
            {/* 1. Media Thumbnail Container */}
            <div
              className="relative aspect-16/9 w-full overflow-hidden bg-muted cursor-pointer"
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

              {/* Top Badges Over Thumbnail */}
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
                {/* Media Format Icon Badge */}
                <div className="flex items-center gap-1.5">
                  <div className="size-7 rounded-full bg-black/60 backdrop-blur-xs text-white flex items-center justify-center shadow-xs">
                    {item.type === "PHOTO" && <Camera className="size-3.5" />}
                    {item.type === "VIDEO" && <Film className="size-3.5" />}
                    {item.type === "INSTAGRAM" && (
                      <FaInstagram className="size-3.5" />
                    )}
                  </div>

                  {item.featured && (
                    <Badge className="bg-amber-500 text-white font-semibold text-[10px] px-2 py-0.5 shadow-md flex items-center gap-1 border-0">
                      <Sparkles className="size-3" /> Spotlight
                    </Badge>
                  )}
                </div>

                {/* Status Publication Badge */}
                <Badge
                  variant="secondary"
                  className={cn(
                    "text-[10px] font-semibold border-0 backdrop-blur-xs shadow-xs",
                    item.status === "PUBLISHED"
                      ? "bg-emerald-600/90 text-white"
                      : item.status === "ARCHIVED"
                        ? "bg-slate-600/90 text-white"
                        : "bg-amber-500/90 text-white",
                  )}
                >
                  {item.status === "PUBLISHED"
                    ? "Tayang"
                    : item.status === "ARCHIVED"
                      ? "Arsip"
                      : "Draf"}
                </Badge>
              </div>

              {/* Video Duration Badge */}
              {item.duration && (
                <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 backdrop-blur-xs text-white text-[10px] font-mono flex items-center gap-1">
                  <Clock className="size-3" />
                  <span>{item.duration}</span>
                </div>
              )}
            </div>

            {/* 2. Card Content Details */}
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[11px] font-normal truncate">
                    {item.kategoriKegiatan}
                  </Badge>
                  <span className="font-mono text-[11px] shrink-0">
                    {formatTanggalIndo(item.tanggal)}
                  </span>
                </div>

                <h4
                  onClick={() => onInspect(item)}
                  className="font-semibold text-sm sm:text-base text-foreground leading-snug hover:text-primary transition-colors cursor-pointer line-clamp-2"
                >
                  {item.title}
                </h4>

                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {item.deskripsi}
                </p>
              </div>

              {item.lokasi && (
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <MapPin className="size-3 shrink-0" />
                  <span className="truncate">{item.lokasi}</span>
                </div>
              )}

              {cabangNameMap && (
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <Badge variant="outline" className="text-[10px] font-normal max-w-full truncate">
                    {cabangLabel}
                  </Badge>
                </div>
              )}

              {/* 3. Action Footer (Menu ⋮ seragam seperti CMS FAQ) */}
              <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {item.featured ? "Spotlight Video" : item.type}
                </span>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Menu aksi galeri: ${item.title}`}
                        className="size-7 shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
                      />
                    }
                  >
                    <MoreVertical className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="min-w-44"
                  >
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() => onInspect(item)}
                    >
                      <Eye className="size-4 shrink-0" />
                      <span>Pratinjau Detail</span>
                    </DropdownMenuItem>
                    {itemCanManage && (
                      <>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => onEdit(item)}
                        >
                          <Edit2 className="size-4 shrink-0" />
                          <span>Edit Media</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => onToggleStatus(item.id)}
                        >
                          {item.status === "PUBLISHED" ? (
                            <EyeOff className="size-4 shrink-0" />
                          ) : (
                            <Globe className="size-4 shrink-0" />
                          )}
                          <span>
                            {item.status === "PUBLISHED"
                              ? "Ubah ke Draft"
                              : item.status === "ARCHIVED"
                                ? "Terbitkan dari Arsip"
                                : "Publikasikan"}
                          </span>
                        </DropdownMenuItem>
                        {item.type === "VIDEO" && item.status !== "ARCHIVED" && (
                          <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={() => onToggleFeatured(item.id)}
                          >
                            <Star
                              className={cn(
                                "size-4 shrink-0",
                                item.featured && "fill-amber-500 text-amber-500",
                              )}
                            />
                            <span>
                              {item.featured
                                ? "Hapus Spotlight"
                                : "Jadikan Spotlight"}
                            </span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="cursor-pointer"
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
          </Card>
        );
      })}
    </div>
  );
}
