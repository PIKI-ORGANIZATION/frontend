"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, Check, Loader2, Pencil, Shield } from "lucide-react";
import { FaFacebook, FaInstagram } from "react-icons/fa";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker-field";
import { FormAlert } from "@/components/ui/form-alert";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SkeletonFormSections } from "@/components/ui/skeleton-presets";
import {
  DashboardDetailSheet,
  DetailField,
  DetailSection,
  StatusDotPill,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
  type StatusPillTone,
} from "@/components/dashboard/ui/dashboard-sheet";
import {
  getSumberPendaftaranMeta,
  useGetAnggotaDetail,
  useUpdateAnggota,
} from "@/hooks/api/useAnggota";
import {
  usePublicMasterPekerjaan,
  usePublicMasterPendidikan,
} from "@/hooks/api/useBidangProfesi";
import {
  useMasterKabupaten,
  useMasterProvinsi,
} from "@/hooks/api/useWilayah";
import {
  formatKeanggotaanSummary,
  formatUnitOrganisasiLabel,
  resolveKtaWilayahLabel,
  type JenisPengajuan,
  type TingkatKeanggotaan,
} from "@/lib/kta-display";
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

function toLocalYmd(iso?: string | null): string {
  if (!iso) return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(iso);
  if (match) return match[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function AnggotaDetailModal({ uuid, onClose }: AnggotaDetailModalProps) {
  const { user } = useCurrentUser();
  const canAssignAdmin =
    isSuperAdmin(user) || hasPermission(user, "AKUN_UPDATE");
  const canEditDemografi =
    isSuperAdmin(user) ||
    hasPermission(user, "ANGGOTA_UPDATE") ||
    hasPermission(user, "SENIOR_UPDATE");
  const { data, isLoading, error } = useGetAnggotaDetail(uuid);
  const updateAnggota = useUpdateAnggota();
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);

  const [editingUuid, setEditingUuid] = useState<string | null>(null);
  const [draftPendidikanUuid, setDraftPendidikanUuid] = useState("");
  const [draftPekerjaanUuid, setDraftPekerjaanUuid] = useState("");
  const [draftTanggalLahir, setDraftTanggalLahir] = useState("");
  const [draftJenisPengajuan, setDraftJenisPengajuan] =
    useState<JenisPengajuan>("ANGGOTA");
  const [draftTingkatKeanggotaan, setDraftTingkatKeanggotaan] =
    useState<TingkatKeanggotaan>("DPC");
  const [draftKodeProvinsiKtp, setDraftKodeProvinsiKtp] = useState("");
  const [draftProvinsiKtp, setDraftProvinsiKtp] = useState("");
  const [draftKodeKabupatenKtp, setDraftKodeKabupatenKtp] = useState("");
  const [draftKabupatenKotaKtp, setDraftKabupatenKotaKtp] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);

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
  const isEditingDemografi = Boolean(
    isOpen && anggota?.uuid && editingUuid === anggota.uuid,
  );
  const showLoading = isOpen && isLoading;
  const showError = isOpen && !isLoading && (Boolean(error) || !fetchedAnggota);

  const { data: pendidikanList = [], isLoading: isLoadingPendidikan } =
    usePublicMasterPendidikan({ enabled: isEditingDemografi });
  const { data: pekerjaanList = [], isLoading: isLoadingPekerjaan } =
    usePublicMasterPekerjaan({ enabled: isEditingDemografi });
  const provinsiKtpQuery = useMasterProvinsi();
  const kabupatenKtpQuery = useMasterKabupaten(
    isEditingDemografi && draftKodeProvinsiKtp
      ? draftKodeProvinsiKtp
      : undefined,
  );
  const isUserSuperAdmin = isSuperAdmin(user);

  const provinsiKtpOptions = useMemo(
    () =>
      (provinsiKtpQuery.data ?? []).map((p) => ({
        value: p.kode_provinsi,
        label: p.nama_provinsi,
        searchKey: `${p.nama_provinsi} ${p.kode_provinsi}`,
      })),
    [provinsiKtpQuery.data],
  );

  const kabupatenKtpOptions = useMemo(
    () =>
      (kabupatenKtpQuery.data ?? []).map((k) => ({
        value: k.kode_kabupaten,
        label: k.nama_kabupaten,
        searchKey: `${k.nama_kabupaten} ${k.kode_kabupaten}`,
      })),
    [kabupatenKtpQuery.data],
  );

  const pendidikanOptions = useMemo(
    () => [
      { value: "__CLEAR__", label: "Belum diisi" },
      ...pendidikanList.map((item) => ({
        value: item.uuid,
        label: item.nama,
      })),
    ],
    [pendidikanList],
  );

  const pekerjaanOptions = useMemo(
    () => [
      { value: "__CLEAR__", label: "Belum diisi" },
      ...pekerjaanList.map((item) => ({
        value: item.uuid,
        label: item.nama,
        subLabel: item.bidangProfesi?.nama ?? undefined,
        searchKey: `${item.nama} ${item.bidangProfesi?.nama ?? ""}`,
      })),
    ],
    [pekerjaanList],
  );

  const todayMax = useMemo(() => new Date(), []);
  const defaultBirthMonth = useMemo(() => new Date(1995, 0, 1), []);

  const handleStartEditDemografi = () => {
    if (!anggota?.uuid) return;
    setDraftPendidikanUuid(anggota.pendidikanUuid || "");
    setDraftPekerjaanUuid(anggota.pekerjaanUuid || "");
    setDraftTanggalLahir(toLocalYmd(anggota.tanggalLahir));
    const initJenis: JenisPengajuan =
      anggota.jenisPengajuan === "PENGURUS" ||
      anggota.registrasi?.jenisPengajuan === "PENGURUS"
        ? "PENGURUS"
        : "ANGGOTA";
    const rawTingkat =
      anggota.tingkatKeanggotaan || anggota.registrasi?.tingkatKeanggotaan;
    const initTingkat: TingkatKeanggotaan =
      rawTingkat === "DPP" || rawTingkat === "DPD" ? rawTingkat : "DPC";
    setDraftJenisPengajuan(initJenis);
    setDraftTingkatKeanggotaan(initTingkat);
    setDraftKodeProvinsiKtp(
      anggota.kodeProvinsiKtp || anggota.registrasi?.kodeProvinsiKtp || "",
    );
    setDraftProvinsiKtp(
      anggota.provinsiKtp || anggota.registrasi?.provinsiKtp || "",
    );
    setDraftKodeKabupatenKtp(
      anggota.kodeKabupatenKtp || anggota.registrasi?.kodeKabupatenKtp || "",
    );
    setDraftKabupatenKotaKtp(
      anggota.kabupatenKotaKtp || anggota.registrasi?.kabupatenKotaKtp || "",
    );
    setSaveError(null);
    setEditingUuid(anggota.uuid);
  };

  const handleSaveDemografi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!anggota?.uuid) return;
    setSaveError(null);

    if (draftTingkatKeanggotaan === "DPD" && draftJenisPengajuan === "ANGGOTA") {
      setSaveError(
        "Tingkat DPD khusus untuk Pengurus. Pilih Pengurus atau ubah tingkat ke DPC/DPP.",
      );
      return;
    }

    updateAnggota.mutate(
      {
        uuid: anggota.uuid,
        payload: {
          pendidikanUuid: draftPendidikanUuid || null,
          pekerjaanUuid: draftPekerjaanUuid || null,
          tanggalLahir: draftTanggalLahir || null,
          jenisPengajuan: draftJenisPengajuan,
          tingkatKeanggotaan: draftTingkatKeanggotaan,
          kodeProvinsiKtp: draftKodeProvinsiKtp || null,
          provinsiKtp: draftProvinsiKtp || null,
          kodeKabupatenKtp: draftKodeKabupatenKtp || null,
          kabupatenKotaKtp: draftKabupatenKotaKtp || null,
        },
      },
      {
        onSuccess: () => {
          toast.success("Data keanggotaan, wilayah KTP, dan demografi diperbarui.");
          setEditingUuid(null);
        },
        onError: (err) => {
          const message =
            err instanceof Error
              ? err.message
              : "Gagal menyimpan perubahan data anggota.";
          setSaveError(message);
          toast.error(message);
        },
      },
    );
  };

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
        onOpenChange={(open) => {
          if (!open) {
            setEditingUuid(null);
            setSaveError(null);
            onClose();
          }
        }}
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
                label="Pengajuan & Tingkat"
                value={formatKeanggotaanSummary({
                  jenisPengajuan:
                    anggota.jenisPengajuan ?? anggota.registrasi?.jenisPengajuan,
                  tingkatKeanggotaan:
                    anggota.tingkatKeanggotaan ??
                    anggota.registrasi?.tingkatKeanggotaan,
                })}
              />
              <DetailField
                label="Unit Organisasi"
                value={formatUnitOrganisasiLabel({
                  tingkatKeanggotaan:
                    anggota.tingkatKeanggotaan ??
                    anggota.registrasi?.tingkatKeanggotaan,
                  cabangNama: anggota.cabang?.namaCabang,
                  dpc: anggota.registrasi?.dpc,
                  dpd: anggota.registrasi?.dpd,
                })}
              />
              <DetailField
                label="Wilayah KTP (Tercetak di KTA)"
                value={
                  [
                    resolveKtaWilayahLabel({
                      kabupatenKotaKtp:
                        anggota.kabupatenKotaKtp ||
                        anggota.registrasi?.kabupatenKotaKtp,
                      alamatKtp:
                        anggota.alamatKtp || anggota.registrasi?.alamatKtp,
                      kotaDomisili: anggota.kotaDomisili,
                      dpc: anggota.registrasi?.dpc,
                      cabangNama: anggota.cabang?.namaCabang,
                      fallback: "",
                    }),
                    anggota.provinsiKtp || anggota.registrasi?.provinsiKtp,
                  ]
                    .filter(Boolean)
                    .join(", ") || "-"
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

          {/* 4. Kualifikasi & Demografi */}
          <DetailSection
            title="Kualifikasi & Demografi"
            action={
              canEditDemografi && !isEditingDemografi ? (
                <button
                  type="button"
                  onClick={handleStartEditDemografi}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400 dark:hover:bg-blue-500/15"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  <span>Lengkapi / Ubah</span>
                </button>
              ) : null
            }
          >
            {isEditingDemografi ? (
              <form onSubmit={handleSaveDemografi} className="space-y-4">
                {saveError ? (
                  <FormAlert
                    variant="error"
                    title="Gagal menyimpan perubahan"
                    message={saveError}
                    onDismiss={() => setSaveError(null)}
                  />
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="detail-pendidikan"
                      className="text-xs font-medium text-foreground"
                    >
                      Pendidikan Terakhir
                    </Label>
                    <SearchableSelect
                      id="detail-pendidikan"
                      value={draftPendidikanUuid}
                      onValueChange={(val) =>
                        setDraftPendidikanUuid(val === "__CLEAR__" ? "" : val)
                      }
                      options={pendidikanOptions}
                      disabled={isLoadingPendidikan || updateAnggota.isPending}
                      placeholder={
                        isLoadingPendidikan
                          ? "Memuat pendidikan..."
                          : "Pilih pendidikan terakhir"
                      }
                      searchPlaceholder="Cari jenjang pendidikan..."
                      emptyMessage="Jenjang pendidikan tidak ditemukan."
                      triggerClassName="h-10 w-full rounded-xl border-transparent bg-card px-3.5 text-[13.5px] hover:bg-card/80 dark:bg-card"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="detail-pekerjaan"
                      className="text-xs font-medium text-foreground"
                    >
                      Pekerjaan
                    </Label>
                    <SearchableSelect
                      id="detail-pekerjaan"
                      value={draftPekerjaanUuid}
                      onValueChange={(val) =>
                        setDraftPekerjaanUuid(val === "__CLEAR__" ? "" : val)
                      }
                      options={pekerjaanOptions}
                      disabled={isLoadingPekerjaan || updateAnggota.isPending}
                      placeholder={
                        isLoadingPekerjaan
                          ? "Memuat pekerjaan..."
                          : "Pilih pekerjaan"
                      }
                      searchPlaceholder="Cari pekerjaan atau bidang profesi..."
                      emptyMessage="Pekerjaan belum tersedia."
                      triggerClassName="h-10 w-full rounded-xl border-transparent bg-card px-3.5 text-[13.5px] hover:bg-card/80 dark:bg-card"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-medium text-foreground">
                      Tanggal Lahir
                    </Label>
                    <DatePickerField
                      value={draftTanggalLahir}
                      onChange={setDraftTanggalLahir}
                      placeholder="Pilih tanggal lahir"
                      startYear={1940}
                      endYear={todayMax.getFullYear()}
                      maxDate={todayMax}
                      defaultMonth={defaultBirthMonth}
                      monthStyle="long"
                      disabled={updateAnggota.isPending}
                    />
                  </div>

                  {/* Koreksi Keanggotaan (Jenis + Tingkat) */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="detail-jenis-pengajuan"
                      className="text-xs font-medium text-foreground"
                    >
                      Jenis Pengajuan
                    </Label>
                    <SearchableSelect
                      id="detail-jenis-pengajuan"
                      value={draftJenisPengajuan}
                      onValueChange={(val) => {
                        const next = (val === "PENGURUS" ? "PENGURUS" : "ANGGOTA") as JenisPengajuan;
                        setDraftJenisPengajuan(next);
                        if (next === "ANGGOTA" && draftTingkatKeanggotaan === "DPD") {
                          setDraftTingkatKeanggotaan("DPC");
                        }
                      }}
                      options={[
                        { value: "ANGGOTA", label: "Anggota" },
                        { value: "PENGURUS", label: "Pengurus" },
                      ]}
                      disabled={updateAnggota.isPending}
                      placeholder="Pilih jenis pengajuan"
                      triggerClassName="h-10 w-full rounded-xl border-transparent bg-card px-3.5 text-[13.5px] hover:bg-card/80 dark:bg-card"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="detail-tingkat-keanggotaan"
                      className="text-xs font-medium text-foreground"
                    >
                      Tingkat Keanggotaan
                    </Label>
                    <SearchableSelect
                      id="detail-tingkat-keanggotaan"
                      value={draftTingkatKeanggotaan}
                      onValueChange={(val) => {
                        if (val === "DPP" || val === "DPD" || val === "DPC") {
                          setDraftTingkatKeanggotaan(val);
                        }
                      }}
                      options={[
                        ...(isUserSuperAdmin
                          ? [{ value: "DPP", label: "DPP (Pusat)" }]
                          : []),
                        ...(draftJenisPengajuan === "PENGURUS"
                          ? [{ value: "DPD", label: "DPD (Provinsi - Pengurus)" }]
                          : []),
                        { value: "DPC", label: "DPC (Kabupaten / Kota)" },
                      ]}
                      disabled={updateAnggota.isPending}
                      placeholder="Pilih tingkat"
                      triggerClassName="h-10 w-full rounded-xl border-transparent bg-card px-3.5 text-[13.5px] hover:bg-card/80 dark:bg-card"
                    />
                  </div>

                  {/* Koreksi Wilayah KTP (Tercetak di KTA) */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="detail-provinsi-ktp"
                      className="text-xs font-medium text-foreground"
                    >
                      Provinsi KTP
                    </Label>
                    <SearchableSelect
                      id="detail-provinsi-ktp"
                      value={draftKodeProvinsiKtp}
                      onValueChange={(kodeProv) => {
                        const found = provinsiKtpQuery.data?.find(
                          (p) => p.kode_provinsi === kodeProv,
                        );
                        setDraftKodeProvinsiKtp(kodeProv);
                        setDraftProvinsiKtp(found?.nama_provinsi || "");
                        setDraftKodeKabupatenKtp("");
                        setDraftKabupatenKotaKtp("");
                      }}
                      options={provinsiKtpOptions}
                      disabled={provinsiKtpQuery.isLoading || updateAnggota.isPending}
                      placeholder={
                        draftProvinsiKtp || "Pilih provinsi sesuai KTP"
                      }
                      searchPlaceholder="Cari provinsi KTP..."
                      emptyMessage="Provinsi tidak ditemukan."
                      triggerClassName="h-10 w-full rounded-xl border-transparent bg-card px-3.5 text-[13.5px] hover:bg-card/80 dark:bg-card"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="detail-kabupaten-ktp"
                      className="text-xs font-medium text-foreground"
                    >
                      Kabupaten / Kota KTP (KTA)
                    </Label>
                    <SearchableSelect
                      id="detail-kabupaten-ktp"
                      value={draftKodeKabupatenKtp}
                      onValueChange={(kodeKab) => {
                        const found = kabupatenKtpQuery.data?.find(
                          (k) => k.kode_kabupaten === kodeKab,
                        );
                        setDraftKodeKabupatenKtp(kodeKab);
                        setDraftKabupatenKotaKtp(found?.nama_kabupaten || "");
                      }}
                      options={kabupatenKtpOptions}
                      disabled={
                        !draftKodeProvinsiKtp ||
                        kabupatenKtpQuery.isLoading ||
                        updateAnggota.isPending
                      }
                      placeholder={
                        !draftKodeProvinsiKtp
                          ? draftKabupatenKotaKtp || "Pilih provinsi KTP dulu"
                          : "Pilih kabupaten / kota KTP"
                      }
                      searchPlaceholder="Cari kabupaten / kota KTP..."
                      emptyMessage="Kabupaten/kota tidak ditemukan."
                      triggerClassName="h-10 w-full rounded-xl border-transparent bg-card px-3.5 text-[13.5px] hover:bg-card/80 dark:bg-card"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={updateAnggota.isPending}
                    onClick={() => {
                      setEditingUuid(null);
                      setSaveError(null);
                    }}
                    className={drawerGhostButtonClass}
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateAnggota.isPending}
                    className={drawerPrimaryButtonClass}
                  >
                    {updateAnggota.isPending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="size-4" aria-hidden="true" />
                    )}
                    <span>
                      {updateAnggota.isPending
                        ? "Menyimpan..."
                        : "Simpan Data"}
                    </span>
                  </Button>
                </div>
              </form>
            ) : (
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
                  label="Bidang Profesi / Minat"
                  value={
                    anggota.pekerjaanRef?.bidangProfesi?.nama ||
                    anggota.bidangMinatRef?.nama ||
                    anggota.registrasi?.minatBidang ||
                    "-"
                  }
                />
              </dl>
            )}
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
