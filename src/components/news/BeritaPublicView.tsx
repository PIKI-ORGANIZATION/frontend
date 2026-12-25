"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Clock, Eye, FileText, MapPin, RotateCcw, Search, X } from "lucide-react";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { NewsCover } from "@/components/news/NewsCover";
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
import { useNewsTaxonomy, usePublicNews } from "@/hooks/api/useNews";
import { useDebounce } from "@/hooks/useDebounce";
import {
  formatNewsDate,
  formatViewers,
  NewsItem,
  tingkatLabel,
  tingkatOf,
  TingkatOrganisasi,
} from "@/lib/news";
import { cn } from "@/lib/utils";

const TINGKAT_TABS: Array<{ key: "SEMUA" | TingkatOrganisasi; label: string }> = [
  { key: "SEMUA", label: "Semua Tingkatan" },
  { key: "DPP", label: "DPP Pusat" },
  { key: "DPD", label: "DPD Provinsi" },
  { key: "DPC", label: "DPC Kab/Kota" },
];

const PAGE_SIZE = 12;
const ease = [0.22, 1, 0.36, 1] as const;

export function BeritaPublicView() {
  const [search, setSearch] = useState("");
  const [tingkat, setTingkat] = useState<"SEMUA" | TingkatOrganisasi>("SEMUA");
  const [kategori, setKategori] = useState("ALL");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 400);

  const listQuery = usePublicNews({
    search: debouncedSearch.trim() || undefined,
    kategori: kategori === "ALL" ? undefined : kategori,
    currentPage: page,
    pageSize: PAGE_SIZE,
  });
  const popularQuery = usePublicNews({
    sort: "populer",
    pageSize: 5,
    currentPage: 1,
  });
  const taxonomy = useNewsTaxonomy();

  const kategoriList = useMemo(
    () => taxonomy.data?.kategori ?? [],
    [taxonomy.data?.kategori],
  );
  const kategoriItems = useMemo(() => {
    const map: Record<string, string> = { ALL: "Semua Kategori" };
    for (const item of kategoriList) {
      map[item.uuid] = item.nama_kategori;
    }
    return map;
  }, [kategoriList]);

  const items = useMemo(() => {
    const source = listQuery.data?.items ?? [];
    if (tingkat === "SEMUA") return source;
    return source.filter((item) => tingkatOf(item) === tingkat);
  }, [listQuery.data?.items, tingkat]);

  const popular = popularQuery.data?.items ?? [];
  const hero = items[0];
  const rest = items.slice(1);
  const total = listQuery.data?.pagination.total ?? 0;
  const pageSize = listQuery.data?.pagination.pageSize ?? PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const hasActiveFilters = Boolean(
    search.trim() || tingkat !== "SEMUA" || kategori !== "ALL",
  );

  const handleReset = () => {
    setSearch("");
    setTingkat("SEMUA");
    setKategori("ALL");
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          eyebrow="Publikasi"
          title="Berita PIKI"
          description="Liputan resmi, pernyataan sikap, kajian kebangsaan, dan kabar kegiatan dari DPP Pusat, DPD Provinsi, hingga DPC Kabupaten/Kota di seluruh Indonesia."
        />

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Pill Tab Bar Tingkatan (tanpa ikon) */}
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Filter tingkatan organisasi"
                className="no-scrollbar inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-black/[0.04] bg-card p-1.5 dark:border-transparent"
              >
                {TINGKAT_TABS.map((tab) => {
                  const active = tingkat === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setTingkat(tab.key);
                        setPage(1);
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

              {/* Toolbar: Search di Kiri, Dropdown Kategori di Kanan */}
              <div className="rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      placeholder="Cari judul, ringkasan, atau topik berita…"
                      aria-label="Cari berita"
                      className={cn(dashboardInputClass, "pl-9.5 pr-9")}
                    />
                    {search ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setPage(1);
                        }}
                        aria-label="Hapus pencarian"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    ) : null}
                  </div>

                  <div className="w-full sm:w-56">
                    <Select
                      value={kategori}
                      items={kategoriItems}
                      onValueChange={(v) => {
                        if (v) {
                          setKategori(v);
                          setPage(1);
                        }
                      }}
                    >
                      <SelectTrigger
                        className={cn(dashboardSelectTriggerClass, "w-full")}
                      >
                        <SelectValue placeholder="Semua Kategori" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Semua Kategori</SelectItem>
                        {kategoriList.map((item) => (
                          <SelectItem key={item.uuid} value={item.uuid}>
                            {item.nama_kategori}
                          </SelectItem>
                        ))}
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

            {listQuery.isLoading ? (
              <div className="space-y-6">
                <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
                  <Skeleton className="aspect-[16/10] w-full rounded-none" />
                  <div className="space-y-3 p-6">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-7 w-4/5" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent"
                    >
                      <Skeleton className="aspect-[16/10] w-full rounded-none" />
                      <div className="space-y-2.5 p-5">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : listQuery.isError ? (
              <div
                role="alert"
                className="rounded-2xl border border-black/[0.04] bg-card px-6 py-14 text-center dark:border-transparent"
              >
                <p className="text-base font-semibold text-foreground">
                  Gagal memuat daftar berita
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Terjadi kendala saat mengambil publikasi terbaru. Silakan coba
                  kembali.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => listQuery.refetch()}
                  className={cn(dashboardGhostButtonClass, "mt-5")}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : !hero ? (
              <div className="rounded-2xl border border-black/[0.04] bg-card px-6 py-16 text-center dark:border-transparent">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
                  <FileText className="size-5" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-semibold text-foreground">
                  {hasActiveFilters
                    ? "Tidak ada berita yang cocok"
                    : "Belum ada berita yang diterbitkan"}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? "Coba pilih tingkatan organisasi, kategori lain, atau ubah kata kunci pencarian."
                    : "Publikasi resmi PIKI akan tampil di halaman ini setelah diterbitkan oleh redaksi."}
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
              <div className="space-y-8">
                <HeroArticle news={hero} />

                {rest.length > 0 ? (
                  <div className="grid gap-6 sm:grid-cols-2">
                    {rest.map((news, index) => (
                      <ArticleCard
                        key={news.uuid}
                        news={news}
                        index={index}
                      />
                    ))}
                  </div>
                ) : null}

                {totalPages > 1 ? (
                  <div className="pt-4">
                    <PaginationControls
                      currentPage={page}
                      totalPages={totalPages}
                      totalItems={total}
                      pageSize={pageSize}
                      isFetching={listQuery.isFetching}
                      onPageChange={setPage}
                    />
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Sticky Sidebar Berita Terpopuler */}
          <aside className="lg:col-span-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease }}
              className="sticky top-28 rounded-2xl border border-black/[0.04] bg-card p-6 sm:p-7 dark:border-transparent"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                Pilihan Redaksi
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                Berita Terpopuler
              </h2>

              <ol className="mt-5 flex flex-col divide-y divide-border/40">
                {popularQuery.isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <li key={i} className="space-y-2 py-4 first:pt-0 last:pb-0">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-4 w-full" />
                    </li>
                  ))
                ) : popular.length === 0 ? (
                  <li className="py-4 text-sm text-muted-foreground">
                    Belum ada data pembaca.
                  </li>
                ) : (
                  popular.map((news, index) => (
                    <li
                      key={news.uuid}
                      className="py-4 first:pt-0 last:pb-0"
                    >
                      <Link
                        href={`/berita/${news.slug}`}
                        className="group grid grid-cols-[auto_1fr] gap-3.5"
                      >
                        <span className="font-mono text-xl font-semibold tabular-nums text-primary/70 transition-colors duration-200 group-hover:text-primary">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11.5px] font-medium text-muted-foreground">
                            {tingkatLabel(tingkatOf(news))} ·{" "}
                            <span className="font-mono tabular-nums">
                              {formatViewers(news.jumlah_dibaca)}
                            </span>{" "}
                            pembaca
                          </span>
                          <span className="mt-1 line-clamp-2 block text-[14px] font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-primary">
                            {news.judul}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))
                )}
              </ol>
            </motion.div>
          </aside>
        </div>
      </section>
    </main>
  );
}

