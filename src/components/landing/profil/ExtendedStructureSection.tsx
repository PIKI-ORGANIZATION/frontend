"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { usePublicStruktur } from "@/features/pengurus/hooks/usePengurus";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ExtendedStructureSection() {
  const { items, isLoaded } = usePublicStruktur();
  const [activeTab, setActiveTab] = useState<"BIDANG" | "PENASEHAT">("BIDANG");

  const dewanBidang = useMemo(() => {
    if (!isLoaded) return [];
    return items
      .filter((i) => i.kategori === "BIDANG" && i.status === "PUBLISHED")
      .sort((a, b) => a.urutan - b.urutan);
  }, [items, isLoaded]);

  const dewanPenasehat = useMemo(() => {
    if (!isLoaded) return [];
    return items
      .filter((i) => i.kategori === "PENASEHAT" && i.status === "PUBLISHED")
      .sort((a, b) => a.urutan - b.urutan);
  }, [items, isLoaded]);

  const activeList = activeTab === "BIDANG" ? dewanBidang : dewanPenasehat;

  return (
    <section className="relative w-full border-y border-border/40 bg-dashboard-surface py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Heading */}
        <div className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary md:text-sm">
            Struktur Fungsional
          </p>
          <h2 className="mb-4 text-2xl font-bold tracking-tight md:text-4xl lg:text-5xl">
            Jajaran Pengurus &amp; Dewan Pakar
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
            Menghimpun potensi cendekiawan lintas disiplin ilmu untuk
            merealisasikan program kerja strategis dan pertimbangan kebangsaan.
          </p>

          {/* Floating Pill Tab Selector (tanpa ikon) */}
          <div
            role="tablist"
            aria-label="Kategori jajaran pengurus"
            className="no-scrollbar mt-8 inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-black/[0.04] bg-card p-1.5 dark:border-transparent"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "BIDANG"}
              onClick={() => setActiveTab("BIDANG")}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors duration-150",
                activeTab === "BIDANG"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Dewan Pengurus &amp; Bidang</span>
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular-nums",
                  activeTab === "BIDANG"
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-dashboard-surface text-muted-foreground",
                )}
              >
                {dewanBidang.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "PENASEHAT"}
              onClick={() => setActiveTab("PENASEHAT")}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors duration-150",
                activeTab === "PENASEHAT"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Dewan Penasehat &amp; Pakar</span>
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular-nums",
                  activeTab === "PENASEHAT"
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-dashboard-surface text-muted-foreground",
                )}
              >
                {dewanPenasehat.length}
              </span>
            </button>
          </div>
        </div>

        {/* Grid Cards */}
        {!isLoaded ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <Skeleton key={idx} className="aspect-[3/4] w-full rounded-2xl" />
            ))}
          </div>
        ) : activeList.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-black/[0.04] bg-card px-6 py-10 text-center text-sm text-muted-foreground dark:border-transparent">
            Belum ada data pengurus yang dipublikasikan pada kategori ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {activeList.map((person) => {
              const isDataOrBlob =
                person.foto?.startsWith("data:") ||
                person.foto?.startsWith("blob:");

              return (
                <article
                  key={person.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.04] bg-card transition-colors duration-200 hover:border-primary/35 dark:border-transparent"
                >
                  {/* Photo */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                    {person.foto ? (
                      <Image
                        src={person.foto}
                        alt={person.nama}
                        fill
                        unoptimized={isDataOrBlob}
                        className="object-cover grayscale transition-all duration-500 group-hover:scale-105 group-hover:grayscale-0"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                    <div className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                      {person.jabatan}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex flex-1 flex-col gap-1.5 p-5">
                    <h3 className="line-clamp-2 text-base font-bold text-foreground transition-colors group-hover:text-primary">
                      {person.nama}
                    </h3>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary/85">
                      {person.jabatan}
                    </p>
                    {person.bidang ? (
                      <p className="text-xs font-medium text-muted-foreground">
                        {person.bidang}
                      </p>
                    ) : null}
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {person.deskripsi}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
