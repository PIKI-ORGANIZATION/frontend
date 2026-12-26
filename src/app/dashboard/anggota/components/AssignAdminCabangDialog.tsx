"use client";

import React, { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Loader2, AlertCircle, Building2 } from "lucide-react";
import {
  formatCabangSubLabel,
  useCabangList,
  useRolesList,
  useAssignAkunCabang,
} from "@/features/wilayah/hooks/useWilayah";
import { CabangItem, RoleItem } from "@/features/wilayah/types";
import { formatRoleDisplayName } from "@/features/role/role-permissions.config";
import { ROLE_DESCRIPTIONS } from "@/app/dashboard/akun/components/akun-editor/types";
import { cn } from "@/lib/utils";

interface AssignAdminCabangDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anggota: {
    namaLengkap: string;
    akun?: {
      uuid: string;
      email: string;
      cabangUuid?: string | null;
      roles?: Array<{
        role: {
          uuid: string;
          namaRole: string;
        };
      }>;
    } | null;
  } | null;
}

interface AssignFormInnerProps {
  anggota: NonNullable<AssignAdminCabangDialogProps["anggota"]>;
  cabangList: CabangItem[];
  roleList: RoleItem[];
  isLoadingCabang: boolean;
  isLoadingRoles: boolean;
  onSave: (payload: {
    akunUuid: string;
    cabangUuid: string | null;
    roleUuids: string[];
  }) => Promise<unknown>;
  onCancel: () => void;
  isSubmitting: boolean;
}

