"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Building2, Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker-field";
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
  useBidangList,
  useBidangMutations,
  usePeriodeList,
} from "@/features/pengurus/hooks/usePengurus";
import {
  formatCabangSubLabel,
  useCabangList,
} from "@/features/wilayah/hooks/useWilayah";
import {
  useCreateProgramKerja,
  useUpdateProgramKerja,
} from "@/hooks/api/useProgramKerja";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  emptyToNull,
  extractCmsErrorMessage,
  extractCmsFieldErrors,
} from "@/lib/cms";
import { resolveProgramKerjaCmsAccess } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type {
  ProgramKerja,
  StatusProgram,
  StatusPublikasi,
} from "@/types/cms";
import { ProgramKerjaThumbnailField } from "./ProgramKerjaThumbnailField";
import {
  STATUS_PROGRAM_OPTIONS,
  hasHtmlContent,
  slugifyProgramName,
  toDateInputValue,
} from "./program-kerja.constants";

const NewsEditor = dynamic(
  () => import("@/components/news/NewsEditor").then((mod) => mod.NewsEditor),
  {
    ssr: false,
    loading: () => <Skeleton className="h-72 w-full rounded-xl" />,
  },
);

type NarrativeTab = "deskripsi" | "tujuan" | "sasaran";
type ValidatedField =
  | "namaProgram"
  | "slug"
  | "tahun"
  | "tanggalMulai"
  | "tanggalSelesai"
  | "urutan";

type FieldErrorMap = Partial<Record<ValidatedField, string>>;

const NARRATIVE_TABS: { id: NarrativeTab; label: string }[] = [
  { id: "deskripsi", label: "Deskripsi" },
  { id: "tujuan", label: "Tujuan" },
  { id: "sasaran", label: "Sasaran" },
];

const STATUS_PROGRAM_ITEMS: Record<StatusProgram, string> = {
  RENCANA: "Rencana",
  AKTIF: "Aktif",
  SELESAI: "Selesai",
  DITUNDA: "Ditunda",
};

const STATUS_PUBLIKASI_ITEMS: Record<StatusPublikasi, string> = {
  DRAFT: "Draf",
  PUBLISHED: "Tayang",
  ARCHIVED: "Arsip",
};

const FIELD_ORDER: ValidatedField[] = [
  "namaProgram",
  "slug",
  "tahun",
  "tanggalMulai",
  "tanggalSelesai",
  "urutan",
];

const FIELD_ELEMENT_ID: Record<ValidatedField, string> = {
  namaProgram: "program-nama",
  slug: "program-slug",
  tahun: "program-tahun",
  tanggalMulai: "program-mulai",
  tanggalSelesai: "program-selesai",
  urutan: "program-urutan",
};

function parseYmdToDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function validateProgramFields(values: {
  namaProgram: string;
  slug: string;
  tahun: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  urutan: string;
}): FieldErrorMap {
  const errors: FieldErrorMap = {};

  if (values.namaProgram.trim().length < 3) {
    errors.namaProgram = "Masukkan nama program minimal 3 karakter.";
  }

  const trimmedSlug = values.slug.trim();
  if (trimmedSlug && !/^[a-z0-9-]{3,140}$/.test(trimmedSlug)) {
    errors.slug =
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung (3–140 karakter).";
  }

  const parsedYear = Number(values.tahun);
  if (
    !values.tahun.trim() ||
    !Number.isInteger(parsedYear) ||
    parsedYear < 1900 ||
    parsedYear > 2100
  ) {
    errors.tahun = "Masukkan tahun pelaksanaan antara 1900 hingga 2100.";
  }

  if (
    values.tanggalMulai &&
    values.tanggalSelesai &&
    values.tanggalSelesai < values.tanggalMulai
  ) {
    errors.tanggalSelesai =
      "Tanggal selesai harus sama dengan atau setelah tanggal mulai.";
  }

  if (values.urutan.trim() !== "") {
    const parsedUrutan = Number(values.urutan.trim());
    if (!Number.isInteger(parsedUrutan) || parsedUrutan < 0) {
      errors.urutan = "Urutan tampil harus berupa bilangan bulat ≥ 0.";
    }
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

interface ProgramKerjaFormProps {
  mode: "create" | "edit";
  initial?: ProgramKerja;
}

export function ProgramKerjaForm({ mode, initial }: ProgramKerjaFormProps) {
  const router = useRouter();
  const alertRef = useRef<HTMLDivElement>(null);
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveProgramKerjaCmsAccess(user), [user]);

  const createProgram = useCreateProgramKerja();
  const updateProgram = useUpdateProgramKerja();
  const { createBidang } = useBidangMutations();

  const [showNewBidang, setShowNewBidang] = useState(false);
  const [newBidangName, setNewBidangName] = useState("");
  const [newBidangError, setNewBidangError] = useState<string | undefined>(
    undefined,
  );

  const bidangQuery = useBidangList(isReady);
  const periodeQuery = usePeriodeList({
    fixed: "all",
    pageSize: 100,
    enabled: isReady,
  });
  const cabangQuery = useCabangList({
    mode: "dropdown",
    pageSize: 500,
    enabled: isReady && access.canSelectCabang,
  });

  const bidangList = useMemo(() => bidangQuery.data ?? [], [bidangQuery.data]);
  const periodeList = useMemo(
    () => periodeQuery.data ?? [],
    [periodeQuery.data],
  );
  const cabangList = useMemo(() => cabangQuery.data ?? [], [cabangQuery.data]);

  const [namaProgram, setNamaProgram] = useState(initial?.namaProgram ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [tahun, setTahun] = useState(
    String(initial?.tahun ?? new Date().getFullYear()),
  );
  const [tanggalMulai, setTanggalMulai] = useState(
    toDateInputValue(initial?.tanggalMulai),
  );
  const [tanggalSelesai, setTanggalSelesai] = useState(
    toDateInputValue(initial?.tanggalSelesai),
  );
  const [statusProgram, setStatusProgram] = useState<StatusProgram>(
    initial?.statusProgram ?? "AKTIF",
  );
  const [statusPublikasi, setStatusPublikasi] = useState<StatusPublikasi>(
    initial?.statusPublikasi ?? "DRAFT",
  );
  const [progres, setProgres] = useState<number>(initial?.progres ?? 0);
  const [urutan, setUrutan] = useState(
    initial?.urutan !== null && initial?.urutan !== undefined
      ? String(initial.urutan)
      : "",
  );
  const [bidangUuid, setBidangUuid] = useState(
    initial?.bidangUuid ?? "__NONE__",
  );
  const [cabangSelection, setCabangSelection] = useState(
    initial?.cabangUuid ?? "__PUSAT__",
  );
  const [periodeUuid, setPeriodeUuid] = useState(
    initial?.periodeUuid ?? "__NONE__",
  );
  const [thumbnail, setThumbnail] = useState(initial?.thumbnail ?? "");
  const [deskripsi, setDeskripsi] = useState(initial?.deskripsi ?? "");
  const [tujuan, setTujuan] = useState(initial?.tujuan ?? "");
  const [sasaran, setSasaran] = useState(initial?.sasaran ?? "");
  const [activeNarrativeTab, setActiveNarrativeTab] =
    useState<NarrativeTab>("deskripsi");

  // Modern validation state: validate on blur/submit, clear on input once resolved.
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

  const bidangSelectOptions = useMemo(
    () => [
      { value: "__NONE__", label: "Umum / Tanpa Bidang" },
      ...bidangList.map((b) => ({
        value: b.uuid,
        label: b.namaBidang,
      })),
    ],
    [bidangList],
  );

  // Periode harus milik cabang yang sama dengan program agar validasi backend lulus.
  const filteredPeriodeList = useMemo(
    () =>
      periodeList.filter(
        (p) => (p.cabangUuid ?? null) === (effectiveCabangUuid ?? null),
      ),
    [periodeList, effectiveCabangUuid],
  );

  const periodeSelectOptions = useMemo(
    () => [
      { value: "__NONE__", label: "Tanpa Periode" },
      ...filteredPeriodeList.map((p) => ({
        value: p.uuid,
        label: p.namaPeriode,
        subLabel: `${p.tahunMulai}–${p.tahunSelesai}${p.isAktif ? " · Aktif" : ""}`,
      })),
    ],
    [filteredPeriodeList],
  );

  const handleCabangChange = (nextValue: string) => {
    setCabangSelection(nextValue);
    const nextCabangUuid = nextValue === "__PUSAT__" ? null : nextValue;
    if (periodeUuid !== "__NONE__") {
      const stillValid = periodeList.some(
        (p) =>
          p.uuid === periodeUuid && (p.cabangUuid ?? null) === nextCabangUuid,
      );
      if (!stillValid) setPeriodeUuid("__NONE__");
    }
  };

  const handleQuickAddBidang = async () => {
    const trimmed = newBidangName.trim();
    if (trimmed.length < 2) {
      setNewBidangError("Nama bidang minimal 2 karakter.");
      return;
    }
    setNewBidangError(undefined);
    try {
      const created = await createBidang.mutateAsync({ namaBidang: trimmed });
      toast.success(`Bidang "${trimmed}" ditambahkan`);
      if (created?.uuid) {
        setBidangUuid(created.uuid);
      }
      setNewBidangName("");
      setShowNewBidang(false);
    } catch (error) {
      const msg = extractCmsErrorMessage(error, "Gagal menambahkan bidang.");
      setNewBidangError(msg);
      toast.error(msg);
    }
  };

  const pending = createProgram.isPending || updateProgram.isPending;

  const getCurrentValidationValues = (
    overrides?: Partial<{
      namaProgram: string;
      slug: string;
      tahun: string;
      tanggalMulai: string;
      tanggalSelesai: string;
      urutan: string;
    }>,
  ) => ({
    namaProgram,
    slug,
    tahun,
    tanggalMulai,
    tanggalSelesai,
    urutan,
    ...overrides,
  });

  const validateSingleField = (
    field: ValidatedField,
    overrides?: Partial<ReturnType<typeof getCurrentValidationValues>>,
  ) => {
    const nextErrors = validateProgramFields(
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
    const nextErrors = validateProgramFields(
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

  const activeNarrativeValue =
    activeNarrativeTab === "deskripsi"
      ? deskripsi
      : activeNarrativeTab === "tujuan"
        ? tujuan
        : sasaran;

  const handleNarrativeChange = (html: string) => {
    if (activeNarrativeTab === "deskripsi") setDeskripsi(html);
    else if (activeNarrativeTab === "tujuan") setTujuan(html);
    else setSasaran(html);
  };

  const narrativeFilled: Record<NarrativeTab, boolean> = {
    deskripsi: hasHtmlContent(deskripsi),
    tujuan: hasHtmlContent(tujuan),
    sasaran: hasHtmlContent(sasaran),
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;

    const errors = validateProgramFields(getCurrentValidationValues());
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

    const trimmedName = namaProgram.trim();
    const trimmedSlug = slug.trim();
    const parsedYear = Number(tahun);
    const parsedUrutan =
      urutan.trim() !== "" ? Number(urutan.trim()) : null;

    const commonPayload = {
      namaProgram: trimmedName,
      ...(trimmedSlug ? { slug: trimmedSlug } : {}),
      tahun: parsedYear,
      tanggalMulai: tanggalMulai
        ? new Date(`${tanggalMulai}T00:00:00.000Z`).toISOString()
        : null,
      tanggalSelesai: tanggalSelesai
        ? new Date(`${tanggalSelesai}T00:00:00.000Z`).toISOString()
        : null,
      statusProgram,
      progres: Math.max(0, Math.min(100, Math.round(progres))),
      urutan: parsedUrutan,
      bidangUuid: bidangUuid === "__NONE__" ? null : bidangUuid,
      periodeUuid: periodeUuid === "__NONE__" ? null : periodeUuid,
      thumbnail: emptyToNull(thumbnail),
      deskripsi: emptyToNull(deskripsi),
      tujuan: emptyToNull(tujuan),
      sasaran: emptyToNull(sasaran),
      ...(access.canSelectCabang ? { cabangUuid: effectiveCabangUuid } : {}),
    };

    try {
      if (mode === "create") {
        await createProgram.mutateAsync({
          ...commonPayload,
          statusPublikasi:
            statusPublikasi === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        });
        toast.success("Program kerja berhasil ditambahkan");
      } else if (initial) {
        await updateProgram.mutateAsync({
          uuid: initial.uuid,
          values: {
            ...commonPayload,
            statusPublikasi,
          },
        });
        toast.success("Perubahan program kerja berhasil disimpan");
      }
      router.push("/dashboard/program-kerja");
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
        "Gagal menyimpan program kerja. Silakan coba lagi.",
      );
      setSubmitAlert({
        title: "Gagal menyimpan program kerja",
        message: errorMessage,
      });
      toast.error(errorMessage);
      focusFirstInvalidField(mappedErrors);
    }
  };

  const minEndDate = useMemo(
    () => parseYmdToDate(tanggalMulai),
    [tanggalMulai],
  );

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={pending}>
      <DashboardPageShell>
        {/* 1. Header */}
        <DashboardPageHeader
          title={
            mode === "create" ? "Tambah Program Kerja" : "Sunting Program Kerja"
          }
          description={
            access.canSelectCabang
              ? `Susun detail, progres, dan publikasi program kerja untuk Pusat (DPP), DPD, maupun DPC · Cakupan ${access.scope}.`
              : `Program kerja terkunci pada cakupan cabang ${user?.cabang || access.scope}.`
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
                render={<Link href="/dashboard/program-kerja" />}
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
                      ? "Simpan Program"
                      : "Simpan Perubahan"}
                </span>
              </Button>
            </>
          }
        />

        {/* Inline Form Alert Banner (Validasi / Error Server / Status Menyimpan) */}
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
            message="Sedang menyimpan data program kerja ke server, mohon tunggu sebentar..."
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
          <legend className="sr-only">Formulir Program Kerja</legend>

          {/* Kolom Kiri (8 col) */}
          <div className="space-y-6 lg:col-span-8">
            <DashboardSurfaceCard
              title="Informasi Utama"
              description="Isi nama program kerja, tautan publik, dan rentang waktu pelaksanaan."
              bodyClassName="space-y-5"
            >
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="program-nama"
                  className="text-[13px] font-medium text-foreground"
                >
                  Nama Program <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="program-nama"
                  name="namaProgram"
                  required
                  value={namaProgram}
                  aria-invalid={Boolean(fieldErrors.namaProgram)}
                  aria-describedby={
                    fieldErrors.namaProgram ? "program-nama-error" : undefined
                  }
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setNamaProgram(nextName);
                    const nextSlug = !slugTouched
                      ? slugifyProgramName(nextName)
                      : slug;
                    if (!slugTouched) setSlug(nextSlug);
                    clearFieldErrorIfValid("namaProgram", {
                      namaProgram: nextName,
                      slug: nextSlug,
                    });
                  }}
                  onBlur={() => validateSingleField("namaProgram")}
                  placeholder="Contoh: Pemberdayaan Profesional Muda"
                  className={cn(
                    dashboardInputClass,
                    "h-11 text-[15px] font-medium",
                    fieldErrors.namaProgram &&
                      "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                  )}
                />
                <FieldErrorText
                  id="program-nama-error"
                  message={fieldErrors.namaProgram}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="program-slug"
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
                  <span className="border-r border-border/50 px-3.5 py-2.5 font-mono text-xs text-muted-foreground select-none">
                    /program-kerja/
                  </span>
                  <input
                    id="program-slug"
                    name="slug"
                    value={slug}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={Boolean(fieldErrors.slug)}
                    aria-describedby={
                      fieldErrors.slug ? "program-slug-error" : undefined
                    }
                    onChange={(event) => {
                      setSlugTouched(true);
                      const nextSlug = slugifyProgramName(event.target.value);
                      setSlug(nextSlug);
                      clearFieldErrorIfValid("slug", { slug: nextSlug });
                    }}
                    onBlur={() => validateSingleField("slug")}
                    placeholder="otomatis-dari-nama-program"
                    className="h-10 flex-1 bg-transparent px-3 font-mono text-[13px] text-foreground outline-none placeholder:text-muted-foreground/70"
                  />
                </div>
                <FieldErrorText
                  id="program-slug-error"
                  message={fieldErrors.slug}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="program-tahun"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Tahun <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="program-tahun"
                    name="tahun"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={tahun}
                    aria-invalid={Boolean(fieldErrors.tahun)}
                    aria-describedby={
                      fieldErrors.tahun ? "program-tahun-error" : undefined
                    }
                    onChange={(event) => {
                      const nextYear = event.target.value.replace(/[^\d]/g, "");
                      setTahun(nextYear);
                      clearFieldErrorIfValid("tahun", { tahun: nextYear });
                    }}
                    onBlur={() => validateSingleField("tahun")}
                    placeholder="2026"
                    className={cn(
                      dashboardInputClass,
                      "font-mono tabular-nums",
                      fieldErrors.tahun &&
                        "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                    )}
                  />
                  <FieldErrorText
                    id="program-tahun-error"
                    message={fieldErrors.tahun}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="program-mulai"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Tanggal Mulai
                  </Label>
                  <DatePickerField
                    id="program-mulai"
                    value={tanggalMulai}
                    disabled={pending}
                    placeholder="Pilih mulai"
                    ariaInvalid={Boolean(fieldErrors.tanggalMulai)}
                    ariaDescribedBy={
                      fieldErrors.tanggalMulai
                        ? "program-mulai-error"
                        : undefined
                    }
                    onChange={(nextMulai) => {
                      setTanggalMulai(nextMulai);
                      clearFieldErrorIfValid("tanggalSelesai", {
                        tanggalMulai: nextMulai,
                      });
                    }}
                    onBlur={() => validateSingleField("tanggalSelesai")}
                  />
                  <FieldErrorText
                    id="program-mulai-error"
                    message={fieldErrors.tanggalMulai}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="program-selesai"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Tanggal Selesai
                  </Label>
                  <DatePickerField
                    id="program-selesai"
                    value={tanggalSelesai}
                    disabled={pending}
                    minDate={minEndDate}
                    placeholder="Pilih selesai"
                    ariaInvalid={Boolean(fieldErrors.tanggalSelesai)}
                    ariaDescribedBy={
                      fieldErrors.tanggalSelesai
                        ? "program-selesai-error"
                        : undefined
                    }
                    onChange={(nextSelesai) => {
                      setTanggalSelesai(nextSelesai);
                      clearFieldErrorIfValid("tanggalSelesai", {
                        tanggalSelesai: nextSelesai,
                      });
                    }}
                    onBlur={() => validateSingleField("tanggalSelesai")}
                  />
                  <FieldErrorText
                    id="program-selesai-error"
                    message={fieldErrors.tanggalSelesai}
                  />
                </div>
              </div>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard
              title="Narasi & Sasaran"
              description="Gunakan tab untuk mengisi deskripsi lengkap, tujuan, dan sasaran program kerja."
              bodyClassName="space-y-4"
            >
              <div
                role="tablist"
                aria-label="Bagian narasi program kerja"
                className="inline-flex flex-wrap items-center gap-1 rounded-full bg-dashboard-surface p-1"
              >
                {NARRATIVE_TABS.map((tab) => {
                  const isActive = activeNarrativeTab === tab.id;
                  const isFilled = narrativeFilled[tab.id];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveNarrativeTab(tab.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                        isActive
                          ? "bg-card text-foreground dark:bg-background"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span>{tab.label}</span>
                      {isFilled ? (
                        <span
                          className="size-1.5 rounded-full bg-emerald-500"
                          title="Sudah diisi"
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <NewsEditor
                key={activeNarrativeTab}
                value={activeNarrativeValue}
                onChange={handleNarrativeChange}
              />
            </DashboardSurfaceCard>
          </div>

          {/* Kolom Kanan (4 col, sticky) */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
            <DashboardSurfaceCard
              title="Publikasi & Pelaksanaan"
              bodyClassName="space-y-4"
            >
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="program-status-publikasi"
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
                    id="program-status-publikasi"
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
                  htmlFor="program-status-pelaksanaan"
                  className="text-[13px] font-medium text-foreground"
                >
                  Status Pelaksanaan
                </Label>
                <Select
                  items={STATUS_PROGRAM_ITEMS}
                  value={statusProgram}
                  onValueChange={(value) => {
                    if (value) setStatusProgram(value as StatusProgram);
                  }}
                >
                  <SelectTrigger
                    id="program-status-pelaksanaan"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_PROGRAM_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="program-progres"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Progres Pelaksanaan
                  </Label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                    {progres}%
                  </span>
                </div>
                <input
                  id="program-progres"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={progres}
                  onChange={(event) => setProgres(Number(event.target.value))}
                  className="h-2 w-full cursor-pointer accent-primary"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="program-urutan"
                  className="text-[13px] font-medium text-foreground"
                >
                  Urutan Tampil (Opsional)
                </Label>
                <Input
                  id="program-urutan"
                  name="urutan"
                  type="text"
                  inputMode="numeric"
                  placeholder="Otomatis"
                  value={urutan}
                  aria-invalid={Boolean(fieldErrors.urutan)}
                  aria-describedby={
                    fieldErrors.urutan ? "program-urutan-error" : undefined
                  }
                  onChange={(event) => {
                    const nextUrutan = event.target.value.replace(/[^\d]/g, "");
                    setUrutan(nextUrutan);
                    clearFieldErrorIfValid("urutan", { urutan: nextUrutan });
                  }}
                  onBlur={() => validateSingleField("urutan")}
                  className={cn(
                    dashboardInputClass,
                    "font-mono tabular-nums",
                    fieldErrors.urutan &&
                      "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
                  )}
                />
                <FieldErrorText
                  id="program-urutan-error"
                  message={fieldErrors.urutan}
                />
              </div>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard
              title="Relasi & Wilayah"
              bodyClassName="space-y-4"
            >
              {access.canSelectCabang ? (
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="program-cabang"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Wilayah / Cabang Pemilik
                  </Label>
                  <SearchableSelect
                    id="program-cabang"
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
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="program-bidang"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Bidang Kepengurusan
                  </Label>
                  {access.canSelectCabang && !showNewBidang ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        setShowNewBidang(true);
                        setNewBidangError(undefined);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15 disabled:opacity-50"
                    >
                      <Plus className="size-3" aria-hidden="true" />
                      <span>Bidang baru</span>
                    </button>
                  ) : null}
                </div>
                <SearchableSelect
                  id="program-bidang"
                  value={bidangUuid}
                  onValueChange={setBidangUuid}
                  options={bidangSelectOptions}
                  disabled={pending || bidangQuery.isLoading}
                  placeholder={
                    bidangQuery.isLoading
                      ? "Memuat daftar bidang..."
                      : "Pilih bidang..."
                  }
                  searchPlaceholder="Cari bidang..."
                  emptyMessage="Bidang tidak ditemukan."
                  triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                />
                {access.canSelectCabang && showNewBidang ? (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Input
                        value={newBidangName}
                        disabled={createBidang.isPending}
                        aria-invalid={Boolean(newBidangError)}
                        aria-describedby={
                          newBidangError ? "quick-bidang-error" : undefined
                        }
                        onChange={(event) => {
                          setNewBidangName(event.target.value);
                          if (newBidangError && event.target.value.trim().length >= 2) {
                            setNewBidangError(undefined);
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleQuickAddBidang();
                          }
                        }}
                        placeholder="Nama bidang baru..."
                        className={cn(
                          dashboardInputClass,
                          "h-9 text-xs",
                          newBidangError &&
                            "border-destructive/65 bg-destructive/[0.04]",
                        )}
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={createBidang.isPending}
                        onClick={() => void handleQuickAddBidang()}
                        className="h-9 cursor-pointer rounded-full bg-primary px-3.5 text-xs text-primary-foreground hover:bg-primary/90"
                      >
                        {createBidang.isPending ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          "Simpan"
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Batal tambah bidang"
                        disabled={createBidang.isPending}
                        onClick={() => {
                          setShowNewBidang(false);
                          setNewBidangName("");
                          setNewBidangError(undefined);
                        }}
                        className="size-9 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                    <FieldErrorText
                      id="quick-bidang-error"
                      message={newBidangError}
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="program-periode"
                  className="text-[13px] font-medium text-foreground"
                >
                  Periode Kepengurusan
                </Label>
                <SearchableSelect
                  id="program-periode"
                  value={periodeUuid}
                  onValueChange={setPeriodeUuid}
                  options={periodeSelectOptions}
                  disabled={pending || periodeQuery.isLoading}
                  placeholder={
                    periodeQuery.isLoading
                      ? "Memuat daftar periode..."
                      : "Pilih periode..."
                  }
                  searchPlaceholder="Cari periode..."
                  emptyMessage="Tidak ada periode untuk cabang ini."
                  triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                />
                {!periodeQuery.isLoading && filteredPeriodeList.length === 0 ? (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Belum ada periode kepengurusan untuk cabang terpilih. Anda
                    tetap dapat menyimpan tanpa periode.
                  </p>
                ) : null}
              </div>
            </DashboardSurfaceCard>

            <DashboardSurfaceCard title="Gambar Sampul">
              <ProgramKerjaThumbnailField
                value={thumbnail}
                onChange={setThumbnail}
              />
            </DashboardSurfaceCard>
          </aside>
        </fieldset>
      </DashboardPageShell>
    </form>
  );
}
