"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  useCreateBidangProfesi,
  usePekerjaanOptions,
  useUpdateBidangProfesi,
} from "@/hooks/api/useBidangProfesi";
import {
  emptyToNull,
  extractCmsErrorMessage,
  extractCmsFieldErrors,
} from "@/lib/cms";
import { cn } from "@/lib/utils";
import type { BidangProfesi, StatusPublikasi } from "@/types/cms";
import {
  isValidIconValue,
  slugifyBidangProfesiName,
} from "./bidang-profesi.constants";
import { BidangProfesiIconPicker } from "./BidangProfesiIconPicker";
import { PekerjaanMappingPicker } from "./PekerjaanMappingPicker";

const NewsEditor = dynamic(
  () => import("@/components/news/NewsEditor").then((mod) => mod.NewsEditor),
  {
    ssr: false,
    loading: () => <Skeleton className="h-72 w-full rounded-xl" />,
  },
);

type ValidatedField = "nama" | "slug" | "urutan" | "ikon";
type FieldErrorMap = Partial<Record<ValidatedField, string>>;

const FIELD_ORDER: ValidatedField[] = ["nama", "slug", "urutan", "ikon"];

const FIELD_ELEMENT_ID: Record<ValidatedField, string> = {
  nama: "bidang-profesi-nama",
  slug: "bidang-profesi-slug",
  urutan: "bidang-profesi-urutan",
  ikon: "bidang-profesi-ikon",
};

const STATUS_PUBLIKASI_ITEMS: Record<StatusPublikasi, string> = {
  DRAFT: "Draf",
  PUBLISHED: "Tayang",
  ARCHIVED: "Arsip",
};

function validateFields(values: {
  nama: string;
  slug: string;
  urutan: string;
  ikon: string;
}): FieldErrorMap {
  const errors: FieldErrorMap = {};

  const trimmedNama = values.nama.trim();
  if (!trimmedNama) {
    errors.nama = "Nama bidang profesi wajib diisi.";
  } else if (trimmedNama.length < 2) {
    errors.nama = "Nama bidang profesi minimal 2 karakter.";
  }

  const trimmedSlug = values.slug.trim();
  if (trimmedSlug) {
    if (trimmedSlug.length < 2) {
      errors.slug = "Slug minimal 2 karakter.";
    } else if (trimmedSlug.length > 140) {
      errors.slug = "Slug maksimal 140 karakter.";
    } else if (!/^[a-z0-9-]+$/.test(trimmedSlug)) {
      errors.slug = "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).";
    }
  }

  const trimmedUrutan = values.urutan.trim();
  if (trimmedUrutan) {
    const num = Number(trimmedUrutan);
    if (!Number.isInteger(num) || num < 0) {
      errors.urutan = "Urutan harus berupa bilangan bulat 0 atau lebih.";
    }
  }

  if (values.ikon.trim() && !isValidIconValue(values.ikon)) {
    errors.ikon =
      "Masukkan nama ikon Lucide yang valid (mis. Cpu) atau URL gambar http(s)://.";
  }

  return errors;
}

interface BidangProfesiFormProps {
  mode: "create" | "edit";
  initial?: BidangProfesi;
}