function AssignFormInner({
  anggota,
  cabangList,
  roleList,
  isLoadingCabang,
  isLoadingRoles,
  onSave,
  onCancel,
  isSubmitting,
}: AssignFormInnerProps) {
  const userRole = roleList.find((r) =>
    ["USER", "MEMBER"].includes(r.namaRole.toUpperCase()),
  );

  const assignableRoles = useMemo(() => {
    const order = ["ADMIN_CABANG", "KETUA_CABANG"];
    const excluded = new Set(["USER", "MEMBER", "SUPER_ADMIN", "ADMIN_DPP"]);
    return roleList
      .filter((r) => !excluded.has(r.namaRole.toUpperCase()))
      .sort((a, b) => {
        const ia = order.indexOf(a.namaRole.toUpperCase());
        const ib = order.indexOf(b.namaRole.toUpperCase());
        const ra = ia === -1 ? 99 : ia;
        const rb = ib === -1 ? 99 : ib;
        if (ra !== rb) return ra - rb;
        return a.namaRole.localeCompare(b.namaRole);
      });
  }, [roleList]);

  const [selectedCabangUuid, setSelectedCabangUuid] = useState<string>(
    anggota.akun?.cabangUuid || "NONE",
  );

  const [selectedRoleUuids, setSelectedRoleUuids] = useState<Set<string>>(
    () => {
      const roles = new Set<string>();
      if (userRole) roles.add(userRole.uuid);
      anggota.akun?.roles?.forEach((r) => {
        if (r.role?.uuid) roles.add(r.role.uuid);
      });
      return roles;
    },
  );

  const toggleRole = (roleUuid: string) => {
    // Role USER tidak boleh dilepas
    if (userRole && roleUuid === userRole.uuid) return;

    setSelectedRoleUuids((prev) => {
      const next = new Set(prev);
      if (next.has(roleUuid)) {
        next.delete(roleUuid);
      } else {
        next.add(roleUuid);
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anggota?.akun?.uuid) return;

    const roleUuidsArray = Array.from(selectedRoleUuids);
    if (userRole && !roleUuidsArray.includes(userRole.uuid)) {
      roleUuidsArray.push(userRole.uuid);
    }

    const finalCabangUuid =
      selectedCabangUuid === "NONE" ? null : selectedCabangUuid;

    await onSave({
      akunUuid: anggota.akun.uuid,
      cabangUuid: finalCabangUuid,
      roleUuids: roleUuidsArray,
    });
  };

  const safeCabangList = useMemo(
    () => (Array.isArray(cabangList) ? cabangList : []),
    [cabangList],
  );

  const cabangOptions = useMemo(() => {
    return [
      {
        value: "NONE",
        label: "Tanpa Penugasan Wilayah (Anggota Biasa)",
        subLabel: "Tidak ditugaskan ke wilayah DPP / DPD / DPC",
      },
      ...safeCabangList.map((c) => {
        const subLabel = formatCabangSubLabel(c);
        return {
          value: c.uuid,
          label: c.namaCabang,
          subLabel,
          searchKey: `${c.namaCabang} ${c.provinsi || ""} ${c.kabupatenKota || ""} ${subLabel || ""}`,
        };
      }),
    ];
  }, [safeCabangList]);

  const initials = anggota.namaLengkap
    ? anggota.namaLengkap
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "A";

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5 pt-2">
      {/* Ringkasan Akun Anggota */}
      <div className="flex items-center gap-3 rounded-xl bg-dashboard-surface/80 p-3.5 dark:bg-muted/40">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-xs font-semibold text-foreground/85 border border-black/[0.04] dark:border-transparent"
        >
          {initials}
        </span>
        <div className="min-w-0">
          <div className="truncate text-[13.5px] font-semibold text-foreground">
            {anggota.namaLengkap}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {anggota.akun?.email}
          </div>
        </div>
      </div>

      {/* Pilihan Wilayah / Cabang */}
      <div className="space-y-2">
        <Label htmlFor="assign-cabang" className="text-[13px] font-medium">
          Wilayah / Cabang Penugasan
        </Label>
        <SearchableSelect
          id="assign-cabang"
          value={selectedCabangUuid}
          onValueChange={(val) => setSelectedCabangUuid(val)}
          options={cabangOptions}
          placeholder={
            isLoadingCabang
              ? "Memuat daftar wilayah..."
              : "Pilih wilayah DPP / DPD / DPC..."
          }
          searchPlaceholder="Cari DPP, DPD, DPC, provinsi, kota..."
          emptyMessage="Wilayah atau cabang tidak ditemukan"
          disabled={isLoadingCabang}
          icon={<Building2 className="h-4 w-4 text-muted-foreground" />}
          triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] hover:bg-muted/80"
        />
      </div>

      {/* Pilihan Peran (Choice Cards dinamis) */}
      <fieldset className="space-y-2.5">
        <legend className="text-[13px] font-medium text-foreground">
          Peran &amp; Hak Akses
        </legend>

        {isLoadingRoles ? (
          <div className="flex items-center gap-2 py-3 text-[13px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Memuat daftar role...</span>
          </div>
        ) : (
          <div className="max-h-[260px] space-y-2 overflow-y-auto pr-0.5">
            {/* 1. USER role (locked) */}
            <label
              htmlFor="role-user"
              className="flex items-start gap-3 rounded-xl border-2 border-border/50 bg-dashboard-surface/60 px-3.5 py-3 opacity-80 cursor-not-allowed dark:bg-muted/30"
            >
              <Checkbox
                id="role-user"
                checked={true}
                disabled={true}
                className="mt-0.5"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-foreground leading-snug">
                  Anggota
                </p>
                <p className="text-xs text-muted-foreground">
                  Wajib aktif untuk akses portal anggota dan KTA digital.
                </p>
              </div>
            </label>

            {/* 2. Role pengelolaan & custom role dinamis */}
            {assignableRoles.map((role) => {
              const isSelected = selectedRoleUuids.has(role.uuid);
              const desc =
                ROLE_DESCRIPTIONS[role.namaRole.toUpperCase()] ||
                role.deskripsi ||
                "Role akses sistem PIKI.";

              return (
                <label
                  key={role.uuid}
                  htmlFor={`role-${role.uuid}`}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border-2 px-3.5 py-3 cursor-pointer transition-colors",
                    isSelected
                      ? "border-primary bg-primary/[0.04]"
                      : "border-border/60 hover:bg-dashboard-surface/60 dark:hover:bg-muted/30",
                  )}
                >
                  <Checkbox
                    id={`role-${role.uuid}`}
                    checked={isSelected}
                    onCheckedChange={() => toggleRole(role.uuid)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-foreground leading-snug">
                      {formatRoleDisplayName(role.namaRole)}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {desc}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Perubahan hak akses berlaku penuh setelah anggota melakukan login
          ulang.
        </p>
      </fieldset>

      <DialogFooter className="gap-2 pt-2 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted dark:bg-muted/70 cursor-pointer"
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || isLoadingRoles}
          aria-busy={isSubmitting}
          className="h-10 gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>Simpan Penugasan</span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AssignAdminCabangDialog({
  open,
  onOpenChange,
  anggota,
}: AssignAdminCabangDialogProps) {
  const { data: cabangList = [], isLoading: isLoadingCabang } = useCabangList({
    mode: "dropdown",
    pageSize: 500,
    enabled: open,
  });
  const { data: roleList = [], isLoading: isLoadingRoles } = useRolesList(open);
  const assignMutation = useAssignAkunCabang();

  const hasAkun = Boolean(anggota?.akun?.uuid);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Penetapan Akses Wilayah / Cabang
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Tentukan cakupan wilayah (DPP / DPD / DPC) dan peran pengelolaan
            untuk akun anggota ini.
          </DialogDescription>
        </DialogHeader>

        {!hasAkun ? (
          <div className="py-6 text-center space-y-2.5">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Anggota Belum Memiliki Akun Login
            </p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
              Hanya anggota yang telah memiliki akun login aktif yang dapat
              ditugaskan sebagai Admin atau Ketua Cabang.
            </p>
          </div>
        ) : (
          open &&
          anggota && (
            <AssignFormInner
              key={anggota.akun?.uuid || "none"}
              anggota={anggota}
              cabangList={cabangList}
              roleList={roleList}
              isLoadingCabang={isLoadingCabang}
              isLoadingRoles={isLoadingRoles}
              onSave={async (payload) => {
                await assignMutation.mutateAsync(payload);
                onOpenChange(false);
              }}
              onCancel={() => onOpenChange(false)}
              isSubmitting={assignMutation.isPending}
            />
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
