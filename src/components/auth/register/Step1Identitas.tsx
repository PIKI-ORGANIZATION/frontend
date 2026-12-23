"use client";

import * as React from "react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  EMPTY_STRUCTURED_ADDRESS,
  type StructuredAddressData,
  formatStructuredAddress,
  useRegistrasiStore,
} from "@/store/useRegistrasiStore";
import { ArrowRight, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DropdownNavProps, DropdownProps } from "react-day-picker";
import {
  type AddressFieldErrors,
  WilayahAddressFields,
} from "./WilayahAddressFields";

function cleanPhoneNumber(val: string) {
  return val.replace(/[\s\-()]/g, "").trim();
}

const step1Schema = z
  .object({
    namaLengkap: z.string().trim().min(3, "Nama lengkap minimal 3 karakter"),
    tanggalLahir: z.string().min(1, "Tanggal lahir wajib dipilih"),
    noWa: z
      .string()
      .trim()
      .min(1, "Nomor WhatsApp wajib diisi")
      .refine((v) => /^[0-9+]+$/.test(cleanPhoneNumber(v)), {
        message: "Nomor WhatsApp hanya boleh berisi angka atau awalan '+'",
      })
      .refine((v) => cleanPhoneNumber(v).length >= 8, {
        message: "Nomor WhatsApp minimal 8 digit",
      })
      .refine((v) => cleanPhoneNumber(v).length <= 20, {
        message: "Nomor WhatsApp maksimal 20 digit",
      }),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi")
      .email("Masukkan alamat email yang valid (contoh: nama@email.com)"),
    confirmEmail: z
      .string()
      .trim()
      .min(1, "Konfirmasi email wajib diisi")
      .email("Format konfirmasi email tidak valid"),
  })
  .refine(
    (data) =>
      data.email.trim().toLowerCase() ===
      data.confirmEmail.trim().toLowerCase(),
    {
      message: "Konfirmasi email tidak sama dengan email di atas",
      path: ["confirmEmail"],
    },
  );

type Step1Values = z.infer<typeof step1Schema>;

function validateAddress(
  addr: StructuredAddressData,
  label: string,
): AddressFieldErrors {
  const errs: AddressFieldErrors = {};
  if (!addr.kodeProvinsi) errs.kodeProvinsi = `Pilih provinsi ${label}.`;
  if (!addr.kodeKabupaten)
    errs.kodeKabupaten = `Pilih kabupaten/kota ${label}.`;
  if (!addr.kodeKecamatan) errs.kodeKecamatan = `Pilih kecamatan ${label}.`;
  if (!addr.kodeKelurahan)
    errs.kodeKelurahan = `Pilih kelurahan/desa ${label}.`;
  if (addr.detailAlamat.trim().length < 5) {
    errs.detailAlamat = `Detail alamat ${label} minimal 5 karakter (jalan, nomor, RT/RW).`;
  }
  return errs;
}

