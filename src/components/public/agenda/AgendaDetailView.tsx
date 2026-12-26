"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarDays,
  ExternalLink,
  FolderKanban,
  MapPin,
  Star,
  Video,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurRevealText } from "@/components/ui/blur-reveal-text";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  JENIS_KEGIATAN_META,
  formatAgendaFullDateTime,
  hasHtmlContent,
  resolveAgendaEffectiveStatus,
} from "@/app/dashboard/agenda/components/agenda.constants";
import { getSafeImageSrc } from "@/features/galeri/types";
import { useAgendaBySlug } from "@/hooks/api/useAgenda";
import { sanitizeNewsHtml } from "@/lib/news";

export function AgendaDetailView({ slug }: { slug: string }) {
  const query = useAgendaBySlug(slug);
  const agenda = query.data;

  if (query.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 pb-24 pt-32 md:px-10 md:pt-40">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        </div>
      </main>
    );
  }

  if (query.isError || !agenda) {
    return (
      <main className="min-h-screen bg-background px-5 pb-24 pt-36">
        <div className="mx-auto max-w-xl rounded-2xl border border-black/[0.04] bg-card p-10 text-center dark:border-transparent">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
            <CalendarDays className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Agenda tidak ditemukan
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            Agenda kegiatan ini belum dipublikasikan atau tautannya sudah
            berubah.
          </p>
          <Link
            href="/agenda"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Daftar Agenda</span>
          </Link>
        </div>
      </main>
    );
  }

  const effStatus = resolveAgendaEffectiveStatus(agenda);
  const jenisMeta =
    JENIS_KEGIATAN_META[agenda.jenisKegiatan] ?? JENIS_KEGIATAN_META.OFFLINE;
  const thumb = agenda.thumbnail ? getSafeImageSrc(agenda.thumbnail, "") : "";

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
        {/* Back link */}
        <Link
          href="/agenda"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Semua Agenda Kegiatan</span>
        </Link>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-8 lg:col-span-8">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <StatusDotPill
                  label={effStatus.label}
                  tone={effStatus.tone}
                />
                <span>·</span>
                <span className="rounded-full bg-dashboard-surface px-3 py-1 font-medium text-foreground">
                  {jenisMeta.label}
                </span>
                {agenda.isUnggulan ? (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                      <Star
                        className="size-3 fill-current"
                        aria-hidden="true"
                      />
                      <span>Agenda Unggulan</span>
                    </span>
                  </>
                ) : null}
              </div>

              <BlurRevealText
                as="h1"
                trigger="mount"
                text={agenda.namaAgenda}
                delay={0.05}
                className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[42px]"
              />

              <p className="text-sm text-muted-foreground">
                Diselenggarakan oleh{" "}
                <strong className="font-medium text-foreground">
                  {agenda.penyelenggara ||
                    agenda.cabang?.namaCabang ||
                    "Dewan Pimpinan Pusat (DPP) PIKI"}
                </strong>
              </p>
            </header>

            {thumb ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-black/[0.04] bg-muted dark:border-transparent">
                <Image
                  src={thumb}
                  alt={agenda.namaAgenda}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1024px) 100vw, 760px"
                  className="object-cover"
                />
              </div>
            ) : null}

            {/* Deskripsi HTML */}
            {hasHtmlContent(agenda.deskripsi) ? (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Informasi Kegiatan
                </h2>
                <div
                  className="prose prose-neutral max-w-none leading-relaxed text-foreground/90 dark:prose-invert"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeNewsHtml(agenda.deskripsi ?? ""),
                  }}
                />
              </section>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Detail deskripsi tambahan belum dicantumkan. Silakan periksa
                jadwal, lokasi, atau tautan pendaftaran pada panel informasi.
              </p>
            )}

            {/* Program Kerja Terkait */}
            {agenda.program ? (
              <section className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Bagian dari Program Kerja
                </p>
                <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FolderKanban className="size-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        {agenda.program.namaProgram}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-muted-foreground">
                        Tahun {agenda.program.tahun}
                      </p>
                    </div>
                  </div>
                  {agenda.program.slug ? (
                    <Link
                      href={`/program-kerja/${agenda.program.slug}`}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-dashboard-surface px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted hover:text-primary"
                    >
                      <span>Lihat Program</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>

          {/* Right Column: Sticky Schedule & Action Card */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 space-y-5 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Jadwal &amp; Pelaksanaan
              </h2>

              <dl className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Calendar
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">Mulai</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatAgendaFullDateTime(agenda.tanggalMulai)}
                    </dd>
                  </div>
                </div>

                {agenda.tanggalSelesai ? (
                  <div className="flex items-start gap-3">
                    <Calendar
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-muted-foreground">Selesai</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatAgendaFullDateTime(agenda.tanggalSelesai)}
                      </dd>
                    </div>
                  </div>
                ) : null}

                {agenda.lokasi ? (
                  <div className="flex items-start gap-3">
                    <MapPin
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Lokasi</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {agenda.lokasi}
                      </dd>
                      {agenda.linkLokasi ? (
                        <a
                          href={agenda.linkLokasi}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <span>Buka Peta Lokasi</span>
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="flex items-start gap-3">
                  <Building2
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Wilayah / Cabang
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {agenda.cabang?.namaCabang || "Pusat (DPP)"}
                    </dd>
                  </div>
                </div>
              </dl>

              {/* CTA Buttons */}
              {agenda.linkPendaftaran || agenda.linkMeeting ? (
                <div className="space-y-2.5 border-t border-border/50 pt-4">
                  {agenda.linkPendaftaran ? (
                    <a
                      href={agenda.linkPendaftaran}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      <span>Daftar Kegiatan</span>
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  ) : null}
                  {agenda.linkMeeting ? (
                    <a
                      href={agenda.linkMeeting}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-dashboard-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Video className="size-4" aria-hidden="true" />
                      <span>Gabung Rapat Daring</span>
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </article>
    </main>
  );
}
