"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  Link2,
  RotateCcw,
  UserPen,
} from "lucide-react";
import { toast } from "sonner";
import DigitalKTA from "@/components/dashboard/anggota/DigitalKTA";
import {
  DashboardPageHeader,
  DashboardSurfaceCard,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { getProfileCompletionInfo } from "@/components/portal/profile-completion";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonGroup,
  shimmerDelay,
} from "@/components/ui/skeleton-presets";
import { useGetProfile } from "@/hooks/api/useProfile";
import {
  formatKeanggotaanSummary,
  formatUnitOrganisasiLabel,
  resolveKtaWilayahLabel,
} from "@/lib/kta-display";

export function AnggotaDashboardView() {
  const { data: profile, isLoading, isError, refetch } = useGetProfile();
  const [copiedLink, setCopiedLink] = useState(false);

  const completion = getProfileCompletionInfo(profile);
  const displayName =
    profile?.namaPanggil ||
    profile?.namaLengkap ||
    profile?.username ||
    "Anggota";
  const isAccountActive =
    profile?.statusAkun === "ACTIVE" ||
    profile?.statusAkun === "VERIFIED" ||
    Boolean(profile?.noKta);
  const ktaWilayahLabel = resolveKtaWilayahLabel({
    kabupatenKotaKtp: profile?.kabupatenKotaKtp,
    alamatKtp: profile?.alamatKtp,
    kotaDomisili: profile?.kotaDomisili,
    dpc: profile?.dpc,
    cabangNama: profile?.cabang?.namaCabang,
    fallback: "Belum ditetapkan",
  });
  const keanggotaanSummary = formatKeanggotaanSummary({
    jenisPengajuan: profile?.jenisPengajuan,
    tingkatKeanggotaan: profile?.tingkatKeanggotaan,
  });
  const unitOrganisasiLabel = formatUnitOrganisasiLabel({
    tingkatKeanggotaan: profile?.tingkatKeanggotaan,
    cabangNama: profile?.cabang?.namaCabang,
    dpc: profile?.dpc,
    dpd: profile?.dpd,
  });

  const missingSummary =
    completion.missingLabels.length > 3
      ? `${completion.missingLabels.slice(0, 3).join(", ")}, dan ${completion.missingLabels.length - 3} lainnya`
      : completion.missingLabels.join(", ");

  const handleCopyPublicLink = async () => {
    if (!profile?.anggotaUuid) return;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "";
    const publicUrl = `${origin}/anggota/${profile.anggotaUuid}`;

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      toast.success("Tautan verifikasi KTA berhasil disalin.");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Gagal menyalin tautan verifikasi.");
    }
  };

  if (isLoading) {
    return (
      <SkeletonGroup label="Memuat portal anggota..." className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" style={shimmerDelay(1)} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent lg:col-span-7 xl:col-span-8">
            <Skeleton className="h-5 w-36" />
            <Skeleton
              className="mt-2 h-4 w-72 max-w-full"
              style={shimmerDelay(1)}
            />
            <Skeleton
              className="mx-auto mt-8 aspect-[1.58/1] w-full max-w-[480px] rounded-2xl"
              style={shimmerDelay(2)}
            />
          </div>

          <div className="space-y-5 lg:col-span-5 xl:col-span-4">
            <div className="space-y-4 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
              <Skeleton className="h-5 w-44" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex justify-between gap-4 py-1">
                  <Skeleton className="h-4 w-28" style={shimmerDelay(i)} />
                  <Skeleton className="h-4 w-24" style={shimmerDelay(i + 1)} />
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
              <Skeleton className="h-5 w-28" />
              <Skeleton
                className="h-10 w-full rounded-xl"
                style={shimmerDelay(1)}
              />
              <Skeleton
                className="h-10 w-full rounded-xl"
                style={shimmerDelay(2)}
              />
            </div>
          </div>
        </div>
      </SkeletonGroup>
    );
  }

  if (isError || !profile) {
    return (
      <div className="space-y-6">
        <DashboardPageHeader
          title="Portal Anggota"
          description="Kartu Tanda Anggota (KTA) Digital resmi dan ringkasan keanggotaan PIKI."
        />
        <DashboardSurfaceCard className="max-w-2xl">
          <div className="space-y-4">
            <FormAlert
              variant="error"
              title="Gagal memuat data keanggotaan"
              message="Terjadi kesalahan saat mengambil data dari server. Pastikan koneksi internet stabil lalu coba muat ulang."
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() => refetch()}
              className="min-h-11 sm:min-h-10 cursor-pointer gap-1.5 rounded-xl bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Muat Ulang</span>
            </Button>
          </div>
        </DashboardSurfaceCard>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Header Identitas Anggota */}
      <DashboardPageHeader
        title={`Halo, ${displayName}`}
        description={
          profile.noKta
            ? `${keanggotaanSummary} · ${unitOrganisasiLabel} · NIA ${profile.noKta}`
            : `${keanggotaanSummary} · ${unitOrganisasiLabel} · Verifikasi sedang diproses`
        }
      />

      {/* 2. Banner Kelengkapan Profil (menyebut kolom spesifik yang masih kosong) */}
      {completion.percent < 100 ? (
        <section
          aria-label="Kelengkapan profil anggota"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/20 bg-amber-500/[0.08] p-4 dark:border-amber-400/20 dark:bg-amber-500/12 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-[14.5px] font-semibold text-amber-950 dark:text-amber-100">
              Kelengkapan Profil{" "}
              <span className="font-mono tabular-nums">
                {completion.percent}%
              </span>{" "}
              <span className="font-normal text-amber-900/80 dark:text-amber-200/80">
                ({completion.filledCount}/{completion.totalCount} data terisi)
              </span>
            </h2>
            <p className="max-w-2xl text-[13px] leading-relaxed text-amber-950/85 dark:text-amber-100/85">
              Belum dilengkapi:{" "}
              <span className="font-medium">{missingSummary}</span>.
            </p>
            <div className="max-w-sm pt-0.5">
              <progress
                aria-label="Persentase kelengkapan profil"
                value={completion.percent}
                max={100}
                className="piki-progress block h-1.5 w-full"
                style={
                  {
                    "--progress-track": "rgba(217, 119, 6, 0.2)",
                    "--progress-fill": "rgb(217, 119, 6)",
                  } as React.CSSProperties
                }
              />
            </div>
          </div>

          <Link
            href="/portal/pengaturan"
            className="inline-flex min-h-11 sm:min-h-10 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span>Lengkapi Profil</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      {/* 3. Main 3-State Grid (1-col phone -> 2-col tablet summary -> 12-col desktop) */}
      <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-12">
        {/* Left Column: Panggung KTA Digital */}
        <DashboardSurfaceCard
          title="KTA Digital Resmi"
          description={
            isAccountActive
              ? "Aktif, dilengkapi QR Code verifikasi, dan siap diunduh dalam format PDF."
              : "Menunggu penerbitan nomor anggota oleh pengurus wilayah."
          }
          className="p-4 sm:p-6 lg:col-span-7 xl:col-span-8"
        >
          <div className="rounded-2xl bg-dashboard-surface/75 p-3 sm:p-6">
            <DigitalKTA
              namaLengkap={profile.namaLengkap}
              nomorAnggota={profile.noKta || "BELUM ADA NIA"}
              cabang={ktaWilayahLabel}
              profileImg={profile.profileImg}
              uuid={profile.anggotaUuid ?? undefined}
            />
          </div>
        </DashboardSurfaceCard>

        {/* Right Column: Tablet 2-kolom berdampingan, Desktop 1-kolom sidebar kanan */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1 xl:col-span-4">
          <DashboardSurfaceCard
            title="Ringkasan Keanggotaan"
            className="p-4 sm:p-6"
          >
            <dl className="divide-y divide-border/45 text-[13.5px]">
              <div className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <dt className="shrink-0 text-foreground/65">Status</dt>
                <dd className="min-w-0">
                  <StatusDotPill
                    label={isAccountActive ? "Aktif" : "Menunggu Verifikasi"}
                    tone={isAccountActive ? "positive" : "warning"}
                  />
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-foreground/65">Nomor Anggota</dt>
                <dd className="min-w-0 flex-1 break-all text-right font-mono font-semibold tabular-nums text-foreground">
                  {profile.noKta || "-"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-foreground/65">Keanggotaan</dt>
                <dd className="min-w-0 flex-1 truncate text-right font-medium text-foreground">
                  {keanggotaanSummary}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-foreground/65">Unit Organisasi</dt>
                <dd className="min-w-0 flex-1 truncate text-right font-medium text-foreground">
                  {unitOrganisasiLabel}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-foreground/65">
                  Wilayah KTP (KTA)
                </dt>
                <dd className="min-w-0 flex-1 truncate text-right font-medium text-foreground">
                  {ktaWilayahLabel}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-foreground/65">Pendidikan</dt>
                <dd className="min-w-0 flex-1 truncate text-right font-medium text-foreground">
                  {profile.pendidikanNama || (
                    <span className="font-normal text-foreground/60">
                      Belum diisi
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-foreground/65">Pekerjaan</dt>
                <dd className="min-w-0 flex-1 truncate text-right font-medium text-foreground">
                  {profile.pekerjaanNama || (
                    <span className="font-normal text-foreground/60">
                      Belum diisi
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3 last:pb-0">
                <dt className="shrink-0 text-foreground/65">
                  Kelengkapan Profil
                </dt>
                <dd className="flex shrink-0 items-center gap-2.5">
                  <progress
                    aria-label="Kelengkapan profil"
                    value={completion.percent}
                    max={100}
                    className="piki-progress h-1.5 w-16"
                  />
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {completion.percent}%
                  </span>
                </dd>
              </div>
            </dl>
          </DashboardSurfaceCard>

          <DashboardSurfaceCard
            title="Aksi Cepat"
            description="Perbarui data keanggotaan atau bagikan tautan verifikasi KTA."
            className="p-4 sm:p-6"
          >
            <div className="divide-y divide-border/45">
              <Link
                href="/portal/pengaturan"
                className="group flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-[13.5px] font-medium text-foreground transition-colors active:bg-dashboard-surface hover:bg-dashboard-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <UserPen
                    className="size-4 shrink-0 text-foreground/65 transition-colors group-hover:text-foreground"
                    aria-hidden="true"
                  />
                  <span className="truncate">Edit Profil &amp; Kata Sandi</span>
                </span>
                <ArrowUpRight
                  className="size-4 shrink-0 text-foreground/55 transition-colors group-hover:text-foreground"
                  aria-hidden="true"
                />
              </Link>

              {profile.anggotaUuid ? (
                <>
                  <Link
                    href={`/anggota/${profile.anggotaUuid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-[13.5px] font-medium text-foreground transition-colors active:bg-dashboard-surface hover:bg-dashboard-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <ExternalLink
                        className="size-4 shrink-0 text-foreground/65 transition-colors group-hover:text-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate">Buka Profil Publik QR</span>
                    </span>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-foreground/55 transition-colors group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </Link>

                  <button
                    type="button"
                    onClick={handleCopyPublicLink}
                    className="group flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left text-[13.5px] font-medium text-foreground transition-colors active:bg-dashboard-surface hover:bg-dashboard-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {copiedLink ? (
                        <Check
                          className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Link2
                          className="size-4 shrink-0 text-foreground/65 transition-colors group-hover:text-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">
                        {copiedLink
                          ? "Tautan Verifikasi Tersalin"
                          : "Salin Tautan Verifikasi KTA"}
                      </span>
                    </span>
                  </button>
                </>
              ) : null}
            </div>
          </DashboardSurfaceCard>
        </div>
      </div>
    </div>
  );
}
