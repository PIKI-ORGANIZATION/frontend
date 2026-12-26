"use client";

import React, { useMemo } from "react";
import { Building2, Globe, Home, Star } from "lucide-react";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { dashboardSelectTriggerClass } from "@/components/dashboard/ui/dashboard-primitives";
import { formatCabangSubLabel } from "@/features/wilayah/hooks/useWilayah";
import type { PenempatanMedia, StatusPublikasi } from "@/features/galeri/types";
import { cn } from "@/lib/utils";
import type { GaleriFormState } from "./types";

interface StepPublikasiWilayahProps {
  state: GaleriFormState;
  canSelectCabang: boolean;
  cabangOptions: {
    uuid: string;
    namaCabang: string;
    isCabang?: boolean;
    dpdId?: string | null;
    dpcId?: number | null;
    provinsi?: string | null;
    kabupatenKota?: string | null;
  }[];
  onTogglePenempatan: (target: PenempatanMedia) => void;
  onStatusChange: (status: StatusPublikasi) => void;
  onFeaturedChange: (checked: boolean) => void;
  onCabangChange: (cabangUuid: string | null) => void;
}

/** Langkah 3: Penempatan tampil (DPP), Wilayah pemilik, Status Publikasi, & Video Unggulan. */
export function StepPublikasiWilayah({
  state,
  canSelectCabang,
  cabangOptions,
  onTogglePenempatan,
  onStatusChange,
  onFeaturedChange,
  onCabangChange,
}: StepPublikasiWilayahProps) {
  const cabangSelectOptions = useMemo(
    () => [
      { value: "PUSAT", label: "Pusat / Nasional (DPP)" },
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
    <div className="space-y-5">
      {canSelectCabang && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="galeri-cabang" className="text-[13px] font-medium">
              Wilayah / Cabang Pemilik
            </Label>
            <p className="text-xs text-muted-foreground">
              Tentukan apakah dokumentasi ini milik Pusat (DPP) atau cabang
              DPD/DPC tertentu.
            </p>
            <SearchableSelect
              id="galeri-cabang"
              value={state.cabangUuid ?? "PUSAT"}
              onValueChange={(val) =>
                onCabangChange(val === "PUSAT" ? null : val)
              }
              options={cabangSelectOptions}
              placeholder="Pusat / Nasional (DPP)"
              searchPlaceholder="Cari cabang..."
              emptyMessage="Cabang tidak ditemukan."
              icon={<Building2 className="size-3.5 text-muted-foreground" />}
              triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
            />
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-[13px] font-medium text-foreground">
              Penempatan Tampil Konten
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={state.penempatan.includes("GALERI")}
                onClick={() => onTogglePenempatan("GALERI")}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition-colors",
                  state.penempatan.includes("GALERI")
                    ? "border-primary/50 bg-primary/10 font-medium text-primary"
                    : "border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface text-muted-foreground hover:bg-muted",
                )}
              >
                <span className="flex items-center gap-2 text-[13px]">
                  <Globe className="size-4 shrink-0" aria-hidden="true" />
                  <span>Halaman Galeri Publik</span>
                </span>
                <input
                  type="checkbox"
                  checked={state.penempatan.includes("GALERI")}
                  readOnly
                  tabIndex={-1}
                  className="pointer-events-none size-4 rounded accent-primary"
                />
              </button>

              <button
                type="button"
                role="checkbox"
                aria-checked={state.penempatan.includes("BERANDA")}
                onClick={() => onTogglePenempatan("BERANDA")}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition-colors",
                  state.penempatan.includes("BERANDA")
                    ? "border-primary/50 bg-primary/10 font-medium text-primary"
                    : "border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface text-muted-foreground hover:bg-muted",
                )}
              >
                <span className="flex items-center gap-2 text-[13px]">
                  <Home className="size-4 shrink-0" aria-hidden="true" />
                  <span>Beranda Utama</span>
                </span>
                <input
                  type="checkbox"
                  checked={state.penempatan.includes("BERANDA")}
                  readOnly
                  tabIndex={-1}
                  className="pointer-events-none size-4 rounded accent-primary"
                />
              </button>
            </div>
          </fieldset>
        </>
      )}

      <fieldset className="space-y-2.5">
        <legend className="text-[13px] font-medium text-foreground">
          Status Publikasi
        </legend>
        <div
          role="radiogroup"
          aria-label="Status Publikasi"
          className="grid grid-cols-3 gap-2.5"
        >
          {(
            [
              {
                value: "DRAFT",
                label: "Draf",
                desc: "Internal saja",
                activeClass:
                  "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400",
              },
              {
                value: "PUBLISHED",
                label: "Tayang",
                desc: "Tampil publik",
                activeClass:
                  "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
              },
              {
                value: "ARCHIVED",
                label: "Arsip",
                desc: "Disembunyikan",
                activeClass:
                  "border-border bg-muted text-foreground",
              },
            ] as const
          ).map((opt) => {
            const isSelected = state.status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onStatusChange(opt.value)}
                className={cn(
                  "flex cursor-pointer flex-col rounded-xl border px-3.5 py-2.5 text-left transition-colors",
                  isSelected
                    ? opt.activeClass
                    : "border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface text-muted-foreground hover:bg-muted",
                )}
              >
                <span className="text-[13px] font-semibold">{opt.label}</span>
                <span className="text-[11.5px] opacity-80">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <label
        htmlFor="featured-toggle"
        className={cn(
          "flex items-center justify-between gap-3 rounded-xl bg-dashboard-surface p-4 transition-opacity",
          state.type !== "VIDEO" || state.status === "ARCHIVED"
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer hover:bg-muted/70",
        )}
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Star
              className={cn(
                "size-4",
                state.type === "VIDEO" && state.status !== "ARCHIVED"
                  ? "text-amber-500"
                  : "text-muted-foreground",
              )}
              aria-hidden="true"
            />
            <span className="text-[13.5px] font-medium text-foreground">
              Video Unggulan
            </span>
            {state.type !== "VIDEO" && (
              <span className="rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground dark:bg-muted">
                Khusus Video
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {state.type !== "VIDEO"
              ? "Hanya dokumentasi video yang dapat dijadikan unggulan."
              : state.status === "ARCHIVED"
                ? "Item arsip tidak dapat dijadikan unggulan."
                : "Ditampilkan pada sorotan utama halaman galeri (maksimal 1 video aktif)."}
          </p>
        </div>
        <input
          type="checkbox"
          id="featured-toggle"
          checked={
            state.featured &&
            state.type === "VIDEO" &&
            state.status !== "ARCHIVED"
          }
          disabled={state.type !== "VIDEO" || state.status === "ARCHIVED"}
          onChange={(e) => onFeaturedChange(e.target.checked)}
          className="size-4.5 cursor-pointer rounded accent-primary disabled:cursor-not-allowed"
        />
      </label>
    </div>
  );
}
