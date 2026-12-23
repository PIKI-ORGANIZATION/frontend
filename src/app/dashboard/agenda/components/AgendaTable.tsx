"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  CalendarDays,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  MoreVertical,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SkeletonTableRows } from "@/components/ui/skeleton-presets";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { getSafeImageSrc } from "@/features/galeri/types";
import { cn } from "@/lib/utils";
import type { Agenda } from "@/types/cms";
import {
  JENIS_KEGIATAN_META,
  STATUS_PUBLIKASI_META,
  formatAgendaSchedule,
  getToggleAgendaLabel,
  resolveAgendaEffectiveStatus,
} from "./agenda.constants";

interface AgendaTableProps {
  items: Agenda[];
  isLoading: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  canWriteItem: (item: Agenda) => boolean;
  onInspect: (item: Agenda) => void;
  onToggleStatus: (item: Agenda) => void;
  onToggleUnggulan: (item: Agenda) => void;
  onArchive: (item: Agenda) => void;
  onDelete: (item: Agenda) => void;
  busyUuid?: string | null;
}

export function AgendaTable({
  items,
  isLoading,
  hasActiveFilters,
  onResetFilters,
  canWriteItem,
  onInspect,
  onToggleStatus,
  onToggleUnggulan,
  onArchive,
  onDelete,
  busyUuid,
}: AgendaTableProps) {
  return (
    <Table>
      <TableHeader className="bg-dashboard-surface/60 dark:bg-muted/30">
        <TableRow className="border-b border-border/50 hover:bg-transparent">
          <TableHead className="py-3.5 pl-5 text-[13px] font-medium text-muted-foreground">
            Agenda Kegiatan
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Jadwal
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Format &amp; Lokasi
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Status
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Publikasi
          </TableHead>
          <TableHead className="py-3.5 pr-5 text-right text-[13px] font-medium text-muted-foreground">
            Aksi
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody className="divide-y divide-border/40">
        {isLoading ? (
          <SkeletonTableRows rows={6} columns={6} />
        ) : items.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={6} className="py-16 text-center">
              <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70 dark:bg-muted/60">
                  <CalendarDays className="size-5" aria-hidden="true" />
                </div>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {hasActiveFilters
                    ? "Tidak ada agenda yang cocok"
                    : "Belum ada agenda kegiatan"}
                </p>
                <p className="max-w-sm text-[13px]">
                  {hasActiveFilters
                    ? "Coba ubah kata kunci pencarian, tab waktu, format, rentang tanggal, atau wilayah."
                    : "Mulai jadwalkan kegiatan organisasi melalui tombol Tambah Agenda."}
                </p>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onResetFilters}
                    className="mt-2 h-9 cursor-pointer rounded-full bg-dashboard-surface px-4 text-[13px] hover:bg-muted"
                  >
                    Reset Filter
                  </Button>
                ) : null}
              </div>
            </TableCell>
          </TableRow>
        ) : (
          items.map((item) => {
            const thumb = item.thumbnail
              ? getSafeImageSrc(item.thumbnail, "")
              : "";
            const canWrite = canWriteItem(item);
            const schedule = formatAgendaSchedule(
              item.tanggalMulai,
              item.tanggalSelesai,
            );
            const jenisMeta =
              JENIS_KEGIATAN_META[item.jenisKegiatan] ??
              JENIS_KEGIATAN_META.OFFLINE;
            const effectiveStatus = resolveAgendaEffectiveStatus(item);
            const pubMeta =
              STATUS_PUBLIKASI_META[item.statusPublikasi] ??
              STATUS_PUBLIKASI_META.DRAFT;
            const isBusy = busyUuid === item.uuid;

            return (
              <TableRow
                key={item.uuid}
                onClick={() => onInspect(item)}
                className="cursor-pointer border-0 transition-colors hover:bg-dashboard-surface/55"
              >
                {/* 1. Agenda Kegiatan */}
                <TableCell className="py-3.5 pl-5">
                  <div className="flex items-center gap-3.5">
                    <div className="relative aspect-[16/10] w-16 shrink-0 overflow-hidden rounded-lg bg-dashboard-surface dark:bg-muted/60">
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.namaAgenda}
                          fill
                          sizes="64px"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                          <CalendarDays className="size-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 max-w-[320px] space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <p className="line-clamp-1 text-[14px] font-semibold text-foreground">
                          {item.namaAgenda}
                        </p>
                        {item.isUnggulan ? (
                          <Star
                            className="size-3.5 shrink-0 fill-amber-500 text-amber-500"
                            aria-label="Agenda unggulan"
                          />
                        ) : null}
                      </div>
                      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="truncate">
                          {item.cabang?.namaCabang || "Pusat (DPP)"}
                        </span>
                        {item.program ? (
                          <>
                            <span aria-hidden="true" className="text-border">
                              ·
                            </span>
                            <span className="max-w-[180px] truncate">
                              {item.program.namaProgram}
                            </span>
                          </>
                        ) : null}
                      </p>
                    </div>
                  </div>
                </TableCell>

                {/* 2. Jadwal */}
                <TableCell className="py-3.5 text-[13px]">
                  <p className="font-medium text-foreground">
                    {schedule.dateText}
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                    {schedule.timeText}
                  </p>
                </TableCell>

                {/* 3. Format & Lokasi */}
                <TableCell className="py-3.5 text-[13px]">
                  <p className="font-medium text-foreground">
                    {jenisMeta.shortLabel}
                  </p>
                  <p className="mt-0.5 max-w-[200px] truncate text-xs text-muted-foreground">
                    {item.lokasi || item.penyelenggara || "—"}
                  </p>
                </TableCell>

                {/* 4. Status Waktu / Pelaksanaan */}
                <TableCell className="py-3.5">
                  <StatusDotPill
                    label={effectiveStatus.label}
                    tone={effectiveStatus.tone}
                  />
                </TableCell>

                {/* 5. Publikasi */}
                <TableCell className="py-3.5">
                  <StatusDotPill label={pubMeta.label} tone={pubMeta.tone} />
                </TableCell>

                {/* 6. Aksi */}
                <TableCell
                  className="py-3.5 pr-5 text-right"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Menu aksi agenda: ${item.namaAgenda}`}
                            className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                          />
                        }
                      >
                        <MoreVertical className="size-4" aria-hidden="true" />
                      </DropdownMenuTrigger>

                      <DropdownMenuContent
                        align="end"
                        sideOffset={6}
                        className="min-w-48 rounded-xl"
                      >
                        <DropdownMenuItem
                          className="cursor-pointer rounded-lg"
                          onClick={() => onInspect(item)}
                        >
                          <Eye className="size-4 shrink-0" />
                          <span>Lihat Detail</span>
                        </DropdownMenuItem>

                        {item.statusPublikasi === "PUBLISHED" && item.slug ? (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-lg"
                            nativeButton={false}
                            render={
                              <Link
                                href={`/agenda/${item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              />
                            }
                          >
                            <ExternalLink className="size-4 shrink-0" />
                            <span>Lihat di Publik</span>
                          </DropdownMenuItem>
                        ) : null}

                        {canWrite ? (
                          <>
                            <DropdownMenuItem
                              className="cursor-pointer rounded-lg"
                              nativeButton={false}
                              render={
                                <Link
                                  href={`/dashboard/agenda/${item.uuid}/edit`}
                                />
                              }
                            >
                              <Pencil className="size-4 shrink-0" />
                              <span>Sunting Agenda</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              disabled={isBusy}
                              className="cursor-pointer rounded-lg"
                              onClick={() => onToggleUnggulan(item)}
                            >
                              <Star
                                className={cn(
                                  "size-4 shrink-0",
                                  item.isUnggulan &&
                                    "fill-amber-500 text-amber-500",
                                )}
                              />
                              <span>
                                {item.isUnggulan
                                  ? "Hapus Unggulan"
                                  : "Jadikan Unggulan"}
                              </span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              disabled={isBusy}
                              className="cursor-pointer rounded-lg"
                              onClick={() => onToggleStatus(item)}
                            >
                              {item.statusPublikasi === "PUBLISHED" ? (
                                <EyeOff className="size-4 shrink-0" />
                              ) : (
                                <Globe className="size-4 shrink-0" />
                              )}
                              <span>
                                {getToggleAgendaLabel(item.statusPublikasi)}
                              </span>
                            </DropdownMenuItem>

                            {item.statusPublikasi !== "ARCHIVED" ? (
                              <DropdownMenuItem
                                className="cursor-pointer rounded-lg"
                                onClick={() => onArchive(item)}
                              >
                                <Archive className="size-4 shrink-0" />
                                <span>Arsipkan</span>
                              </DropdownMenuItem>
                            ) : null}

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                              variant="destructive"
                              className="cursor-pointer rounded-lg"
                              onClick={() => onDelete(item)}
                            >
                              <Trash2 className="size-4 shrink-0" />
                              <span>Hapus Agenda</span>
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
