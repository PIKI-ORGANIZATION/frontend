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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useRegistrasiStore } from "@/store/useRegistrasiStore";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Check,
  ChevronsUpDown,
  RotateCcw,
} from "lucide-react";
import { useDpp, useDpc } from "@/hooks/api/useWilayah";
import { cn } from "@/lib/utils";

const step3Schema = z.object({
  dpp: z.string().min(1, "Pilih Provinsi (DPD) terlebih dahulu"),
  dpcId: z.string().min(1, "Pilih Kabupaten/Kota (DPC) tempat mendaftar"),
});

type Step3Values = z.infer<typeof step3Schema>;

interface DppData {
  dpp: string;
  kode_provinsi: string | null;
}

interface DpcData {
  id: string | number;
  dpp: string;
  dpc: string;
  kode_provinsi?: string;
  kode_kabupaten?: string;
}

export function Step3Wilayah({
  onNext,
  onPrev,
}: {
  onNext: () => void;
  onPrev: () => void;
}) {
  const { data, updateData } = useRegistrasiStore();

  const form = useForm<Step3Values>({
    resolver: zodResolver(step3Schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      dpp: data.dpp || "",
      dpcId: data.dpcId || "",
    },
  });

  const selectedDpp = useWatch({ control: form.control, name: "dpp" });

  const {
    data: dppList,
    isLoading: isLoadingDpp,
    isError: isErrorDpp,
    refetch: refetchDpp,
  } = useDpp();

  const selectedDppData = React.useMemo(() => {
    return dppList?.data?.find((d: DppData) => d.dpp === selectedDpp);
  }, [dppList, selectedDpp]);

  const sortedDppList = React.useMemo(() => {
    if (!dppList?.data) return [];
    return [...dppList.data].sort((a: DppData, b: DppData) =>
      a.dpp.localeCompare(b.dpp, "id"),
    );
  }, [dppList]);

  const {
    data: dpcList,
    isLoading: isLoadingDpc,
    isError: isErrorDpc,
    refetch: refetchDpc,
  } = useDpc(selectedDpp, selectedDppData?.kode_provinsi || undefined);

  const [openDpp, setOpenDpp] = React.useState(false);
  const [openDpc, setOpenDpc] = React.useState(false);

  function onSubmit(values: Step3Values) {
    const matchedDpp = dppList?.data?.find(
      (d: DppData) => d.dpp === values.dpp,
    );
    const matchedDpc = dpcList?.data?.find(
      (d: DpcData) => d.id.toString() === values.dpcId,
    );

    updateData({
      dpp: values.dpp,
      dpcId: values.dpcId,
      kode_provinsi: matchedDpp?.kode_provinsi || "",
      dpc: matchedDpc?.dpc || "",
      kode_kabupaten: matchedDpc?.kode_kabupaten || "",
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
        {(isErrorDpp || isErrorDpc) && (
          <div className="space-y-2">
            <FormAlert
              variant="error"
              title="Gagal memuat daftar wilayah"
              message="Periksa koneksi internet Anda lalu coba muat ulang daftar provinsi/kabupaten."
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer gap-1.5"
              onClick={() => {
                if (isErrorDpp) void refetchDpp();
                if (isErrorDpc) void refetchDpc();
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Muat Ulang Wilayah
            </Button>
          </div>
        )}

        <div className="space-y-4 sm:space-y-5">
          <FormField
            control={form.control}
            name="dpp"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  Provinsi (DPD) <span className="text-destructive">*</span>
                </FormLabel>
                <Popover open={openDpp} onOpenChange={setOpenDpp}>
                  <PopoverTrigger
                    render={
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={openDpp}
                          aria-invalid={Boolean(fieldState.error)}
                          className={cn(
                            "w-full justify-between h-12 px-4 font-normal cursor-pointer rounded-sm border-input bg-transparent text-base md:text-sm",
                            !field.value && "text-muted-foreground",
                            fieldState.error &&
                              "border-destructive ring-1 ring-destructive/20",
                          )}
                          disabled={isLoadingDpp}
                        >
                          <span className="truncate">
                            {isLoadingDpp ? (
                              <span className="flex items-center">
                                <Loader2
                                  className="mr-2 h-4 w-4 animate-spin"
                                  aria-hidden="true"
                                />
                                Memuat daftar provinsi...
                              </span>
                            ) : field.value ? (
                              dppList?.data?.find(
                                (d: DppData) => d.dpp === field.value,
                              )?.dpp || field.value
                            ) : (
                              "Pilih Provinsi..."
                            )}
                          </span>
                          <ChevronsUpDown
                            className="ml-2 h-4 w-4 shrink-0 opacity-50"
                            aria-hidden="true"
                          />
                        </Button>
                      </FormControl>
                    }
                  />
                  <PopoverContent
                    className="w-[var(--anchor-width,280px)] min-w-[240px] p-0"
                    align="start"
                  >
                    <Command>
                      <CommandInput placeholder="Cari provinsi..." />
                      <CommandList
                        data-lenis-prevent
                        className="max-h-60 overflow-y-auto overscroll-contain"
                      >
                        <CommandEmpty>Provinsi tidak ditemukan.</CommandEmpty>
                        <CommandGroup>
                          {sortedDppList.map((dpp: DppData) => (
                            <CommandItem
                              key={dpp.dpp}
                              value={dpp.dpp}
                              className="cursor-pointer"
                              onSelect={() => {
                                const changed = field.value !== dpp.dpp;
                                form.setValue("dpp", dpp.dpp, {
                                  shouldValidate: true,
                                  shouldTouch: true,
                                });
                                if (changed) {
                                  form.setValue("dpcId", "", {
                                    shouldValidate: false,
                                  });
                                }
                                setOpenDpp(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4 text-primary",
                                  field.value === dpp.dpp
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                                aria-hidden="true"
                              />
                              {dpp.dpp}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dpcId"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  Kabupaten / Kota (DPC){" "}
                  <span className="text-destructive">*</span>
                </FormLabel>
                <Popover open={openDpc} onOpenChange={setOpenDpc}>
                  <PopoverTrigger
                    render={
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={openDpc}
                          aria-invalid={Boolean(fieldState.error)}
                          className={cn(
                            "w-full justify-between h-12 px-4 font-normal cursor-pointer rounded-sm border-input bg-transparent text-base md:text-sm",
                            !field.value && "text-muted-foreground",
                            fieldState.error &&
                              "border-destructive ring-1 ring-destructive/20",
                          )}
                          disabled={!selectedDpp || isLoadingDpc}
                        >
                          <span className="truncate">
                            {isLoadingDpc ? (
                              <span className="flex items-center">
                                <Loader2
                                  className="mr-2 h-4 w-4 animate-spin"
                                  aria-hidden="true"
                                />
                                Memuat kabupaten/kota...
                              </span>
                            ) : field.value ? (
                              dpcList?.data?.find(
                                (d: DpcData) => d.id.toString() === field.value,
                              )?.dpc || data.dpc || "Terpilih"
                            ) : !selectedDpp ? (
                              "Pilih Provinsi terlebih dahulu..."
                            ) : (
                              "Pilih Kabupaten/Kota..."
                            )}
                          </span>
                          <ChevronsUpDown
                            className="ml-2 h-4 w-4 shrink-0 opacity-50"
                            aria-hidden="true"
                          />
                        </Button>
                      </FormControl>
                    }
                  />
                  <PopoverContent
                    className="w-[var(--anchor-width,280px)] min-w-[240px] p-0"
                    align="start"
                  >
                    <Command>
                      <CommandInput placeholder="Cari kabupaten/kota..." />
                      <CommandList
                        data-lenis-prevent
                        className="max-h-60 overflow-y-auto overscroll-contain"
                      >
                        <CommandEmpty>
                          Kabupaten/kota tidak ditemukan.
                        </CommandEmpty>
                        <CommandGroup>
                          {dpcList?.data?.map((dpc: DpcData) => (
                            <CommandItem
                              key={dpc.id}
                              value={dpc.dpc}
                              className="cursor-pointer"
                              onSelect={() => {
                                form.setValue("dpcId", dpc.id.toString(), {
                                  shouldValidate: true,
                                  shouldTouch: true,
                                });
                                setOpenDpc(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4 text-primary",
                                  field.value === dpc.id.toString()
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                                aria-hidden="true"
                              />
                              {dpc.dpc}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormDescription className="text-xs">
                  Anda akan terdaftar secara resmi di DPC ini.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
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
            className="w-full sm:w-auto cursor-pointer"
          >
            Lanjut <ArrowRight className="ml-2 w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </Form>
  );
}
