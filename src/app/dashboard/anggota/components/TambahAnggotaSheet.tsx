"use client";

import React, { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  Building2,
  Check,
  Copy,
  Globe2,
  KeyRound,
  Loader2,
  MapPin,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { DatePickerField } from "@/components/ui/date-picker-field";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  DashboardDetailSheet,
  DetailSection,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-sheet";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import {
  useDpp,
  useMasterKabupaten,
  useMasterProvinsi,
  useRegisteredDpcList,
} from "@/hooks/api/useWilayah";
import {
  usePublicBidangProfesiList,
  usePublicMasterPekerjaan,
} from "@/hooks/api/useBidangProfesi";
import {
  ActivationMode,
  CreateCmsAnggotaResult,
  useCreateCmsAnggota,
} from "@/hooks/api/useMemberImport";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { isSuperAdmin } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const LAINNYA_VALUE = "__LAINNYA__";

const PENDIDIKAN_OPTIONS = [
  { label: "SMA / SMK Sederajat", value: "SMA/SMK" },
  { label: "Diploma (D1/D2/D3)", value: "D1/D2/D3" },
  { label: "Sarjana (S1 / D4)", value: "S1/D4" },
  { label: "Magister (S2)", value: "S2" },
  { label: "Doktoral (S3)", value: "S3" },
];

const tambahAnggotaSchema = z
  .object({
    namaLengkap: z.string().trim().min(3, "Nama lengkap minimal 3 karakter"),
    tanggalLahir: z.string().min(1, "Tanggal lahir wajib diisi"),
    email: z.string().trim().email("Format email tidak valid"),
    noWa: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s\-]{8,20}$/, "Nomor WhatsApp harus 8–20 digit"),
    alamatKtp: z.string().trim().optional(),
    samaDenganKtp: z.boolean(),
    alamatDomisili: z.string().trim().min(5, "Alamat domisili minimal 5 karakter"),
    kotaDomisili: z.string().trim().optional(),
    kodeProvinsiKtp: z.string().optional(),
    provinsiKtp: z.string().optional(),
    kodeKabupatenKtp: z.string().optional(),
    kabupatenKotaKtp: z.string().optional(),
    tingkatPendidikan: z.string().min(1, "Pilih tingkat pendidikan"),
    bidangProfesiSelect: z.string().optional(),
    bidangProfesiLainnya: z.string().trim().optional(),
    pekerjaanSelect: z.string().optional(),
    pekerjaanLainnya: z.string().trim().optional(),
    motivasiBergabung: z.string().trim().optional(),
    lingkupWilayah: z.enum(["DAERAH", "PUSAT"]),
    jenisPengajuan: z.enum(["ANGGOTA", "PENGURUS"]),
    tingkatKeanggotaan: z.enum(["DPP", "DPD", "DPC"]),
    dpcId: z.string().optional(),
    dpdValue: z.string().optional(),
    customNoKta: z.string().trim().max(40, "No. KTA maksimal 40 karakter").optional(),
    activationMode: z.enum(["DIRECT_ACTIVE", "PENDING_VERIFICATION"]),
    sendEmail: z.boolean(),
  })
  .superRefine((vals, ctx) => {
    if (vals.tingkatKeanggotaan === "DPD" && vals.jenisPengajuan === "ANGGOTA") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tingkat DPD khusus untuk Pengurus (Anggota hanya di DPP atau DPC)",
        path: ["tingkatKeanggotaan"],
      });
    }
    if (vals.tingkatKeanggotaan === "DPC" && !vals.dpcId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih Wilayah DPC / Cabang",
        path: ["dpcId"],
      });
    }
    if (vals.tingkatKeanggotaan === "DPD" && !vals.dpdValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih Wilayah DPD Provinsi",
        path: ["dpdValue"],
      });
    }
    if (
      vals.bidangProfesiSelect === LAINNYA_VALUE &&
      (!vals.bidangProfesiLainnya || vals.bidangProfesiLainnya.length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tuliskan bidang profesi (minimal 3 karakter)",
        path: ["bidangProfesiLainnya"],
      });
    }
    if (
      vals.pekerjaanSelect === LAINNYA_VALUE &&
      (!vals.pekerjaanLainnya || vals.pekerjaanLainnya.length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tuliskan pekerjaan (minimal 3 karakter)",
        path: ["pekerjaanLainnya"],
      });
    }
  });

type TambahAnggotaFormValues = z.infer<typeof tambahAnggotaSchema>;

