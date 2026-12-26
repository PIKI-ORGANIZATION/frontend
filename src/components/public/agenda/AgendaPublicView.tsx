"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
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
  JENIS_KEGIATAN_META,
  formatAgendaSchedule,
  resolveAgendaEffectiveStatus,
} from "@/app/dashboard/agenda/components/agenda.constants";
import { stripHtmlPreview } from "@/app/dashboard/bidang-profesi/components/bidang-profesi.constants";
import { getSafeImageSrc } from "@/features/galeri/types";
import { usePublicAgendaList } from "@/hooks/api/useAgenda";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { AgendaWaktuFilter, JenisKegiatan } from "@/types/cms";

type WaktuTab = "ALL" | AgendaWaktuFilter;
type UnggulanFilter = "ALL" | "UNGGULAN";

const PAGE_SIZE = 10;

const WAKTU_TABS: { key: WaktuTab; label: string }[] = [
  { key: "ALL", label: "Semua Agenda" },
  { key: "mendatang", label: "Mendatang" },
  { key: "berlangsung", label: "Berlangsung" },
  { key: "selesai", label: "Selesai" },
];

const JENIS_ITEMS: Record<string, string> = {
  ALL: "Semua Format",
  OFFLINE: "Luring (Tatap Muka)",
  ONLINE: "Daring (Online)",
  HYBRID: "Hibrida",
};

const UNGGULAN_ITEMS: Record<UnggulanFilter, string> = {
  ALL: "Semua Prioritas",
  UNGGULAN: "Agenda Unggulan",
};

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function getDateParts(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { day: "--", month: "---", year: "----" };
  }
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: MONTH_SHORT_ID[d.getMonth()] ?? "---",
    year: String(d.getFullYear()),
  };
}

