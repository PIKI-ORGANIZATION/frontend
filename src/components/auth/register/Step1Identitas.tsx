"use client";

import * as React from "react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { useRegistrasiStore } from "@/store/useRegistrasiStore";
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

function cleanPhoneNumber(val: string) {
  return val.replace(/[\s\-()]/g, "").trim();
}

const step1Schema = z
  .object({
    namaLengkap: z
      .string()
      .trim()
      .min(3, "Nama lengkap minimal 3 karakter"),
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
    alamatDomisili: z
      .string()
      .trim()
      .min(5, "Alamat domisili minimal 5 karakter"),
  })
  .refine(
    (data) =>
      data.email.trim().toLowerCase() === data.confirmEmail.trim().toLowerCase(),
    {
      message: "Konfirmasi email tidak sama dengan email di atas",
      path: ["confirmEmail"],
    },
  );

type Step1Values = z.infer<typeof step1Schema>;

export function Step1Identitas({ onNext }: { onNext: () => void }) {
  const { data, updateData } = useRegistrasiStore();
  const [openCalendar, setOpenCalendar] = React.useState(false);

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
      alamatDomisili: data.alamatDomisili || "",
    },
  });

  function onSubmit(values: Step1Values) {
    updateData({
      namaLengkap: values.namaLengkap.trim(),
      tanggalLahir: values.tanggalLahir,
      noWa: cleanPhoneNumber(values.noWa),
      email: values.email.trim(),
      confirmEmail: values.confirmEmail.trim(),
      alamatDomisili: values.alamatDomisili.trim(),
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
                  Digunakan untuk notifikasi status verifikasi dan penerbitan KTA.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="alamatDomisili"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>
                  Alamat Domisili <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    autoComplete="street-address"
                    rows={3}
                    placeholder="Alamat lengkap tempat tinggal saat ini"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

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
