"use client";

import React, { useState } from "react";
import { AlertCircle, Shield } from "lucide-react";
import { FaFacebook, FaInstagram } from "react-icons/fa";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SkeletonFormSections } from "@/components/ui/skeleton-presets";
import {
  DashboardDetailSheet,
  DetailField,
  DetailSection,
  StatusDotPill,
  drawerGhostButtonClass,
  type StatusPillTone,
} from "@/components/dashboard/ui/dashboard-sheet";
import {
  getSumberPendaftaranMeta,
  useGetAnggotaDetail,
} from "@/hooks/api/useAnggota";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { hasPermission, isSuperAdmin } from "@/lib/rbac";
import { AssignAdminCabangDialog } from "./AssignAdminCabangDialog";

interface AnggotaDetailModalProps {
  uuid: string | null;
  onClose: () => void;
}

interface StrukturDPP {
  jabatan?: { namaJabatan: string };
  bidang?: { namaBidang: string };
  periode?: { tahunMulai: string | number; tahunSelesai: string | number };
}

function getInitials(name?: string) {
  if (!name) return "A";
  return (
    name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "A"
  );
}

function formatDate(dateString?: string | null) {
  if (!dateString) return "-";
  try {
    return format(new Date(dateString), "dd MMMM yyyy", { locale: localeId });
  } catch {
    return dateString;
  }
}

function formatMembershipStatus(status?: string | null): {
  label: string;
  tone: StatusPillTone;
} {
  if (status === "ACTIVE") {
    return { label: "Keanggotaan Aktif", tone: "positive" };
  }
  if (status === "MEMBER") {
    return { label: "Anggota", tone: "info" };
  }
  if (status === "INACTIVE" || status === "SUSPENDED") {
    return { label: "Non-Aktif", tone: "warning" };
  }
  return { label: status || "Pending", tone: "neutral" };
}

function formatKtaStatus(status?: string | null): {
  label: string;
  tone: StatusPillTone;
} {
  if (status === "ACTIVE") {
    return { label: "Aktif", tone: "positive" };
  }
  if (status === "INACTIVE") {
    return { label: "Non-Aktif", tone: "warning" };
  }
  return { label: status || "Belum Terbit", tone: "neutral" };
}

function formatVerificationStatus(status?: string | null): {
  label: string;
  tone: StatusPillTone;
} {
  if (!status) return { label: "Menunggu", tone: "warning" };
  if (status === "APPROVED_DPC") {
    return { label: "Disetujui DPC", tone: "info" };
  }
  if (status === "APPROVED_DPD") {
    return { label: "Disetujui DPD", tone: "info" };
  }
  if (status === "APPROVED_DPP" || status === "APPROVED") {
    return { label: "Disetujui DPP", tone: "positive" };
  }
  if (status === "REJECTED") {
    return { label: "Ditolak", tone: "danger" };
  }
  if (status.startsWith("PENDING") || status === "BYPASSED_TO_DPD") {
    return { label: "Menunggu Verifikasi", tone: "warning" };
  }
  return { label: status.replace(/_/g, " "), tone: "neutral" };
}

