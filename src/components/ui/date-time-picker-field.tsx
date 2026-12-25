"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { DatePickerField } from "@/components/ui/date-picker-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { dashboardSelectTriggerClass } from "@/components/dashboard/ui/dashboard-primitives";
import { cn } from "@/lib/utils";

interface DateTimePickerFieldProps {
  id?: string;
  /** Nilai ISO datetime string (atau `""` jika kosong). */
  value: string;
  onChange: (iso: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  minDate?: Date;
  /** Jam default (`HH:mm`) ketika tanggal dipilih pertama kali. */
  defaultTime?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, "0"),
);

const HOUR_ITEMS: Record<string, string> = Object.fromEntries(
  HOURS.map((h) => [h, h]),
);
const MINUTE_ITEMS: Record<string, string> = Object.fromEntries(
  MINUTES.map((m) => [m, m]),
);

function splitIsoToLocalParts(iso: string): {
  ymd: string;
  hour: string;
  minute: string;
} {
  if (!iso) return { ymd: "", hour: "", minute: "" };
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { ymd: "", hour: "", minute: "" };

  const pad = (n: number) => String(n).padStart(2, "0");
  const ymd = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const hour = pad(date.getHours());
  const rawMin = date.getMinutes();
  const snappedMin = Math.floor(rawMin / 5) * 5;
  const minute = pad(snappedMin);

  return { ymd, hour, minute };
}

function combineLocalPartsToIso(
  ymd: string,
  hour: string,
  minute: string,
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  const hh = Number(hour) || 0;
  const mm = Number(minute) || 0;
  const date = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

/**
 * Reusable non-native Date + Time picker berbasis DatePickerField (Calendar) + Select Jam/Menit.
 * Menggantikan `<input type="datetime-local">` bawaan browser agar konsisten di seluruh OS/browser.
 */
export function DateTimePickerField({
  id,
  value,
  onChange,
  onBlur,
  placeholder = "Pilih tanggal...",
  disabled = false,
  clearable = true,
  minDate,
  defaultTime = "09:00",
  ariaInvalid = false,
  ariaDescribedBy,
  className,
}: DateTimePickerFieldProps) {
  const { ymd, hour, minute } = React.useMemo(
    () => splitIsoToLocalParts(value),
    [value],
  );

  const [defaultHour, defaultMinute] = React.useMemo(() => {
    const [h = "09", m = "00"] = defaultTime.split(":");
    return [h.padStart(2, "0"), m.padStart(2, "0")];
  }, [defaultTime]);

  const handleDateChange = (nextYmd: string) => {
    if (!nextYmd) {
      onChange("");
      return;
    }
    const nextHour = hour || defaultHour;
    const nextMinute = minute || defaultMinute;
    onChange(combineLocalPartsToIso(nextYmd, nextHour, nextMinute));
  };

  const handleHourChange = (nextHour: string | null) => {
    if (!nextHour || !ymd) return;
    onChange(combineLocalPartsToIso(ymd, nextHour, minute || defaultMinute));
    onBlur?.();
  };

  const handleMinuteChange = (nextMinute: string | null) => {
    if (!nextMinute || !ymd) return;
    onChange(combineLocalPartsToIso(ymd, hour || defaultHour, nextMinute));
    onBlur?.();
  };

  const timeDisabled = disabled || !ymd;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center",
        className,
      )}
    >
      <DatePickerField
        id={id}
        value={ymd}
        onChange={handleDateChange}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        clearable={clearable}
        minDate={minDate}
        ariaInvalid={ariaInvalid}
        ariaDescribedBy={ariaDescribedBy}
        className="min-w-0 flex-1"
      />

      <div
        className={cn(
          "inline-flex shrink-0 items-center gap-1 rounded-xl border border-transparent bg-dashboard-surface px-2 dark:border-transparent dark:bg-dashboard-surface",
          timeDisabled && "opacity-60",
          ariaInvalid && "border-destructive/65 bg-destructive/[0.04]",
        )}
      >
        <Clock
          className="ml-1 size-3.5 shrink-0 text-muted-foreground/80"
          aria-hidden="true"
        />

        <Select
          items={HOUR_ITEMS}
          value={hour || defaultHour}
          disabled={timeDisabled}
          onValueChange={handleHourChange}
        >
          <SelectTrigger
            aria-label="Pilih jam"
            className={cn(
              dashboardSelectTriggerClass,
              "h-10 w-[64px] border-0 bg-transparent px-2 font-mono text-[13px] tabular-nums hover:bg-transparent dark:border-0 dark:bg-transparent",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {HOURS.map((h) => (
              <SelectItem
                key={h}
                value={h}
                className="font-mono text-xs tabular-nums"
              >
                {h}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span
          aria-hidden="true"
          className="font-mono text-xs text-muted-foreground select-none"
        >
          :
        </span>

        <Select
          items={MINUTE_ITEMS}
          value={minute || defaultMinute}
          disabled={timeDisabled}
          onValueChange={handleMinuteChange}
        >
          <SelectTrigger
            aria-label="Pilih menit"
            className={cn(
              dashboardSelectTriggerClass,
              "h-10 w-[64px] border-0 bg-transparent px-2 font-mono text-[13px] tabular-nums hover:bg-transparent dark:border-0 dark:bg-transparent",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {MINUTES.map((m) => (
              <SelectItem
                key={m}
                value={m}
                className="font-mono text-xs tabular-nums"
              >
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
