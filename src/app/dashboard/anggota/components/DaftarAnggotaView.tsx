"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ColumnDef,
  SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableColumnHeader,
  DataTablePagination,
  DataTableToolbar,
  DataTableFacetedFilter,
} from "@/components/data-table";
import {
  DashboardPageHeader,
  DashboardPageShell,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  useGetDaftarAnggota,
  AnggotaItem,
  SumberPendaftaran,
  getSumberPendaftaranMeta,
} from "@/hooks/api/useAnggota";
import { useCabangWilayahFilterData } from "@/hooks/api/useWilayahFilterOptions";
import {
  CabangFilterPopover,
  WilayahFilterPopover,
} from "@/components/dashboard/filters/wilayah-cabang-filters";
import { useDebounce } from "@/hooks/useDebounce";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/lib/api";
import { exportAnggotaToCsv } from "@/lib/export-anggota-csv";
import {
  formatKeanggotaanSummary,
  formatUnitOrganisasiLabel,
} from "@/lib/kta-display";
import {
  canAccessDashboardPath,
  hasAnyPermission,
  isSuperAdmin,
} from "@/lib/rbac";
import { collatorSortFn, dateSortFn } from "@/lib/table-sorting";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { AnggotaDetailModal } from "./AnggotaDetailModal";
import { TambahAnggotaSheet } from "./TambahAnggotaSheet";
import {
  SkeletonTablePage,
  SkeletonTableRows,
} from "@/components/ui/skeleton-presets";
import {
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

const COLUMN_LABELS: Record<string, string> = {
  namaLengkap: "Anggota",
  noKta: "No. KTA",
  cabang: "Wilayah / Cabang",
  sumberPendaftaran: "Sumber",
  statusKta: "Status KTA",
  insert_at: "Terdaftar",
};

const SUMBER_OPTIONS = [
  { value: "ALL", label: "Semua Sumber" },
  { value: "WEB_REGISTRASI", label: "Registrasi Website" },
  { value: "CMS_MANUAL", label: "Input Manual CMS" },
  { value: "CMS_BULK_IMPORT", label: "Import Massal CMS" },
];

export function DaftarAnggotaView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isReady } = useCurrentUser();
  const canView = canAccessDashboardPath("/dashboard/anggota", user);
  const canCreateManual =
    isSuperAdmin(user) ||
    hasAnyPermission(user, ["ANGGOTA_CREATE", "SENIOR_CREATE"]);
  const canBulkImport = canAccessDashboardPath(
    "/dashboard/anggota/import",
    user,
  );
  const importBatchIdParam = searchParams.get("importBatchId") || undefined;

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAnggotaUuid, setSelectedAnggotaUuid] = useState<string | null>(
    null,
  );
  const [tambahOpen, setTambahOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedWilayah, setSelectedWilayah] = useState<string>("");
  const [selectedDpd, setSelectedDpd] = useState<string>("");
  const [selectedDpc, setSelectedDpc] = useState<string>("");
  const [selectedSumber, setSelectedSumber] = useState<string>("ALL");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set());
  const [isExportingAll, setIsExportingAll] = useState(false);

  const {
    tingkat,
    canFilterCabang,
    canFilterWilayah,
    wilayahOptions,
    dpdOptions,
    dpcOptions,
  } = useCabangWilayahFilterData({
    user,
    enabled: isReady && canView,
  });

  const selectedCabangLabel = useMemo(() => {
    if (selectedDpc) {
      return (
        dpcOptions.find((d) => d.kodeKabupaten === selectedDpc)?.nama || "DPC"
      );
    }
    if (selectedDpd) {
      const dpdName = dpdOptions.find(
        (d) => d.kodeProvinsi === selectedDpd,
      )?.nama;
      return dpdName ? `DPD ${dpdName}` : "DPD";
    }
    if (selectedWilayah) {
      return (
        wilayahOptions.find((w) => w.kodeProvinsi === selectedWilayah)?.nama ||
        "Wilayah"
      );
    }
    if (user?.tingkat === "DPC" && user.cabang) {
      return user.cabang;
    }
    return undefined;
  }, [selectedDpd, selectedDpc, selectedWilayah, dpcOptions, dpdOptions, wilayahOptions, user]);

  const debouncedSearch = useDebounce(searchTerm, 500);

  // Convert statusFilter Set to single param for backend API
  const statusKtaParam = useMemo(() => {
    if (statusFilter.size === 1) {
      return Array.from(statusFilter)[0];
    }
    return undefined;
  }, [statusFilter]);

  // Reset pagination & seleksi saat pencarian berubah
  const [prevSearch, setPrevSearch] = useState(debouncedSearch);
  if (debouncedSearch !== prevSearch) {
    setPrevSearch(debouncedSearch);
    setCurrentPage(1);
    setRowSelection({});
  }

  const activeSumberParam =
    selectedSumber !== "ALL"
      ? (selectedSumber as SumberPendaftaran)
      : undefined;

  const { data, isLoading, error } = useGetDaftarAnggota(
    {
      search: debouncedSearch,
      wilayahProvinsi:
        canFilterWilayah && selectedWilayah ? selectedWilayah : undefined,
      kodeProvinsi: canFilterCabang && selectedDpd ? selectedDpd : undefined,
      kodeKabupaten: canFilterCabang && selectedDpc ? selectedDpc : undefined,
      statusKta: statusKtaParam,
      sumberPendaftaran: activeSumberParam,
      importBatchId: importBatchIdParam,
      currentPage,
      pageSize,
    },
    { enabled: isReady && canView },
  );

  const anggotaList = useMemo(() => data?.data || [], [data?.data]);
  const pagination = data?.pagination;

  const hasActiveFilters =
    statusFilter.size > 0 ||
    searchTerm.length > 0 ||
    selectedSumber !== "ALL" ||
    Boolean(importBatchIdParam) ||
    Boolean(selectedWilayah) ||
    (canFilterCabang && (Boolean(selectedDpd) || Boolean(selectedDpc)));

  const resetAllFilters = useCallback(() => {
    setSearchTerm("");
    setStatusFilter(new Set());
    setSelectedWilayah("");
    setSelectedDpd("");
    setSelectedDpc("");
    setSelectedSumber("ALL");
    setCurrentPage(1);
    setRowSelection({});
    if (importBatchIdParam) {
      router.replace("/dashboard/anggota", { scroll: false });
    }
  }, [importBatchIdParam, router]);

  // Definisi Kolom TanStack Table
  const columns = useMemo<ColumnDef<AnggotaItem>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={table.getIsSomePageRowsSelected()}
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            aria-label="Pilih semua baris"
            className="translate-y-[2px]"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={`Pilih ${row.original.namaLengkap || "baris"}`}
            className="translate-y-[2px]"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: "namaLengkap",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Anggota" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const initials = item.namaLengkap
            ? item.namaLengkap
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()
            : "?";
          const email = item.akun?.email;
          const noWa = item.noWa;

          return (
            <div className="flex items-center gap-3 py-0.5 min-w-0">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-dashboard-surface text-xs font-semibold text-foreground/80 dark:bg-muted"
              >
                {initials}
              </span>
              <div className="flex flex-col min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedAnggotaUuid(item.uuid)}
                  className="text-left text-[14px] font-medium text-foreground truncate hover:text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {item.namaLengkap}
                </button>
                {(email || noWa) && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 min-w-0">
                    {email && (
                      <span
                        className="truncate max-w-[210px]"
                        title={email}
                      >
                        {email}
                      </span>
                    )}
                    {email && noWa && (
                      <span aria-hidden="true" className="text-border">
                        •
                      </span>
                    )}
                    {noWa && (
                      <span className="shrink-0 font-mono text-[11.5px] tabular-nums">
                        {noWa}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "noKta",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="No. KTA" />
        ),
        cell: ({ row }) => {
          const noKta = row.original.noKta;
          if (!noKta) {
            return (
              <span className="text-[13px] text-muted-foreground/75">
                Belum terbit
              </span>
            );
          }
          return (
            <span className="font-mono text-[13px] font-medium tabular-nums text-foreground">
              {noKta}
            </span>
          );
        },
      },
      {
        id: "cabang",
        accessorFn: (row) =>
          `${formatUnitOrganisasiLabel({
            tingkatKeanggotaan: row.tingkatKeanggotaan,
            cabangNama: row.cabang?.namaCabang,
            dpc: row.akun?.registrasiList?.dpc,
            dpd: row.akun?.registrasiList?.dpd || row.provinsi,
          })} ${formatKeanggotaanSummary({
            jenisPengajuan: row.jenisPengajuan,
            tingkatKeanggotaan: row.tingkatKeanggotaan,
          })}`,
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Keanggotaan & Wilayah" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const unitLabel = formatUnitOrganisasiLabel({
            tingkatKeanggotaan: item.tingkatKeanggotaan,
            cabangNama: item.cabang?.namaCabang,
            dpc: item.akun?.registrasiList?.dpc,
            dpd: item.akun?.registrasiList?.dpd || item.provinsi,
          });
          const summary = formatKeanggotaanSummary({
            jenisPengajuan: item.jenisPengajuan,
            tingkatKeanggotaan: item.tingkatKeanggotaan,
          });
          return (
            <div className="flex flex-col min-w-0">
              <span className="text-[13.5px] font-medium text-foreground truncate">
                {unitLabel}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {summary}
                {item.kabupatenKotaKtp ? ` · KTP: ${item.kabupatenKotaKtp}` : ""}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "sumberPendaftaran",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Sumber" />
        ),
        cell: ({ row }) => {
          const source =
            row.original.sumberPendaftaran ||
            row.original.akun?.registrasiList?.sumberPendaftaran;
          const meta = getSumberPendaftaranMeta(source);
          return (
            <span
              title={meta.description}
              className="inline-flex items-center rounded-full bg-dashboard-surface px-2.5 py-1 text-xs font-medium text-foreground/80 dark:bg-muted/60"
            >
              {meta.shortLabel}
            </span>
          );
        },
      },
      {
        accessorKey: "statusKta",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status KTA" />
        ),
        cell: ({ row }) => {
          const isActive = row.original.statusKta === "ACTIVE";
          return (
            <span
              className={
                isActive
                  ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  : "inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400"
              }
            >
              <span
                aria-hidden="true"
                className={
                  isActive
                    ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
                    : "h-1.5 w-1.5 rounded-full bg-amber-500"
                }
              />
              {isActive ? "Aktif" : "Non-Aktif"}
            </span>
          );
        },
      },
      {
        id: "insert_at",
        accessorFn: (row) => row.insert_at || row.created_at || "",
        sortingFn: dateSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Terdaftar" />
        ),
        cell: ({ row }) => {
          const dateStr = row.original.insert_at || row.original.created_at;
          if (!dateStr) {
            return <span className="text-[13px] text-muted-foreground">-</span>;
          }
          try {
            return (
              <span className="text-[13px] tabular-nums text-muted-foreground">
                {format(new Date(dateStr), "dd MMM yyyy", { locale: localeId })}
              </span>
            );
          } catch {
            return <span className="text-[13px] text-muted-foreground">-</span>;
          }
        },
      },
      {
        id: "actions",
        header: () => (
          <div className="text-right text-xs font-medium text-muted-foreground">
            Aksi
          </div>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="text-right">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelectedAnggotaUuid(item.uuid)}
                className="h-8 rounded-full bg-dashboard-surface px-3.5 text-xs font-medium text-foreground/85 hover:bg-primary hover:text-primary-foreground dark:bg-muted/70 cursor-pointer transition-colors"
              >
                Detail
              </Button>
            </div>
          );
        },
      },
    ],
    [],
  );

  const table = useReactTable({
    data: anggotaList,
    columns,
    getRowId: (row) => row.uuid,
    manualPagination: true,
    pageCount: pagination?.totalPages ?? 1,
    state: {
      pagination: {
        pageIndex: currentPage - 1,
        pageSize,
      },
      sorting,
      columnVisibility,
      rowSelection,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onPaginationChange: (updater) => {
      const nextPagination =
        typeof updater === "function"
          ? updater({ pageIndex: currentPage - 1, pageSize })
          : updater;
      setCurrentPage(nextPagination.pageIndex + 1);
      setPageSize(nextPagination.pageSize);
      setRowSelection({});
    },
  });

  const selectedRows = table.getSelectedRowModel().rows;
  const selectedCount = selectedRows.length;

  const activeSortAnnouncement = useMemo(() => {
    const active = sorting[0];
    if (!active) return "";
    const label = COLUMN_LABELS[active.id] ?? active.id;
    const dir = active.desc ? "turun" : "naik";
    return `Tabel diurutkan berdasarkan ${label} secara ${dir}, ${anggotaList.length} baris.`;
  }, [sorting, anggotaList.length]);

  const handleExportSelected = useCallback(() => {
    const records = selectedRows.map((r) => r.original);
    if (records.length === 0) {
      toast.info("Pilih minimal satu anggota untuk diekspor.");
      return;
    }
    const filename = exportAnggotaToCsv(records, {
      cabangLabel: selectedCabangLabel,
      isSelectedOnly: true,
    });
    toast.success(
      `${records.length} data anggota terpilih diekspor (${filename}).`,
    );
  }, [selectedRows, selectedCabangLabel]);

  const handleExportFilteredAll = useCallback(async () => {
    try {
      setIsExportingAll(true);
      const batchSize = 500;
      const allRecords: AnggotaItem[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const queryParams = new URLSearchParams();
        if (debouncedSearch) queryParams.append("search", debouncedSearch);
        if (canFilterWilayah && selectedWilayah)
          queryParams.append("wilayahProvinsi", selectedWilayah);
        if (canFilterCabang && selectedDpd)
          queryParams.append("kodeProvinsi", selectedDpd);
        if (canFilterCabang && selectedDpc)
          queryParams.append("kodeKabupaten", selectedDpc);
        if (statusKtaParam) queryParams.append("statusKta", statusKtaParam);
        if (activeSumberParam)
          queryParams.append("sumberPendaftaran", activeSumberParam);
        if (importBatchIdParam)
          queryParams.append("importBatchId", importBatchIdParam);
        queryParams.append("currentPage", String(page));
        queryParams.append("pageSize", String(batchSize));

        const res = await apiFetch<{
          success: boolean;
          data: AnggotaItem[];
          pagination?: { totalPages?: number };
        }>(`/anggotas/?${queryParams.toString()}`);

        const items = res.data || [];
        allRecords.push(...items);
        totalPages = res.pagination?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages && page <= 20);

      if (allRecords.length === 0) {
        toast.info("Tidak ada data anggota yang cocok dengan filter saat ini.");
        return;
      }

      const filename = exportAnggotaToCsv(allRecords, {
        cabangLabel: selectedCabangLabel,
        isSelectedOnly: false,
      });
      toast.success(
        `${allRecords.length} data anggota berhasil diekspor (${filename}).`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengekspor data anggota.",
      );
    } finally {
      setIsExportingAll(false);
    }
  }, [
    debouncedSearch,
    canFilterWilayah,
    selectedWilayah,
    canFilterCabang,
    selectedDpd,
    selectedDpc,
    statusKtaParam,
    activeSumberParam,
    importBatchIdParam,
    selectedCabangLabel,
  ]);

  const statusOptions = [
    { label: "Aktif", value: "ACTIVE" },
    { label: "Non-Aktif", value: "INACTIVE" },
  ];

  if (!isReady) {
    return (
      <SkeletonTablePage
        showAction={false}
        columns={6}
        rows={6}
        className="mx-auto w-full max-w-[1440px] py-4 sm:py-5 lg:py-6"
        label="Memuat daftar anggota…"
      />
    );
  }

  if (!canView) {
    return (
      <AccessDeniedState
        title="Akses Daftar Anggota Ditolak"
        description="Akun Anda tidak memiliki izin untuk membuka database anggota."
      />
    );
  }

  if (error) {
    return (
      <DashboardPageShell>
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-destructive"
        >
          <p className="text-sm font-semibold">Gagal memuat data anggota.</p>
          <p className="mt-1 text-[13px] opacity-90">
            {error instanceof Error
              ? error.message
              : "Silakan muat ulang halaman atau coba beberapa saat lagi."}
          </p>
        </div>
      </DashboardPageShell>
    );
  }

  return (
    <DashboardPageShell>
      {/* Page Header */}
      <DashboardPageHeader
        title="Daftar Anggota"
        description={
          <>
            Kelola data seluruh anggota PIKI dan pantau status penerbitan KTA
            digital
            {pagination?.total !== undefined && (
              <>
                <span className="mx-2 text-border" aria-hidden="true">
                  •
                </span>
                <span className="font-medium tabular-nums text-foreground/80">
                  {pagination.total.toLocaleString("id-ID")} anggota
                </span>
              </>
            )}
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canCreateManual && (
              <Button
                type="button"
                size="sm"
                onClick={() => setTambahOpen(true)}
                className="h-10 gap-2 rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah Anggota</span>
              </Button>
            )}
            {canBulkImport && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                nativeButton={false}
                render={
                  <Link
                    href="/dashboard/anggota/import"
                    className="inline-flex items-center gap-2"
                  />
                }
                className="h-10 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground hover:bg-muted border border-black/[0.04] dark:border-transparent cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Import Excel / CSV</span>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={
                isExportingAll || isLoading || (pagination?.total ?? 0) === 0
              }
              onClick={handleExportFilteredAll}
              className="h-10 gap-2 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground hover:bg-muted border border-black/[0.04] dark:border-transparent cursor-pointer"
            >
              {isExportingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {selectedCabangLabel
                  ? `Export CSV (${selectedCabangLabel})`
                  : "Export CSV"}
              </span>
            </Button>
          </div>
        }
      />

      {/* Unified Elevated Table Card */}
      <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
        {/* Toolbar inside Card Header */}
        <div className="border-b border-border/50 px-5 py-4">
          <DataTableToolbar
            table={table}
            searchPlaceholder="Cari nama, email, nomor WA..."
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            isFiltered={hasActiveFilters}
            onResetFilters={resetAllFilters}
            columnLabels={COLUMN_LABELS}
          >
            {canFilterWilayah && wilayahOptions.length > 0 && (
              <WilayahFilterPopover
                multiple={false}
                options={wilayahOptions}
                selected={selectedWilayah ? [selectedWilayah] : []}
                onToggle={(kode) => {
                  setSelectedWilayah((prev) => (prev === kode ? "" : kode));
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                onClear={() => {
                  setSelectedWilayah("");
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                size="md"
                triggerVariant="surface"
                showIcon
              />
            )}

            {canFilterCabang && (
              <CabangFilterPopover
                multiple={false}
                tingkat={tingkat}
                dpdOptions={dpdOptions}
                dpcOptions={dpcOptions}
                selectedDpd={selectedDpd ? [selectedDpd] : []}
                selectedDpc={selectedDpc ? [selectedDpc] : []}
                onToggleDpd={(kode) => {
                  setSelectedDpd((prev) => (prev === kode ? "" : kode));
                  setSelectedDpc("");
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                onToggleDpc={(kode) => {
                  setSelectedDpc((prev) => (prev === kode ? "" : kode));
                  setSelectedDpd("");
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                onClear={() => {
                  setSelectedDpd("");
                  setSelectedDpc("");
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                size="md"
                triggerVariant="surface"
                showIcon
              />
            )}

            <div className="w-full sm:w-48">
              <SearchableSelect
                value={selectedSumber}
                onValueChange={(val) => {
                  setSelectedSumber(val);
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                options={SUMBER_OPTIONS}
                placeholder="Semua Sumber"
                searchPlaceholder="Cari sumber data..."
                icon={<Filter className="size-4 text-muted-foreground" />}
                triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] font-medium hover:bg-muted/80"
              />
            </div>

            <DataTableFacetedFilter
              title="Status KTA"
              options={statusOptions}
              selectedValues={statusFilter}
              onSelect={(next) => {
                setStatusFilter(next);
                setCurrentPage(1);
                setRowSelection({});
              }}
            />
          </DataTableToolbar>

          {importBatchIdParam && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-primary/[0.06] px-3.5 py-2 text-xs">
              <span className="text-foreground">
                Menampilkan anggota dari Batch Import{" "}
                <span className="font-mono font-semibold text-primary">
                  #{importBatchIdParam.slice(0, 8)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => router.replace("/dashboard/anggota", { scroll: false })}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium text-muted-foreground hover:bg-card hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Tampilkan Semua
              </button>
            </div>
          )}
        </div>

        {/* Contextual Bulk Selection Bar */}
        {selectedCount > 0 && (
          <div
            role="region"
            aria-label="Aksi data terpilih"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 bg-primary/[0.06] px-5 py-3"
          >
            <p className="text-[13.5px] text-foreground">
              <span className="font-mono font-semibold tabular-nums text-primary">
                {selectedCount}
              </span>{" "}
              anggota dipilih di halaman ini
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleExportSelected}
                className="h-8 gap-1.5 rounded-full bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Terpilih ({selectedCount})</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setRowSelection({})}
                className="h-8 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-card hover:text-foreground cursor-pointer"
              >
                <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                <span>Batal</span>
              </Button>
            </div>
          </div>
        )}

        <div role="status" className="sr-only">
          {activeSortAnnouncement}
        </div>

        {/* Scrollable Semantic Table */}
        <div
          role="region"
          aria-label="Tabel daftar anggota PIKI"
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <Table className="min-w-[820px]">
            <TableHeader className="sticky top-0 z-10 bg-dashboard-surface/75 dark:bg-muted/40">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="border-b border-border/50 hover:bg-transparent"
                >
                  {headerGroup.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    const ariaSort =
                      sorted === "asc"
                        ? "ascending"
                        : sorted === "desc"
                          ? "descending"
                          : undefined;
                    return (
                      <TableHead
                        key={header.id}
                        scope="col"
                        aria-sort={ariaSort}
                        className="h-11 px-4 first:pl-5 last:pr-5 text-xs font-medium"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <SkeletonTableRows rows={6} columns={columns.length} />
              ) : anggotaList.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={columns.length}
                    className="h-56 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5 text-muted-foreground">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground dark:bg-muted">
                        <Users className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                          Tidak ada data anggota
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {hasActiveFilters
                            ? "Tidak ada anggota yang cocok dengan filter atau pencarian Anda."
                            : "Belum ada anggota terdaftar dalam cakupan wilayah ini."}
                        </p>
                      </div>
                      {hasActiveFilters && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={resetAllFilters}
                          className="mt-1 h-8 rounded-full bg-dashboard-surface px-4 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                        >
                          Reset semua filter
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className="border-b border-border/40 last:border-b-0 hover:bg-dashboard-surface/55 data-[state=selected]:bg-primary/[0.04] dark:hover:bg-muted/30 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className="px-4 py-3 first:pl-5 last:pr-5"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination inside Card Footer */}
        {pagination && (
          <div className="border-t border-border/50 px-5 py-3.5">
            <DataTablePagination
              table={table}
              totalRows={pagination.total}
              pageSizeOptions={[10, 20, 30, 50]}
            />
          </div>
        )}
      </section>

      {/* Modal Detail Anggota */}
      <AnggotaDetailModal
        uuid={selectedAnggotaUuid}
        onClose={() => setSelectedAnggotaUuid(null)}
      />

      {/* Slide-Over Drawer Input Anggota Satuan (CMS_MANUAL) */}
      {canCreateManual && (
        <TambahAnggotaSheet open={tambahOpen} onOpenChange={setTambahOpen} />
      )}
    </DashboardPageShell>
  );
}
