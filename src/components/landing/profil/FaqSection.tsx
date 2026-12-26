"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { dashboardGhostButtonClass } from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { BlurRevealText, ScrollReveal } from "@/components/ui/blur-reveal-text";
import FaqAccordion, {
  FaqItem,
} from "@/components/ui/cue-split-panel-image-synced-faq-features";
import { usePublicFaq } from "@/features/faq/hooks/useFaq";
import { cn } from "@/lib/utils";

const FALLBACK_FAQS: FaqItem[] = [
  {
    id: "fallback-1",
    question: "Bagaimana cara mendaftar menjadi anggota resmi PIKI?",
    answer:
      "Anda dapat menekan tombol Daftar KTA di halaman utama, mengisi formulir biodata, memilih wilayah DPD/DPC sesuai domisili, serta mengunggah berkas KTP dan bukti pembayaran iuran.",
  },
  {
    id: "fallback-2",
    question: "Berapa lama proses verifikasi hingga KTA Digital aktif?",
    answer:
      "Pengurus DPC/DPD atau DPP akan memverifikasi berkas Anda. Begitu disetujui, nomor KTA Digital dan akun Portal Anggota langsung aktif dan dikirimkan melalui email.",
  },
  {
    id: "fallback-3",
    question: "Bagaimana cara mengakses dan mengunduh KTA Digital?",
    answer:
      "Masuk melalui menu Login Portal Anggota dengan username/email serta kata sandi yang dikirim ke email Anda, lalu buka kartu KTA Digital yang dilengkapi QR Code verifikasi.",
  },
  {
    id: "fallback-4",
    question:
      "Apakah anggota dapat memperbarui profil atau pindah domisili cabang?",
    answer:
      "Ya, Anda dapat memperbarui biodata melalui Portal Anggota pada menu Pengaturan Profil atau berkoordinasi dengan pengurus cabang setempat.",
  },
];

export function FaqSection() {
  const { items } = usePublicFaq({
    kategori: "ALL",
    pageSize: 12,
  });

  const accordionItems: FaqItem[] = useMemo(() => {
    if (items.length > 0) {
      return items.map((faq) => ({
        id: faq.uuid,
        question: faq.pertanyaan,
        answer: faq.jawaban,
      }));
    }
    return FALLBACK_FAQS;
  }, [items]);

  return (
    <section
      id="faq"
      aria-labelledby="landing-faq-heading"
      className="relative w-full border-t border-border/40 bg-background py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <BlurRevealText
              as="h2"
              id="landing-faq-heading"
              text="Pertanyaan yang Sering Diajukan"
              className="text-2xl font-bold tracking-tight text-foreground md:text-4xl"
            />
            <ScrollReveal delay={0.14} y={14}>
              <p className="mt-2 text-sm text-muted-foreground md:text-base">
                Jawaban seputar pendaftaran anggota, verifikasi KTA Digital,
                dan kegiatan PIKI.
              </p>
            </ScrollReveal>
          </div>

          <ScrollReveal delay={0.18} y={14}>
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/faq" />}
              className={cn(dashboardGhostButtonClass, "w-fit shrink-0 gap-2 px-5")}
            >
              <span>Lihat Semua FAQ</span>
              <ArrowRight className="size-4" />
            </Button>
          </ScrollReveal>
        </div>

        <ScrollReveal delay={0.12} y={24}>
          {accordionItems.length > 0 ? (
            <div className="rounded-2xl border border-black/[0.04] bg-card px-6 py-2 dark:border-transparent sm:px-8 sm:py-4">
              <FaqAccordion eyebrow="" items={accordionItems} defaultOpen={0} />
            </div>
          ) : (
            <div className="rounded-2xl border border-black/[0.04] bg-card p-10 text-center text-sm text-muted-foreground dark:border-transparent">
              Belum ada pertanyaan yang dipublikasikan.
            </div>
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}
