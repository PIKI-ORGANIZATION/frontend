import { Table } from "@tanstack/react-table";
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

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  totalRows?: number;
  pageSizeOptions?: number[];
  className?: string;
}

export function DataTablePagination<TData>({
  table,
  totalRows,
  pageSizeOptions = [10, 20, 30, 50],
  className,
}: DataTablePaginationProps<TData>) {
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const totalCount = totalRows ?? table.getFilteredRowModel().rows.length;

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
              {selectedCount}
            </strong>{" "}
            dari {totalCount.toLocaleString("id-ID")} baris terpilih
          </span>
        ) : (
          <span>
            Total{" "}
            <strong className="font-semibold text-foreground">
              {totalCount.toLocaleString("id-ID")}
            </strong>{" "}
            data ditemukan
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
        <div className="flex items-center gap-2">
          <span className="text-[13px] text-muted-foreground">Per halaman</span>
          <Select
            value={`${table.getState().pagination.pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger
              size="sm"
              className="h-8 w-[68px] rounded-lg border-transparent bg-dashboard-surface text-xs font-medium tabular-nums dark:border-border/50 dark:bg-muted/50"
            >
              <SelectValue placeholder={table.getState().pagination.pageSize} />
            </SelectTrigger>
            <SelectContent side="top" className="rounded-xl">
              {pageSizeOptions.map((pageSize) => (
                <SelectItem
                  key={pageSize}
                  value={`${pageSize}`}
                  className="tabular-nums"
                >
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="text-[13px] font-medium text-foreground tabular-nums">
          Hal. {table.getState().pagination.pageIndex + 1} /{" "}
          {table.getPageCount() || 1}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            className="hidden h-8 w-8 rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 dark:bg-muted/50 lg:flex cursor-pointer"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Halaman Pertama</span>
            <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-8 w-8 rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 dark:bg-muted/50 cursor-pointer"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Halaman Sebelumnya</span>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-8 w-8 rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 dark:bg-muted/50 cursor-pointer"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Halaman Selanjutnya</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="hidden h-8 w-8 rounded-full bg-dashboard-surface p-0 text-muted-foreground hover:bg-muted/80 hover:text-foreground disabled:opacity-40 dark:bg-muted/50 lg:flex cursor-pointer"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Halaman Terakhir</span>
            <ChevronsRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
