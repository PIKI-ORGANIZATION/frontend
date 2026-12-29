"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Download,
  Loader2,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type {
  DemografiDpcOption,
  DemografiDpdOption,
  DemografiFilterOption,
  SatuDataDemografiFilter,
  SatuDataDemografiResponse,
} from "@/types/cms";
import { AGE_PRESET_RANGES } from "./satu-data.constants";

interface DemografiFilterBarProps {
  filters: SatuDataDemografiFilter;
  onChangeFilters: (next: SatuDataDemografiFilter) => void;
  data?: SatuDataDemografiResponse;
  isFetching?: boolean;
  canReadAnggota?: boolean;
  onOpenDrilldown?: () => void;
  onOpenExport?: () => void;
}

function toggleValue(list: string[] | undefined, value: string): string[] {
  const current = list ?? [];
  return current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value];
}

export function countActiveDemografiFilters(
  filters: SatuDataDemografiFilter,
): number {
  let count = 0;
  if (filters.pendidikanUuid?.length) count += 1;
  if (
    filters.usiaBelumDiisi ||
    filters.usiaMin !== undefined ||
    filters.usiaMax !== undefined
  ) {
    count += 1;
  }
  if (filters.bidangProfesiUuid?.length) count += 1;
  if (filters.pekerjaanUuid?.length) count += 1;
  if (filters.kodeProvinsi?.length || filters.kodeKabupaten?.length) count += 1;
  if (filters.statusKta?.length) count += 1;
  if (filters.statusKeanggotaan?.length) count += 1;
  if (filters.sumberPendaftaran?.length) count += 1;
  return count;
}

export function formatAgeRangeLabel(filters: SatuDataDemografiFilter): string {
  if (filters.usiaBelumDiisi) return "Belum diisi";
  if (filters.usiaMin !== undefined && filters.usiaMax !== undefined) {
    if (filters.usiaMin === 0) return `< ${filters.usiaMax + 1} th`;
    return `${filters.usiaMin}-${filters.usiaMax} th`;
  }
  if (filters.usiaMin !== undefined) return `${filters.usiaMin}+ th`;
  if (filters.usiaMax !== undefined) return `<= ${filters.usiaMax} th`;
  return "";
}

function summarizeSelectedLabels(
  values: string[],
  labelMap: Map<string, string>,
): string {
  if (values.length === 0) return "";
  if (values.length === 1) return labelMap.get(values[0]) ?? values[0];
  return `${values.length} dipilih`;
}

interface InlineFacetTokenProps {
  label: string;
  activeSummary: string;
  open: boolean;
  onClear?: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
  onOpenChange: (open: boolean) => void;
  contentClassName?: string;
}

/**
 * Kontrol filter 1-baris dengan token aktif inline (tidak perlu baris chip duplikat).
 * Saat aktif, tombol menampilkan "Label: Nilai" + tombol hapus (×) 1-klik di sisinya.
 */
