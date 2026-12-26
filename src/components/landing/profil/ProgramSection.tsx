"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { stripHtmlPreview } from "@/app/dashboard/bidang-profesi/components/bidang-profesi.constants";
import { getSafeImageSrc } from "@/features/galeri/types";
import { usePublicProgramKerjaList } from "@/hooks/api/useProgramKerja";
import { BlurRevealText, ScrollReveal } from "@/components/ui/blur-reveal-text";

interface DisplayProgramItem {
  id: string;
  title: string;
  category: string;
  desc: string;
  image: string;
  href: string;
}

const FALLBACK_PROGRAMS: DisplayProgramItem[] = [
  {
    id: "fallback-1",
    title: "Satu Data PIKI",
    category: "Transformasi Digital",
    desc: "Membangun sistem informasi dan database keanggotaan terintegrasi secara nasional untuk memudahkan konsolidasi organisasi secara real-time.",
    image: "/footage/image1.webp",
    href: "/satu-data",
  },
  {
    id: "fallback-2",
    title: "Kajian Kebijakan",
    category: "Advokasi & Riset",
    desc: "Melakukan penelitian ilmiah dan memberikan rekomendasi strategis terhadap berbagai isu kebangsaan, hukum, dan Hak Asasi Manusia.",
    image: "/footage/image2.jpeg",
    href: "/program-kerja",
  },
  {
    id: "fallback-3",
    title: "Kaderisasi Pemimpin",
    category: "Pendidikan",
    desc: "Program pelatihan kepemimpinan khusus bagi pemuda dan profesional Kristen untuk mempersiapkan generasi pemimpin masa depan.",
    image: "/footage/image3.jpg",
    href: "/program-kerja",
  },
  {
    id: "fallback-4",
    title: "Ekonomi Kerakyatan",
    category: "Pemberdayaan",
    desc: "Mendorong semangat kewirausahaan serta mendampingi UMKM yang dikelola oleh anggota masyarakat di berbagai daerah.",
    image: "/footage/image1.webp",
    href: "/program-kerja",
  },
];

const FALLBACK_IMAGES = [
  "/footage/image1.webp",
  "/footage/image2.jpeg",
  "/footage/image3.jpg",
  "/footage/image1.webp",
];

export function ProgramSection() {
  const containerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const query = usePublicProgramKerjaList({
    cabangUuid: "pusat",
    pageSize: 4,
  });

  const programs = useMemo<DisplayProgramItem[]>(() => {
    const liveItems = query.data?.items ?? [];
    if (liveItems.length === 0) return FALLBACK_PROGRAMS;

    return liveItems.map((item, idx) => {
      const safeThumb = item.thumbnail
        ? getSafeImageSrc(item.thumbnail, "")
        : "";
      return {
        id: item.uuid,
        title: item.namaProgram,
        category:
          item.bidangRef?.namaBidang || item.bidang || `Program ${item.tahun}`,
        desc:
          stripHtmlPreview(item.deskripsi, 170) ||
          `Program kerja resmi PIKI tahun ${item.tahun} dengan progres pelaksanaan ${item.progres}%.`,
        image: safeThumb || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length],
        href: item.slug ? `/program-kerja/${item.slug}` : "/program-kerja",
      };
    });
  }, [query.data?.items]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = containerRef.current;
    const inner = innerRef.current;
    if (!section || !inner) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        ".program-row",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.75,
          ease: "power3.out",
          force3D: true,
          scrollTrigger: {
            trigger: section,
            start: "top 75%",
            once: true,
            invalidateOnRefresh: true,
          },
        },
      );
    });

    // Desktop: saat bagian bawah Program Kerja mencapai bawah viewport, pin
    // perlahan agar section Berita di bawahnya naik menimpa secara parallax.
    mm.add(
      "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      () => {
        ScrollTrigger.create({
          trigger: section,
          start: "bottom bottom",
          end: () => `+=${Math.round(window.innerHeight * 0.85)}`,
          pin: true,
          pinSpacing: false,
          invalidateOnRefresh: true,
        });

        gsap.to(inner, {
          opacity: 0.45,
          scale: 0.965,
          ease: "none",
          force3D: true,
          scrollTrigger: {
            trigger: section,
            start: "bottom bottom",
            end: () => `+=${Math.round(window.innerHeight * 0.85)}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      },
    );

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, [programs.length]);

  return (
    <section
      ref={containerRef}
      className="relative z-0 w-full py-16 md:py-32 bg-card"
    >
      <div
        ref={innerRef}
        className="max-w-7xl mx-auto px-6 lg:px-12 will-change-transform"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-8 mb-12 md:mb-20">
          <div className="max-w-2xl">
            <ScrollReveal y={14}>
              <p className="text-xs md:text-sm font-semibold tracking-widest uppercase text-primary mb-3 md:mb-4">
                Program Kerja
              </p>
            </ScrollReveal>
            <BlurRevealText
              as="h2"
              text="Program Kerja Utama"
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight"
            />
          </div>
          <ScrollReveal
            delay={0.14}
            y={14}
            className="flex flex-col items-start gap-4 md:items-end"
          >
            <p className="text-base md:text-lg text-muted-foreground max-w-md font-light leading-relaxed md:text-right">
              Program kerja prioritas yang dijalankan pengurus pusat bersama
              DPD dan DPC di berbagai daerah.
            </p>
            <Link
              href="/program-kerja"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition-opacity hover:opacity-80"
            >
              <span>Lihat Semua Program Kerja</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </ScrollReveal>
        </div>

        <div className="flex flex-col border-t border-border/50">
          {programs.map((program, i) => (
            <Link
              key={program.id}
              href={program.href}
              className="program-row group relative border-b border-border/50 py-8 md:py-14 flex flex-col md:flex-row md:items-center justify-between gap-6 md:gap-8 cursor-pointer"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Background Hover Effect */}
              <div className="absolute inset-0 bg-muted/30 scale-y-0 origin-bottom group-hover:scale-y-100 transition-transform duration-500 ease-out -z-10" />

              <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-12 md:w-1/2 z-10">
                <span className="text-2xl font-mono text-muted-foreground font-light hidden md:block">
                  0{i + 1}
                </span>
                <div>
                  <h3 className="text-2xl md:text-4xl font-bold mb-2 md:mb-3 group-hover:text-primary transition-colors">
                    {program.title}
                  </h3>
                  <span className="inline-block text-[10px] md:text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full uppercase tracking-wider mt-1 md:mt-0">
                    {program.category}
                  </span>
                </div>
              </div>

              <div className="md:w-1/3 z-10">
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-light">
                  {program.desc}
                </p>
              </div>

              <div className="hidden md:flex items-center justify-center w-16 h-16 rounded-full border border-border group-hover:border-primary group-hover:bg-primary transition-colors duration-500 z-10 shrink-0">
                <ArrowUpRight className="w-6 h-6 text-foreground group-hover:text-primary-foreground transition-colors" />
              </div>

              {/* Floating Image powered by Framer Motion (Desktop Only) */}
              <AnimatePresence>
                {hoveredIndex === i && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, rotate: -5 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.8, rotate: 5 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="hidden lg:block absolute left-[55%] top-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[220px] rounded-2xl overflow-hidden shadow-2xl z-20 pointer-events-none"
                  >
                    <Image
                      src={program.image}
                      alt={program.title}
                      fill
                      unoptimized={program.image.startsWith("http")}
                      className="object-cover"
                      sizes="350px"
                    />
                    <div className="absolute inset-0 bg-black/10" />
                  </motion.div>
                )}
              </AnimatePresence>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