export function AgendaPublicView() {
  const [waktuTab, setWaktuTab] = useState<WaktuTab>("ALL");
  const [search, setSearch] = useState("");
  const [jenisKegiatan, setJenisKegiatan] = useState<"ALL" | JenisKegiatan>(
    "ALL",
  );
  const [unggulanFilter, setUnggulanFilter] = useState<UnggulanFilter>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const debouncedSearch = useDebounce(search, 350);

  const query = usePublicAgendaList({
    search: debouncedSearch.trim() || undefined,
    waktu: waktuTab === "ALL" ? undefined : waktuTab,
    jenisKegiatan: jenisKegiatan === "ALL" ? undefined : jenisKegiatan,
    unggulan: unggulanFilter === "UNGGULAN" ? true : undefined,
    currentPage,
    pageSize: PAGE_SIZE,
  });

  const items = query.data?.items ?? [];
  const totalItems = query.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const hasActiveFilters = Boolean(
    search.trim() ||
    waktuTab !== "ALL" ||
    jenisKegiatan !== "ALL" ||
    unggulanFilter !== "ALL",
  );

  const handleReset = () => {
    setWaktuTab("ALL");
    setSearch("");
    setJenisKegiatan("ALL");
    setUnggulanFilter("ALL");
    setCurrentPage(1);
  };

  return (
    <main className="min-h-screen bg-background">
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          align="center"
          eyebrow="Jadwal Kegiatan"
          title="Agenda PIKI"
          description="Ikuti dan berpartisipasi dalam berbagai kegiatan, seminar, diskusi publik, dan aksi sosial yang diselenggarakan oleh PIKI."
        />

        {/* Floating Pill Tabs Waktu + Tonal Filter Toolbar */}
        <div className="mb-10 space-y-4">
          <div className="flex justify-center">
            <div
              role="tablist"
              aria-label="Filter waktu agenda"
              className="no-scrollbar inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-black/[0.04] bg-card p-1.5 dark:border-transparent"
            >
              {WAKTU_TABS.map((tab) => {
                const active = waktuTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setWaktuTab(tab.key);
                      setCurrentPage(1);
                    }}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors duration-150",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search di Kiri, Dropdown Filter di Kanan */}
          <div className="rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                  placeholder="Cari nama agenda, lokasi, atau penyelenggara…"
                  aria-label="Cari agenda kegiatan"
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

              <div className="w-full sm:w-52">
                <Select
                  value={jenisKegiatan}
                  items={JENIS_ITEMS}
                  onValueChange={(v) => {
                    if (v) {
                      setJenisKegiatan(v as "ALL" | JenisKegiatan);
                      setCurrentPage(1);
                    }
                  }}
                >
                  <SelectTrigger
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue placeholder="Semua Format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Format</SelectItem>
                    <SelectItem value="OFFLINE">Luring (Tatap Muka)</SelectItem>
                    <SelectItem value="ONLINE">Daring (Online)</SelectItem>
                    <SelectItem value="HYBRID">Hibrida</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-48">
                <Select
                  value={unggulanFilter}
                  items={UNGGULAN_ITEMS}
                  onValueChange={(v) => {
                    if (v) {
                      setUnggulanFilter(v as UnggulanFilter);
                      setCurrentPage(1);
                    }
                  }}
                >
                  <SelectTrigger
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue placeholder="Semua Prioritas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Prioritas</SelectItem>
                    <SelectItem value="UNGGULAN">Agenda Unggulan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleReset}
                  className={cn(
                    dashboardGhostButtonClass,
                    "shrink-0 gap-1.5 px-3.5",
                  )}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* List */}
        {query.isLoading ? (
          <div className="space-y-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <Skeleton className="h-24 w-24 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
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
              Gagal memuat agenda kegiatan
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Silakan coba beberapa saat lagi.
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
              <CalendarDays className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              {hasActiveFilters
                ? "Tidak ada agenda yang sesuai filter"
                : "Belum ada agenda kegiatan yang ditayangkan"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Coba pilih tab waktu lain atau ubah filter pencarian."
                : "Jadwal kegiatan resmi PIKI akan tampil di halaman ini setelah dipublikasikan."}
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
            <div className="flex flex-col gap-5">
              {items.map((agenda, idx) => {
                const { day, month, year } = getDateParts(agenda.tanggalMulai);
                const schedule = formatAgendaSchedule(
                  agenda.tanggalMulai,
                  agenda.tanggalSelesai,
                );
                const effStatus = resolveAgendaEffectiveStatus(agenda);
                const jenisMeta =
                  JENIS_KEGIATAN_META[agenda.jenisKegiatan] ??
                  JENIS_KEGIATAN_META.OFFLINE;
                const thumb = agenda.thumbnail
                  ? getSafeImageSrc(agenda.thumbnail, "")
                  : "";
                const excerpt = stripHtmlPreview(agenda.deskripsi, 145);
                const href = agenda.slug ? `/agenda/${agenda.slug}` : "/agenda";
                const locationText =
                  agenda.lokasi?.trim() ||
                  (agenda.jenisKegiatan === "ONLINE"
                    ? "Kegiatan Daring (Online)"
                    : agenda.cabang?.namaCabang || "Pusat (DPP)");

                return (
                  <ScrollReveal key={agenda.uuid} delay={Math.min(idx * 0.05, 0.25)} y={20}>
                  <Link
                    href={href}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.04] bg-card transition-colors duration-200 hover:border-primary/35 dark:border-transparent md:flex-row"
                  >
                    {/* Date Box */}
                    <div className="flex flex-row items-center justify-between gap-3 border-b border-border/40 bg-dashboard-surface px-6 py-4 transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground md:w-44 md:shrink-0 md:flex-col md:justify-center md:border-b-0 md:border-r md:py-7">
                      <span className="text-xs font-bold uppercase tracking-widest opacity-80">
                        {month}
                      </span>
                      <span className="font-mono text-4xl font-black leading-none tabular-nums md:text-5xl">
                        {day}
                      </span>
                      <span className="font-mono text-xs font-medium tabular-nums opacity-80">
                        {year}
                      </span>
                    </div>

                    {/* Details (maksimal 1 StatusDotPill + pemisah titik tengah sesuai StyleGuide) */}
                    <div className="flex flex-1 flex-col justify-center p-6 md:p-7">
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <StatusDotPill
                          label={effStatus.label}
                          tone={effStatus.tone}
                        />
                        <span>·</span>
                        <span className="font-medium text-foreground/85">
                          {jenisMeta.shortLabel}
                        </span>
                        {agenda.isUnggulan ? (
                          <>
                            <span>·</span>
                            <span className="font-medium text-amber-700 dark:text-amber-400">
                              Unggulan
                            </span>
                          </>
                        ) : null}
                        <span>·</span>
                        <span>{agenda.cabang?.namaCabang || "Pusat (DPP)"}</span>
                      </div>

                      <h2 className="text-xl font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary md:text-2xl">
                        {agenda.namaAgenda}
                      </h2>

                      {excerpt ? (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {excerpt}
                        </p>
                      ) : null}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock
                              className="size-4 shrink-0 opacity-75"
                              aria-hidden="true"
                            />
                            <span>
                              {schedule.timeText
                                ? `${schedule.dateText} · ${schedule.timeText}`
                                : schedule.dateText}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin
                              className="size-4 shrink-0 opacity-75"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-1">{locationText}</span>
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground transition-colors group-hover:text-primary sm:text-sm">
                          <span>Lihat Detail</span>
                          <ArrowUpRight className="size-4" aria-hidden="true" />
                        </span>
                      </div>
                    </div>

                    {/* Optional Poster Thumbnail on Desktop */}
                    {thumb ? (
                      <div className="relative hidden aspect-[4/3] w-52 shrink-0 overflow-hidden bg-muted lg:block">
                        <Image
                          src={thumb}
                          alt={agenda.namaAgenda}
                          fill
                          unoptimized
                          sizes="208px"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      </div>
                    ) : null}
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
      </section>
    </main>
  );
}