function InlineFacetToken({
  label,
  activeSummary,
  open,
  onClear,
  icon,
  children,
  onOpenChange,
  contentClassName,
}: InlineFacetTokenProps) {
  const isActive = Boolean(activeSummary);

  return (
    <div
      className={cn(
        "inline-flex items-stretch overflow-hidden rounded-lg border transition-colors",
        isActive
          ? "border-primary/25 bg-primary/[0.08] dark:border-blue-400/30 dark:bg-blue-500/15"
          : "border-border/60 bg-background hover:border-border dark:border-white/[0.08] dark:bg-dashboard-surface",
      )}
    >
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger
          render={
            <button
              type="button"
              data-toolbar-item="true"
              className={cn(
                "inline-flex min-h-11 sm:min-h-9 cursor-pointer items-center gap-1.5 px-3 text-[13px] font-medium transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                isActive
                  ? "text-primary dark:text-blue-300"
                  : "text-foreground/85 hover:text-foreground",
              )}
            />
          }
        >
          {icon}
          <span
            className={cn(
              isActive && "font-normal text-foreground/70 dark:text-blue-200/80",
            )}
          >
            {label}
          </span>
          {isActive ? (
            <span className="max-w-[140px] truncate font-semibold text-primary dark:text-blue-300">
              {activeSummary}
            </span>
          ) : null}
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 opacity-65 transition-transform duration-150",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={8}
          className={cn(
            "w-72 max-w-[calc(100vw-2rem)] p-2.5",
            contentClassName,
          )}
        >
          {children}
        </PopoverContent>
      </Popover>

      {isActive && onClear ? (
        <button
          type="button"
          data-toolbar-item="true"
          onClick={onClear}
          aria-label={`Hapus filter ${label}`}
          className="inline-flex min-w-9 sm:min-w-8 cursor-pointer items-center justify-center border-l border-primary/20 text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring dark:border-blue-400/25 dark:text-blue-300 dark:hover:bg-blue-500 dark:hover:text-white"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

interface MultiSelectFacetProps {
  label: string;
  selected: string[];
  options: DemografiFilterOption[];
  onToggle: (value: string) => void;
  onClear: () => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

function MultiSelectFacet({
  label,
  selected,
  options,
  onToggle,
  onClear,
  searchable = false,
  searchPlaceholder = "Cari opsi...",
  emptyText = "Belum ada opsi tersedia.",
}: MultiSelectFacetProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const labelMap = useMemo(
    () => new Map(options.map((o) => [o.value, o.label])),
    [options],
  );
  const activeSummary = summarizeSelectedLabels(selected, labelMap);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <InlineFacetToken
      label={label}
      activeSummary={activeSummary}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      onClear={onClear}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        {selected.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer rounded px-1 py-0.5 text-[11.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
          >
            Hapus ({selected.length})
          </button>
        ) : null}
      </div>

      {searchable ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 rounded-lg border-0 bg-dashboard-surface pl-8 text-base sm:text-xs shadow-none"
          />
        </div>
      ) : null}

      <div
        role="group"
        aria-label={`Pilihan ${label}`}
        className="no-scrollbar max-h-60 space-y-0.5 overflow-y-auto overscroll-contain pt-0.5"
      >
        {filtered.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            {emptyText}
          </p>
        ) : (
          filtered.map((opt) => {
            const checked = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onToggle(opt.value)}
                className={cn(
                  "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  checked
                    ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                    : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                      checked
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card",
                    )}
                  >
                    {checked ? (
                      <Check className="size-3" strokeWidth={2.5} />
                    ) : null}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/65">
                  {opt.count.toLocaleString("id-ID")}
                </span>
              </button>
            );
          })
        )}
      </div>
    </InlineFacetToken>
  );
}

interface AgeFilterFacetProps {
  filters: SatuDataDemografiFilter;
  onApply: (
    next: Pick<
      SatuDataDemografiFilter,
      "usiaMin" | "usiaMax" | "usiaBelumDiisi"
    >,
  ) => void;
}

