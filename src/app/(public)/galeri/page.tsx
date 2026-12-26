"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, RotateCcw, Search, X } from "lucide-react";
import { toast } from "sonner";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { ScrollReveal } from "@/components/ui/blur-reveal-text";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicGaleri } from "@/features/galeri/hooks/useGaleri";
import { getSafeImageSrc } from "@/features/galeri/types";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

import { GaleriCategoryFilter } from "./components/GaleriCategoryFilter";
import { GaleriLightboxModal } from "./components/GaleriLightboxModal";
import { GaleriMediaCard } from "./components/GaleriMediaCard";
import { GaleriSpotlight } from "./components/GaleriSpotlight";
import {
  CATEGORIES,
  MEDIA_FILTERS,
  SPOTLIGHT_HERO_IMAGES,
} from "./data/galeriData";
import type { MediaItem, MediaType } from "./types";

// Fallback default spotlight video resmi PIKI (apabila belum ada data yang diisi dari CMS)
const DEFAULT_SPOTLIGHT_FALLBACK: MediaItem = {
  id: "spotlight-piki-default",
  title:
    "Kongres Nasional DPP PIKI 2024: Membangun Bangsa Berintegritas & Cendekia",
  deskripsi:
    "Rekaman paripurna pembukaan Kongres Nasional DPP PIKI yang dihadiri perwakilan DPD dari 34 provinsi, merumuskan arah gerak kebangsaan dan kontribusi cendekiawan Kristen dalam menyongsong Indonesia Emas.",
  type: "VIDEO",
  url: "https://www.youtube.com/watch?v=7D_DOAttHLs&t=1515s",
  thumbnailUrl: "https://img.youtube.com/vi/7D_DOAttHLs/hqdefault.jpg",
  kategoriKegiatan: "Kongres & Pelantikan",
  tanggal: "2024-10-15",
  lokasi: "Grand Sahid Jaya, Jakarta",
  duration: "25:15",
  youtubeVideoId: "7D_DOAttHLs",
  featured: true,
};

