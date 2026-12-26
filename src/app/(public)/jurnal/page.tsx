import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";

export default function JurnalPage() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <section className="mx-auto w-full max-w-7xl flex-1 px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          eyebrow="Jurnal & Publikasi Ilmiah"
          title="Kajian Akademis"
          description="Kumpulan jurnal, artikel ilmiah, dan publikasi penelitian yang berkontribusi pada pembangunan pemikiran dan praksis nilai-nilai kekristenan di Indonesia."
        />

        <div className="mx-auto flex max-w-2xl flex-col items-center rounded-2xl border border-black/[0.04] bg-card px-6 py-14 text-center dark:border-transparent sm:px-10">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-primary dark:bg-muted">
            <BookOpen className="size-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Repositori Jurnal Dalam Tahap Kurasi
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Naskah jurnal dan publikasi ilmiah resmi DPP PIKI sedang dalam
            proses digitalisasi. Sementara ini, Anda dapat membaca berita kajian
            dan program kerja terbaru kami.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/berita"
              className={cn(
                dashboardPrimaryButtonClass,
                "inline-flex items-center gap-2 px-5",
              )}
            >
              <span>Baca Berita &amp; Kajian</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/program-kerja"
              className={cn(
                dashboardGhostButtonClass,
                "inline-flex items-center px-5",
              )}
            >
              Lihat Program Kerja
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
