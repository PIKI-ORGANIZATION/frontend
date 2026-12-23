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
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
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

const PAGE_SIZE = 10;

const WAKTU_TABS: { key: WaktuTab; label: string }[] = [
  { key: "mendatang", label: "Mendatang" },
  { key: "berlangsung", label: "Berlangsung" },
  { key: "selesai", label: "Selesai" },
  { key: "ALL", label: "Semua" },
];

const JENIS_ITEMS: Record<string, string> = {
  ALL: "Semua Format",
  OFFLINE: "Luring (Tatap Muka)",
  ONLINE: "Daring (Online)",
  HYBRID: "Hibrida",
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
  const [onlyUnggulan, setOnlyUnggulan] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const debouncedSearch = useDebounce(search, 350);

  const query = usePublicAgendaList({
    search: debouncedSearch.trim() || undefined,
    waktu: waktuTab === "ALL" ? undefined : waktuTab,
    jenisKegiatan: jenisKegiatan === "ALL" ? undefined : jenisKegiatan,
    unggulan: onlyUnggulan ? true : undefined,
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
    onlyUnggulan,
  );

  const handleReset = () => {
    setWaktuTab("ALL");
    setSearch("");
    setJenisKegiatan("ALL");
    setOnlyUnggulan(false);
    setCurrentPage(1);
  };

  return (
    <main className="min-h-screen bg-background">
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          align="center"
          eyebrow={
            <>
              <CalendarDays className="size-4" aria-hidden="true" />
              <span>Jadwal Kegiatan</span>
            </>
          }
          title="Agenda PIKI"
          description="Ikuti dan berpartisipasi dalam berbagai kegiatan, seminar, diskusi publik, dan aksi sosial yang diselenggarakan oleh PIKI."
        />

        {/* Tabs Waktu + Filter Toolbar */}
        <div className="mb-10 space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {WAKTU_TABS.map((tab) => {
              const active = waktuTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setWaktuTab(tab.key);
                    setCurrentPage(1);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border border-border/60 bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-border/60 bg-card p-4">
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
                  className="h-10 rounded-xl border-border/70 bg-background pl-9.5 pr-9 text-sm"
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
                  <SelectTrigger className="h-10 w-full rounded-xl border-border/70 bg-background text-sm">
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

              <button
                type="button"
                onClick={() => {
                  setOnlyUnggulan((prev) => !prev);
                  setCurrentPage(1);
                }}
                aria-pressed={onlyUnggulan}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors cursor-pointer",
                  onlyUnggulan
                    ? "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                    : "border-border/70 bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                <Star
                  className={cn("size-4", onlyUnggulan && "fill-current")}
                  aria-hidden="true"
                />
                <span>Unggulan</span>
              </button>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleReset}
                  className="h-10 shrink-0 rounded-xl px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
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
              <Skeleton key={i} className="h-44 w-full rounded-2xl" />
            ))}
          </div>
        ) : query.isError ? (
          <div
            role="alert"
            className="rounded-2xl border border-border/60 bg-card px-6 py-14 text-center"
          >
            <p className="text-base font-semibold text-foreground">
              Gagal memuat agenda kegiatan
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Silakan coba beberapa saat lagi.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => query.refetch()}
              className="mt-5 rounded-full px-5 cursor-pointer"
            >
              Coba Lagi
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card px-6 py-16 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CalendarDays className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              {hasActiveFilters
                ? "Tidak ada agenda yang sesuai filter"
                : "Belum ada agenda kegiatan yang ditayangkan"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Coba pilih tab waktu lain atau hapus kata kunci pencarian."
                : "Jadwal kegiatan resmi PIKI akan tampil di halaman ini setelah dipublikasikan."}
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="mt-5 rounded-full px-5 cursor-pointer"
              >
                Reset Filter
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-5">
              {items.map((agenda) => {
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
                  <Link
                    key={agenda.uuid}
                    href={href}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-colors duration-200 hover:border-primary/40 md:flex-row"
                  >
                    {/* Date Box */}
                    <div className="flex flex-row items-center justify-between gap-3 border-b border-border/50 bg-muted/35 px-6 py-4 transition-colors group-hover:bg-primary group-hover:text-primary-foreground md:w-44 md:shrink-0 md:flex-col md:justify-center md:border-b-0 md:border-r md:py-7">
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

                    {/* Details */}
                    <div className="flex flex-1 flex-col justify-center p-6 md:p-7">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <StatusDotPill
                          label={effStatus.label}
                          tone={effStatus.tone}
                        />
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground/85">
                          {jenisMeta.shortLabel}
                        </span>
                        {agenda.isUnggulan ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                            <Star
                              className="size-3 fill-current"
                              aria-hidden="true"
                            />
                            <span>Unggulan</span>
                          </span>
                        ) : null}
                        <span className="text-xs text-muted-foreground">
                          · {agenda.cabang?.namaCabang || "Pusat (DPP)"}
                        </span>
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
                );
              })}
            </div>

            {totalPages > 1 ? (
              <div className="mt-12 flex justify-center">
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
