"use client";

import React, { useMemo, useState } from "react";
import { Building2, Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface WilayahProvinsiOption {
  kodeProvinsi: string;
  nama: string;
  count?: number;
}

export interface CabangDpcOption {
  kodeKabupaten: string;
  nama: string;
  kodeProvinsi?: string;
  namaDpd?: string;
  count?: number;
}

export interface CabangDpdOption {
  kodeProvinsi: string;
  nama: string;
  count?: number;
  dpcList?: CabangDpcOption[];
}

export interface CabangEntityItem {
  uuid: string;
  namaCabang: string;
  provinsi?: string | null;
  kabupatenKota?: string | null;
  isCabang?: boolean;
  dpdId?: string | null;
  dpcId?: number | null;
}

export interface InlineFilterTokenProps {
  label: string;
  activeSummary: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClear?: () => void;
  icon?: React.ReactNode;
  size?: "sm" | "md";
  triggerVariant?: "outline" | "surface";
  contentClassName?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Kontrol filter 1-baris dengan token aktif inline + tombol hapus (×) 1-klik.
 * Dipakai bersama oleh Satu Data, menu Keanggotaan, dan daftar CMS.
 */
export function InlineFilterToken({
  label,
  activeSummary,
  open,
  onOpenChange,
  onClear,
  icon,
  size = "sm",
  triggerVariant = "outline",
  contentClassName,
  className,
  children,
}: InlineFilterTokenProps) {
  const isActive = Boolean(activeSummary);
  const isMd = size === "md";

  return (
    <div
      className={cn(
        "inline-flex items-stretch overflow-hidden border transition-colors",
        isMd ? "rounded-xl" : "rounded-lg",
        isActive
          ? "border-primary/25 bg-primary/[0.08] dark:border-blue-400/30 dark:bg-blue-500/15"
          : triggerVariant === "surface"
            ? "border-transparent bg-dashboard-surface hover:bg-muted/80 dark:border-transparent dark:bg-dashboard-surface"
            : "border-border/60 bg-background hover:border-border dark:border-white/[0.08] dark:bg-dashboard-surface",
        className,
      )}
    >
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger
          render={
            <button
              type="button"
              data-toolbar-item="true"
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                isMd
                  ? "min-h-11 sm:min-h-10 px-3.5 text-[13.5px]"
                  : "min-h-11 sm:min-h-9 px-3 text-[13px]",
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
              isActive &&
                "font-normal text-foreground/70 dark:text-blue-200/80",
            )}
          >
            {label}
          </span>
          {isActive ? (
            <span className="max-w-[150px] truncate font-semibold text-primary dark:text-blue-300">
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
            "w-80 max-w-[calc(100vw-2rem)] p-2.5",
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

interface WilayahFilterPopoverProps {
  options: WilayahProvinsiOption[];
  selected: string[];
  onToggle: (kodeProvinsi: string) => void;
  onClear: () => void;
  /** true untuk multi-pilih (Satu Data), false untuk pilih tunggal (halaman lain). */
  multiple?: boolean;
  size?: "sm" | "md";
  triggerVariant?: "outline" | "surface";
  showIcon?: boolean;
  className?: string;
}

/**
 * Filter Wilayah (Provinsi) dengan pencarian.
 * Mendukung mode multi-pilih (`multiple=true`) dan pilih tunggal (`multiple=false`).
 */
export function WilayahFilterPopover({
  options,
  selected,
  onToggle,
  onClear,
  multiple = true,
  size = "sm",
  triggerVariant = "outline",
  showIcon = false,
  className,
}: WilayahFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.nama.toLowerCase().includes(q) ||
        opt.kodeProvinsi.toLowerCase().includes(q),
    );
  }, [options, query]);

  const activeSummary = useMemo(() => {
    if (selected.length === 0) return "";
    if (selected.length === 1 || !multiple) {
      const found = options.find((o) => o.kodeProvinsi === selected[0]);
      return found?.nama ?? "1 provinsi";
    }
    return `${selected.length} provinsi`;
  }, [selected, options, multiple]);

  return (
    <InlineFilterToken
      label="Wilayah"
      activeSummary={activeSummary}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      onClear={onClear}
      icon={
        showIcon ? (
          <MapPin
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        ) : undefined
      }
      size={size}
      triggerVariant={triggerVariant}
      className={className}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-xs font-semibold text-foreground">
          Filter Wilayah
        </span>
        {activeSummary ? (
          <button
            type="button"
            onClick={() => {
              onClear();
              if (!multiple) setOpen(false);
            }}
            className="cursor-pointer rounded px-1 py-0.5 text-[11.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
          >
            Hapus
          </button>
        ) : null}
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari provinsi..."
          className="h-9 rounded-lg border-0 bg-dashboard-surface pl-8 text-base sm:text-xs shadow-none"
        />
      </div>

      <div className="no-scrollbar max-h-60 space-y-0.5 overflow-y-auto overscroll-contain">
        {filtered.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            Provinsi tidak ditemukan.
          </p>
        ) : (
          filtered.map((prov) => {
            const checked = selected.includes(prov.kodeProvinsi);
            return (
              <button
                key={prov.kodeProvinsi}
                type="button"
                role={multiple ? "checkbox" : "option"}
                aria-checked={multiple ? checked : undefined}
                aria-selected={multiple ? undefined : checked}
                onClick={() => {
                  onToggle(prov.kodeProvinsi);
                  if (!multiple) setOpen(false);
                }}
                className={cn(
                  "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  checked
                    ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                    : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {multiple ? (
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
                  ) : null}
                  <span className="truncate">{prov.nama}</span>
                </span>
                {prov.count !== undefined ? (
                  <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/65">
                    {prov.count.toLocaleString("id-ID")}
                  </span>
                ) : !multiple && checked ? (
                  <Check
                    className="size-3.5 shrink-0 text-primary dark:text-blue-400"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </InlineFilterToken>
  );
}

interface CabangFilterPopoverProps {
  tingkat: "DPP" | "DPD" | "DPC" | null;
  dpdOptions: CabangDpdOption[];
  dpcOptions: CabangDpcOption[];
  selectedDpd: string[];
  selectedDpc: string[];
  onToggleDpd: (kodeProvinsi: string) => void;
  onToggleDpc: (kodeKabupaten: string) => void;
  onClear: () => void;
  /** true untuk multi-pilih (Satu Data), false untuk pilih tunggal (halaman lain). */
  multiple?: boolean;
  size?: "sm" | "md";
  triggerVariant?: "outline" | "surface";
  showIcon?: boolean;
  className?: string;
}

/**
 * Filter Cabang (DPD / DPC) dengan tab pemisah DPD dan DPC serta pencarian.
 * Untuk admin DPD, langsung menampilkan daftar DPC pada provinsi terkait.
 * Untuk admin DPC, komponen tidak dirender karena sudah terkunci pada DPC miliknya.
 */
export function CabangFilterPopover({
  tingkat,
  dpdOptions,
  dpcOptions,
  selectedDpd,
  selectedDpc,
  onToggleDpd,
  onToggleDpc,
  onClear,
  multiple = true,
  size = "sm",
  triggerVariant = "outline",
  showIcon = false,
  className,
}: CabangFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"dpd" | "dpc">(
    tingkat === "DPD" ? "dpc" : "dpd",
  );
  const [query, setQuery] = useState("");

  const isDppScope = tingkat === "DPP";
  const effectiveMode: "dpd" | "dpc" = isDppScope ? mode : "dpc";

  const availableDpcs = useMemo(() => {
    if (!isDppScope) return dpcOptions;

    const flatFromDpd = dpdOptions.flatMap((d) =>
      (d.dpcList ?? []).map((c) => ({
        ...c,
        kodeProvinsi: c.kodeProvinsi ?? d.kodeProvinsi,
        namaDpd: c.namaDpd ?? d.nama,
      })),
    );
    const source = dpcOptions.length > 0 ? dpcOptions : flatFromDpd;

    // Pada mode multi-filter (Satu Data), DPD terpilih dapat mempersempit opsi DPC.
    // Pada mode pilih tunggal, tampilkan seluruh DPC agar mudah berpindah dari DPD ke DPC mana pun.
    if (multiple && selectedDpd.length > 0) {
      const scoped = source.filter(
        (c) => c.kodeProvinsi && selectedDpd.includes(c.kodeProvinsi),
      );
      if (scoped.length > 0) return scoped;
    }
    return source;
  }, [isDppScope, dpcOptions, dpdOptions, selectedDpd, multiple]);

  const filteredDpd = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dpdOptions;
    return dpdOptions.filter(
      (d) =>
        d.nama.toLowerCase().includes(q) ||
        d.kodeProvinsi.toLowerCase().includes(q),
    );
  }, [dpdOptions, query]);

  const filteredDpc = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableDpcs;
    return availableDpcs.filter(
      (c) =>
        c.nama.toLowerCase().includes(q) ||
        (c.namaDpd?.toLowerCase().includes(q) ?? false) ||
        c.kodeKabupaten.toLowerCase().includes(q),
    );
  }, [availableDpcs, query]);

  const activeSummary = useMemo(() => {
    const total = selectedDpd.length + selectedDpc.length;
    if (total === 0) return "";
    if (selectedDpc.length === 1 && selectedDpd.length === 0) {
      const allDpcs =
        dpcOptions.length > 0
          ? dpcOptions
          : dpdOptions.flatMap((d) => d.dpcList ?? []);
      const found = allDpcs.find((c) => c.kodeKabupaten === selectedDpc[0]);
      return found?.nama ?? "1 DPC";
    }
    if (selectedDpd.length === 1 && selectedDpc.length === 0) {
      const found = dpdOptions.find((d) => d.kodeProvinsi === selectedDpd[0]);
      return found ? `DPD ${found.nama}` : "1 DPD";
    }
    return `${total} cabang`;
  }, [selectedDpd, selectedDpc, dpcOptions, dpdOptions]);

  if (tingkat === "DPC") return null;

  return (
    <InlineFilterToken
      label={isDppScope ? "Cabang" : "Cabang DPC"}
      activeSummary={activeSummary}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next && !multiple && isDppScope) {
          if (selectedDpc.length > 0) setMode("dpc");
          else if (selectedDpd.length > 0) setMode("dpd");
        }
        if (!next) setQuery("");
      }}
      onClear={onClear}
      icon={
        showIcon ? (
          <Building2
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        ) : undefined
      }
      size={size}
      triggerVariant={triggerVariant}
      className={className}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-xs font-semibold text-foreground">
          {isDppScope ? "Filter Cabang" : "Filter Cabang DPC"}
        </span>
        {activeSummary ? (
          <button
            type="button"
            onClick={() => {
              onClear();
              if (!multiple) setOpen(false);
            }}
            className="cursor-pointer rounded px-1 py-0.5 text-[11.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
          >
            Hapus
          </button>
        ) : null}
      </div>

      {isDppScope ? (
        <div
          className="grid grid-cols-2 gap-1 rounded-lg bg-dashboard-surface p-1"
          role="group"
          aria-label="Pilih tingkat cabang"
        >
          <button
            type="button"
            aria-pressed={effectiveMode === "dpd"}
            onClick={() => {
              setMode("dpd");
              setQuery("");
            }}
            className={cn(
              "inline-flex min-h-9 sm:min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              effectiveMode === "dpd"
                ? "bg-card text-foreground shadow-xs"
                : "text-foreground/70 hover:text-foreground",
            )}
          >
            <span>{multiple ? `DPD (${selectedDpd.length})` : "DPD"}</span>
            {!multiple && selectedDpd.length > 0 ? (
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary dark:bg-blue-400"
              />
            ) : null}
          </button>
          <button
            type="button"
            aria-pressed={effectiveMode === "dpc"}
            onClick={() => {
              setMode("dpc");
              setQuery("");
            }}
            className={cn(
              "inline-flex min-h-9 sm:min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              effectiveMode === "dpc"
                ? "bg-card text-foreground shadow-xs"
                : "text-foreground/70 hover:text-foreground",
            )}
          >
            <span>{multiple ? `DPC (${selectedDpc.length})` : "DPC"}</span>
            {!multiple && selectedDpc.length > 0 ? (
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary dark:bg-blue-400"
              />
            ) : null}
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
            effectiveMode === "dpd" ? "Cari cabang DPD..." : "Cari cabang DPC..."
          }
          className="h-9 rounded-lg border-0 bg-dashboard-surface pl-8 text-base sm:text-xs shadow-none"
        />
      </div>

      <div className="no-scrollbar max-h-60 space-y-0.5 overflow-y-auto overscroll-contain">
        {effectiveMode === "dpd" ? (
          filteredDpd.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">
              Cabang DPD tidak ditemukan.
            </p>
          ) : (
            filteredDpd.map((dpd) => {
              const checked = selectedDpd.includes(dpd.kodeProvinsi);
              return (
                <button
                  key={dpd.kodeProvinsi}
                  type="button"
                  role={multiple ? "checkbox" : "option"}
                  aria-checked={multiple ? checked : undefined}
                  aria-selected={multiple ? undefined : checked}
                  onClick={() => {
                    onToggleDpd(dpd.kodeProvinsi);
                    if (!multiple) setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    checked
                      ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                      : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {multiple ? (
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
                    ) : null}
                    <span className="truncate">{dpd.nama}</span>
                  </span>
                  {dpd.count !== undefined ? (
                    <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/65">
                      {dpd.count.toLocaleString("id-ID")}
                    </span>
                  ) : !multiple && checked ? (
                    <Check
                      className="size-3.5 shrink-0 text-primary dark:text-blue-400"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })
          )
        ) : filteredDpc.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            Cabang DPC tidak ditemukan.
          </p>
        ) : (
          filteredDpc.map((dpc) => {
            const checked = selectedDpc.includes(dpc.kodeKabupaten);
            return (
              <button
                key={dpc.kodeKabupaten}
                type="button"
                role={multiple ? "checkbox" : "option"}
                aria-checked={multiple ? checked : undefined}
                aria-selected={multiple ? undefined : checked}
                onClick={() => {
                  onToggleDpc(dpc.kodeKabupaten);
                  if (!multiple) setOpen(false);
                }}
                className={cn(
                  "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  checked
                    ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                    : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {multiple ? (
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
                  ) : null}
                  <span className="min-w-0">
                    <span className="block truncate">{dpc.nama}</span>
                    {dpc.count === undefined && dpc.namaDpd ? (
                      <span className="block truncate text-[11px] font-normal text-muted-foreground">
                        DPD {dpc.namaDpd}
                      </span>
                    ) : null}
                  </span>
                </span>
                {dpc.count !== undefined ? (
                  <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground/65">
                    {dpc.count.toLocaleString("id-ID")}
                  </span>
                ) : !multiple && checked ? (
                  <Check
                    className="size-3.5 shrink-0 text-primary dark:text-blue-400"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </InlineFilterToken>
  );
}

interface CabangEntityFilterPopoverProps {
  cabangList: CabangEntityItem[];
  value: string;
  onValueChange: (nextValue: string) => void;
  allValue?: string;
  includePusatOption?: boolean;
  pusatValue?: string;
  size?: "sm" | "md";
  triggerVariant?: "outline" | "surface";
  showIcon?: boolean;
  className?: string;
}

/**
 * Filter Cabang (DPP / DPD / DPC) berbasis daftar entitas `Cabang` CMS (single-select)
 * dengan tab pemisah DPD dan DPC (plus DPP bila tersedia) serta pencarian.
 */
export function CabangEntityFilterPopover({
  cabangList,
  value,
  onValueChange,
  allValue = "ALL",
  includePusatOption = false,
  pusatValue = "pusat",
  size = "md",
  triggerVariant = "surface",
  showIcon = true,
  className,
}: CabangEntityFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const { dppItems, dpdItems, dpcItems } = useMemo(() => {
    const dpp: Array<{ value: string; label: string; subLabel?: string }> = [];
    const dpd: Array<{ value: string; label: string; subLabel?: string }> = [];
    const dpc: Array<{ value: string; label: string; subLabel?: string }> = [];

    if (includePusatOption) {
      dpp.push({
        value: pusatValue,
        label: "Pusat / Nasional (DPP)",
        subLabel: "Tingkat Pusat",
      });
    }

    for (const c of cabangList) {
      if (c.isCabang === false) {
        dpp.push({
          value: c.uuid,
          label: c.namaCabang,
          subLabel: "Pusat (DPP)",
        });
      } else if (c.dpcId) {
        dpc.push({
          value: c.uuid,
          label: c.namaCabang,
          subLabel: c.provinsi ? `DPD ${c.provinsi}` : undefined,
        });
      } else {
        // Default ke DPD (termasuk cabang dengan dpdId atau profil provinsi)
        dpd.push({
          value: c.uuid,
          label: c.namaCabang,
          subLabel: c.provinsi || undefined,
        });
      }
    }

    dpd.sort((a, b) => a.label.localeCompare(b.label, "id"));
    dpc.sort((a, b) => a.label.localeCompare(b.label, "id"));

    return { dppItems: dpp, dpdItems: dpd, dpcItems: dpc };
  }, [cabangList, includePusatOption, pusatValue]);

  const hasDppTab = dppItems.length > 0;
  const [tab, setTab] = useState<"dpp" | "dpd" | "dpc">("dpd");

  const activeSummary = useMemo(() => {
    if (!value || value === allValue) return "";
    const all = [...dppItems, ...dpdItems, ...dpcItems];
    return all.find((item) => item.value === value)?.label ?? "";
  }, [value, allValue, dppItems, dpdItems, dpcItems]);

  const activeList = useMemo(() => {
    const source =
      tab === "dpp" ? dppItems : tab === "dpc" ? dpcItems : dpdItems;
    const q = query.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subLabel?.toLowerCase().includes(q) ?? false),
    );
  }, [tab, dppItems, dpdItems, dpcItems, query]);

  const dppSelectedCount = dppItems.some((i) => i.value === value) ? 1 : 0;
  const dpdSelectedCount = dpdItems.some((i) => i.value === value) ? 1 : 0;
  const dpcSelectedCount = dpcItems.some((i) => i.value === value) ? 1 : 0;

  return (
    <InlineFilterToken
      label="Cabang"
      activeSummary={activeSummary}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          if (dpcSelectedCount) setTab("dpc");
          else if (dppSelectedCount && hasDppTab) setTab("dpp");
          else setTab("dpd");
        } else {
          setQuery("");
        }
      }}
      onClear={() => onValueChange(allValue)}
      icon={
        showIcon ? (
          <Building2
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        ) : undefined
      }
      size={size}
      triggerVariant={triggerVariant}
      className={className}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-xs font-semibold text-foreground">
          Filter Cabang
        </span>
        {activeSummary ? (
          <button
            type="button"
            onClick={() => {
              onValueChange(allValue);
              setOpen(false);
            }}
            className="cursor-pointer rounded px-1 py-0.5 text-[11.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
          >
            Hapus
          </button>
        ) : null}
      </div>

      <div
        className={cn(
          "grid gap-1 rounded-lg bg-dashboard-surface p-1",
          hasDppTab ? "grid-cols-3" : "grid-cols-2",
        )}
        role="group"
        aria-label="Pilih tingkat cabang"
      >
        {hasDppTab ? (
          <button
            type="button"
            aria-pressed={tab === "dpp"}
            onClick={() => {
              setTab("dpp");
              setQuery("");
            }}
            className={cn(
              "inline-flex min-h-9 sm:min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === "dpp"
                ? "bg-card text-foreground shadow-xs"
                : "text-foreground/70 hover:text-foreground",
            )}
          >
            <span>DPP</span>
            {dppSelectedCount > 0 ? (
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary dark:bg-blue-400"
              />
            ) : null}
          </button>
        ) : null}
        <button
          type="button"
          aria-pressed={tab === "dpd"}
          onClick={() => {
            setTab("dpd");
            setQuery("");
          }}
          className={cn(
            "inline-flex min-h-9 sm:min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            tab === "dpd"
              ? "bg-card text-foreground shadow-xs"
              : "text-foreground/70 hover:text-foreground",
          )}
        >
          <span>DPD</span>
          {dpdSelectedCount > 0 ? (
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-primary dark:bg-blue-400"
            />
          ) : null}
        </button>
        <button
          type="button"
          aria-pressed={tab === "dpc"}
          onClick={() => {
            setTab("dpc");
            setQuery("");
          }}
          className={cn(
            "inline-flex min-h-9 sm:min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            tab === "dpc"
              ? "bg-card text-foreground shadow-xs"
              : "text-foreground/70 hover:text-foreground",
          )}
        >
          <span>DPC</span>
          {dpcSelectedCount > 0 ? (
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-primary dark:bg-blue-400"
            />
          ) : null}
        </button>
      </div>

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
            tab === "dpp"
              ? "Cari cabang DPP..."
              : tab === "dpc"
                ? "Cari cabang DPC..."
                : "Cari cabang DPD..."
          }
          className="h-9 rounded-lg border-0 bg-dashboard-surface pl-8 text-base sm:text-xs shadow-none"
        />
      </div>

      <div className="no-scrollbar max-h-60 space-y-0.5 overflow-y-auto overscroll-contain">
        {activeList.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            Cabang tidak ditemukan.
          </p>
        ) : (
          activeList.map((item) => {
            const checked = value === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="option"
                aria-selected={checked}
                onClick={() => {
                  onValueChange(checked ? allValue : item.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-11 sm:min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  checked
                    ? "bg-primary/10 font-medium text-foreground dark:bg-blue-500/15"
                    : "text-foreground/85 hover:bg-dashboard-surface dark:hover:bg-white/[0.06]",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate">{item.label}</span>
                  {item.subLabel ? (
                    <span className="block truncate text-[11px] font-normal text-muted-foreground">
                      {item.subLabel}
                    </span>
                  ) : null}
                </span>
                {checked ? (
                  <Check
                    className="size-3.5 shrink-0 text-primary dark:text-blue-400"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </InlineFilterToken>
  );
}
