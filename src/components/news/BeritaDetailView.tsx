"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, Eye, FileText, MapPin } from "lucide-react";
import { NewsCover } from "@/components/news/NewsCover";
import { BlurRevealText } from "@/components/ui/blur-reveal-text";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicNews, usePublicNewsBySlug } from "@/hooks/api/useNews";
import {
  formatNewsDate,
  formatViewers,
  sanitizeNewsHtml,
  tingkatLabel,
  tingkatOf,
} from "@/lib/news";

const ease = [0.22, 1, 0.36, 1] as const;

export function BeritaDetailView({ slug }: { slug: string }) {
  const detail = usePublicNewsBySlug(slug);
  const popular = usePublicNews({ sort: "populer", pageSize: 5 });
  const news = detail.data;

  if (detail.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 pb-24 pt-32 md:px-10 md:pt-40">
        <div className="mx-auto max-w-7xl space-y-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        </div>
      </main>
    );
  }

  if (detail.isError || !news || news.statusNewsUtama !== "PUBLISHED") {
    return (
      <main className="min-h-screen bg-background px-5 pb-24 pt-36 md:px-10">
        <div className="mx-auto max-w-xl rounded-2xl border border-black/[0.04] bg-card p-10 text-center dark:border-transparent">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
            <FileText className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Berita tidak tersedia
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            Tulisan ini belum diterbitkan atau tautannya sudah berubah.
          </p>
          <Link
            href="/berita"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Daftar Berita</span>
          </Link>
        </div>
      </main>
    );
  }

  const category = news.kategori[0]?.nama_kategori || "Berita";
  const relatedPopular = (popular.data?.items ?? []).filter(
    (item) => item.slug !== news.slug,
  );

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto w-full max-w-7xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <Link
            href="/berita"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Semua Berita</span>
          </Link>
        </motion.div>

        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease }}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-primary px-3 py-1 uppercase tracking-wider text-primary-foreground">
                  {category}
                </span>
                <span className="rounded-full bg-primary/10 px-3 py-1 uppercase tracking-wider text-primary">
                  {tingkatLabel(tingkatOf(news))}
                </span>
                {news.kategori.slice(1).map((item) => (
                  <span
                    key={item.uuid}
                    className="rounded-full bg-dashboard-surface px-3 py-1 font-medium text-muted-foreground"
                  >
                    {item.nama_kategori}
                  </span>
                ))}
              </div>

              <BlurRevealText
                as="h1"
                trigger="mount"
                text={news.judul}
                delay={0.05}
                className="mt-5 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl"
              />

              {news.ringkasan ? (
                <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted-foreground">
                  {news.ringkasan}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-border/50 py-4 text-sm text-muted-foreground">
                <span>
                  {formatNewsDate(news.published_at || news.insert_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="size-4" aria-hidden="true" />
                  <span>
                    <span className="font-mono tabular-nums">
                      {formatViewers(news.jumlah_dibaca)}
                    </span>{" "}
                    pembaca
                  </span>
                </span>
                {news.durasi_baca ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4" aria-hidden="true" />
                    <span>
                      <span className="font-mono tabular-nums">
                        {news.durasi_baca}
                      </span>{" "}
                      menit baca
                    </span>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden="true" />
                  <span>{news.cabang?.namaCabang || "DPP Pusat"}</span>
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.1, ease }}
              className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-black/[0.04] bg-muted dark:border-transparent"
            >
              <NewsCover
                src={news.url_thumbnail_img}
                alt={news.judul}
                priority
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.16, ease }}
              className="news-body mt-10 max-w-3xl text-[17px] leading-8 text-foreground"
              dangerouslySetInnerHTML={{
                __html: sanitizeNewsHtml(news.konten || ""),
              }}
            />

            {news.tags.length > 0 ? (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-border/40 pt-6">
                {news.tags.map((tag) => (
                  <span
                    key={tag.uuid}
                    className="rounded-full bg-dashboard-surface px-3.5 py-1.5 text-xs font-medium text-muted-foreground"
                  >
                    #{tag.nama_tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-2xl border border-black/[0.04] bg-card p-6 sm:p-7 dark:border-transparent">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                Paling Banyak Dibaca
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                Berita Terpopuler
              </h2>

              <ol className="mt-5 flex flex-col divide-y divide-border/40">
                {popular.isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <li key={i} className="space-y-2 py-4 first:pt-0 last:pb-0">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-4 w-full" />
                    </li>
                  ))
                ) : relatedPopular.length === 0 ? (
                  <li className="py-4 text-sm text-muted-foreground">
                    Belum ada artikel populer lainnya.
                  </li>
                ) : (
                  relatedPopular.map((item, index) => (
                    <li
                      key={item.uuid}
                      className="py-4 first:pt-0 last:pb-0"
                    >
                      <Link
                        href={`/berita/${item.slug}`}
                        className="group grid grid-cols-[auto_1fr] gap-3.5"
                      >
                        <span className="font-mono text-xl font-semibold tabular-nums text-primary/70 transition-colors duration-200 group-hover:text-primary">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11.5px] font-medium text-muted-foreground">
                            {tingkatLabel(tingkatOf(item))} ·{" "}
                            <span className="font-mono tabular-nums">
                              {formatViewers(item.jumlah_dibaca)}
                            </span>{" "}
                            pembaca
                          </span>
                          <span className="mt-1 line-clamp-2 block text-[14px] font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-primary">
                            {item.judul}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))
                )}
              </ol>
            </div>
          </aside>
        </div>
      </article>
    </main>
  );
}
