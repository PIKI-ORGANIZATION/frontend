"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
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
import { ArrowLeft, ArrowRight, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

const step2Schema = z.object({
  tingkatPendidikan: z.string().min(1, "Pilih tingkat pendidikan terakhir"),
  pekerjaan: z
    .string()
    .trim()
    .min(3, "Pekerjaan wajib diisi (minimal 3 karakter)"),
  minatBidang: z.string().min(1, "Pilih minat bidang pelayanan"),
  motivasiBergabung: z
    .string()
    .trim()
    .min(10, "Ceritakan sedikit motivasi Anda (minimal 10 karakter)"),
});

type Step2Values = z.infer<typeof step2Schema>;

const pendidikanOptions = [
  { label: "SMA / SMK Sederajat", value: "SMA/SMK" },
  { label: "Diploma (D1/D2/D3)", value: "D1/D2/D3" },
  { label: "Sarjana (S1 / D4)", value: "S1/D4" },
  { label: "Magister (S2)", value: "S2" },
  { label: "Doktoral (S3)", value: "S3" },
];

const minatOptions = [
  { label: "Kerohanian & Teologi", value: "Kerohanian & Teologi" },
  { label: "Pendidikan & SDM", value: "Pendidikan & SDM" },
  { label: "Hukum & Advokasi HAM", value: "Hukum & HAM" },
  { label: "Ekonomi & Kewirausahaan", value: "Ekonomi & Kewirausahaan" },
  { label: "Sosial & Lingkungan Hidup", value: "Sosial & Lingkungan" },
  { label: "Media & Komunikasi Publik", value: "Media & Komunikasi" },
  { label: "Lainnya", value: "Lainnya" },
];

export function Step2Kualifikasi({
  onNext,
  onPrev,
}: {
  onNext: () => void;
  onPrev: () => void;
}) {
  const { data, updateData } = useRegistrasiStore();

  const [openPendidikan, setOpenPendidikan] = React.useState(false);
  const [openBidang, setOpenBidang] = React.useState(false);

  const form = useForm<Step2Values>({
    resolver: zodResolver(step2Schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      tingkatPendidikan: data.tingkatPendidikan || "",
      pekerjaan: data.pekerjaan || "",
      minatBidang: data.minatBidang || "",
      motivasiBergabung: data.motivasiBergabung || "",
    },
  });

  function onSubmit(values: Step2Values) {
    updateData({
      tingkatPendidikan: values.tingkatPendidikan,
      pekerjaan: values.pekerjaan.trim(),
      minatBidang: values.minatBidang,
      motivasiBergabung: values.motivasiBergabung.trim(),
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <FormField
            control={form.control}
            name="tingkatPendidikan"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col md:col-span-2">
                <FormLabel>
                  Tingkat Pendidikan <span className="text-destructive">*</span>
                </FormLabel>
                <Popover open={openPendidikan} onOpenChange={setOpenPendidikan}>
                  <PopoverTrigger
                    render={
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={openPendidikan}
                          aria-invalid={Boolean(fieldState.error)}
                          className={cn(
                            "w-full justify-between h-12 px-4 font-normal cursor-pointer rounded-sm border-input bg-transparent text-base md:text-sm",
                            !field.value && "text-muted-foreground",
                            fieldState.error &&
                              "border-destructive ring-1 ring-destructive/20",
                          )}
                        >
                          <span className="truncate">
                            {field.value
                              ? pendidikanOptions.find(
                                  (opt) => opt.value === field.value,
                                )?.label
                              : "Pilih tingkat pendidikan..."}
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
                      <CommandInput placeholder="Cari pendidikan..." />
                      <CommandList
                        data-lenis-prevent
                        className="max-h-60 overflow-y-auto overscroll-contain"
                      >
                        <CommandEmpty>
                          Tingkat pendidikan tidak ditemukan.
                        </CommandEmpty>
                        <CommandGroup>
                          {pendidikanOptions.map((opt) => (
                            <CommandItem
                              key={opt.value}
                              value={opt.label}
                              className="cursor-pointer"
                              onSelect={() => {
                                form.setValue("tingkatPendidikan", opt.value, {
                                  shouldValidate: true,
                                  shouldTouch: true,
                                });
                                setOpenPendidikan(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4 text-primary",
                                  field.value === opt.value
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                                aria-hidden="true"
                              />
                              {opt.label}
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
            name="pekerjaan"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>
                  Pekerjaan Saat Ini <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="organization-title"
                    enterKeyHint="next"
                    placeholder="Contoh: Wiraswasta, PNS, Dosen, Karyawan Swasta"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="minatBidang"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col md:col-span-2">
                <FormLabel>
                  Minat Bidang Pelayanan{" "}
                  <span className="text-destructive">*</span>
                </FormLabel>
                <Popover open={openBidang} onOpenChange={setOpenBidang}>
                  <PopoverTrigger
                    render={
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={openBidang}
                          aria-invalid={Boolean(fieldState.error)}
                          className={cn(
                            "w-full justify-between h-12 px-4 font-normal cursor-pointer rounded-sm border-input bg-transparent text-base md:text-sm",
                            !field.value && "text-muted-foreground",
                            fieldState.error &&
                              "border-destructive ring-1 ring-destructive/20",
                          )}
                        >
                          <span className="truncate">
                            {field.value
                              ? minatOptions.find(
                                  (opt) => opt.value === field.value,
                                )?.label
                              : "Pilih bidang yang diminati..."}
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
                      <CommandInput placeholder="Cari bidang..." />
                      <CommandList
                        data-lenis-prevent
                        className="max-h-60 overflow-y-auto overscroll-contain"
                      >
                        <CommandEmpty>Bidang tidak ditemukan.</CommandEmpty>
                        <CommandGroup>
                          {minatOptions.map((opt) => (
                            <CommandItem
                              key={opt.value}
                              value={opt.label}
                              className="cursor-pointer"
                              onSelect={() => {
                                form.setValue("minatBidang", opt.value, {
                                  shouldValidate: true,
                                  shouldTouch: true,
                                });
                                setOpenBidang(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4 text-primary",
                                  field.value === opt.value
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                                aria-hidden="true"
                              />
                              {opt.label}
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
            name="motivasiBergabung"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>
                  Motivasi Bergabung <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder="Ceritakan alasan dan kontribusi yang ingin Anda berikan di PIKI..."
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

        <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5 pt-3 sm:pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={onPrev}
            size="lg"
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
