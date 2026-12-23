import React from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  isFetching?: boolean;
  className?: string;
}

export function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  isFetching = false,
  className,
}: PaginationControlsProps) {
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  const getPageNumbers = () => {
    const pages: Array<number | "..."> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else if (currentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, "...", totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      );
    } else {
      pages.push(
        1,
        "...",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "...",
        totalPages,
      );
    }
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div
      className={cn(
        "flex flex-col-reverse items-center justify-between gap-3 sm:flex-row",
        className,
      )}
    >
      <div className="text-[13px] text-muted-foreground tabular-nums">
        Menampilkan{" "}
        <strong className="font-semibold text-foreground">
          {start}–{end}
        </strong>{" "}
        dari{" "}
        <strong className="font-semibold text-foreground">
          {totalItems.toLocaleString("id-ID")}
        </strong>{" "}
        data
      </div>

      <div className="flex items-center justify-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:bg-dashboard-surface hover:text-foreground disabled:opacity-40 cursor-pointer"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1 || isFetching}
        >
          <ChevronLeft className="h-4 w-4 sm:mr-1" aria-hidden="true" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </Button>

        <div className="flex items-center gap-1">
          {pages.map((page, index) => {
            if (page === "...") {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 text-xs text-muted-foreground"
                >
                  ...
                </span>
              );
            }
            const isActive = page === currentPage;
            return (
              <Button
                key={`page-${page}`}
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  "h-8 w-8 rounded-full text-xs font-medium tabular-nums cursor-pointer transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                    : "text-muted-foreground hover:bg-dashboard-surface hover:text-foreground",
                )}
                onClick={() => onPageChange(page)}
                disabled={isFetching}
              >
                {page}
              </Button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:bg-dashboard-surface hover:text-foreground disabled:opacity-40 cursor-pointer"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={
            currentPage === totalPages || totalPages === 0 || isFetching
          }
        >
          <span className="hidden sm:inline">Selanjutnya</span>
          <ChevronRight className="h-4 w-4 sm:ml-1" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
