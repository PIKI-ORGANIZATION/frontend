"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Plus,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react";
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
import { DatePickerField } from "@/components/ui/date-picker-field";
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
import { useCabangList } from "@/features/wilayah/hooks/useWilayah";
import {
  useAdminAgendaList,
  useArchiveAgenda,
  useDeleteAgenda,
  useToggleAgendaStatus,
  useUpdateAgenda,
} from "@/hooks/api/useAgenda";
import { useAdminProgramKerjaList } from "@/hooks/api/useProgramKerja";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDebounce } from "@/hooks/useDebounce";
import { extractCmsErrorMessage } from "@/lib/cms";
import { canWriteCabangItem, resolveAgendaCmsAccess } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type {
  Agenda,
  AgendaWaktuFilter,
  JenisKegiatan,
  StatusPublikasi,
} from "@/types/cms";
import { AgendaDetailDrawer } from "./components/AgendaDetailDrawer";
import { AgendaTable } from "./components/AgendaTable";

type WaktuTab = "ALL" | AgendaWaktuFilter;

const PAGE_SIZE = 10;

const JENIS_FILTER_ITEMS: Record<string, string> = {
  ALL: "Semua Format",
  OFFLINE: "Luring",
  ONLINE: "Daring",
  HYBRID: "Hibrida",
};

const PUBLIKASI_FILTER_ITEMS: Record<string, string> = {
  ALL: "Semua Publikasi",
  PUBLISHED: "Tayang",
  DRAFT: "Draf",
  ARCHIVED: "Arsip",
};

function parseYmdToDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export default function AgendaCmsPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveAgendaCmsAccess(user), [user]);

  const [waktuTab, setWaktuTab] = useState<WaktuTab>("ALL");
  const [search, setSearch] = useState("");
  const [jenisKegiatan, setJenisKegiatan] = useState<"ALL" | JenisKegiatan>(
    "ALL",
  );
  const [statusPublikasi, setStatusPublikasi] = useState<
    "ALL" | StatusPublikasi
  >("ALL");
  const [programUuid, setProgramUuid] = useState("ALL");
  const [cabangUuid, setCabangUuid] = useState("ALL");
  const [tanggalDari, setTanggalDari] = useState("");
  const [tanggalSampai, setTanggalSampai] = useState("");
  const [onlyUnggulan, setOnlyUnggulan] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [inspectItem, setInspectItem] = useState<Agenda | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Agenda | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Agenda | null>(null);

  const debouncedSearch = useDebounce(search, 350);

  const programQuery = useAdminProgramKerjaList(
    { pageSize: 100, fixed: "all" },
    { enabled: isReady && access.canView },
  );
  const { data: cabangList = [] } = useCabangList({
    pageSize: 500,
    enabled: isReady && access.canView && access.canSelectCabang,
  });

  const programSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Program Kerja" },
      ...(programQuery.data?.items ?? []).map((p) => ({
        value: p.uuid,
        label: p.namaProgram,
        subLabel: `Tahun ${p.tahun}`,
      })),
    ],
    [programQuery.data?.items],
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

  const query = useAdminAgendaList(
    {
      search: debouncedSearch.trim() || undefined,
      waktu: waktuTab !== "ALL" ? waktuTab : undefined,
      jenisKegiatan: jenisKegiatan !== "ALL" ? jenisKegiatan : undefined,
      status: statusPublikasi !== "ALL" ? statusPublikasi : undefined,
      fixed: statusPublikasi === "ALL" ? "all" : undefined,
      programUuid: programUuid !== "ALL" ? programUuid : undefined,
      cabangUuid:
        access.canSelectCabang && cabangUuid !== "ALL"
          ? cabangUuid
          : undefined,
      tanggalDari: tanggalDari || undefined,
      tanggalSampai: tanggalSampai || undefined,
      unggulan: onlyUnggulan ? true : undefined,
      currentPage,
      pageSize: PAGE_SIZE,
    },
    { enabled: isReady && access.canView },
  );

  const toggleStatusMutation = useToggleAgendaStatus();
  const updateAgendaMutation = useUpdateAgenda();
  const archiveMutation = useArchiveAgenda();
  const deleteMutation = useDeleteAgenda();

  const items = query.data?.items ?? [];
  const pagination = query.data?.pagination ?? {
    currentPage,
    pageSize: PAGE_SIZE,
    total: 0,
  };
  const totalPages = Math.max(1, Math.ceil(pagination.total / PAGE_SIZE));

  const canWriteItem = (item: Agenda) =>
    access.canManage &&
    !access.isUnlinkedBranchAdmin &&
    canWriteCabangItem(user, item.cabangUuid);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    jenisKegiatan !== "ALL" ||
    statusPublikasi !== "ALL" ||
    programUuid !== "ALL" ||
    Boolean(tanggalDari) ||
    Boolean(tanggalSampai) ||
    onlyUnggulan ||
    (access.canSelectCabang && cabangUuid !== "ALL");

  const handleResetFilters = () => {
    setSearch("");
    setJenisKegiatan("ALL");
    setStatusPublikasi("ALL");
    setProgramUuid("ALL");
    setCabangUuid("ALL");
    setTanggalDari("");
    setTanggalSampai("");
    setOnlyUnggulan(false);
    setCurrentPage(1);
  };

  const handleToggleStatus = (item: Agenda) => {
    toggleStatusMutation.mutate(item.uuid, {
      onSuccess: () => {
        const nextStatus: StatusPublikasi =
          item.statusPublikasi === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
        toast.success(
          nextStatus === "PUBLISHED"
            ? `"${item.namaAgenda}" berhasil diterbitkan`
            : `"${item.namaAgenda}" diubah menjadi draf`,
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

  const handleToggleUnggulan = (item: Agenda) => {
    const nextUnggulan = !item.isUnggulan;
    updateAgendaMutation.mutate(
      { uuid: item.uuid, values: { isUnggulan: nextUnggulan } },
      {
        onSuccess: () => {
          toast.success(
            nextUnggulan
              ? `"${item.namaAgenda}" ditandai sebagai unggulan`
              : `"${item.namaAgenda}" dihapus dari unggulan`,
          );
          setInspectItem((prev) =>
            prev?.uuid === item.uuid
              ? { ...prev, isUnggulan: nextUnggulan }
              : prev,
          );
        },
        onError: (err) =>
          toast.error(extractCmsErrorMessage(err, "Gagal memperbarui unggulan")),
      },
    );
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    archiveMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.namaAgenda}" berhasil diarsipkan`);
        setArchiveTarget(null);
        setInspectItem((prev) =>
          prev?.uuid === target.uuid
            ? { ...prev, statusPublikasi: "ARCHIVED" }
            : prev,
        );
      },
      onError: (err) =>
        toast.error(extractCmsErrorMessage(err, "Gagal mengarsipkan agenda")),
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    deleteMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.namaAgenda}" berhasil dihapus`);
        setDeleteTarget(null);
        setInspectItem((prev) => (prev?.uuid === target.uuid ? null : prev));
      },
      onError: (err) =>
        toast.error(extractCmsErrorMessage(err, "Gagal menghapus agenda")),
    });
  };

  const busyUuid = toggleStatusMutation.isPending
    ? (toggleStatusMutation.variables ?? null)
    : updateAgendaMutation.isPending
      ? (updateAgendaMutation.variables?.uuid ?? null)
      : null;

  const minFilterEndDate = useMemo(
    () => parseYmdToDate(tanggalDari),
    [tanggalDari],
  );

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonTablePage
          showTabs
          tabCount={4}
          columns={6}
          rows={6}
          label="Memuat CMS Agenda Kegiatan…"
        />
      </DashboardPageShell>
    );
  }

  if (!access.canView) {
    return (
      <AccessDeniedState
        title="Akses CMS Agenda Ditolak"
        description="Akun Anda tidak memiliki izin AGENDA_MANAGE untuk membuka halaman manajemen agenda kegiatan."
      />
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Header */}
      <DashboardPageHeader
        title="CMS Agenda Kegiatan"
        description={`Kelola jadwal acara, tautan pendaftaran, dan publikasi agenda PIKI · Cakupan ${access.scope}.`}
        actions={
          access.canManage ? (
            access.isUnlinkedBranchAdmin ? (
              <Button
                size="sm"
                disabled
                className={dashboardPrimaryButtonClass}
              >
                <Plus className="size-4" />
                <span>Tambah Agenda</span>
              </Button>
            ) : (
              <Button
                size="sm"
                className={dashboardPrimaryButtonClass}
                nativeButton={false}
                render={<Link href="/dashboard/agenda/baru" />}
              >
                <Plus className="size-4" />
                <span>Tambah Agenda</span>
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
              agar dapat menambah dan mengelola agenda kegiatan.
            </p>
          </div>
        </div>
      ) : null}

      {/* 2. Tab Waktu (Sliding Pill) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={waktuTab}
          onValueChange={(value) => {
            setWaktuTab(value as WaktuTab);
            setCurrentPage(1);
          }}
        >
          <DashboardTabsList aria-label="Filter waktu agenda kegiatan">
            <DashboardTabsTrigger value="ALL">Semua</DashboardTabsTrigger>
            <DashboardTabsTrigger value="mendatang">
              Mendatang
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="berlangsung">
              Berlangsung
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="selesai">
              Selesai
            </DashboardTabsTrigger>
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
        <div className="space-y-2.5 border-b border-border/50 px-4 py-3.5 sm:px-5">
          {/* Baris 1: Search + Select Filters */}
          <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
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
                placeholder="Cari nama agenda, lokasi, atau deskripsi..."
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
                  items={JENIS_FILTER_ITEMS}
                  value={jenisKegiatan}
                  onValueChange={(value) => {
                    if (value) {
                      setJenisKegiatan(value as "ALL" | JenisKegiatan);
                      setCurrentPage(1);
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter format kegiatan"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Format</SelectItem>
                    <SelectItem value="OFFLINE">Luring</SelectItem>
                    <SelectItem value="ONLINE">Daring</SelectItem>
                    <SelectItem value="HYBRID">Hibrida</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-40">
                <Select
                  items={PUBLIKASI_FILTER_ITEMS}
                  value={statusPublikasi}
                  onValueChange={(value) => {
                    if (value) {
                      setStatusPublikasi(value as "ALL" | StatusPublikasi);
                      setCurrentPage(1);
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter status publikasi"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Publikasi</SelectItem>
                    <SelectItem value="PUBLISHED">Tayang</SelectItem>
                    <SelectItem value="DRAFT">Draf</SelectItem>
                    <SelectItem value="ARCHIVED">Arsip</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-52">
                <SearchableSelect
                  value={programUuid}
                  onValueChange={(value) => {
                    setProgramUuid(value);
                    setCurrentPage(1);
                  }}
                  options={programSelectOptions}
                  placeholder="Semua Program Kerja"
                  searchPlaceholder="Cari program kerja..."
                  emptyMessage="Program kerja tidak ditemukan."
                  triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                />
              </div>

              {access.canSelectCabang ? (
                <div className="w-52">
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
            </div>
          </div>

          {/* Baris 2: Rentang Tanggal (DatePickerField) + Toggle Unggulan + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <DatePickerField
              value={tanggalDari}
              onChange={(val) => {
                setTanggalDari(val);
                if (tanggalSampai && val && tanggalSampai < val) {
                  setTanggalSampai("");
                }
                setCurrentPage(1);
              }}
              placeholder="Dari tanggal..."
              className="w-44"
            />
            <DatePickerField
              value={tanggalSampai}
              minDate={minFilterEndDate}
              onChange={(val) => {
                setTanggalSampai(val);
                setCurrentPage(1);
              }}
              placeholder="Sampai tanggal..."
              className="w-44"
            />

            <button
              type="button"
              aria-pressed={onlyUnggulan}
              onClick={() => {
                setOnlyUnggulan((prev) => !prev);
                setCurrentPage(1);
              }}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                onlyUnggulan
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                  : "bg-dashboard-surface text-muted-foreground hover:bg-muted hover:text-foreground dark:bg-muted/60",
              )}
            >
              <Star
                className={cn(
                  "size-3.5",
                  onlyUnggulan && "fill-amber-500 text-amber-500",
                )}
                aria-hidden="true"
              />
              <span>Hanya Unggulan</span>
            </button>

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
                <p className="font-semibold">Gagal memuat agenda kegiatan</p>
                <p className="mt-0.5 text-xs opacity-90">
                  {extractCmsErrorMessage(query.error)}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <AgendaTable
            items={items}
            isLoading={query.isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            canWriteItem={canWriteItem}
            onInspect={setInspectItem}
            onToggleStatus={handleToggleStatus}
            onToggleUnggulan={handleToggleUnggulan}
            onArchive={setArchiveTarget}
            onDelete={setDeleteTarget}
            busyUuid={busyUuid}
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
      <AgendaDetailDrawer
        item={inspectItem}
        canWrite={inspectItem ? canWriteItem(inspectItem) : false}
        isBusy={Boolean(inspectItem && busyUuid === inspectItem.uuid)}
        onClose={() => setInspectItem(null)}
        onToggleStatus={handleToggleStatus}
        onArchive={setArchiveTarget}
        onDelete={setDeleteTarget}
      />

      {/* 5. Confirm Archive */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title="Arsipkan agenda kegiatan?"
        description={`Agenda "${archiveTarget?.namaAgenda ?? ""}" akan disembunyikan dari halaman publik. Anda dapat menerbitkannya kembali kapan saja.`}
        confirmText={
          archiveMutation.isPending ? "Mengarsipkan..." : "Ya, Arsipkan"
        }
        cancelText="Batal"
        onConfirm={handleConfirmArchive}
      />

      {/* 6. Confirm Delete */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus agenda kegiatan?"
        description={`Agenda "${deleteTarget?.namaAgenda ?? ""}" akan dihapus dari CMS dan halaman publik secara permanen dari tampilan aktif.`}
        confirmText={deleteMutation.isPending ? "Menghapus..." : "Ya, Hapus"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </DashboardPageShell>
  );
}
