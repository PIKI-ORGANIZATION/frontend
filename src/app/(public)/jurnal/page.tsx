import { Download } from "lucide-react";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";

const DUMMY_JURNAL = [
  {
    id: 1,
    title:
      "Peran Pemuda Kristen dalam Transformasi Digital dan Pembangunan Ekonomi Daerah",
    authors: "Dr. Alexander Sihombing, M.Th, et al.",
    year: "2024",
    volume: "Vol. 12 No. 2",
    abstract:
      "Penelitian ini mengkaji bagaimana peran pemuda Kristen dalam menghadapi era transformasi digital, khususnya dalam memberikan dampak pada pembangunan ekonomi di daerah.",
  },
  {
    id: 2,
    title: "Teologi Publik dan Keterlibatan Gereja dalam Isu Keadilan Sosial",
    authors: "Pdt. Maria Nainggolan, Ph.D",
    year: "2023",
    volume: "Vol. 11 No. 4",
    abstract:
      "Sebuah tinjauan sistematis tentang bagaimana teologi publik di Indonesia dapat menjadi landasan bagi gereja untuk berpartisipasi aktif dalam advokasi keadilan sosial.",
  },
  {
    id: 3,
    title:
      "Evaluasi Program Pemberdayaan Masyarakat Berbasis Nilai Kekristenan",
    authors: "Prof. Budi Setyawan",
    year: "2023",
    volume: "Vol. 11 No. 3",
    abstract:
      "Studi kasus pada program pemberdayaan masyarakat di pedesaan yang diprakarsai oleh DPD PIKI Provinsi Sumatera Utara.",
  },
  {
    id: 4,
    title: "Etika Kepemimpinan Kristen di Ruang Publik Masa Kini",
    authors: "Dr. Yohanis Tan, M.A",
    year: "2022",
    volume: "Vol. 10 No. 1",
    abstract:
      "Menelusuri tantangan dan peluang bagi para pemimpin Kristen yang berkarya di sektor pemerintahan dan swasta dalam menjaga integritas pelayanan publik.",
  },
];

export default function JurnalPage() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <section className="mx-auto w-full max-w-7xl flex-1 px-5 pb-24 pt-32 md:px-10 md:pb-32 md:pt-40">
        <PageHeader
          eyebrow="Jurnal & Publikasi Ilmiah"
          title="Kajian Akademis"
          description="Kumpulan jurnal, artikel ilmiah, dan publikasi penelitian yang berkontribusi pada pembangunan pemikiran dan praksis nilai-nilai kekristenan di Indonesia."
        />

        {/* Jurnal List */}
        <div className="flex flex-col gap-5">
          {DUMMY_JURNAL.map((jurnal) => (
            <article
              key={jurnal.id}
              className="group flex flex-col gap-5 rounded-2xl border border-black/[0.04] bg-card p-6 transition-colors duration-200 hover:border-primary/35 dark:border-transparent sm:p-8 md:flex-row md:gap-10"
            >
              <div className="flex shrink-0 flex-row items-baseline gap-3 md:w-44 md:flex-col md:gap-1">
                <span className="font-mono text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {jurnal.year}
                </span>
                <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground sm:text-sm">
                  {jurnal.volume}
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <h2 className="text-xl font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                  {jurnal.title}
                </h2>

                <p className="text-sm font-medium text-muted-foreground">
                  {jurnal.authors}
                </p>

                <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {jurnal.abstract}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3 pt-1">
                  <Button className={dashboardPrimaryButtonClass}>
                    <Download className="size-4" aria-hidden="true" />
                    <span>Unduh PDF</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className={cn(dashboardGhostButtonClass, "px-5")}
                  >
                    Baca Abstrak
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
