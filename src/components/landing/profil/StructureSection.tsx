"use client";

import { useMemo } from "react";
import {
  CalendlyCarousel,
  type CarouselItem,
} from "@/components/ui/connected-carousel";
import { BlurRevealText, ScrollReveal } from "@/components/ui/blur-reveal-text";
import { usePublicStruktur } from "@/features/pengurus/hooks/usePengurus";
import { Skeleton } from "@/components/ui/skeleton";

export function StructureSection({
  cabangUuid = "pusat",
}: {
  cabangUuid?: string;
} = {}) {
  const { items, isLoaded } = usePublicStruktur({ cabangUuid });

  // Hanya tampilkan Pimpinan Inti resmi yang berstatus PUBLISHED (tanpa fallback dummy)
  const pimpinanInti = useMemo(() => {
    if (!isLoaded) return [];
    return items
      .filter((i) => i.kategori === "INTI" && i.status === "PUBLISHED")
      .sort((a, b) => a.urutan - b.urutan);
  }, [items, isLoaded]);

  const carouselItems = useMemo<CarouselItem[]>(
    () =>
      pimpinanInti.map((person) => {
        const photo = person.foto || "/footage/image1.webp";
        const roleLabel =
          person.bidang ||
          (person.periode && person.periode !== "-"
            ? `Dewan Pimpinan Pusat · ${person.periode}`
            : "Dewan Pimpinan Pusat");

        return {
          id: person.id,
          stat: person.jabatan,
          quote: person.deskripsi,
          author: person.nama,
          role: roleLabel,
          defaultImage: photo,
          selectedImage: photo,
          alt: `${person.nama} — ${person.jabatan}`,
        };
      }),
    [pimpinanInti],
  );

  return (
    <section className="relative w-full py-16 md:py-28 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
          <ScrollReveal y={14}>
            <p className="text-xs md:text-sm font-semibold tracking-widest uppercase text-primary mb-3 md:mb-4">
              Kepengurusan
            </p>
          </ScrollReveal>
          <BlurRevealText
            as="h2"
            text="Dewan Pimpinan Pusat"
            className="text-3xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4 md:mb-6"
          />
          <ScrollReveal delay={0.14} y={14}>
            <p className="text-base md:text-lg text-muted-foreground">
              Pengurus inti DPP PIKI yang mengoordinasikan program kerja dan
              layanan keanggotaan di tingkat pusat.
            </p>
          </ScrollReveal>
        </div>

        <ScrollReveal delay={0.12} y={24}>
          {!isLoaded ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <Skeleton key={idx} className="h-80 w-full rounded-2xl" />
              ))}
            </div>
          ) : carouselItems.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-black/[0.04] bg-card px-6 py-10 text-center text-sm text-muted-foreground dark:border-transparent">
              Data pimpinan inti untuk periode aktif sedang diperbarui.
            </div>
          ) : (
            <CalendlyCarousel
              items={carouselItems}
              aria-label="Pimpinan Inti Dewan Pimpinan Pusat"
            />
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}
