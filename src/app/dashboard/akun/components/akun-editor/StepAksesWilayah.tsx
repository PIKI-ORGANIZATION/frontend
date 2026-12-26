"use client";

import React from "react";
import { AlertCircle, Info, Loader2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { cn } from "@/lib/utils";
import { dashboardSelectTriggerClass } from "@/components/dashboard/ui/dashboard-primitives";
import type { StatusAkun } from "@/features/akun/types";
import type { CabangItem, RoleItem } from "@/features/wilayah/types";
import { formatRoleDisplayName } from "@/features/role/role-permissions.config";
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

const NOTICE_WARNING_CLASS =
  "flex items-start gap-2.5 rounded-xl bg-amber-500/10 px-3.5 py-3 text-[13px] leading-relaxed text-amber-800 dark:text-amber-300";

/** Langkah 2: Cakupan Wilayah (DPP/DPD/DPC), Status Akun (radio), dan Role Hak Akses. */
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
    <div className="space-y-6">
      <div className="space-y-2">
        <Label
          htmlFor="akun-cabang"
          className="text-[13px] font-medium text-foreground"
        >
          Wilayah / Cabang{" "}
          {!isEditing && <span className="text-destructive">*</span>}
        </Label>
        <SearchableSelect
          id="akun-cabang"
          value={state.cabangUuid}
          onValueChange={onCabangChange}
          options={cabangOptions}
          placeholder={
            isLoadingCabang
              ? "Memuat daftar wilayah..."
              : "Pilih wilayah DPP / DPD / DPC..."
          }
          searchPlaceholder="Cari DPP, DPD, DPC, provinsi, kota..."
          emptyMessage="Wilayah atau cabang tidak ditemukan"
          disabled={isLoadingCabang}
          triggerClassName={dashboardSelectTriggerClass}
        />
        {errors.cabangUuid && (
          <p
            id="akun-cabang-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.cabangUuid}
          </p>
        )}

        {selectedCabangObj &&
          selectedCabangObj.isCabang !== false &&
          !selectedCabangObj.dpdId &&
          !selectedCabangObj.dpcId && (
            <div className={NOTICE_WARNING_CLASS}>
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                Data wilayah <strong>{selectedCabangObj.namaCabang}</strong>{" "}
                merupakan entri lama yang belum terhubung ke struktur DPD/DPC
                aktif. Disarankan memilih wilayah DPD atau DPC resmi dari daftar.
              </span>
            </div>
          )}
      </div>

      {isEditing && (
        <fieldset className="space-y-2.5">
          <legend className="text-[13px] font-medium text-foreground">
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
                    "flex cursor-pointer flex-col rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    isSelected
                      ? "border-primary bg-primary/[0.04]"
                      : "border-border/60 hover:bg-dashboard-surface/60 dark:hover:bg-muted/30",
                  )}
                >
                  <span className="text-[13px] font-medium text-foreground">
                    {opt.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset
        id="akun-roles-group"
        tabIndex={-1}
        className="space-y-2.5 outline-none"
      >
        <legend className="text-[13px] font-medium text-foreground">
          Role Hak Akses <span className="text-destructive">*</span>
        </legend>

        {isLoadingRoles ? (
          <div className="flex items-center gap-2 py-3 text-[13px] text-muted-foreground">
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
                    "flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3.5 py-3 transition-colors",
                    checked
                      ? "border-primary bg-primary/[0.04]"
                      : "border-border/60 hover:bg-dashboard-surface/60 dark:hover:bg-muted/30",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggleRole(role.uuid)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[13px] font-medium text-foreground">
                      {formatRoleDisplayName(role.namaRole)}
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
          <div className={NOTICE_WARNING_CLASS}>
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              Akun ini terhubung dengan data Anggota. Disarankan tetap
              mencentang role <strong>Anggota</strong> agar akses Portal Anggota
              &amp; KTA tidak hilang.
            </span>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl bg-dashboard-surface/80 px-3.5 py-3 text-[13px] text-muted-foreground dark:bg-muted/40">
          <Info
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            Perubahan role atau cakupan wilayah aktif setelah pemilik akun
            melakukan <strong className="text-foreground">login ulang</strong>.
          </span>
        </div>
      </fieldset>
    </div>
  );
}
