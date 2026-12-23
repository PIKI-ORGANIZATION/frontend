"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Edit2,
  Info,
  Loader2,
  Lock,
  Minus,
  Power,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dashboardInputClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  formatPermissionLabel,
  formatRoleDisplayName,
  groupPermissionsByModule,
  isSystemLockedRole,
} from "@/features/role/role-permissions.config";
import type { PermissionItem, RoleDetailItem } from "@/features/role/types";
import { cn } from "@/lib/utils";

type MatrixFilterMode = "ALL" | "ASSIGNED" | "UNASSIGNED";

interface PermissionMatrixPanelProps {
  role: RoleDetailItem | null;
  allPermissions: PermissionItem[];
  selectedIds: Set<string>;
  initialIds: Set<string>;
  isLoadingPermissions: boolean;
  canUpdateRole: boolean;
  canDeleteRole: boolean;
  isSavingPermissions: boolean;
  isTogglingStatus: boolean;
  onTogglePermission: (permissionUuid: string) => void;
  onToggleModule: (permissionUuids: string[], shouldSelect: boolean) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onResetChanges: () => void;
  onSavePermissions: () => void;
  onEditRole: (role: RoleDetailItem) => void;
  onRequestDeactivate: (role: RoleDetailItem) => void;
  onReactivateRole: (role: RoleDetailItem) => void;
}

interface ModuleTriStateCheckboxProps {
  id: string;
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  label: string;
  onChange: (nextChecked: boolean) => void;
}

