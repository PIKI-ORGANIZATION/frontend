"use client";

import React, { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker-field";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProfileResponse, useUpdateProfile } from "@/hooks/api/useProfile";
import { cn } from "@/lib/utils";

export const profileSchema = z.object({
  namaPanggil: z.string().optional(),
  noWa: z
    .string()
    .trim()
    .min(10, "Nomor WhatsApp minimal 10 digit.")
    .regex(/^[0-9+\s-]+$/, "Gunakan hanya angka, tanda +, spasi, atau tanda hubung."),
  tempatLahir: z.string().trim().min(3, "Tempat lahir minimal 3 karakter."),
  tanggalLahir: z.string().min(1, "Tanggal lahir wajib dipilih."),
  alamat: z.string().optional(),
  provinsi: z.string().optional(),
  kotaDomisili: z.string().optional(),
  bio: z.string().optional(),
  pesanKesan: z.string().optional(),
  angkatan: z.string().optional(),
  instagram: z.string().optional(),
  facebook: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ProfileFormProps {
  profile: ProfileResponse;
}

const recessedTextareaClass =
  "min-h-24 rounded-xl border-transparent bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] placeholder:text-muted-foreground/75 focus-visible:border-primary/40 focus-visible:bg-card focus-visible:ring-0 aria-invalid:border-destructive/60 dark:border-transparent dark:bg-dashboard-surface dark:focus-visible:border-primary/50 dark:focus-visible:bg-card";

function toLocalYmd(iso?: string | null): string {
  if (!iso) return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(iso);
  if (match) return match[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const updateProfile = useUpdateProfile();
  const [serverError, setServerError] = useState<string | null>(null);

  const initialValues = useMemo<ProfileFormValues>(
    () => ({
      namaPanggil: profile.namaPanggil || "",
      noWa: profile.noWa || "",
      tempatLahir: profile.tempatLahir || "",
      tanggalLahir: toLocalYmd(profile.tanggalLahir),
      alamat: profile.alamat || "",
      provinsi: profile.provinsi || "",
      kotaDomisili: profile.kotaDomisili || "",
      bio: profile.bio || "",
      pesanKesan: profile.pesanKesan || "",
      angkatan: profile.angkatan || "",
      instagram: profile.instagram || "",
      facebook: profile.facebook || "",
    }),
    [profile],
  );

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: initialValues,
  });

  const currentYear = new Date().getFullYear();
  const maxBirthDate = useMemo(() => new Date(), []);
  const defaultBirthMonth = useMemo(() => new Date(2000, 0, 1), []);
  const isActive = profile.statusAkun === "ACTIVE";
  const cabangLabel =
    profile.cabang?.namaCabang || profile.dpc || profile.dpd || "Belum ditetapkan";

  const onSubmit = (values: ProfileFormValues) => {
    setServerError(null);
    updateProfile.mutate(values, {
      onSuccess: () => {
        toast.success("Profil berhasil diperbarui.");
        profileForm.reset(values);
      },
      onError: (err) => {
        const message = err.message || "Gagal memperbarui profil.";
        setServerError(message);
        toast.error(message);
      },
    });
  };

  return (
    <Form {...profileForm}>
      <form
        noValidate
        aria-labelledby="profile-form-heading"
        aria-busy={updateProfile.isPending}
        onSubmit={profileForm.handleSubmit(onSubmit)}
        className="space-y-8"
      >
        {serverError ? (
          <FormAlert
            variant="error"
            title="Gagal menyimpan profil"
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        ) : null}

        {updateProfile.isPending ? (
          <FormAlert
            variant="info"
            message="Menyimpan perubahan informasi profil Anda..."
          />
        ) : null}

        {/* Ringkasan Identitas Terdaftar (Read-only, tanpa fake input disabled) */}
        <section className="space-y-3">
          <div>
            <h2
              id="profile-form-heading"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Informasi Pribadi &amp; Keanggotaan
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Data identitas resmi diverifikasi oleh pengurus cabang dan tidak
              dapat diubah langsung dari formulir ini.
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-4 rounded-xl bg-dashboard-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Nama Lengkap</dt>
              <dd className="mt-1 truncate text-[13.5px] font-semibold text-foreground">
                {profile.namaLengkap || "-"}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Email Terdaftar</dt>
              <dd className="mt-1 truncate text-[13.5px] font-medium text-foreground">
                {profile.email || "-"}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Wilayah / Cabang</dt>
              <dd className="mt-1 truncate text-[13.5px] font-medium text-foreground">
                {cabangLabel}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Status Keanggotaan</dt>
              <dd className="mt-1">
                <StatusDotPill
                  label={isActive ? "Aktif" : "Menunggu"}
                  tone={isActive ? "positive" : "warning"}
                />
              </dd>
            </div>
          </dl>
        </section>

        <fieldset
          disabled={updateProfile.isPending}
          className="space-y-8 border-0 p-0"
        >
          <legend className="sr-only">Formulir pembaruan profil</legend>

          {/* Bagian 1: Biodata & Kontak */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Biodata &amp; Kontak
            </h3>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormField
                control={profileForm.control}
                name="namaPanggil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Nama Panggilan
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="nickname"
                        enterKeyHint="next"
                        placeholder="Nama panggilan sehari-hari"
                        className={dashboardInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="noWa"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Nomor WhatsApp <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        placeholder="081234567890"
                        className={cn(dashboardInputClass, "font-mono tabular-nums")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="tempatLahir"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Tempat Lahir <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        enterKeyHint="next"
                        placeholder="Contoh: Jakarta"
                        className={dashboardInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="tanggalLahir"
                render={({ field, fieldState }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-[13px] font-medium">
                      Tanggal Lahir <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <DatePickerField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="Pilih tanggal lahir"
                        clearable={false}
                        ariaInvalid={Boolean(fieldState.error)}
                        startYear={1940}
                        endYear={currentYear}
                        maxDate={maxBirthDate}
                        defaultMonth={defaultBirthMonth}
                        monthStyle="long"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="angkatan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Tahun Angkatan
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        inputMode="numeric"
                        enterKeyHint="next"
                        placeholder="Contoh: 2024"
                        className={cn(dashboardInputClass, "font-mono tabular-nums")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>

          <div className="h-px w-full bg-border/40" />

          {/* Bagian 2: Domisili */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Alamat Domisili
            </h3>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormField
                control={profileForm.control}
                name="provinsi"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Provinsi
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="address-level1"
                        enterKeyHint="next"
                        placeholder="Contoh: DKI Jakarta"
                        className={dashboardInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="kotaDomisili"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Kabupaten / Kota
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="address-level2"
                        enterKeyHint="next"
                        placeholder="Contoh: Jakarta Pusat"
                        className={dashboardInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="alamat"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-[13px] font-medium">
                      Alamat Lengkap
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        autoComplete="street-address"
                        placeholder="Detail alamat tempat tinggal saat ini..."
                        className={recessedTextareaClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>

          <div className="h-px w-full bg-border/40" />

          {/* Bagian 3: Profil Singkat & Media Sosial */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Profil Singkat &amp; Media Sosial
            </h3>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormField
                control={profileForm.control}
                name="bio"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-[13px] font-medium">
                      Bio / Profil Singkat
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Ceritakan singkat latar belakang atau bidang pelayanan Anda..."
                        className={recessedTextareaClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="pesanKesan"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-[13px] font-medium">
                      Pesan &amp; Kesan
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Pesan dan kesan Anda selama berhimpun di PIKI..."
                        className={recessedTextareaClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Instagram
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        placeholder="@username"
                        className={dashboardInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="facebook"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium">
                      Facebook
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="done"
                        placeholder="Nama akun atau tautan profil"
                        className={dashboardInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border/40 pt-5">
          {profileForm.formState.isDirty ? (
            <Button
              type="button"
              variant="ghost"
              disabled={updateProfile.isPending}
              onClick={() => {
                profileForm.reset(initialValues);
                setServerError(null);
              }}
              className={cn(dashboardGhostButtonClass, "gap-1.5")}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Batalkan Perubahan</span>
            </Button>
          ) : null}

          <Button
            type="submit"
            disabled={updateProfile.isPending}
            className={dashboardPrimaryButtonClass}
          >
            {updateProfile.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {updateProfile.isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </span>
          </Button>
        </div>
      </form>
    </Form>
  );
}
