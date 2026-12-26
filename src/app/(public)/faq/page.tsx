"use client";

import React, { useMemo, useState } from "react";
import { HelpCircle, RotateCcw } from "lucide-react";
import {
  dashboardGhostButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import FaqAccordion, {
  FaqItem,
} from "@/components/ui/cue-split-panel-image-synced-faq-features";
import { PageHeader } from "@/components/ui/page-header";
import { ScrollReveal } from "@/components/ui/blur-reveal-text";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicFaq } from "@/features/faq/hooks/useFaq";
import { FAQ_KATEGORI_OPTIONS, FaqKategori } from "@/features/faq/types";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

export default function PublicFaqPage() {
  const [search, setSearch] = useState("");
  const [selectedKategori, setSelectedKategori] = useState<FaqKategori | "ALL">(
    "ALL",
  );
  const debouncedSearch = useDebounce(search, 350);

  const kategoriItems = useMemo(() => {
    const map: Record<string, string> = { ALL: "Semua Kategori" };
    for (const opt of FAQ_KATEGORI_OPTIONS) {
      map[opt.value] = opt.label;
    }
    return map;
  }, []);

  const { items, isLoading } = usePublicFaq({
    kategori: selectedKategori,
    search: debouncedSearch,
    pageSize: 100,
  });

  const accordionItems: FaqItem[] = useMemo(
    () =>
      items.map((faq) => ({
        id: faq.uuid,
        question: faq.pertanyaan,
        answer: faq.jawaban,
      })),
    [items],
  );

  const hasActiveFilters = Boolean(search.trim() || selectedKategori !== "ALL");

  const handleReset = () => {
    setSearch("");
    setSelectedKategori("ALL");
  };

  return (
    <main className="min-h-screen bg-background">
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          eyebrow="Pusat Bantuan"
          title="Pertanyaan Umum (FAQ)"
          description="Informasi seputar pendaftaran anggota, KTA Digital, struktur organisasi, dan program kerja PIKI."
        />

        {/* Toolbar: Search di Kiri, Dropdown Kategori di Kanan */}
        <ScrollReveal delay={0.08} y={16}>
        <div className="mb-8 rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <SearchInput
                placeholder="Cari pertanyaan atau topik bantuan…"
                aria-label="Cari pertanyaan FAQ"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClear={() => setSearch("")}
              />
            </div>

            <div className="w-full sm:w-56">
              <Select
                value={selectedKategori}
                items={kategoriItems}
                onValueChange={(v) => {
                  if (v) setSelectedKategori(v as FaqKategori | "ALL");
                }}
              >
                <SelectTrigger
                  className={cn(dashboardSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="Semua Kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Kategori</SelectItem>
                  {FAQ_KATEGORI_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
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
        </ScrollReveal>

        {isLoading ? (
          <div className="space-y-4 rounded-2xl border border-black/[0.04] bg-card p-6 sm:p-8 dark:border-transparent">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 border-b border-border/40 py-4 first:pt-0 last:border-b-0 last:pb-0"
              >
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="size-4 shrink-0 rounded-full" />
              </div>
            ))}
          </div>
        ) : accordionItems.length === 0 ? (
          <div className="rounded-2xl border border-black/[0.04] bg-card px-6 py-16 text-center dark:border-transparent">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
              <HelpCircle className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              Tidak ada pertanyaan ditemukan
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              Coba ubah kata kunci pencarian atau pilih kategori pertanyaan
              lainnya.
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
          <ScrollReveal delay={0.12} y={20}>
            <div className="rounded-2xl border border-black/[0.04] bg-card px-6 py-2 sm:px-8 sm:py-4 dark:border-transparent">
              <FaqAccordion eyebrow="" items={accordionItems} defaultOpen={0} />
            </div>
          </ScrollReveal>
        )}
      </section>
    </main>
  );
}
