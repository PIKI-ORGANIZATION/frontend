"use client";

import { AlertCircle, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import { cn } from "@/lib/utils";
import {
  BIDANG_PROFESI_ICON_OPTIONS,
  BidangProfesiIcon,
} from "./bidang-profesi.constants";

interface BidangProfesiIconPickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  disabled?: boolean;
}

export function BidangProfesiIconPicker({
  id = "bidang-profesi-ikon",
  value,
  onChange,
  onBlur,
  error,
  disabled = false,
}: BidangProfesiIconPickerProps) {
  const normalizedValue = value.trim().toLowerCase();
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-foreground">
        Ikon Bidang{" "}
        <span className="font-normal text-muted-foreground">(opsional)</span>
      </Label>

      {/* Input & live preview */}
      <div className="flex items-center gap-2.5">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-black/[0.06] bg-muted/40 text-primary dark:border-transparent dark:bg-muted/25"
          aria-hidden="true"
        >
          <BidangProfesiIcon ikon={value} className="size-4.5" />
        </div>
        <div className="relative flex-1">
          <Input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled}
            placeholder="Nama ikon Lucide (mis. Cpu) atau URL gambar"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              dashboardInputClass,
              "pr-8 font-mono text-[13px]",
              error &&
                "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
            )}
          />
          {value.trim() && !disabled ? (
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Hapus ikon"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-destructive"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Pilih preset ikon di bawah atau masukkan nama ikon Lucide / URL ikon.
        </p>
      )}

      {/* Curated icon preset grid */}
      <div
        role="group"
        aria-label="Pilihan ikon bidang profesi"
        className="grid grid-cols-5 gap-1.5 pt-1"
      >
        {BIDANG_PROFESI_ICON_OPTIONS.map((option) => {
          const IconComp = option.icon;
          const isSelected = normalizedValue === option.name.toLowerCase();
          return (
            <button
              key={option.name}
              type="button"
              disabled={disabled}
              onClick={() => onChange(isSelected ? "" : option.name)}
              title={`${option.label} (${option.name})`}
              aria-label={`${option.label} (${option.name})`}
              aria-pressed={isSelected}
              className={cn(
                "flex h-9 items-center justify-center rounded-xl border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                isSelected
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-black/[0.06] bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground dark:border-transparent",
              )}
            >
              <IconComp className="size-4" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
