"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { MinimalFooter } from "@/components/ui/minimal-footer";
import type { PublicAnggotaProfile } from "@/hooks/api/usePublicAnggota";
import {
  formatKeanggotaanSummary,
  formatUnitOrganisasiLabel,
  resolveKtaWilayahLabel,
} from "@/lib/kta-display";
import { PublicKtaCard, resolveProfileImageUrl } from "./PublicKtaCard";

type StatusTone = NonNullable<React.ComponentProps<typeof StatusDotPill>["tone"]>;

interface Props {
  anggota: PublicAnggotaProfile;
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function resolveMembershipMeta(s: string | null | undefined): {
  label: string;
  tone: StatusTone;
} {
  if (!s) return { label: "Tidak Diketahui", tone: "neutral" };
  const map: Record<string, { label: string; tone: StatusTone }> = {
    AKTIF: { label: "Aktif", tone: "positive" },
    ACTIVE: { label: "Aktif", tone: "positive" },
    MEMBER: { label: "Aktif", tone: "positive" },
    APPROVED_DPP: { label: "Disetujui DPP", tone: "info" },
    NON_MEMBER: { label: "Nonaktif", tone: "neutral" },
    INACTIVE: { label: "Nonaktif", tone: "neutral" },
  };
  return map[s] ?? { label: s, tone: "neutral" };
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ElementType;
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/45 py-2.5 last:border-0">
      <div className="flex shrink-0 items-center gap-2 text-foreground/65">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="text-[13.5px]">{label}</span>
      </div>
      <span
        className={
          mono
            ? "min-w-0 flex-1 break-words text-right font-mono text-[13.5px] font-medium tabular-nums text-foreground"
            : "min-w-0 flex-1 break-words text-right text-[13.5px] font-medium text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

export function PublicAnggotaProfileView({ anggota }: Props) {
  const prefersReducedMotion = useReducedMotion();
  const isKtaActive = anggota.statusKta === "ACTIVE";
  const membership = resolveMembershipMeta(anggota.statusKeanggotaan);
  const profileImgUrl = resolveProfileImageUrl(anggota.profileImg);

  const joinedDate = formatDate(anggota.insert_at);
  const ktaActiveDate = formatDate(anggota.tglAktivasiKta);
  const approvedDate = formatDate(
    anggota.registrasi?.tglVerifikasi ||
      anggota.approvedAtDPP ||
      anggota.approvedAtDPC ||
      anggota.tglAktivasiKta ||
      anggota.registrasi?.tglPersetujuanPdp,
  );

  const initials = anggota.namaLengkap
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  const keanggotaanSummary = formatKeanggotaanSummary({
    jenisPengajuan: anggota.jenisPengajuan ?? anggota.registrasi?.jenisPengajuan,
    tingkatKeanggotaan:
      anggota.tingkatKeanggotaan ?? anggota.registrasi?.tingkatKeanggotaan,
  });

  const unitOrganisasi = formatUnitOrganisasiLabel({
    tingkatKeanggotaan:
      anggota.tingkatKeanggotaan ?? anggota.registrasi?.tingkatKeanggotaan,
    cabangNama: anggota.cabang?.namaCabang,
    dpc: anggota.registrasi?.dpc,
    dpd: anggota.registrasi?.dpd,
  });

  const wilayahKtpLabel = resolveKtaWilayahLabel({
    kabupatenKotaKtp: anggota.kabupatenKotaKtp,
    kotaDomisili: anggota.kotaDomisili,
    dpc: anggota.registrasi?.dpc,
    cabangNama: anggota.cabang?.namaCabang,
    fallback: "",
  });

  const bidangProfesiNama = anggota.pekerjaanRef?.bidangProfesi?.nama ?? null;
  const domisili =
    [anggota.kotaDomisili, anggota.provinsi].filter(Boolean).join(", ") || null;

  const motionProps = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.38,
            delay,
            ease: [0.16, 1, 0.3, 1] as const,
          },
        };

  return (
    <div className="flex min-h-dvh flex-col bg-dashboard-surface text-foreground">
      {/* Skip link aksesibel */}
      <a
        href="#public-profile-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        Lewati ke konten utama
      </a>

      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-card/95 backdrop-blur-sm dark:border-white/[0.06]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16 md:px-10">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Image
              src="/logo1.png"
              alt="Logo PIKI"
              width={30}
              height={30}
              className="shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col leading-none">
              <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                DPP PIKI
              </span>
              <span className="mt-0.5 hidden truncate text-[11px] text-foreground/65 sm:block">
                Verifikasi Keanggotaan
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-primary dark:bg-blue-500/15 dark:text-blue-300">
              <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">Profil Resmi</span>
            </div>
            <ThemeToggle variant="dropdown" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="public-profile-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 outline-none sm:space-y-6 sm:px-6 sm:py-8 md:px-10"
      >
        {/* Profile Identity Card */}
        <motion.section
          {...motionProps(0)}
          aria-label="Identitas Anggota"
          className="flex flex-col gap-4 rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:flex-row sm:items-center sm:gap-5 sm:p-6"
        >
          {/* Avatar + Identity */}
          <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-dashboard-surface sm:size-16">
              {profileImgUrl ? (
                <Image
                  src={profileImgUrl}
                  alt={anggota.namaLengkap}
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-primary/10 text-lg font-bold text-primary dark:bg-blue-500/15 dark:text-blue-400 sm:text-xl">
                  {initials}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="break-words text-lg font-bold leading-snug tracking-tight text-foreground sm:text-xl">
                {anggota.namaLengkap}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-foreground/70">
                <StatusDotPill label={membership.label} tone={membership.tone} />
                <span aria-hidden="true">·</span>
                <span>{keanggotaanSummary}</span>
                {unitOrganisasi ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{unitOrganisasi}</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Identity Stats (2-col mobile + NIA full span, 3-col tablet/desktop) */}
          <div className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-3 border-t border-border/45 pt-4 sm:grid-cols-3 sm:gap-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div className="col-span-2 flex min-w-0 flex-col sm:col-span-1">
              <span className="text-[11px] font-medium text-foreground/65">
                No. Anggota
              </span>
              <span className="mt-1 break-all font-mono text-sm font-semibold tabular-nums text-foreground">
                {anggota.noKta ?? "-"}
              </span>
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-medium text-foreground/65">
                Status KTA
              </span>
              <span className="mt-1">
                <StatusDotPill
                  label={isKtaActive ? "Aktif" : "Nonaktif"}
                  tone={isKtaActive ? "positive" : "neutral"}
                />
              </span>
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-medium text-foreground/65">
                Berlaku s/d
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                {isKtaActive ? "31 Des 2031" : "-"}
              </span>
            </div>
          </div>
        </motion.section>

        {/* Main 3-State Grid: 1-col mobile, 2-col right cards on tablet, 12-col split on desktop */}
        <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
          {/* LEFT: KTA Digital */}
          <motion.section
            {...motionProps(0.05)}
            aria-labelledby="kta-digital-heading"
            className="lg:col-span-7 xl:col-span-8"
          >
            <div className="rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:p-6 md:p-7">
              <div className="mb-4 space-y-1 sm:mb-5">
                <h2
                  id="kta-digital-heading"
                  className="text-base font-semibold tracking-tight text-foreground sm:text-lg"
                >
                  KTA Digital Resmi
                </h2>
                <p className="text-[13.5px] leading-relaxed text-foreground/70">
                  {isKtaActive
                    ? "Kartu aktif dan terverifikasi nasional. Ketuk kartu atau tekan Balik Kartu untuk melihat sisi belakang."
                    : "Kartu sedang dalam tahap verifikasi pengurus wilayah PIKI."}
                </p>
              </div>
              <div className="flex justify-center rounded-2xl bg-dashboard-surface/75 p-3 sm:p-6">
                <PublicKtaCard anggota={anggota} />
              </div>
            </div>
          </motion.section>

          {/* RIGHT: Ringkasan & Keterangan Verifikasi */}
          <motion.div
            {...motionProps(0.1)}
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1 lg:content-start xl:col-span-4"
          >
            {/* Ringkasan Keanggotaan */}
            <section
              aria-labelledby="ringkasan-keanggotaan-heading"
              className="rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:p-6"
            >
              <h2
                id="ringkasan-keanggotaan-heading"
                className="mb-3 text-base font-semibold tracking-tight text-foreground"
              >
                Ringkasan Keanggotaan
              </h2>
              <div>
                <InfoRow
                  icon={UserCheck}
                  label="Keanggotaan"
                  value={keanggotaanSummary}
                />
                <InfoRow
                  icon={Building2}
                  label="Unit Organisasi"
                  value={unitOrganisasi}
                />
                <InfoRow
                  icon={MapPin}
                  label="Wilayah KTP (KTA)"
                  value={wilayahKtpLabel || null}
                />
                <InfoRow icon={MapPin} label="Domisili" value={domisili} />
                <InfoRow
                  icon={Layers}
                  label="Bidang Profesi"
                  value={bidangProfesiNama}
                />
                <InfoRow
                  icon={Briefcase}
                  label="Pekerjaan"
                  value={anggota.pekerjaanRef?.nama}
                />
                <InfoRow
                  icon={GraduationCap}
                  label="Pendidikan"
                  value={anggota.pendidikanRef?.nama}
                />
                <InfoRow
                  icon={Calendar}
                  label="Bergabung Sejak"
                  value={joinedDate}
                />
                {ktaActiveDate ? (
                  <InfoRow
                    icon={Clock}
                    label="KTA Aktif Sejak"
                    value={ktaActiveDate}
                  />
                ) : null}
                {approvedDate ? (
                  <InfoRow
                    icon={CheckCircle2}
                    label="Disetujui"
                    value={approvedDate}
                  />
                ) : null}
              </div>

              {/* Bidang tags tambahan */}
              {anggota.bidangStudiRef?.nama || anggota.bidangMinatRef?.nama ? (
                <div className="mt-4 border-t border-border/45 pt-4">
                  <p className="mb-2 text-xs font-medium text-foreground/65">
                    Bidang Keahlian &amp; Minat
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {anggota.bidangStudiRef?.nama ? (
                      <span className="rounded-full bg-dashboard-surface px-3 py-1 text-xs font-medium text-foreground">
                        {anggota.bidangStudiRef.nama}
                      </span>
                    ) : null}
                    {anggota.bidangMinatRef?.nama ? (
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary dark:bg-blue-500/15 dark:text-blue-300">
                        {anggota.bidangMinatRef.nama}
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </section>

            {/* Authenticity notice */}
            <aside
              aria-label="Keterangan Verifikasi"
              className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 dark:border-emerald-500/15 md:self-start"
            >
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-300">
                Dokumen digital resmi{" "}
                <span className="font-semibold">DPP PIKI</span>. Keaslian data
                diverifikasi langsung melalui pemindaian QR Code pada KTA
                anggota.
              </p>
            </aside>
          </motion.div>
        </div>
      </main>

      <MinimalFooter />
    </div>
  );
}
