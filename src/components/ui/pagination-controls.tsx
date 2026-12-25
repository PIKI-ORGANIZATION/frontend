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
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 sm:flex-row",
        className,
      )}
    >
      <div className="text-[13px] text-muted-foreground tabular-nums">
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
            data ditemukan
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
        {onPageSizeChange ? (
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-muted-foreground">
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
        ) : null}

        <div className="font-mono text-[13px] font-medium text-foreground tabular-nums">
          Hal. {safeCurrentPage} / {safeTotalPages}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            className="hidden h-8 w-8 cursor-pointer rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 lg:flex"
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
            className="hidden h-8 w-8 cursor-pointer rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 lg:flex"
            onClick={() => onPageChange(safeTotalPages)}
            disabled={!canNext}
          >
            <span className="sr-only">Halaman Terakhir</span>
            <ChevronsRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
