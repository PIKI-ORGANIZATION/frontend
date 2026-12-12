"use client";

import React from "react";
import { AlertCircle, Info, Loader2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { cn } from "@/lib/utils";
import type { StatusAkun } from "@/features/akun/types";
import type { CabangItem, RoleItem } from "@/features/wilayah/types";
import {
  AkunFormErrors,
  AkunFormState,
  ROLE_DESCRIPTIONS,
  STATUS_AKUN_CARDS,
} from "./types";

interface SelectOptionItem {
  value: string;
  label: string;
  subLabel?: string;
  searchKey?: string;
}

interface StepAksesWilayahProps {
  isEditing: boolean;
  state: AkunFormState;
  errors: AkunFormErrors;
  isLoadingCabang: boolean;
  isLoadingRoles: boolean;
  cabangOptions: SelectOptionItem[];
  selectedCabangObj: CabangItem | null;
  sortedRoles: RoleItem[];
  selectedRoleUuids: ReadonlySet<string>;
  isMissingUserRoleWarning: boolean;
  onCabangChange: (val: string) => void;
  onStatusChange: (val: StatusAkun) => void;
  onToggleRole: (roleUuid: string) => void;
}

/** Langkah 2: Tautan Profil Cabang, Status Akun (radio), dan Role Hak Akses. */
export function StepAksesWilayah({
  isEditing,
  state,
  errors,
  isLoadingCabang,
  isLoadingRoles,
  cabangOptions,
  selectedCabangObj,
  sortedRoles,
  selectedRoleUuids,
  isMissingUserRoleWarning,
  onCabangChange,
  onStatusChange,
  onToggleRole,
}: StepAksesWilayahProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="akun-cabang" className="text-sm font-medium text-foreground">
          Profil Cabang {!isEditing && <span className="text-destructive">*</span>}
        </Label>
        <SearchableSelect
          id="akun-cabang"
          value={state.cabangUuid}
          onValueChange={onCabangChange}
          options={cabangOptions}
          placeholder={
            isLoadingCabang
              ? "Memuat daftar cabang..."
              : "Pilih profil cabang..."
          }
          searchPlaceholder="Cari nama cabang, provinsi, kota..."
          emptyMessage="Profil cabang tidak ditemukan"
          disabled={isLoadingCabang}
        />
        {errors.cabangUuid && (
          <p id="akun-cabang-error" role="alert" className="text-xs text-destructive">
            {errors.cabangUuid}
          </p>
        )}

        {selectedCabangObj &&
          !selectedCabangObj.dpdId &&
          !selectedCabangObj.dpcId && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-400">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                Cabang <strong>{selectedCabangObj.namaCabang}</strong> belum
                ditautkan ke DPD atau DPC. Tautkan di menu{" "}
                <strong>Wilayah &amp; Cabang</strong> agar akun ini menerima hak
                akses wilayah DPD/DPC.
              </span>
            </div>
          )}
      </div>

      {isEditing && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Status Akun
          </legend>
          <div
            role="radiogroup"
            aria-label="Status Akun"
            className="grid grid-cols-2 gap-2.5"
          >
            {STATUS_AKUN_CARDS.map((opt) => {
              const isSelected = state.statusAkun === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onStatusChange(opt.value)}
                  className={cn(
                    "flex cursor-pointer flex-col rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border/80 bg-card text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  <span className="text-xs font-semibold text-foreground">
                    {opt.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset id="akun-roles-group" tabIndex={-1} className="space-y-2.5 outline-none">
        <legend className="text-sm font-medium text-foreground">
          Role Hak Akses <span className="text-destructive">*</span>
        </legend>

        {isLoadingRoles ? (
          <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Memuat daftar role...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {sortedRoles.map((role) => {
              const checked = selectedRoleUuids.has(role.uuid);
              const desc =
                ROLE_DESCRIPTIONS[role.namaRole.toUpperCase()] ||
                role.deskripsi ||
                "Role akses sistem PIKI.";

              return (
                <label
                  key={role.uuid}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                    checked
                      ? "border-primary/60 bg-primary/5"
                      : "border-border/80 bg-card hover:bg-muted/30",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggleRole(role.uuid)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-medium text-foreground">
                      {role.namaRole}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {desc}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        {errors.roles && (
          <p role="alert" className="text-xs text-destructive">
            {errors.roles}
          </p>
        )}

        {isMissingUserRoleWarning && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-400">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Perhatian: Akun ini terhubung dengan data Anggota. Disarankan tetap
              mencentang role <strong>USER</strong> agar akses Portal Anggota
              &amp; KTA tidak hilang.
            </span>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg border border-border/80 bg-muted/25 px-3 py-2.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Perubahan role atau tautan cabang akan aktif setelah pemilik akun
            melakukan <strong>login ulang</strong>.
          </span>
        </div>
      </fieldset>
    </div>
  );
}
