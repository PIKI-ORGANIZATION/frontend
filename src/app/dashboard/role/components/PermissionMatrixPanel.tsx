"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  Edit2,
  Info,
  Loader2,
  Lock,
  Minus,
  MoreVertical,
  Power,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardPrimaryButtonClass } from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  type CrudActionKey,
  buildPermissionMatrix,
  formatRoleDisplayName,
  isSystemLockedRole,
} from "@/features/role/role-permissions.config";
import type { PermissionItem, RoleDetailItem } from "@/features/role/types";
import { cn } from "@/lib/utils";

type MatrixFilterMode = "ALL" | "ASSIGNED" | "UNASSIGNED";

const CRUD_COLUMNS: readonly { key: CrudActionKey; label: string }[] = [
  { key: "read", label: "Lihat" },
  { key: "create", label: "Buat" },
  { key: "update", label: "Ubah" },
  { key: "delete", label: "Hapus" },
];

interface PermissionMatrixPanelProps {
  role: RoleDetailItem | null;
  allPermissions: PermissionItem[];
  selectedIds: Set<string>;
  initialIds: Set<string>;
  isLoadingPermissions: boolean;
  canCreateRole: boolean;
  canUpdateRole: boolean;
  canDeleteRole: boolean;
  isSavingPermissions: boolean;
  isTogglingStatus: boolean;
  onTogglePermission: (permissionUuid: string) => void;
  onToggleBatch: (permissionUuids: string[], shouldSelect: boolean) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onResetChanges: () => void;
  onSavePermissions: () => void;
  onEditRole: (role: RoleDetailItem) => void;
  onDuplicateRole: (role: RoleDetailItem) => void;
  onRequestDeactivate: (role: RoleDetailItem) => void;
  onReactivateRole: (role: RoleDetailItem) => void;
}

interface TriStateCheckboxProps {
  id: string;
  checked: boolean;
  indeterminate?: boolean;
  modified?: boolean;
  disabled: boolean;
  label: string;
  title?: string;
  onChange: (nextChecked: boolean) => void;
}

