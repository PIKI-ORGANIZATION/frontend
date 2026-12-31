"use client";

import * as React from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Textarea } from "@/components/ui/textarea";
import {
  useMasterKabupaten,
  useMasterKecamatan,
  useMasterKelurahan,
  useMasterProvinsi,
} from "@/hooks/api/useWilayah";
import type { StructuredAddressData } from "@/store/useRegistrasiStore";
import { cn } from "@/lib/utils";

export interface AddressFieldErrors {
  kodeProvinsi?: string;
  kodeKabupaten?: string;
  kodeKecamatan?: string;
  kodeKelurahan?: string;
  detailAlamat?: string;
}

interface WilayahAddressFieldsProps {
  idPrefix: string;
  title: string;
  subtitle?: string;
  detailLabel: string;
  detailPlaceholder: string;
  value: StructuredAddressData;
  onChange: (next: StructuredAddressData) => void;
  errors?: AddressFieldErrors;
  disabled?: boolean;
}

export function WilayahAddressFields({
  idPrefix,
  title,
  subtitle,
  detailLabel,
  detailPlaceholder,
  value,
  onChange,
  errors,
  disabled = false,
}: WilayahAddressFieldsProps) {
  const provinsiQuery = useMasterProvinsi();
  const kabupatenQuery = useMasterKabupaten(value.kodeProvinsi || undefined);
  const kecamatanQuery = useMasterKecamatan(value.kodeKabupaten || undefined);
  const kelurahanQuery = useMasterKelurahan(value.kodeKecamatan || undefined);

  const provinsiOptions = React.useMemo(
    () =>
      (provinsiQuery.data ?? []).map((p) => ({
        value: p.kode_provinsi,
        label: p.nama_provinsi,
        searchKey: `${p.nama_provinsi} ${p.kode_provinsi}`,
      })),
    [provinsiQuery.data],
  );

  const kabupatenOptions = React.useMemo(
    () =>
      (kabupatenQuery.data ?? []).map((k) => ({
        value: k.kode_kabupaten,
        label: k.nama_kabupaten,
        searchKey: `${k.nama_kabupaten} ${k.kode_kabupaten}`,
      })),
    [kabupatenQuery.data],
  );

  const kecamatanOptions = React.useMemo(
    () =>
      (kecamatanQuery.data ?? []).map((k) => ({
        value: k.kode_kecamatan,
        label: k.nama_kecamatan,
        searchKey: `${k.nama_kecamatan} ${k.kode_kecamatan}`,
      })),
    [kecamatanQuery.data],
  );

  const kelurahanOptions = React.useMemo(
    () =>
      (kelurahanQuery.data ?? []).map((k) => ({
        value: k.kode_kel_desa,
        label: k.nama_kel_desa,
        searchKey: `${k.nama_kel_desa} ${k.kode_kel_desa}`,
      })),
    [kelurahanQuery.data],
  );

  const handleProvinsiChange = (kodeProv: string) => {
    const found = provinsiQuery.data?.find(
      (p) => p.kode_provinsi === kodeProv,
    );
    onChange({
      ...value,
      kodeProvinsi: kodeProv,
      namaProvinsi: found?.nama_provinsi || "",
      kodeKabupaten: "",
      namaKabupaten: "",
      kodeKecamatan: "",
      namaKecamatan: "",
      kodeKelurahan: "",
      namaKelurahan: "",
    });
  };

  const handleKabupatenChange = (kodeKab: string) => {
    const found = kabupatenQuery.data?.find(
      (k) => k.kode_kabupaten === kodeKab,
    );
    onChange({
      ...value,
      kodeKabupaten: kodeKab,
      namaKabupaten: found?.nama_kabupaten || "",
      kodeKecamatan: "",
      namaKecamatan: "",
      kodeKelurahan: "",
      namaKelurahan: "",
    });
  };

  const handleKecamatanChange = (kodeKec: string) => {
    const found = kecamatanQuery.data?.find(
      (k) => k.kode_kecamatan === kodeKec,
    );
    onChange({
      ...value,
      kodeKecamatan: kodeKec,
      namaKecamatan: found?.nama_kecamatan || "",
      kodeKelurahan: "",
      namaKelurahan: "",
    });
  };

  const handleKelurahanChange = (kodeKel: string) => {
    const found = kelurahanQuery.data?.find(
      (k) => k.kode_kel_desa === kodeKel,
    );
    onChange({
      ...value,
      kodeKelurahan: kodeKel,
      namaKelurahan: found?.nama_kel_desa || "",
    });
  };

  const triggerBase =
    "h-12 w-full rounded-lg border-input bg-transparent px-4 text-base font-normal md:text-sm dark:bg-input/30";

  return (
    <div className="space-y-5 border-t border-border/50 pt-7">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {subtitle ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
        {/* Provinsi */}
        <div className="space-y-2">
          <label
            htmlFor={`${idPrefix}-provinsi`}
            className="block text-sm font-medium text-foreground"
          >
            Provinsi <span className="text-destructive">*</span>
          </label>
          <SearchableSelect
            value={value.kodeProvinsi}
            onValueChange={handleProvinsiChange}
            options={provinsiOptions}
            disabled={disabled || provinsiQuery.isLoading}
            placeholder={
              provinsiQuery.isLoading ? "Memuat provinsi…" : "Pilih provinsi…"
            }
            searchPlaceholder="Cari provinsi…"
            emptyMessage="Provinsi tidak ditemukan."
            icon={
              provinsiQuery.isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : undefined
            }
            triggerClassName={cn(
              triggerBase,
              errors?.kodeProvinsi &&
                "border-destructive ring-1 ring-destructive/20",
            )}
          />
          {errors?.kodeProvinsi ? (
            <FieldErrorMessage message={errors.kodeProvinsi} />
          ) : null}
        </div>

        {/* Kabupaten / Kota */}
        <div className="space-y-2">
          <label
            htmlFor={`${idPrefix}-kabupaten`}
            className="block text-sm font-medium text-foreground"
          >
            Kabupaten / Kota <span className="text-destructive">*</span>
          </label>
          <SearchableSelect
            value={value.kodeKabupaten}
            onValueChange={handleKabupatenChange}
            options={kabupatenOptions}
            disabled={
              disabled || !value.kodeProvinsi || kabupatenQuery.isLoading
            }
            placeholder={
              !value.kodeProvinsi
                ? "Pilih provinsi dulu…"
                : kabupatenQuery.isLoading
                  ? "Memuat kab/kota…"
                  : "Pilih kabupaten / kota…"
            }
            searchPlaceholder="Cari kabupaten / kota…"
            emptyMessage="Kabupaten/kota tidak ditemukan."
            icon={
              kabupatenQuery.isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : undefined
            }
            triggerClassName={cn(
              triggerBase,
              errors?.kodeKabupaten &&
                "border-destructive ring-1 ring-destructive/20",
            )}
          />
          {errors?.kodeKabupaten ? (
            <FieldErrorMessage message={errors.kodeKabupaten} />
          ) : null}
        </div>

        {/* Kecamatan */}
        <div className="space-y-2">
          <label
            htmlFor={`${idPrefix}-kecamatan`}
            className="block text-sm font-medium text-foreground"
          >
            Kecamatan <span className="text-destructive">*</span>
          </label>
          <SearchableSelect
            value={value.kodeKecamatan}
            onValueChange={handleKecamatanChange}
            options={kecamatanOptions}
            disabled={
              disabled || !value.kodeKabupaten || kecamatanQuery.isLoading
            }
            placeholder={
              !value.kodeKabupaten
                ? "Pilih kab/kota dulu…"
                : kecamatanQuery.isLoading
                  ? "Memuat kecamatan…"
                  : "Pilih kecamatan…"
            }
            searchPlaceholder="Cari kecamatan…"
            emptyMessage="Kecamatan tidak ditemukan."
            icon={
              kecamatanQuery.isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : undefined
            }
            triggerClassName={cn(
              triggerBase,
              errors?.kodeKecamatan &&
                "border-destructive ring-1 ring-destructive/20",
            )}
          />
          {errors?.kodeKecamatan ? (
            <FieldErrorMessage message={errors.kodeKecamatan} />
          ) : null}
        </div>

        {/* Kelurahan / Desa */}
        <div className="space-y-2">
          <label
            htmlFor={`${idPrefix}-kelurahan`}
            className="block text-sm font-medium text-foreground"
          >
            Kelurahan / Desa <span className="text-destructive">*</span>
          </label>
          <SearchableSelect
            value={value.kodeKelurahan}
            onValueChange={handleKelurahanChange}
            options={kelurahanOptions}
            disabled={
              disabled || !value.kodeKecamatan || kelurahanQuery.isLoading
            }
            placeholder={
              !value.kodeKecamatan
                ? "Pilih kecamatan dulu…"
                : kelurahanQuery.isLoading
                  ? "Memuat kelurahan/desa…"
                  : "Pilih kelurahan / desa…"
            }
            searchPlaceholder="Cari kelurahan / desa…"
            emptyMessage="Kelurahan/desa tidak ditemukan."
            icon={
              kelurahanQuery.isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : undefined
            }
            triggerClassName={cn(
              triggerBase,
              errors?.kodeKelurahan &&
                "border-destructive ring-1 ring-destructive/20",
            )}
          />
          {errors?.kodeKelurahan ? (
            <FieldErrorMessage message={errors.kodeKelurahan} />
          ) : null}
        </div>

        {/* Detail Jalan / RT / RW */}
        <div className="space-y-2 md:col-span-2">
          <label
            htmlFor={`${idPrefix}-detail`}
            className="block text-sm font-medium text-foreground"
          >
            {detailLabel} <span className="text-destructive">*</span>
          </label>
          <Textarea
            id={`${idPrefix}-detail`}
            rows={2}
            disabled={disabled}
            autoComplete="street-address"
            value={value.detailAlamat}
            onChange={(e) =>
              onChange({ ...value, detailAlamat: e.target.value })
            }
            placeholder={detailPlaceholder}
            aria-invalid={Boolean(errors?.detailAlamat)}
            className={cn(
              "rounded-lg px-4 py-3 text-base md:text-sm",
              errors?.detailAlamat &&
                "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
            )}
          />
          {errors?.detailAlamat ? (
            <FieldErrorMessage message={errors.detailAlamat} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function FieldErrorMessage({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-1.5 text-xs font-medium text-destructive leading-snug"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
