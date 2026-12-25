"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, RotateCcw, Search, X } from "lucide-react";
import { toast } from "sonner";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabCount,
  DashboardTabsList,
  DashboardTabsTrigger,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkeletonTablePage } from "@/components/ui/skeleton-presets";
import { Tabs } from "@/components/ui/tabs";
import {
  useAdminBidangProfesiList,
  useArchiveBidangProfesi,
  useDeleteBidangProfesi,
  usePekerjaanOptions,
  useToggleBidangProfesiStatus,
} from "@/hooks/api/useBidangProfesi";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDebounce } from "@/hooks/useDebounce";
import { extractCmsErrorMessage } from "@/lib/cms";
import { resolveBidangProfesiCmsAccess } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { BidangProfesi, StatusPublikasi } from "@/types/cms";
import { BidangProfesiDetailDrawer } from "./components/BidangProfesiDetailDrawer";
import { BidangProfesiTable } from "./components/BidangProfesiTable";
import { MasterPekerjaanTab } from "./components/MasterPekerjaanTab";

type ActiveTab = "bidang" | "pekerjaan";
type StatusFilter = "ALL" | StatusPublikasi;

const DEFAULT_PAGE_SIZE = 20;

const STATUS_FILTER_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: "ALL", label: "Semua Status" },
  { key: "PUBLISHED", label: "Tayang" },
  { key: "DRAFT", label: "Draf" },
  { key: "ARCHIVED", label: "Arsip" },
];

