"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircle, Building2, Plus, RotateCcw, Search, X } from "lucide-react";
import { toast } from "sonner";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import {
  DashboardPageHeader,
  DashboardPageShell,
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
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkeletonTablePage } from "@/components/ui/skeleton-presets";
import { Tabs } from "@/components/ui/tabs";
import { useBidangList } from "@/features/pengurus/hooks/usePengurus";
import { useCabangList } from "@/features/wilayah/hooks/useWilayah";
import {
  useAdminProgramKerjaList,
  useArchiveProgramKerja,
  useDeleteProgramKerja,
  useToggleProgramKerjaStatus,
} from "@/hooks/api/useProgramKerja";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDebounce } from "@/hooks/useDebounce";
import { extractCmsErrorMessage } from "@/lib/cms";
import {
  canWriteCabangItem,
  resolveProgramKerjaCmsAccess,
} from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type {
  ProgramKerja,
  StatusProgram,
  StatusPublikasi,
} from "@/types/cms";
import { ProgramKerjaDetailDrawer } from "./components/ProgramKerjaDetailDrawer";
import { ProgramKerjaTable } from "./components/ProgramKerjaTable";
import {
  STATUS_PROGRAM_OPTIONS,
  generateYearOptions,
} from "./components/program-kerja.constants";

type PublikasiTab = "ALL" | StatusPublikasi;

const PAGE_SIZE = 10;

const STATUS_PROGRAM_FILTER_ITEMS: Record<string, string> = {
  ALL: "Semua Status",
  RENCANA: "Rencana",
  AKTIF: "Aktif",
  SELESAI: "Selesai",
  DITUNDA: "Ditunda",
};