interface TambahAnggotaSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TambahAnggotaSheet({
  open,
  onOpenChange,
}: TambahAnggotaSheetProps) {
  const { user } = useCurrentUser();
  const superAdmin = isSuperAdmin(user);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] =
    useState<CreateCmsAnggotaResult | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const { data: dpcList = [], isLoading: loadingDpc } = useRegisteredDpcList();
  const { data: dpdResponse, isLoading: loadingDpd } = useDpp();
  const provinsiKtpQuery = useMasterProvinsi();
  const bidangProfesiQuery = usePublicBidangProfesiList({ pageSize: 100 });
  const masterPekerjaanQuery = usePublicMasterPekerjaan();
  const createMutation = useCreateCmsAnggota();

  const scopedDpdList = useMemo(() => {
    const raw: Array<{ dpd: string; kode_provinsi?: string | null }> =
      Array.isArray(dpdResponse?.data) ? dpdResponse.data : [];
    const sorted = raw
      .filter((item) => Boolean(item?.dpd))
      .sort((a, b) => (a.dpd || "").localeCompare(b.dpd || "", "id"));
    if (superAdmin || !user) return sorted;
    if (user.tingkat === "DPD" && user.cabang) {
      const normalizeProv = (rawName: string) =>
        rawName
          .toLowerCase()
          .replace(/^dpd\s+/i, "")
          .replace(/^piki\s+/i, "")
          .replace(/^provinsi\s+/i, "")
          .replace(/daerah khusus ibukota/g, "dki")
          .replace(/daerah istimewa/g, "di")
          .replace(/\s+/g, " ")
          .trim();
      const key = normalizeProv(user.cabang);
      return sorted.filter((d) => {
        const dpdNorm = normalizeProv(d.dpd || "");
        return Boolean(
          dpdNorm && key && (dpdNorm.includes(key) || key.includes(dpdNorm)),
        );
      });
    }
    return [];
  }, [dpdResponse, superAdmin, user]);

  const dpdOptions = useMemo(
    () =>
      scopedDpdList.map((item) => ({
        value: item.kode_provinsi || item.dpd,
        label: item.dpd.toUpperCase().startsWith("DPD")
          ? item.dpd
          : `DPD ${item.dpd}`,
        subLabel: item.kode_provinsi ? `Kode ${item.kode_provinsi}` : undefined,
        searchKey: `${item.dpd} ${item.kode_provinsi ?? ""}`,
      })),
    [scopedDpdList],
  );

  // Scope DPC options untuk non-superadmin (DPD / DPC)
  const scopedDpcList = useMemo(() => {
    const sorted = [...dpcList].sort(
      (a, b) =>
        (a.dpc || "").localeCompare(b.dpc || "", "id") ||
        (a.dpd || "").localeCompare(b.dpd || "", "id"),
    );
    if (superAdmin || !user) return sorted;
    if (user.tingkat === "DPC" && user.dpcId) {
      return sorted.filter((d) => String(d.id) === String(user.dpcId));
    }
    if (user.tingkat === "DPD" && user.cabang) {
      const normalizeProv = (raw: string) =>
        raw
          .toLowerCase()
          .replace(/^dpd\s+/i, "")
          .replace(/^piki\s+/i, "")
          .replace(/^provinsi\s+/i, "")
          .replace(/daerah khusus ibukota/g, "dki")
          .replace(/daerah istimewa/g, "di")
          .replace(/\s+/g, " ")
          .trim();

      const key = normalizeProv(user.cabang);
      return sorted.filter((d) => {
        const dpdNorm = normalizeProv(d.dpd || "");
        return Boolean(dpdNorm && key && (dpdNorm.includes(key) || key.includes(dpdNorm)));
      });
    }
    return [];
  }, [dpcList, superAdmin, user]);

  const dpcOptions = useMemo(
    () =>
      scopedDpcList.map((item) => ({
        value: String(item.id),
        label: item.dpc,
        subLabel: item.dpd ? `DPD ${item.dpd}` : "DPD Pengampu",
        searchKey: `${item.dpc} ${item.dpd} ${item.kode_kabupaten ?? ""}`,
      })),
    [scopedDpcList],
  );

  const bidangOptions = useMemo(() => {
    const items = bidangProfesiQuery.data?.items ?? [];
    return [
      ...items.map((b) => ({ value: b.nama, label: b.nama })),
      { value: LAINNYA_VALUE, label: "Lainnya (Tulis manual)" },
    ];
  }, [bidangProfesiQuery.data?.items]);

  const pekerjaanOptions = useMemo(() => {
    const items = masterPekerjaanQuery.data ?? [];
    return [
      ...items.map((p) => ({ value: p.nama, label: p.nama })),
      { value: LAINNYA_VALUE, label: "Lainnya (Tulis manual)" },
    ];
  }, [masterPekerjaanQuery.data]);

  const form = useForm<TambahAnggotaFormValues>({
    resolver: zodResolver(tambahAnggotaSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      namaLengkap: "",
      tanggalLahir: "",
      email: "",
      noWa: "",
      alamatKtp: "",
      samaDenganKtp: true,
      alamatDomisili: "",
      kotaDomisili: "",
      kodeProvinsiKtp: "",
      provinsiKtp: "",
      kodeKabupatenKtp: "",
      kabupatenKotaKtp: "",
      tingkatPendidikan: "S1/D4",
      bidangProfesiSelect: "",
      bidangProfesiLainnya: "",
      pekerjaanSelect: "",
      pekerjaanLainnya: "",
      motivasiBergabung: "",
      lingkupWilayah: "DAERAH",
      jenisPengajuan: "ANGGOTA",
      tingkatKeanggotaan: "DPC",
      dpcId: "",
      dpdValue: "",
      customNoKta: "",
      activationMode: "DIRECT_ACTIVE",
      sendEmail: false,
    },
  });

  const watchedLingkup = useWatch({ control: form.control, name: "lingkupWilayah" });
  const watchedJenis = useWatch({ control: form.control, name: "jenisPengajuan" });
  const watchedTingkat = useWatch({ control: form.control, name: "tingkatKeanggotaan" });
  const watchedKodeProvinsiKtp = useWatch({
    control: form.control,
    name: "kodeProvinsiKtp",
  });
  const watchedKodeKabupatenKtp = useWatch({
    control: form.control,
    name: "kodeKabupatenKtp",
  });
  const watchedDpcId = useWatch({ control: form.control, name: "dpcId" });
  const watchedDpdValue = useWatch({ control: form.control, name: "dpdValue" });
  const kabupatenKtpQuery = useMasterKabupaten(
    watchedKodeProvinsiKtp || undefined,
  );

  const provinsiKtpOptions = useMemo(
    () =>
      (provinsiKtpQuery.data ?? []).map((p) => ({
        value: p.kode_provinsi,
        label: p.nama_provinsi,
        searchKey: `${p.nama_provinsi} ${p.kode_provinsi}`,
      })),
    [provinsiKtpQuery.data],
  );

  const kabupatenKtpOptions = useMemo(
    () =>
      (kabupatenKtpQuery.data ?? []).map((k) => ({
        value: k.kode_kabupaten,
        label: k.nama_kabupaten,
        searchKey: `${k.nama_kabupaten} ${k.kode_kabupaten}`,
      })),
    [kabupatenKtpQuery.data],
  );
  const watchedSamaDenganKtp = useWatch({
    control: form.control,
    name: "samaDenganKtp",
  });
  const watchedBidang = useWatch({
    control: form.control,
    name: "bidangProfesiSelect",
  });
  const watchedPekerjaan = useWatch({
    control: form.control,
    name: "pekerjaanSelect",
  });
  const watchedActivation = useWatch({
    control: form.control,
    name: "activationMode",
  });

  const selectedDpc = useMemo(
    () => scopedDpcList.find((item) => String(item.id) === watchedDpcId),
    [scopedDpcList, watchedDpcId],
  );

  const selectedDpd = useMemo(
    () =>
      scopedDpdList.find(
        (item) => (item.kode_provinsi || item.dpd) === watchedDpdValue,
      ),
    [scopedDpdList, watchedDpdValue],
  );

  const canChoosePusat = superAdmin;
  const canChooseDpd = superAdmin || user?.tingkat === "DPD";

  const handleSelectLingkup = (next: "DAERAH" | "PUSAT") => {
    if (next === "PUSAT" && !canChoosePusat) return;
    form.setValue("lingkupWilayah", next, { shouldValidate: true });
    if (next === "PUSAT") {
      form.setValue("tingkatKeanggotaan", "DPP", { shouldValidate: true });
      form.clearErrors(["dpcId", "dpdValue", "tingkatKeanggotaan"]);
    } else {
      const nextTingkat =
        watchedJenis === "PENGURUS" && watchedTingkat === "DPD" && canChooseDpd
          ? "DPD"
          : "DPC";
      form.setValue("tingkatKeanggotaan", nextTingkat, { shouldValidate: true });
    }
  };

  const handleSelectJenis = (next: "ANGGOTA" | "PENGURUS") => {
    form.setValue("jenisPengajuan", next, { shouldValidate: true });
    if (watchedLingkup === "PUSAT") {
      form.setValue("tingkatKeanggotaan", "DPP", { shouldValidate: true });
    } else if (next === "ANGGOTA") {
      form.setValue("tingkatKeanggotaan", "DPC", { shouldValidate: true });
      form.clearErrors("dpdValue");
    }
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen && !createMutation.isPending) {
      setSubmitError(null);
      form.reset();
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: TambahAnggotaFormValues) => {
    setSubmitError(null);
    if (values.tingkatKeanggotaan === "DPC" && !selectedDpc) {
      form.setError("dpcId", {
        type: "manual",
        message: "Pilih wilayah DPC yang terdaftar.",
      });
      return;
    }
    if (values.tingkatKeanggotaan === "DPD" && !selectedDpd) {
      form.setError("dpdValue", {
        type: "manual",
        message: "Pilih wilayah DPD provinsi yang terdaftar.",
      });
      return;
    }

    const resolvedBidang =
      values.bidangProfesiSelect === LAINNYA_VALUE
        ? values.bidangProfesiLainnya?.trim()
        : values.bidangProfesiSelect?.trim();

    const resolvedPekerjaan =
      values.pekerjaanSelect === LAINNYA_VALUE
        ? values.pekerjaanLainnya?.trim()
        : values.pekerjaanSelect?.trim();

    try {
      const res = await createMutation.mutateAsync({
        namaLengkap: values.namaLengkap,
        tanggalLahir: values.tanggalLahir,
        email: values.email,
        noWa: values.noWa,
        alamatKtp: values.samaDenganKtp
          ? values.alamatDomisili
          : values.alamatKtp || values.alamatDomisili,
        alamatDomisili: values.alamatDomisili,
        kotaDomisili:
          values.kotaDomisili ||
          values.kabupatenKotaKtp ||
          selectedDpc?.dpc ||
          undefined,
        kodeProvinsiKtp: values.kodeProvinsiKtp || undefined,
        provinsiKtp: values.provinsiKtp || undefined,
        kodeKabupatenKtp: values.kodeKabupatenKtp || undefined,
        kabupatenKotaKtp: values.kabupatenKotaKtp || undefined,
        tingkatPendidikan: values.tingkatPendidikan,
        bidangProfesi: resolvedBidang || undefined,
        pekerjaan: resolvedPekerjaan || undefined,
        motivasiBergabung: values.motivasiBergabung || undefined,
        jenisPengajuan: values.jenisPengajuan,
        tingkatKeanggotaan: values.tingkatKeanggotaan,
        dpc:
          values.tingkatKeanggotaan === "DPC" ? selectedDpc?.dpc : undefined,
        dpd:
          values.tingkatKeanggotaan === "DPC"
            ? selectedDpc?.dpd || undefined
            : values.tingkatKeanggotaan === "DPD"
              ? selectedDpd?.dpd
              : undefined,
        kode_provinsi:
          values.tingkatKeanggotaan === "DPC"
            ? selectedDpc?.kode_provinsi || undefined
            : values.tingkatKeanggotaan === "DPD"
              ? selectedDpd?.kode_provinsi || undefined
              : undefined,
        kode_kabupaten:
          values.tingkatKeanggotaan === "DPC"
            ? selectedDpc?.kode_kabupaten || undefined
            : undefined,
        customNoKta: values.customNoKta?.trim() || undefined,
        activationMode: values.activationMode as ActivationMode,
        sendEmail: values.sendEmail,
      });

      toast.success(
        res.noKta
          ? `${res.namaLengkap} berhasil ditambahkan & KTA aktif.`
          : `${res.namaLengkap} ditambahkan ke antrean verifikasi.`,
      );
      form.reset();
      onOpenChange(false);

      if (res.username && res.plainPassword) {
        setCreatedResult(res);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan anggota baru.";
      setSubmitError(msg);
    }
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast.success(`${label} disalin ke clipboard`);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      toast.error("Gagal menyalin ke clipboard");
    }
  };

  const todayMax = useMemo(() => new Date(), []);

  return (
    <>
      <DashboardDetailSheet
        open={open}
        onOpenChange={handleClose}
        size="lg"
        title="Tambah Anggota Baru (CMS)"
        description="Input satuan data registrasi, keanggotaan, dan akun anggota. Tercatat otomatis dengan sumber Input Manual CMS."
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              disabled={createMutation.isPending}
              onClick={() => handleClose(false)}
              className={drawerGhostButtonClass}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="cms-tambah-anggota-form"
              disabled={createMutation.isPending}
              className={drawerPrimaryButtonClass}
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {watchedActivation === "DIRECT_ACTIVE"
                  ? "Simpan & Aktifkan KTA"
                  : "Simpan ke Antrean Verifikasi"}
              </span>
            </Button>
          </div>
        }
      >
        <Form {...form}>
          <form
            id="cms-tambah-anggota-form"
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6"
          >
            {submitError && (
              <FormAlert
                variant="error"
                title="Gagal menyimpan anggota"
                message={submitError}
              />
            )}

            {/* 1. Identitas & Kontak */}
            <DetailSection title="Identitas & Kontak">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="namaLengkap"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>
                        Nama Lengkap <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Sesuai KTP (tanpa singkatan)"
                          className={dashboardInputClass}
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
                    <FormItem>
                      <FormLabel>
                        Tanggal Lahir <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <DatePickerField
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="Pilih tanggal lahir"
                          startYear={1940}
                          endYear={todayMax.getFullYear()}
                          maxDate={todayMax}
                          defaultMonth={new Date(1995, 0, 1)}
                          ariaInvalid={Boolean(fieldState.error)}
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
                    <FormItem>
                      <FormLabel>
                        No. WhatsApp <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="tel"
                          inputMode="tel"
                          placeholder="081234567890"
                          className={cn(dashboardInputClass, "font-mono tabular-nums")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>
                        Alamat Email <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          autoComplete="off"
                          placeholder="nama@email.com"
                          className={dashboardInputClass}
                        />
                      </FormControl>
                      <FormDescription>
                        Digunakan untuk login portal anggota dan penerbitan KTA digital.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </DetailSection>

            {/* 2. Alamat KTP & Domisili */}
            <DetailSection title="Wilayah KTP & Domisili">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <FormLabel>Provinsi KTP</FormLabel>
                    <SearchableSelect
                      value={watchedKodeProvinsiKtp || ""}
                      onValueChange={(kodeProv) => {
                        const found = provinsiKtpQuery.data?.find(
                          (p) => p.kode_provinsi === kodeProv,
                        );
                        form.setValue("kodeProvinsiKtp", kodeProv);
                        form.setValue("provinsiKtp", found?.nama_provinsi || "");
                        form.setValue("kodeKabupatenKtp", "");
                        form.setValue("kabupatenKotaKtp", "");
                      }}
                      options={provinsiKtpOptions}
                      disabled={provinsiKtpQuery.isLoading}
                      placeholder={
                        provinsiKtpQuery.isLoading
                          ? "Memuat provinsi..."
                          : "Pilih provinsi sesuai KTP"
                      }
                      searchPlaceholder="Cari provinsi KTP..."
                      emptyMessage="Provinsi tidak ditemukan."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <FormLabel>Kabupaten / Kota KTP (Tercetak di KTA)</FormLabel>
                    <SearchableSelect
                      value={watchedKodeKabupatenKtp || ""}
                      onValueChange={(kodeKab) => {
                        const found = kabupatenKtpQuery.data?.find(
                          (k) => k.kode_kabupaten === kodeKab,
                        );
                        form.setValue("kodeKabupatenKtp", kodeKab);
                        form.setValue(
                          "kabupatenKotaKtp",
                          found?.nama_kabupaten || "",
                        );
                      }}
                      options={kabupatenKtpOptions}
                      disabled={
                        !watchedKodeProvinsiKtp || kabupatenKtpQuery.isLoading
                      }
                      placeholder={
                        !watchedKodeProvinsiKtp
                          ? "Pilih provinsi KTP dulu"
                          : kabupatenKtpQuery.isLoading
                            ? "Memuat kab/kota..."
                            : "Pilih kab/kota KTP"
                      }
                      searchPlaceholder="Cari kabupaten / kota KTP..."
                      emptyMessage="Kabupaten/kota tidak ditemukan."
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="alamatDomisili"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Alamat Domisili Saat Ini{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={2}
                          placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                          className="rounded-xl border border-black/[0.08] bg-card px-3.5 py-2.5 text-[13.5px] dark:border-white/[0.08]"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="samaDenganKtp"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-2.5 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(v) => field.onChange(Boolean(v))}
                        />
                      </FormControl>
                      <FormLabel className="cursor-pointer text-[13px] font-normal text-muted-foreground">
                        Alamat KTP sama dengan alamat domisili
                      </FormLabel>
                    </FormItem>
                  )}
                />

                {!watchedSamaDenganKtp && (
                  <FormField
                    control={form.control}
                    name="alamatKtp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Alamat Sesuai KTP</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            rows={2}
                            placeholder="Alamat lengkap sesuai KTP"
                            className="rounded-xl border border-black/[0.08] bg-card px-3.5 py-2.5 text-[13.5px] dark:border-white/[0.08]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="kotaDomisili"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kota / Kab. Domisili (Opsional)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Kosongkan untuk otomatis mengikuti wilayah DPC"
                          className={dashboardInputClass}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </DetailSection>

            {/* 3. Kualifikasi & Profesi */}
            <DetailSection title="Kualifikasi & Profesi">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="tingkatPendidikan"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Tingkat Pendidikan{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <SearchableSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          options={PENDIDIKAN_OPTIONS}
                          placeholder="Pilih pendidikan"
                          searchPlaceholder="Cari pendidikan..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bidangProfesiSelect"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bidang Profesi</FormLabel>
                      <FormControl>
                        <SearchableSelect
                          value={field.value || ""}
                          onValueChange={field.onChange}
                          options={bidangOptions}
                          placeholder="Pilih bidang profesi"
                          searchPlaceholder="Cari bidang profesi..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {watchedBidang === LAINNYA_VALUE && (
                  <FormField
                    control={form.control}
                    name="bidangProfesiLainnya"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Bidang Profesi Lainnya</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Tuliskan bidang profesi"
                            className={dashboardInputClass}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="pekerjaanSelect"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Pekerjaan Saat Ini</FormLabel>
                      <FormControl>
                        <SearchableSelect
                          value={field.value || ""}
                          onValueChange={field.onChange}
                          options={pekerjaanOptions}
                          placeholder="Pilih pekerjaan"
                          searchPlaceholder="Cari pekerjaan..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {watchedPekerjaan === LAINNYA_VALUE && (
                  <FormField
                    control={form.control}
                    name="pekerjaanLainnya"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Pekerjaan Lainnya</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Tuliskan pekerjaan saat ini"
                            className={dashboardInputClass}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="motivasiBergabung"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Motivasi Bergabung (Opsional)</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={2}
                          placeholder="Catatan singkat motivasi bergabung"
                          className="rounded-xl border border-black/[0.08] bg-card px-3.5 py-2.5 text-[13.5px] dark:border-white/[0.08]"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </DetailSection>

            {/* 4. Keanggotaan & Aktivasi */}
            <DetailSection title="Keanggotaan & Aktivasi">
              <div className="space-y-4">
                {/* Lingkup: Daerah / Pusat */}
                {canChoosePusat ? (
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-medium text-foreground">
                      Lingkup Keanggotaan{" "}
                      <span className="text-destructive">*</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          { value: "DAERAH" as const, label: "Daerah" },
                          { value: "PUSAT" as const, label: "Pusat (DPP)" },
                        ] as const
                      ).map((opt) => {
                        const active = watchedLingkup === opt.value;
                        return (
                          <label
                            key={opt.value}
                            className={cn(
                              "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-[13px] transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
                              active
                                ? "border-primary bg-primary/[0.03] font-medium text-foreground dark:border-blue-400 dark:bg-blue-500/[0.06]"
                                : "border-border/80 bg-card text-foreground hover:border-foreground/35",
                            )}
                          >
                            <input
                              type="radio"
                              name="cms-lingkup"
                              value={opt.value}
                              checked={active}
                              onChange={() => handleSelectLingkup(opt.value)}
                              className="sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
                                active
                                  ? "border-primary dark:border-blue-400"
                                  : "border-foreground/40",
                              )}
                            >
                              {active ? (
                                <span className="size-2 rounded-full bg-primary dark:bg-blue-400" />
                              ) : null}
                            </span>
                            <span className="truncate">{opt.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ) : null}

                {/* Jenis Pengajuan: Anggota / Pengurus */}
                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-foreground">
                    Jenis Pengajuan <span className="text-destructive">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { value: "ANGGOTA" as const, label: "Anggota" },
                        { value: "PENGURUS" as const, label: "Pengurus" },
                      ] as const
                    ).map((opt) => {
                      const active = watchedJenis === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={cn(
                            "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-[13px] transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
                            active
                              ? "border-primary bg-primary/[0.03] font-medium text-foreground dark:border-blue-400 dark:bg-blue-500/[0.06]"
                              : "border-border/80 bg-card text-foreground hover:border-foreground/35",
                          )}
                        >
                          <input
                            type="radio"
                            name="cms-jenis-pengajuan"
                            value={opt.value}
                            checked={active}
                            onChange={() => handleSelectJenis(opt.value)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
                              active
                                ? "border-primary dark:border-blue-400"
                                : "border-foreground/40",
                            )}
                          >
                            {active ? (
                              <span className="size-2 rounded-full bg-primary dark:bg-blue-400" />
                            ) : null}
                          </span>
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Tingkat Daerah untuk Pengurus: DPC atau DPD */}
                {watchedLingkup === "DAERAH" &&
                watchedJenis === "PENGURUS" &&
                canChooseDpd ? (
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-medium text-foreground">
                      Tingkat Kepengurusan{" "}
                      <span className="text-destructive">*</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          { value: "DPC" as const, label: "DPC (Kab/Kota)" },
                          { value: "DPD" as const, label: "DPD (Provinsi)" },
                        ] as const
                      ).map((opt) => {
                        const active = watchedTingkat === opt.value;
                        return (
                          <label
                            key={opt.value}
                            className={cn(
                              "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-[13px] transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
                              active
                                ? "border-primary bg-primary/[0.03] font-medium text-foreground dark:border-blue-400 dark:bg-blue-500/[0.06]"
                                : "border-border/80 bg-card text-foreground hover:border-foreground/35",
                            )}
                          >
                            <input
                              type="radio"
                              name="cms-tingkat-daerah"
                              value={opt.value}
                              checked={active}
                              onChange={() =>
                                form.setValue("tingkatKeanggotaan", opt.value, {
                                  shouldValidate: true,
                                })
                              }
                              className="sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
                                active
                                  ? "border-primary dark:border-blue-400"
                                  : "border-foreground/40",
                              )}
                            >
                              {active ? (
                                <span className="size-2 rounded-full bg-primary dark:bg-blue-400" />
                              ) : null}
                            </span>
                            <span className="truncate">{opt.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ) : null}

                {/* Dropdown DPC */}
                {watchedTingkat === "DPC" ? (
                  <>
                    <FormField
                      control={form.control}
                      name="dpcId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Wilayah DPC / Cabang{" "}
                            <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <SearchableSelect
                              value={field.value || ""}
                              onValueChange={field.onChange}
                              options={dpcOptions}
                              disabled={loadingDpc}
                              placeholder={
                                loadingDpc
                                  ? "Memuat daftar DPC..."
                                  : "Pilih DPC terdaftar"
                              }
                              searchPlaceholder="Cari nama DPC atau DPD..."
                              icon={
                                <Building2 className="h-4 w-4 text-muted-foreground" />
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {selectedDpc && (
                      <div className="flex items-center gap-3 rounded-xl bg-dashboard-surface/80 px-3.5 py-2.5 text-xs dark:bg-muted/40">
                        <MapPin className="h-4 w-4 shrink-0 text-primary dark:text-blue-400" />
                        <div className="min-w-0">
                          <span className="text-muted-foreground">
                            DPD Pengampu Otomatis:{" "}
                          </span>
                          <span className="font-semibold text-foreground">
                            DPD {selectedDpc.dpd || "-"}
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                ) : null}

                {/* Dropdown DPD (khusus Pengurus DPD) */}
                {watchedTingkat === "DPD" ? (
                  <FormField
                    control={form.control}
                    name="dpdValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Wilayah DPD Provinsi{" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <SearchableSelect
                            value={field.value || ""}
                            onValueChange={field.onChange}
                            options={dpdOptions}
                            disabled={loadingDpd}
                            placeholder={
                              loadingDpd
                                ? "Memuat daftar DPD..."
                                : "Pilih DPD provinsi"
                            }
                            searchPlaceholder="Cari provinsi DPD..."
                            icon={
                              <Globe2 className="h-4 w-4 text-muted-foreground" />
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}

                {/* Info DPP Pusat */}
                {watchedTingkat === "DPP" ? (
                  <div className="flex items-center gap-3 rounded-xl bg-primary/[0.06] px-3.5 py-3 text-xs dark:bg-blue-500/12">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-primary dark:text-blue-300" />
                    <span className="text-foreground/85">
                      Tercatat langsung pada{" "}
                      <span className="font-semibold text-foreground">
                        DPP PIKI (Pusat)
                      </span>{" "}
                      sebagai{" "}
                      <span className="font-semibold text-foreground">
                        {watchedJenis === "PENGURUS" ? "Pengurus" : "Anggota"}
                      </span>
                      .
                    </span>
                  </div>
                ) : null}

                <FormField
                  control={form.control}
                  name="customNoKta"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>No. KTA Eksisting (Opsional)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Kosongkan untuk terbit otomatis (PP.KK.UUUU.DDMMYY)"
                          className={cn(dashboardInputClass, "font-mono tabular-nums")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Mode Aktivasi */}
                <FormField
                  control={form.control}
                  name="activationMode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status Aktivasi Keanggotaan</FormLabel>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {[
                          {
                            value: "DIRECT_ACTIVE" as const,
                            title: "Langsung Aktif & Terbit KTA",
                            desc: "Akun aktif, No. KTA terbit, dan langsung bisa login.",
                          },
                          {
                            value: "PENDING_VERIFICATION" as const,
                            title: "Masuk Antrean Verifikasi",
                            desc: "Hanya buat berkas registrasi untuk diverifikasi pengurus.",
                          },
                        ].map((opt) => {
                          const active = field.value === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => field.onChange(opt.value)}
                              className={cn(
                                "rounded-xl p-3.5 text-left transition-colors cursor-pointer",
                                active
                                  ? "bg-primary/10 ring-1 ring-primary/40"
                                  : "bg-dashboard-surface/80 hover:bg-muted/70 dark:bg-muted/35",
                              )}
                            >
                              <p
                                className={cn(
                                  "text-[13px] font-semibold",
                                  active ? "text-primary" : "text-foreground",
                                )}
                              >
                                {opt.title}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {opt.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </FormItem>
                  )}
                />

                {watchedActivation === "DIRECT_ACTIVE" && (
                  <FormField
                    control={form.control}
                    name="sendEmail"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-xl bg-dashboard-surface/75 px-4 py-3 dark:bg-muted/35">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(v) => field.onChange(Boolean(v))}
                            className="mt-0.5"
                          />
                        </FormControl>
                        <div className="space-y-0.5">
                          <FormLabel className="cursor-pointer text-[13.5px] font-medium">
                            Kirim Email Aktivasi & Kredensial
                          </FormLabel>
                          <FormDescription className="text-xs">
                            Kirim username, password sementara, dan nomor KTA ke email anggota.
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                )}
              </div>
            </DetailSection>
          </form>
        </Form>
      </DashboardDetailSheet>

      {/* Dialog Kredensial Sekali Tampil Setelah Pembuatan Berhasil */}
      <Dialog
        open={Boolean(createdResult)}
        onOpenChange={(isOpen) => !isOpen && setCreatedResult(null)}
      >
        <DialogContent className="sm:max-w-md rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
          <DialogHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-semibold">
              Akun & KTA Anggota Berhasil Dibuat
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              Simpan atau bagikan kredensial sementara di bawah ini. Password tidak
              disimpan dalam bentuk teks biasa dan hanya ditampilkan satu kali.
            </DialogDescription>
          </DialogHeader>

          {createdResult && (
            <div className="space-y-2.5 rounded-xl bg-dashboard-surface p-4 dark:bg-muted/40">
              {[
                { label: "Nama", value: createdResult.namaLengkap, mono: false },
                { label: "No. KTA", value: createdResult.noKta || "-", mono: true },
                { label: "Email", value: createdResult.email, mono: false },
                { label: "Username", value: createdResult.username || "-", mono: true },
                {
                  label: "Password Sementara",
                  value: createdResult.plainPassword || "-",
                  mono: true,
                  highlight: true,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <span className="text-muted-foreground">{item.label}</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={cn(
                        "truncate font-medium",
                        item.mono && "font-mono tabular-nums",
                        item.highlight && "text-primary font-semibold",
                      )}
                    >
                      {item.value}
                    </span>
                    {item.value !== "-" && (
                      <button
                        type="button"
                        onClick={() => handleCopy(item.label, item.value)}
                        className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                        aria-label={`Salin ${item.label}`}
                      >
                        {copiedField === item.label ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="sm:justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (!createdResult) return;
                const text = [
                  `Akun Portal Anggota PIKI`,
                  `Nama: ${createdResult.namaLengkap}`,
                  `No. KTA: ${createdResult.noKta || "-"}`,
                  `Email: ${createdResult.email}`,
                  `Username: ${createdResult.username || "-"}`,
                  `Password Sementara: ${createdResult.plainPassword || "-"}`,
                ].join("\n");
                handleCopy("Semua Kredensial", text);
              }}
              className="h-10 gap-2 rounded-full bg-dashboard-surface px-4 text-[13px] font-medium hover:bg-muted cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
              Salin Semua
            </Button>
            <Button
              type="button"
              onClick={() => setCreatedResult(null)}
              className="h-10 rounded-full bg-primary px-5 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
