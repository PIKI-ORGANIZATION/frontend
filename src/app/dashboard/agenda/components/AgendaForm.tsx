"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Loader2,
  Save,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateTimePickerField } from "@/components/ui/date-time-picker-field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CmsThumbnailField } from "@/components/dashboard/ui/cms-thumbnail-field";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardSurfaceCard,
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  formatCabangSubLabel,
  useCabangList,
} from "@/features/wilayah/hooks/useWilayah";
import { useCreateAgenda, useUpdateAgenda } from "@/hooks/api/useAgenda";
import { useAdminProgramKerjaList } from "@/hooks/api/useProgramKerja";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  emptyToNull,
  extractCmsErrorMessage,
  extractCmsFieldErrors,
} from "@/lib/cms";
import { resolveAgendaCmsAccess } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type {
  Agenda,
  JenisKegiatan,
  StatusAgenda,
  StatusPublikasi,
} from "@/types/cms";
import {
  JENIS_KEGIATAN_META,
  STATUS_AGENDA_OPTIONS,
  isValidHttpUrl,
  slugifyAgendaName,
} from "./agenda.constants";

const NewsEditor = dynamic(
  () => import("@/components/news/NewsEditor").then((mod) => mod.NewsEditor),
  {
    ssr: false,
    loading: () => <Skeleton className="h-72 w-full rounded-xl" />,
  },
);

type ValidatedField =
  | "namaAgenda"
  | "slug"
  | "tanggalMulai"
  | "tanggalSelesai"
  | "linkLokasi"
  | "linkMeeting"
  | "linkPendaftaran";

type FieldErrorMap = Partial<Record<ValidatedField, string>>;

const FIELD_ORDER: ValidatedField[] = [
  "namaAgenda",
  "slug",
  "tanggalMulai",
  "tanggalSelesai",
  "linkLokasi",
  "linkMeeting",
  "linkPendaftaran",
];

const FIELD_ELEMENT_ID: Record<ValidatedField, string> = {
  namaAgenda: "agenda-nama",
  slug: "agenda-slug",
  tanggalMulai: "agenda-mulai",
  tanggalSelesai: "agenda-selesai",
  linkLokasi: "agenda-link-lokasi",
  linkMeeting: "agenda-link-meeting",
  linkPendaftaran: "agenda-link-pendaftaran",
};

const JENIS_LIST: JenisKegiatan[] = ["OFFLINE", "ONLINE", "HYBRID"];

const STATUS_PUBLIKASI_ITEMS: Record<StatusPublikasi, string> = {
  DRAFT: "Draf",
  PUBLISHED: "Tayang",
  ARCHIVED: "Arsip",
};

const STATUS_AGENDA_ITEMS: Record<StatusAgenda, string> = {
  SEGERA: "Segera",
  BERLANGSUNG: "Berlangsung",
  SELESAI: "Selesai",
  DITUNDA: "Ditunda",
  DIBATALKAN: "Dibatalkan",
};

