"use client";

import * as React from "react";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { dashboardSelectTriggerClass } from "@/components/dashboard/ui/dashboard-primitives";
import { cn } from "@/lib/utils";

interface DatePickerFieldProps {
  id?: string;
  /** Nilai tanggal kalender murni dalam format `YYYY-MM-DD` (atau `""` jika kosong). */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  minDate?: Date;
  maxDate?: Date;
  startYear?: number;
  endYear?: number;
  className?: string;
}

function parseYmdToLocalDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return undefined;
  }
  return date;
}

function formatLocalDateToYmd(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Reusable DatePicker berbasis Popover + Calendar (react-day-picker).
 * Menggantikan `<input type="date">` bawaan browser agar konsisten dengan desain dashboard
 * dan bebas timezone drift dengan format `YYYY-MM-DD`.
 */
export function DatePickerField({
  id,
  value,
  onChange,
  onBlur,
  placeholder = "Pilih tanggal...",
  disabled = false,
  clearable = true,
  ariaInvalid = false,
  ariaDescribedBy,
  minDate,
  maxDate,
  startYear = 2010,
  endYear = 2035,
  className,
}: DatePickerFieldProps) {
  const [open, setOpen] = React.useState(false);
  const selectedDate = React.useMemo(() => parseYmdToLocalDate(value), [value]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) onBlur?.();
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      <Popover open={open} onOpenChange={handleOpenChange} modal={false}>
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="ghost"
              disabled={disabled}
              aria-invalid={ariaInvalid}
              aria-describedby={ariaDescribedBy}
              className={cn(
                dashboardSelectTriggerClass,
                "w-full cursor-pointer justify-between font-normal text-left",
                !selectedDate && "text-muted-foreground/80",
                clearable && selectedDate && "pr-16",
                ariaInvalid &&
                  "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
              )}
            >
              <span className="truncate">
                {selectedDate ? formatDisplayDate(selectedDate) : placeholder}
              </span>
              <CalendarIcon
                className="ml-2 size-4 shrink-0 text-muted-foreground/80"
                aria-hidden="true"
              />
            </Button>
          }
        />

        <PopoverContent
          className="w-auto rounded-2xl border border-black/[0.06] bg-card p-1 dark:border-border/60"
          align="start"
        >
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => {
              if (date) {
                onChange(formatLocalDateToYmd(date));
                setOpen(false);
                onBlur?.();
              }
            }}
            disabled={(date) => {
              if (minDate && date < minDate) return true;
              if (maxDate && date > maxDate) return true;
              return false;
            }}
            captionLayout="dropdown-years"
            defaultMonth={selectedDate || minDate || new Date()}
            startMonth={new Date(startYear, 0)}
            endMonth={new Date(endYear, 11)}
          />
        </PopoverContent>
      </Popover>

      {clearable && selectedDate && !disabled ? (
        <button
          type="button"
          aria-label="Hapus tanggal"
          onClick={() => {
            onChange("");
            onBlur?.();
          }}
          className="absolute right-9 top-1/2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
