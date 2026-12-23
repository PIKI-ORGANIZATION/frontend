import * as React from "react";
import { Column } from "@tanstack/react-table";
import { Check, ListFilter } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

export interface FacetedFilterOption {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  count?: number;
}

interface DataTableFacetedFilterProps<TData, TValue> {
  column?: Column<TData, TValue>;
  title?: string;
  options: FacetedFilterOption[];
  selectedValues?: Set<string>;
  onSelect?: (values: Set<string>) => void;
}

export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options,
  selectedValues: controlledSelectedValues,
  onSelect: controlledOnSelect,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const facets = column?.getFacetedUniqueValues();
  const isControlled = controlledSelectedValues !== undefined;
  const selectedValues = isControlled
    ? controlledSelectedValues
    : new Set((column?.getFilterValue() as string[]) || []);

  const handleSelect = (value: string) => {
    const next = new Set(selectedValues);
    if (next.has(value)) {
      next.delete(value);
    } else {
      next.add(value);
    }

    if (isControlled && controlledOnSelect) {
      controlledOnSelect(next);
    } else if (column) {
      const filterValues = Array.from(next);
      column.setFilterValue(filterValues.length ? filterValues : undefined);
    }
  };

  const handleClear = () => {
    if (isControlled && controlledOnSelect) {
      controlledOnSelect(new Set());
    } else if (column) {
      column.setFilterValue(undefined);
    }
  };

  const hasSelection = selectedValues.size > 0;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-10 rounded-xl px-3.5 text-[13.5px] font-medium transition-colors cursor-pointer",
              hasSelection
                ? "bg-primary/10 text-primary hover:bg-primary/15"
                : "bg-dashboard-surface text-foreground/85 hover:bg-muted/80 dark:border dark:border-border/50 dark:bg-muted/50",
            )}
          />
        }
      >
        <ListFilter className="mr-2 h-4 w-4 opacity-75" aria-hidden="true" />
        <span>{title}</span>
        {hasSelection && (
          <>
            <Separator orientation="vertical" className="mx-2 h-4 bg-primary/25" />
            <span className="inline-flex items-center rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground tabular-nums lg:hidden">
              {selectedValues.size}
            </span>
            <div className="hidden items-center gap-1 lg:flex">
              {selectedValues.size > 2 ? (
                <span className="inline-flex items-center rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
                  {selectedValues.size} dipilih
                </span>
              ) : (
                options
                  .filter((option) => selectedValues.has(option.value))
                  .map((option) => (
                    <span
                      key={option.value}
                      className="inline-flex items-center rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground"
                    >
                      {option.label}
                    </span>
                  ))
              )}
            </div>
          </>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-[210px] rounded-xl p-0" align="start">
        <Command>
          <CommandInput placeholder={`Cari ${title?.toLowerCase() || "opsi"}...`} />
          <CommandList>
            <CommandEmpty>Tidak ada hasil.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selectedValues.has(option.value);
                const count = option.count ?? facets?.get(option.value);
                return (
                  <CommandItem
                    key={option.value}
                    onSelect={() => handleSelect(option.value)}
                    className="cursor-pointer rounded-lg"
                  >
                    <div
                      className={cn(
                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "opacity-40 [&_svg]:invisible",
                      )}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    {option.icon && (
                      <option.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                    )}
                    <span className="text-[13px]">{option.label}</span>
                    {count !== undefined && (
                      <span className="ml-auto flex h-4 items-center justify-center font-mono text-xs tabular-nums text-muted-foreground">
                        {count}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {hasSelection && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={handleClear}
                    className="cursor-pointer justify-center text-center text-[13px] font-medium"
                  >
                    Reset Filter
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