export default function GaleriPage() {
  const { items: allItems, isLoading } = usePublicGaleri({ pageSize: 100 });

  const [selectedMediaType, setSelectedMediaType] = useState<MediaType>("ALL");
  const [selectedCategory, setSelectedCategory] =
    useState<string>("Semua Kegiatan");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Only show PUBLISHED items on public page
  const publishedItems = useMemo(
    () => allItems.filter((i) => i.status === "PUBLISHED"),
    [allItems],
  );

  // Dynamic activity categories derived from published items + base categories
  const dynamicCategories = useMemo(() => {
    const set = new Set<string>();
    set.add("Semua Kegiatan");
    CATEGORIES.forEach((c) => {
      if (c !== "Semua Kegiatan") set.add(c);
    });
    publishedItems.forEach((item) => {
      if (item.kategoriKegiatan && item.kategoriKegiatan.trim()) {
        set.add(item.kategoriKegiatan.trim());
      }
    });
    return Array.from(set);
  }, [publishedItems]);

  // Count per media type for pill tab kbd counters
  const countByType = useMemo(() => {
    const counts: Record<MediaType, number> = {
      ALL: publishedItems.length,
      PHOTO: 0,
      VIDEO: 0,
      INSTAGRAM: 0,
    };
    for (const item of publishedItems) {
      counts[item.type] = (counts[item.type] ?? 0) + 1;
    }
    return counts;
  }, [publishedItems]);

  // Filtered media items based on media type, activity category, & search query
  const filteredItems = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return publishedItems.filter((item) => {
      if (selectedMediaType !== "ALL" && item.type !== selectedMediaType) {
        return false;
      }
      if (
        selectedCategory !== "Semua Kegiatan" &&
        item.kategoriKegiatan !== selectedCategory
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          item.title,
          item.deskripsi,
          item.lokasi,
          item.kategoriKegiatan,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [publishedItems, selectedMediaType, selectedCategory, debouncedSearch]);

  const hasActiveFilters = Boolean(
    selectedMediaType !== "ALL" ||
    selectedCategory !== "Semua Kegiatan" ||
    search.trim(),
  );

  const handleResetFilters = () => {
    setSelectedMediaType("ALL");
    setSelectedCategory("Semua Kegiatan");
    setSearch("");
  };

  const spotlightItem = useMemo(() => {
    const featuredVideo = publishedItems.find(
      (item) => item.type === "VIDEO" && item.featured,
    );
    return featuredVideo || DEFAULT_SPOTLIGHT_FALLBACK;
  }, [publishedItems]);

  const spotlightHeroImages = useMemo(() => {
    if (publishedItems.length === 0) return SPOTLIGHT_HERO_IMAGES;
    return publishedItems.slice(0, 10).map((i) => ({
      src: getSafeImageSrc(i.thumbnailUrl),
      alt: i.title,
    }));
  }, [publishedItems]);

  const currentLightboxIndex = lightboxItem
    ? filteredItems.findIndex((i) => i.id === lightboxItem.id)
    : -1;

  const handleNextLightbox = () => {
    if (currentLightboxIndex === -1 || filteredItems.length <= 1) return;
    const nextIndex = (currentLightboxIndex + 1) % filteredItems.length;
    setLightboxItem(filteredItems[nextIndex]);
  };

  const handlePrevLightbox = () => {
    if (currentLightboxIndex === -1 || filteredItems.length <= 1) return;
    const prevIndex =
      (currentLightboxIndex - 1 + filteredItems.length) % filteredItems.length;
    setLightboxItem(filteredItems[prevIndex]);
  };

  const handleShare = (_item: MediaItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setHasCopied(true);
      toast.success("Tautan galeri berhasil disalin!");
      setTimeout(() => setHasCopied(false), 2000);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-background selection:bg-primary">
      {/* 1. Page Header Section */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-4 pt-32 md:px-10 md:pb-8 md:pt-40">
        <PageHeader
          align="center"
          eyebrow="Arsip Dokumentasi"
          title="Galeri & Dokumentasi"
          description="Arsip foto dan video kegiatan kongres, diskusi publik, serta pelantikan pengurus PIKI di berbagai daerah."
        />
      </section>

      {/* 2. Spotlight Highlight Banner */}
      {spotlightItem ? (
        <section className="mb-4 w-full px-0 sm:px-4 md:px-8">
          <ScrollReveal delay={0.1} y={24} className="mx-auto w-full max-w-[1650px]">
            <GaleriSpotlight
              item={spotlightItem}
              images={spotlightHeroImages}
              onSelect={setLightboxItem}
              onShare={handleShare}
              hasCopied={hasCopied}
            />
          </ScrollReveal>
        </section>
      ) : null}

      {/* 3. Main Content & Gallery Grid Section */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 md:px-10 md:pb-32">
        {/* Floating Pill Tabs (Tanpa Ikon) + Unified Toolbar (Search Kiri, Dropdown Kanan) */}
        <div className="mb-8 space-y-4">
          <div
            role="tablist"
            aria-label="Filter tipe media"
            className="no-scrollbar inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-black/[0.04] bg-card p-1.5 dark:border-transparent"
          >
            {MEDIA_FILTERS.map((filter) => {
              const isSelected = selectedMediaType === filter.value;
              const count = countByType[filter.value] ?? 0;
              return (
                <button
                  key={filter.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedMediaType(filter.value)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors duration-150 whitespace-nowrap",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{filter.label}</span>
                  <span
                    className={cn(
                      "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors",
                      isSelected
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-dashboard-surface text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari judul dokumentasi, lokasi, atau deskripsi…"
                  aria-label="Cari dokumentasi galeri"
                  className={cn(dashboardInputClass, "pl-9.5 pr-9")}
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="w-full sm:w-64">
                <GaleriCategoryFilter
                  categories={dynamicCategories}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                />
              </div>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleResetFilters}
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

        {/* 4. Multimedia Grid */}
        <div className="min-h-[40vh]">
          {isLoading ? (
            <div
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              aria-label="Memuat galeri..."
              role="status"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-col overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent"
                >
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="flex-1 space-y-3 p-5">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3.5 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-black/[0.04] bg-card px-6 py-20 text-center dark:border-transparent">
              <div className="flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
                <Camera className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                Tidak ada dokumentasi ditemukan
              </h2>
              <p className="max-w-sm text-xs text-muted-foreground sm:text-sm">
                Belum ada konten media untuk kombinasi filter format, kategori
                kegiatan, atau kata kunci yang dipilih.
              </p>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleResetFilters}
                  className={cn(dashboardGhostButtonClass, "mt-2 gap-1.5")}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>Reset Filter</span>
                </Button>
              ) : null}
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              role="list"
              aria-label="Daftar Galeri Media"
            >
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(index * 0.03, 0.25),
                    }}
                    role="listitem"
                    className="h-full"
                  >
                    <GaleriMediaCard item={item} onSelect={setLightboxItem} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>

      {/* 5. Immersive Fullscreen Lightbox Modal */}
      <GaleriLightboxModal
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
        onShare={handleShare}
        hasCopied={hasCopied}
        onNext={filteredItems.length > 1 ? handleNextLightbox : undefined}
        onPrev={filteredItems.length > 1 ? handlePrevLightbox : undefined}
        totalItems={filteredItems.length}
        currentIndex={
          currentLightboxIndex >= 0 ? currentLightboxIndex : undefined
        }
      />
    </main>
  );
}
