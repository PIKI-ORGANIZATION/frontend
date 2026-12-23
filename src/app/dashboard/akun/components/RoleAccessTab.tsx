"use client";

import { useMemo, useState } from "react";
import { Lock, Plus, Search, ShieldCheck, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dashboardInputClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  useCreateRole,
  useDeleteRole,
  usePermissionCatalog,
  useRoleManagementList,
  useUpdateRole,
} from "@/features/role/hooks/useRoles";
import {
  formatRoleDisplayName,
  isSystemLockedRole,
} from "@/features/role/role-permissions.config";
import type {
  CreateRolePayload,
  RoleDetailItem,
  StatusRole,
  UpdateRolePayload,
} from "@/features/role/types";
import { cn } from "@/lib/utils";
import { PermissionMatrixPanel } from "./PermissionMatrixPanel";
import { RoleEditorDialog } from "./RoleEditorDialog";

type RoleStatusFilter = "ALL" | StatusRole;

interface RoleAccessTabProps {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  createModalOpen: boolean;
  onCreateModalOpenChange: (open: boolean) => void;
}

export function RoleAccessTab({
  canCreate,
  canUpdate,
  canDelete,
  createModalOpen,
  onCreateModalOpenChange,
}: RoleAccessTabProps) {
  const { data: roles = [], isLoading: isLoadingRoles } =
    useRoleManagementList(true);
  const { data: permissions = [], isLoading: isLoadingPermissions } =
    usePermissionCatalog(true);

  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const [roleSearch, setRoleSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RoleStatusFilter>("ALL");
  const [selectedRoleUuid, setSelectedRoleUuid] = useState<string | null>(null);
  const [draftSelection, setDraftSelection] = useState<{
    roleUuid: string;
    ids: Set<string>;
  } | null>(null);

  const [editingRole, setEditingRole] = useState<RoleDetailItem | null>(null);
  const [deactivateTarget, setDeactivateTarget] =
    useState<RoleDetailItem | null>(null);
  const [pendingSwitchRoleUuid, setPendingSwitchRoleUuid] = useState<
    string | null
  >(null);

  // Order roles cleanly: SUPER_ADMIN first, then active roles by account count desc, then inactive
  const sortedRoles = useMemo(() => {
    return [...roles].sort((a, b) => {
      if (isSystemLockedRole(a.namaRole)) return -1;
      if (isSystemLockedRole(b.namaRole)) return 1;
      if (a.statusRole !== b.statusRole) {
        return a.statusRole === "ACTIVE" ? -1 : 1;
      }
      if (b.jumlahAkun !== a.jumlahAkun) return b.jumlahAkun - a.jumlahAkun;
      return a.namaRole.localeCompare(b.namaRole, "id");
    });
  }, [roles]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return sortedRoles.filter((role) => {
      if (statusFilter !== "ALL" && role.statusRole !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const display = formatRoleDisplayName(role.namaRole).toLowerCase();
      return (
        role.namaRole.toLowerCase().includes(q) ||
        display.includes(q) ||
        (role.deskripsi ?? "").toLowerCase().includes(q)
      );
    });
  }, [sortedRoles, roleSearch, statusFilter]);

  // Active selected role (defaults to first available role)
  const activeRole = useMemo(() => {
    if (selectedRoleUuid) {
      const found = sortedRoles.find((r) => r.uuid === selectedRoleUuid);
      if (found) return found;
    }
    return sortedRoles[0] ?? null;
  }, [sortedRoles, selectedRoleUuid]);

  const initialIds = useMemo(
    () => new Set((activeRole?.permissions ?? []).map((p) => p.uuid)),
    [activeRole],
  );

  const selectedIds = useMemo(() => {
    if (draftSelection && activeRole && draftSelection.roleUuid === activeRole.uuid) {
      return draftSelection.ids;
    }
    return initialIds;
  }, [draftSelection, activeRole, initialIds]);

  const hasUnsavedChanges = useMemo(() => {
    if (!activeRole || isSystemLockedRole(activeRole.namaRole)) return false;
    if (selectedIds.size !== initialIds.size) return true;
    for (const id of selectedIds) {
      if (!initialIds.has(id)) return true;
    }
    return false;
  }, [activeRole, selectedIds, initialIds]);

  const handleSelectRole = (nextUuid: string) => {
    if (nextUuid === activeRole?.uuid) return;
    if (hasUnsavedChanges) {
      setPendingSwitchRoleUuid(nextUuid);
      return;
    }
    setDraftSelection(null);
    setSelectedRoleUuid(nextUuid);
  };

  const handleConfirmSwitchRole = () => {
    if (!pendingSwitchRoleUuid) return;
    setDraftSelection(null);
    setSelectedRoleUuid(pendingSwitchRoleUuid);
    setPendingSwitchRoleUuid(null);
  };

  const updateDraft = (updater: (next: Set<string>) => void) => {
    if (!activeRole) return;
    const next = new Set(selectedIds);
    updater(next);
    setDraftSelection({ roleUuid: activeRole.uuid, ids: next });
  };

  const handleTogglePermission = (permissionUuid: string) => {
    updateDraft((next) => {
      if (next.has(permissionUuid)) next.delete(permissionUuid);
      else next.add(permissionUuid);
    });
  };

  const handleToggleModule = (
    permissionUuids: string[],
    shouldSelect: boolean,
  ) => {
    updateDraft((next) => {
      for (const uuid of permissionUuids) {
        if (shouldSelect) next.add(uuid);
        else next.delete(uuid);
      }
    });
  };

  const handleSelectAll = () => {
    updateDraft((next) => {
      next.clear();
      for (const perm of permissions) {
        next.add(perm.uuid);
      }
    });
  };

  const handleClearAll = () => {
    updateDraft((next) => {
      next.clear();
    });
  };

  const handleResetChanges = () => {
    setDraftSelection(null);
  };

  const handleSavePermissions = async () => {
    if (!activeRole) return;
    try {
      await updateRole.mutateAsync({
        uuid: activeRole.uuid,
        permissionUuids: Array.from(selectedIds),
      });
      setDraftSelection(null);
      toast.success(
        `Hak akses untuk ${formatRoleDisplayName(activeRole.namaRole)} berhasil disimpan.`,
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan hak akses role.",
      );
    }
  };

  const handleCreateRole = async (payload: CreateRolePayload) => {
    const created = await createRole.mutateAsync(payload);
    setDraftSelection(null);
    setSelectedRoleUuid(created.uuid);
    toast.success(`Role "${created.namaRole}" berhasil dibuat.`);
  };

  const handleUpdateRoleInfo = async (payload: UpdateRolePayload) => {
    const updated = await updateRole.mutateAsync(payload);
    toast.success(`Informasi role "${updated.namaRole}" berhasil diperbarui.`);
  };

  const handleDeactivateRole = async () => {
    if (!deactivateTarget) return;
    try {
      await deleteRole.mutateAsync(deactivateTarget.uuid);
      toast.success(`Role "${deactivateTarget.namaRole}" berhasil dinonaktifkan.`);
      setDeactivateTarget(null);
      setDraftSelection(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menonaktifkan role.",
      );
    }
  };

  const handleReactivateRole = async (role: RoleDetailItem) => {
    try {
      await updateRole.mutateAsync({ uuid: role.uuid, status: "ACTIVE" });
      toast.success(`Role "${role.namaRole}" kembali diaktifkan.`);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengaktifkan role.",
      );
    }
  };

  const editorOpen = createModalOpen || Boolean(editingRole);
  const handleEditorOpenChange = (open: boolean) => {
    if (!open) {
      onCreateModalOpenChange(false);
      setEditingRole(null);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      {/* Left Master Column: Daftar Role */}
      <aside className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-border/60 lg:sticky lg:top-6 lg:col-span-4">
        <div className="space-y-3 border-b border-border/50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Daftar Role
              </h2>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">{roles.length}</span>{" "}
                role terdaftar
              </p>
            </div>
            {canCreate ? (
              <Button
                type="button"
                size="sm"
                onClick={() => onCreateModalOpenChange(true)}
                className={cn(
                  dashboardPrimaryButtonClass,
                  "h-8 gap-1 px-3 text-xs lg:hidden",
                )}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Tambah</span>
              </Button>
            ) : null}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              placeholder="Cari role..."
              aria-label="Cari daftar role"
              className={cn(dashboardInputClass, "h-9 pl-10 pr-8 text-[13px]")}
            />
            {roleSearch ? (
              <button
                type="button"
                onClick={() => setRoleSearch("")}
                aria-label="Hapus pencarian role"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Filter status role"
            className="inline-flex w-full items-center rounded-full bg-dashboard-surface p-1 text-xs dark:bg-muted/50"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "ACTIVE", label: "Aktif" },
                { id: "INACTIVE", label: "Nonaktif" },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className={cn(
                    "flex-1 rounded-full px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-card text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="listbox"
          aria-label="Pilih role"
          className="max-h-[540px] divide-y divide-border/40 overflow-y-auto overscroll-contain"
        >
          {isLoadingRoles ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[74px] w-full rounded-xl" />
              ))}
            </div>
          ) : filteredRoles.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                Role tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Ubah kata kunci pencarian atau filter status.
              </p>
            </div>
          ) : (
            filteredRoles.map((role) => {
              const isSelected = activeRole?.uuid === role.uuid;
              const isLocked = isSystemLockedRole(role.namaRole);

              return (
                <button
                  key={role.uuid}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectRole(role.uuid)}
                  className={cn(
                    "relative flex w-full flex-col gap-1.5 px-4 py-3.5 text-left transition-colors cursor-pointer sm:px-5",
                    isSelected
                      ? "bg-primary/[0.06]"
                      : "hover:bg-dashboard-surface/65 dark:hover:bg-muted/30",
                  )}
                >
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-primary"
                    />
                  ) : null}

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "truncate text-[14px] font-semibold",
                            isSelected ? "text-primary" : "text-foreground",
                          )}
                        >
                          {formatRoleDisplayName(role.namaRole)}
                        </span>
                        {isLocked ? (
                          <Lock
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-label="Role sistem terkunci"
                          />
                        ) : null}
                      </div>
                      <span className="block truncate font-mono text-[11px] text-muted-foreground">
                        {role.namaRole}
                      </span>
                    </div>

                    {role.statusRole === "INACTIVE" ? (
                      <StatusDotPill label="Nonaktif" tone="neutral" />
                    ) : null}
                  </div>

                  <div className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" aria-hidden="true" />
                      <span className="font-mono tabular-nums">
                        {role.jumlahAkun}
                      </span>{" "}
                      akun
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="size-3" aria-hidden="true" />
                      <span className="font-mono tabular-nums">
                        {role.permissions.length}
                      </span>{" "}
                      izin
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Detail Column: Permission Matrix */}
      <div className="lg:col-span-8">
        <PermissionMatrixPanel
          role={activeRole}
          allPermissions={permissions}
          selectedIds={selectedIds}
          initialIds={initialIds}
          isLoadingPermissions={isLoadingPermissions}
          canUpdateRole={canUpdate}
          canDeleteRole={canDelete}
          isSavingPermissions={updateRole.isPending}
          isTogglingStatus={updateRole.isPending || deleteRole.isPending}
          onTogglePermission={handleTogglePermission}
          onToggleModule={handleToggleModule}
          onSelectAll={handleSelectAll}
          onClearAll={handleClearAll}
          onResetChanges={handleResetChanges}
          onSavePermissions={handleSavePermissions}
          onEditRole={(role) => setEditingRole(role)}
          onRequestDeactivate={(role) => setDeactivateTarget(role)}
          onReactivateRole={handleReactivateRole}
        />
      </div>

      {/* Create / Edit Role Dialog */}
      {editorOpen ? (
        <RoleEditorDialog
          key={editingRole?.uuid ?? "create-role"}
          open={editorOpen}
          onOpenChange={handleEditorOpenChange}
          role={editingRole}
          existingRoles={roles}
          onCreate={handleCreateRole}
          onUpdate={handleUpdateRoleInfo}
          isSubmitting={createRole.isPending || updateRole.isPending}
        />
      ) : null}

      {/* Deactivate Role Confirmation */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        title="Nonaktifkan Role?"
        description={
          deactivateTarget
            ? `Role "${deactivateTarget.namaRole}" akan dinonaktifkan dan tidak lagi muncul sebagai pilihan saat membuat atau mengubah akun.`
            : ""
        }
        confirmText="Ya, Nonaktifkan"
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleDeactivateRole}
      />

      {/* Unsaved Changes Guard on Role Switch */}
      <ConfirmDialog
        open={Boolean(pendingSwitchRoleUuid)}
        onOpenChange={(open) => !open && setPendingSwitchRoleUuid(null)}
        title="Buang perubahan hak akses?"
        description="Anda memiliki perubahan matriks izin yang belum disimpan pada role ini. Jika berpindah role sekarang, perubahan tersebut akan dibatalkan."
        confirmText="Ya, Buang & Pindah"
        cancelText="Tetap di Sini"
        variant="destructive"
        onConfirm={handleConfirmSwitchRole}
      />
    </div>
  );
}