function AgeFilterFacet({ filters, onApply }: AgeFilterFacetProps) {
  const [open, setOpen] = useState(false);
  const [minText, setMinText] = useState("");
  const [maxText, setMaxText] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);

  const activeSummary = formatAgeRangeLabel(filters);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setMinText(filters.usiaMin !== undefined ? String(filters.usiaMin) : "");
      setMaxText(filters.usiaMax !== undefined ? String(filters.usiaMax) : "");
      setErrorText(null);
    }
  };

  const handleClear = () => {
    onApply({
      usiaMin: undefined,
      usiaMax: undefined,
      usiaBelumDiisi: false,
    });
    setMinText("");
    setMaxText("");
    setErrorText(null);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const minVal = minText.trim() === "" ? undefined : Number(minText.trim());
    const maxVal = maxText.trim() === "" ? undefined : Number(maxText.trim());

    if (
      (minVal !== undefined &&
        (!Number.isInteger(minVal) || minVal < 0 || minVal > 120)) ||
      (maxVal !== undefined &&
        (!Number.isInteger(maxVal) || maxVal < 0 || maxVal > 120))
    ) {
      setErrorText("Masukkan angka usia bulat antara 0 sampai 120 tahun.");
      return;
    }

    if (minVal !== undefined && maxVal !== undefined && minVal > maxVal) {
      setErrorText("Usia minimum tidak boleh lebih besar dari usia maksimum.");
      return;
    }

    setErrorText(null);
    onApply({
      usiaMin: minVal,
      usiaMax: maxVal,
      usiaBelumDiisi: false,
    });
    setOpen(false);
  };

  return (
    <InlineFacetToken
      label="Usia"
      activeSummary={activeSummary}
      open={open}
      onOpenChange={handleOpenChange}
      onClear={handleClear}
      contentClassName="w-80 p-3"
    >
      <div className="flex items-center justify-between pb-1">
        <span className="text-xs font-semibold text-foreground">
          Filter Rentang Usia
        </span>
        {activeSummary ? (
          <button
            type="button"
            onClick={handleClear}
            className="cursor-pointer rounded px-1 py-0.5 text-[11.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
          >
            Reset usia
          </button>
        ) : null}
      </div>

      <div
        className="grid grid-cols-3 gap-1.5"
        role="group"
        aria-label="Preset kelompok usia"
      >
        {AGE_PRESET_RANGES.map((preset) => {
          const isSelected =
            !filters.usiaBelumDiisi &&
            filters.usiaMin === preset.min &&
            filters.usiaMax === preset.max;
          return (
            <button
              key={preset.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                if (isSelected) {
                  handleClear();
                } else {
                  onApply({
                    usiaMin: preset.min,
                    usiaMax: preset.max,
                    usiaBelumDiisi: false,
                  });
                }
                setOpen(false);
              }}
              className={cn(
                "min-h-11 sm:min-h-8 cursor-pointer rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "bg-dashboard-surface text-foreground/85 hover:bg-muted dark:bg-muted/60",
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="my-1 h-px bg-border/60" />

      <form onSubmit={handleApplyCustom} className="space-y-2.5">
        <p className="text-[11.5px] font-medium text-foreground/75">
          Rentang khusus (tahun)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="demografi-usia-min"
              className="mb-1 block text-[11px] font-medium text-foreground/75"
            >
              Minimum
            </label>
            <Input
              id="demografi-usia-min"
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              placeholder="20"
              value={minText}
              onChange={(e) => {
                setMinText(e.target.value);
                if (errorText) setErrorText(null);
              }}
              className="h-10 rounded-lg border-0 bg-dashboard-surface text-base sm:text-sm shadow-none"
            />
          </div>
          <div>
            <label
              htmlFor="demografi-usia-max"
              className="mb-1 block text-[11px] font-medium text-foreground/75"
            >
              Maksimum
            </label>
            <Input
              id="demografi-usia-max"
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              placeholder="25"
              value={maxText}
              onChange={(e) => {
                setMaxText(e.target.value);
                if (errorText) setErrorText(null);
              }}
              className="h-10 rounded-lg border-0 bg-dashboard-surface text-base sm:text-sm shadow-none"
            />
          </div>
        </div>

        {errorText ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {errorText}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            aria-pressed={Boolean(filters.usiaBelumDiisi)}
            onClick={() => {
              onApply({
                usiaMin: undefined,
                usiaMax: undefined,
                usiaBelumDiisi: !filters.usiaBelumDiisi,
              });
              setOpen(false);
            }}
            className={cn(
              "min-h-10 sm:min-h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              filters.usiaBelumDiisi
                ? "bg-primary/12 text-primary dark:bg-blue-500/20 dark:text-blue-300"
                : "text-foreground/70 hover:text-foreground",
            )}
          >
            Tanggal lahir kosong
          </button>

          <Button
            type="submit"
            size="sm"
            className="min-h-10 sm:min-h-8 cursor-pointer rounded-lg px-4 text-xs font-medium"
          >
            Terapkan
          </Button>
        </div>
      </form>
    </InlineFacetToken>
  );
}

interface WilayahFilterFacetProps {
  tingkat: "DPP" | "DPD" | "DPC" | null;
  dpdOptions: DemografiDpdOption[];
  dpcOptions: DemografiDpcOption[];
  selectedProvinsi: string[];
  selectedKabupaten: string[];
  onToggleProvinsi: (kode: string) => void;
  onToggleKabupaten: (kode: string) => void;
  onClear: () => void;
}

function WilayahFilterFacet({
  tingkat,
  dpdOptions,
  dpcOptions,
  selectedProvinsi,
  selectedKabupaten,
  onToggleProvinsi,
  onToggleKabupaten,
  onClear,
}: WilayahFilterFacetProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"dpd" | "dpc">(
    tingkat === "DPD" ? "dpc" : "dpd",
  );
  const [query, setQuery] = useState("");

  const availableDpcs = useMemo(() => {
    if (tingkat === "DPD") return dpcOptions;
    if (selectedProvinsi.length > 0) {
      return dpdOptions
        .filter((d) => selectedProvinsi.includes(d.kodeProvinsi))
        .flatMap((d) => d.dpcList);
    }
    return dpdOptions.flatMap((d) => d.dpcList);
  }, [tingkat, dpcOptions, dpdOptions, selectedProvinsi]);

  const filteredDpd = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dpdOptions;
    return dpdOptions.filter((d) => d.nama.toLowerCase().includes(q));
  }, [dpdOptions, query]);

  const filteredDpc = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableDpcs;
    return availableDpcs.filter((c) => c.nama.toLowerCase().includes(q));
  }, [availableDpcs, query]);

  const activeSummary = useMemo(() => {
    const total = selectedProvinsi.length + selectedKabupaten.length;
    if (total === 0) return "";
    if (selectedKabupaten.length === 1 && selectedProvinsi.length === 0) {
      const found = availableDpcs.find(
        (c) => c.kodeKabupaten === selectedKabupaten[0],
      );
      return found?.nama ?? "1 DPC";
    }
    if (selectedProvinsi.length === 1 && selectedKabupaten.length === 0) {
      const found = dpdOptions.find(
        (d) => d.kodeProvinsi === selectedProvinsi[0],
      );
      return found?.nama ?? "1 DPD";
    }
    return `${total} wilayah`;
  }, [selectedProvinsi, selectedKabupaten, availableDpcs, dpdOptions]);

  if (tingkat === "DPC") return null;

  return (
    <InlineFacetToken
      label={tingkat === "DPD" ? "Wilayah DPC" : "Wilayah"}
      activeSummary={activeSummary}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      onClear={onClear}
      contentClassName="w-80 p-2.5"
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-xs font-semibold text-foreground">
          {tingkat === "DPD" ? "Filter DPC Provinsi" : "Filter Wilayah"}
        </span>
        {activeSummary ? (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer rounded px-1 py-0.5 text-[11.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
          >
            Hapus
          </button>
        ) : null}
      </div>

      {tingkat === "DPP" ? (
        <div
          className="grid grid-cols-2 gap-1 rounded-lg bg-dashboard-surface p-1"
          role="group"
          aria-label="Pilih tingkat wilayah"
        >
          <button
            type="button"
            aria-pressed={mode === "dpd"}
            onClick={() => {
              setMode("dpd");
              setQuery("");
            }}
            className={cn(
              "min-h-9 sm:min-h-8 cursor-pointer rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mode === "dpd"
                ? "bg-card text-foreground shadow-xs"
                : "text-foreground/70 hover:text-foreground",
            )}
          >
            DPD ({selectedProvinsi.length})
          </button>
          <button
            type="button"
            aria-pressed={mode === "dpc"}
            onClick={() => {
              setMode("dpc");
              setQuery("");
            }}
            className={cn(
              "min-h-9 sm:min-h-8 cursor-pointer rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mode === "dpc"
                ? "bg-card text-foreground shadow-xs"
                : "text-foreground/70 hover:text-foreground",
            )}
          >
            DPC ({selectedKabupaten.length})
          </button>
        </div>
      ) : null}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            mode === "dpd" && tingkat === "DPP"
              ? "Cari provinsi DPD..."
              : "Cari kabupaten / kota DPC..."
          }
          className="h-9 rounded-lg border-0 bg-dashboard-surface pl-8 text-base sm:text-xs shadow-none"
        />
      </div>

      <div className="no-scrollbar max-h-60 space-y-0.5 overflow-y-auto overscroll-contain">
        {mode === "dpd" && tingkat === "DPP" ? (
          filteredDpd.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">
              Provinsi tidak ditemukan.
            </p>
          ) : (
            filteredDpd.map((dpd) => {
              const checked = selectedProvinsi.includes(dpd.kodeProvinsi);
              return (
                <button
                  key={dpd.kodeProvinsi}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onToggleProvinsi(dpd.kodeProvinsi)}
                  className={cn(
                    "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    checked
                      ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                      : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card",
                      )}
                    >
                      {checked ? (
                        <Check className="size-3" strokeWidth={2.5} />
                      ) : null}
                    </span>
                    <span className="truncate">{dpd.nama}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/65">
                    {dpd.count.toLocaleString("id-ID")}
                  </span>
                </button>
              );
            })
          )
        ) : filteredDpc.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            Kabupaten / kota tidak ditemukan.
          </p>
        ) : (
          filteredDpc.map((dpc) => {
            const checked = selectedKabupaten.includes(dpc.kodeKabupaten);
            return (
              <button
                key={dpc.kodeKabupaten}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onToggleKabupaten(dpc.kodeKabupaten)}
                className={cn(
                  "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  checked
                    ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                    : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                      checked
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card",
                    )}
                  >
                    {checked ? (
                      <Check className="size-3" strokeWidth={2.5} />
                    ) : null}
                  </span>
                  <span className="truncate">{dpc.nama}</span>
                </span>
                <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/65">
                  {dpc.count.toLocaleString("id-ID")}
                </span>
              </button>
            );
          })
        )}
      </div>
    </InlineFacetToken>
  );
}

