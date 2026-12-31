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
  getPaginationRowModel,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
} from "@/components/data-table";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabCount,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  useGetRegistrasiList,
  useApproveRegistrasi,
  RegistrasiItem,
} from "@/hooks/api/useVerifikasi";
import { toast } from "sonner";
import {
  Loader2,
  Eye,
  Check,
  Clock,
  FileCheck,
  CheckCircle2,
  XCircle,
  Users,
  MoreVertical,
} from "lucide-react";
import {
  formatKeanggotaanSummary,
  formatUnitOrganisasiLabel,
} from "@/lib/kta-display";
import { ReviewModal } from "./components/ReviewModal";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import {
  SkeletonTablePage,
  SkeletonTableRows,
} from "@/components/ui/skeleton-presets";
import { useCabangWilayahFilterData } from "@/hooks/api/useWilayahFilterOptions";
import {
  CabangFilterPopover,
  WilayahFilterPopover,
} from "@/components/dashboard/filters/wilayah-cabang-filters";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import { collatorSortFn, dateSortFn } from "@/lib/table-sorting";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { cn } from "@/lib/utils";

type TabStatus = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

const COLUMN_LABELS: Record<string, string> = {
  namaLengkap: "Pendaftar",
  cabang: "Cabang / Wilayah",
  created_at: "Tanggal Daftar",
  statusVerifikasi: "Status",
};

