"use client";

import Link from "next/link";
import {
  Archive,
  Briefcase,
  Edit2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  MoreVertical,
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
import type { BidangProfesi } from "@/types/cms";
import {
  BidangProfesiIcon,
  STATUS_PUBLIKASI_META,
  getToggleBidangProfesiLabel,
  stripHtmlPreview,
} from "./bidang-profesi.constants";

interface BidangProfesiTableProps {
  items: BidangProfesi[];
  canManage: boolean;
  busyUuid: string | null;
  onInspect: (item: BidangProfesi) => void;
  onToggleStatus: (item: BidangProfesi) => void;
  onArchive: (item: BidangProfesi) => void;
  onDelete: (item: BidangProfesi) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function BidangProfesiTable({
  items,
  canManage,
  busyUuid,
  onInspect,
  onToggleStatus,
  onArchive,
  onDelete,
  hasActiveFilters,
  onResetFilters,
}: BidangProfesiTableProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl bg-card px-6 py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Briefcase className="size-5" aria-hidden="true" />
        </div>
        <h3 className="text-[15px] font-semibold text-foreground">
          {hasActiveFilters
            ? "Tidak ada bidang profesi yang cocok"
            : "Belum ada bidang profesi"}
        </h3>
        <p className="mt-1 max-w-md text-[13.5px] text-muted-foreground">
          {hasActiveFilters
            ? "Ubah kata kunci pencarian atau pilih tab status publikasi lain untuk melihat data."
            : "Tambahkan bidang profesi nasional dan petakan master pekerjaan agar statistik profesi anggota tampil otomatis."}
        </p>
        {hasActiveFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="mt-4 h-9 rounded-full px-4 text-[13.5px] cursor-pointer"
          >
            Reset Filter
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-black/[0.04] hover:bg-transparent dark:border-border/60">
              <TableHead className="w-16 pl-5 text-[12.5px] font-medium text-muted-foreground">
                Urutan
              </TableHead>
              <TableHead className="min-w-[260px] text-[12.5px] font-medium text-muted-foreground">
                Bidang Profesi
              </TableHead>
              <TableHead className="min-w-[230px] text-[12.5px] font-medium text-muted-foreground">
                Pemetaan Pekerjaan
              </TableHead>
              <TableHead className="w-36 text-right text-[12.5px] font-medium text-muted-foreground">
                Anggota
              </TableHead>
              <TableHead className="w-32 text-[12.5px] font-medium text-muted-foreground">
                Publikasi
              </TableHead>
              <TableHead className="w-16 pr-5 text-right text-[12.5px] font-medium text-muted-foreground">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const pubMeta =
                STATUS_PUBLIKASI_META[item.statusPublikasi] ??
                STATUS_PUBLIKASI_META.DRAFT;
              const isBusy = busyUuid === item.uuid;
              const previewText = stripHtmlPreview(item.deskripsi, 76);
              const safeBanner = item.gambar
                ? getSafeImageSrc(item.gambar, "")
                : "";
              const pekerjaanPreview = item.pekerjaanList.slice(0, 2);
              const remainingPekerjaan = Math.max(
                0,
                item.pekerjaanList.length - pekerjaanPreview.length,
              );

              return (
                <TableRow
                  key={item.uuid}
                  onClick={() => onInspect(item)}
                  className="cursor-pointer border-b border-black/[0.04] transition-colors last:border-b-0 hover:bg-muted/35 dark:border-border/50"
                >
                  {/* Urutan */}
                  <TableCell className="pl-5 align-middle font-mono text-[13px] tabular-nums text-muted-foreground">
                    {item.urutan !== null && item.urutan !== undefined
                      ? `#${item.urutan}`
                      : "—"}
                  </TableCell>

                  {/* Bidang Profesi */}
                  <TableCell className="py-3.5 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/[0.05] bg-muted/40 text-primary dark:border-transparent dark:bg-muted/25">
                        {item.ikon?.trim() ? (
                          <BidangProfesiIcon
                            ikon={item.ikon}
                            alt={item.nama}
                            className="size-4.5"
                          />
                        ) : safeBanner ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={safeBanner}
                            alt={item.nama}
                            className="size-full object-cover"
                          />
                        ) : (
                          <BidangProfesiIcon
                            ikon={null}
                            alt={item.nama}
                            className="size-4.5"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">
                          {item.nama}
                        </p>
                        <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                          {previewText || `/${item.slug}`}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  {/* Pemetaan Pekerjaan */}
                  <TableCell className="py-3.5 align-middle">
                    {item.pekerjaanList.length === 0 ? (
                      <span className="text-[13px] text-muted-foreground">
                        Belum dipetakan
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {pekerjaanPreview.map((pek) => (
                          <span
                            key={pek.uuid}
                            className="inline-flex max-w-[140px] truncate rounded-md bg-muted/70 px-2 py-0.5 text-[12px] text-foreground"
                            title={`${pek.nama} (${pek.jumlahAnggota} anggota)`}
                          >
                            {pek.nama}
                          </span>
                        ))}
                        {remainingPekerjaan > 0 ? (
                          <span className="inline-flex rounded-md bg-muted px-2 py-0.5 font-mono text-[11.5px] tabular-nums text-muted-foreground">
                            +{remainingPekerjaan} lainnya
                          </span>
                        ) : null}
                      </div>
                    )}
                  </TableCell>

                  {/* Anggota Terverifikasi */}
                  <TableCell className="py-3.5 text-right align-middle">
                    <div className="flex flex-col items-end">
                      <span className="font-mono text-[14px] font-medium tabular-nums text-foreground">
                        {item.jumlahAnggota.toLocaleString("id-ID")}
                      </span>
                      <span className="text-[11.5px] text-muted-foreground">
                        {item.pekerjaanList.length} pekerjaan
                      </span>
                    </div>
                  </TableCell>

                  {/* Status Publikasi */}
                  <TableCell className="py-3.5 align-middle">
                    <StatusDotPill label={pubMeta.label} tone={pubMeta.tone} />
                  </TableCell>

                  {/* Aksi */}
                  <TableCell
                    className="pr-5 text-right align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={isBusy}
                        aria-label={`Aksi untuk ${item.nama}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <MoreVertical className="size-4" />
                        )}
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => onInspect(item)}
                          className="cursor-pointer"
                        >
                          <Eye className="mr-2 size-4" />
                          <span>Lihat Detail</span>
                        </DropdownMenuItem>

                        {canManage ? (
                          <>
                            <DropdownMenuItem
                              render={
                                <Link
                                  href={`/dashboard/bidang-profesi/${item.uuid}/edit`}
                                />
                              }
                              className="cursor-pointer"
                            >
                              <Edit2 className="mr-2 size-4" />
                              <span>Ubah Bidang</span>
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                              onClick={() => onToggleStatus(item)}
                              className="cursor-pointer"
                            >
                              {item.statusPublikasi === "PUBLISHED" ? (
                                <EyeOff className="mr-2 size-4" />
                              ) : (
                                <Globe className="mr-2 size-4" />
                              )}
                              <span>
                                {getToggleBidangProfesiLabel(
                                  item.statusPublikasi,
                                )}
                              </span>
                            </DropdownMenuItem>

                            {item.statusPublikasi !== "ARCHIVED" ? (
                              <DropdownMenuItem
                                onClick={() => onArchive(item)}
                                className="cursor-pointer"
                              >
                                <Archive className="mr-2 size-4" />
                                <span>Arsipkan</span>
                              </DropdownMenuItem>
                            ) : null}

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                              onClick={() => onDelete(item)}
                              variant="destructive"
                              className="cursor-pointer text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 size-4" />
                              <span>Hapus Bidang</span>
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
