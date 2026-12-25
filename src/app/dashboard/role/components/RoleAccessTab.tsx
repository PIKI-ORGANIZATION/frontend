"use client";

import { useMemo, useState } from "react";
import { Lock, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardPrimaryButtonClass } from "@/components/dashboard/ui/dashboard-primitives";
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
  const [duplicateTemplateUuid, setDuplicateTemplateUuid] = useState<
    string | undefined
  >(undefined);
  const [deactivateTarget, setDeactivateTarget] =
    useState<RoleDetailItem | null>(null);
  const [pendingSwitchRoleUuid, setPendingSwitchRoleUuid] = useState<
    string | null
  >(null);

  const hasInactiveRoles = useMemo(
    () => roles.some((r) => r.statusRole === "INACTIVE"),
    [roles],
  );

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
    if (
      draftSelection &&
      activeRole &&
      draftSelection.roleUuid === activeRole.uuid
    ) {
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

  const handleToggleBatch = (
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
    setDuplicateTemplateUuid(undefined);
    setSelectedRoleUuid(created.uuid);
    toast.success(`Role "${formatRoleDisplayName(created.namaRole)}" berhasil dibuat.`);
  };

  const handleUpdateRoleInfo = async (payload: UpdateRolePayload) => {
    const updated = await updateRole.mutateAsync(payload);
    toast.success(
      `Informasi role "${formatRoleDisplayName(updated.namaRole)}" berhasil diperbarui.`,
    );
  };

  const handleDuplicateRole = (role: RoleDetailItem) => {
    setEditingRole(null);
    setDuplicateTemplateUuid(role.uuid);
    onCreateModalOpenChange(true);
  };

  const handleDeactivateRole = async () => {
    if (!deactivateTarget) return;
    try {
      await deleteRole.mutateAsync(deactivateTarget.uuid);
      toast.success(
        `Role "${formatRoleDisplayName(deactivateTarget.namaRole)}" berhasil dinonaktifkan.`,
      );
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
      toast.success(
        `Role "${formatRoleDisplayName(role.namaRole)}" kembali diaktifkan.`,
      );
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
      setDuplicateTemplateUuid(undefined);
    }
  };

  const totalPermissionsCount = permissions.length || 1;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      {/* Left Rail: Sleek Role Directory (3 cols) */}
      <aside className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent lg:sticky lg:top-6 lg:col-span-3">
        <div className="space-y-2.5 border-b border-border/50 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[14.5px] font-semibold tracking-tight text-foreground">
                Peran
              </h2>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {roles.length}
              </span>
            </div>
            {canCreate ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setDuplicateTemplateUuid(undefined);
                  onCreateModalOpenChange(true);
                }}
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

          {roles.length > 4 || roleSearch.length > 0 ? (
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Cari role..."
                aria-label="Cari daftar role"
                className="h-9 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-9 pr-8 text-[13px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
              />
              {roleSearch ? (
                <button
                  type="button"
                  onClick={() => setRoleSearch("")}
                  aria-label="Hapus pencarian role"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          {hasInactiveRoles ? (
            <div
              role="group"
              aria-label="Filter status role"
              className="inline-flex w-full items-center rounded-full bg-dashboard-surface p-0.5 text-xs"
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
                      "flex-1 rounded-full px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer",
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
          ) : null}
        </div>

        <div
          role="listbox"
          aria-label="Pilih role"
          className="max-h-[560px] space-y-1 overflow-y-auto overscroll-contain p-2"
        >
          {isLoadingRoles ? (
            <div className="space-y-1.5 p-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[66px] w-full rounded-xl" />
              ))}
            </div>
          ) : filteredRoles.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Role tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Coba kata kunci pencarian lain.
              </p>
            </div>
          ) : (
            filteredRoles.map((role) => {
              const isSelected = activeRole?.uuid === role.uuid;
              const isLocked = isSystemLockedRole(role.namaRole);
              const coveragePct = Math.min(
                100,
                Math.round(
                  (role.permissions.length / totalPermissionsCount) * 100,
                ),
              );

              return (
                <button
                  key={role.uuid}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectRole(role.uuid)}
                  className={cn(
                    "group flex w-full flex-col gap-2 rounded-xl border px-3 py-3 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "border-black/[0.06] bg-dashboard-surface text-foreground dark:border-transparent"
                      : "border-transparent hover:bg-dashboard-surface/55 dark:hover:bg-muted/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-[13.5px] font-semibold tracking-tight",
                        isSelected ? "text-primary" : "text-foreground",
                      )}
                    >
                      {formatRoleDisplayName(role.namaRole)}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isLocked ? (
                        <Lock
                          className="size-3.5 text-muted-foreground/80"
                          aria-label="Role sistem terkunci"
                        />
                      ) : null}
                      {role.statusRole === "INACTIVE" ? (
                        <span
                          className="size-2 rounded-full bg-muted-foreground/50"
                          title="Nonaktif"
                          aria-label="Nonaktif"
                        />
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
                      <span className="font-mono tabular-nums">
                        {role.jumlahAkun} akun
                      </span>
                      <span className="font-mono tabular-nums">
                        {role.permissions.length}/{permissions.length} izin
                      </span>
                    </div>

                    <div
                      aria-hidden="true"
                      className="h-[3px] w-full overflow-hidden rounded-full bg-border/60"
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-200 motion-reduce:transition-none",
                          isSelected ? "bg-primary" : "bg-foreground/25",
                        )}
                        style={{ width: `${coveragePct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Main Area: Enterprise Permission Matrix (9 cols) */}
      <div className="lg:col-span-9">
        <PermissionMatrixPanel
          role={activeRole}
          allPermissions={permissions}
          selectedIds={selectedIds}
          initialIds={initialIds}
          isLoadingPermissions={isLoadingPermissions}
          canCreateRole={canCreate}
          canUpdateRole={canUpdate}
          canDeleteRole={canDelete}
          isSavingPermissions={updateRole.isPending}
          isTogglingStatus={updateRole.isPending || deleteRole.isPending}
          onTogglePermission={handleTogglePermission}
          onToggleBatch={handleToggleBatch}
          onSelectAll={handleSelectAll}
          onClearAll={handleClearAll}
          onResetChanges={handleResetChanges}
          onSavePermissions={handleSavePermissions}
          onEditRole={(role) => setEditingRole(role)}
          onDuplicateRole={handleDuplicateRole}
          onRequestDeactivate={(role) => setDeactivateTarget(role)}
          onReactivateRole={handleReactivateRole}
        />
      </div>

      {/* Create / Edit Role Dialog */}
      {editorOpen ? (
        <RoleEditorDialog
          key={`${editingRole?.uuid ?? "create"}-${duplicateTemplateUuid ?? "none"}`}
          open={editorOpen}
          onOpenChange={handleEditorOpenChange}
          role={editingRole}
          initialTemplateRoleUuid={duplicateTemplateUuid}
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
            ? `Role "${formatRoleDisplayName(deactivateTarget.namaRole)}" akan dinonaktifkan dan tidak lagi muncul sebagai pilihan saat menugaskan akun.`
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
