"use client";

import React, { useState, useMemo } from "react";
import {
  KeyRound,
  Plus,
  Search,
  Edit2,
  UserX,
  ShieldAlert,
  Filter,
  MoreVertical,
} from "lucide-react";
import {
  SkeletonTablePage,
  SkeletonTableRows,
} from "@/components/ui/skeleton-presets";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DashboardPageHeader,
  DashboardPageShell,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { hasAnyPermission, hasPermission } from "@/lib/rbac";
import {
  useAkunList,
  useCreateAkun,
  useUpdateAkun,
  useDeleteAkun,
} from "@/features/akun/hooks/useAkun";
import {
  AkunItem,
  CreateAkunPayload,
  StatusAkun,
  UpdateAkunPayload,
} from "@/features/akun/types";
import {
  useCabangList,
  useRolesList,
} from "@/features/wilayah/hooks/useWilayah";
import { formatRoleDisplayName } from "@/features/role/role-permissions.config";
import { getSumberPendaftaranMeta } from "@/hooks/api/useAnggota";
import { AkunEditorDialog } from "./components/AkunEditorDialog";

type StatusTab = "ALL" | StatusAkun;
type AccountTypeFilter = "ALL" | "NON_MEMBER" | "MEMBER";

const ACCOUNT_TYPE_OPTIONS = [
  { value: "ALL", label: "Semua Tipe Akun" },
  { value: "NON_MEMBER", label: "Admin Non-Anggota" },
  { value: "MEMBER", label: "Akun Anggota" },
];

const STATUS_FILTER_OPTIONS: Array<{ id: StatusTab; label: string }> = [
  { id: "ALL", label: "Semua Status" },
  { id: "ACTIVE", label: "Aktif" },
  { id: "INACTIVE", label: "Nonaktif" },
];

function getRoleChipClass(roleName: string): string {
  const upper = roleName.toUpperCase();
  if (upper === "SUPER_ADMIN" || upper === "ADMIN_DPP") {
    return "bg-primary/10 text-primary";
  }
  return "bg-dashboard-surface text-foreground/80 dark:bg-muted";
}