export function BidangProfesiForm({ mode, initial }: BidangProfesiFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [nama, setNama] = useState(initial?.nama ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugManual, setSlugManual] = useState(mode === "edit");
  const [deskripsi, setDeskripsi] = useState(initial?.deskripsi ?? "");
  const [ikon, setIkon] = useState(initial?.ikon ?? "");
  const [gambar, setGambar] = useState(initial?.gambar ?? "");
  const [urutan, setUrutan] = useState(
    initial?.urutan !== null && initial?.urutan !== undefined
      ? String(initial.urutan)
      : "",
  );
  const [statusPublikasi, setStatusPublikasi] = useState<StatusPublikasi>(
    initial?.statusPublikasi ?? "DRAFT",
  );
  const [pekerjaanUuids, setPekerjaanUuids] = useState<string[]>(
    () => initial?.pekerjaanList.map((p) => p.uuid) ?? [],
  );

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const pekerjaanQuery = usePekerjaanOptions();
  const createMutation = useCreateBidangProfesi();
  const updateMutation = useUpdateBidangProfesi();

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isArchivedSource =
    mode === "edit" && initial?.statusPublikasi === "ARCHIVED";

  const clearFieldError = (field: ValidatedField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateSingleField = (field: ValidatedField) => {
    const allErrors = validateFields({ nama, slug, urutan, ikon });
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (allErrors[field]) {
        next[field] = allErrors[field];
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const focusFirstError = (errors: FieldErrorMap) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(errors[key]));
    if (!firstKey) return;
    const el = document.getElementById(FIELD_ELEMENT_ID[firstKey]);
    if (el) {
      el.focus({ preventScroll: false });
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleNamaChange = (nextValue: string) => {
    setNama(nextValue);
    clearFieldError("nama");
    if (!slugManual) {
      setSlug(slugifyBidangProfesiName(nextValue));
      clearFieldError("slug");
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validateFields({ nama, slug, urutan, ikon });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setSubmitError(
        "Periksa kembali kolom yang ditandai merah sebelum menyimpan.",
      );
      focusFirstError(validationErrors);
      return;
    }

    const parsedUrutan = urutan.trim() ? Number(urutan.trim()) : null;
    const trimmedSlug = slug.trim();

    if (mode === "create") {
      const createStatus: "DRAFT" | "PUBLISHED" =
        statusPublikasi === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

      createMutation.mutate(
        {
          nama: nama.trim(),
          ...(trimmedSlug ? { slug: trimmedSlug } : {}),
          deskripsi: emptyToNull(deskripsi),
          ikon: emptyToNull(ikon),
          gambar: emptyToNull(gambar),
          urutan: parsedUrutan,
          statusPublikasi: createStatus,
          pekerjaanUuids,
        },
        {
          onSuccess: () => {
            toast.success("Bidang profesi berhasil ditambahkan");
            router.push("/dashboard/bidang-profesi");
          },
          onError: (err) => {
            const rawServerFields = extractCmsFieldErrors(err);
            const serverFields: FieldErrorMap = {};
            for (const key of FIELD_ORDER) {
              if (rawServerFields[key]) serverFields[key] = rawServerFields[key];
            }
            const fallbackMsg = extractCmsErrorMessage(
              err,
              "Gagal menambahkan bidang profesi.",
            );
            if (Object.keys(serverFields).length > 0) {
              setFieldErrors((prev) => ({ ...prev, ...serverFields }));
              focusFirstError(serverFields);
            } else if (/nama bidang profesi/i.test(fallbackMsg)) {
              setFieldErrors((prev) => ({ ...prev, nama: fallbackMsg }));
              focusFirstError({ nama: fallbackMsg });
            }
            setSubmitError(fallbackMsg);
            formRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          },
        },
      );
      return;
    }

    if (!initial) return;

    updateMutation.mutate(
      {
        uuid: initial.uuid,
        values: {
          nama: nama.trim(),
          ...(trimmedSlug ? { slug: trimmedSlug } : {}),
          deskripsi: emptyToNull(deskripsi),
          ikon: emptyToNull(ikon),
          gambar: emptyToNull(gambar),
          urutan: parsedUrutan,
          statusPublikasi,
          pekerjaanUuids,
        },
      },
      {
        onSuccess: () => {
          toast.success("Perubahan bidang profesi berhasil disimpan");
          router.push("/dashboard/bidang-profesi");
        },
        onError: (err) => {
          const rawServerFields = extractCmsFieldErrors(err);
          const serverFields: FieldErrorMap = {};
          for (const key of FIELD_ORDER) {
            if (rawServerFields[key]) serverFields[key] = rawServerFields[key];
          }
          const fallbackMsg = extractCmsErrorMessage(
            err,
            "Gagal menyimpan perubahan bidang profesi.",
          );
          if (Object.keys(serverFields).length > 0) {
            setFieldErrors((prev) => ({ ...prev, ...serverFields }));
            focusFirstError(serverFields);
          } else if (/nama bidang profesi/i.test(fallbackMsg)) {
            setFieldErrors((prev) => ({ ...prev, nama: fallbackMsg }));
            focusFirstError({ nama: fallbackMsg });
          }
          setSubmitError(fallbackMsg);
          formRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        },
      },
    );
  };

  const allowedStatuses: StatusPublikasi[] =
    mode === "create"
      ? ["DRAFT", "PUBLISHED"]
      : isArchivedSource
        ? ["ARCHIVED", "PUBLISHED"]
        : ["DRAFT", "PUBLISHED", "ARCHIVED"];

  return (
    <DashboardPageShell>
      <DashboardPageHeader
        title={
          mode === "create"
            ? "Tambah Bidang Profesi"
            : "Sunting Bidang Profesi"
        }
        description={
          mode === "create"
            ? "Buat klaster bidang profesi nasional dan petakan master pekerjaan yang tergabung di dalamnya."
            : `Perbarui profil bidang profesi "${initial?.nama ?? ""}" dan pemetaan master pekerjaannya.`
        }
        actions={
          <Button
            size="sm"
            variant="ghost"
            className={dashboardGhostButtonClass}
            nativeButton={false}
            render={<Link href="/dashboard/bidang-profesi" />}
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Daftar</span>
          </Button>
        }
      />

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
      >
        <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
          {submitError ? (
            <FormAlert
              variant="error"
              title="Gagal menyimpan bidang profesi"
              message={submitError}
              onDismiss={() => setSubmitError(null)}
            />
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Kolom Kiri (8 kolom) */}
            <div className="space-y-6 lg:col-span-8">
              {/* Identitas & Deskripsi */}
              <DashboardSurfaceCard className="space-y-5 p-5 sm:p-6">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Informasi Bidang Profesi
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Nama bidang bersifat unik secara nasional dan digunakan pada
                    halaman publik serta statistik Satu Data.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Nama */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="bidang-profesi-nama"
                      className="text-[13px] font-medium text-foreground"
                    >
                      Nama Bidang Profesi{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="bidang-profesi-nama"
                      value={nama}
                      onChange={(e) => handleNamaChange(e.target.value)}
                      onBlur={() => validateSingleField("nama")}
                      placeholder="Contoh: Teknologi Informasi"
                      aria-invalid={Boolean(fieldErrors.nama)}
                      aria-describedby={
                        fieldErrors.nama
                          ? "bidang-profesi-nama-error"
                          : undefined
                      }
                      className={cn(
                        dashboardInputClass,
                        fieldErrors.nama &&
                          "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
                      )}
                    />
                    {fieldErrors.nama ? (
                      <p
                        id="bidang-profesi-nama-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs text-destructive"
                      >
                        <AlertCircle
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{fieldErrors.nama}</span>
                      </p>
                    ) : null}
                  </div>

                  {/* Slug */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="bidang-profesi-slug"
                      className="text-[13px] font-medium text-foreground"
                    >
                      Slug URL{" "}
                      <span className="font-normal text-muted-foreground">
                        (opsional)
                      </span>
                    </Label>
                    <Input
                      id="bidang-profesi-slug"
                      value={slug}
                      onChange={(e) => {
                        setSlugManual(true);
                        setSlug(e.target.value);
                        clearFieldError("slug");
                      }}
                      onBlur={() => validateSingleField("slug")}
                      placeholder="teknologi-informasi"
                      aria-invalid={Boolean(fieldErrors.slug)}
                      aria-describedby={
                        fieldErrors.slug
                          ? "bidang-profesi-slug-error"
                          : undefined
                      }
                      className={cn(
                        dashboardInputClass,
                        "font-mono text-[13px]",
                        fieldErrors.slug &&
                          "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
                      )}
                    />
                    {fieldErrors.slug ? (
                      <p
                        id="bidang-profesi-slug-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs text-destructive"
                      >
                        <AlertCircle
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{fieldErrors.slug}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Otomatis dibuat dari nama jika dikosongkan.
                      </p>
                    )}
                  </div>
                </div>

                {/* Deskripsi HTML */}
                <div className="space-y-1.5">
                  <Label className="text-[13px] font-medium text-foreground">
                    Deskripsi Bidang Profesi{" "}
                    <span className="font-normal text-muted-foreground">
                      (opsional)
                    </span>
                  </Label>
                  <div className="overflow-hidden rounded-xl border border-input bg-background">
                    <NewsEditor value={deskripsi} onChange={setDeskripsi} />
                  </div>
                </div>
              </DashboardSurfaceCard>

              {/* Pemetaan Master Pekerjaan */}
              <DashboardSurfaceCard className="space-y-4 p-5 sm:p-6">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Pemetaan Master Pekerjaan
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Satu master pekerjaan hanya terhubung ke satu bidang
                    profesi. Jumlah anggota per bidang akan dihitung otomatis
                    dari anggota terverifikasi yang memilih pekerjaan terkait.
                  </p>
                </div>

                <PekerjaanMappingPicker
                  options={pekerjaanQuery.data ?? []}
                  isLoading={pekerjaanQuery.isLoading}
                  isError={pekerjaanQuery.isError}
                  errorMessage={
                    pekerjaanQuery.error
                      ? extractCmsErrorMessage(
                          pekerjaanQuery.error,
                          "Gagal memuat daftar master pekerjaan.",
                        )
                      : undefined
                  }
                  onRetry={() => pekerjaanQuery.refetch()}
                  selectedUuids={pekerjaanUuids}
                  onChange={setPekerjaanUuids}
                  currentBidangUuid={initial?.uuid ?? null}
                  disabled={isSubmitting}
                />
              </DashboardSurfaceCard>
            </div>

            {/* Kolom Kanan (4 kolom) */}
            <div className="space-y-6 lg:col-span-4">
              {/* Publikasi & Urutan */}
              <DashboardSurfaceCard className="space-y-4 p-5 sm:p-6">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Publikasi &amp; Urutan
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Atur visibilitas publik dan urutan tampilan kartu bidang.
                  </p>
                </div>

                {/* Status Publikasi */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="bidang-profesi-status"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Status Publikasi
                  </Label>
                  <Select
                    value={statusPublikasi}
                    items={STATUS_PUBLIKASI_ITEMS}
                    onValueChange={(val) => {
                      if (val) setStatusPublikasi(val as StatusPublikasi);
                    }}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="bidang-profesi-status"
                      className={cn(dashboardSelectTriggerClass, "w-full")}
                    >
                      <SelectValue placeholder="Pilih status publikasi" />
                    </SelectTrigger>
                    <SelectContent>
                      {allowedStatuses.map((st) => (
                        <SelectItem key={st} value={st}>
                          {STATUS_PUBLIKASI_ITEMS[st]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isArchivedSource ? (
                    <p className="text-xs text-muted-foreground">
                      Item berstatus Arsip hanya dapat dikembalikan ke Tayang.
                    </p>
                  ) : null}
                </div>

                {/* Urutan Tampil */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="bidang-profesi-urutan"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Urutan Tampil{" "}
                    <span className="font-normal text-muted-foreground">
                      (opsional)
                    </span>
                  </Label>
                  <Input
                    id="bidang-profesi-urutan"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={urutan}
                    onChange={(e) => {
                      setUrutan(e.target.value);
                      clearFieldError("urutan");
                    }}
                    onBlur={() => validateSingleField("urutan")}
                    placeholder="Contoh: 1"
                    aria-invalid={Boolean(fieldErrors.urutan)}
                    aria-describedby={
                      fieldErrors.urutan
                        ? "bidang-profesi-urutan-error"
                        : undefined
                    }
                    className={cn(
                      dashboardInputClass,
                      "font-mono tabular-nums",
                      fieldErrors.urutan &&
                        "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
                    )}
                  />
                  {fieldErrors.urutan ? (
                    <p
                      id="bidang-profesi-urutan-error"
                      role="alert"
                      className="flex items-center gap-1.5 text-xs text-destructive"
                    >
                      <AlertCircle
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{fieldErrors.urutan}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Angka lebih kecil tampil lebih awal; kosongkan untuk urut
                      alfabetis.
                    </p>
                  )}
                </div>
              </DashboardSurfaceCard>

              {/* Ikon & Gambar Banner */}
              <DashboardSurfaceCard className="space-y-5 p-5 sm:p-6">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Identitas Visual
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Ikon tampil di kartu ringkas dan gambar banner tampil pada
                    halaman detail.
                  </p>
                </div>

                <BidangProfesiIconPicker
                  id="bidang-profesi-ikon"
                  value={ikon}
                  onChange={(val) => {
                    setIkon(val);
                    clearFieldError("ikon");
                  }}
                  onBlur={() => validateSingleField("ikon")}
                  error={fieldErrors.ikon}
                  disabled={isSubmitting}
                />

                <div className="space-y-1.5 border-t border-black/[0.05] pt-4 dark:border-border/60">
                  <Label className="text-[13px] font-medium text-foreground">
                    Gambar Banner{" "}
                    <span className="font-normal text-muted-foreground">
                      (opsional)
                    </span>
                  </Label>
                  <CmsThumbnailField
                    value={gambar}
                    onChange={setGambar}
                    labelAlt="Pratinjau gambar banner bidang profesi"
                    helperText="Rasio lanskap 16:9 atau 16:10 (JPEG, PNG, WebP), maksimal 5 MB."
                    disabled={isSubmitting}
                  />
                </div>
              </DashboardSurfaceCard>

              {/* Tombol Simpan */}
              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => router.push("/dashboard/bidang-profesi")}
                  className="h-10 rounded-full px-5 text-[13.5px] cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className={cn(dashboardPrimaryButtonClass, "h-10 px-5")}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Menyimpan…</span>
                    </>
                  ) : (
                    <>
                      <Save className="size-4" />
                      <span>
                        {mode === "create"
                          ? "Simpan Bidang Profesi"
                          : "Simpan Perubahan"}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </fieldset>
      </form>
    </DashboardPageShell>
  );
}
