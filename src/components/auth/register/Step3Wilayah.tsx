"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Globe2,
  Loader2,
  MapPin,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useDpp, useRegisteredDpcList } from "@/hooks/api/useWilayah";
import type {
  JenisPengajuan,
  LingkupWilayah,
  TingkatKeanggotaan,
} from "@/lib/kta-display";
import { cn } from "@/lib/utils";
import { useRegistrasiStore } from "@/store/useRegistrasiStore";

interface DpdOptionItem {
  dpd: string;
  kode_provinsi?: string | null;
}

const UPPERCASE_ACRONYMS = new Set(["DKI", "DI", "DIY", "NTB", "NTT", "NAD"]);

function formatDpdDisplayName(raw?: string | null): string {
  if (!raw || !raw.trim()) return "DPD Pengampu";
  const cleaned = raw.trim().replace(/^dpd\s+/i, "");
  const formatted = cleaned
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (UPPERCASE_ACRONYMS.has(upper)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
  return `DPD ${formatted}`;
}

const step3Schema = z
  .object({
    lingkupWilayah: z.enum(["DAERAH", "PUSAT"]),
    jenisPengajuan: z.enum(["ANGGOTA", "PENGURUS"]),
    tingkatKeanggotaan: z.enum(["DPP", "DPD", "DPC"]),
    dpcId: z.string().optional(),
    dpdValue: z.string().optional(),
  })
  .superRefine((vals, ctx) => {
    if (vals.tingkatKeanggotaan === "DPD" && vals.jenisPengajuan === "ANGGOTA") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Anggota biasa hanya tersedia di tingkat DPC atau DPP. Tingkat DPD khusus untuk Pengurus.",
        path: ["tingkatKeanggotaan"],
      });
    }
    if (vals.tingkatKeanggotaan === "DPC" && !vals.dpcId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih Dewan Pimpinan Cabang (DPC) tempat bergabung.",
        path: ["dpcId"],
      });
    }
    if (vals.tingkatKeanggotaan === "DPD" && !vals.dpdValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih Dewan Pimpinan Daerah (DPD) provinsi Anda.",
        path: ["dpdValue"],
      });
    }
  });

type Step3Values = z.infer<typeof step3Schema>;

function RadioFieldOption({
  name,
  value,
  checked,
  onSelect,
  label,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  label: string;
}) {
  return (
    <label
      className={cn(
        "flex h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 text-base transition-colors duration-150 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40 md:text-sm",
        checked
          ? "border-primary bg-primary/[0.03] font-medium text-foreground dark:border-blue-400 dark:bg-blue-500/[0.06]"
          : "border-input bg-transparent text-foreground hover:border-foreground/35 dark:bg-input/30 dark:hover:border-foreground/40",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
          checked
            ? "border-primary dark:border-blue-400"
            : "border-foreground/40",
        )}
      >
        {checked ? (
          <span className="size-2.5 rounded-full bg-primary dark:bg-blue-400" />
        ) : null}
      </span>
      <span className="truncate">{label}</span>
    </label>
  );
}

const SELECT_TRIGGER_CLASS =
  "h-12 w-full rounded-lg border-input bg-transparent px-4 text-base font-normal md:text-sm dark:bg-input/30";

