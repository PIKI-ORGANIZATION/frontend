"use client";

import React, { useState, useMemo } from "react";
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
import { Loader2 } from "lucide-react";
import {
  DpdItem,
  DpdFormValues,
  MasterProvinsi,
} from "@/features/wilayah/types";

interface DpdEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dpd: DpdItem | null;
  masterProvinsi: MasterProvinsi[];
  existingDpdCodes: Set<string>;
  onSave: (payload: Partial<DpdFormValues>) => Promise<unknown>;
  isSubmitting: boolean;
}

interface DpdFormInnerProps {
  dpd: DpdItem | null;
  masterProvinsi: MasterProvinsi[];
  existingDpdCodes: Set<string>;
  onSave: (payload: Partial<DpdFormValues>) => Promise<unknown>;
  onCancel: () => void;
  isSubmitting: boolean;
}

const STATUS_KEPENGURUSAN_OPTIONS = [
  { value: "Definitif", label: "Definitif" },
  { value: "Caretaker", label: "Caretaker" },
  { value: "Mandataris", label: "Mandataris" },
  { value: "Formatur", label: "Formatur" },
];

const SELECT_TRIGGER_CLASS =
  "h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px]";
const INPUT_CLASS =
  "h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0";

function DpdFormInner({
  dpd,
  masterProvinsi,
  existingDpdCodes,
  onSave,
  onCancel,
  isSubmitting,
}: DpdFormInnerProps) {
  const isEditing = Boolean(dpd);

  const availableProvinsi = useMemo(() => {
    return masterProvinsi
      .filter(
        (p) =>
          !existingDpdCodes.has(p.kode_provinsi) ||
          (isEditing && p.kode_provinsi === dpd?.kodeProvinsi),
      )
      .sort((a, b) => Number(a.kode_provinsi) - Number(b.kode_provinsi));
  }, [masterProvinsi, existingDpdCodes, isEditing, dpd?.kodeProvinsi]);

  const [kodeProvinsi, setKodeProvinsi] = useState<string>(
    dpd?.kodeProvinsi || availableProvinsi[0]?.kode_provinsi || "",
  );
  const [pengurus, setPengurus] = useState<string>(dpd?.pengurus || "");
  const [noHandphone, setNoHandphone] = useState<string>(
    dpd?.noHandphone || "",
  );
  const [keterangan, setKeterangan] = useState<string>(
    dpd?.keterangan || "Definitif",
  );
  const [penerbitanSk, setPenerbitanSk] = useState<string>(
    dpd?.penerbitanSk || "",
  );

  const provinsiOptions = useMemo(() => {
    return availableProvinsi.map((p) => ({
      value: p.kode_provinsi,
      label: p.nama_provinsi,
      searchKey: p.nama_provinsi,
    }));
  }, [availableProvinsi]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      await onSave({
        pengurus: pengurus.trim(),
        noHandphone: noHandphone.trim(),
        keterangan: keterangan.trim(),
        penerbitanSk: penerbitanSk.trim(),
      });
      return;
    }

    if (!kodeProvinsi) return;

    await onSave({
      kodeProvinsi,
      pengurus: pengurus.trim(),
      noHandphone: noHandphone.trim(),
      keterangan: keterangan.trim(),
      penerbitanSk: penerbitanSk.trim(),
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4 pt-2">
      {/* 1. Pilih Provinsi */}
      <div className="space-y-2">
        <Label
          htmlFor="provinsi"
          className="text-[13px] font-medium text-foreground"
        >
          Provinsi (DPD){" "}
          {!isEditing && <span className="text-destructive">*</span>}
        </Label>
        {isEditing ? (
          <div className="space-y-1.5">
            <Input
              value={`DPD ${dpd?.dpd}`}
              disabled
              className="h-10 rounded-xl bg-dashboard-surface text-[13.5px] font-medium text-muted-foreground dark:bg-muted/40"
            />
            <p className="text-xs text-muted-foreground">
              Wilayah provinsi terkunci. Anda dapat memperbarui data ketua,
              kontak, status, dan nomor SK.
            </p>
          </div>
        ) : (
          <SearchableSelect
            id="provinsi"
            value={kodeProvinsi}
            onValueChange={(val) => setKodeProvinsi(val)}
            options={provinsiOptions}
            placeholder="Pilih provinsi..."
            searchPlaceholder="Cari provinsi..."
            emptyMessage="Provinsi tidak ditemukan"
            disabled={isEditing}
            triggerClassName={SELECT_TRIGGER_CLASS}
          />
        )}
      </div>

      {/* 2. Pengurus / Ketua */}
      <div className="space-y-2">
        <Label
          htmlFor="pengurus"
          className="text-[13px] font-medium text-foreground"
        >
          Ketua / Penanggung Jawab
        </Label>
        <Input
          id="pengurus"
          placeholder="Contoh: Pdt. Dr. Nama Lengkap, M.Th"
          value={pengurus}
          onChange={(e) => setPengurus(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      {/* 3. Kontak WhatsApp / Telepon */}
      <div className="space-y-2">
        <Label
          htmlFor="noHandphone"
          className="text-[13px] font-medium text-foreground"
        >
          No. Handphone / WhatsApp
        </Label>
        <Input
          id="noHandphone"
          type="tel"
          inputMode="tel"
          placeholder="Contoh: 08123456789"
          value={noHandphone}
          onChange={(e) => setNoHandphone(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      {/* 4. Status Kepengurusan & Nomor SK */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label
            htmlFor="keterangan"
            className="text-[13px] font-medium text-foreground"
          >
            Status Kepengurusan
          </Label>
          <SearchableSelect
            id="keterangan"
            value={keterangan}
            onValueChange={(val) => setKeterangan(val)}
            options={STATUS_KEPENGURUSAN_OPTIONS}
            placeholder="Pilih status..."
            searchPlaceholder="Cari status..."
            triggerClassName={SELECT_TRIGGER_CLASS}
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="penerbitanSk"
            className="text-[13px] font-medium text-foreground"
          >
            Nomor SK
          </Label>
          <Input
            id="penerbitanSk"
            placeholder="SK-001/DPP/2024"
            value={penerbitanSk}
            onChange={(e) => setPenerbitanSk(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <DialogFooter className="gap-2 pt-3 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted dark:bg-muted/70 cursor-pointer"
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || (!isEditing && !kodeProvinsi)}
          aria-busy={isSubmitting}
          className="h-10 gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{isEditing ? "Simpan Perubahan" : "Tambah DPD"}</span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DpdEditorDialog({
  open,
  onOpenChange,
  dpd,
  masterProvinsi,
  existingDpdCodes,
  onSave,
  isSubmitting,
}: DpdEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {dpd
              ? `Edit Data: DPD ${dpd.dpd}`
              : "Tambah Dewan Pimpinan Daerah (DPD)"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            {dpd
              ? "Perbarui informasi pengurus, nomor SK, atau kontak DPD terkait."
              : "Daftarkan kepengurusan DPD tingkat provinsi baru dalam jaringan PIKI."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <DpdFormInner
            key={dpd?.id || "new-dpd"}
            dpd={dpd}
            masterProvinsi={masterProvinsi}
            existingDpdCodes={existingDpdCodes}
            onSave={onSave}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