export default function ProgramKerjaCmsPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveProgramKerjaCmsAccess(user), [user]);

  const [tab, setTab] = useState<PublikasiTab>("ALL");
  const [search, setSearch] = useState("");
  const [tahun, setTahun] = useState("ALL");
  const [statusProgram, setStatusProgram] = useState<"ALL" | StatusProgram>(
    "ALL",
  );
  const [bidangUuid, setBidangUuid] = useState("ALL");
  const [cabangUuid, setCabangUuid] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const [inspectItem, setInspectItem] = useState<ProgramKerja | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ProgramKerja | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProgramKerja | null>(null);

  const debouncedSearch = useDebounce(search, 350);

  const yearOptions = useMemo(() => generateYearOptions(), []);
  const yearFilterItems = useMemo(() => {
    const map: Record<string, string> = { ALL: "Semua Tahun" };
    for (const y of yearOptions) map[String(y)] = String(y);
    return map;
  }, [yearOptions]);

  const { data: bidangList = [] } = useBidangList(isReady && access.canView);
  const { data: cabangList = [] } = useCabangList({
    pageSize: 500,
    enabled: isReady && access.canView && access.canSelectCabang,
  });

  const bidangSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Bidang" },
      ...bidangList.map((b) => ({
        value: b.uuid,
        label: b.namaBidang,
      })),
    ],
    [bidangList],
  );

  const cabangSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Wilayah" },
      { value: "pusat", label: "Pusat / Nasional (DPP)" },
      ...cabangList.map((c) => ({
        value: c.uuid,
        label: c.namaCabang,
        subLabel: c.provinsi || undefined,
      })),
    ],
    [cabangList],
  );

  const query = useAdminProgramKerjaList(
    {
      search: debouncedSearch.trim() || undefined,
      tahun: tahun !== "ALL" ? Number(tahun) : undefined,
      statusProgram: statusProgram !== "ALL" ? statusProgram : undefined,
      bidangUuid: bidangUuid !== "ALL" ? bidangUuid : undefined,
      cabangUuid:
        access.canSelectCabang && cabangUuid !== "ALL"
          ? cabangUuid
          : undefined,
      status: tab !== "ALL" ? tab : undefined,
      fixed: tab === "ALL" ? "all" : undefined,
      currentPage,
      pageSize: PAGE_SIZE,
    },
    { enabled: isReady && access.canView },
  );

  const toggleMutation = useToggleProgramKerjaStatus();
  const archiveMutation = useArchiveProgramKerja();
  const deleteMutation = useDeleteProgramKerja();

  const items = query.data?.items ?? [];
  const pagination = query.data?.pagination ?? {
    currentPage,
    pageSize: PAGE_SIZE,
    total: 0,
  };
  const totalPages = Math.max(1, Math.ceil(pagination.total / PAGE_SIZE));

  const canWriteItem = (item: ProgramKerja) =>
    access.canManage &&
    !access.isUnlinkedBranchAdmin &&
    canWriteCabangItem(user, item.cabangUuid);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    tahun !== "ALL" ||
    statusProgram !== "ALL" ||
    bidangUuid !== "ALL" ||
    (access.canSelectCabang && cabangUuid !== "ALL");

  const handleResetFilters = () => {
    setSearch("");
    setTahun("ALL");
    setStatusProgram("ALL");
    setBidangUuid("ALL");
    setCabangUuid("ALL");
    setCurrentPage(1);
  };

  const handleToggleStatus = (item: ProgramKerja) => {
    toggleMutation.mutate(item.uuid, {
      onSuccess: () => {
        const nextStatus: StatusPublikasi =
          item.statusPublikasi === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
        toast.success(
          nextStatus === "PUBLISHED"
            ? `"${item.namaProgram}" berhasil diterbitkan`
            : `"${item.namaProgram}" diubah menjadi draf`,
        );
        setInspectItem((prev) =>
          prev?.uuid === item.uuid
            ? { ...prev, statusPublikasi: nextStatus }
            : prev,
        );
      },
      onError: (err) =>
        toast.error(extractCmsErrorMessage(err, "Gagal mengubah status")),
    });
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    archiveMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.namaProgram}" berhasil diarsipkan`);
        setArchiveTarget(null);
        setInspectItem((prev) =>
          prev?.uuid === target.uuid
            ? { ...prev, statusPublikasi: "ARCHIVED" }
            : prev,
        );
      },
      onError: (err) =>
        toast.error(extractCmsErrorMessage(err, "Gagal mengarsipkan program")),
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    deleteMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.namaProgram}" berhasil dihapus`);
        setDeleteTarget(null);
        setInspectItem((prev) => (prev?.uuid === target.uuid ? null : prev));
      },
      onError: (err) =>
        toast.error(extractCmsErrorMessage(err, "Gagal menghapus program")),
    });
  };

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonTablePage
          showTabs
          tabCount={4}
          columns={6}
          rows={6}
          label="Memuat CMS Program Kerja…"
        />
      </DashboardPageShell>
    );
  }

  if (!access.canView) {
    return (
      <AccessDeniedState
        title="Akses CMS Program Kerja Ditolak"
        description="Akun Anda tidak memiliki izin PROGRAM_MANAGE untuk membuka halaman manajemen program kerja."
      />
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Header */}
      <DashboardPageHeader
        title="CMS Program Kerja"
        description={`Kelola rencana, progres pelaksanaan, dan publikasi program kerja PIKI · Cakupan ${access.scope}.`}
        actions={
          access.canManage ? (
            access.isUnlinkedBranchAdmin ? (
              <Button
                size="sm"
                disabled
                className={dashboardPrimaryButtonClass}
              >
                <Plus className="size-4" />
                <span>Tambah Program</span>
              </Button>
            ) : (
              <Button
                size="sm"
                className={dashboardPrimaryButtonClass}
                nativeButton={false}
                render={<Link href="/dashboard/program-kerja/baru" />}
              >
                <Plus className="size-4" />
                <span>Tambah Program</span>
              </Button>
            )
          ) : undefined
        }
      />

      {access.isUnlinkedBranchAdmin ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-amber-500/10 px-4 py-3.5 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">
              Akun admin wilayah belum ditautkan ke Cabang
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Hubungi Superadmin DPP untuk menautkan akun Anda ke profil Cabang
              agar dapat menambah dan mengelola program kerja.
            </p>
          </div>
        </div>
      ) : null}

      {/* 2. Tab Status Publikasi (Sliding Pill) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as PublikasiTab);
            setCurrentPage(1);
          }}
        >
          <DashboardTabsList aria-label="Filter status publikasi program kerja">
            <DashboardTabsTrigger value="ALL">Semua</DashboardTabsTrigger>
            <DashboardTabsTrigger value="PUBLISHED">
              Tayang
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="DRAFT">Draf</DashboardTabsTrigger>
            <DashboardTabsTrigger value="ARCHIVED">Arsip</DashboardTabsTrigger>
          </DashboardTabsList>
        </Tabs>

        <span className="inline-flex items-center rounded-full border border-black/[0.04] bg-card px-4 py-2 text-xs text-muted-foreground dark:border-border/60">
          Total{" "}
          <strong className="ml-1.5 font-mono font-semibold tabular-nums text-foreground">
            {pagination.total.toLocaleString("id-ID")}
          </strong>
        </span>
      </div>

      {/* 3. Unified Surface Card: Filter Toolbar + Table + Pagination */}
      <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-border/60">
        {/* Toolbar */}
        <div className="flex flex-col gap-2.5 border-b border-border/50 px-4 py-3.5 sm:px-5 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama program kerja, deskripsi, atau bidang..."
              className={cn(dashboardInputClass, "pl-10 pr-9")}
            />
            {search ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-36">
              <Select
                items={yearFilterItems}
                value={tahun}
                onValueChange={(value) => {
                  if (value) {
                    setTahun(value);
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger
                  aria-label="Filter tahun program kerja"
                  className={cn(dashboardSelectTriggerClass, "w-full")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Tahun</SelectItem>
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-40">
              <Select
                items={STATUS_PROGRAM_FILTER_ITEMS}
                value={statusProgram}
                onValueChange={(value) => {
                  if (value) {
                    setStatusProgram(value as "ALL" | StatusProgram);
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger
                  aria-label="Filter status pelaksanaan"
                  className={cn(dashboardSelectTriggerClass, "w-full")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  {STATUS_PROGRAM_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-48">
              <SearchableSelect
                value={bidangUuid}
                onValueChange={(value) => {
                  setBidangUuid(value);
                  setCurrentPage(1);
                }}
                options={bidangSelectOptions}
                placeholder="Semua Bidang"
                searchPlaceholder="Cari bidang..."
                emptyMessage="Bidang tidak ditemukan."
                triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
              />
            </div>

            {access.canSelectCabang ? (
              <div className="w-56">
                <SearchableSelect
                  value={cabangUuid}
                  onValueChange={(value) => {
                    setCabangUuid(value);
                    setCurrentPage(1);
                  }}
                  options={cabangSelectOptions}
                  placeholder="Semua Wilayah"
                  searchPlaceholder="Cari wilayah / cabang..."
                  emptyMessage="Wilayah tidak ditemukan."
                  icon={
                    <Building2 className="size-3.5 text-muted-foreground" />
                  }
                  triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                />
              </div>
            ) : null}

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-10 cursor-pointer rounded-full px-3.5 text-[13px] text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {/* Table */}
        {query.isError ? (
          <div className="p-5">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Gagal memuat program kerja</p>
                <p className="mt-0.5 text-xs opacity-90">
                  {extractCmsErrorMessage(query.error)}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <ProgramKerjaTable
            items={items}
            isLoading={query.isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            canWriteItem={canWriteItem}
            onInspect={setInspectItem}
            onToggleStatus={handleToggleStatus}
            onArchive={setArchiveTarget}
            onDelete={setDeleteTarget}
            togglingUuid={
              toggleMutation.isPending ? (toggleMutation.variables ?? null) : null
            }
          />
        )}

        {/* Pagination */}
        {!query.isLoading && !query.isError && pagination.total > 0 ? (
          <div className="border-t border-border/40 px-4 py-3.5 sm:px-5">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={pagination.total}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              isFetching={query.isFetching}
            />
          </div>
        ) : null}
      </div>

      {/* 4. Detail Slide-Over Drawer */}
      <ProgramKerjaDetailDrawer
        item={inspectItem}
        canWrite={inspectItem ? canWriteItem(inspectItem) : false}
        isToggling={
          toggleMutation.isPending &&
          toggleMutation.variables === inspectItem?.uuid
        }
        onClose={() => setInspectItem(null)}
        onToggleStatus={handleToggleStatus}
        onArchive={setArchiveTarget}
        onDelete={setDeleteTarget}
      />

      {/* 5. Confirm Archive */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title="Arsipkan program kerja?"
        description={`Program "${archiveTarget?.namaProgram ?? ""}" akan disembunyikan dari halaman publik. Anda dapat menerbitkannya kembali kapan saja.`}
        confirmText={archiveMutation.isPending ? "Mengarsipkan..." : "Ya, Arsipkan"}
        cancelText="Batal"
        onConfirm={handleConfirmArchive}
      />

      {/* 6. Confirm Delete */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus program kerja?"
        description={`Program "${deleteTarget?.namaProgram ?? ""}" akan dihapus dari CMS dan halaman publik. Agenda yang tertaut akan dilepas dari program ini.`}
        confirmText={deleteMutation.isPending ? "Menghapus..." : "Ya, Hapus"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </DashboardPageShell>
  );
}
