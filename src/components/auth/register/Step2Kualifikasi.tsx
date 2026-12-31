"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import {
  usePublicBidangProfesiList,
  usePublicMasterPekerjaan,
} from "@/hooks/api/useBidangProfesi";
import { useRegistrasiStore } from "@/store/useRegistrasiStore";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const LAINNYA_VALUE = "__LAINNYA__";

const pendidikanOptions = [
  { label: "SMA / SMK Sederajat", value: "SMA/SMK" },
  { label: "Diploma (D1/D2/D3)", value: "D1/D2/D3" },
  { label: "Sarjana (S1 / D4)", value: "S1/D4" },
  { label: "Magister (S2)", value: "S2" },
  { label: "Doktoral (S3)", value: "S3" },
];

const step2Schema = z
  .object({
    tingkatPendidikan: z.string().min(1, "Pilih tingkat pendidikan terakhir"),
    bidangProfesiSelect: z.string().min(1, "Pilih bidang profesi Anda"),
    bidangProfesiLainnya: z.string().trim().optional(),
    pekerjaanSelect: z.string().min(1, "Pilih atau tuliskan pekerjaan saat ini"),
    pekerjaanLainnya: z.string().trim().optional(),
    motivasiBergabung: z
      .string()
      .trim()
      .min(10, "Ceritakan sedikit motivasi Anda (minimal 10 karakter)"),
  })
  .superRefine((values, ctx) => {
    if (
      values.bidangProfesiSelect === LAINNYA_VALUE &&
      (!values.bidangProfesiLainnya || values.bidangProfesiLainnya.length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tuliskan bidang profesi Anda (minimal 3 karakter)",
        path: ["bidangProfesiLainnya"],
      });
    }

    if (
      values.pekerjaanSelect === LAINNYA_VALUE &&
      (!values.pekerjaanLainnya || values.pekerjaanLainnya.length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tuliskan pekerjaan saat ini (minimal 3 karakter)",
        path: ["pekerjaanLainnya"],
      });
    }
  });

type Step2Values = z.infer<typeof step2Schema>;