export function AnggotaDetailModal({ uuid, onClose }: AnggotaDetailModalProps) {
  const { user } = useCurrentUser();
  const canAssignAdmin =
    isSuperAdmin(user) || hasPermission(user, "AKUN_UPDATE");
  const { data, isLoading, error } = useGetAnggotaDetail(uuid);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);

  // Backend might return { data: ... } or just the object itself
  const fetchedAnggota =
    data?.success !== undefined && data?.data !== undefined ? data.data : data;

  // Simpan snapshot terakhir agar isi drawer tetap tampil mulus selama animasi close berjalan
  const [cachedAnggota, setCachedAnggota] =
    useState<typeof fetchedAnggota>(fetchedAnggota);
  if (fetchedAnggota && fetchedAnggota !== cachedAnggota) {
    setCachedAnggota(fetchedAnggota);
  }

  const isOpen = Boolean(uuid);
  const anggota = fetchedAnggota ?? cachedAnggota;
  const showLoading = isOpen && isLoading;
  const showError = isOpen && !isLoading && (Boolean(error) || !fetchedAnggota);

  const membershipMeta = anggota
    ? formatMembershipStatus(anggota.statusKeanggotaan)
    : null;
  const ktaMeta = anggota ? formatKtaStatus(anggota.statusKta) : null;
  const verifikasiMeta = anggota
    ? formatVerificationStatus(anggota.registrasi?.statusVerifikasi)
    : null;

  const footerActions =
    !showLoading && !showError && anggota ? (
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {canAssignAdmin && anggota.akun ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAssignDialogOpen(true)}
              className="min-h-11 sm:min-h-10 w-full sm:w-auto gap-2 rounded-xl bg-primary/[0.08] px-4 text-[13.5px] font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500 dark:hover:text-white cursor-pointer"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Tugaskan Admin Wilayah</span>
            </Button>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className={drawerGhostButtonClass}
        >
          Tutup
        </Button>
      </div>
    ) : undefined;

  return (
    <>
      <DashboardDetailSheet
        open={isOpen}
        onOpenChange={(open) => !open && onClose()}
        size="lg"
        title="Detail Informasi Anggota"
        description={
          showLoading
            ? "Memuat profil dan data keanggotaan..."
            : showError
              ? undefined
              : "Profil lengkap, status keanggotaan, dan riwayat verifikasi KTA digital."
        }
        headerExtra={
          !showLoading && !showError && anggota && membershipMeta ? (
            <div className="flex flex-col gap-3.5 rounded-2xl bg-dashboard-surface/80 p-4 dark:bg-muted/40 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar className="h-14 w-14 shrink-0 border border-black/[0.06] dark:border-transparent">
                  <AvatarImage
                    src={anggota.profileImg || ""}
                    alt={anggota.namaLengkap}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-card text-base font-semibold text-foreground/85">
                    {getInitials(anggota.namaLengkap)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <h2 className="truncate text-base font-semibold text-foreground">
                      {anggota.namaLengkap}
                    </h2>
                    {anggota.namaPanggil && (
                      <span className="text-xs text-muted-foreground">
                        ({anggota.namaPanggil})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusDotPill
                      label={membershipMeta.label}
                      tone={membershipMeta.tone}
                    />
                    {anggota.noKta && (
                      <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                        {anggota.noKta}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : undefined
        }
        footer={footerActions}
      >
        {showLoading ? (
          <SkeletonFormSections sections={3} label="Memuat detail anggota…" />
        ) : showError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-2.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Gagal memuat detail anggota
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Silakan tutup panel ini dan coba buka kembali beberapa saat lagi.
            </p>
          </div>
        ) : anggota && ktaMeta && verifikasiMeta ? (
          <div className="space-y-6">
          {/* 1. Ringkasan KTA (Quick Facts) */}
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-dashboard-surface/75 p-4 dark:bg-dashboard-surface space-y-1">
              <dt className="text-xs font-medium text-foreground/65">
                NIA / Nomor KTA
              </dt>
              <dd className="font-mono text-[13.5px] font-semibold tabular-nums text-foreground">
                {anggota.noKta || "Belum terbit"}
              </dd>
            </div>
            <div className="rounded-2xl bg-dashboard-surface/75 p-4 dark:bg-dashboard-surface space-y-1.5">
              <dt className="text-xs font-medium text-foreground/65">Status KTA</dt>
              <dd>
                <StatusDotPill label={ktaMeta.label} tone={ktaMeta.tone} />
              </dd>
            </div>
            <div className="rounded-2xl bg-dashboard-surface/75 p-4 dark:bg-dashboard-surface space-y-1">
              <dt className="text-xs font-medium text-foreground/65">Angkatan</dt>
              <dd className="font-mono text-[13.5px] font-semibold tabular-nums text-foreground">
                {anggota.angkatan || "-"}
              </dd>
            </div>
          </dl>

          {/* Bio singkat jika ada */}
          {anggota.bio && (
            <DetailSection title="Tentang">
              <p className="text-[13.5px] leading-relaxed text-foreground/85">
                {anggota.bio}
              </p>
            </DetailSection>
          )}

          {/* 2. Data Organisasi & Pendaftaran */}
          <DetailSection title="Organisasi & Pendaftaran">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField
                label="Cabang / DPC"
                value={
                  anggota.cabang?.namaCabang || anggota.registrasi?.dpc || "-"
                }
              />
              <DetailField
                label="Provinsi / DPD"
                value={
                  anggota.cabang?.provinsi || anggota.registrasi?.dpd || "-"
                }
              />
              <DetailField
                label="Terdaftar Sejak"
                value={formatDate(anggota.tglAktivasiKta)}
                mono
              />
              <DetailField
                label="Sumber Pendaftaran"
                value={
                  getSumberPendaftaranMeta(
                    anggota.sumberPendaftaran ||
                      anggota.registrasi?.sumberPendaftaran,
                  ).label
                }
              />
              {anggota.importBatch && (
                <DetailField
                  label="Batch Import"
                  value={`${anggota.importBatch.fileName} (#${String(anggota.importBatch.id).slice(0, 8)})`}
                  className="sm:col-span-2"
                />
              )}
              {anggota.registrasi && (
                <DetailField
                  label="Status Verifikasi"
                  value={
                    <StatusDotPill
                      label={verifikasiMeta.label}
                      tone={verifikasiMeta.tone}
                      className="mt-0.5"
                    />
                  }
                />
              )}
            </dl>
          </DetailSection>

          {/* 3. Informasi Pribadi & Kontak */}
          <DetailSection title="Informasi Pribadi & Kontak">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField label="Alamat Email" value={anggota.akun?.email} />
              <DetailField label="No. WhatsApp" value={anggota.noWa} mono />
              <DetailField
                label="Tempat, Tanggal Lahir"
                value={`${anggota.tempatLahir || "-"}, ${formatDate(anggota.tanggalLahir)}`}
              />
              <DetailField
                label="Provinsi / Kota Domisili"
                value={`${anggota.provinsi || "-"} / ${anggota.kotaDomisili || "-"}`}
              />
              <DetailField
                label="Alamat Domisili"
                value={anggota.alamat}
                className="sm:col-span-2"
              />
            </dl>

            {(anggota.instagram || anggota.facebook) && (
              <div className="mt-4 flex flex-wrap gap-4 border-t border-border/50 pt-3.5 text-[13px] text-muted-foreground">
                {anggota.instagram && (
                  <span className="inline-flex items-center gap-1.5">
                    <FaInstagram className="h-4 w-4 text-foreground/75" aria-hidden="true" />
                    @{anggota.instagram.replace("@", "")}
                  </span>
                )}
                {anggota.facebook && (
                  <span className="inline-flex items-center gap-1.5">
                    <FaFacebook className="h-4 w-4 text-foreground/75" aria-hidden="true" />
                    {anggota.facebook}
                  </span>
                )}
              </div>
            )}
          </DetailSection>

          {/* 4. Kualifikasi & Minat */}
          <DetailSection title="Kualifikasi & Minat">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
              <DetailField
                label="Pendidikan Terakhir"
                value={
                  anggota.pendidikanRef?.nama ||
                  anggota.registrasi?.tingkatPendidikan ||
                  "-"
                }
              />
              <DetailField
                label="Pekerjaan"
                value={
                  anggota.pekerjaanRef?.nama ||
                  anggota.registrasi?.pekerjaan ||
                  "-"
                }
              />
              <DetailField
                label="Bidang Minat"
                value={
                  anggota.bidangMinatRef?.nama ||
                  anggota.registrasi?.minatBidang ||
                  "-"
                }
              />
            </dl>
          </DetailSection>

          {/* 5. Riwayat Validasi Keanggotaan */}
          {anggota.registrasi && (
            <DetailSection title="Validasi Keanggotaan">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                <DetailField
                  label="Tanggal Rekomendasi DPC"
                  value={formatDate(anggota.registrasi.tglVerifikasi)}
                  mono
                />
                <DetailField
                  label="Tanggal Pengesahan DPP"
                  value={formatDate(anggota.registrasi.tglPersetujuanPdp)}
                  mono
                />
                <DetailField
                  label="Catatan Verifikasi"
                  value={anggota.registrasi.catatanVerifikasi || "-"}
                  className="sm:col-span-2"
                />
              </dl>
            </DetailSection>
          )}

          {/* 6. Kepengurusan DPP (jika ada) */}
          {anggota.strukturDPP && anggota.strukturDPP.length > 0 && (
            <DetailSection title="Kepengurusan DPP">
              <ul className="space-y-2.5">
                {anggota.strukturDPP.map(
                  (struktur: StrukturDPP, idx: number) => (
                    <li
                      key={idx}
                      className="flex flex-col justify-between gap-2 rounded-xl bg-card p-3.5 border border-black/[0.04] dark:border-transparent sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-foreground">
                          {struktur.jabatan?.namaJabatan || "Jabatan"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {struktur.bidang?.namaBidang || "Bidang"}
                        </p>
                      </div>
                      <span className="w-fit shrink-0 rounded-full bg-dashboard-surface px-3 py-1 font-mono text-xs font-medium tabular-nums text-foreground/80 dark:bg-muted">
                        Periode {struktur.periode?.tahunMulai}–
                        {struktur.periode?.tahunSelesai}
                      </span>
                    </li>
                  ),
                )}
              </ul>
            </DetailSection>
          )}
        </div>
        ) : null}
      </DashboardDetailSheet>

      {/* Focused Center Modal untuk Penetapan Akses Wilayah / Cabang */}
      {canAssignAdmin && anggota && (
        <AssignAdminCabangDialog
          open={assignDialogOpen}
          onOpenChange={setAssignDialogOpen}
          anggota={anggota}
        />
      )}
    </>
  );
}
