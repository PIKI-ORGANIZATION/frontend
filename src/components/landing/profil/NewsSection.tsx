"use client";

import Link from "next/link";
import { ArrowRight, Calendar, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { usePublicNews } from "@/hooks/api/useNews";
import { NewsCover } from "@/components/news/NewsCover";
import { BlurRevealText } from "@/components/ui/blur-reveal-text";
import {
  formatNewsDate,
  formatViewers,
  NewsItem,
  tingkatLabel,
  tingkatOf,
} from "@/lib/news";

export function NewsSection() {
  const contentRef = useRef<HTMLElement>(null);
  const { data, isLoading } = usePublicNews({ pageSize: 5, currentPage: 1 });
  const articles = data?.items ?? [];
  const highlight = articles[0];
  const latest = articles.slice(1);

  useEffect(() => {
    if (!contentRef.current || articles.length === 0) return;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        ".news-reveal",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.78,
          ease: "power3.out",
          force3D: true,
          scrollTrigger: {
            trigger: contentRef.current,
            start: "top 82%",
            once: true,
            invalidateOnRefresh: true,
          },
        },
      );
    });

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, [articles.length]);

  return (
    <section
      ref={contentRef}
      aria-labelledby="news-section-heading"
      className="relative z-10 w-full rounded-t-[2.5rem] bg-background pb-16 pt-14 md:rounded-t-[4rem] md:pb-28 md:pt-20"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-6 lg:px-12">
        <div className="mb-8 flex w-full items-end justify-between md:mb-12">
          <BlurRevealText
            as="h2"
            id="news-section-heading"
            text="Artikel Pilihan"
            className="text-2xl font-bold tracking-tight md:text-3xl"
          />
          <Link href="/berita">
            <Button
              variant="ghost"
              className="group hidden cursor-pointer items-center gap-2 md:flex"
            >
              Lihat Semua Berita
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>

        {isLoading && (
          <div className="grid w-full gap-8 lg:grid-cols-12">
            <div className="aspect-[4/3] animate-pulse rounded-3xl bg-muted lg:col-span-7" />
            <div className="flex flex-col gap-4 lg:col-span-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-2xl bg-muted"
                />
              ))}
            </div>
          </div>
        )}

        {!isLoading && !highlight && (
          <p className="w-full rounded-3xl bg-card py-16 text-center text-muted-foreground">
            Berita yang telah diterbitkan akan tampil di sini.
          </p>
        )}

        {highlight && (
          <div className="grid w-full items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <HighlightCard news={highlight} />
            <div className="news-reveal lg:col-span-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                Terbaru
              </p>
              <div className="flex flex-col">
                {latest.map((news) => (
                  <LatestRow key={news.uuid} news={news} />
                ))}
              </div>
            </div>
          </div>
        )}

        <Link href="/berita" className="mt-10 block w-full md:hidden">
          <Button
            variant="outline"
            className="flex w-full cursor-pointer items-center justify-center gap-2"
          >
            Lihat Semua Berita
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </section>
  );
}

function HighlightCard({ news }: { news: NewsItem }) {
  return (
    <Link
      href={`/berita/${news.slug}`}
      className="news-reveal group lg:col-span-7"
    >
      <article className="flex flex-col gap-5">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
          <NewsCover
            src={news.url_thumbnail_img}
            alt={news.judul}
            priority
            className="transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-sm">
              Berita Utama
            </span>
            <span className="rounded-full bg-background/95 px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur-md">
              {news.kategori[0]?.nama_kategori || tingkatLabel(tingkatOf(news))}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Meta news={news} />
          <h3 className="text-2xl font-bold leading-snug tracking-tight transition-colors duration-300 group-hover:text-primary md:text-4xl">
            {news.judul}
          </h3>
          {news.ringkasan && (
            <p className="line-clamp-3 text-base font-light leading-relaxed text-muted-foreground">
              {news.ringkasan}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}

function LatestRow({ news }: { news: NewsItem }) {
  return (
    <Link
      href={`/berita/${news.slug}`}
      className="group flex gap-4 border-b border-border/70 py-4 transition-colors first:pt-0"
    >
      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl bg-muted">
        <NewsCover
          src={news.url_thumbnail_img}
          alt={news.judul}
          className="transition-transform duration-700 ease-out group-hover:scale-110"
        />
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
          {news.kategori[0]?.nama_kategori || tingkatLabel(tingkatOf(news))}
        </span>
        <h4 className="line-clamp-2 text-sm font-semibold leading-snug transition-colors duration-300 group-hover:text-primary md:text-base">
          {news.judul}
        </h4>
        <Meta news={news} />
      </div>
    </Link>
  );
}

function Meta({ news }: { news: NewsItem }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <Calendar className="h-3.5 w-3.5" />
        <time>{formatNewsDate(news.published_at || news.insert_at)}</time>
      </span>
      <span className="inline-flex items-center gap-1">
        <Eye className="h-3.5 w-3.5" />
        {formatViewers(news.jumlah_dibaca)}
      </span>
    </div>
  );
}