function validateAgendaFields(values: {
  namaAgenda: string;
  slug: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  jenisKegiatan: JenisKegiatan;
  linkLokasi: string;
  linkMeeting: string;
  linkPendaftaran: string;
}): FieldErrorMap {
  const errors: FieldErrorMap = {};

  if (values.namaAgenda.trim().length < 3) {
    errors.namaAgenda = "Masukkan nama agenda minimal 3 karakter.";
  }

  const trimmedSlug = values.slug.trim();
  if (trimmedSlug && !/^[a-z0-9-]{3,140}$/.test(trimmedSlug)) {
    errors.slug =
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung (3–140 karakter).";
  }

  if (!values.tanggalMulai) {
    errors.tanggalMulai = "Pilih tanggal dan jam mulai kegiatan.";
  }

  if (values.tanggalMulai && values.tanggalSelesai) {
    const startMs = new Date(values.tanggalMulai).getTime();
    const endMs = new Date(values.tanggalSelesai).getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs < startMs) {
      errors.tanggalSelesai =
        "Waktu selesai harus sama dengan atau setelah waktu mulai.";
    }
  }

  if (
    (values.jenisKegiatan === "OFFLINE" || values.jenisKegiatan === "HYBRID") &&
    values.linkLokasi.trim() &&
    !isValidHttpUrl(values.linkLokasi)
  ) {
    errors.linkLokasi =
      "Masukkan tautan URL valid yang diawali http:// atau https://.";
  }

  if (
    (values.jenisKegiatan === "ONLINE" || values.jenisKegiatan === "HYBRID") &&
    values.linkMeeting.trim() &&
    !isValidHttpUrl(values.linkMeeting)
  ) {
    errors.linkMeeting =
      "Masukkan tautan meeting valid yang diawali http:// atau https://.";
  }

  if (
    values.linkPendaftaran.trim() &&
    !isValidHttpUrl(values.linkPendaftaran)
  ) {
    errors.linkPendaftaran =
      "Masukkan tautan pendaftaran valid yang diawali http:// atau https://.";
  }

  return errors;
}

function FieldErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-xs leading-snug text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

interface AgendaFormProps {
  mode: "create" | "edit";
  initial?: Agenda;
}