export function Step1Identitas({ onNext }: { onNext: () => void }) {
  const { data, updateData } = useRegistrasiStore();
  const [openCalendar, setOpenCalendar] = React.useState(false);

  const [alamatKtp, setAlamatKtp] = React.useState<StructuredAddressData>(
    () =>
      data.alamatKtpDetail ?? {
        ...EMPTY_STRUCTURED_ADDRESS,
        detailAlamat: data.alamatKtp || "",
      },
  );

  const [samaDenganKtp, setSamaDenganKtp] = React.useState<boolean>(() =>
    data.alamatSamaDenganKtp !== undefined ? data.alamatSamaDenganKtp : true,
  );

  const [alamatDomisili, setAlamatDomisili] =
    React.useState<StructuredAddressData>(
      () =>
        data.alamatDomisiliDetail ?? {
          ...EMPTY_STRUCTURED_ADDRESS,
          detailAlamat:
            data.alamatSamaDenganKtp === false ? data.alamatDomisili || "" : "",
        },
    );

  const [ktpErrors, setKtpErrors] = React.useState<AddressFieldErrors>({});
  const [domisiliErrors, setDomisiliErrors] =
    React.useState<AddressFieldErrors>({});

  const form = useForm<Step1Values>({
    resolver: zodResolver(step1Schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      namaLengkap: data.namaLengkap || "",
      tanggalLahir: data.tanggalLahir || "",
      noWa: data.noWa || "",
      email: data.email || "",
      confirmEmail: data.confirmEmail || "",
    },
  });

  const handleKtpChange = (next: StructuredAddressData) => {
    setAlamatKtp(next);
    if (Object.keys(ktpErrors).length > 0) {
      setKtpErrors((prev) => ({
        ...prev,
        kodeProvinsi: next.kodeProvinsi ? undefined : prev.kodeProvinsi,
        kodeKabupaten: next.kodeKabupaten ? undefined : prev.kodeKabupaten,
        kodeKecamatan: next.kodeKecamatan ? undefined : prev.kodeKecamatan,
        kodeKelurahan: next.kodeKelurahan ? undefined : prev.kodeKelurahan,
        detailAlamat:
          next.detailAlamat.trim().length >= 5 ? undefined : prev.detailAlamat,
      }));
    }
  };

  const handleDomisiliChange = (next: StructuredAddressData) => {
    setAlamatDomisili(next);
    if (Object.keys(domisiliErrors).length > 0) {
      setDomisiliErrors((prev) => ({
        ...prev,
        kodeProvinsi: next.kodeProvinsi ? undefined : prev.kodeProvinsi,
        kodeKabupaten: next.kodeKabupaten ? undefined : prev.kodeKabupaten,
        kodeKecamatan: next.kodeKecamatan ? undefined : prev.kodeKecamatan,
        kodeKelurahan: next.kodeKelurahan ? undefined : prev.kodeKelurahan,
        detailAlamat:
          next.detailAlamat.trim().length >= 5 ? undefined : prev.detailAlamat,
      }));
    }
  };

  function onSubmit(values: Step1Values) {
    const nextKtpErrors = validateAddress(alamatKtp, "KTP");
    const nextDomisiliErrors = samaDenganKtp
      ? {}
      : validateAddress(alamatDomisili, "domisili");

    setKtpErrors(nextKtpErrors);
    setDomisiliErrors(nextDomisiliErrors);

    if (
      Object.keys(nextKtpErrors).length > 0 ||
      Object.keys(nextDomisiliErrors).length > 0
    ) {
      const targetId =
        Object.keys(nextKtpErrors).length > 0
          ? "ktp-detail"
          : "domisili-detail";
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const effectiveDomisili = samaDenganKtp ? alamatKtp : alamatDomisili;

    updateData({
      namaLengkap: values.namaLengkap.trim(),
      tanggalLahir: values.tanggalLahir,
      noWa: cleanPhoneNumber(values.noWa),
      email: values.email.trim(),
      confirmEmail: values.confirmEmail.trim(),
      alamatKtpDetail: alamatKtp,
      alamatSamaDenganKtp: samaDenganKtp,
      alamatDomisiliDetail: effectiveDomisili,
      alamatKtp: formatStructuredAddress(alamatKtp),
      alamatDomisili: formatStructuredAddress(effectiveDomisili),
      kotaDomisili: effectiveDomisili.namaKabupaten,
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
        {/* 1. Data Pribadi Dasar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <FormField
            control={form.control}
            name="namaLengkap"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>
                  Nama Lengkap <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="name"
                    enterKeyHint="next"
                    placeholder="Nama lengkap sesuai KTP"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="tanggalLahir"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col md:col-span-2">
                <FormLabel>
                  Tanggal Lahir <span className="text-destructive">*</span>
                </FormLabel>
                <Popover
                  open={openCalendar}
                  onOpenChange={setOpenCalendar}
                  modal={false}
                >
                  <FormControl>
                    <PopoverTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          aria-invalid={Boolean(fieldState.error)}
                          className={cn(
                            "h-12 w-full pl-4 pr-3.5 text-left font-normal cursor-pointer rounded-sm border-input bg-transparent text-base md:text-sm",
                            !field.value && "text-muted-foreground",
                            fieldState.error &&
                              "border-destructive ring-1 ring-destructive/20",
                          )}
                        />
                      }
                    >
                      <span>
                        {field.value
                          ? format(new Date(field.value), "dd MMMM yyyy", {
                              locale: localeId,
                            })
                          : "Pilih tanggal lahir"}
                      </span>
                      <CalendarIcon
                        className="ml-auto h-4 w-4 opacity-50 shrink-0"
                        aria-hidden="true"
                      />
                    </PopoverTrigger>
                  </FormControl>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value ? new Date(field.value) : undefined}
                      onSelect={(date) => {
                        field.onChange(date ? format(date, "yyyy-MM-dd") : "");
                        if (date) setOpenCalendar(false);
                      }}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                      captionLayout="dropdown-years"
                      defaultMonth={
                        field.value ? new Date(field.value) : new Date(2000, 0)
                      }
                      startMonth={new Date(1940, 0)}
                      endMonth={new Date()}
                      components={{
                        DropdownNav: (props: DropdownNavProps) => (
                          <div className="flex w-full items-center justify-center gap-3 [&>span]:text-sm [&>span]:font-medium">
                            {props.children}
                          </div>
                        ),
                        YearsDropdown: (props: DropdownProps) => (
                          <Select
                            modal={false}
                            value={String(props.value)}
                            onValueChange={(value) => {
                              if (props.onChange) {
                                const _event = {
                                  target: { value: String(value) },
                                } as React.ChangeEvent<HTMLSelectElement>;
                                props.onChange(_event);
                              }
                            }}
                          >
                            <SelectTrigger size="sm" className="w-fit">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent
                              alignItemWithTrigger={false}
                              align="start"
                              data-lenis-prevent
                              className="max-h-[250px] overflow-y-auto overscroll-contain"
                              onWheel={(e) => e.stopPropagation()}
                            >
                              {props.options?.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={String(option.value)}
                                  disabled={option.disabled}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ),
                      }}
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Email <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="nama@email.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Konfirmasi Email <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="Ulangi alamat email"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="noWa"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>
                  Nomor WhatsApp <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    placeholder="Contoh: 081234567890"
                    {...field}
                  />
                </FormControl>
                <FormDescription className="text-xs">
                  Digunakan untuk notifikasi status verifikasi dan penerbitan
                  KTA.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 2. Alamat Sesuai KTP */}
        <WilayahAddressFields
          idPrefix="ktp"
          title="Alamat Sesuai KTP"
          subtitle="Pilih wilayah administratif dan tuliskan detail alamat sesuai Kartu Tanda Penduduk."
          detailLabel="Detail Alamat KTP"
          detailPlaceholder="Contoh: Jl. Sudirman No. 12, RT 002 / RW 005"
          value={alamatKtp}
          onChange={handleKtpChange}
          errors={ktpErrors}
        />

        {/* 3. Toggle Alamat Domisili = KTP (Clean, accessible checkbox >=44px hit target) */}
        <label
          htmlFor="register-same-address"
          className="group inline-flex min-h-[44px] items-start gap-3 py-1 cursor-pointer select-none"
        >
          <span className="relative mt-0.5 inline-flex shrink-0 items-center justify-center">
            <input
              id="register-same-address"
              type="checkbox"
              checked={samaDenganKtp}
              onChange={(e) => {
                const checked = e.target.checked;
                setSamaDenganKtp(checked);
                if (checked) {
                  setDomisiliErrors({});
                }
              }}
              className="peer size-[18px] appearance-none rounded-[5px] border border-input bg-transparent transition-colors checked:border-primary checked:bg-primary hover:border-primary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
            />
            <svg
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute size-3 text-primary-foreground scale-0 opacity-0 transition-[transform,opacity] duration-150 motion-reduce:transition-none peer-checked:scale-100 peer-checked:opacity-100"
            >
              <path
                d="M11.6666 3.5L5.24992 9.91667L2.33325 7"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="space-y-0.5 leading-snug">
            <span className="block text-sm font-medium text-foreground">
              Alamat domisili saat ini sama dengan alamat KTP
            </span>
            <span className="block text-xs text-muted-foreground">
              Lepas centang jika tempat tinggal Anda saat ini berbeda dari KTP.
            </span>
          </span>
        </label>

        {/* 4. Alamat Domisili Saat Ini (Kondisional) */}
        {!samaDenganKtp ? (
          <WilayahAddressFields
            idPrefix="domisili"
            title="Alamat Domisili Saat Ini"
            subtitle="Isi alamat tempat tinggal Anda saat ini untuk keperluan korespondensi dan layanan cabang."
            detailLabel="Detail Alamat Domisili"
            detailPlaceholder="Contoh: Perumahan Griya Asri Blok B4 No. 7"
            value={alamatDomisili}
            onChange={handleDomisiliChange}
            errors={domisiliErrors}
          />
        ) : null}

        <div className="flex justify-end pt-3 sm:pt-4">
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
