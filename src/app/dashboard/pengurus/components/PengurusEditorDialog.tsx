"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  DashboardDetailSheet,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
  useSheetSession,
} from "@/components/dashboard/ui/dashboard-sheet";
import {
  dashboardInputClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  PengurusItem,
  PeriodeKepengurusanItem,
  JabatanItem,
  BidangItem,
  StrukturFormValues,
} from "@/features/pengurus/types";
import { AnggotaItem } from "@/hooks/api/useAnggota";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface PengurusEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: PengurusItem | null;
  defaultPeriodeUuid?: string;
  periodeOptions: PeriodeKepengurusanItem[];
  jabatanOptions: JabatanItem[];
  bidangOptions: BidangItem[];
  anggotaOptions: AnggotaItem[];
  atasanOptions: PengurusItem[];
  isSubmitting?: boolean;
  onSave: (data: StrukturFormValues) => Promise<void>;
}

const FORM_ID = "pengurus-editor-form";

function PengurusEditorForm({
  initialData,
  defaultPeriodeUuid,
  periodeOptions,
  jabatanOptions,
  bidangOptions,
  anggotaOptions,
  atasanOptions,
  onSave,
}: Omit<PengurusEditorDialogProps, "open" | "onOpenChange" | "isSubmitting">) {
  const [periodeUuid, setPeriodeUuid] = useState(
    initialData?.periodeUuid ||
      defaultPeriodeUuid ||
      periodeOptions[0]?.uuid ||
      "",
  );
  const [anggotaUuid, setAnggotaUuid] = useState(
    initialData?.anggotaUuid || "",
  );
  const [jabatanUuid, setJabatanUuid] = useState(
    initialData?.jabatanUuid || "",
  );
  const [bidangUuid, setBidangUuid] = useState(
    initialData?.bidangUuid || "__NONE__",
  );
  const [atasanUuid, setAtasanUuid] = useState(
    initialData?.atasanUuid || "__NONE__",
  );
  const [urutan, setUrutan] = useState(String(initialData?.urutan ?? 1));
  const [levelOverride, setLevelOverride] = useState(
    initialData?.levelOverride !== undefined &&
      initialData?.levelOverride !== null
      ? String(initialData.levelOverride)
      : "",
  );

  const periodeSelectOptions = useMemo(
    () =>
      periodeOptions.map((p) => ({
        value: p.uuid,
        label: `${p.namaPeriode} (${p.tahunMulai}-${p.tahunSelesai})`,
        subLabel: p.cabang?.namaCabang || "Pusat (DPP)",
      })),
    [periodeOptions],
  );

  const anggotaSelectOptions = useMemo(
    () =>
      anggotaOptions.map((a) => ({
        value: a.uuid,
        label: a.namaLengkap,
        subLabel: a.noKta || a.akun?.email || a.kotaDomisili || undefined,
      })),
    [anggotaOptions],
  );

  const jabatanSelectOptions = useMemo(
    () =>
      jabatanOptions.map((j) => ({
        value: j.uuid,
        label: j.namaJabatan,
        subLabel: `Level ${j.levelJabatan}`,
      })),
    [jabatanOptions],
  );

  const bidangSelectOptions = useMemo(
    () => [
      { value: "__NONE__", label: "Tanpa Bidang (Pimpinan Inti / Umum)" },
      ...bidangOptions.map((b) => ({
        value: b.uuid,
        label: b.namaBidang,
      })),
    ],
    [bidangOptions],
  );

  const atasanSelectOptions = useMemo(
    () => [
      { value: "__NONE__", label: "Tidak Ada (Puncak Struktur)" },
      ...atasanOptions
        .filter(
          (item) =>
            item.id !== initialData?.id &&
            (!periodeUuid || item.periodeUuid === periodeUuid),
        )
        .map((item) => ({
          value: item.id,
          label: item.nama,
          subLabel: item.jabatan,
        })),
    ],
    [atasanOptions, initialData?.id, periodeUuid],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periodeUuid) {
      toast.error("Periode kepengurusan wajib dipilih");
      return;
    }
    if (!anggotaUuid) {
      toast.error("Anggota wajib dipilih");
      return;
    }
    if (!jabatanUuid) {
      toast.error("Jabatan wajib dipilih");
      return;
    }

    const parsedUrutan = Number(urutan);
    const parsedOverride =
      levelOverride.trim() !== "" ? Number(levelOverride) : null;

    await onSave({
      periodeUuid,
      anggotaUuid,
      jabatanUuid,
      bidangUuid: bidangUuid === "__NONE__" ? null : bidangUuid,
      atasanUuid: atasanUuid === "__NONE__" ? null : atasanUuid,
      urutan:
        Number.isInteger(parsedUrutan) && parsedUrutan >= 0 ? parsedUrutan : 1,
      levelOverride:
        parsedOverride !== null && Number.isInteger(parsedOverride)
          ? parsedOverride
          : null,
    });
  };

  return (
    <form
      id={FORM_ID}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
    >
      {/* Kelompok 1: Periode & Identitas Anggota */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="str-periode" className="text-[13px] font-medium">
            Periode Kepengurusan <span className="text-destructive">*</span>
          </Label>
          <SearchableSelect
            id="str-periode"
            value={periodeUuid}
            onValueChange={setPeriodeUuid}
            options={periodeSelectOptions}
            placeholder="Pilih periode kepengurusan..."
            searchPlaceholder="Cari periode..."
            emptyMessage="Belum ada periode yang tersedia"
            triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="str-anggota" className="text-[13px] font-medium">
            Anggota <span className="text-destructive">*</span>
          </Label>
          <SearchableSelect
            id="str-anggota"
            value={anggotaUuid}
            onValueChange={setAnggotaUuid}
            options={anggotaSelectOptions}
            placeholder="Pilih anggota..."
            searchPlaceholder="Cari nama, email, atau no KTA..."
            emptyMessage="Tidak ada data anggota di wilayah ini"
            triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
          />
        </div>
      </div>

      {/* Kelompok 2: Posisi & Bidang */}
      <div className="space-y-4 border-t border-border/50 pt-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="str-jabatan" className="text-[13px] font-medium">
              Jabatan <span className="text-destructive">*</span>
            </Label>
            <SearchableSelect
              id="str-jabatan"
              value={jabatanUuid}
              onValueChange={setJabatanUuid}
              options={jabatanSelectOptions}
              placeholder="Pilih jabatan..."
              searchPlaceholder="Cari jabatan..."
              emptyMessage="Master jabatan kosong"
              triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="str-bidang" className="text-[13px] font-medium">
              Bidang / Departemen
            </Label>
            <SearchableSelect
              id="str-bidang"
              value={bidangUuid}
              onValueChange={setBidangUuid}
              options={bidangSelectOptions}
              placeholder="Pilih bidang (opsional)..."
              searchPlaceholder="Cari bidang..."
              triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="str-atasan" className="text-[13px] font-medium">
            Atasan Langsung (Opsional)
          </Label>
          <SearchableSelect
            id="str-atasan"
            value={atasanUuid}
            onValueChange={setAtasanUuid}
            options={atasanSelectOptions}
            placeholder="Pilih atasan dalam struktur..."
            searchPlaceholder="Cari nama pengurus..."
            triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
          />
        </div>
      </div>

      {/* Kelompok 3: Pengaturan Tampilan */}
      <div className="grid grid-cols-2 gap-4 border-t border-border/50 pt-5">
        <div className="space-y-1.5">
          <Label htmlFor="str-urutan" className="text-[13px] font-medium">
            Urutan Tampil
          </Label>
          <Input
            id="str-urutan"
            type="number"
            min={0}
            value={urutan}
            onChange={(e) => setUrutan(e.target.value)}
            className={dashboardInputClass}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="str-level" className="text-[13px] font-medium">
            Level Override (Opsional)
          </Label>
          <Input
            id="str-level"
            type="number"
            min={1}
            placeholder="Otomatis dari jabatan"
            value={levelOverride}
            onChange={(e) => setLevelOverride(e.target.value)}
            className={dashboardInputClass}
          />
        </div>
      </div>
    </form>
  );
}

