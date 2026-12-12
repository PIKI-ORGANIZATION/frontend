"use client";

import React, { useState, useMemo, useCallback } from "react";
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
import { Badge } from "@/components/ui/badge";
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
import { useGetDaftarAnggota, AnggotaItem } from "@/hooks/api/useAnggota";
import { useCabangList } from "@/features/wilayah/hooks/useWilayah";
import { useDebounce } from "@/hooks/useDebounce";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/lib/api";
import { exportAnggotaToCsv } from "@/lib/export-anggota-csv";
import { canAccessDashboardPath } from "@/lib/rbac";
import { collatorSortFn, dateSortFn } from "@/lib/table-sorting";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { AnggotaDetailModal } from "./AnggotaDetailModal";
import {
  SkeletonTablePage,
  SkeletonTableRows,
} from "@/components/ui/skeleton-presets";
import {
  Eye,
  Mail,
  Phone,
  CreditCard,
  ShieldCheck,
  Building2,
  Download,
  Loader2,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

export function DaftarAnggotaView() {
  const { user, isReady } = useCurrentUser();
  const canView = canAccessDashboardPath("/dashboard/anggota", user);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAnggotaUuid, setSelectedAnggotaUuid] = useState<string | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedCabang, setSelectedCabang] = useState<string>("ALL");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set());
  const [isExportingAll, setIsExportingAll] = useState(false);

  const canFilterCabang = Boolean(user && user.tingkat !== "DPC");
  const { data: cabangList = [] } = useCabangList({
    pageSize: 500,
    enabled: isReady && canView && canFilterCabang,
  });

  const cabangSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Wilayah" },
      ...cabangList.map((c) => ({
        value: c.uuid,
        label: c.namaCabang,
      })),
    ],
    [cabangList],
  );

  const selectedCabangLabel = useMemo(() => {
    if (canFilterCabang && selectedCabang !== "ALL") {
      return cabangList.find((c) => c.uuid === selectedCabang)?.namaCabang;
    }
    if (user?.tingkat === "DPC" && user.cabang) {
      return user.cabang;
    }
    return undefined;
  }, [canFilterCabang, selectedCabang, cabangList, user]);

  const debouncedSearch = useDebounce(searchTerm, 500);

  // Convert statusFilter Set to single param for backend API
  const statusKtaParam = useMemo(() => {
    if (statusFilter.size === 1) {
      return Array.from(statusFilter)[0];
    }
    return undefined;
  }, [statusFilter]);

  const activeCabangParam =
    canFilterCabang && selectedCabang !== "ALL" ? selectedCabang : undefined;

  // Reset pagination & seleksi saat pencarian berubah
  const [prevSearch, setPrevSearch] = useState(debouncedSearch);
  if (debouncedSearch !== prevSearch) {
    setPrevSearch(debouncedSearch);
    setCurrentPage(1);
    setRowSelection({});
  }

  const { data, isLoading, error } = useGetDaftarAnggota(
    {
      search: debouncedSearch,
      cabangUuid: activeCabangParam,
      statusKta: statusKtaParam,
      currentPage,
      pageSize,
    },
    { enabled: isReady && canView },
  );

  const anggotaList = useMemo(() => data?.data || [], [data?.data]);
  const pagination = data?.pagination;

  // Definisi Kolom TanStack Table (Modern Shadcn Admin Style)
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
            aria-label="Pilih baris"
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
          const initial = item.namaLengkap
            ? item.namaLengkap.charAt(0).toUpperCase()
            : "?";
          return (
            <div className="flex items-center gap-3 py-1">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-semibold text-sm border border-primary/20">
                {initial}
              </span>
              <div className="flex flex-col min-w-0">
                <span
                  className="font-semibold text-foreground truncate hover:underline cursor-pointer"
                  onClick={() => setSelectedAnggotaUuid(item.uuid)}
                >
                  {item.namaLengkap}
                </span>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground mt-0.5">
                  {item.akun?.email && (
                    <span className="flex items-center gap-1 truncate max-w-[200px]">
                      <Mail className="h-3 w-3 shrink-0" />
                      {item.akun.email}
                    </span>
                  )}
                  {item.noWa && (
                    <span className="flex items-center gap-1 shrink-0">
                      <Phone className="h-3 w-3 shrink-0" />
                      {item.noWa}
                    </span>
                  )}
                </div>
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
              <span className="text-xs text-muted-foreground italic">
                Belum terbit
              </span>
            );
          }
          return (
            <div className="flex items-center gap-1.5 font-mono text-xs font-medium text-foreground bg-muted/60 px-2 py-1 rounded-md w-fit border border-border/40">
              <CreditCard className="h-3.5 w-3.5 text-primary/70 shrink-0" />
              <span>{noKta}</span>
            </div>
          );
        },
      },
      {
        id: "cabang",
        accessorFn: (row) =>
          row.cabang?.namaCabang ||
          row.akun?.registrasiList?.dpc ||
          row.kotaDomisili ||
          "",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Wilayah / Cabang" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const cabangName =
            item.cabang?.namaCabang ||
            item.akun?.registrasiList?.dpc ||
            item.kotaDomisili ||
            "-";
          const provName =
            item.cabang?.provinsi ||
            item.provinsi ||
            item.akun?.registrasiList?.dpd ||
            "";
          return (
            <div className="flex flex-col text-xs">
              <span className="font-medium text-foreground">{cabangName}</span>
              {provName && (
                <span className="text-muted-foreground text-[11px]">
                  {provName}
                </span>
              )}
            </div>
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
          const item = row.original;
          const isActive = item.statusKta === "ACTIVE";
          return (
            <Badge
              variant="secondary"
              className={
                isActive
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-medium text-xs"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-medium text-xs"
              }
            >
              {isActive ? (
                <>
                  <ShieldCheck className="h-3 w-3 mr-1 inline shrink-0" />
                  Aktif
                </>
              ) : (
                "Non-Aktif"
              )}
            </Badge>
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
          if (!dateStr)
            return <span className="text-xs text-muted-foreground">-</span>;
          try {
            return (
              <span className="text-xs text-muted-foreground">
                {format(new Date(dateStr), "dd MMM yyyy", { locale: localeId })}
              </span>
            );
          } catch {
            return <span className="text-xs text-muted-foreground">-</span>;
          }
        },
      },
      {
        id: "actions",
        header: () => (
          <div className="text-right text-xs font-semibold text-muted-foreground uppercase">
            Aksi
          </div>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="text-right">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedAnggotaUuid(item.uuid)}
                className="h-8 px-2.5 text-xs font-medium border-border/80 hover:bg-accent hover:text-accent-foreground"
              >
                <Eye className="h-3.5 w-3.5 mr-1.5 text-primary" />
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
    const labels: Record<string, string> = {
      namaLengkap: "Anggota",
      noKta: "No. KTA",
      cabang: "Wilayah / Cabang",
      statusKta: "Status KTA",
      insert_at: "Terdaftar",
    };
    const label = labels[active.id] ?? active.id;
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
    toast.success(`${records.length} data anggota terpilih diekspor (${filename}).`);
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
        if (activeCabangParam)
          queryParams.append("cabangUuid", activeCabangParam);
        if (statusKtaParam) queryParams.append("statusKta", statusKtaParam);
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
      toast.success(`${allRecords.length} data anggota berhasil diekspor (${filename}).`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengekspor data anggota.",
      );
    } finally {
      setIsExportingAll(false);
    }
  }, [debouncedSearch, activeCabangParam, statusKtaParam, selectedCabangLabel]);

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
        className="py-4 sm:py-6 lg:py-8 max-w-7xl mx-auto"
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
      <div className="p-6 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600">
        <p className="font-medium">Gagal memuat data anggota.</p>
        <p className="text-sm mt-1 text-red-500">
          {error instanceof Error
            ? error.message
            : "Silakan muat ulang halaman atau coba beberapa saat lagi."}
        </p>
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-6 lg:py-8 max-w-7xl mx-auto space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-2xl">
            Daftar Anggota
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Kelola data seluruh anggota PIKI nasional dan pantau status
            penerbitan KTA Digital.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isExportingAll || isLoading || (pagination?.total ?? 0) === 0}
          onClick={handleExportFilteredAll}
          className="shrink-0 cursor-pointer self-start sm:self-auto"
        >
          {isExportingAll ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="mr-1.5 size-4" aria-hidden="true" />
          )}
          <span>
            {selectedCabangLabel
              ? `Export CSV (${selectedCabangLabel})`
              : "Export CSV"}
          </span>
        </Button>
      </div>

      {/* Data Table Card Wrapper */}
      <div className="rounded-lg space-y-3 pt-1">
        {/* Table Toolbar */}
        <DataTableToolbar
          table={table}
          searchPlaceholder="Cari nama, email, nomor WA..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          isFiltered={
            statusFilter.size > 0 ||
            searchTerm.length > 0 ||
            (canFilterCabang && selectedCabang !== "ALL")
          }
          onResetFilters={() => {
            setSearchTerm("");
            setStatusFilter(new Set());
            setSelectedCabang("ALL");
            setCurrentPage(1);
            setRowSelection({});
          }}
        >
          {canFilterCabang && cabangList.length > 0 && (
            <div className="w-full sm:w-52">
              <SearchableSelect
                value={selectedCabang}
                onValueChange={(val) => {
                  setSelectedCabang(val);
                  setCurrentPage(1);
                  setRowSelection({});
                }}
                options={cabangSelectOptions}
                placeholder="Semua Wilayah"
                searchPlaceholder="Cari wilayah / cabang..."
                emptyMessage="Wilayah tidak ditemukan."
                icon={<Building2 className="size-3.5 text-muted-foreground" />}
                triggerClassName="h-9 rounded-sm px-3 dark:bg-input/30 dark:hover:bg-input/50"
              />
            </div>
          )}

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

        {/* Contextual Bulk Selection Bar */}
        {selectedCount > 0 && (
          <div
            role="region"
            aria-label="Aksi data terpilih"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5"
          >
            <p className="text-xs sm:text-sm text-foreground">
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
                className="cursor-pointer"
              >
                <Download className="mr-1.5 size-3.5" aria-hidden="true" />
                <span>Export Terpilih ({selectedCount})</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setRowSelection({})}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="mr-1 size-3.5" aria-hidden="true" />
                <span>Batal Pilih</span>
              </Button>
            </div>
          </div>
        )}

        <div role="status" className="sr-only">
          {activeSortAnnouncement}
        </div>

        {/* TanStack Table Element */}
        <div
          role="region"
          aria-label="Tabel daftar anggota PIKI"
          tabIndex={0}
          className="relative rounded-xl border border-border/80 overflow-x-auto bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Table className="min-w-[760px]">
            <TableHeader className="bg-muted/40">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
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
                        className="h-12 text-xs font-semibold"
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
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-48 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-xl">
                        👥
                      </div>
                      <p className="font-medium text-foreground">
                        Tidak ada data anggota
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {searchTerm
                          ? "Tidak ada anggota yang cocok dengan kata kunci pencarian."
                          : "Belum ada anggota terdaftar."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className="hover:bg-muted/50 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-2.5">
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

        {/* Pagination Controls */}
        {pagination && (
          <DataTablePagination
            table={table}
            totalRows={pagination.total}
            pageSizeOptions={[10, 20, 30, 50]}
          />
        )}
      </div>

      {/* Modal Detail Anggota (Dengan Accordion Kategori Modern) */}
      <AnggotaDetailModal
        uuid={selectedAnggotaUuid}
        onClose={() => setSelectedAnggotaUuid(null)}
      />
    </div>
  );
}
