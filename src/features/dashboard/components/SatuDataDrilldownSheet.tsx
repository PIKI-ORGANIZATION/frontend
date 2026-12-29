"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  FolderKanban,
  MapPin,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import type { DpcWilayahStat } from "@/components/landing/profil/peta/types";
import { useAdminAgendaList } from "@/hooks/api/useAgenda";
import {
  type DaftarAnggotaParams,
  useGetDaftarAnggota,
} from "@/hooks/api/useAnggota";
import { useAdminProgramKerjaList } from "@/hooks/api/useProgramKerja";
import { useGetRegistrasiList } from "@/hooks/api/useVerifikasi";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDebounce } from "@/hooks/useDebounce";
import { extractCmsErrorMessage } from "@/lib/cms";
import { canAccessDashboardPath } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { StatusAgenda, StatusProgram } from "@/types/cms";
import {
  JENIS_KEGIATAN_LABEL,
  STATUS_PUBLIKASI_META,
  computeAgeYearsFromIso,
  formatAgendaDateBadge,
  resolveStatusMeta,
} from "./satu-data.constants";

export type SatuDataDrilldownTarget =
  | {
      kind: "anggota";
      title: string;
      subtitle: string;
      badge?: string;
      params: Omit<DaftarAnggotaParams, "search" | "currentPage" | "pageSize">;
      dpcOptions?: DpcWilayahStat[];
    }
  | {
      kind: "registrasi";
      title: string;
      subtitle: string;
      badge?: string;
      statusVerifikasi: string;
    }
  | {
      kind: "program";
      title: string;
      subtitle: string;
      badge?: string;
      statusProgram: StatusProgram;
    }
  | {
      kind: "agenda";
      title: string;
      subtitle: string;
      badge?: string;
      statusAgenda: StatusAgenda;
    };

interface SatuDataDrilldownSheetProps {
  target: SatuDataDrilldownTarget | null;
  onClose: () => void;
}

const PAGE_SIZE = 10;

const KTA_FILTER_ITEMS: Record<string, string> = {
  ALL: "Semua Status KTA",
  ACTIVE: "KTA Aktif",
  INACTIVE: "Belum Aktif",
};