function getAccountInitials(name: string): string {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) return "AK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function ManajemenAkunPage() {
  const { user, isReady } = useCurrentUser();

  const canAccessPage = hasAnyPermission(user, [
    "AKUN_READ",
    "AKUN_CREATE",
    "AKUN_UPDATE",
    "MANAGE_ALL_CABANG",
  ]);
  const canCreate = hasPermission(user, "AKUN_CREATE");
  const canUpdate = hasPermission(user, "AKUN_UPDATE");
  const canDelete = hasPermission(user, "AKUN_DELETE");

  const [statusTab, setStatusTab] = useState<StatusTab>("ALL");
  const [accountTypeFilter, setAccountTypeFilter] =
    useState<AccountTypeFilter>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAkun, setEditingAkun] = useState<AkunItem | null>(null);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingAkun, setDeletingAkun] = useState<AkunItem | null>(null);

  const shouldFetchAccounts = isReady && canAccessPage;

  const { data: akunResponse, isLoading } = useAkunList({
    search: searchTerm,
    statusAkun: statusTab === "ALL" ? undefined : statusTab,
    currentPage,
    pageSize,
    enabled: shouldFetchAccounts,
  });

  const { data: cabangList = [], isLoading: isLoadingCabang } = useCabangList({
    pageSize: 500,
    mode: "dropdown",
    enabled: shouldFetchAccounts,
  });

  const { data: roleList = [], isLoading: isLoadingRoles } =
    useRolesList(shouldFetchAccounts);

  const createMutation = useCreateAkun();
  const updateMutation = useUpdateAkun();
  const deleteMutation = useDeleteAkun();

  const cabangById = useMemo(() => {
    const map = new Map<string, (typeof cabangList)[number]>();
    cabangList.forEach((c) => map.set(c.uuid, c));
    return map;
  }, [cabangList]);

  const rawAkunList = useMemo(() => akunResponse?.data ?? [], [akunResponse]);
  const pagination = akunResponse?.pagination ?? {
    currentPage: 1,
    pageSize,
    total: 0,
  };

  const filteredAkunList = useMemo(() => {
    if (accountTypeFilter === "ALL") return rawAkunList;
    if (accountTypeFilter === "NON_MEMBER") {
      return rawAkunList.filter((a) => !a.anggotaUuid && !a.anggota);
    }
    return rawAkunList.filter((a) => Boolean(a.anggotaUuid || a.anggota));
  }, [rawAkunList, accountTypeFilter]);

  const totalPages = Math.ceil(pagination.total / pageSize) || 1;
  const hasActiveFilters =
    searchTerm.length > 0 ||
    statusTab !== "ALL" ||
    accountTypeFilter !== "ALL";

  const handleOpenCreate = () => {
    setEditingAkun(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: AkunItem) => {
    setEditingAkun(item);
    setEditorOpen(true);
  };

  const handleOpenDelete = (item: AkunItem) => {
    setDeletingAkun(item);
    setDeleteConfirmOpen(true);
  };

  const handleCreate = async (payload: CreateAkunPayload) => {
    await createMutation.mutateAsync(payload);
    setEditorOpen(false);
  };

  const handleUpdate = async (payload: UpdateAkunPayload) => {
    await updateMutation.mutateAsync(payload);
    setEditorOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAkun) return;
    await deleteMutation.mutateAsync(deletingAkun.uuid);
    setDeletingAkun(null);
  };

  if (!isReady) {
    return (
      <SkeletonTablePage
        showTabs
        tabCount={3}
        columns={5}
        rows={6}
        className="mx-auto w-full max-w-[1440px] py-4 sm:py-5 lg:py-6"
        label="Memeriksa hak akses manajemen akun…"
      />
    );
  }

  if (!canAccessPage) {
    return (
      <DashboardPageShell>
        <DashboardPageHeader title="Akun Admin" />
        <div className="max-w-2xl rounded-2xl border border-amber-500/25 bg-card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">
                Akses terbatas — khusus Super Admin (DPP)
              </h2>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                Pengelolaan pembuatan akun admin, penugasan role, dan penautan
                cabang hanya tersedia bagi akun yang memiliki izin{" "}
                <span className="font-mono text-xs font-semibold text-foreground">
                  AKUN_CREATE
                </span>{" "}
                atau{" "}
                <span className="font-mono text-xs font-semibold text-foreground">
                  AKUN_UPDATE
                </span>
                .
              </p>
            </div>
          </div>
        </div>
      </DashboardPageShell>
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Header */}
      <DashboardPageHeader
        title="Akun Admin"
        description={
          <>
            Buat akun admin DPD/DPC (termasuk admin non-anggota), kelola role
            akses, tautan cabang wilayah, serta status aktif akun
            <span className="mx-2 text-border" aria-hidden="true">
              •
            </span>
            <span className="font-medium tabular-nums text-foreground/80">
              {pagination.total.toLocaleString("id-ID")} akun
            </span>
          </>
        }
        actions={
          canCreate ? (
            <Button
              type="button"
              onClick={handleOpenCreate}
              className="h-10 gap-2 rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Buat Akun Admin</span>
            </Button>
          ) : undefined
        }
      />

      {/* 2. Unified Elevated Table Card */}
      <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
            <div className="flex flex-col items-stretch justify-between gap-2.5 border-b border-border/50 px-5 py-4 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1 lg:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder="Cari email atau username..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-10 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="w-full sm:w-52">
                  <SearchableSelect
                    value={accountTypeFilter}
                    onValueChange={(val) =>
                      setAccountTypeFilter(val as AccountTypeFilter)
                    }
                    options={ACCOUNT_TYPE_OPTIONS}
                    placeholder="Filter tipe akun"
                    searchPlaceholder="Cari tipe..."
                    icon={<Filter className="h-4 w-4 text-muted-foreground" />}
                    triggerClassName={cn(
                      dashboardSelectTriggerClass,
                      "font-medium",
                    )}
                  />
                </div>

                <div className="w-full sm:w-40">
                  <Select
                    value={statusTab}
                    onValueChange={(val) => {
                      if (val) {
                        setStatusTab(val as StatusTab);
                        setCurrentPage(1);
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label="Filter status akun"
                      className={cn(dashboardSelectTriggerClass, "w-full")}
                    >
                      <SelectValue placeholder="Semua Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_FILTER_OPTIONS.map((opt) => (
                        <SelectItem key={opt.id} value={opt.id}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setSearchTerm("");
                      setStatusTab("ALL");
                      setAccountTypeFilter("ALL");
                      setCurrentPage(1);
                    }}
                    className="h-10 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-dashboard-surface hover:text-foreground cursor-pointer"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>

        <div
          role="region"
          aria-label="Tabel manajemen akun dan akses"
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <Table className="min-w-[820px]">
            <TableHeader className="sticky top-0 z-10 bg-dashboard-surface/75 dark:bg-muted/40">
              <TableRow className="border-b border-border/50 hover:bg-transparent">
                <TableHead className="h-11 px-4 first:pl-5 text-xs font-medium text-muted-foreground">
                  Akun &amp; Identitas
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Role Akses
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Cabang &amp; Wilayah
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="h-11 px-4 last:pr-5 text-right text-xs font-medium text-muted-foreground">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <SkeletonTableRows rows={6} columns={5} />
              ) : filteredAkunList.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-52 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface dark:bg-muted">
                        <KeyRound className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        Tidak ada akun ditemukan
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {hasActiveFilters
                          ? "Coba sesuaikan kata kunci pencarian atau filter."
                          : "Klik tombol Buat Akun Admin untuk menambahkan akun pertama."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAkunList.map((item) => {
                  const isSelf = item.uuid === user?.sub;
                  const isMember = Boolean(item.anggotaUuid || item.anggota);
                  const effectiveCabangUuid =
                    item.cabangUuid || item.anggota?.cabangUuid || null;
                  const cabangObj = effectiveCabangUuid
                    ? cabangById.get(effectiveCabangUuid)
                    : null;
                  const isActive = item.statusAkun === "ACTIVE";

                  const canDeactivate = canDelete && isActive && !isSelf;
                  const hasActions = canUpdate || canDeactivate;

                  return (
                    <TableRow
                      key={item.uuid}
                      className="border-b border-border/40 last:border-b-0 hover:bg-dashboard-surface/55 dark:hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="px-4 py-3.5 first:pl-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            aria-hidden="true"
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-dashboard-surface text-[12px] font-semibold tracking-tight text-foreground/80 dark:bg-muted"
                          >
                            {getAccountInitials(
                              item.anggota?.namaLengkap || item.username,
                            )}
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span className="text-[14px] font-medium text-foreground">
                                {item.username}
                              </span>
                              {isSelf ? (
                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                                  Anda
                                </span>
                              ) : null}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                              <span className="truncate">{item.email}</span>
                              <span className="text-border" aria-hidden="true">
                                ·
                              </span>
                              <span className="truncate">
                                {isMember
                                  ? item.anggota?.namaLengkap || "Anggota"
                                  : "Admin non-anggota"}
                              </span>
                              {item.sumberPendaftaran && (
                                <>
                                  <span
                                    className="text-border"
                                    aria-hidden="true"
                                  >
                                    ·
                                  </span>
                                  <span className="shrink-0">
                                    {
                                      getSumberPendaftaranMeta(
                                        item.sumberPendaftaran,
                                      ).shortLabel
                                    }
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        {item.roles && item.roles.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {item.roles.map((r) => (
                              <span
                                key={r.uuid}
                                className={cn(
                                  "inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium",
                                  getRoleChipClass(r.namaRole),
                                )}
                              >
                                {formatRoleDisplayName(r.namaRole)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground/75">
                            Tanpa role
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        {cabangObj ? (
                          <div className="space-y-0.5">
                            <div className="text-[13.5px] font-medium text-foreground">
                              {cabangObj.namaCabang}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {cabangObj.dpdId
                                ? `Tingkat DPD · ${cabangObj.provinsi}`
                                : cabangObj.dpcId
                                  ? `Tingkat DPC · ${cabangObj.kabupatenKota}`
                                  : `${cabangObj.kabupatenKota}, ${cabangObj.provinsi}`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground/75">
                            Nasional / tanpa cabang
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <StatusDotPill
                          label={isActive ? "Aktif" : "Nonaktif"}
                          tone={isActive ? "positive" : "neutral"}
                        />
                      </TableCell>

                      <TableCell className="px-4 py-3.5 last:pr-5 text-right">
                        {hasActions && (
                          <div className="flex items-center justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Menu aksi akun: ${item.username}`}
                                    className="h-8 w-8 shrink-0 rounded-full cursor-pointer text-muted-foreground hover:bg-dashboard-surface hover:text-foreground dark:hover:bg-muted"
                                  />
                                }
                              >
                                <MoreVertical
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                sideOffset={6}
                                className="min-w-44 rounded-xl p-1"
                              >
                                {canUpdate && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() => handleOpenEdit(item)}
                                  >
                                    <Edit2
                                      className="h-4 w-4 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>Edit Akun &amp; Akses</span>
                                  </DropdownMenuItem>
                                )}
                                {canDeactivate && (
                                  <>
                                    {canUpdate && <DropdownMenuSeparator />}
                                    <DropdownMenuItem
                                      variant="destructive"
                                      className="cursor-pointer rounded-lg text-[13px]"
                                      onClick={() => handleOpenDelete(item)}
                                    >
                                      <UserX
                                        className="h-4 w-4 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>Nonaktifkan Akun</span>
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {pagination.total > 0 && (
          <div className="border-t border-border/50 px-5 py-3.5">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={pagination.total}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              isFetching={isLoading}
            />
          </div>
        )}
      </section>

      {/* Slide-Over Drawer Buat / Edit Akun */}
      <AkunEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        akun={editingAkun}
        cabangList={cabangList}
        roleList={roleList}
        isLoadingCabang={isLoadingCabang}
        isLoadingRoles={isLoadingRoles}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Nonaktifkan Akun"
        description={`Apakah Anda yakin ingin menonaktifkan akun "${deletingAkun?.username}" (${deletingAkun?.email})? Pemilik akun tidak akan dapat login hingga diaktifkan kembali.`}
        confirmText="Ya, Nonaktifkan"
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </DashboardPageShell>
  );
}