export function AgendaForm({ mode, initial }: AgendaFormProps) {
  const router = useRouter();
  const alertRef = useRef<HTMLDivElement>(null);
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveAgendaCmsAccess(user), [user]);

  const createAgenda = useCreateAgenda();
  const updateAgenda = useUpdateAgenda();

  const programQuery = useAdminProgramKerjaList(
    { pageSize: 100, fixed: "all" },
    { enabled: isReady },
  );
  const cabangQuery = useCabangList({
    mode: "dropdown",
    pageSize: 500,
    enabled: isReady && access.canSelectCabang,
  });

  const programList = useMemo(
    () => programQuery.data?.items ?? [],
    [programQuery.data?.items],
  );
  const cabangList = useMemo(() => cabangQuery.data ?? [], [cabangQuery.data]);

  const [namaAgenda, setNamaAgenda] = useState(initial?.namaAgenda ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [penyelenggara, setPenyelenggara] = useState(
    initial?.penyelenggara ?? "",
  );
  const [tanggalMulai, setTanggalMulai] = useState(initial?.tanggalMulai ?? "");
  const [tanggalSelesai, setTanggalSelesai] = useState(
    initial?.tanggalSelesai ?? "",
  );
  const [jenisKegiatan, setJenisKegiatan] = useState<JenisKegiatan>(
    initial?.jenisKegiatan ?? "OFFLINE",
  );
  const [lokasi, setLokasi] = useState(initial?.lokasi ?? "");
  const [linkLokasi, setLinkLokasi] = useState(initial?.linkLokasi ?? "");
  const [linkMeeting, setLinkMeeting] = useState(initial?.linkMeeting ?? "");
  const [linkPendaftaran, setLinkPendaftaran] = useState(
    initial?.linkPendaftaran ?? "",
  );
  const [deskripsi, setDeskripsi] = useState(initial?.deskripsi ?? "");
  const [statusPublikasi, setStatusPublikasi] = useState<StatusPublikasi>(
    initial?.statusPublikasi ?? "DRAFT",
  );
  const [statusAgenda, setStatusAgenda] = useState<StatusAgenda>(
    initial?.statusAgenda ?? "SEGERA",
  );
  const [isUnggulan, setIsUnggulan] = useState<boolean>(
    initial?.isUnggulan ?? false,
  );
  const [cabangSelection, setCabangSelection] = useState(
    initial?.cabangUuid ?? "__PUSAT__",
  );
  const [programUuid, setProgramUuid] = useState(
    initial?.programUuid ?? "__NONE__",
  );
  const [thumbnail, setThumbnail] = useState(initial?.thumbnail ?? "");

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitAlert, setSubmitAlert] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const isEditingArchived =
    mode === "edit" && initial?.statusPublikasi === "ARCHIVED";

  const effectiveCabangUuid = access.canSelectCabang
    ? cabangSelection === "__PUSAT__"
      ? null
      : cabangSelection
    : (user?.cabangId ?? null);

  const cabangSelectOptions = useMemo(
    () => [
      { value: "__PUSAT__", label: "Pusat / Nasional (DPP)" },
      ...cabangList.map((c) => {
        const subLabel = formatCabangSubLabel(c);
        return {
          value: c.uuid,
          label: c.namaCabang,
          subLabel,
          searchKey: `${c.namaCabang} ${c.provinsi || ""} ${c.kabupatenKota || ""} ${subLabel || ""}`,
        };
      }),
    ],
    [cabangList],
  );

  // Program kerja induk harus milik cabang/tingkat yang sama dengan agenda (aturan backend).
  const filteredProgramList = useMemo(
    () =>
      programList.filter(
        (p) => (p.cabangUuid ?? null) === (effectiveCabangUuid ?? null),
      ),
    [programList, effectiveCabangUuid],
  );

  const programSelectOptions = useMemo(
    () => [
      { value: "__NONE__", label: "Tanpa Program Kerja Induk" },
      ...filteredProgramList.map((p) => ({
        value: p.uuid,
        label: p.namaProgram,
        subLabel: `Tahun ${p.tahun}`,
      })),
    ],
    [filteredProgramList],
  );

  const handleCabangChange = (nextValue: string) => {
    setCabangSelection(nextValue);
    const nextCabangUuid = nextValue === "__PUSAT__" ? null : nextValue;
    if (programUuid !== "__NONE__") {
      const stillValid = programList.some(
        (p) =>
          p.uuid === programUuid && (p.cabangUuid ?? null) === nextCabangUuid,
      );
      if (!stillValid) setProgramUuid("__NONE__");
    }
  };

  const pending = createAgenda.isPending || updateAgenda.isPending;

  const getCurrentValidationValues = (
    overrides?: Partial<{
      namaAgenda: string;
      slug: string;
      tanggalMulai: string;
      tanggalSelesai: string;
      jenisKegiatan: JenisKegiatan;
      linkLokasi: string;
      linkMeeting: string;
      linkPendaftaran: string;
    }>,
  ) => ({
    namaAgenda,
    slug,
    tanggalMulai,
    tanggalSelesai,
    jenisKegiatan,
    linkLokasi,
    linkMeeting,
    linkPendaftaran,
    ...overrides,
  });

  const validateSingleField = (
    field: ValidatedField,
    overrides?: Partial<ReturnType<typeof getCurrentValidationValues>>,
  ) => {
    const nextErrors = validateAgendaFields(
      getCurrentValidationValues(overrides),
    );
    setFieldErrors((prev) => {
      const updated = { ...prev };
      if (nextErrors[field]) updated[field] = nextErrors[field];
      else delete updated[field];
      return updated;
    });
  };

  const clearFieldErrorIfValid = (
    field: ValidatedField,
    overrides?: Partial<ReturnType<typeof getCurrentValidationValues>>,
  ) => {
    if (!fieldErrors[field]) return;
    const nextErrors = validateAgendaFields(
      getCurrentValidationValues(overrides),
    );
    if (!nextErrors[field]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  const focusFirstInvalidField = (errors: FieldErrorMap) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(errors[key]));
    if (!firstKey) {
      alertRef.current?.focus();
      return;
    }
    const element = document.getElementById(FIELD_ELEMENT_ID[firstKey]);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.focus();
    }
  };

  const handleJenisChange = (nextJenis: JenisKegiatan) => {
    setJenisKegiatan(nextJenis);
    setFieldErrors((prev) => {
      const updated = { ...prev };
      if (nextJenis === "ONLINE") delete updated.linkLokasi;
      if (nextJenis === "OFFLINE") delete updated.linkMeeting;
      return updated;
    });
  };

  const minEndDate = useMemo(() => {
    if (!tanggalMulai) return undefined;
    const d = new Date(tanggalMulai);
    if (Number.isNaN(d.getTime())) return undefined;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, [tanggalMulai]);

  const showOfflineFields =
    jenisKegiatan === "OFFLINE" || jenisKegiatan === "HYBRID";
  const showOnlineFields =
    jenisKegiatan === "ONLINE" || jenisKegiatan === "HYBRID";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;

    const errors = validateAgendaFields(getCurrentValidationValues());
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitAlert({
        title: "Periksa kembali isian formulir",
        message:
          "Beberapa kolom wajib belum lengkap atau formatnya belum sesuai. Perbaiki kolom yang ditandai di bawah.",
      });
      focusFirstInvalidField(errors);
      return;
    }

    setFieldErrors({});
    setSubmitAlert(null);

    const trimmedSlug = slug.trim();

    const commonPayload = {
      namaAgenda: namaAgenda.trim(),
      ...(trimmedSlug ? { slug: trimmedSlug } : {}),
      penyelenggara: emptyToNull(penyelenggara),
      tanggalMulai,
      tanggalSelesai: tanggalSelesai || null,
      jenisKegiatan,
      lokasi: showOfflineFields ? emptyToNull(lokasi) : null,
      linkLokasi: showOfflineFields ? emptyToNull(linkLokasi) : null,
      linkMeeting: showOnlineFields ? emptyToNull(linkMeeting) : null,
      linkPendaftaran: emptyToNull(linkPendaftaran),
      deskripsi: emptyToNull(deskripsi),
      statusAgenda,
      isUnggulan,
      programUuid: programUuid === "__NONE__" ? null : programUuid,
      thumbnail: emptyToNull(thumbnail),
      ...(access.canSelectCabang ? { cabangUuid: effectiveCabangUuid } : {}),
    };

    try {
      if (mode === "create") {
        await createAgenda.mutateAsync({
          ...commonPayload,
          statusPublikasi:
            statusPublikasi === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        });
        toast.success("Agenda kegiatan berhasil ditambahkan");
      } else if (initial) {
        await updateAgenda.mutateAsync({
          uuid: initial.uuid,
          values: {
            ...commonPayload,
            statusPublikasi,
          },
        });
        toast.success("Perubahan agenda kegiatan berhasil disimpan");
      }
      router.push("/dashboard/agenda");
    } catch (error) {
      const serverFields = extractCmsFieldErrors(error);
      const mappedErrors: FieldErrorMap = {};
      for (const field of FIELD_ORDER) {
        if (serverFields[field]) mappedErrors[field] = serverFields[field];
      }
      if (Object.keys(mappedErrors).length > 0) {
        setFieldErrors(mappedErrors);
      }

      const errorMessage = extractCmsErrorMessage(
        error,
        "Gagal menyimpan agenda kegiatan. Silakan coba lagi.",
      );
      setSubmitAlert({
        title: "Gagal menyimpan agenda kegiatan",
        message: errorMessage,
      });
      toast.error(errorMessage);
      focusFirstInvalidField(mappedErrors);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={pending}>
      <DashboardPageShell>
        {/* 1. Header */}
        <DashboardPageHeader
          title={
            mode === "create" ? "Tambah Agenda Baru" : "Sunting Agenda Kegiatan"
          }
          description={
            access.canSelectCabang
              ? `Jadwalkan kegiatan, tautan pendaftaran, dan publikasi agenda untuk Pusat (DPP), DPD, maupun DPC · Cakupan ${access.scope}.`
              : `Agenda kegiatan terkunci pada cakupan cabang ${user?.cabang || access.scope}.`
          }
          actions={
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                className={dashboardGhostButtonClass}
                nativeButton={false}
                render={<Link href="/dashboard/agenda" />}
              >
                <ArrowLeft className="mr-1.5 size-4" />
                <span>Kembali</span>
              </Button>

              <Button
                type="submit"
                size="sm"
                disabled={pending}
                className={dashboardPrimaryButtonClass}
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>
                  {pending
                    ? "Menyimpan..."
                    : mode === "create"
                      ? "Simpan Agenda"
                      : "Simpan Perubahan"}
                </span>
              </Button>
            </>
          }
        />

        {/* Inline Alert Banner */}
        {submitAlert ? (
          <FormAlert
            ref={alertRef}
            variant="error"
            title={submitAlert.title}
            message={submitAlert.message}
            onDismiss={() => setSubmitAlert(null)}
            className="rounded-2xl"
          />
        ) : null}

        {pending ? (
          <FormAlert
            variant="info"
            message="Sedang menyimpan data agenda kegiatan ke server, mohon tunggu sebentar..."
            className="rounded-2xl"
          />
        ) : null}

        {/* 2. 2-Column Editorial Workspace */}
        <fieldset
          disabled={pending}
          className={cn(
            "grid grid-cols-1 items-start gap-6 border-0 p-0 lg:grid-cols-12",
            pending && "opacity-75 transition-opacity",
          )}
        >
          <legend className="sr-only">Formulir Agenda Kegiatan</legend>

          {/* Kolom Kiri (8 col) */}
          <div className="space-y-6 lg:col-span-8">
            <DashboardSurfaceCard
              title="Informasi Agenda"
              description="Isi nama kegiatan, tautan publik, penyelenggara, serta jadwal pelaksanaan."
              bodyClassName="space-y-5"
            >
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="agenda-nama"
                  className="text-[13px] font-medium text-foreground"
                >
                  Nama Agenda <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="agenda-nama"
                  name="namaAgenda"
                  required
                  value={namaAgenda}
                  aria-invalid={Boolean(fieldErrors.namaAgenda)}
                  aria-describedby={
                    fieldErrors.namaAgenda ? "agenda-nama-error" : undefined
                  }
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setNamaAgenda(nextName);
                    const nextSlug = !slugTouched
                      ? slugifyAgendaName(nextName)
                      : slug;
                    if (!slugTouched) setSlug(nextSlug);
                    clearFieldErrorIfValid("namaAgenda", {
                      namaAgenda: nextName,
                      slug: nextSlug,
                    });
                  }}
                  onBlur={() => validateSingleField("namaAgenda")}
                  placeholder="Contoh: Seminar Nasional Inteligensia Kristen 2027"
                  className={cn(
                    dashboardInputClass,
                    "h-11 text-[15px] font-medium",
                    fieldErrors.namaAgenda &&
                      "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                  )}
                />
                <FieldErrorText
                  id="agenda-nama-error"
                  message={fieldErrors.namaAgenda}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="agenda-slug"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Slug URL
                  </Label>
                  <div
                    className={cn(
                      "flex items-center overflow-hidden rounded-xl border border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface transition-colors focus-within:border-primary/40 focus-within:bg-card",
                      fieldErrors.slug &&
                        "border-destructive/65 bg-destructive/[0.04] focus-within:border-destructive",
                    )}
                  >
                    <span className="border-r border-border/50 px-3 py-2.5 font-mono text-xs text-muted-foreground select-none">
                      /agenda/
                    </span>
                    <input
                      id="agenda-slug"
                      name="slug"
                      value={slug}
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-invalid={Boolean(fieldErrors.slug)}
                      aria-describedby={
                        fieldErrors.slug ? "agenda-slug-error" : undefined
                      }
                      onChange={(event) => {
                        setSlugTouched(true);
                        const nextSlug = slugifyAgendaName(event.target.value);
                        setSlug(nextSlug);
                        clearFieldErrorIfValid("slug", { slug: nextSlug });
                      }}
                      onBlur={() => validateSingleField("slug")}
                      placeholder="otomatis-dari-nama"
                      className="h-10 flex-1 bg-transparent px-3 font-mono text-[13px] text-foreground outline-none placeholder:text-muted-foreground/70"
                    />
                  </div>
                  <FieldErrorText
                    id="agenda-slug-error"
                    message={fieldErrors.slug}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="agenda-penyelenggara"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Penyelenggara
                  </Label>
                  <Input
                    id="agenda-penyelenggara"
                    name="penyelenggara"
                    value={penyelenggara}
                    onChange={(event) => setPenyelenggara(event.target.value)}
                    placeholder="Contoh: DPP PIKI / Bidang Pendidikan"
                    className={dashboardInputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="agenda-mulai"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Waktu Mulai <span className="text-destructive">*</span>
                  </Label>
                  <DateTimePickerField
                    id="agenda-mulai"
                    value={tanggalMulai}
                    disabled={pending}
                    defaultTime="09:00"
                    placeholder="Pilih tanggal mulai"
                    ariaInvalid={Boolean(fieldErrors.tanggalMulai)}
                    ariaDescribedBy={
                      fieldErrors.tanggalMulai
                        ? "agenda-mulai-error"
                        : undefined
                    }
                    onChange={(nextIso) => {
                      setTanggalMulai(nextIso);
                      clearFieldErrorIfValid("tanggalMulai", {
                        tanggalMulai: nextIso,
                      });
                      clearFieldErrorIfValid("tanggalSelesai", {
                        tanggalMulai: nextIso,
                      });
                    }}
                    onBlur={() => {
                      validateSingleField("tanggalMulai");
                      if (tanggalSelesai) validateSingleField("tanggalSelesai");
                    }}
                  />
                  <FieldErrorText
                    id="agenda-mulai-error"
                    message={fieldErrors.tanggalMulai}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="agenda-selesai"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Waktu Selesai (Opsional)
                  </Label>
                  <DateTimePickerField
                    id="agenda-selesai"
                    value={tanggalSelesai}
                    disabled={pending}
                    minDate={minEndDate}
                    defaultTime="15:00"
                    placeholder="Pilih tanggal selesai"
                    ariaInvalid={Boolean(fieldErrors.tanggalSelesai)}
                    ariaDescribedBy={
                      fieldErrors.tanggalSelesai
                        ? "agenda-selesai-error"
                        : undefined
                    }
                    onChange={(nextIso) => {
                      setTanggalSelesai(nextIso);
                      clearFieldErrorIfValid("tanggalSelesai", {
                        tanggalSelesai: nextIso,
                      });
                    }}
                    onBlur={() => validateSingleField("tanggalSelesai")}
                  />
                  <FieldErrorText
                    id="agenda-selesai-error"
                    message={fieldErrors.tanggalSelesai}
                  />
                </div>
              </div>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard
              title="Format, Lokasi & Tautan"
              description="Sesuaikan lokasi fisik, tautan meeting daring, dan formulir pendaftaran peserta."
              bodyClassName="space-y-5"
            >
              <fieldset className="space-y-2.5 border-0 p-0">
                <legend className="text-[13px] font-medium text-foreground">
                  Format Pelaksanaan
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Format Pelaksanaan"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                >
                  {JENIS_LIST.map((jenis) => {
                    const meta = JENIS_KEGIATAN_META[jenis];
                    const isSelected = jenisKegiatan === jenis;
                    return (
                      <button
                        key={jenis}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleJenisChange(jenis)}
                        className={cn(
                          "flex cursor-pointer flex-col rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                          isSelected
                            ? "border-primary/50 bg-primary/10 text-foreground"
                            : "border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <span className="text-[13.5px] font-semibold">
                          {meta.shortLabel}
                        </span>
                        <span className="mt-0.5 text-xs opacity-80">
                          {meta.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {showOfflineFields ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label
                      htmlFor="agenda-lokasi"
                      className="text-[13px] font-medium text-foreground"
                    >
                      Lokasi Kegiatan
                    </Label>
                    <Input
                      id="agenda-lokasi"
                      name="lokasi"
                      value={lokasi}
                      onChange={(event) => setLokasi(event.target.value)}
                      placeholder="Contoh: Gedung PGI, Jakarta Pusat"
                      className={dashboardInputClass}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label
                      htmlFor="agenda-link-lokasi"
                      className="text-[13px] font-medium text-foreground"
                    >
                      Tautan Google Maps (Opsional)
                    </Label>
                    <Input
                      id="agenda-link-lokasi"
                      name="linkLokasi"
                      type="url"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={linkLokasi}
                      aria-invalid={Boolean(fieldErrors.linkLokasi)}
                      aria-describedby={
                        fieldErrors.linkLokasi
                          ? "agenda-link-lokasi-error"
                          : undefined
                      }
                      onChange={(event) => {
                        const next = event.target.value;
                        setLinkLokasi(next);
                        clearFieldErrorIfValid("linkLokasi", {
                          linkLokasi: next,
                        });
                      }}
                      onBlur={() => validateSingleField("linkLokasi")}
                      placeholder="https://maps.app.goo.gl/..."
                      className={cn(
                        dashboardInputClass,
                        fieldErrors.linkLokasi &&
                          "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                      )}
                    />
                    <FieldErrorText
                      id="agenda-link-lokasi-error"
                      message={fieldErrors.linkLokasi}
                    />
                  </div>
                </div>
              ) : null}

              {showOnlineFields ? (
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="agenda-link-meeting"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Tautan Meeting (Zoom / Google Meet)
                  </Label>
                  <Input
                    id="agenda-link-meeting"
                    name="linkMeeting"
                    type="url"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={linkMeeting}
                    aria-invalid={Boolean(fieldErrors.linkMeeting)}
                    aria-describedby={
                      fieldErrors.linkMeeting
                        ? "agenda-link-meeting-error"
                        : undefined
                    }
                    onChange={(event) => {
                      const next = event.target.value;
                      setLinkMeeting(next);
                      clearFieldErrorIfValid("linkMeeting", {
                        linkMeeting: next,
                      });
                    }}
                    onBlur={() => validateSingleField("linkMeeting")}
                    placeholder="https://zoom.us/j/..."
                    className={cn(
                      dashboardInputClass,
                      fieldErrors.linkMeeting &&
                        "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                    )}
                  />
                  <FieldErrorText
                    id="agenda-link-meeting-error"
                    message={fieldErrors.linkMeeting}
                  />
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="agenda-link-pendaftaran"
                  className="text-[13px] font-medium text-foreground"
                >
                  Tautan Pendaftaran Peserta (Opsional)
                </Label>
                <Input
                  id="agenda-link-pendaftaran"
                  name="linkPendaftaran"
                  type="url"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={linkPendaftaran}
                  aria-invalid={Boolean(fieldErrors.linkPendaftaran)}
                  aria-describedby={
                    fieldErrors.linkPendaftaran
                      ? "agenda-link-pendaftaran-error"
                      : undefined
                  }
                  onChange={(event) => {
                    const next = event.target.value;
                    setLinkPendaftaran(next);
                    clearFieldErrorIfValid("linkPendaftaran", {
                      linkPendaftaran: next,
                    });
                  }}
                  onBlur={() => validateSingleField("linkPendaftaran")}
                  placeholder="https://forms.gle/..."
                  className={cn(
                    dashboardInputClass,
                    fieldErrors.linkPendaftaran &&
                      "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                  )}
                />
                <FieldErrorText
                  id="agenda-link-pendaftaran-error"
                  message={fieldErrors.linkPendaftaran}
                />
              </div>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard
              title="Deskripsi Kegiatan"
              description="Uraikan susunan acara, narasumber, dan informasi penting bagi peserta."
            >
              <NewsEditor value={deskripsi} onChange={setDeskripsi} />
            </DashboardSurfaceCard>
          </div>

          {/* Kolom Kanan (4 col, sticky) */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
            <DashboardSurfaceCard
              title="Publikasi & Status"
              bodyClassName="space-y-4"
            >
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="agenda-status-publikasi"
                  className="text-[13px] font-medium text-foreground"
                >
                  Status Publikasi
                </Label>
                <Select
                  items={STATUS_PUBLIKASI_ITEMS}
                  value={statusPublikasi}
                  onValueChange={(value) => {
                    if (value) setStatusPublikasi(value as StatusPublikasi);
                  }}
                >
                  <SelectTrigger
                    id="agenda-status-publikasi"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {!isEditingArchived ? (
                      <SelectItem value="DRAFT">Draf</SelectItem>
                    ) : null}
                    <SelectItem value="PUBLISHED">Tayang</SelectItem>
                    {mode === "edit" ? (
                      <SelectItem value="ARCHIVED">Arsip</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                {isEditingArchived ? (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Item arsip hanya dapat diterbitkan kembali ke Tayang.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="agenda-status-pelaksanaan"
                  className="text-[13px] font-medium text-foreground"
                >
                  Status Pelaksanaan
                </Label>
                <Select
                  items={STATUS_AGENDA_ITEMS}
                  value={statusAgenda}
                  onValueChange={(value) => {
                    if (value) setStatusAgenda(value as StatusAgenda);
                  }}
                >
                  <SelectTrigger
                    id="agenda-status-pelaksanaan"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_AGENDA_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <label
                htmlFor="agenda-unggulan"
                className="flex cursor-pointer items-start gap-3 rounded-xl bg-dashboard-surface p-3.5 transition-colors hover:bg-muted/70"
              >
                <input
                  id="agenda-unggulan"
                  type="checkbox"
                  checked={isUnggulan}
                  onChange={(event) => setIsUnggulan(event.target.checked)}
                  className="mt-0.5 size-4 rounded accent-primary"
                />
                <div className="space-y-0.5">
                  <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-foreground">
                    <Star
                      className={cn(
                        "size-3.5",
                        isUnggulan
                          ? "fill-amber-500 text-amber-500"
                          : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span>Agenda Unggulan</span>
                  </span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    Tampilkan sebagai sorotan utama pada beranda dan halaman
                    agenda publik.
                  </span>
                </div>
              </label>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard
              title="Relasi & Wilayah"
              bodyClassName="space-y-4"
            >
              {access.canSelectCabang ? (
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="agenda-cabang"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Wilayah / Cabang Pemilik
                  </Label>
                  <SearchableSelect
                    id="agenda-cabang"
                    value={cabangSelection}
                    onValueChange={handleCabangChange}
                    options={cabangSelectOptions}
                    disabled={pending || cabangQuery.isLoading}
                    placeholder={
                      cabangQuery.isLoading
                        ? "Memuat daftar wilayah..."
                        : "Pilih wilayah pemilik..."
                    }
                    searchPlaceholder="Cari wilayah / cabang..."
                    emptyMessage="Wilayah tidak ditemukan."
                    icon={
                      <Building2 className="size-3.5 text-muted-foreground" />
                    }
                    triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                  />
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="agenda-program"
                  className="text-[13px] font-medium text-foreground"
                >
                  Program Kerja Induk (Opsional)
                </Label>
                <SearchableSelect
                  id="agenda-program"
                  value={programUuid}
                  onValueChange={setProgramUuid}
                  options={programSelectOptions}
                  disabled={pending || programQuery.isLoading}
                  placeholder={
                    programQuery.isLoading
                      ? "Memuat daftar program kerja..."
                      : "Pilih program kerja..."
                  }
                  searchPlaceholder="Cari program kerja..."
                  emptyMessage="Belum ada program kerja pada wilayah ini."
                  triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                />
                {!programQuery.isLoading && filteredProgramList.length === 0 ? (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Belum ada program kerja untuk cabang terpilih. Anda tetap
                    dapat menyimpan agenda tanpa menautkan program.
                  </p>
                ) : null}
              </div>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard title="Gambar Sampul">
              <CmsThumbnailField
                value={thumbnail}
                onChange={setThumbnail}
                labelAlt="Pratinjau sampul agenda kegiatan"
                disabled={pending}
              />
            </DashboardSurfaceCard>
          </aside>
        </fieldset>
      </DashboardPageShell>
    </form>
  );
}
