"use client";

import { useMemo } from "react";
import { Building2, RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  dashboardInputClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { FAQ_KATEGORI_OPTIONS, FaqKategori } from "@/features/faq/types";
import { FaqViewStatus } from "@/features/faq/utils";
import { formatCabangSubLabel } from "@/features/wilayah/hooks/useWilayah";
import { cn } from "@/lib/utils";

interface CabangSelectOptionSource {
  uuid: string;
  namaCabang: string;
  isCabang?: boolean;
  dpdId?: string | null;
  dpcId?: number | null;
  provinsi?: string | null;
  kabupatenKota?: string | null;
}

interface FaqFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedKategori: FaqKategori | "ALL";
  kategoriCounts: Record<FaqKategori, number>;
  onKategoriChange: (value: FaqKategori | "ALL") => void;
  status: FaqViewStatus;
  onStatusChange: (value: FaqViewStatus) => void;
  /** Filter wilayah (khusus Superadmin DPP). */
  canSelectCabang: boolean;
  cabangValue: string;
  onCabangChange: (value: string) => void;
  cabangOptions: CabangSelectOptionSource[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

/** Bar pencarian dan filter ringkas (Kategori, Wilayah, Status). */
export function FaqFilterBar({
  search,
  onSearchChange,
  selectedKategori,
  kategoriCounts,
  onKategoriChange,
  status,
  onStatusChange,
  canSelectCabang,
  cabangValue,
  onCabangChange,
  cabangOptions,
  hasActiveFilters,
  onResetFilters,
}: FaqFilterBarProps) {
  const cabangSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Wilayah" },
      ...cabangOptions.map((c) => {
        const subLabel = formatCabangSubLabel(c);
        return {
          value: c.uuid,
          label: c.namaCabang,
          subLabel,
          searchKey: `${c.namaCabang} ${c.provinsi || ""} ${c.kabupatenKota || ""} ${subLabel || ""}`,
        };
      }),
    ],
    [cabangOptions],
  );

  return (
    <div className="flex flex-col gap-2.5 border-b border-border/50 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center">
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
          aria-hidden="true"
        />
        <Input
          placeholder="Cari pertanyaan atau jawaban..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(dashboardInputClass, "pl-10 pr-9")}
        />
        {search ? (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => onSearchChange("")}
            className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <div className="sm:w-44">
          <Select
            value={selectedKategori}
            onValueChange={(val) => {
              if (val) onKategoriChange(val as FaqKategori | "ALL");
            }}
          >
            <SelectTrigger
              aria-label="Filter kategori FAQ"
              className={cn(dashboardSelectTriggerClass, "w-full")}
            >
              <SelectValue placeholder="Semua Kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kategori</SelectItem>
              {FAQ_KATEGORI_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label} ({kategoriCounts[opt.value]})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {canSelectCabang && (
          <div className="sm:w-56">
            <SearchableSelect
              value={cabangValue}
              onValueChange={onCabangChange}
              options={cabangSelectOptions}
              placeholder="Semua Wilayah"
              searchPlaceholder="Cari DPP, DPD, atau DPC..."
              emptyMessage="Wilayah tidak ditemukan."
              icon={<Building2 className="size-3.5 text-muted-foreground" />}
              triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
            />
          </div>
        )}

        <div className="sm:w-36">
          <Select
            value={status}
            onValueChange={(val) => val && onStatusChange(val as FaqViewStatus)}
          >
            <SelectTrigger
              aria-label="Filter status FAQ"
              className={cn(dashboardSelectTriggerClass, "w-full")}
            >
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="PUBLISHED">Tayang</SelectItem>
              <SelectItem value="DRAFT">Draf</SelectItem>
              <SelectItem value="ARCHIVED">Arsip</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-10 cursor-pointer rounded-full px-3.5 text-[13px] text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
          >
            <RotateCcw className="mr-1.5 size-3.5" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
