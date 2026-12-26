"use client";

import * as React from "react";
import { Table } from "@tanstack/react-table";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { DataTableViewOptions } from "./data-table-view-options";

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  children?: React.ReactNode;
  isFiltered?: boolean;
  onResetFilters?: () => void;
  columnLabels?: Record<string, string>;
  className?: string;
}

export function DataTableToolbar<TData>({
  table,
  searchPlaceholder = "Cari data...",
  searchValue,
  onSearchChange,
  children,
  isFiltered,
  onResetFilters,
  columnLabels,
  className,
}: DataTableToolbarProps<TData>) {
  const hasFilter = isFiltered ?? Boolean(searchValue && searchValue.length > 0);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between",
        className,
      )}
    >
      <div className="flex flex-1 flex-wrap items-center gap-2.5 w-full min-w-0">
        {onSearchChange !== undefined ? (
          <div className="relative w-full @lg:w-[240px] @3xl:w-[280px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder={searchPlaceholder}
              value={searchValue ?? ""}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-9 pr-3 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
            />
          </div>
        ) : null}

        {children}

        {hasFilter && onResetFilters && (
          <Button
            type="button"
            variant="ghost"
            onClick={onResetFilters}
            className="h-10 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-dashboard-surface hover:text-foreground cursor-pointer"
          >
            <span>Reset</span>
            <X className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 self-end @2xl:self-auto shrink-0">
        <DataTableViewOptions table={table} columnLabels={columnLabels} />
      </div>
    </div>
  );
}
