"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  PeriodeKepengurusanItem,
  PeriodeFormValues,
} from "@/features/pengurus/types";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatCabangSubLabel } from "@/features/wilayah/hooks/useWilayah";
import { cn } from "@/lib/utils";

interface PeriodeEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPeriode: PeriodeKepengurusanItem | null;
  canSelectCabang: boolean;
  cabangOptions: {
    uuid: string;
    namaCabang: string;
    isCabang?: boolean;
    dpdId?: string | null;
    dpcId?: number | null;
    provinsi?: string | null;
    kabupatenKota?: string | null;
  }[];
  isSubmitting: boolean;
  onSave: (values: PeriodeFormValues) => Promise<void>;
}

function PeriodeEditorForm({
  editingPeriode,
  canSelectCabang,
  cabangOptions,
  isSubmitting,
  onSave,
  onCancel,
}: {
  editingPeriode: PeriodeKepengurusanItem | null;
  canSelectCabang: boolean;
  cabangOptions: PeriodeEditorDialogProps["cabangOptions"];
  isSubmitting: boolean;
  onSave: (values: PeriodeFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const currentYear = new Date().getFullYear();
  const [namaPeriode, setNamaPeriode] = useState(
    editingPeriode?.namaPeriode ||
      `Masa Bakti ${currentYear}-${currentYear + 5}`,
  );
  const [tahunMulai, setTahunMulai] = useState(
    String(editingPeriode?.tahunMulai ?? currentYear),
  );
  const [tahunSelesai, setTahunSelesai] = useState(
    String(editingPeriode?.tahunSelesai ?? currentYear + 5),
  );
  const [isAktif, setIsAktif] = useState<boolean>(
    editingPeriode?.isAktif ?? true,
  );
  const [cabangUuid, setCabangUuid] = useState<string>(
    editingPeriode?.cabangUuid || "__PUSAT__",
  );

  const selectCabangOptions = [
    { value: "__PUSAT__", label: "Pusat / Nasional (DPP)" },
    ...cabangOptions.map((c) => {
      const subLabel = formatCabangSubLabel(c);
      return {
        value: c.uuid,
        label: c.namaCabang,
        subLabel,
        searchKey: `${c.namaCabang} ${c.provinsi || ""} ${c.kabupatenKota || ""} ${subLabel || ""}`,
      };
    }),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (namaPeriode.trim().length < 3) {
      toast.error("Nama periode minimal 3 karakter");
      return;
    }
    const mulai = Number(tahunMulai);
    const selesai = Number(tahunSelesai);
    if (
      !Number.isInteger(mulai) ||
      !Number.isInteger(selesai) ||
      selesai < mulai
    ) {
      toast.error(
        "Tahun selesai harus lebih besar atau sama dengan tahun mulai",
      );
      return;
    }

    await onSave({
      namaPeriode: namaPeriode.trim(),
      tahunMulai: mulai,
      tahunSelesai: selesai,
      isAktif,
      ...(canSelectCabang
        ? { cabangUuid: cabangUuid === "__PUSAT__" ? null : cabangUuid }
        : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <Label htmlFor="periode-nama" className="text-[13px] font-medium">
          Nama Periode <span className="text-destructive">*</span>
        </Label>
        <Input
          id="periode-nama"
          value={namaPeriode}
          onChange={(e) => setNamaPeriode(e.target.value)}
          placeholder="Contoh: Periode Bakti 2025-2030"
          className={dashboardInputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="periode-mulai" className="text-[13px] font-medium">
            Tahun Mulai <span className="text-destructive">*</span>
          </Label>
          <Input
            id="periode-mulai"
            type="number"
            value={tahunMulai}
            onChange={(e) => setTahunMulai(e.target.value)}
            className={dashboardInputClass}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="periode-selesai" className="text-[13px] font-medium">
            Tahun Selesai <span className="text-destructive">*</span>
          </Label>
          <Input
            id="periode-selesai"
            type="number"
            value={tahunSelesai}
            onChange={(e) => setTahunSelesai(e.target.value)}
            className={dashboardInputClass}
          />
        </div>
      </div>

      {canSelectCabang && (
        <div className="space-y-1.5">
          <Label htmlFor="periode-cabang" className="text-[13px] font-medium">
            Wilayah / Cabang Pemilik
          </Label>
          <SearchableSelect
            id="periode-cabang"
            value={cabangUuid}
            onValueChange={setCabangUuid}
            options={selectCabangOptions}
            placeholder="Pilih wilayah pemilik..."
            searchPlaceholder="Cari cabang..."
            triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
          />
        </div>
      )}

      <label
        htmlFor="periode-aktif"
        className="flex cursor-pointer items-start gap-3 rounded-xl bg-dashboard-surface p-3.5 transition-colors hover:bg-muted/70"
      >
        <input
          id="periode-aktif"
          type="checkbox"
          checked={isAktif}
          onChange={(e) => setIsAktif(e.target.checked)}
          className="mt-0.5 size-4 rounded accent-primary"
        />
        <div className="space-y-0.5">
          <span className="block text-[13.5px] font-medium text-foreground">
            Jadikan Periode Aktif
          </span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            Mengaktifkan periode ini akan otomatis menonaktifkan periode lain di
            cabang yang sama.
          </span>
        </div>
      </label>

      <DialogFooter className="gap-2 pt-3">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isSubmitting}
          className={dashboardGhostButtonClass}
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className={dashboardPrimaryButtonClass}
        >
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {editingPeriode ? "Simpan Perubahan" : "Tambah Periode"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function PeriodeEditorDialog({
  open,
  onOpenChange,
  editingPeriode,
  canSelectCabang,
  cabangOptions,
  isSubmitting,
  onSave,
}: PeriodeEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent sm:max-w-lg">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            {editingPeriode
              ? `Edit Periode: ${editingPeriode.namaPeriode}`
              : "Tambah Periode Kepengurusan"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Kelola masa bakti kepengurusan organisasi per tingkat wilayah.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <PeriodeEditorForm
            key={editingPeriode?.uuid || "new-periode"}
            editingPeriode={editingPeriode}
            canSelectCabang={canSelectCabang}
            cabangOptions={cabangOptions}
            isSubmitting={isSubmitting}
            onSave={async (values) => {
              await onSave(values);
              onOpenChange(false);
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
