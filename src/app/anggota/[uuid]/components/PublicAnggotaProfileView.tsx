"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Hash,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import type { PublicAnggotaProfile } from "@/hooks/api/usePublicAnggota";
import { PublicKtaCard } from "./PublicKtaCard";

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
    <div className="flex items-center justify-between gap-4 border-b border-border/40 py-2.5 last:border-0">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="text-[13.5px]">{label}</span>
      </div>
      <span
        className={
          mono
            ? "max-w-[58%] break-words text-right font-mono text-[13.5px] font-medium tabular-nums text-foreground"
            : "max-w-[58%] break-words text-right text-[13.5px] font-medium text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

export function PublicAnggotaProfileView({ anggota }: Props) {
  const isKtaActive = anggota.statusKta === "ACTIVE";
  const membership = resolveMembershipMeta(anggota.statusKeanggotaan);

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

  const wilayah =
    anggota.cabang?.namaCabang ??
    anggota.registrasi?.dpc ??
    anggota.kotaDomisili;

  return (
    <div className="min-h-dvh bg-dashboard-surface text-foreground">
      {/* Top Header */}
      <header className="sticky top-0 z-50 border-b border-black/[0.04] bg-card/90 backdrop-blur-md dark:border-transparent">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo1.png"
              alt="PIKI"
              width={32}
              height={32}
              className="shrink-0 object-contain"
            />
            <div className="flex flex-col">
              <span className="hidden text-[10px] uppercase tracking-widest text-muted-foreground sm:block">
                Persatuan Intelegensia Kristen Indonesia
              </span>
              <span className="text-sm font-semibold leading-tight text-foreground">
                DPP PIKI
              </span>
            </div>
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-primary">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold">Profil Resmi</span>
          </div>
        </div>
      </header>

      {/* Page Content */}
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 md:px-10">
        {/* Profile Identity Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-5 rounded-2xl border border-black/[0.04] bg-card p-5 dark:border-transparent sm:flex-row sm:items-center sm:p-6"
        >
          {/* Avatar */}
          <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-dashboard-surface">
            {anggota.profileImg ? (
              <Image
                src={anggota.profileImg}
                alt={anggota.namaLengkap}
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center bg-primary/10 text-xl font-bold text-primary">
                {initials}
              </div>
            )}
          </div>

          {/* Name + Status */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="text-lg font-bold leading-snug tracking-tight text-foreground sm:text-xl">
              {anggota.namaLengkap}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <StatusDotPill label={membership.label} tone={membership.tone} />
              {wilayah ? (
                <>
                  <span>·</span>
                  <span className="truncate">{wilayah}</span>
                </>
              ) : null}
            </div>
          </div>

          {/* Stats */}
          <div className="grid shrink-0 grid-cols-3 gap-5 border-t border-border/40 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-muted-foreground">
                No. Anggota
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                {anggota.noKta ?? "—"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-muted-foreground">
                Status KTA
              </span>
              <span className="mt-1">
                <StatusDotPill
                  label={isKtaActive ? "Aktif" : "Nonaktif"}
                  tone={isKtaActive ? "positive" : "neutral"}
                />
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-muted-foreground">
                Berlaku s/d
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                {isKtaActive ? "31 Des 2031" : "—"}
              </span>
            </div>
          </div>
        </motion.div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT — KTA Digital */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.06,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="lg:col-span-7 xl:col-span-8"
          >
            <div className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent md:p-8">
              <div className="mb-6 space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                  KTA Digital Resmi
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isKtaActive
                    ? "Kartu Tanda Anggota sudah aktif dan terverifikasi secara nasional."
                    : "Kartu Tanda Anggota sedang dalam proses verifikasi."}
                </p>
              </div>
              <div className="flex justify-center">
                <PublicKtaCard anggota={anggota} />
              </div>
            </div>
          </motion.div>

          {/* RIGHT — Info */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.12,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="space-y-5 lg:col-span-5 xl:col-span-4"
          >
            {/* Ringkasan Keanggotaan */}
            <div className="rounded-2xl border border-black/[0.04] bg-card p-5 dark:border-transparent sm:p-6">
              <h2 className="mb-3 text-base font-semibold tracking-tight text-foreground">
                Ringkasan Keanggotaan
              </h2>
              <div>
                <InfoRow
                  icon={Hash}
                  label="Nomor Anggota"
                  value={anggota.noKta}
                  mono
                />
                <InfoRow
                  icon={Building2}
                  label="Cabang / Wilayah"
                  value={wilayah}
                />
                <InfoRow
                  icon={MapPin}
                  label="Domisili"
                  value={
                    [anggota.kotaDomisili, anggota.provinsi]
                      .filter(Boolean)
                      .join(", ") || null
                  }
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

              {/* Bidang tags */}
              {anggota.bidangStudiRef?.nama || anggota.bidangMinatRef?.nama ? (
                <div className="mt-4 border-t border-border/40 pt-4">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Bidang Keahlian &amp; Profesi
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {anggota.bidangStudiRef?.nama ? (
                      <span className="rounded-full bg-dashboard-surface px-3 py-1 text-xs font-medium text-foreground">
                        {anggota.bidangStudiRef.nama}
                      </span>
                    ) : null}
                    {anggota.bidangMinatRef?.nama ? (
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                        {anggota.bidangMinatRef.nama}
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Authenticity notice */}
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/10 px-4 py-3.5 dark:border-transparent">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-300">
                Profil resmi yang diterbitkan oleh sistem informasi{" "}
                <span className="font-semibold">DPP PIKI</span>. Keasliannya
                terverifikasi melalui pemindaian QR Code pada KTA Digital.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Footer */}
        <p className="pb-4 pt-2 text-center text-xs text-muted-foreground">
          © DPP Persatuan Intelegensia Kristen Indonesia
        </p>
      </div>
    </div>
  );
}
