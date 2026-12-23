"use client";

import { Table } from "@tanstack/react-table";
import { SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>;
  columnLabels?: Record<string, string>;
}

export function DataTableViewOptions<TData>({
  table,
  columnLabels,
}: DataTableViewOptionsProps<TData>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="ml-auto hidden h-10 rounded-xl bg-dashboard-surface px-3.5 text-[13.5px] font-medium text-foreground/85 hover:bg-muted/80 dark:border dark:border-border/50 dark:bg-muted/50 lg:flex cursor-pointer"
          />
        }
      >
        <SlidersHorizontal className="mr-2 h-4 w-4 opacity-75" aria-hidden="true" />
        <span>Kolom</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[190px] rounded-xl p-1">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
            Tampilan Kolom
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {table
            .getAllColumns()
            .filter(
              (column) =>
                typeof column.accessorFn !== "undefined" && column.getCanHide(),
            )
            .map((column) => {
              const label = columnLabels?.[column.id] ?? column.id;
              return (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  className="cursor-pointer rounded-lg text-[13px]"
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                >
                  {label}
                </DropdownMenuCheckboxItem>
              );
            })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