function ModuleTriStateCheckbox({
  id,
  checked,
  indeterminate,
  disabled,
  label,
  onChange,
}: ModuleTriStateCheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label
      htmlFor={id}
      className={cn(
        "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer hover:bg-dashboard-surface dark:hover:bg-muted/60",
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
        className={cn(
          "peer h-[18px] w-[18px] appearance-none rounded-[5px] border border-border bg-card transition-colors motion-reduce:transition-none",
          "checked:border-primary checked:bg-primary",
          "indeterminate:border-primary indeterminate:bg-primary",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          "disabled:cursor-not-allowed",
        )}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute flex items-center justify-center text-primary-foreground opacity-0 transition-opacity peer-checked:opacity-100 peer-indeterminate:opacity-0"
      >
        <Check className="size-3.5 stroke-[3]" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute flex items-center justify-center text-primary-foreground opacity-0 transition-opacity peer-indeterminate:opacity-100"
      >
        <Minus className="size-3.5 stroke-[3]" />
      </span>
    </label>
  );
}

export function PermissionMatrixPanel({
  role,
  allPermissions,
  selectedIds,
  initialIds,
  isLoadingPermissions,
  canUpdateRole,
  canDeleteRole,
  isSavingPermissions,
  isTogglingStatus,
  onTogglePermission,
  onToggleModule,
  onSelectAll,
  onClearAll,
  onResetChanges,
  onSavePermissions,
  onEditRole,
  onRequestDeactivate,
  onReactivateRole,
}: PermissionMatrixPanelProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<MatrixFilterMode>("ALL");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  );

  const isLocked = isSystemLockedRole(role?.namaRole);
  const isInactive = role?.statusRole === "INACTIVE";
  const canEditMatrix = Boolean(role && canUpdateRole && !isLocked && !isInactive);

  const groupedSections = useMemo(
    () => groupPermissionsByModule(allPermissions),
    [allPermissions],
  );

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groupedSections
      .map((section) => {
        const items = section.permissions.filter((perm) => {
          const isSelected = selectedIds.has(perm.uuid);
          if (filterMode === "ASSIGNED" && !isSelected) return false;
          if (filterMode === "UNASSIGNED" && isSelected) return false;
          if (!q) return true;
          const label = formatPermissionLabel(perm.namaPermission).toLowerCase();
          return (
            perm.namaPermission.toLowerCase().includes(q) ||
            label.includes(q) ||
            (perm.deskripsi ?? "").toLowerCase().includes(q) ||
            section.label.toLowerCase().includes(q)
          );
        });
        return { ...section, permissions: items };
      })
      .filter((section) => section.permissions.length > 0);
  }, [groupedSections, search, filterMode, selectedIds]);

  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const id of selectedIds) {
      if (!initialIds.has(id)) added += 1;
    }
    for (const id of initialIds) {
      if (!selectedIds.has(id)) removed += 1;
    }
    return { added, removed, isDirty: added > 0 || removed > 0 };
  }, [selectedIds, initialIds]);

  const assignedCount = selectedIds.size;
  const totalCount = allPermissions.length;
  const unassignedCount = Math.max(totalCount - assignedCount, 0);

  const allExpanded =
    filteredSections.length > 0 &&
    filteredSections.every((s) => !collapsedGroups.has(s.id));

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setCollapsedGroups(new Set(groupedSections.map((s) => s.id)));
    } else {
      setCollapsedGroups(new Set());
    }
  };

  if (!role) {
    return (
      <section className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-black/[0.04] bg-card p-8 text-center dark:border-border/60">
        <div className="flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground dark:bg-muted">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-[15px] font-semibold text-foreground">
          Pilih Role untuk Melihat Hak Akses
        </h3>
        <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
          Klik salah satu role di daftar sebelah kiri untuk melihat atau
          mengatur matriks izin tiap modul dashboard.
        </p>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-border/60">
      {/* Header Role Detail */}
      <div className="border-b border-border/50 px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-semibold tracking-tight text-foreground">
                {formatRoleDisplayName(role.namaRole)}
              </h2>
              <span className="rounded-md bg-dashboard-surface px-2 py-0.5 font-mono text-[11.5px] font-medium text-muted-foreground dark:bg-muted">
                {role.namaRole}
              </span>
              <StatusDotPill
                label={role.statusRole === "ACTIVE" ? "Aktif" : "Nonaktif"}
                tone={role.statusRole === "ACTIVE" ? "positive" : "neutral"}
              />
            </div>

            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              {role.deskripsi?.trim() ||
                "Belum ada keterangan khusus untuk role ini."}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5" aria-hidden="true" />
                <span className="font-mono font-medium tabular-nums text-foreground/85">
                  {role.jumlahAkun}
                </span>{" "}
                akun tertaut
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                <span className="font-mono font-medium tabular-nums text-foreground/85">
                  {assignedCount} / {totalCount}
                </span>{" "}
                izin aktif
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {canUpdateRole && !isLocked ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditRole(role)}
                className="h-9 gap-1.5 rounded-full border-border/70 px-3.5 text-[13px] font-medium cursor-pointer"
              >
                <Edit2 className="size-3.5" aria-hidden="true" />
                <span>Ubah Info</span>
              </Button>
            ) : null}

            {!isLocked && isInactive && canUpdateRole ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isTogglingStatus}
                onClick={() => onReactivateRole(role)}
                className="h-9 gap-1.5 rounded-full border-emerald-500/40 px-3.5 text-[13px] font-medium text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400 cursor-pointer"
              >
                {isTogglingStatus ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Power className="size-3.5" aria-hidden="true" />
                )}
                <span>Aktifkan</span>
              </Button>
            ) : null}

            {!isLocked && !isInactive && canDeleteRole ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isTogglingStatus || role.jumlahAkun > 0}
                title={
                  role.jumlahAkun > 0
                    ? `Role masih digunakan oleh ${role.jumlahAkun} akun aktif`
                    : "Nonaktifkan role ini"
                }
                onClick={() => onRequestDeactivate(role)}
                className="h-9 gap-1.5 rounded-full border-destructive/35 px-3.5 text-[13px] font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed cursor-pointer"
              >
                <Power className="size-3.5" aria-hidden="true" />
                <span>Nonaktifkan</span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* System Role Lock / Inactive Notice */}
        {isLocked ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border/60 bg-dashboard-surface/80 px-3.5 py-2.5 text-[12.5px] text-muted-foreground dark:bg-muted/40">
            <Lock
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              <strong className="font-medium text-foreground">
                Role sistem dilindungi.
              </strong>{" "}
              SUPER_ADMIN memiliki akses penuh ke seluruh modul untuk mencegah
              terkuncinya administrasi pusat, sehingga matriks izinnya bersifat
              hanya-baca.
            </span>
          </div>
        ) : isInactive ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:text-amber-300">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Role ini berstatus <strong>Nonaktif</strong>. Aktifkan kembali
              terlebih dahulu jika ingin memperbarui matriks hak aksesnya.
            </span>
          </div>
        ) : null}
      </div>

      {/* Filter & Bulk Action Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border/50 px-5 py-3.5 sm:px-6">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari izin atau kode permission..."
              aria-label="Cari permission"
              className={cn(dashboardInputClass, "pl-10 pr-8")}
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian izin"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Filter status izin"
              className="inline-flex items-center rounded-full bg-dashboard-surface p-1 text-xs dark:bg-muted/50"
            >
              {(
                [
                  { id: "ALL", label: "Semua", count: totalCount },
                  { id: "ASSIGNED", label: "Aktif", count: assignedCount },
                  {
                    id: "UNASSIGNED",
                    label: "Belum Dipilih",
                    count: unassignedCount,
                  },
                ] as const
              ).map((opt) => {
                const active = filterMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilterMode(opt.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-card text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono text-[11px] tabular-nums opacity-75">
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {canEditMatrix ? (
              <>
                <button
                  type="button"
                  onClick={onSelectAll}
                  disabled={assignedCount === totalCount}
                  className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  Pilih semua izin
                </button>
                <span className="text-border" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onClearAll}
                  disabled={assignedCount === 0}
                  className="font-medium text-muted-foreground hover:text-foreground hover:underline disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  Kosongkan semua
                </button>
              </>
            ) : (
              <span className="text-muted-foreground">
                Menampilkan {filteredSections.reduce((acc, s) => acc + s.permissions.length, 0)}{" "}
                dari {totalCount} izin terdaftar
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleExpandAll}
            className="font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {allExpanded ? "Tutup semua grup" : "Buka semua grup"}
          </button>
        </div>
      </div>

      {/* Grouped Permission Matrix */}
      <div className="space-y-3 p-5 sm:p-6">
        {isLoadingPermissions ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 p-4 space-y-3"
              >
                <Skeleton className="h-5 w-48" />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Skeleton className="h-11 w-full rounded-lg" />
                  <Skeleton className="h-11 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 py-12 text-center">
            <Search className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-foreground">
              Tidak ada permission yang cocok
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Coba ubah kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
            </p>
          </div>
        ) : (
          filteredSections.map((section) => {
            const isCollapsed = collapsedGroups.has(section.id);
            const fullSection =
              groupedSections.find((g) => g.id === section.id) ?? section;
            const moduleIds = fullSection.permissions.map((p) => p.uuid);
            const selectedInModule = moduleIds.filter((id) =>
              selectedIds.has(id),
            ).length;
            const isAllModuleSelected =
              moduleIds.length > 0 && selectedInModule === moduleIds.length;
            const isModuleIndeterminate =
              selectedInModule > 0 && selectedInModule < moduleIds.length;

            return (
              <div
                key={section.id}
                className="overflow-hidden rounded-xl border border-border/60 bg-background/40 dark:bg-muted/15"
              >
                {/* Module Header */}
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 sm:px-3">
                  <div className="flex min-w-0 flex-1 items-center gap-1">
                    <ModuleTriStateCheckbox
                      id={`module-checkbox-${section.id}`}
                      checked={isAllModuleSelected}
                      indeterminate={isModuleIndeterminate}
                      disabled={!canEditMatrix}
                      label={`Pilih semua izin modul ${section.label}`}
                      onChange={(nextChecked) =>
                        onToggleModule(moduleIds, nextChecked)
                      }
                    />
                    <button
                      type="button"
                      onClick={() => toggleGroupCollapse(section.id)}
                      aria-expanded={!isCollapsed}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-dashboard-surface/70 dark:hover:bg-muted/40 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-foreground">
                          {section.label}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {section.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-medium tabular-nums",
                            selectedInModule > 0
                              ? "bg-primary/10 text-primary"
                              : "bg-dashboard-surface text-muted-foreground dark:bg-muted",
                          )}
                        >
                          {selectedInModule}/{moduleIds.length}
                        </span>
                        <ChevronDown
                          className={cn(
                            "size-4 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                            isCollapsed && "-rotate-90",
                          )}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Module Permissions Grid */}
                {!isCollapsed ? (
                  <div className="grid grid-cols-1 gap-1.5 border-t border-border/50 bg-card p-3 sm:grid-cols-2 sm:p-3.5">
                    {section.permissions.map((perm) => {
                      const checked = selectedIds.has(perm.uuid);
                      const wasInitiallyChecked = initialIds.has(perm.uuid);
                      const isModified = checked !== wasInitiallyChecked;
                      const inputId = `perm-${perm.uuid}`;

                      return (
                        <label
                          key={perm.uuid}
                          htmlFor={inputId}
                          className={cn(
                            "group flex min-h-[44px] items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors motion-reduce:transition-none",
                            canEditMatrix
                              ? "cursor-pointer hover:bg-dashboard-surface/70 dark:hover:bg-muted/35"
                              : "cursor-default",
                            checked
                              ? "border-primary/25 bg-primary/[0.03]"
                              : "border-transparent bg-dashboard-surface/35 dark:bg-muted/20",
                            isModified &&
                              "border-amber-500/45 bg-amber-500/[0.05]",
                          )}
                        >
                          <span className="relative mt-0.5 inline-flex shrink-0 items-center justify-center">
                            <input
                              id={inputId}
                              type="checkbox"
                              checked={checked}
                              disabled={!canEditMatrix}
                              onChange={() => onTogglePermission(perm.uuid)}
                              className={cn(
                                "peer h-[18px] w-[18px] appearance-none rounded-[5px] border border-border bg-card transition-colors motion-reduce:transition-none",
                                "checked:border-primary checked:bg-primary",
                                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                                "disabled:cursor-not-allowed disabled:opacity-70",
                              )}
                            />
                            <Check
                              aria-hidden="true"
                              className="pointer-events-none absolute size-3.5 stroke-[3] text-primary-foreground opacity-0 transition-opacity peer-checked:opacity-100"
                            />
                          </span>

                          <span className="min-w-0 flex-1 space-y-0.5">
                            <span className="block text-[13px] font-medium leading-snug text-foreground">
                              {formatPermissionLabel(perm.namaPermission)}
                            </span>
                            <span className="block truncate font-mono text-[11px] text-muted-foreground">
                              {perm.namaPermission}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {/* Subtle JWT note when clean */}
      {!diffStats.isDirty && !isLocked && !isInactive ? (
        <div className="border-t border-border/50 px-5 py-3 text-xs text-muted-foreground sm:px-6">
          Catatan: Perubahan hak akses pada role akan aktif setelah pengguna
          dengan role terkait melakukan login ulang.
        </div>
      ) : null}

      {/* Sticky Unsaved Changes Bar */}
      {diffStats.isDirty && canEditMatrix ? (
        <div
          role="region"
          aria-live="polite"
          aria-label="Simpan perubahan hak akses"
          className="sticky bottom-0 z-20 flex flex-col gap-3 border-t border-primary/20 bg-card/95 px-5 py-3.5 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-foreground">
              <span>Perubahan hak akses belum disimpan</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-dashboard-surface px-2.5 py-0.5 font-mono text-[11.5px] tabular-nums dark:bg-muted">
                {diffStats.added > 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    +{diffStats.added}
                  </span>
                ) : null}
                {diffStats.added > 0 && diffStats.removed > 0 ? (
                  <span className="text-muted-foreground">/</span>
                ) : null}
                {diffStats.removed > 0 ? (
                  <span className="text-destructive">-{diffStats.removed}</span>
                ) : null}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Akun yang terhubung ke role ini perlu login ulang agar izin baru
              diterapkan.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSavingPermissions}
              onClick={onResetChanges}
              className="h-9 gap-1.5 rounded-full border-border/70 px-3.5 text-[13px] font-medium cursor-pointer"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Batalkan</span>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSavingPermissions}
              onClick={onSavePermissions}
              className={cn(dashboardPrimaryButtonClass, "h-9 px-4 text-[13px]")}
            >
              {isSavingPermissions ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  <span>Menyimpan…</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>Simpan Hak Akses</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
