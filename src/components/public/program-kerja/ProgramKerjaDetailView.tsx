"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  FolderKanban,
  MapPin,
  Target,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurRevealText } from "@/components/ui/blur-reveal-text";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  STATUS_PROGRAM_META,
  formatProgramDateRange,
} from "@/app/dashboard/program-kerja/components/program-kerja.constants";
import { hasHtmlContent } from "@/app/dashboard/bidang-profesi/components/bidang-profesi.constants";
import { getSafeImageSrc } from "@/features/galeri/types";
import {
  JENIS_KEGIATAN_LABEL,
  formatAgendaDateBadge,
} from "@/features/dashboard/components/satu-data.constants";
import { useProgramKerjaBySlug } from "@/hooks/api/useProgramKerja";
import { sanitizeNewsHtml } from "@/lib/news";

export function ProgramKerjaDetailView({ slug }: { slug: string }) {
  const query = useProgramKerjaBySlug(slug);
  const program = query.data;

  if (query.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 pb-24 pt-32 md:px-10 md:pt-40">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        </div>
      </main>
    );
  }

  if (query.isError || !program) {
    return (
      <main className="min-h-screen bg-background px-5 pb-24 pt-36">
        <div className="mx-auto max-w-xl rounded-2xl border border-black/[0.04] bg-card p-10 text-center dark:border-transparent">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
            <FolderKanban className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Program kerja tidak tersedia
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            Program kerja ini belum dipublikasikan atau tautannya sudah berubah.
          </p>
          <Link
            href="/program-kerja"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Program Kerja</span>
          </Link>
        </div>
      </main>
    );
  }

  const statusMeta =
    STATUS_PROGRAM_META[program.statusProgram] ?? STATUS_PROGRAM_META.RENCANA;
  const thumb = program.thumbnail ? getSafeImageSrc(program.thumbnail, "") : "";
  const bidangLabel =
    program.bidangRef?.namaBidang || program.bidang || "Program Strategis";
  const agendaList = program.agendaList ?? [];

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
        {/* Back link */}
        <Link
          href="/program-kerja"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Semua Program Kerja</span>
        </Link>

        {/* Main 2-column grid */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Hero & Rich Content */}
          <div className="space-y-8 lg:col-span-8">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                  {bidangLabel}
                </span>
                <span className="rounded-full bg-dashboard-surface px-3 py-1 font-mono text-xs font-medium tabular-nums text-foreground">
                  Tahun {program.tahun}
                </span>
                <StatusDotPill
                  label={statusMeta.label}
                  tone={statusMeta.tone}
                />
              </div>

              <BlurRevealText
                as="h1"
                trigger="mount"
                text={program.namaProgram}
                delay={0.05}
                className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[42px]"
              />

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden="true" />
                  <span>{program.cabang?.namaCabang || "Pusat (DPP)"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4" aria-hidden="true" />
                  <span>
                    {formatProgramDateRange(
                      program.tanggalMulai,
                      program.tanggalSelesai,
                    )}
                  </span>
                </span>
              </div>
            </header>

            {thumb ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-black/[0.04] bg-muted dark:border-transparent">
                <Image
                  src={thumb}
                  alt={program.namaProgram}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1024px) 100vw, 760px"
                  className="object-cover"
                />
              </div>
            ) : null}

            {/* Deskripsi */}
            {hasHtmlContent(program.deskripsi) ? (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Deskripsi Program
                </h2>
                <div
                  className="prose prose-neutral max-w-none leading-relaxed text-foreground/90 dark:prose-invert"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeNewsHtml(program.deskripsi ?? ""),
                  }}
                />
              </section>
            ) : null}

            {/* Tujuan */}
            {hasHtmlContent(program.tujuan) ? (
              <section className="space-y-3 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Tujuan Program
                </h2>
                <div
                  className="prose prose-sm prose-neutral max-w-none leading-relaxed text-foreground/90 dark:prose-invert"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeNewsHtml(program.tujuan ?? ""),
                  }}
                />
              </section>
            ) : null}

            {/* Sasaran */}
            {hasHtmlContent(program.sasaran) ? (
              <section className="space-y-3 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Sasaran &amp; Penerima Manfaat
                </h2>
                <div
                  className="prose prose-sm prose-neutral max-w-none leading-relaxed text-foreground/90 dark:prose-invert"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeNewsHtml(program.sasaran ?? ""),
                  }}
                />
              </section>
            ) : null}

            {/* Daftar Agenda Terkait */}
            <section className="space-y-4 border-t border-border/40 pt-8">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    Agenda Kegiatan Terkait
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Rangkaian kegiatan yang terhubung dengan program kerja ini.
                  </p>
                </div>
                <span className="rounded-full bg-dashboard-surface px-3 py-1 font-mono text-xs font-medium tabular-nums text-foreground">
                  {agendaList.length} agenda
                </span>
              </div>

              {agendaList.length === 0 ? (
                <div className="rounded-2xl border border-black/[0.04] bg-card px-6 py-8 text-center text-sm text-muted-foreground dark:border-transparent">
                  Belum ada agenda kegiatan yang dipublikasikan untuk program
                  ini.
                </div>
              ) : (
                <ul className="space-y-3">
                  {agendaList.map((ag) => {
                    const { day, month, time } = formatAgendaDateBadge(
                      ag.tanggalMulai,
                    );
                    const jenisLabel =
                      JENIS_KEGIATAN_LABEL[ag.jenisKegiatan] ??
                      ag.jenisKegiatan;
                    const href = ag.slug ? `/agenda/${ag.slug}` : "/agenda";

                    return (
                      <li key={ag.uuid}>
                        <Link
                          href={href}
                          className="group flex items-center justify-between gap-4 rounded-2xl border border-black/[0.04] bg-card p-4 transition-colors hover:border-primary/35 dark:border-transparent"
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            <div className="flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-xl bg-dashboard-surface text-center">
                              <span className="font-mono text-base font-bold leading-none tabular-nums text-foreground">
                                {day}
                              </span>
                              <span className="mt-1 text-[10px] font-semibold tracking-wider text-muted-foreground">
                                {month}
                              </span>
                            </div>
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-[15px] font-semibold text-foreground transition-colors group-hover:text-primary">
                                {ag.namaAgenda}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                  <Clock className="size-3" aria-hidden="true" />
                                  {time}
                                </span>
                                <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground/80">
                                  {jenisLabel}
                                </span>
                                {ag.lokasi ? (
                                  <span className="inline-flex min-w-0 items-center gap-1 truncate">
                                    <MapPin
                                      className="size-3 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">{ag.lokasi}</span>
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          <ArrowUpRight
                            className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Right: Sticky Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 space-y-5 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-muted-foreground">
                    Progres Pelaksanaan
                  </span>
                  <span className="font-mono text-lg font-bold tabular-nums text-foreground">
                    {program.progres}%
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuenow={program.progres}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progres pelaksanaan program"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${program.progres}%` }}
                  />
                </div>
              </div>

              <dl className="divide-y divide-border/50 text-sm">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>
                    <StatusDotPill
                      label={statusMeta.label}
                      tone={statusMeta.tone}
                    />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Penyelenggara</dt>
                  <dd className="text-right font-medium text-foreground">
                    {program.cabang?.namaCabang || "Pusat (DPP)"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Bidang</dt>
                  <dd className="text-right font-medium text-foreground">
                    {bidangLabel}
                  </dd>
                </div>
                {program.periode ? (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-muted-foreground">Periode</dt>
                    <dd className="text-right font-mono text-xs font-medium tabular-nums text-foreground">
                      {program.periode.namaPeriode}
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Jadwal</dt>
                  <dd className="text-right text-xs font-medium text-foreground">
                    {formatProgramDateRange(
                      program.tanggalMulai,
                      program.tanggalSelesai,
                    )}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-border/50 pt-4">
                <Link
                  href="/register"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Target className="size-4" aria-hidden="true" />
                  <span>Bergabung &amp; Berkontribusi</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </article>
    </main>
  );
}