export function Step2Kualifikasi({
  onNext,
  onPrev,
}: {
  onNext: () => void;
  onPrev: () => void;
}) {
  const { data, updateData } = useRegistrasiStore();

  const bidangProfesiQuery = usePublicBidangProfesiList({ pageSize: 100 });
  const masterPekerjaanQuery = usePublicMasterPekerjaan();

  const bidangList = React.useMemo(
    () => bidangProfesiQuery.data?.items ?? [],
    [bidangProfesiQuery.data?.items],
  );
  const pekerjaanList = React.useMemo(
    () => masterPekerjaanQuery.data ?? [],
    [masterPekerjaanQuery.data],
  );

  const form = useForm<Step2Values>({
    resolver: zodResolver(step2Schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      tingkatPendidikan: data.tingkatPendidikan || "",
      bidangProfesiSelect:
        data.bidangProfesiSelectValue ||
        (data.minatBidang ? LAINNYA_VALUE : ""),
      bidangProfesiLainnya:
        data.bidangProfesiLainnya ||
        (!data.bidangProfesiSelectValue && data.minatBidang
          ? data.minatBidang
          : ""),
      pekerjaanSelect:
        data.pekerjaanSelectValue ||
        data.pekerjaanUuid ||
        (data.pekerjaan ? LAINNYA_VALUE : ""),
      pekerjaanLainnya:
        data.pekerjaanLainnya ||
        (!data.pekerjaanUuid && data.pekerjaan ? data.pekerjaan : ""),
      motivasiBergabung: data.motivasiBergabung || "",
    },
  });

  const selectedBidang = useWatch({
    control: form.control,
    name: "bidangProfesiSelect",
  });
  const selectedPekerjaan = useWatch({
    control: form.control,
    name: "pekerjaanSelect",
  });

  const bidangOptions = React.useMemo(() => {
    const mapped = bidangList.map((b) => ({
      value: b.uuid,
      label: b.nama,
      subLabel:
        b.pekerjaanList.length > 0
          ? b.pekerjaanList
              .slice(0, 3)
              .map((p) => p.nama)
              .join(", ")
          : undefined,
      searchKey: `${b.nama} ${b.pekerjaanList.map((p) => p.nama).join(" ")}`,
    }));

    return [
      ...mapped,
      {
        value: LAINNYA_VALUE,
        label: "Lainnya (Belum Terdaftar)",
        subLabel: "Tuliskan bidang profesi Anda secara manual",
        searchKey: "lainnya belum terdaftar manual",
      },
    ];
  }, [bidangList]);

  // Prioritaskan master pekerjaan yang sesuai dengan Bidang Profesi yang dipilih
  const pekerjaanOptions = React.useMemo(() => {
    const isMasterBidang =
      Boolean(selectedBidang) && selectedBidang !== LAINNYA_VALUE;

    const sorted = [...pekerjaanList].sort((a, b) => {
      if (isMasterBidang) {
        const aMatch = a.bidangProfesiUuid === selectedBidang ? 0 : 1;
        const bMatch = b.bidangProfesiUuid === selectedBidang ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
      }
      return a.nama.localeCompare(b.nama, "id");
    });

    const mapped = sorted.map((p) => ({
      value: p.uuid,
      label: p.nama,
      subLabel: p.bidangProfesi?.nama || undefined,
      searchKey: `${p.nama} ${p.bidangProfesi?.nama ?? ""}`,
    }));

    return [
      ...mapped,
      {
        value: LAINNYA_VALUE,
        label: "Lainnya (Tulis Manual)",
        subLabel: "Jika pekerjaan Anda belum ada di daftar",
        searchKey: "lainnya manual belum ada",
      },
    ];
  }, [pekerjaanList, selectedBidang]);

  function onSubmit(values: Step2Values) {
    const matchedBidang =
      values.bidangProfesiSelect !== LAINNYA_VALUE
        ? bidangList.find((b) => b.uuid === values.bidangProfesiSelect)
        : undefined;

    const resolvedBidangLabel =
      values.bidangProfesiSelect === LAINNYA_VALUE
        ? (values.bidangProfesiLainnya || "").trim()
        : matchedBidang?.nama || "";

    const matchedPekerjaan =
      values.pekerjaanSelect !== LAINNYA_VALUE
        ? pekerjaanList.find((p) => p.uuid === values.pekerjaanSelect)
        : undefined;

    const resolvedPekerjaanLabel =
      values.pekerjaanSelect === LAINNYA_VALUE
        ? (values.pekerjaanLainnya || "").trim()
        : matchedPekerjaan?.nama || "";

    updateData({
      tingkatPendidikan: values.tingkatPendidikan,
      minatBidang: resolvedBidangLabel,
      bidangProfesiSelectValue: values.bidangProfesiSelect,
      bidangProfesiLainnya:
        values.bidangProfesiSelect === LAINNYA_VALUE
          ? (values.bidangProfesiLainnya || "").trim()
          : "",
      pekerjaan: resolvedPekerjaanLabel,
      pekerjaanUuid: matchedPekerjaan?.uuid || undefined,
      pekerjaanSelectValue: values.pekerjaanSelect,
      pekerjaanLainnya:
        values.pekerjaanSelect === LAINNYA_VALUE
          ? (values.pekerjaanLainnya || "").trim()
          : "",
      motivasiBergabung: values.motivasiBergabung.trim(),
    });
    onNext();
  }

  const triggerBase =
    "h-12 w-full rounded-lg border-input bg-transparent px-4 text-base font-normal md:text-sm dark:bg-input/30";

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <div className="grid grid-cols-1 gap-y-6">
          {/* 1. Tingkat Pendidikan */}
          <FormField
            control={form.control}
            name="tingkatPendidikan"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  Tingkat Pendidikan <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <SearchableSelect
                    value={field.value}
                    onValueChange={(val) => {
                      form.setValue("tingkatPendidikan", val, {
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                    }}
                    options={pendidikanOptions}
                    placeholder="Pilih tingkat pendidikan…"
                    searchPlaceholder="Cari pendidikan…"
                    emptyMessage="Tingkat pendidikan tidak ditemukan."
                    triggerClassName={cn(
                      triggerBase,
                      fieldState.error &&
                        "border-destructive ring-1 ring-destructive/20",
                    )}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* 2. Bidang Profesi (dari Master Bidang Profesi) */}
          <FormField
            control={form.control}
            name="bidangProfesiSelect"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  Bidang Profesi <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <SearchableSelect
                    value={field.value}
                    onValueChange={(val) => {
                      form.setValue("bidangProfesiSelect", val, {
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                      if (val !== LAINNYA_VALUE) {
                        form.setValue("bidangProfesiLainnya", "", {
                          shouldValidate: false,
                        });
                      }
                    }}
                    options={bidangOptions}
                    disabled={bidangProfesiQuery.isLoading}
                    placeholder={
                      bidangProfesiQuery.isLoading
                        ? "Memuat daftar bidang profesi…"
                        : "Pilih bidang profesi Anda…"
                    }
                    searchPlaceholder="Cari bidang profesi atau keahlian…"
                    emptyMessage="Bidang profesi tidak ditemukan. Pilih opsi Lainnya."
                    icon={
                      bidangProfesiQuery.isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : undefined
                    }
                    triggerClassName={cn(
                      triggerBase,
                      fieldState.error &&
                        "border-destructive ring-1 ring-destructive/20",
                    )}
                  />
                </FormControl>
                <FormDescription className="text-xs">
                  Pilih bidang profesi yang paling sesuai dengan latar belakang
                  keahlian Anda.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Input Manual Bidang Profesi (jika Lainnya) */}
          {selectedBidang === LAINNYA_VALUE ? (
            <FormField
              control={form.control}
              name="bidangProfesiLainnya"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Sebutkan Bidang Profesi Anda{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      enterKeyHint="next"
                      placeholder="Contoh: Kelautan & Perikanan, Penerbangan, Seni Pertunjukan"
                      className="rounded-lg"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Isian ini dicatat pada berkas pendaftaran Anda untuk
                    ditinjau pengurus.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}

          {/* 3. Pekerjaan Saat Ini (dari Master Pekerjaan + fallback Lainnya) */}
          <FormField
            control={form.control}
            name="pekerjaanSelect"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  Pekerjaan Saat Ini <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <SearchableSelect
                    value={field.value}
                    onValueChange={(val) => {
                      form.setValue("pekerjaanSelect", val, {
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                      if (val !== LAINNYA_VALUE) {
                        form.setValue("pekerjaanLainnya", "", {
                          shouldValidate: false,
                        });
                        // Jika pekerjaan terpetakan ke suatu Bidang Profesi dan user belum memilih bidang, otomatis bantu pilihkan
                        const matched = pekerjaanList.find(
                          (p) => p.uuid === val,
                        );
                        if (
                          matched?.bidangProfesiUuid &&
                          !form.getValues("bidangProfesiSelect")
                        ) {
                          form.setValue(
                            "bidangProfesiSelect",
                            matched.bidangProfesiUuid,
                            { shouldValidate: true },
                          );
                        }
                      }
                    }}
                    options={pekerjaanOptions}
                    disabled={masterPekerjaanQuery.isLoading}
                    placeholder={
                      masterPekerjaanQuery.isLoading
                        ? "Memuat daftar pekerjaan…"
                        : "Pilih pekerjaan saat ini…"
                    }
                    searchPlaceholder="Cari pekerjaan (mis. Dokter, Dosen, Programmer)…"
                    emptyMessage="Pekerjaan tidak ditemukan. Pilih Lainnya (Tulis Manual)."
                    icon={
                      masterPekerjaanQuery.isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : undefined
                    }
                    triggerClassName={cn(
                      triggerBase,
                      fieldState.error &&
                        "border-destructive ring-1 ring-destructive/20",
                    )}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Input Manual Pekerjaan (jika Lainnya) */}
          {selectedPekerjaan === LAINNYA_VALUE ? (
            <FormField
              control={form.control}
              name="pekerjaanLainnya"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Sebutkan Pekerjaan Saat Ini{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="organization-title"
                      enterKeyHint="next"
                      placeholder="Contoh: Wiraswasta, Konsultan Pajak, Arsitek"
                      className="rounded-lg"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}

          {/* 4. Motivasi Bergabung */}
          <FormField
            control={form.control}
            name="motivasiBergabung"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Motivasi Bergabung <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder="Ceritakan alasan dan kontribusi yang ingin Anda berikan di PIKI..."
                    className="rounded-lg px-4 py-3 text-base md:text-sm"
                    {...field}
                  />
                </FormControl>
                <FormDescription className="text-xs">
                  Minimal 10 karakter.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-6 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={onPrev}
            size="lg"
            className="min-h-11 w-full cursor-pointer rounded-lg sm:w-auto"
          >
            <ArrowLeft className="mr-2 w-4 h-4" aria-hidden="true" /> Kembali
          </Button>
          <Button
            type="submit"
            size="lg"
            className="min-h-11 w-full cursor-pointer rounded-lg sm:w-auto"
          >
            Lanjut <ArrowRight className="ml-2 w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </Form>
  );
}
