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
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonGroup,
  shimmerDelay,
} from "@/components/ui/skeleton-presets";
import { ProfileResponse, useGetProfile } from "@/hooks/api/useProfile";
import { cn } from "@/lib/utils";

function calculateProfileCompletion(
  profile: ProfileResponse | undefined,
): number {
  if (!profile) return 0;

  const fieldsToCheck = [
    profile.namaLengkap,
    profile.tempatLahir,
    profile.tanggalLahir,
    profile.alamat,
    profile.noWa,
    profile.provinsi,
    profile.kotaDomisili,
    profile.profileImg,
  ];

  const filledFields = fieldsToCheck.filter(
    (field) => field !== null && field !== undefined && field !== "",
  ).length;

  return Math.round((filledFields / fieldsToCheck.length) * 100);
}

export function AnggotaDashboardView() {
  const { data: profile, isLoading, isError, refetch } = useGetProfile();
  const [copiedLink, setCopiedLink] = useState(false);

  const profileCompletion = calculateProfileCompletion(profile);
  const displayName =
    profile?.namaPanggil ||
    profile?.namaLengkap ||
    profile?.username ||
    "Anggota";
  const isAccountActive =
    profile?.statusAkun === "ACTIVE" ||
    profile?.statusAkun === "VERIFIED" ||
    Boolean(profile?.noKta);
  const cabangLabel =
    profile?.cabang?.namaCabang ||
    profile?.kotaDomisili ||
    profile?.dpc ||
    profile?.dpd ||
    "Belum ditetapkan";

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
      <SkeletonGroup
        label="Memuat portal anggota..."
        className="space-y-6"
      >
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" style={shimmerDelay(1)} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent lg:col-span-7 xl:col-span-8">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" style={shimmerDelay(1)} />
            <Skeleton
              className="mx-auto mt-8 aspect-[1.58/1] w-full max-w-[480px] rounded-2xl"
              style={shimmerDelay(2)}
            />
          </div>

          <div className="space-y-5 lg:col-span-5 xl:col-span-4">
            <div className="space-y-4 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
              <Skeleton className="h-5 w-44" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex justify-between gap-4 py-1">
                  <Skeleton className="h-4 w-28" style={shimmerDelay(i)} />
                  <Skeleton className="h-4 w-24" style={shimmerDelay(i + 1)} />
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-10 w-full rounded-full" style={shimmerDelay(1)} />
              <Skeleton className="h-10 w-full rounded-full" style={shimmerDelay(2)} />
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
          description="Akses Kartu Tanda Anggota (KTA) Digital resmi dan ringkasan keanggotaan PIKI Anda."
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
              className={cn(dashboardGhostButtonClass, "gap-1.5")}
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
    <div className="space-y-6">
      {/* 1. Header Bersih */}
      <DashboardPageHeader
        title={`Halo, ${displayName}`}
        description={`Selamat datang di Portal Keanggotaan PIKI · ${cabangLabel}.`}
      />

      {/* 2. Profile Completion Banner (hanya jika belum 100%) */}
      {profileCompletion < 100 ? (
        <section
          aria-label="Kelengkapan profil anggota"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/20 bg-amber-500/[0.08] p-5 dark:border-transparent dark:bg-amber-500/12 sm:flex-row sm:items-center"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[14.5px] font-semibold text-amber-950 dark:text-amber-100">
                Kelengkapan Profil Anda{" "}
                <span className="font-mono tabular-nums">
                  {profileCompletion}%
                </span>
              </h2>
            </div>
            <p className="max-w-2xl text-[13px] leading-relaxed text-amber-900/85 dark:text-amber-200/85">
              Beberapa data diri penting belum dilengkapi. Lengkapi biodata dan
              foto profil agar Kartu Tanda Anggota (KTA) Digital tampil lengkap.
            </p>
            <div className="max-w-sm pt-0.5">
              <progress
                aria-label="Persentase kelengkapan profil"
                value={profileCompletion}
                max={100}
                className="piki-progress block h-1.5 w-full"
                style={
                  {
                    "--progress-track": "rgba(217, 119, 6, 0.18)",
                    "--progress-fill": "rgb(217, 119, 6)",
                  } as React.CSSProperties
                }
              />
            </div>
          </div>

          <Link
            href="/portal/pengaturan"
            className={cn(
              dashboardPrimaryButtonClass,
              "inline-flex shrink-0 items-center justify-center",
            )}
          >
            <span>Lengkapi Profil</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      {/* 3. Main 12-Column Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column — KTA Digital */}
        <DashboardSurfaceCard
          title="KTA Digital Resmi"
          description={
            isAccountActive
              ? "Kartu Tanda Anggota Anda sudah aktif, terverifikasi QR Code, dan siap diunduh."
              : "Kartu Tanda Anggota Anda sedang dalam proses verifikasi oleh pengurus wilayah."
          }
          className="lg:col-span-7 xl:col-span-8"
        >
          <div className="flex justify-center pt-2">
            <DigitalKTA
              namaLengkap={profile.namaLengkap}
              nomorAnggota={profile.noKta || "BELUM ADA NIA"}
              cabang={cabangLabel}
              profileImg={profile.profileImg}
              uuid={profile.anggotaUuid ?? undefined}
            />
          </div>
        </DashboardSurfaceCard>

        {/* Right Column — Summary & Quick Actions */}
        <div className="space-y-5 lg:col-span-5 xl:col-span-4">
          <DashboardSurfaceCard title="Ringkasan Keanggotaan">
            <dl className="divide-y divide-border/40 text-[13.5px]">
              <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <dt className="text-muted-foreground">Status Keanggotaan</dt>
                <dd>
                  <StatusDotPill
                    label={isAccountActive ? "Aktif" : "Menunggu Verifikasi"}
                    tone={isAccountActive ? "positive" : "warning"}
                  />
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Nomor Anggota</dt>
                <dd className="font-mono font-semibold tabular-nums text-foreground">
                  {profile.noKta || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Wilayah / Cabang</dt>
                <dd className="max-w-[58%] truncate text-right font-medium text-foreground">
                  {cabangLabel}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Kelengkapan Profil</dt>
                <dd className="flex items-center gap-2.5">
                  <progress
                    aria-label="Kelengkapan profil"
                    value={profileCompletion}
                    max={100}
                    className="piki-progress h-1.5 w-16"
                  />
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {profileCompletion}%
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
                <dt className="text-muted-foreground">Iuran Keanggotaan</dt>
                <dd className="text-muted-foreground">Belum tersedia</dd>
              </div>
            </dl>
          </DashboardSurfaceCard>

          <DashboardSurfaceCard
            title="Aksi Cepat"
            description="Kelola profil atau bagikan verifikasi KTA resmi Anda."
          >
            <div className="flex flex-col gap-2.5">
              <Link
                href="/portal/pengaturan"
                className={cn(
                  dashboardGhostButtonClass,
                  "flex w-full items-center justify-between px-4",
                )}
              >
                <span className="inline-flex items-center gap-2">
                  <UserPen
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Edit Profil &amp; Kata Sandi</span>
                </span>
                <ArrowUpRight
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>

              {profile.anggotaUuid ? (
                <>
                  <Link
                    href={`/anggota/${profile.anggotaUuid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      dashboardGhostButtonClass,
                      "flex w-full items-center justify-between px-4",
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      <ExternalLink
                        className="size-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span>Buka Profil Publik QR</span>
                    </span>
                    <ArrowUpRight
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleCopyPublicLink}
                    className={cn(
                      dashboardGhostButtonClass,
                      "flex w-full items-center justify-between px-4",
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      {copiedLink ? (
                        <Check
                          className="size-4 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Link2
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {copiedLink
                          ? "Tautan Verifikasi Tersalin"
                          : "Salin Tautan Verifikasi KTA"}
                      </span>
                    </span>
                  </Button>
                </>
              ) : null}
            </div>
          </DashboardSurfaceCard>
        </div>
      </div>
    </div>
  );
}