export function Step3Wilayah({
  onNext,
  onPrev,
}: {
  onNext: () => void;
  onPrev: () => void;
}) {
  const { data, updateData } = useRegistrasiStore();

  const {
    data: dpcList = [],
    isLoading: isLoadingDpc,
    isError: isErrorDpc,
    refetch: refetchDpc,
  } = useRegisteredDpcList();

  const {
    data: dpdResponse,
    isLoading: isLoadingDpd,
    isError: isErrorDpd,
    refetch: refetchDpd,
  } = useDpp();

  const dpdList = React.useMemo<DpdOptionItem[]>(() => {
    const raw = dpdResponse?.data;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item: DpdOptionItem) => Boolean(item?.dpd))
      .sort((a: DpdOptionItem, b: DpdOptionItem) =>
        (a.dpd || "").localeCompare(b.dpd || "", "id"),
      );
  }, [dpdResponse]);

  const initialTingkat: TingkatKeanggotaan =
    data.tingkatKeanggotaan ??
    (data.lingkupWilayah === "PUSAT" ? "DPP" : "DPC");
  const initialLingkup: LingkupWilayah =
    data.lingkupWilayah ?? (initialTingkat === "DPP" ? "PUSAT" : "DAERAH");
  const initialJenis: JenisPengajuan = data.jenisPengajuan ?? "ANGGOTA";

  const form = useForm<Step3Values>({
    resolver: zodResolver(step3Schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      lingkupWilayah: initialLingkup,
      jenisPengajuan: initialJenis,
      tingkatKeanggotaan:
        initialLingkup === "PUSAT"
          ? "DPP"
          : initialJenis === "ANGGOTA"
            ? "DPC"
            : initialTingkat === "DPD"
              ? "DPD"
              : "DPC",
      dpcId: data.dpcId || "",
      dpdValue: data.dpdKode || data.dpp || "",
    },
  });

  const lingkup = useWatch({ control: form.control, name: "lingkupWilayah" });
  const jenis = useWatch({ control: form.control, name: "jenisPengajuan" });
  const tingkat = useWatch({ control: form.control, name: "tingkatKeanggotaan" });
  const selectedDpcId = useWatch({ control: form.control, name: "dpcId" });
  const selectedDpdValue = useWatch({ control: form.control, name: "dpdValue" });

  const handleSelectLingkup = (nextLingkup: LingkupWilayah) => {
    form.setValue("lingkupWilayah", nextLingkup, { shouldValidate: true });
    if (nextLingkup === "PUSAT") {
      form.setValue("tingkatKeanggotaan", "DPP", { shouldValidate: true });
      form.clearErrors(["dpcId", "dpdValue", "tingkatKeanggotaan"]);
    } else {
      const nextTingkat: TingkatKeanggotaan =
        jenis === "PENGURUS" && tingkat === "DPD" ? "DPD" : "DPC";
      form.setValue("tingkatKeanggotaan", nextTingkat, { shouldValidate: true });
    }
  };

  const handleSelectJenis = (nextJenis: JenisPengajuan) => {
    form.setValue("jenisPengajuan", nextJenis, { shouldValidate: true });
    if (lingkup === "PUSAT") {
      form.setValue("tingkatKeanggotaan", "DPP", { shouldValidate: true });
    } else if (nextJenis === "ANGGOTA") {
      form.setValue("tingkatKeanggotaan", "DPC", { shouldValidate: true });
      form.clearErrors("dpdValue");
    }
  };

  const handleSelectTingkatDaerah = (nextTingkat: "DPC" | "DPD") => {
    form.setValue("tingkatKeanggotaan", nextTingkat, { shouldValidate: true });
    form.clearErrors(["dpcId", "dpdValue", "tingkatKeanggotaan"]);
  };

  const sortedDpcList = React.useMemo(
    () =>
      [...dpcList].sort(
        (a, b) =>
          (a.dpc || "").localeCompare(b.dpc || "", "id") ||
          (a.dpd || "").localeCompare(b.dpd || "", "id"),
      ),
    [dpcList],
  );

  const dpcOptions = React.useMemo(
    () =>
      sortedDpcList.map((item) => ({
        value: String(item.id),
        label: item.dpc,
        subLabel: formatDpdDisplayName(item.dpd),
        searchKey: `${item.dpc} ${item.dpd} ${item.kode_kabupaten ?? ""} ${item.kode_provinsi ?? ""}`,
      })),
    [sortedDpcList],
  );

  const dpdOptions = React.useMemo(
    () =>
      dpdList.map((item) => ({
        value: item.kode_provinsi || item.dpd,
        label: formatDpdDisplayName(item.dpd),
        subLabel: item.kode_provinsi ? `Kode ${item.kode_provinsi}` : undefined,
        searchKey: `${item.dpd} ${item.kode_provinsi ?? ""}`,
      })),
    [dpdList],
  );

  const selectedDpc = React.useMemo(
    () => sortedDpcList.find((item) => String(item.id) === selectedDpcId),
    [sortedDpcList, selectedDpcId],
  );

  const selectedDpd = React.useMemo(
    () =>
      dpdList.find(
        (item) => (item.kode_provinsi || item.dpd) === selectedDpdValue,
      ),
    [dpdList, selectedDpdValue],
  );

  function onSubmit(values: Step3Values) {
    if (values.tingkatKeanggotaan === "DPP") {
      updateData({
        lingkupWilayah: "PUSAT",
        jenisPengajuan: values.jenisPengajuan,
        tingkatKeanggotaan: "DPP",
        dpcId: "",
        dpdKode: "",
        dpc: "",
        dpp: "",
        kode_provinsi: "",
        kode_kabupaten: "",
      });
      onNext();
      return;
    }

    if (values.tingkatKeanggotaan === "DPD") {
      const matchedDpd = dpdList.find(
        (item) => (item.kode_provinsi || item.dpd) === values.dpdValue,
      );
      if (!matchedDpd) {
        form.setError("dpdValue", {
          type: "manual",
          message: "DPD terpilih tidak ditemukan. Silakan pilih kembali.",
        });
        return;
      }

      updateData({
        lingkupWilayah: "DAERAH",
        jenisPengajuan: values.jenisPengajuan,
        tingkatKeanggotaan: "DPD",
        dpcId: "",
        dpdKode: matchedDpd.kode_provinsi || matchedDpd.dpd,
        dpc: "",
        dpp: matchedDpd.dpd,
        kode_provinsi: matchedDpd.kode_provinsi || "",
        kode_kabupaten: "",
      });
      onNext();
      return;
    }

    const matchedDpc = sortedDpcList.find(
      (item) => String(item.id) === values.dpcId,
    );
    if (!matchedDpc) {
      form.setError("dpcId", {
        type: "manual",
        message: "DPC terpilih tidak ditemukan. Silakan pilih kembali.",
      });
      return;
    }

    updateData({
      lingkupWilayah: "DAERAH",
      jenisPengajuan: values.jenisPengajuan,
      tingkatKeanggotaan: "DPC",
      dpcId: String(matchedDpc.id),
      dpdKode: "",
      dpc: matchedDpc.dpc,
      dpp: matchedDpc.dpd,
      kode_provinsi: matchedDpc.kode_provinsi || "",
      kode_kabupaten: matchedDpc.kode_kabupaten || "",
    });
    onNext();
  }

  const showDpcError = tingkat === "DPC" && isErrorDpc;
  const showDpdError = tingkat === "DPD" && isErrorDpd;

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        {showDpcError ? (
          <div className="space-y-2">
            <FormAlert
              variant="error"
              title="Gagal memuat daftar DPC terdaftar"
              message="Periksa koneksi internet Anda lalu muat ulang daftar cabang PIKI."
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 cursor-pointer gap-1.5 rounded-lg"
              onClick={() => void refetchDpc()}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Muat Ulang Daftar DPC
            </Button>
          </div>
        ) : null}

        {showDpdError ? (
          <div className="space-y-2">
            <FormAlert
              variant="error"
              title="Gagal memuat daftar DPD terdaftar"
              message="Periksa koneksi internet Anda lalu muat ulang daftar DPD provinsi."
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 cursor-pointer gap-1.5 rounded-lg"
              onClick={() => void refetchDpd()}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Muat Ulang Daftar DPD
            </Button>
          </div>
        ) : null}

        {/* Lingkup Wilayah */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Lingkup Keanggotaan <span className="text-destructive">*</span>
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <RadioFieldOption
              name="lingkupWilayah"
              value="DAERAH"
              checked={lingkup === "DAERAH"}
              onSelect={() => handleSelectLingkup("DAERAH")}
              label="Daerah"
            />
            <RadioFieldOption
              name="lingkupWilayah"
              value="PUSAT"
              checked={lingkup === "PUSAT"}
              onSelect={() => handleSelectLingkup("PUSAT")}
              label="Pusat (DPP)"
            />
          </div>
        </fieldset>

        {/* Jenis Pengajuan */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Jenis Pengajuan <span className="text-destructive">*</span>
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <RadioFieldOption
              name="jenisPengajuan"
              value="ANGGOTA"
              checked={jenis === "ANGGOTA"}
              onSelect={() => handleSelectJenis("ANGGOTA")}
              label="Anggota"
            />
            <RadioFieldOption
              name="jenisPengajuan"
              value="PENGURUS"
              checked={jenis === "PENGURUS"}
              onSelect={() => handleSelectJenis("PENGURUS")}
              label="Pengurus"
            />
          </div>
          <p className="pt-0.5 text-xs text-muted-foreground">
            {jenis === "PENGURUS"
              ? "Pengurus tetap tercatat sebagai anggota resmi dan menerima KTA Digital."
              : lingkup === "PUSAT"
                ? "Keanggotaan reguler langsung di bawah Dewan Pimpinan Pusat (DPP PIKI)."
                : "Keanggotaan reguler di tingkat daerah berada di bawah DPC."}
          </p>
        </fieldset>

        {/* Tingkat Kepengurusan Daerah (Khusus Daerah + Pengurus) */}
        {lingkup === "DAERAH" && jenis === "PENGURUS" ? (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">
              Tingkat Kepengurusan <span className="text-destructive">*</span>
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <RadioFieldOption
                name="tingkatDaerah"
                value="DPC"
                checked={tingkat === "DPC"}
                onSelect={() => handleSelectTingkatDaerah("DPC")}
                label="DPC (Kabupaten / Kota)"
              />
              <RadioFieldOption
                name="tingkatDaerah"
                value="DPD"
                checked={tingkat === "DPD"}
                onSelect={() => handleSelectTingkatDaerah("DPD")}
                label="DPD (Provinsi)"
              />
            </div>
          </fieldset>
        ) : null}

        {/* Pilihan DPC */}
        {tingkat === "DPC" ? (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="dpcId"
              render={({ field, fieldState }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>
                    Dewan Pimpinan Cabang (DPC){" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <SearchableSelect
                      value={field.value || ""}
                      onValueChange={(val) => {
                        form.setValue("dpcId", val, {
                          shouldValidate: true,
                          shouldTouch: true,
                        });
                      }}
                      options={dpcOptions}
                      disabled={isLoadingDpc || isErrorDpc}
                      placeholder={
                        isLoadingDpc
                          ? "Memuat daftar DPC terdaftar..."
                          : "Cari kota/kabupaten atau nama DPC..."
                      }
                      searchPlaceholder="Ketik nama kota, kabupaten, atau provinsi..."
                      emptyMessage="DPC belum terdaftar untuk kata kunci tersebut."
                      icon={
                        isLoadingDpc ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <MapPin className="size-4" aria-hidden="true" />
                        )
                      }
                      triggerClassName={cn(
                        SELECT_TRIGGER_CLASS,
                        fieldState.error &&
                          "border-destructive ring-1 ring-destructive/20",
                      )}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Berkas pendaftaran akan diperiksa oleh pengurus DPC
                    terpilih.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col gap-1 rounded-lg border border-border/60 bg-muted/20 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-muted-foreground">
                DPD Pengampu (Otomatis)
              </span>
              <span className="font-medium text-foreground">
                {selectedDpc
                  ? formatDpdDisplayName(selectedDpc.dpd)
                  : "Terisi otomatis setelah memilih DPC"}
              </span>
            </div>
          </div>
        ) : null}

        {/* Pilihan DPD (Khusus Daerah + Pengurus + DPD) */}
        {tingkat === "DPD" ? (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="dpdValue"
              render={({ field, fieldState }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>
                    Dewan Pimpinan Daerah (DPD Provinsi){" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <SearchableSelect
                      value={field.value || ""}
                      onValueChange={(val) => {
                        form.setValue("dpdValue", val, {
                          shouldValidate: true,
                          shouldTouch: true,
                        });
                      }}
                      options={dpdOptions}
                      disabled={isLoadingDpd || isErrorDpd}
                      placeholder={
                        isLoadingDpd
                          ? "Memuat daftar DPD provinsi..."
                          : "Pilih DPD provinsi..."
                      }
                      searchPlaceholder="Ketik nama provinsi..."
                      emptyMessage="DPD provinsi tidak ditemukan."
                      icon={
                        isLoadingDpd ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Globe2 className="size-4" aria-hidden="true" />
                        )
                      }
                      triggerClassName={cn(
                        SELECT_TRIGGER_CLASS,
                        fieldState.error &&
                          "border-destructive ring-1 ring-destructive/20",
                      )}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Berkas pengajuan pengurus DPD akan diperiksa oleh pengurus
                    DPD terpilih dan DPP PIKI.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedDpd ? (
              <div className="flex flex-col gap-1 rounded-lg border border-border/60 bg-muted/20 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-muted-foreground">
                  Unit Verifikasi
                </span>
                <span className="font-medium text-foreground">
                  Pengurus · {formatDpdDisplayName(selectedDpd.dpd)}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Info DPP Pusat */}
        {tingkat === "DPP" ? (
          <div className="rounded-lg border border-border/60 bg-muted/20 px-4 py-3.5 text-sm">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-muted-foreground">
                Unit Verifikasi
              </span>
              <span className="font-medium text-foreground">
                {jenis === "PENGURUS"
                  ? "Pengurus · DPP PIKI (Pusat)"
                  : "Anggota · DPP PIKI (Pusat)"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Pendaftaran langsung masuk antrean verifikasi DPP PIKI Pusat.
              Wilayah pada KTA Digital tetap mengikuti kabupaten/kota KTP Anda.
            </p>
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-3 pt-6 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={onPrev}
            className="min-h-11 w-full cursor-pointer rounded-lg sm:w-auto"
          >
            <ArrowLeft className="mr-2 size-4" aria-hidden="true" /> Kembali
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={
              (tingkat === "DPC" && (isLoadingDpc || dpcList.length === 0)) ||
              (tingkat === "DPD" && (isLoadingDpd || dpdList.length === 0))
            }
            className="min-h-11 w-full cursor-pointer rounded-lg sm:w-auto"
          >
            Lanjut ke Unggah KTP{" "}
            <ArrowRight className="ml-2 size-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </Form>
  );
}
