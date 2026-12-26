"use client";

import React, { useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  FaqApiItem,
  FaqFormValues,
  FaqKategori,
  FAQ_KATEGORI_OPTIONS,
} from "@/features/faq/types";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatCabangSubLabel } from "@/features/wilayah/hooks/useWilayah";
import { cn } from "@/lib/utils";

interface FaqEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: FaqApiItem | null;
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
  onSave: (values: FaqFormValues) => Promise<void>;
}

const textareaClass =
  "min-h-28 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed placeholder:text-muted-foreground/75 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0";

function FaqEditorForm({
  editingItem,
  canSelectCabang,
  cabangOptions,
  isSubmitting,
  onSave,
  onCancel,
}: {
  editingItem: FaqApiItem | null;
  canSelectCabang: boolean;
  cabangOptions: FaqEditorDialogProps["cabangOptions"];
  isSubmitting: boolean;
  onSave: (values: FaqFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const [pertanyaan, setPertanyaan] = useState(editingItem?.pertanyaan || "");
  const [jawaban, setJawaban] = useState(editingItem?.jawaban || "");
  const [kategori, setKategori] = useState<FaqKategori>(
    editingItem?.kategori || "UMUM",
  );
  const [urutan, setUrutan] = useState(String(editingItem?.urutan ?? 1));
  const [isPublish, setIsPublish] = useState<boolean>(
    editingItem?.isPublish ?? true,
  );
  const [cabangUuid, setCabangUuid] = useState<string>(
    editingItem?.cabangUuid || "__PUSAT__",
  );

  const cabangSelectOptions = useMemo(
    () => [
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
    ],
    [cabangOptions],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pertanyaan.trim()) {
      toast.error("Pertanyaan wajib diisi");
      return;
    }
    if (!jawaban.trim()) {
      toast.error("Jawaban wajib diisi");
      return;
    }

    const parsedUrutan = Number(urutan);

    await onSave({
      pertanyaan: pertanyaan.trim(),
      jawaban: jawaban.trim(),
      kategori,
      urutan: Number.isInteger(parsedUrutan) ? parsedUrutan : 1,
      isPublish,
      statusFAQ: editingItem?.statusFAQ || "ACTIVE",
      ...(canSelectCabang
        ? { cabangUuid: cabangUuid === "__PUSAT__" ? null : cabangUuid }
        : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <Label htmlFor="faq-pertanyaan" className="text-[13px] font-medium">
          Pertanyaan <span className="text-destructive">*</span>
        </Label>
        <Input
          id="faq-pertanyaan"
          value={pertanyaan}
          onChange={(e) => setPertanyaan(e.target.value)}
          placeholder="Contoh: Bagaimana cara mendaftar KTA PIKI?"
          className={dashboardInputClass}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="faq-jawaban" className="text-[13px] font-medium">
          Jawaban <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="faq-jawaban"
          rows={4}
          value={jawaban}
          onChange={(e) => setJawaban(e.target.value)}
          placeholder="Tuliskan penjelasan lengkap dan mudah dipahami..."
          className={textareaClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="faq-kategori" className="text-[13px] font-medium">
            Kategori
          </Label>
          <Select
            value={kategori}
            onValueChange={(val) => {
              if (val) setKategori(val as FaqKategori);
            }}
          >
            <SelectTrigger
              id="faq-kategori"
              className={cn(dashboardSelectTriggerClass, "w-full")}
            >
              <SelectValue placeholder="Pilih kategori" />
            </SelectTrigger>
            <SelectContent>
              {FAQ_KATEGORI_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="faq-urutan" className="text-[13px] font-medium">
            Urutan Tampil
          </Label>
          <Input
            id="faq-urutan"
            type="number"
            min={0}
            value={urutan}
            onChange={(e) => setUrutan(e.target.value)}
            className={dashboardInputClass}
          />
        </div>
      </div>

      {canSelectCabang && (
        <div className="space-y-1.5">
          <Label htmlFor="faq-cabang" className="text-[13px] font-medium">
            Wilayah / Cabang Pemilik
          </Label>
          <SearchableSelect
            id="faq-cabang"
            value={cabangUuid}
            onValueChange={setCabangUuid}
            options={cabangSelectOptions}
            placeholder="Pilih wilayah pemilik..."
            searchPlaceholder="Cari wilayah / cabang..."
            emptyMessage="Wilayah tidak ditemukan."
            triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
          />
        </div>
      )}

      <label
        htmlFor="faq-publish"
        className="flex cursor-pointer items-start gap-3 rounded-xl bg-dashboard-surface p-3.5 transition-colors hover:bg-muted/70"
      >
        <input
          id="faq-publish"
          type="checkbox"
          checked={isPublish}
          onChange={(e) => setIsPublish(e.target.checked)}
          className="mt-0.5 size-4 rounded accent-primary"
        />
        <div className="space-y-0.5">
          <span className="block text-[13.5px] font-medium text-foreground">
            Tayangkan ke Halaman Publik
          </span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            Jika dicentang, FAQ akan tampil di halaman /faq dan section FAQ
            beranda.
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
          {editingItem ? "Simpan Perubahan" : "Tambah FAQ"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FaqEditorDialog({
  open,
  onOpenChange,
  editingItem,
  canSelectCabang,
  cabangOptions,
  isSubmitting,
  onSave,
}: FaqEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent sm:max-w-xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            {editingItem ? "Edit FAQ" : "Tambah FAQ Baru"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Kelola daftar pertanyaan dan jawaban resmi sesuai cakupan wilayah
            Anda.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <FaqEditorForm
            key={editingItem?.uuid || "new-faq"}
            editingItem={editingItem}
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