function HeroArticle({ news }: { news: NewsItem }) {
  const category = news.kategori[0]?.nama_kategori || "Berita";
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease }}
    >
      <Link href={`/berita/${news.slug}`} className="group block">
        <article className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card transition-colors duration-200 hover:border-primary/35 dark:border-transparent">
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            <NewsCover
              src={news.url_thumbnail_img}
              alt={news.judul}
              priority
              className="transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white sm:p-7">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground">
                  {category}
                </span>
                <span className="rounded-full bg-black/50 px-3 py-1 backdrop-blur-sm">
                  {tingkatLabel(tingkatOf(news))}
                </span>
              </div>
              <h2 className="max-w-3xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl md:text-4xl">
                {news.judul}
              </h2>
            </div>
          </div>
          <div className="flex flex-col gap-4 p-6 sm:p-7">
            {news.ringkasan ? (
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                {news.ringkasan}
              </p>
            ) : null}
            <MetaRow news={news} />
          </div>
        </article>
      </Link>
    </motion.div>
  );
}

function ArticleCard({ news, index }: { news: NewsItem; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay: (index % 2) * 0.06, ease }}
      className="h-full"
    >
      <Link href={`/berita/${news.slug}`} className="group block h-full">
        <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-black/[0.04] bg-card transition-colors duration-200 hover:border-primary/35 dark:border-transparent">
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            <NewsCover
              src={news.url_thumbnail_img}
              alt={news.judul}
              className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </div>
          <div className="flex flex-1 flex-col gap-2.5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <span>{news.kategori[0]?.nama_kategori || "Berita"}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {tingkatLabel(tingkatOf(news))}
              </span>
            </div>
            <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight text-foreground transition-colors duration-200 group-hover:text-primary">
              {news.judul}
            </h3>
            {news.ringkasan ? (
              <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {news.ringkasan}
              </p>
            ) : null}
            <div className="mt-auto border-t border-border/40 pt-3.5">
              <MetaRow news={news} />
            </div>
          </div>
        </article>
      </Link>
    </motion.div>
  );
}

function MetaRow({ news }: { news: NewsItem }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      <span>{formatNewsDate(news.published_at || news.insert_at)}</span>
      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
        <Eye className="size-3.5" aria-hidden="true" />
        {formatViewers(news.jumlah_dibaca)}
      </span>
      {news.durasi_baca ? (
        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
          <Clock className="size-3.5" aria-hidden="true" />
          {news.durasi_baca} mnt
        </span>
      ) : null}
      <span className="inline-flex min-w-0 items-center gap-1 truncate">
        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">
          {news.cabang?.namaCabang || tingkatLabel(tingkatOf(news))}
        </span>
      </span>
    </div>
  );
}