export default function VerifikasiPage() {
  const { user, isReady } = useCurrentUser();
  const canView = canAccessDashboardPath("/dashboard/verifikasi", user);
  const [activeTab, setActiveTab] = useState<TabStatus>("PENDING");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWilayah, setSelectedWilayah] = useState<string>("");
  const [selectedDpd, setSelectedDpd] = useState<string>("");
  const [selectedDpc, setSelectedDpc] = useState<string>("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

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

  const { data, isLoading, error } = useGetRegistrasiList({
    statusVerifikasi: activeTab,
    search: searchTerm,
    wilayahProvinsi:
      canFilterWilayah && selectedWilayah ? selectedWilayah : undefined,
    kodeProvinsi: canFilterCabang && selectedDpd ? selectedDpd : undefined,
    kodeKabupaten: canFilterCabang && selectedDpc ? selectedDpc : undefined,
    enabled: isReady && canView,
  });

  const { mutate: processVerifikasi, isPending } = useApproveRegistrasi();
  const [processingId, setProcessingId] = useState<string | null>(null);

  // States for Review Modal
  const [selectedItem, setSelectedItem] = useState<RegistrasiItem | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const openReview = (item: RegistrasiItem) => {
    setSelectedItem(item);
    setIsReviewOpen(true);
  };

  const handleProcess = useCallback(
    (id: string, action: "APPROVE" | "REJECT", catatanVerifikasi?: string) => {
      setProcessingId(id);
      processVerifikasi(
        { id, action, catatanVerifikasi },
        {
          onSuccess: () => {
            toast.success(
              action === "APPROVE"
                ? "Pendaftaran berhasil disetujui & KTA diterbitkan."
                : "Pendaftaran telah ditolak.",
            );
            setProcessingId(null);
            setIsReviewOpen(false);
          },
          onError: (err) => {
            toast.error(err.message || "Gagal memproses verifikasi");
            setProcessingId(null);
          },
        },
      );
    },
    [processVerifikasi],
  );

  const registrasiList = useMemo(() => data?.data || [], [data?.data]);
  const counts = data?.meta?.counts;

  const hasActiveFilters =
    searchTerm.length > 0 ||
    Boolean(selectedWilayah) ||
    (canFilterCabang && (Boolean(selectedDpd) || Boolean(selectedDpc)));

  const resetAllFilters = useCallback(() => {
    setSearchTerm("");
    setSelectedWilayah("");
    setSelectedDpd("");
    setSelectedDpc("");
  }, []);

  const TABS: {
    id: TabStatus;
    label: string;
    count: number;
    icon: React.ElementType;
  }[] = [
    {
      id: "ALL",
      label: "Semua Pendaftar",
      count: counts?.all ?? 0,
      icon: Users,
    },
    {
      id: "PENDING",
      label: "Menunggu Verifikasi",
      count: counts?.pending ?? 0,
      icon: Clock,
    },
    {
      id: "APPROVED",
      label: "Telah Disetujui",
      count: counts?.approved ?? 0,
      icon: CheckCircle2,
    },
    {
      id: "REJECTED",
      label: "Ditolak",
      count: counts?.rejected ?? 0,
      icon: XCircle,
    },
  ];

  // Kolom TanStack Table untuk Verifikasi
  const columns = useMemo<ColumnDef<RegistrasiItem>[]>(
    () => [
      {
        accessorKey: "namaLengkap",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Pendaftar" />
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
                  onClick={() => openReview(item)}
                  className="text-left text-[14px] font-medium text-foreground truncate hover:text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {item.namaLengkap}
                </button>
                {(item.email || item.noWa) && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 min-w-0">
                    {item.email && (
                      <span className="truncate max-w-[210px]" title={item.email}>
                        {item.email}
                      </span>
                    )}
                    {item.email && item.noWa && (
                      <span aria-hidden="true" className="text-border">
                        •
                      </span>
                    )}
                    {item.noWa && (
                      <span className="shrink-0 font-mono text-[11.5px] tabular-nums">
                        {item.noWa}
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
        id: "cabang",
        accessorFn: (row) =>
          `${formatKeanggotaanSummary({
            jenisPengajuan: row.jenisPengajuan,
            tingkatKeanggotaan: row.tingkatKeanggotaan,
          })} ${formatUnitOrganisasiLabel({
            tingkatKeanggotaan: row.tingkatKeanggotaan,
            cabangNama: row.cabang?.namaCabang,
            dpc: row.dpc,
            dpd: row.dpd || row.dpp,
          })}`,
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Keanggotaan" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const unitLabel = formatUnitOrganisasiLabel({
            tingkatKeanggotaan: item.tingkatKeanggotaan,
            cabangNama: item.cabang?.namaCabang,
            dpc: item.dpc,
            dpd: item.dpd || item.dpp,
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
        accessorKey: "created_at",
        sortingFn: dateSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tanggal Daftar" />
        ),
        cell: ({ row }) => {
          const dateStr = row.original.created_at;
          if (!dateStr) {
            return <span className="text-[13px] text-muted-foreground">-</span>;
          }
          try {
            return (
              <span className="text-[13px] tabular-nums text-muted-foreground whitespace-nowrap">
                {format(new Date(dateStr), "dd MMM yyyy, HH:mm", {
                  locale: localeId,
                })}
              </span>
            );
          } catch {
            return <span className="text-[13px] text-muted-foreground">-</span>;
          }
        },
      },
      {
        accessorKey: "statusVerifikasi",
        sortingFn: collatorSortFn,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const status = row.original.statusVerifikasi || "";

          if (status.startsWith("PENDING") || status === "BYPASSED_TO_DPD") {
            const label =
              status === "PENDING_VERIFIKASI_DPC"
                ? "Menunggu DPC"
                : status === "PENDING_VERIFIKASI_DPD"
                  ? "Menunggu DPD"
                  : status === "BYPASSED_TO_DPD"
                    ? "Eskalasi ke DPD"
                    : status === "PENDING_VERIFIKASI_DPP"
                      ? "Menunggu DPP"
                      : "Menunggu Verifikasi";

            return (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-amber-500"
                />
                {label}
              </span>
            );
          }

          if (status.startsWith("APPROVED")) {
            const label =
              status === "APPROVED_DPC"
                ? "Disetujui DPC"
                : status === "APPROVED_DPD"
                  ? "Disetujui DPD"
                  : status === "APPROVED_DPP"
                    ? "Disetujui DPP"
                    : "Disetujui";

            const toneClass =
              status === "APPROVED_DPC"
                ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400"
                : status === "APPROVED_DPD"
                  ? "bg-blue-500/10 text-blue-700 dark:text-blue-400"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";

            const dotClass =
              status === "APPROVED_DPC"
                ? "bg-cyan-500"
                : status === "APPROVED_DPD"
                  ? "bg-blue-500"
                  : "bg-emerald-500";

            return (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
                  toneClass,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-1.5 w-1.5 rounded-full", dotClass)}
                />
                {label}
              </span>
            );
          }

          if (status === "REJECTED") {
            return (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-400 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-rose-500"
                />
                Ditolak
              </span>
            );
          }

          return (
            <span className="inline-flex items-center rounded-full bg-dashboard-surface px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {status.replace(/_/g, " ")}
            </span>
          );
        },
      },
      {
        id: "berkas",
        header: () => (
          <div className="text-xs font-medium text-muted-foreground">
            Dokumen
          </div>
        ),
        cell: ({ row }) => {
          const item = row.original;
          const hasAny = Boolean(item.fileKtpUrl || item.buktiBayarUrl);
          if (!hasAny) {
            return <span className="text-xs text-muted-foreground">-</span>;
          }
          return (
            <div className="flex items-center gap-1.5">
              {item.fileKtpUrl && (
                <span className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-2.5 py-1 text-xs font-medium text-foreground/80 dark:bg-muted">
                  <FileCheck
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  KTP
                </span>
              )}
              {item.buktiBayarUrl && (
                <span className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface px-2.5 py-1 text-xs font-medium text-foreground/80 dark:bg-muted">
                  <FileCheck
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Bayar
                </span>
              )}
            </div>
          );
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
          const isPendingVerifikasi =
            item.statusVerifikasi?.startsWith("PENDING") ||
            item.statusVerifikasi === "BYPASSED_TO_DPD";
          const isCurrentPending = isPending && processingId === item.id;

          return (
            <div className="flex items-center justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isCurrentPending}
                      aria-label={`Menu aksi verifikasi: ${item.namaLengkap}`}
                      className="h-8 w-8 shrink-0 rounded-full cursor-pointer text-muted-foreground hover:bg-dashboard-surface hover:text-foreground dark:hover:bg-muted"
                    />
                  }
                >
                  {isCurrentPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <MoreVertical className="h-4 w-4" aria-hidden="true" />
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={6}
                  className="min-w-44 rounded-xl p-1"
                >
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg text-[13px]"
                    onClick={() => openReview(item)}
                  >
                    <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isPendingVerifikasi ? "Review Berkas" : "Lihat Detail"}
                    </span>
                  </DropdownMenuItem>
                  {isPendingVerifikasi && (
                    <DropdownMenuItem
                      disabled={isCurrentPending}
                      className="cursor-pointer rounded-lg text-[13px] text-emerald-700 focus:text-emerald-700 dark:text-emerald-400 dark:focus:text-emerald-400"
                      onClick={() => handleProcess(item.id, "APPROVE")}
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Setujui</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [isPending, processingId, handleProcess],
  );

  const table = useReactTable({
    data: registrasiList,
    columns,
    state: {
      sorting,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const activeSortAnnouncement = useMemo(() => {
    const active = sorting[0];
    if (!active) return "";
    const label = COLUMN_LABELS[active.id] ?? active.id;
    const dir = active.desc ? "turun" : "naik";
    return `Tabel diurutkan berdasarkan ${label} secara ${dir}, ${registrasiList.length} baris.`;
  }, [sorting, registrasiList.length]);

  if (!isReady) {
    return (
      <SkeletonTablePage
        showTabs
        tabCount={4}
        columns={6}
        rows={6}
        className="mx-auto w-full max-w-[1440px] py-4 sm:py-5 lg:py-6"
        label="Memuat verifikasi keanggotaan…"
      />
    );
  }

  if (!canView) {
    return (
      <AccessDeniedState
        title="Akses Verifikasi Pendaftar Ditolak"
        description="Akun Anda tidak memiliki izin REGISTRASI_APPROVE untuk memverifikasi pendaftar anggota baru."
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
          <p className="text-sm font-semibold">Gagal memuat data verifikasi.</p>
          <p className="mt-1 text-[13px] opacity-90">
            Silakan muat ulang halaman atau coba beberapa saat lagi.
          </p>
        </div>
      </DashboardPageShell>
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Page Header */}
      <DashboardPageHeader
        title="Verifikasi Keanggotaan"
        description={
          <>
            Tinjau berkas pendaftaran calon anggota baru dan berikan persetujuan
            berjenjang untuk penerbitan KTA resmi
            {counts && (
              <>
                <span className="mx-2 text-border" aria-hidden="true">
                  •
                </span>
                <span className="font-medium tabular-nums text-foreground/80">
                  {counts.pending} menunggu verifikasi
                </span>
              </>
            )}
          </>
        }
      />

      {/* 2. Floating Pill Tab Bar */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as TabStatus)}
      >
        <div className="flex items-center">
          <DashboardTabsList aria-label="Filter status verifikasi pendaftar">
            {TABS.map((tab) => (
              <DashboardTabsTrigger key={tab.id} value={tab.id}>
                <span>{tab.label}</span>
                <DashboardTabCount>{tab.count}</DashboardTabCount>
              </DashboardTabsTrigger>
            ))}
          </DashboardTabsList>
        </div>
      </Tabs>

      {/* 3. Unified Elevated Table Card */}
      <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
        {/* Toolbar inside Card Header */}
        <div className="border-b border-border/50 px-5 py-4">
          <DataTableToolbar
            table={table}
            searchPlaceholder="Cari nama pendaftar, email, no WA..."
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
                onToggle={(kode) =>
                  setSelectedWilayah((prev) => (prev === kode ? "" : kode))
                }
                onClear={() => setSelectedWilayah("")}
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
                }}
                onToggleDpc={(kode) => {
                  setSelectedDpc((prev) => (prev === kode ? "" : kode));
                  setSelectedDpd("");
                }}
                onClear={() => {
                  setSelectedDpd("");
                  setSelectedDpc("");
                }}
                size="md"
                triggerVariant="surface"
                showIcon
              />
            )}
          </DataTableToolbar>
        </div>

        <div role="status" className="sr-only">
          {activeSortAnnouncement}
        </div>

        {/* Scrollable Semantic Table */}
        <div
          role="region"
          aria-label="Tabel verifikasi keanggotaan"
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <Table className="min-w-[800px]">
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
              ) : registrasiList.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={columns.length}
                    className="h-56 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5 text-muted-foreground">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface text-emerald-600 dark:bg-muted dark:text-emerald-400">
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                          Tidak ada data pendaftar
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {hasActiveFilters
                            ? "Tidak ada pendaftar yang cocok dengan filter atau pencarian Anda."
                            : activeTab === "PENDING"
                              ? "Semua pendaftar saat ini telah diverifikasi."
                              : "Belum ada data pendaftar pada kategori ini."}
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
                    className="border-b border-border/40 last:border-b-0 hover:bg-dashboard-surface/55 dark:hover:bg-muted/30 transition-colors"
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

        {/* Pagination */}
        <div className="border-t border-border/50 px-5 py-3.5">
          <DataTablePagination
            table={table}
            totalRows={data?.meta?.total ?? registrasiList.length}
            pageSizeOptions={[10, 20, 30, 50]}
          />
        </div>
      </section>

      {/* Review Modal untuk pemeriksaan detail KTP & Alasan Tolak */}
      <ReviewModal
        isOpen={isReviewOpen}
        onOpenChange={setIsReviewOpen}
        selectedItem={selectedItem}
        isPending={isPending}
        processingId={processingId}
        onApprove={(id) => handleProcess(id, "APPROVE")}
        onReject={(id, reason) => handleProcess(id, "REJECT", reason)}
      />
    </DashboardPageShell>
  );
}