export function DemografiFilterBar({
  filters,
  onChangeFilters,
  data,
  isFetching = false,
  canReadAnggota = false,
  onOpenDrilldown,
  onOpenExport,
}: DemografiFilterBarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);

  const opts = data?.filterOptions;
  const ringkasan = data?.ringkasan;
  const activeFilterGroups = countActiveDemografiFilters(filters);

  // Roving keyboard navigation pada role="toolbar" (ArrowLeft / ArrowRight / Home / End)
  const handleToolbarKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      !["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key) ||
      !toolbarRef.current
    ) {
      return;
    }
    const items = Array.from(
      toolbarRef.current.querySelectorAll<HTMLButtonElement>(
        'button[data-toolbar-item="true"]:not(:disabled)',
      ),
    );
    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (currentIndex === -1 || items.length === 0) return;

    e.preventDefault();
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight") nextIndex = (currentIndex + 1) % items.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = items.length - 1;

    items[nextIndex]?.focus();
  };

  const sortedPekerjaanOptions = useMemo(() => {
    const raw = opts?.pekerjaan ?? [];
    const profSet = new Set(filters.bidangProfesiUuid ?? []);
    if (profSet.size === 0) return raw;
    return [...raw].sort((a, b) => {
      const aMatch =
        a.bidangProfesiUuid && profSet.has(a.bidangProfesiUuid) ? 0 : 1;
      const bMatch =
        b.bidangProfesiUuid && profSet.has(b.bidangProfesiUuid) ? 0 : 1;
      return aMatch - bMatch || b.count - a.count;
    });
  }, [opts?.pekerjaan, filters.bidangProfesiUuid]);

  const totalPopulasi = ringkasan?.totalPopulasi ?? 0;
  const totalTersaring = ringkasan?.totalTersaring ?? 0;
  const persentase = ringkasan?.persentasePopulasi ?? 0;
  const ktaAktif = ringkasan?.ktaAktifTersaring ?? 0;

  return (
    <section
      aria-label="Filter dan ringkasan segmen demografi anggota"
      className="rounded-2xl border border-black/[0.04] bg-card p-4 sm:p-5 dark:border-transparent"
    >
      {/* Row 1: Single-Row Inline Facet Toolbar (tanpa baris chip duplikat) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label="Filter analitik demografi anggota"
          onKeyDown={handleToolbarKeyDown}
          className="flex flex-wrap items-center gap-2"
        >
          <MultiSelectFacet
            label="Pendidikan"
            selected={filters.pendidikanUuid ?? []}
            options={opts?.pendidikan ?? []}
            onToggle={(v) =>
              onChangeFilters({
                ...filters,
                pendidikanUuid: toggleValue(filters.pendidikanUuid, v),
              })
            }
            onClear={() => onChangeFilters({ ...filters, pendidikanUuid: [] })}
          />

          <AgeFilterFacet
            filters={filters}
            onApply={(ageNext) => onChangeFilters({ ...filters, ...ageNext })}
          />

          <MultiSelectFacet
            label="Profesi"
            selected={filters.bidangProfesiUuid ?? []}
            options={opts?.bidangProfesi ?? []}
            searchable
            searchPlaceholder="Cari bidang profesi..."
            onToggle={(v) =>
              onChangeFilters({
                ...filters,
                bidangProfesiUuid: toggleValue(filters.bidangProfesiUuid, v),
              })
            }
            onClear={() =>
              onChangeFilters({ ...filters, bidangProfesiUuid: [] })
            }
          />

          <MultiSelectFacet
            label="Pekerjaan Spesifik"
            selected={filters.pekerjaanUuid ?? []}
            options={sortedPekerjaanOptions}
            searchable
            searchPlaceholder="Cari jenis pekerjaan..."
            emptyText="Pekerjaan tidak ditemukan."
            onToggle={(v) =>
              onChangeFilters({
                ...filters,
                pekerjaanUuid: toggleValue(filters.pekerjaanUuid, v),
              })
            }
            onClear={() =>
              onChangeFilters({ ...filters, pekerjaanUuid: [] })
            }
          />

          <WilayahFilterFacet
            tingkat={data?.tingkat ?? null}
            dpdOptions={opts?.dpd ?? []}
            dpcOptions={opts?.dpc ?? []}
            selectedProvinsi={filters.kodeProvinsi ?? []}
            selectedKabupaten={filters.kodeKabupaten ?? []}
            onToggleProvinsi={(kode) =>
              onChangeFilters({
                ...filters,
                kodeProvinsi: toggleValue(filters.kodeProvinsi, kode),
              })
            }
            onToggleKabupaten={(kode) =>
              onChangeFilters({
                ...filters,
                kodeKabupaten: toggleValue(filters.kodeKabupaten, kode),
              })
            }
            onClear={() =>
              onChangeFilters({
                ...filters,
                kodeProvinsi: [],
                kodeKabupaten: [],
              })
            }
          />

          {activeFilterGroups > 0 ? (
            <button
              type="button"
              data-toolbar-item="true"
              onClick={() => onChangeFilters({})}
              className="inline-flex min-h-11 sm:min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-foreground/75 transition-colors hover:bg-dashboard-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Row 2: Live Segment Hero Strip (Focal Point + Proporsi Visual + Aksi) */}
      <div className="mt-4 flex flex-col gap-4 border-t border-border/40 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          <div className="flex items-baseline gap-2">
            {isFetching ? (
              <Loader2
                className="size-4 animate-spin self-center text-primary dark:text-blue-400"
                aria-hidden="true"
              />
            ) : null}
            <span className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-[28px] leading-none">
              {totalTersaring.toLocaleString("id-ID")}
            </span>
            <span className="text-[13px] text-foreground/70">
              dari{" "}
              <span className="font-mono font-medium tabular-nums text-foreground">
                {totalPopulasi.toLocaleString("id-ID")}
              </span>{" "}
              anggota
            </span>
          </div>

          {totalPopulasi > 0 ? (
            <div className="flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="h-1.5 w-24 overflow-hidden rounded-full bg-dashboard-surface dark:bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-blue-400"
                  style={{ width: `${Math.min(100, Math.max(persentase > 0 ? 3 : 0, persentase))}%` }}
                />
              </div>
              <span className="font-mono text-xs font-medium tabular-nums text-foreground/75">
                {persentase.toLocaleString("id-ID")}%
              </span>
            </div>
          ) : null}

          <span className="hidden h-4 w-px bg-border/60 md:inline-block" aria-hidden="true" />

          <span className="text-xs text-foreground/70">
            KTA aktif:{" "}
            <strong className="font-mono font-semibold tabular-nums text-foreground">
              {ktaAktif.toLocaleString("id-ID")}
            </strong>
          </span>
        </div>

        {canReadAnggota ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={totalTersaring === 0}
              onClick={onOpenDrilldown}
              className="min-h-11 sm:min-h-9 cursor-pointer gap-1.5 rounded-lg border border-border/60 bg-background px-3.5 text-xs font-medium text-foreground hover:bg-dashboard-surface disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.08] dark:bg-dashboard-surface"
            >
              <Users className="size-3.5" aria-hidden="true" />
              <span>
                Lihat Daftar ({totalTersaring.toLocaleString("id-ID")})
              </span>
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={totalTersaring === 0}
              onClick={onOpenExport}
              className="min-h-11 sm:min-h-9 cursor-pointer gap-1.5 rounded-lg px-4 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>
                {activeFilterGroups > 0 ? "Export Segmen" : "Export Anggota"}
              </span>
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
