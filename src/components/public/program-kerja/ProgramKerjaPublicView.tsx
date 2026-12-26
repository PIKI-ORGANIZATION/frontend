"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  FolderKanban,
  MapPin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { ScrollReveal } from "@/components/ui/blur-reveal-text";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  STATUS_PROGRAM_META,
  formatProgramDateRange,
  generateYearOptions,
} from "@/app/dashboard/program-kerja/components/program-kerja.constants";
import { stripHtmlPreview } from "@/app/dashboard/bidang-profesi/components/bidang-profesi.constants";
import { getSafeImageSrc } from "@/features/galeri/types";
import { useBidangList } from "@/features/pengurus/hooks/usePengurus";
import { usePublicProgramKerjaList } from "@/hooks/api/useProgramKerja";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { StatusProgram } from "@/types/cms";

const PAGE_SIZE = 9;

const STATUS_ITEMS: Record<string, string> = {
  ALL: "Semua Status",
  AKTIF: "Aktif",
  RENCANA: "Rencana",
  SELESAI: "Selesai",
  DITUNDA: "Ditunda",
};

const SCOPE_ITEMS: Record<string, string> = {
  pusat: "Pusat (DPP)",
  ALL: "Semua Wilayah",
};

export function ProgramKerjaPublicView() {
  const [search, setSearch] = useState("");
  const [tahun, setTahun] = useState("ALL");
  const [bidangUuid, setBidangUuid] = useState("ALL");
  const [statusProgram, setStatusProgram] = useState<"ALL" | StatusProgram>(
    "ALL",
  );
  const [scopeFilter, setScopeFilter] = useState<"pusat" | "ALL">("pusat");
  const [currentPage, setCurrentPage] = useState(1);

  const debouncedSearch = useDebounce(search, 350);

  const yearOptions = useMemo(() => generateYearOptions(), []);
  const yearItems = useMemo(() => {
    const map: Record<string, string> = { ALL: "Semua Tahun" };
    for (const y of yearOptions) map[String(y)] = `Tahun ${y}`;
    return map;
  }, [yearOptions]);

  const { data: bidangList = [] } = useBidangList();
  const bidangItems = useMemo(() => {
    const map: Record<string, string> = { ALL: "Semua Bidang" };
    for (const b of bidangList) map[b.uuid] = b.namaBidang;
    return map;
  }, [bidangList]);

  const query = usePublicProgramKerjaList({
    search: debouncedSearch.trim() || undefined,
    tahun: tahun === "ALL" ? undefined : Number(tahun),
    bidangUuid: bidangUuid === "ALL" ? undefined : bidangUuid,
    statusProgram: statusProgram === "ALL" ? undefined : statusProgram,
    cabangUuid: scopeFilter === "pusat" ? "pusat" : undefined,
    currentPage,
    pageSize: PAGE_SIZE,
  });

  const items = query.data?.items ?? [];
  const totalItems = query.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const hasActiveFilters = Boolean(
    search.trim() ||
    tahun !== "ALL" ||
    bidangUuid !== "ALL" ||
    statusProgram !== "ALL" ||
    scopeFilter !== "pusat",
  );

  const handleReset = () => {
    setSearch("");
    setTahun("ALL");
    setBidangUuid("ALL");
    setStatusProgram("ALL");
    setScopeFilter("pusat");
    setCurrentPage(1);
  };

  return (
    <main className="min-h-screen bg-background">
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          eyebrow="Agenda Strategis"
          title="Program Kerja PIKI"
          description="Langkah nyata dan agenda strategis Persatuan Intelegensia Kristen Indonesia lintas bidang untuk melayani gereja, masyarakat, bangsa, dan negara."
        />

        {/* Filter Toolbar */}
        <div className="mb-10 rounded-2xl border border-black/[0.04] bg-card p-4 sm:p-5 dark:border-transparent">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Search */}
            <div className="relative md:col-span-4">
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
                placeholder="Cari program kerja…"
                aria-label="Cari program kerja"
                className={cn(dashboardInputClass, "pl-9.5 pr-9")}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>

            {/* Cakupan */}
            <div className="md:col-span-2">
              <Select
                value={scopeFilter}
                items={SCOPE_ITEMS}
                onValueChange={(v) => {
                  if (v) {
                    setScopeFilter(v as "pusat" | "ALL");
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger className={cn(dashboardSelectTriggerClass, "w-full")}>
                  <SelectValue placeholder="Cakupan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pusat">Pusat (DPP)</SelectItem>
                  <SelectItem value="ALL">Semua Wilayah</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Tahun */}
            <div className="md:col-span-2">
              <Select
                value={tahun}
                items={yearItems}
                onValueChange={(v) => {
                  if (v) {
                    setTahun(v);
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger className={cn(dashboardSelectTriggerClass, "w-full")}>
                  <SelectValue placeholder="Semua Tahun" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Tahun</SelectItem>
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      Tahun {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Bidang */}
            <div className="md:col-span-2">
              <Select
                value={bidangUuid}
                items={bidangItems}
                onValueChange={(v) => {
                  if (v) {
                    setBidangUuid(v);
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger className={cn(dashboardSelectTriggerClass, "w-full")}>
                  <SelectValue placeholder="Semua Bidang" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Bidang</SelectItem>
                  {bidangList.map((b) => (
                    <SelectItem key={b.uuid} value={b.uuid}>
                      {b.namaBidang}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status */}
            <div className="md:col-span-2">
              <Select
                value={statusProgram}
                items={STATUS_ITEMS}
                onValueChange={(v) => {
                  if (v) {
                    setStatusProgram(v as "ALL" | StatusProgram);
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger className={cn(dashboardSelectTriggerClass, "w-full")}>
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  <SelectItem value="AKTIF">Aktif</SelectItem>
                  <SelectItem value="RENCANA">Rencana</SelectItem>
                  <SelectItem value="SELESAI">Selesai</SelectItem>
                  <SelectItem value="DITUNDA">Ditunda</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters ? (
            <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-3 text-xs text-muted-foreground">
              <span>
                Menampilkan{" "}
                <strong className="font-mono tabular-nums text-foreground">
                  {totalItems.toLocaleString("id-ID")}
                </strong>{" "}
                program kerja
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline cursor-pointer"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Content */}
        {query.isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-3 p-6">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-4/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <div
            role="alert"
            className="rounded-2xl border border-black/[0.04] bg-card px-6 py-14 text-center dark:border-transparent"
          >
            <p className="text-base font-semibold text-foreground">
              Gagal memuat daftar program kerja
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Terjadi kendala saat mengambil data. Silakan muat ulang.
            </p>
            <Button
              type="button"
              variant="ghost"
              onClick={() => query.refetch()}
              className={cn(dashboardGhostButtonClass, "mt-5")}
            >
              Coba Lagi
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-black/[0.04] bg-card px-6 py-16 text-center dark:border-transparent">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
              <FolderKanban className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              {hasActiveFilters
                ? "Tidak ada program kerja yang cocok"
                : "Belum ada program kerja yang ditayangkan"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Coba ubah filter tahun, bidang, cakupan wilayah, atau kata kunci pencarian."
                : "Program kerja resmi PIKI akan tampil di halaman ini setelah dipublikasikan."}
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                onClick={handleReset}
                className={cn(dashboardGhostButtonClass, "mt-5")}
              >
                Reset Filter
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((item, idx) => {
                const statusMeta =
                  STATUS_PROGRAM_META[item.statusProgram] ??
                  STATUS_PROGRAM_META.RENCANA;
                const thumb = item.thumbnail
                  ? getSafeImageSrc(item.thumbnail, "")
                  : "";
                const bidangLabel =
                  item.bidangRef?.namaBidang || item.bidang || "Program Umum";
                const excerpt = stripHtmlPreview(item.deskripsi, 118);
                const href = item.slug
                  ? `/program-kerja/${item.slug}`
                  : "/program-kerja";

                return (
                  <ScrollReveal key={item.uuid} delay={Math.min(idx * 0.05, 0.25)} y={20} className="h-full">
                  <Link
                    href={href}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-black/[0.04] bg-card transition-colors duration-200 hover:border-primary/35 dark:border-transparent"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.namaProgram}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 via-muted to-muted/60 text-primary/45">
                          <FolderKanban
                            className="size-10"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                      <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
                        <span className="rounded-full bg-background/90 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-foreground backdrop-blur-sm">
                          {item.tahun}
                        </span>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="max-w-[65%] truncate text-[11px] font-semibold uppercase tracking-wider text-primary">
                          {bidangLabel}
                        </span>
                        <StatusDotPill
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                        />
                      </div>

                      <h2 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                        {item.namaProgram}
                      </h2>

                      {excerpt ? (
                        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {excerpt}
                        </p>
                      ) : null}

                      {/* Progress */}
                      <div className="mt-5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            Progres Pelaksanaan
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {item.progres}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${item.progres}%` }}
                          />
                        </div>
                      </div>

                      {/* Footer Meta */}
                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/40 pt-4 text-xs text-muted-foreground mt-5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex min-w-0 items-center gap-1 truncate">
                            <MapPin
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {item.cabang?.namaCabang || "Pusat (DPP)"}
                            </span>
                          </span>
                          {item._count.agendaList > 0 ? (
                            <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums">
                              <Calendar
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>{item._count.agendaList} agenda</span>
                            </span>
                          ) : null}
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground transition-colors group-hover:text-primary">
                          <span>Detail</span>
                          <ArrowUpRight
                            className={cn(
                              "size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
                            )}
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </Link>
                  </ScrollReveal>
                );
              })}
            </div>

            {totalPages > 1 ? (
              <div className="mt-10">
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={PAGE_SIZE}
                  isFetching={query.isFetching}
                  onPageChange={setCurrentPage}
                />
              </div>
            ) : null}
          </>
        )}

        {/* Info jadwal bar */}
        {!query.isLoading && items.length > 0 && items[0]?.tanggalMulai ? (
          <p className="sr-only">
            Rentang program terbaru:{" "}
            {formatProgramDateRange(
              items[0].tanggalMulai,
              items[0].tanggalSelesai,
            )}
          </p>
        ) : null}
      </section>
    </main>
  );
}
