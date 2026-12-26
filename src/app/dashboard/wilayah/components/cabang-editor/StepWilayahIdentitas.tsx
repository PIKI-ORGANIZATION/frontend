"use client";

import React from "react";
import { Building, Building2, Unlink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { cn } from "@/lib/utils";
import {
  CabangFieldKey,
  CabangFormErrors,
  CabangFormState,
  LinkType,
  STATUS_CABANG_OPTIONS,
  StatusCabang,
  TINGKAT_TAUTAN_CARDS,
} from "./types";

interface SelectOptionItem {
  value: string;
  label: string;
  subLabel?: string;
  searchKey?: string;
}

interface StepWilayahIdentitasProps {
  state: CabangFormState;
  errors: CabangFormErrors;
  isSuperAdmin: boolean;
  isEditing: boolean;
  isLoadingKab: boolean;
  availableDpdOptions: SelectOptionItem[];
  availableDpcOptions: SelectOptionItem[];
  provinsiOptions: SelectOptionItem[];
  kabupatenOptions: SelectOptionItem[];
  onLinkTypeChange: (val: LinkType) => void;
  onSelectTarget: (val: string) => void;
  onProvinsiChange: (val: string) => void;
  onStatusChange: (val: StatusCabang) => void;
  onFieldChange: <K extends keyof CabangFormState>(
    key: K,
    val: CabangFormState[K],
  ) => void;
  onFieldBlur: (field: CabangFieldKey) => void;
}

const LINK_ICONS: Record<LinkType, React.ElementType> = {
  NONE: Unlink,
  DPD: Building2,
  DPC: Building,
};

/** Langkah 1: Tautan organisasi (radio cards), nama profil, dan lokasi sekretariat. */
export function StepWilayahIdentitas({
  state,
  errors,
  isSuperAdmin,
  isEditing,
  isLoadingKab,
  availableDpdOptions,
  availableDpcOptions,
  provinsiOptions,
  kabupatenOptions,
  onLinkTypeChange,
  onSelectTarget,
  onProvinsiChange,
  onStatusChange,
  onFieldChange,
  onFieldBlur,
}: StepWilayahIdentitasProps) {
  return (
    <div className="space-y-5">
      {isSuperAdmin && !isEditing && (
        <fieldset className="space-y-3">
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Tautan Wilayah Organisasi
          </legend>

          <div
            role="radiogroup"
            aria-label="Tingkat Tautan Organisasi"
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {TINGKAT_TAUTAN_CARDS.map((opt) => {
              const Icon = LINK_ICONS[opt.value];
              const isSelected = state.linkType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onLinkTypeChange(opt.value)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border/80 bg-card text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-md",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-foreground">
                      {opt.label}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {opt.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {state.linkType === "DPD" && (
            <div className="space-y-1.5 pt-1">
              <Label
                htmlFor="cabang-target-select"
                className="text-sm font-medium text-foreground"
              >
                Pilih DPD (Provinsi) <span className="text-destructive">*</span>
              </Label>
              <SearchableSelect
                id="cabang-target-select"
                value={state.targetId}
                onValueChange={onSelectTarget}
                options={availableDpdOptions}
                placeholder="Pilih DPD yang belum tertaut..."
                searchPlaceholder="Cari nama DPD..."
                emptyMessage="Semua DPD sudah tertaut atau tidak ditemukan"
              />
              {errors.targetId && (
                <p
                  id="cabang-target-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.targetId}
                </p>
              )}
            </div>
          )}

          {state.linkType === "DPC" && (
            <div className="space-y-1.5 pt-1">
              <Label
                htmlFor="cabang-target-select"
                className="text-sm font-medium text-foreground"
              >
                Pilih DPC (Kabupaten/Kota){" "}
                <span className="text-destructive">*</span>
              </Label>
              <SearchableSelect
                id="cabang-target-select"
                value={state.targetId}
                onValueChange={onSelectTarget}
                options={availableDpcOptions}
                placeholder="Pilih DPC yang belum tertaut..."
                searchPlaceholder="Cari nama DPC atau provinsi..."
                emptyMessage="Semua DPC sudah tertaut atau tidak ditemukan"
              />
              {errors.targetId && (
                <p
                  id="cabang-target-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.targetId}
                </p>
              )}
            </div>
          )}
        </fieldset>
      )}

      <fieldset className="space-y-4">
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Identitas &amp; Lokasi Cabang
        </legend>

        <div className="space-y-1.5">
          <Label
            htmlFor="cabang-nama"
            className="text-sm font-medium text-foreground"
          >
            Nama Wilayah / Cabang <span className="text-destructive">*</span>
          </Label>
          <Input
            id="cabang-nama"
            name="namaCabang"
            placeholder="Contoh: DPC PIKI Kota Medan"
            value={state.namaCabang}
            onChange={(e) => onFieldChange("namaCabang", e.target.value)}
            onBlur={() => onFieldBlur("namaCabang")}
            aria-invalid={Boolean(errors.namaCabang)}
            aria-describedby={errors.namaCabang ? "cabang-nama-error" : undefined}
            required
            className="h-10 text-sm"
          />
          {errors.namaCabang && (
            <p
              id="cabang-nama-error"
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.namaCabang}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label
              htmlFor="cabang-provinsi"
              className="text-sm font-medium text-foreground"
            >
              Provinsi <span className="text-destructive">*</span>
            </Label>
            <SearchableSelect
              id="cabang-provinsi"
              value={state.provinsi}
              onValueChange={onProvinsiChange}
              options={provinsiOptions}
              placeholder="Pilih provinsi..."
              searchPlaceholder="Cari provinsi..."
              emptyMessage="Provinsi tidak ditemukan"
            />
            {errors.provinsi && (
              <p
                id="cabang-provinsi-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.provinsi}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="cabang-kabkota"
              className="text-sm font-medium text-foreground"
            >
              Kabupaten / Kota <span className="text-destructive">*</span>
            </Label>
            {state.selectedKodeProvinsi ? (
              <SearchableSelect
                id="cabang-kabkota"
                value={state.kabupatenKota}
                onValueChange={(val) => onFieldChange("kabupatenKota", val)}
                options={kabupatenOptions}
                placeholder={
                  isLoadingKab ? "Memuat data..." : "Pilih kab / kota..."
                }
                searchPlaceholder="Cari kabupaten / kota..."
                emptyMessage="Kabupaten / kota tidak ditemukan"
                disabled={isLoadingKab}
              />
            ) : (
              <Input
                id="cabang-kabkota"
                name="kabupatenKota"
                placeholder="Ketik nama kab / kota..."
                value={state.kabupatenKota}
                onChange={(e) => onFieldChange("kabupatenKota", e.target.value)}
                onBlur={() => onFieldBlur("kabupatenKota")}
                aria-invalid={Boolean(errors.kabupatenKota)}
                aria-describedby={
                  errors.kabupatenKota ? "cabang-kabkota-error" : undefined
                }
                required
                className="h-10 text-sm"
              />
            )}
            {errors.kabupatenKota && (
              <p
                id="cabang-kabkota-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.kabupatenKota}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            className={
              isEditing && isSuperAdmin
                ? "space-y-1.5"
                : "space-y-1.5 sm:col-span-2"
            }
          >
            <Label
              htmlFor="cabang-alamat"
              className="text-sm font-medium text-foreground"
            >
              Alamat Sekretariat{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (Opsional)
              </span>
            </Label>
            <Input
              id="cabang-alamat"
              name="alamat"
              autoComplete="street-address"
              placeholder="Contoh: Jl. Sudirman No. 12, Kec. Pasar Jambi"
              value={state.alamat}
              onChange={(e) => onFieldChange("alamat", e.target.value)}
              className="h-10 text-sm"
            />
          </div>

          {isEditing && isSuperAdmin && (
            <div className="space-y-1.5">
              <Label
                htmlFor="cabang-status"
                className="text-sm font-medium text-foreground"
              >
                Status Publik
              </Label>
              <SearchableSelect
                id="cabang-status"
                value={state.statusCabang}
                onValueChange={(val) => onStatusChange(val as StatusCabang)}
                options={STATUS_CABANG_OPTIONS}
                placeholder="Pilih status..."
              />
            </div>
          )}
        </div>
      </fieldset>
    </div>
  );
}
