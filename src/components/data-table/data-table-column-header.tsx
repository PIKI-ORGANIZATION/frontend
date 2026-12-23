import { Column } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, EyeOff, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>;
  title: string;
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return (
      <div
        className={cn(
          "text-xs font-medium text-muted-foreground",
          className,
        )}
      >
        {title}
      </div>
    );
  }

  const sorted = column.getIsSorted();

  return (
    <div className={cn("flex items-center", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-description="Dapat diurutkan"
              className={cn(
                "-ml-2.5 h-8 rounded-lg px-2.5 cursor-pointer text-xs font-medium hover:bg-card/80 hover:text-foreground",
                sorted ? "text-foreground font-semibold" : "text-muted-foreground",
              )}
            />
          }
        >
          <span>{title}</span>
          {sorted === "desc" ? (
            <ArrowDown className="ml-1.5 h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : sorted === "asc" ? (
            <ArrowUp className="ml-1.5 h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <ArrowUpDown className="ml-1.5 h-3.5 w-3.5 opacity-45" aria-hidden="true" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={6}
          className="min-w-44 rounded-xl p-1"
        >
          <DropdownMenuItem
            className="cursor-pointer rounded-lg text-[13px]"
            onClick={() => column.toggleSorting(false)}
          >
            <ArrowUp className="mr-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            Urutkan Naik (A–Z)
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer rounded-lg text-[13px]"
            onClick={() => column.toggleSorting(true)}
          >
            <ArrowDown className="mr-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            Urutkan Turun (Z–A)
          </DropdownMenuItem>
          {sorted && (
            <DropdownMenuItem
              className="cursor-pointer rounded-lg text-[13px]"
              onClick={() => column.clearSorting()}
            >
              <RotateCcw className="mr-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Reset Urutan
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer rounded-lg text-[13px]"
            onClick={() => column.toggleVisibility(false)}
          >
            <EyeOff className="mr-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            Sembunyikan Kolom
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