export default function BidangProfesiCmsPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveBidangProfesiCmsAccess(user), [user]);

  const [activeTab, setActiveTab] = useState<ActiveTab>("bidang");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [inspectItem, setInspectItem] = useState<BidangProfesi | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<BidangProfesi | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<BidangProfesi | null>(null);
  const [createPekerjaanOpen, setCreatePekerjaanOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 350);

  const listQuery = useAdminBidangProfesiList(
    {
      search: debouncedSearch.trim() || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      fixed: statusFilter === "ALL" ? "all" : undefined,
      currentPage,
      pageSize,
    },
    { enabled: isReady && access.canView },
  );

  const pekerjaanOptionsQuery = usePekerjaanOptions({
    enabled: isReady && access.canView,
  });

  const toggleStatusMutation = useToggleBidangProfesiStatus();
  const archiveMutation = useArchiveBidangProfesi();
  const deleteMutation = useDeleteBidangProfesi();

  const items = listQuery.data?.items ?? [];
  const totalItems = listQuery.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const mappingStats = useMemo(() => {
    const opts = pekerjaanOptionsQuery.data ?? [];
    let mapped = 0;
    let unmapped = 0;
    for (const opt of opts) {
      if (opt.bidangProfesiUuid) mapped += 1;
      else unmapped += 1;
    }
    return { total: opts.length, mapped, unmapped };
  }, [pekerjaanOptionsQuery.data]);

  const hasActiveFilters = Boolean(search.trim() || statusFilter !== "ALL");

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCurrentPage(1);
  };

  const handleToggleStatus = (item: BidangProfesi) => {
    toggleStatusMutation.mutate(item.uuid, {
      onSuccess: () => {
        const nextStatus: StatusPublikasi =
          item.statusPublikasi === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
        toast.success(
          nextStatus === "PUBLISHED"
            ? `"${item.nama}" berhasil diterbitkan`
            : `"${item.nama}" diubah menjadi Draf`,
        );
        setInspectItem((prev) =>
          prev?.uuid === item.uuid
            ? { ...prev, statusPublikasi: nextStatus }
            : prev,
        );
      },
      onError: (err) =>
        toast.error(
          extractCmsErrorMessage(err, "Gagal mengubah status publikasi"),
        ),
    });
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    archiveMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.nama}" berhasil diarsipkan`);
        setArchiveTarget(null);
        setInspectItem((prev) =>
          prev?.uuid === target.uuid
            ? { ...prev, statusPublikasi: "ARCHIVED" }
            : prev,
        );
      },
      onError: (err) =>
        toast.error(
          extractCmsErrorMessage(err, "Gagal mengarsipkan bidang profesi"),
        ),
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    deleteMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.nama}" berhasil dihapus`);
        setDeleteTarget(null);
        setInspectItem((prev) => (prev?.uuid === target.uuid ? null : prev));
      },
      onError: (err) =>
        toast.error(
          extractCmsErrorMessage(err, "Gagal menghapus bidang profesi"),
        ),
    });
  };

  const busyUuid = toggleStatusMutation.isPending
    ? (toggleStatusMutation.variables ?? null)
    : null;

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonTablePage
          showTabs
          tabCount={2}
          columns={6}
          rows={6}
          label="Memuat CMS Bidang Profesi…"
        />
      </DashboardPageShell>
    );
  }

  if (!access.canView) {
    return (
      <AccessDeniedState
        title="Akses CMS Bidang Profesi Ditolak"
        description="Halaman ini dikelola secara nasional oleh DPP atau akun dengan izin BIDANG_PROFESI_MANAGE."
      />
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Header */}
      <DashboardPageHeader
        title="CMS Bidang Profesi"
        description="Kelola klasifikasi bidang profesi nasional dan master pekerjaan anggota PIKI."
        actions={
          access.canManage ? (
            activeTab === "bidang" ? (
              <Button
                size="sm"
                className={dashboardPrimaryButtonClass}
                nativeButton={false}
                render={<Link href="/dashboard/bidang-profesi/baru" />}
              >
                <Plus className="size-4" />
                <span>Tambah Bidang Profesi</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setCreatePekerjaanOpen(true)}
                className={dashboardPrimaryButtonClass}
              >
                <Plus className="size-4" />
                <span>Tambah Pekerjaan</span>
              </Button>
            )
          ) : undefined
        }
      />

      {/* 2. Top-level Tabs (Bidang Profesi | Master Pekerjaan) */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as ActiveTab)}
      >
        <DashboardTabsList aria-label="Bagian Bidang Profesi">
          <DashboardTabsTrigger value="bidang">
            <span>Bidang Profesi</span>
            <DashboardTabCount>{totalItems}</DashboardTabCount>
          </DashboardTabsTrigger>
          <DashboardTabsTrigger value="pekerjaan">
            <span>Master Pekerjaan</span>
            <DashboardTabCount>{mappingStats.total}</DashboardTabCount>
          </DashboardTabsTrigger>
        </DashboardTabsList>
      </Tabs>

      {/* 3. Konten Tab Aktif */}
      {activeTab === "pekerjaan" ? (
        <MasterPekerjaanTab
          canManage={access.canManage}
          createOpen={createPekerjaanOpen}
          onCreateOpenChange={setCreatePekerjaanOpen}
        />
      ) : (
        <>
          {/* Toolbar Pencarian & Status Publikasi */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari nama atau deskripsi bidang profesi…"
                aria-label="Cari bidang profesi"
                className={cn(dashboardInputClass, "pl-9.5 pr-9")}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    if (val) {
                      setStatusFilter(val as StatusFilter);
                      setCurrentPage(1);
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter status bidang profesi"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_FILTER_OPTIONS.map((opt) => (
                      <SelectItem key={opt.key} value={opt.key}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleResetFilters}
                  className="h-10 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset</span>
                </Button>
              ) : null}
            </div>
          </div>

          {/* Tabel / Loading / Error */}
          {listQuery.isLoading ? (
            <SkeletonTablePage
              columns={6}
              rows={6}
              label="Memuat daftar bidang profesi…"
            />
          ) : listQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl bg-card px-6 py-12 text-center"
            >
              <p className="text-[15px] font-semibold text-foreground">
                Gagal memuat daftar bidang profesi
              </p>
              <p className="mt-1 max-w-md text-[13.5px] text-muted-foreground">
                {extractCmsErrorMessage(
                  listQuery.error,
                  "Terjadi kesalahan saat menghubungi server.",
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => listQuery.refetch()}
                className="mt-4 h-9 rounded-full px-4 text-[13.5px] cursor-pointer"
              >
                Coba Lagi
              </Button>
            </div>
          ) : (
            <>
              <BidangProfesiTable
                items={items}
                canManage={access.canManage}
                busyUuid={busyUuid}
                onInspect={setInspectItem}
                onToggleStatus={handleToggleStatus}
                onArchive={setArchiveTarget}
                onDelete={setDeleteTarget}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={handleResetFilters}
              />

              {totalItems > 0 ? (
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={pageSize}
                  isFetching={listQuery.isFetching}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                />
              ) : null}
            </>
          )}
        </>
      )}

      {/* Detail Drawer Bidang Profesi */}
      <BidangProfesiDetailDrawer
        item={inspectItem}
        canManage={access.canManage}
        isBusy={Boolean(inspectItem && busyUuid === inspectItem.uuid)}
        onClose={() => setInspectItem(null)}
        onToggleStatus={handleToggleStatus}
        onArchive={setArchiveTarget}
        onDelete={setDeleteTarget}
      />

      {/* Konfirmasi Arsip */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => {
          if (!open && !archiveMutation.isPending) setArchiveTarget(null);
        }}
        title="Arsipkan Bidang Profesi?"
        description={
          archiveTarget
            ? `"${archiveTarget.nama}" akan disembunyikan dari halaman publik, namun pemetaan pekerjaannya tetap tersimpan dan bidang dapat diterbitkan kembali kapan saja.`
            : ""
        }
        confirmText={archiveMutation.isPending ? "Mengarsipkan…" : "Arsipkan"}
        cancelText="Batal"
        onConfirm={handleConfirmArchive}
      />

      {/* Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
        title="Hapus Bidang Profesi?"
        description={
          deleteTarget
            ? `"${deleteTarget.nama}" akan dihapus dan seluruh pemetaan ${deleteTarget.pekerjaanList.length} master pekerjaan di dalamnya otomatis dilepas (status menjadi belum dipetakan).`
            : ""
        }
        confirmText={deleteMutation.isPending ? "Menghapus…" : "Hapus Bidang"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </DashboardPageShell>
  );
}
