"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
import { useRegistrasiStore } from "@/store/useRegistrasiStore";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Loader2,
  MapPin,
  RotateCcw,
} from "lucide-react";
import { useRegisteredDpcList } from "@/hooks/api/useWilayah";
import { cn } from "@/lib/utils";

const step3Schema = z.object({
  dpcId: z.string().min(1, "Pilih Dewan Pimpinan Cabang (DPC) tempat bergabung"),
});

type Step3Values = z.infer<typeof step3Schema>;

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
    isLoading,
    isError,
    refetch,
  } = useRegisteredDpcList();

  const form = useForm<Step3Values>({
    resolver: zodResolver(step3Schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      dpcId: data.dpcId || "",
    },
  });

  const selectedDpcId = useWatch({ control: form.control, name: "dpcId" });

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
      sortedDpcList.map((item) => {
        const dpdText = item.dpd ? `DPD ${item.dpd}` : "DPD Pengampu";
        return {
          value: String(item.id),
          label: item.dpc,
          subLabel: dpdText,
          searchKey: `${item.dpc} ${item.dpd} ${item.kode_kabupaten ?? ""} ${item.kode_provinsi ?? ""}`,
        };
      }),
    [sortedDpcList],
  );

  const selectedDpc = React.useMemo(
    () => sortedDpcList.find((item) => String(item.id) === selectedDpcId),
    [sortedDpcList, selectedDpcId],
  );

  function onSubmit(values: Step3Values) {
    const matched = sortedDpcList.find(
      (item) => String(item.id) === values.dpcId,
    );

    if (!matched) {
      form.setError("dpcId", {
        type: "manual",
        message: "DPC terpilih tidak ditemukan. Silakan pilih kembali.",
      });
      return;
    }

    updateData({
      dpcId: String(matched.id),
      dpc: matched.dpc,
      dpp: matched.dpd,
      kode_provinsi: matched.kode_provinsi || "",
      kode_kabupaten: matched.kode_kabupaten || "",
    });

    onNext();
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5 sm:space-y-6"
      >
        {isError ? (
          <div className="space-y-2">
            <FormAlert
              variant="error"
              title="Gagal memuat daftar cabang terdaftar"
              message="Periksa koneksi internet Anda lalu muat ulang daftar DPC PIKI."
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer gap-1.5"
              onClick={() => void refetch()}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Muat Ulang Daftar DPC
            </Button>
          </div>
        ) : null}

        <div className="space-y-4 sm:space-y-5">
          {/* 1. Pilihan DPC Terdaftar */}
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
                    value={field.value}
                    onValueChange={(val) => {
                      form.setValue("dpcId", val, {
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                    }}
                    options={dpcOptions}
                    disabled={isLoading || isError}
                    placeholder={
                      isLoading
                        ? "Memuat daftar DPC terdaftar…"
                        : "Cari kota/kabupaten atau nama DPC…"
                    }
                    searchPlaceholder="Ketik nama kota, kabupaten, atau provinsi…"
                    emptyMessage="DPC belum terdaftar untuk kata kunci tersebut."
                    icon={
                      isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <MapPin className="size-4" aria-hidden="true" />
                      )
                    }
                    triggerClassName={cn(
                      "h-12 w-full rounded-sm border-input bg-transparent px-4 text-base md:text-sm font-normal",
                      fieldState.error &&
                        "border-destructive ring-1 ring-destructive/20",
                    )}
                  />
                </FormControl>
                <FormDescription className="text-xs">
                  Menampilkan seluruh DPC PIKI yang telah resmi terbentuk.
                  Pendaftaran Anda akan diteruskan untuk verifikasi oleh
                  pengurus DPC terpilih.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* 2. DPD Pengampu (Otomatis Terikat dengan DPC) */}
          <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Dewan Pimpinan Daerah (DPD)
                </p>
                <p
                  className={cn(
                    "text-sm font-semibold",
                    selectedDpc ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {selectedDpc
                    ? selectedDpc.dpd
                      ? `DPD ${selectedDpc.dpd}`
                      : "Terhubung ke DPD Pengampu"
                    : "Terisi otomatis setelah Anda memilih DPC"}
                </p>
                {selectedDpc ? (
                  <p className="text-xs text-muted-foreground">
                    Cabang terpilih:{" "}
                    <span className="font-medium text-foreground">
                      DPC {selectedDpc.dpc}
                    </span>
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5 pt-3 sm:pt-4">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={onPrev}
            className="w-full sm:w-auto cursor-pointer"
          >
            <ArrowLeft className="mr-2 w-4 h-4" aria-hidden="true" /> Kembali
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={isLoading || dpcList.length === 0}
            className="w-full sm:w-auto cursor-pointer"
          >
            Lanjut <ArrowRight className="ml-2 w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </Form>
  );
}