function getInitials(name?: string | null): string {
  if (!name) return "PI";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getTargetKey(target: SatuDataDrilldownTarget | null): string {
  if (!target) return "closed";
  if (target.kind === "anggota") {
    return `anggota:${target.title}:${JSON.stringify(target.params)}`;
  }
  if (target.kind === "registrasi") {
    return `registrasi:${target.statusVerifikasi}`;
  }
  if (target.kind === "program") {
    return `program:${target.statusProgram}`;
  }
  return `agenda:${target.statusAgenda}`;
}

export function SatuDataDrilldownSheet({
  target,
  onClose,
}: SatuDataDrilldownSheetProps) {
  const { user } = useCurrentUser();

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedKodeKab, setSelectedKodeKab] = useState<string>("ALL");
  const [statusKtaSubFilter, setStatusKtaSubFilter] = useState<string>("ALL");

  const targetKey = getTargetKey(target);
  const [prevKey, setPrevKey] = useState(targetKey);
  if (targetKey !== prevKey) {
    setPrevKey(targetKey);
    setSearch("");
    setCurrentPage(1);
    setSelectedKodeKab("ALL");
    setStatusKtaSubFilter("ALL");
  }

  const debouncedSearch = useDebounce(search, 300);

  const hasPresetStatusKta = Boolean(
    target?.kind === "anggota" &&
      (Array.isArray(target.params.statusKta)
        ? target.params.statusKta.length > 0
        : Boolean(target.params.statusKta)),
  );

  const canSubFilterStatusKta = Boolean(
    target?.kind === "anggota" && !hasPresetStatusKta,
  );

  const effectiveStatusKta =
    target?.kind === "anggota"
      ? hasPresetStatusKta
        ? target.params.statusKta
        : statusKtaSubFilter !== "ALL"
          ? statusKtaSubFilter
          : undefined
      : undefined;

  const effectiveKodeKab =
    target?.kind === "anggota"
      ? selectedKodeKab !== "ALL"
        ? selectedKodeKab
        : target.params.kodeKabupaten
      : undefined;

  const anggotaQuery = useGetDaftarAnggota(
    target?.kind === "anggota"
      ? {
          ...target.params,
          statusKta: effectiveStatusKta,
          kodeKabupaten: effectiveKodeKab,
          search: debouncedSearch.trim() || undefined,
          currentPage,
          pageSize: PAGE_SIZE,
        }
      : undefined,
    { enabled: target?.kind === "anggota" },
  );

  const registrasiQuery = useGetRegistrasiList({
    statusVerifikasi:
      target?.kind === "registrasi" ? target.statusVerifikasi : "ALL",
    search: debouncedSearch.trim() || undefined,
    currentPage,
    pageSize: PAGE_SIZE,
    enabled: target?.kind === "registrasi",
  });

  const programQuery = useAdminProgramKerjaList(
    target?.kind === "program"
      ? {
          statusProgram: target.statusProgram,
          fixed: "all",
          search: debouncedSearch.trim() || undefined,
          currentPage,
          pageSize: PAGE_SIZE,
        }
      : undefined,
    { enabled: target?.kind === "program" },
  );

  const agendaQuery = useAdminAgendaList(
    target?.kind === "agenda"
      ? {
          statusAgenda: target.statusAgenda,
          fixed: "all",
          search: debouncedSearch.trim() || undefined,
          currentPage,
          pageSize: PAGE_SIZE,
        }
      : undefined,
    { enabled: target?.kind === "agenda" },
  );

  const dpcDropdownOptions = useMemo(() => {
    if (target?.kind !== "anggota" || !target.dpcOptions?.length) return [];
    const activeDpcs = [...target.dpcOptions]
      .filter((d) => d.jumlahAnggota > 0)
      .sort(
        (a, b) =>
          b.jumlahAnggota - a.jumlahAnggota ||
          a.namaDpc.localeCompare(b.namaDpc, "id"),
      );
    if (activeDpcs.length === 0) return [];
    const totalDpcMembers = activeDpcs.reduce(
      (sum, d) => sum + d.jumlahAnggota,
      0,
    );
    return [
      {
        value: "ALL",
        label: `Semua DPC (${totalDpcMembers.toLocaleString("id-ID")})`,
        searchKey: "semua dpc seluruh kabupaten kota",
      },
      ...activeDpcs.map((dpc) => ({
        value: dpc.kodeKabupaten,
        label: `${dpc.namaDpc} (${dpc.jumlahAnggota.toLocaleString("id-ID")})`,
        searchKey: `${dpc.namaDpc} ${dpc.kodeKabupaten}`,
      })),
    ];
  }, [target]);

  const footerLink = useMemo(() => {
    if (!target) return null;
    if (
      target.kind === "anggota" &&
      canAccessDashboardPath("/dashboard/anggota", user)
    ) {
      return {
        href: "/dashboard/anggota",
        label: "Buka Daftar Anggota",
      };
    }
    if (
      target.kind === "registrasi" &&
      canAccessDashboardPath("/dashboard/verifikasi", user)
    ) {
      return {
        href: "/dashboard/verifikasi",
        label: "Buka Verifikasi Pendaftar",
      };
    }
    if (
      target.kind === "program" &&
      canAccessDashboardPath("/dashboard/program-kerja", user)
    ) {
      return {
        href: "/dashboard/program-kerja",
        label: "Buka CMS Program Kerja",
      };
    }
    if (
      target.kind === "agenda" &&
      canAccessDashboardPath("/dashboard/agenda", user)
    ) {
      return { href: "/dashboard/agenda", label: "Buka CMS Agenda" };
    }
    return null;
  }, [target, user]);

  const activeTotal =
    target?.kind === "anggota"
      ? (anggotaQuery.data?.pagination?.total ?? 0)
      : target?.kind === "registrasi"
        ? (registrasiQuery.data?.meta?.total ?? 0)
        : target?.kind === "program"
          ? (programQuery.data?.pagination?.total ?? 0)
          : target?.kind === "agenda"
            ? (agendaQuery.data?.pagination?.total ?? 0)
            : 0;

  const isLoading =
    (target?.kind === "anggota" && anggotaQuery.isLoading) ||
    (target?.kind === "registrasi" && registrasiQuery.isLoading) ||
    (target?.kind === "program" && programQuery.isLoading) ||
    (target?.kind === "agenda" && agendaQuery.isLoading);

  const isFetching =
    (target?.kind === "anggota" && anggotaQuery.isFetching) ||
    (target?.kind === "registrasi" && registrasiQuery.isFetching) ||
    (target?.kind === "program" && programQuery.isFetching) ||
    (target?.kind === "agenda" && agendaQuery.isFetching);

  const activeError =
    target?.kind === "anggota"
      ? anggotaQuery.error
      : target?.kind === "registrasi"
        ? registrasiQuery.error
        : target?.kind === "program"
          ? programQuery.error
          : target?.kind === "agenda"
            ? agendaQuery.error
            : null;

  const handleRetry = () => {
    if (target?.kind === "anggota") void anggotaQuery.refetch();
    else if (target?.kind === "registrasi") void registrasiQuery.refetch();
    else if (target?.kind === "program") void programQuery.refetch();
    else if (target?.kind === "agenda") void agendaQuery.refetch();
  };

  const hasSubFilters = Boolean(
    search.trim() ||
      selectedKodeKab !== "ALL" ||
      statusKtaSubFilter !== "ALL",
  );

  const handleResetFilters = () => {
    setSearch("");
    setSelectedKodeKab("ALL");
    setStatusKtaSubFilter("ALL");
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));

  const searchPlaceholder =
    target?.kind === "anggota"
      ? "Cari nama, email, kota, atau pekerjaan…"
      : target?.kind === "registrasi"
        ? "Cari nama, email, atau wilayah pendaftar…"
        : target?.kind === "program"
          ? "Cari nama program kerja…"
          : "Cari nama agenda atau lokasi…";

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="flex max-h-[88dvh] w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden rounded-2xl border border-black/[0.06] bg-card p-0 sm:max-w-[960px] dark:border-transparent">
        {/* 1. Header */}
        <DialogHeader className="shrink-0 border-b border-black/[0.05] px-6 py-4 pr-12 text-left dark:border-border/60">
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle className="text-[17px] font-semibold tracking-tight text-foreground">
              {target?.title || "Rincian Data"}
            </DialogTitle>
            {!isLoading ? (
              <span className="inline-flex items-center rounded-full bg-dashboard-surface px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground dark:bg-muted">
                {activeTotal.toLocaleString("id-ID")} data
              </span>
            ) : null}
          </div>
          {target?.subtitle ? (
            <DialogDescription className="mt-0.5 text-[13px] text-muted-foreground">
              {target.subtitle}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {/* 2. Filter Toolbar (Search + Dropdowns) */}
        <div className="shrink-0 border-b border-black/[0.05] bg-dashboard-surface/55 px-6 py-3.5 dark:border-border/50 dark:bg-muted/20">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {/* Search */}
            <div className="relative flex-1">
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
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className={cn(dashboardInputClass, "bg-card pl-9.5 pr-9")}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>

            {/* Dropdown DPC (ketika drill-down dari DPD) */}
            {dpcDropdownOptions.length > 0 ? (
              <div className="w-full sm:w-[240px]">
                <SearchableSelect
                  value={selectedKodeKab}
                  onValueChange={(val) => {
                    setSelectedKodeKab(val || "ALL");
                    setCurrentPage(1);
                  }}
                  options={dpcDropdownOptions}
                  placeholder="Pilih DPC…"
                  searchPlaceholder="Cari nama DPC…"
                  emptyMessage="DPC tidak ditemukan."
                  icon={<MapPin className="size-3.5" aria-hidden="true" />}
                  triggerClassName="bg-card"
                />
              </div>
            ) : null}

            {/* Dropdown Status KTA (ketika drill-down anggota non-KTA) */}
            {canSubFilterStatusKta ? (
              <div className="w-full sm:w-[180px]">
                <Select
                  value={statusKtaSubFilter}
                  items={KTA_FILTER_ITEMS}
                  onValueChange={(val) => {
                    if (val) {
                      setStatusKtaSubFilter(val);
                      setCurrentPage(1);
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter status KTA"
                    className={cn(
                      dashboardSelectTriggerClass,
                      "w-full bg-card",
                    )}
                  >
                    <SelectValue placeholder="Semua Status KTA" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Status KTA</SelectItem>
                    <SelectItem value="ACTIVE">KTA Aktif</SelectItem>
                    <SelectItem value="INACTIVE">Belum Aktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {hasSubFilters ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleResetFilters}
                className="h-9 shrink-0 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* 3. Scrollable Responsive Table Region */}
        <div
          tabIndex={0}
          role="region"
          aria-label={target?.title || "Tabel rincian data"}
          className="min-h-[260px] flex-1 overflow-auto overscroll-contain [scrollbar-gutter:stable] focus-visible:outline-none"
        >
          {isLoading ? (
            <TableSkeleton
              columns={
                target?.kind === "registrasi" ? 4 : 5
              }
            />
          ) : activeError ? (
            <div
              role="alert"
              className="flex min-h-[260px] flex-col items-center justify-center px-6 py-10 text-center"
            >
              <p className="text-sm font-semibold text-foreground">
                Gagal memuat rincian data
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {extractCmsErrorMessage(
                  activeError,
                  "Terjadi kesalahan saat menghubungi server.",
                )}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleRetry}
                className="mt-3.5 h-8 rounded-full px-4 text-xs cursor-pointer"
              >
                Coba Lagi
              </Button>
            </div>
          ) : target?.kind === "anggota" ? (
            (anggotaQuery.data?.data ?? []).length === 0 ? (
              <EmptyDrilldown
                icon={Users}
                title="Tidak ada anggota ditemukan"
                description={
                  hasSubFilters
                    ? "Coba ubah kata kunci pencarian atau pilih filter lain."
                    : "Belum ada data anggota yang memenuhi kriteria kategori ini."
                }
                onReset={hasSubFilters ? handleResetFilters : undefined}
              />
            ) : (
              <Table className="w-full">
                <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm">
                  <TableRow className="border-b border-black/[0.06] hover:bg-transparent dark:border-border/60">
                    <TableHead className="min-w-[220px] pl-6 text-[12.5px] font-medium text-muted-foreground">
                      Anggota
                    </TableHead>
                    <TableHead className="w-36 text-[12.5px] font-medium text-muted-foreground">
                      No. KTA
                    </TableHead>
                    <TableHead className="min-w-[160px] text-[12.5px] font-medium text-muted-foreground">
                      Wilayah / Cabang
                    </TableHead>
                    <TableHead className="min-w-[140px] text-[12.5px] font-medium text-muted-foreground">
                      Pendidikan &amp; Usia
                    </TableHead>
                    <TableHead className="min-w-[140px] text-[12.5px] font-medium text-muted-foreground">
                      Pekerjaan
                    </TableHead>
                    <TableHead className="w-32 pr-6 text-right text-[12.5px] font-medium text-muted-foreground">
                      Status KTA
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(anggotaQuery.data?.data ?? []).map((item) => {
                    const ktaMeta = resolveStatusMeta(
                      "kta",
                      item.statusKta || "INACTIVE",
                    );
                    const locationText =
                      item.cabang?.namaCabang ||
                      [item.kotaDomisili, item.provinsi]
                        .filter(Boolean)
                        .join(", ") ||
                      "-";
                    const ageYears = computeAgeYearsFromIso(item.tanggalLahir);
                    const eduText = item.pendidikanRef?.nama || "Belum diisi";
                    const ageText =
                      ageYears !== null ? `${ageYears} th` : "Usia kosong";

                    return (
                      <TableRow
                        key={item.uuid}
                        className="border-b border-black/[0.04] transition-colors last:border-b-0 hover:bg-muted/35 dark:border-border/50"
                      >
                        <TableCell className="py-3 pl-6 align-middle">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-8 shrink-0">
                              <AvatarFallback className="bg-dashboard-surface text-[11px] font-semibold text-foreground/80 dark:bg-muted">
                                {getInitials(item.namaLengkap)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-medium text-foreground">
                                {item.namaLengkap}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {item.akun?.email || item.noWa || "-"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3 align-middle font-mono text-xs tabular-nums text-muted-foreground">
                          {item.noKta || "-"}
                        </TableCell>
                        <TableCell
                          className="max-w-[190px] truncate py-3 align-middle text-[13px] text-foreground/90"
                          title={locationText}
                        >
                          {locationText}
                        </TableCell>
                        <TableCell className="py-3 align-middle">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] text-foreground/90">
                              {eduText}
                            </p>
                            <p className="font-mono text-xs tabular-nums text-muted-foreground">
                              {ageText}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell
                          className="max-w-[160px] truncate py-3 align-middle text-[13px] text-muted-foreground"
                          title={item.pekerjaanRef?.nama || undefined}
                        >
                          {item.pekerjaanRef?.nama || "-"}
                        </TableCell>
                        <TableCell className="py-3 pr-6 text-right align-middle">
                          <StatusDotPill
                            label={ktaMeta.label}
                            tone={ktaMeta.tone}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )
          ) : target?.kind === "registrasi" ? (
            (registrasiQuery.data?.data ?? []).length === 0 ? (
              <EmptyDrilldown
                icon={Users}
                title="Tidak ada pendaftar ditemukan"
                description="Belum ada pengajuan registrasi dengan status verifikasi ini."
                onReset={hasSubFilters ? handleResetFilters : undefined}
              />
            ) : (
              <Table className="w-full">
                <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm">
                  <TableRow className="border-b border-black/[0.06] hover:bg-transparent dark:border-border/60">
                    <TableHead className="min-w-[220px] pl-6 text-[12.5px] font-medium text-muted-foreground">
                      Pendaftar
                    </TableHead>
                    <TableHead className="w-36 text-[12.5px] font-medium text-muted-foreground">
                      WhatsApp
                    </TableHead>
                    <TableHead className="min-w-[180px] text-[12.5px] font-medium text-muted-foreground">
                      Wilayah Tujuan
                    </TableHead>
                    <TableHead className="w-40 pr-6 text-right text-[12.5px] font-medium text-muted-foreground">
                      Status Verifikasi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(registrasiQuery.data?.data ?? []).map((reg) => {
                    const verMeta = resolveStatusMeta(
                      "verifikasi",
                      reg.statusVerifikasi,
                    );
                    const wilayahText =
                      reg.cabang?.namaCabang ||
                      [reg.dpc, reg.dpd].filter(Boolean).join(" · ") ||
                      reg.kotaDomisili ||
                      "—";

                    return (
                      <TableRow
                        key={reg.id}
                        className="border-b border-black/[0.04] transition-colors last:border-b-0 hover:bg-muted/35 dark:border-border/50"
                      >
                        <TableCell className="py-3 pl-6 align-middle">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-8 shrink-0">
                              <AvatarFallback className="bg-dashboard-surface text-[11px] font-semibold text-foreground/80 dark:bg-muted">
                                {getInitials(reg.namaLengkap)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-medium text-foreground">
                                {reg.namaLengkap}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {reg.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3 align-middle font-mono text-xs tabular-nums text-muted-foreground">
                          {reg.noWa || "—"}
                        </TableCell>
                        <TableCell
                          className="max-w-[220px] truncate py-3 align-middle text-[13px] text-foreground/90"
                          title={wilayahText}
                        >
                          {wilayahText}
                        </TableCell>
                        <TableCell className="py-3 pr-6 text-right align-middle">
                          <StatusDotPill
                            label={verMeta.label}
                            tone={verMeta.tone}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )
          ) : target?.kind === "program" ? (
            (programQuery.data?.items ?? []).length === 0 ? (
              <EmptyDrilldown
                icon={FolderKanban}
                title="Tidak ada program kerja"
                description="Belum ada program kerja dengan status pelaksanaan ini."
                onReset={hasSubFilters ? handleResetFilters : undefined}
              />
            ) : (
              <Table className="w-full">
                <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm">
                  <TableRow className="border-b border-black/[0.06] hover:bg-transparent dark:border-border/60">
                    <TableHead className="min-w-[240px] pl-6 text-[12.5px] font-medium text-muted-foreground">
                      Program Kerja
                    </TableHead>
                    <TableHead className="w-20 text-[12.5px] font-medium text-muted-foreground">
                      Tahun
                    </TableHead>
                    <TableHead className="min-w-[150px] text-[12.5px] font-medium text-muted-foreground">
                      Wilayah
                    </TableHead>
                    <TableHead className="w-36 text-[12.5px] font-medium text-muted-foreground">
                      Progres
                    </TableHead>
                    <TableHead className="w-28 pr-6 text-right text-[12.5px] font-medium text-muted-foreground">
                      Publikasi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(programQuery.data?.items ?? []).map((prog) => {
                    const pubMeta =
                      STATUS_PUBLIKASI_META[prog.statusPublikasi] ??
                      STATUS_PUBLIKASI_META.DRAFT;
                    const bidangLabel =
                      prog.bidangRef?.namaBidang || prog.bidang || "";

                    return (
                      <TableRow
                        key={prog.uuid}
                        className="border-b border-black/[0.04] transition-colors last:border-b-0 hover:bg-muted/35 dark:border-border/50"
                      >
                        <TableCell className="py-3 pl-6 align-middle">
                          <Link
                            href={`/dashboard/program-kerja/${prog.uuid}/edit`}
                            className="group block min-w-0"
                          >
                            <p className="truncate text-[13.5px] font-medium text-foreground group-hover:text-primary">
                              {prog.namaProgram}
                            </p>
                            {bidangLabel ? (
                              <p className="truncate text-xs text-muted-foreground">
                                {bidangLabel}
                              </p>
                            ) : null}
                          </Link>
                        </TableCell>
                        <TableCell className="py-3 align-middle font-mono text-xs tabular-nums text-muted-foreground">
                          {prog.tahun}
                        </TableCell>
                        <TableCell className="max-w-[170px] truncate py-3 align-middle text-[13px] text-foreground/90">
                          {prog.cabang?.namaCabang || "Pusat (DPP)"}
                        </TableCell>
                        <TableCell className="py-3 align-middle">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-dashboard-surface dark:bg-muted">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${prog.progres}%` }}
                              />
                            </div>
                            <span className="w-9 text-right font-mono text-xs tabular-nums text-foreground">
                              {prog.progres}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-3 pr-6 text-right align-middle">
                          <StatusDotPill
                            label={pubMeta.label}
                            tone={pubMeta.tone}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )
          ) : target?.kind === "agenda" ? (
            (agendaQuery.data?.items ?? []).length === 0 ? (
              <EmptyDrilldown
                icon={Calendar}
                title="Tidak ada agenda kegiatan"
                description="Belum ada agenda kegiatan dengan status ini."
                onReset={hasSubFilters ? handleResetFilters : undefined}
              />
            ) : (
              <Table className="w-full">
                <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm">
                  <TableRow className="border-b border-black/[0.06] hover:bg-transparent dark:border-border/60">
                    <TableHead className="min-w-[230px] pl-6 text-[12.5px] font-medium text-muted-foreground">
                      Agenda Kegiatan
                    </TableHead>
                    <TableHead className="w-36 text-[12.5px] font-medium text-muted-foreground">
                      Jadwal
                    </TableHead>
                    <TableHead className="w-24 text-[12.5px] font-medium text-muted-foreground">
                      Format
                    </TableHead>
                    <TableHead className="min-w-[150px] text-[12.5px] font-medium text-muted-foreground">
                      Wilayah
                    </TableHead>
                    <TableHead className="w-28 pr-6 text-right text-[12.5px] font-medium text-muted-foreground">
                      Publikasi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(agendaQuery.data?.items ?? []).map((ag) => {
                    const { day, month, time } = formatAgendaDateBadge(
                      ag.tanggalMulai,
                    );
                    const pubMeta =
                      STATUS_PUBLIKASI_META[ag.statusPublikasi] ??
                      STATUS_PUBLIKASI_META.DRAFT;
                    const jenisLabel =
                      JENIS_KEGIATAN_LABEL[ag.jenisKegiatan] ??
                      ag.jenisKegiatan;

                    return (
                      <TableRow
                        key={ag.uuid}
                        className="border-b border-black/[0.04] transition-colors last:border-b-0 hover:bg-muted/35 dark:border-border/50"
                      >
                        <TableCell className="py-3 pl-6 align-middle">
                          <Link
                            href={`/dashboard/agenda/${ag.uuid}/edit`}
                            className="group block min-w-0"
                          >
                            <p className="truncate text-[13.5px] font-medium text-foreground group-hover:text-primary">
                              {ag.namaAgenda}
                            </p>
                            {ag.lokasi ? (
                              <p className="truncate text-xs text-muted-foreground">
                                {ag.lokasi}
                              </p>
                            ) : null}
                          </Link>
                        </TableCell>
                        <TableCell className="py-3 align-middle font-mono text-xs tabular-nums text-foreground/90">
                          {day} {month} · {time}
                        </TableCell>
                        <TableCell className="py-3 align-middle">
                          <span className="inline-flex rounded-md bg-dashboard-surface px-2 py-0.5 text-xs font-medium text-foreground/85 dark:bg-muted">
                            {jenisLabel}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate py-3 align-middle text-[13px] text-muted-foreground">
                          {ag.cabang?.namaCabang || "Pusat (DPP)"}
                        </TableCell>
                        <TableCell className="py-3 pr-6 text-right align-middle">
                          <StatusDotPill
                            label={pubMeta.label}
                            tone={pubMeta.tone}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )
          ) : null}
        </div>

        {/* 4. Sticky Footer (Paginasi + Aksi) */}
        <div className="shrink-0 border-t border-black/[0.05] bg-card px-6 py-3.5 dark:border-border/60">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              {!isLoading && !activeError && totalPages > 1 ? (
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={activeTotal}
                  pageSize={PAGE_SIZE}
                  isFetching={isFetching}
                  onPageChange={setCurrentPage}
                  className="py-0"
                />
              ) : !isLoading && !activeError && activeTotal > 0 ? (
                <p className="text-xs text-muted-foreground">
                  Menampilkan{" "}
                  <strong className="font-mono tabular-nums text-foreground">
                    1–{Math.min(activeTotal, PAGE_SIZE)}
                  </strong>{" "}
                  dari{" "}
                  <strong className="font-mono tabular-nums text-foreground">
                    {activeTotal.toLocaleString("id-ID")}
                  </strong>{" "}
                  data
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onClose}
                className="h-9 rounded-full px-4 text-[13px] cursor-pointer"
              >
                Tutup
              </Button>
              {footerLink ? (
                <Button
                  size="sm"
                  className={dashboardPrimaryButtonClass}
                  nativeButton={false}
                  render={<Link href={footerLink.href} />}
                >
                  <span>{footerLink.label}</span>
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TableSkeleton({ columns }: { columns: number }) {
  return (
    <div className="divide-y divide-black/[0.04] px-6 py-3 dark:divide-border/50">
      {Array.from({ length: 6 }).map((_, rowIdx) => (
        <div key={rowIdx} className="flex items-center gap-4 py-3.5">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton
              key={colIdx}
              className={cn(
                "h-4 rounded-md",
                colIdx === 0 ? "flex-1" : "w-24 shrink-0",
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function EmptyDrilldown({
  icon: Icon,
  title,
  description,
  onReset,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  onReset?: () => void;
}) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-4.5" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-muted-foreground">
        {description}
      </p>
      {onReset ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onReset}
          className="mt-4 h-8 rounded-full px-4 text-xs cursor-pointer"
        >
          Reset Filter
        </Button>
      ) : null}
    </div>
  );
}