export function PengurusEditorDialog({
  open,
  onOpenChange,
  initialData,
  defaultPeriodeUuid,
  periodeOptions,
  jabatanOptions,
  bidangOptions,
  anggotaOptions,
  atasanOptions,
  isSubmitting = false,
  onSave,
}: PengurusEditorDialogProps) {
  const sessionKey = useSheetSession(open);

  return (
    <DashboardDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={
        initialData
          ? `Edit Struktur: ${initialData.nama}`
          : "Tambah Pengurus ke Struktur"
      }
      description="Tautkan anggota ke jabatan, bidang, dan periode kepengurusan sesuai cakupan wilayah Anda."
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className={drawerGhostButtonClass}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            disabled={isSubmitting}
            className={drawerPrimaryButtonClass}
          >
            {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {initialData ? "Simpan Perubahan" : "Tambahkan ke Struktur"}
          </Button>
        </div>
      }
    >
      <PengurusEditorForm
        key={`${sessionKey}-${initialData?.id || "create-struktur"}`}
        initialData={initialData}
        defaultPeriodeUuid={defaultPeriodeUuid}
        periodeOptions={periodeOptions}
        jabatanOptions={jabatanOptions}
        bidangOptions={bidangOptions}
        anggotaOptions={anggotaOptions}
        atasanOptions={atasanOptions}
        onSave={async (values) => {
          await onSave(values);
          onOpenChange(false);
        }}
      />
    </DashboardDetailSheet>
  );
}