function TriStateCheckbox({
  id,
  checked,
  indeterminate = false,
  modified = false,
  disabled,
  label,
  title,
  onChange,
}: TriStateCheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label
      htmlFor={id}
      title={title}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer hover:bg-dashboard-surface/90 dark:hover:bg-muted/60",
      )}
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
          "peer h-[18px] w-[18px] appearance-none rounded-[5px] border bg-card transition-colors motion-reduce:transition-none",
          modified
            ? "border-amber-500 ring-2 ring-amber-500/20"
            : "border-border/90",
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
  canCreateRole,
  canUpdateRole,
  canDeleteRole,
  isSavingPermissions,
  isTogglingStatus,
  onTogglePermission,
  onToggleBatch,
  onSelectAll,
  onClearAll,
  onResetChanges,
  onSavePermissions,
  onEditRole,
  onDuplicateRole,
  onRequestDeactivate,
  onReactivateRole,
}: PermissionMatrixPanelProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<MatrixFilterMode>("ALL");
  const [showTechnicalCodes, setShowTechnicalCodes] = useState(false);
  const [collapsedDomains, setCollapsedDomains] = useState<Set<string>>(
    () => new Set(),
  );

  const isLocked = isSystemLockedRole(role?.namaRole);
  const isInactive = role?.statusRole === "INACTIVE";
  const canEditMatrix = Boolean(role && canUpdateRole && !isLocked && !isInactive);

  const matrixDomains = useMemo(
    () => buildPermissionMatrix(allPermissions),
    [allPermissions],
  );

  const filteredDomains = useMemo(() => {
    const q = search.trim().toLowerCase();

    return matrixDomains
      .map((domain) => {
        const domainMatchesQuery =
          !q || domain.label.toLowerCase().includes(q);

        const matchingRows = domain.rows.filter((row) => {
          const selectedCount = row.allPermissions.filter((p) =>
            selectedIds.has(p.uuid),
          ).length;

          if (filterMode === "ASSIGNED" && selectedCount === 0) return false;
          if (
            filterMode === "UNASSIGNED" &&
            selectedCount === row.allPermissions.length
          ) {
            return false;
          }

          if (domainMatchesQuery) return true;

          if (
            row.label.toLowerCase().includes(q) ||
            row.description.toLowerCase().includes(q)
          ) {
            return true;
          }

          return row.allPermissions.some(
            (p) =>
              p.namaPermission.toLowerCase().includes(q) ||
              (p.deskripsi ?? "").toLowerCase().includes(q),
          );
        });

        return { ...domain, rows: matchingRows };
      })
      .filter((domain) => domain.rows.length > 0);
  }, [matrixDomains, search, filterMode, selectedIds]);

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

  const allExpanded =
    filteredDomains.length > 0 &&
    filteredDomains.every((d) => !collapsedDomains.has(d.id));

  const toggleDomainCollapse = (domainId: string) => {
    setCollapsedDomains((prev) => {
      const next = new Set(prev);
      if (next.has(domainId)) next.delete(domainId);
      else next.add(domainId);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setCollapsedDomains(new Set(matrixDomains.map((d) => d.id)));
    } else {
      setCollapsedDomains(new Set());
    }
  };

  if (!role) {
    return (
      <section className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-black/[0.04] bg-card p-8 text-center dark:border-transparent">
        <div className="flex size-11 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground dark:bg-muted">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-[15px] font-semibold text-foreground">
          Pilih Role untuk Mengatur Hak Akses
        </h3>
        <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
          Pilih salah satu peran pada panel sebelah kiri untuk meninjau atau
          memperbarui matriks izin per modul.
        </p>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
      {/* Compact Executive Role Header */}
      <div className="flex flex-col gap-3 border-b border-border/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] font-semibold tracking-tight text-foreground">
              {formatRoleDisplayName(role.namaRole)}
            </h2>
            {isLocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-2.5 py-0.5 text-[11.5px] font-medium text-muted-foreground dark:bg-muted">
                <Lock className="size-3" aria-hidden="true" />
                <span>Terkunci</span>
              </span>
            ) : isInactive ? (
              <StatusDotPill label="Nonaktif" tone="neutral" />
            ) : null}
            {showTechnicalCodes ? (
              <span className="font-mono text-[11.5px] text-muted-foreground">
                {role.namaRole}
              </span>
            ) : null}
          </div>

          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted-foreground">
            <span>
              {role.deskripsi?.trim() || "Konfigurasi hak akses modul sistem."}
            </span>
            <span className="text-border" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[12px] tabular-nums text-foreground/75">
              {role.jumlahAkun} akun
            </span>
            <span className="text-border" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[12px] tabular-nums text-foreground/75">
              {assignedCount}/{totalCount} izin
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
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

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Opsi lanjutan role"
                  className="size-9 rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground dark:hover:bg-muted cursor-pointer"
                />
              }
            >
              <MoreVertical className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="min-w-52 rounded-xl p-1"
            >
              {canCreateRole ? (
                <DropdownMenuItem
                  className="cursor-pointer rounded-lg text-[13px]"
                  onClick={() => onDuplicateRole(role)}
                >
                  <Copy className="size-4 shrink-0" aria-hidden="true" />
                  <span>Duplikat sebagai Role Baru</span>
                </DropdownMenuItem>
              ) : null}

              <DropdownMenuItem
                className="cursor-pointer rounded-lg text-[13px]"
                onClick={() => setShowTechnicalCodes((prev) => !prev)}
              >
                <Code2 className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {showTechnicalCodes
                    ? "Sembunyikan Kode Teknis"
                    : "Tampilkan Kode Teknis"}
                </span>
              </DropdownMenuItem>

              {canEditMatrix ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={assignedCount === totalCount}
                    className="cursor-pointer rounded-lg text-[13px]"
                    onClick={onSelectAll}
                  >
                    <Check className="size-4 shrink-0" aria-hidden="true" />
                    <span>Pilih Semua Izin ({totalCount})</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={assignedCount === 0}
                    className="cursor-pointer rounded-lg text-[13px]"
                    onClick={onClearAll}
                  >
                    <X className="size-4 shrink-0" aria-hidden="true" />
                    <span>Kosongkan Semua Izin</span>
                  </DropdownMenuItem>
                </>
              ) : null}

              {!isLocked && isInactive && canUpdateRole ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={isTogglingStatus}
                    className="cursor-pointer rounded-lg text-[13px] text-emerald-700 dark:text-emerald-400"
                    onClick={() => onReactivateRole(role)}
                  >
                    <Power className="size-4 shrink-0" aria-hidden="true" />
                    <span>Aktifkan Kembali Role</span>
                  </DropdownMenuItem>
                </>
              ) : null}

              {!isLocked && !isInactive && canDeleteRole ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isTogglingStatus || role.jumlahAkun > 0}
                    className="cursor-pointer rounded-lg text-[13px]"
                    onClick={() => onRequestDeactivate(role)}
                  >
                    <Power className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      {role.jumlahAkun > 0
                        ? `Nonaktifkan (${role.jumlahAkun} akun tertaut)`
                        : "Nonaktifkan Role"}
                    </span>
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Contextual Notice (only when locked or inactive) */}
      {isLocked ? (
        <div className="flex items-center gap-2.5 border-b border-border/50 bg-dashboard-surface/50 px-5 py-2.5 text-[12.5px] text-muted-foreground sm:px-6 dark:bg-muted/25">
          <Lock
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            Role sistem memiliki akses penuh seluruh modul dan bersifat hanya-baca untuk mencegah terkuncinya administrasi pusat.
          </span>
        </div>
      ) : isInactive ? (
        <div className="flex items-center gap-2.5 border-b border-amber-500/20 bg-amber-500/[0.06] px-5 py-2.5 text-[12.5px] text-amber-800 sm:px-6 dark:text-amber-300">
          <Info className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Role ini sedang nonaktif. Aktifkan kembali lewat menu aksi untuk mengubah izinnya.
          </span>
        </div>
      ) : null}

      {/* Slim Single-Row Filter Strip */}
      <div className="flex flex-col gap-2.5 border-b border-border/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="relative w-full sm:max-w-[260px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari modul atau fitur..."
            aria-label="Cari modul atau fitur"
            className="h-9 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-9 pr-8 text-[13px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian fitur"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div
            role="group"
            aria-label="Filter status izin"
            className="inline-flex items-center rounded-full bg-dashboard-surface p-0.5 text-xs"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "ASSIGNED", label: "Aktif" },
                { id: "UNASSIGNED", label: "Belum" },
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
                    "rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer",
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

          <button
            type="button"
            onClick={handleToggleExpandAll}
            className="rounded-lg px-2 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-dashboard-surface hover:text-foreground cursor-pointer"
          >
            {allExpanded ? "Ringkas" : "Buka semua"}
          </button>
        </div>
      </div>

      {/* Semantic Resource × Action Permission Matrix */}
      {isLoadingPermissions ? (
        <div className="space-y-3 p-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredDomains.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <Search className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-medium text-foreground">
            Tidak ada fitur yang cocok
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Coba bersihkan kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
          </p>
        </div>
      ) : (
        <div
          role="region"
          aria-label={`Matriks hak akses ${formatRoleDisplayName(role.namaRole)}`}
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border/60 bg-dashboard-surface/60 text-[12px] font-medium text-muted-foreground dark:bg-muted/30">
                <th
                  scope="col"
                  className="py-3 pl-5 pr-4 font-medium sm:pl-6 w-[36%]"
                >
                  Fitur &amp; Modul
                </th>
                {CRUD_COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className="w-16 px-1 py-3 text-center font-medium"
                  >
                    {col.label}
                  </th>
                ))}
                <th
                  scope="col"
                  className="py-3 pl-4 pr-5 font-medium sm:pr-6"
                >
                  Izin Khusus
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredDomains.map((domain) => {
                const isCollapsed = collapsedDomains.has(domain.id);
                const fullDomain =
                  matrixDomains.find((d) => d.id === domain.id) ?? domain;
                const domainIds = fullDomain.allPermissions.map((p) => p.uuid);
                const selectedInDomain = domainIds.filter((id) =>
                  selectedIds.has(id),
                ).length;
                const allDomainSelected =
                  domainIds.length > 0 && selectedInDomain === domainIds.length;
                const domainIndeterminate =
                  selectedInDomain > 0 && selectedInDomain < domainIds.length;

                return (
                  <Fragment key={domain.id}>
                    {/* Domain Section Row */}
                    <tr className="border-y border-border/50 bg-dashboard-surface/40 dark:bg-muted/20">
                      <td colSpan={6} className="px-3 py-1 sm:px-4">
                        <div className="flex items-center gap-1">
                          <TriStateCheckbox
                            id={`domain-toggle-${domain.id}`}
                            checked={allDomainSelected}
                            indeterminate={domainIndeterminate}
                            disabled={!canEditMatrix}
                            label={`Pilih seluruh izin pada modul ${domain.label}`}
                            onChange={(nextChecked) =>
                              onToggleBatch(domainIds, nextChecked)
                            }
                          />
                          <button
                            type="button"
                            aria-expanded={!isCollapsed}
                            onClick={() => toggleDomainCollapse(domain.id)}
                            className="flex flex-1 items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-dashboard-surface/70 dark:hover:bg-muted/40 cursor-pointer"
                          >
                            <span className="flex items-center gap-2 text-[13px] font-semibold tracking-tight text-foreground">
                              <ChevronDown
                                className={cn(
                                  "size-4 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                                  isCollapsed && "-rotate-90",
                                )}
                                aria-hidden="true"
                              />
                              <span>{domain.label}</span>
                            </span>
                            <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                              {selectedInDomain}/{domainIds.length}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Resource Matrix Rows */}
                    {!isCollapsed
                      ? domain.rows.map((row) => {
                          const rowIds = row.allPermissions.map((p) => p.uuid);
                          const selectedInRow = rowIds.filter((id) =>
                            selectedIds.has(id),
                          ).length;
                          const allRowSelected =
                            rowIds.length > 0 &&
                            selectedInRow === rowIds.length;
                          const rowIndeterminate =
                            selectedInRow > 0 && selectedInRow < rowIds.length;

                          return (
                            <tr
                              key={row.id}
                              className="border-b border-border/40 last:border-b-0 transition-colors hover:bg-dashboard-surface/35 dark:hover:bg-muted/20"
                            >
                              {/* Resource Name + Row Toggle */}
                              <th
                                scope="row"
                                className="py-2 pl-3 pr-4 font-normal sm:pl-4"
                              >
                                <div className="flex items-center gap-1.5">
                                  <TriStateCheckbox
                                    id={`row-toggle-${row.id}`}
                                    checked={allRowSelected}
                                    indeterminate={rowIndeterminate}
                                    disabled={!canEditMatrix}
                                    label={`Pilih semua izin untuk ${row.label}`}
                                    onChange={(nextChecked) =>
                                      onToggleBatch(rowIds, nextChecked)
                                    }
                                  />
                                  <div className="min-w-0 py-1">
                                    <div className="text-[13.5px] font-medium text-foreground">
                                      {row.label}
                                    </div>
                                    <div className="line-clamp-1 text-[12px] text-muted-foreground">
                                      {row.description}
                                    </div>
                                  </div>
                                </div>
                              </th>

                              {/* CRUD Action Columns */}
                              {CRUD_COLUMNS.map((col) => {
                                const perm = row.crud[col.key];
                                if (!perm) {
                                  return (
                                    <td
                                      key={col.key}
                                      className="px-1 py-2 text-center"
                                    >
                                      <span
                                        aria-label={`Tidak tersedia untuk ${row.label}`}
                                        className="select-none text-xs text-muted-foreground/30"
                                      >
                                        —
                                      </span>
                                    </td>
                                  );
                                }

                                const checked = selectedIds.has(perm.uuid);
                                const modified =
                                  checked !== initialIds.has(perm.uuid);

                                return (
                                  <td
                                    key={col.key}
                                    className="px-1 py-2 text-center"
                                  >
                                    <div className="inline-flex flex-col items-center">
                                      <TriStateCheckbox
                                        id={`perm-${perm.uuid}`}
                                        checked={checked}
                                        modified={modified}
                                        disabled={!canEditMatrix}
                                        label={`${col.label} ${row.label}`}
                                        title={`${perm.namaPermission}${perm.deskripsi ? ` — ${perm.deskripsi}` : ""}`}
                                        onChange={() =>
                                          onTogglePermission(perm.uuid)
                                        }
                                      />
                                      {showTechnicalCodes ? (
                                        <span className="max-w-[72px] truncate font-mono text-[9.5px] text-muted-foreground">
                                          {col.key.toUpperCase()}
                                        </span>
                                      ) : null}
                                    </div>
                                  </td>
                                );
                              })}

                              {/* Special Capability Pills */}
                              <td className="py-2 pl-4 pr-5 sm:pr-6">
                                {row.special.length === 0 ? (
                                  <span
                                    aria-hidden="true"
                                    className="select-none text-xs text-muted-foreground/30"
                                  >
                                    —
                                  </span>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {row.special.map(
                                      ({ permission, shortLabel }) => {
                                        const checked = selectedIds.has(
                                          permission.uuid,
                                        );
                                        const modified =
                                          checked !==
                                          initialIds.has(permission.uuid);
                                        const inputId = `perm-spec-${permission.uuid}`;

                                        return (
                                          <label
                                            key={permission.uuid}
                                            htmlFor={inputId}
                                            title={`${permission.namaPermission}${permission.deskripsi ? ` — ${permission.deskripsi}` : ""}`}
                                            className={cn(
                                              "inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors motion-reduce:transition-none",
                                              "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
                                              canEditMatrix
                                                ? "cursor-pointer"
                                                : "cursor-not-allowed opacity-75",
                                              checked
                                                ? "border-primary/30 bg-primary/[0.09] text-primary"
                                                : "border-border/80 bg-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                                              modified &&
                                                "border-amber-500/70 ring-1 ring-amber-500/25",
                                            )}
                                          >
                                            <input
                                              id={inputId}
                                              type="checkbox"
                                              checked={checked}
                                              disabled={!canEditMatrix}
                                              onChange={() =>
                                                onTogglePermission(
                                                  permission.uuid,
                                                )
                                              }
                                              className="sr-only"
                                            />
                                            <span
                                              aria-hidden="true"
                                              className={cn(
                                                "flex size-3.5 items-center justify-center rounded-full border transition-colors",
                                                checked
                                                  ? "border-primary bg-primary text-primary-foreground"
                                                  : "border-muted-foreground/40 bg-transparent",
                                              )}
                                            >
                                              {checked ? (
                                                <Check className="size-2.5 stroke-[3]" />
                                              ) : null}
                                            </span>
                                            <span>{shortLabel}</span>
                                            {showTechnicalCodes ? (
                                              <span className="font-mono text-[10px] opacity-70">
                                                ({permission.namaPermission})
                                              </span>
                                            ) : null}
                                          </label>
                                        );
                                      },
                                    )}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Subtle Footer Note when clean */}
      {!diffStats.isDirty && !isLocked && !isInactive ? (
        <div className="border-t border-border/50 px-5 py-3 text-[12px] text-muted-foreground sm:px-6">
          Perubahan hak akses mulai berlaku setelah pengguna dengan role terkait login ulang.
        </div>
      ) : null}

      {/* Sticky Unsaved Changes Bar */}
      {diffStats.isDirty && canEditMatrix ? (
        <div
          role="region"
          aria-live="polite"
          aria-label="Simpan perubahan hak akses"
          className="sticky bottom-0 z-20 flex flex-col gap-3 border-t border-primary/20 bg-card/95 px-5 py-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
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
              className={cn(
                dashboardPrimaryButtonClass,
                "h-9 px-4 text-[13px]",
              )}
            >
              {isSavingPermissions ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  <span>Menyimpan…</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>Simpan Perubahan</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
