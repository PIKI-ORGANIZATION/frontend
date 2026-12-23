"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  CalendarRange,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  MoreVertical,
  Pencil,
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
import type { ProgramKerja } from "@/types/cms";
import {
  STATUS_PROGRAM_META,
  STATUS_PUBLIKASI_META,
  getToggleActionLabel,
} from "./program-kerja.constants";

interface ProgramKerjaTableProps {
  items: ProgramKerja[];
  isLoading: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  canWriteItem: (item: ProgramKerja) => boolean;
  onInspect: (item: ProgramKerja) => void;
  onToggleStatus: (item: ProgramKerja) => void;
  onArchive: (item: ProgramKerja) => void;
  onDelete: (item: ProgramKerja) => void;
  togglingUuid?: string | null;
}

export function ProgramKerjaTable({
  items,
  isLoading,
  hasActiveFilters,
  onResetFilters,
  canWriteItem,
  onInspect,
  onToggleStatus,
  onArchive,
  onDelete,
  togglingUuid,
}: ProgramKerjaTableProps) {
  return (
    <Table>
      <TableHeader className="bg-dashboard-surface/60 dark:bg-muted/30">
        <TableRow className="border-b border-border/50 hover:bg-transparent">
          <TableHead className="py-3.5 pl-5 text-[13px] font-medium text-muted-foreground">
            Program Kerja
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Bidang &amp; Periode
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Pelaksanaan
          </TableHead>
          <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
            Progres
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
                  <CalendarRange className="size-5" aria-hidden="true" />
                </div>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {hasActiveFilters
                    ? "Tidak ada program kerja yang cocok"
                    : "Belum ada program kerja"}
                </p>
                <p className="max-w-sm text-[13px]">
                  {hasActiveFilters
                    ? "Coba ubah kata kunci pencarian, tahun, status, bidang, atau wilayah cabang."
                    : "Mulai tambahkan rencana program kerja melalui tombol Tambah Program."}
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
            const progMeta =
              STATUS_PROGRAM_META[item.statusProgram] ??
              STATUS_PROGRAM_META.AKTIF;
            const pubMeta =
              STATUS_PUBLIKASI_META[item.statusPublikasi] ??
              STATUS_PUBLIKASI_META.DRAFT;
            const safeProgress = Math.max(0, Math.min(100, item.progres ?? 0));
            const agendaCount = item._count?.agendaList ?? 0;

            return (
              <TableRow
                key={item.uuid}
                onClick={() => onInspect(item)}
                className="cursor-pointer border-0 transition-colors hover:bg-dashboard-surface/55"
              >
                {/* 1. Program Kerja */}
                <TableCell className="py-3.5 pl-5">
                  <div className="flex items-center gap-3.5">
                    <div className="relative aspect-[16/10] w-16 shrink-0 overflow-hidden rounded-lg bg-dashboard-surface dark:bg-muted/60">
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.namaProgram}
                          fill
                          sizes="64px"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                          <CalendarRange className="size-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 max-w-[320px] space-y-0.5">
                      <p className="line-clamp-1 text-[14px] font-semibold text-foreground">
                        {item.namaProgram}
                      </p>
                      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="font-mono tabular-nums">
                          {item.tahun}
                        </span>
                        <span aria-hidden="true" className="text-border">
                          ·
                        </span>
                        <span className="truncate">
                          {item.cabang?.namaCabang || "Pusat (DPP)"}
                        </span>
                        <span aria-hidden="true" className="text-border">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">
                          {agendaCount} agenda
                        </span>
                      </p>
                    </div>
                  </div>
                </TableCell>

                {/* 2. Bidang & Periode */}
                <TableCell className="py-3.5 text-[13px]">
                  <p className="truncate font-medium text-foreground">
                    {item.bidangRef?.namaBidang || item.bidang || "Umum"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.periode?.namaPeriode || "—"}
                  </p>
                </TableCell>

                {/* 3. Pelaksanaan */}
                <TableCell className="py-3.5">
                  <StatusDotPill label={progMeta.label} tone={progMeta.tone} />
                </TableCell>

                {/* 4. Progres */}
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-dashboard-surface dark:bg-muted"
                      aria-label={`Progres ${safeProgress}%`}
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-300"
                        style={{ width: `${safeProgress}%` }}
                      />
                    </div>
                    <span className="w-9 font-mono text-xs tabular-nums text-muted-foreground">
                      {safeProgress}%
                    </span>
                  </div>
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
                            aria-label={`Menu aksi program: ${item.namaProgram}`}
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
                                href={`/program-kerja/${item.slug}`}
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
                                  href={`/dashboard/program-kerja/${item.uuid}/edit`}
                                />
                              }
                            >
                              <Pencil className="size-4 shrink-0" />
                              <span>Sunting Program</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              disabled={togglingUuid === item.uuid}
                              className="cursor-pointer rounded-lg"
                              onClick={() => onToggleStatus(item)}
                            >
                              {item.statusPublikasi === "PUBLISHED" ? (
                                <EyeOff className="size-4 shrink-0" />
                              ) : (
                                <Globe className="size-4 shrink-0" />
                              )}
                              <span>
                                {getToggleActionLabel(item.statusPublikasi)}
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
                              <span>Hapus Program</span>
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
