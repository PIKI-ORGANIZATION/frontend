"use client";

import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { PengurusItem } from "@/features/pengurus/types";
import { Eye, Edit2, Trash2, Users, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";

function getInitials(name: string) {
  if (!name) return "PI";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface PengurusGridViewProps {
  items: PengurusItem[];
  isLoaded: boolean;
  canManage?: boolean;
  canManageItem?: (item: PengurusItem) => boolean;
  onSelect: (item: PengurusItem) => void;
  onEdit: (item: PengurusItem, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onToggleStatus?: (id: string, e: React.MouseEvent) => void;
  activeId?: string | null;
}

export function PengurusGridView({
  items,
  isLoaded,
  canManage = true,
  canManageItem,
  activeId,
  onSelect,
  onEdit,
  onDelete,
  onToggleStatus,
}: PengurusGridViewProps) {
  if (!isLoaded) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-4 rounded-2xl border border-black/[0.04] bg-card p-5 dark:border-border/60"
          >
            <div className="flex items-center gap-3.5">
              <Skeleton className="size-14 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-border/40">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="size-7 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-black/[0.04] bg-card px-6 py-16 text-center dark:border-border/60">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70 dark:bg-muted/60">
          <Users className="size-5" aria-hidden="true" />
        </div>
        <p className="mt-1 text-sm font-semibold text-foreground">
          Tidak ada data pengurus yang sesuai
        </p>
        <p className="max-w-xs text-[13px] text-muted-foreground">
          Coba ubah kata kunci pencarian atau ganti filter kategori dan periode.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const isInspected = activeId === item.id;
        const itemCanManage =
          canManage && (canManageItem ? canManageItem(item) : true);
        const fallbackText =
          item.deskripsi ||
          `Pengurus resmi Persatuan Inteligensia Kristen Indonesia (PIKI) masa bakti ${item.periode}.`;

        return (
          <article
            key={item.id}
            onClick={() => onSelect(item)}
            className={cn(
              "@container group relative flex cursor-pointer select-none flex-col justify-between gap-4 rounded-2xl border border-black/[0.04] bg-card p-5 transition-colors hover:border-primary/30 dark:border-border/60",
              isInspected && "border-primary/45 bg-primary/[0.03]",
            )}
          >
            {/* Header: Avatar & Identitas */}
            <div className="flex items-start gap-3.5">
              <Avatar className="size-14 shrink-0 border border-black/[0.05] dark:border-border/60">
                <AvatarImage
                  src={item.foto}
                  alt={item.nama}
                  className="object-cover object-top"
                />
                <AvatarFallback className="bg-primary/10 font-mono text-sm font-semibold text-primary">
                  {getInitials(item.nama)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1 space-y-0.5">
                <h3 className="line-clamp-1 text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                  {item.nama}
                </h3>
                <p className="line-clamp-1 text-[13px] font-medium text-muted-foreground">
                  {item.jabatan}
                </p>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-0.5 text-xs text-muted-foreground/80">
                  <span className="font-mono tabular-nums">{item.periode}</span>
                  {item.bidang ? (
                    <>
                      <span aria-hidden="true" className="text-border">
                        ·
                      </span>
                      <span className="max-w-[160px] truncate">
                        {item.bidang}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Narasi Singkat */}
            <p className="line-clamp-2 min-h-[2.625rem] text-[13px] leading-relaxed text-muted-foreground">
              {fallbackText}
            </p>

            {/* Footer: Status + Wilayah + Menu Aksi */}
            <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-3.5">
              <div className="flex min-w-0 items-center gap-2">
                {itemCanManage && onToggleStatus ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleStatus(item.id, e);
                    }}
                    className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
                  >
                    <StatusDotPill
                      label={
                        item.status === "PUBLISHED" ? "Periode Aktif" : "Nonaktif"
                      }
                      tone={item.status === "PUBLISHED" ? "positive" : "warning"}
                    />
                  </button>
                ) : (
                  <StatusDotPill
                    label={
                      item.status === "PUBLISHED" ? "Periode Aktif" : "Nonaktif"
                    }
                    tone={item.status === "PUBLISHED" ? "positive" : "warning"}
                  />
                )}

                {item.cabangNama && (
                  <span className="truncate text-xs text-muted-foreground">
                    {item.cabangNama}
                  </span>
                )}
              </div>

              <div
                className="flex shrink-0 items-center"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Menu aksi pengurus: ${item.nama}`}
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
                      onClick={() => onSelect(item)}
                    >
                      <Eye className="size-4 shrink-0" />
                      <span>Lihat Detail</span>
                    </DropdownMenuItem>
                    {itemCanManage && (
                      <>
                        <DropdownMenuItem
                          className="cursor-pointer rounded-lg"
                          onClick={(e) => onEdit(item, e)}
                        >
                          <Edit2 className="size-4 shrink-0" />
                          <span>Edit Pengurus</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="cursor-pointer rounded-lg"
                          onClick={(e) => onDelete(item.id, e)}
                        >
                          <Trash2 className="size-4 shrink-0" />
                          <span>Hapus</span>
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
