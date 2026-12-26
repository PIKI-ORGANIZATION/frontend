import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  selectedCount?: number;
  isFetching?: boolean;
  className?: string;
}

/**
 * Komponen pagination reusable tunggal untuk seluruh dashboard dan halaman publik.
 * Menyamakan tampilan dengan pagination tabel Anggota:
 * - Kiri: ringkasan total data / jumlah baris terpilih
 * - Kanan: pilihan Per halaman (opsional), indikator `Hal. X / Y`, dan 4 tombol navigasi bulat
 */
export function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 30, 50],
  selectedCount = 0,
  isFetching = false,
  className,
}: PaginationControlsProps) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages);
  const canPrevious = safeCurrentPage > 1 && !isFetching;
  const canNext = safeCurrentPage < safeTotalPages && !isFetching;

  const normalizedOptions = React.useMemo(() => {
    const set = new Set(pageSizeOptions);
    if (pageSize > 0) set.add(pageSize);
    return Array.from(set).sort((a, b) => a - b);
  }, [pageSizeOptions, pageSize]);

  return (
    <div className={cn("@container w-full", className)}>
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        {/* Baris 1 (Mobile/Tablet) / Kiri (Desktop): Total data + Indikator Hal. pada layar sempit */}
        <div className="flex items-center justify-between gap-3">
          <div className="text-[13px] text-muted-foreground tabular-nums whitespace-nowrap">
            {selectedCount > 0 ? (
              <span>
                <strong className="font-semibold text-foreground">
                  {selectedCount.toLocaleString("id-ID")}
                </strong>{" "}
                dari {totalItems.toLocaleString("id-ID")} baris terpilih
              </span>
            ) : (
              <span>
                Total{" "}
                <strong className="font-semibold text-foreground">
                  {totalItems.toLocaleString("id-ID")}
                </strong>{" "}
                data
                <span className="hidden @md:inline"> ditemukan</span>
              </span>
            )}
          </div>

          <div className="font-mono text-[13px] font-medium text-foreground tabular-nums whitespace-nowrap @2xl:hidden">
            Hal. {safeCurrentPage} / {safeTotalPages}
          </div>
        </div>

        {/* Baris 2 (Mobile/Tablet) / Kanan (Desktop): Per halaman + Hal. + Navigasi */}
        <div className="flex items-center justify-between gap-3 @2xl:justify-end @2xl:gap-5">
          {onPageSizeChange ? (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[13px] text-muted-foreground whitespace-nowrap">
                Per halaman
              </span>
              <Select
                value={`${pageSize}`}
                onValueChange={(value) => {
                  const next = Number(value);
                  if (Number.isFinite(next) && next > 0) {
                    onPageSizeChange(next);
                  }
                }}
                disabled={isFetching}
              >
                <SelectTrigger
                  size="sm"
                  aria-label="Jumlah data per halaman"
                  className="h-8 w-[68px] rounded-xl border-transparent bg-dashboard-surface text-xs font-medium tabular-nums dark:border-transparent dark:bg-dashboard-surface"
                >
                  <SelectValue placeholder={pageSize} />
                </SelectTrigger>
                <SelectContent side="top">
                  {normalizedOptions.map((option) => (
                    <SelectItem
                      key={option}
                      value={`${option}`}
                      className="font-mono text-xs tabular-nums"
                    >
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <span className="@2xl:hidden" aria-hidden="true" />
          )}

          <div className="hidden @2xl:block font-mono text-[13px] font-medium text-foreground tabular-nums whitespace-nowrap">
            Hal. {safeCurrentPage} / {safeTotalPages}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              type="button"
              variant="ghost"
              className="hidden h-8 w-8 cursor-pointer rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 @md:flex"
              onClick={() => onPageChange(1)}
              disabled={!canPrevious}
            >
              <span className="sr-only">Halaman Pertama</span>
              <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-8 w-8 cursor-pointer rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40"
              onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
              disabled={!canPrevious}
            >
              <span className="sr-only">Halaman Sebelumnya</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-8 w-8 cursor-pointer rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40"
              onClick={() =>
                onPageChange(Math.min(safeTotalPages, safeCurrentPage + 1))
              }
              disabled={!canNext}
            >
              <span className="sr-only">Halaman Selanjutnya</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="hidden h-8 w-8 cursor-pointer rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 @md:flex"
              onClick={() => onPageChange(safeTotalPages)}
              disabled={!canNext}
            >
              <span className="sr-only">Halaman Terakhir</span>
              <ChevronsRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
