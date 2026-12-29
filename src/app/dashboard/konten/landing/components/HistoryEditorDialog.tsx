"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Image as ImageIcon, ImagePlus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { HistoryEvent, HistoryStatus } from "../types";
import { formatCabangSubLabel } from "@/features/wilayah/hooks/useWilayah";
import { cn } from "@/lib/utils";

interface HistoryEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: HistoryEvent | null;
  canSelectCabang?: boolean;
  cabangOptions?: {
    uuid: string;
    namaCabang: string;
    isCabang?: boolean;
    dpdId?: string | null;
    dpcId?: number | null;
    provinsi?: string | null;
    kabupatenKota?: string | null;
  }[];
  onSave: (data: HistoryEvent) => void | Promise<void>;
  onUploadPhoto?: (file: File) => Promise<string>;
}

const FOOTAGE_PRESETS = [
  { label: "Perintis", value: "/footage/image1.webp" },
  { label: "Konsolidasi", value: "/footage/image2.jpeg" },
  { label: "Aksi", value: "/footage/image3.jpg" },
];

const HISTORY_FORM_ID = "history-editor-form";

function HistoryEditorSheet({
  open,
  onOpenChange,
  event,
  canSelectCabang = false,
  cabangOptions = [],
  onSave,
  onUploadPhoto,
}: HistoryEditorDialogProps) {
  const isEditing = Boolean(event);

  const [year, setYear] = useState(event?.year || "");
  const [title, setTitle] = useState(event?.title || "");
  const [desc, setDesc] = useState(event?.desc || "");
  const [fullNarrative, setFullNarrative] = useState(
    event?.fullNarrative || "",
  );
  const [image, setImage] = useState(event?.image || FOOTAGE_PRESETS[0].value);
  const [location, setLocation] = useState(event?.location || "");
  const [keyFigure, setKeyFigure] = useState(event?.keyFigure || "");
  const [order, setOrder] = useState<number>(event?.order || 1);
  const [status, setStatus] = useState<HistoryStatus>(
    event?.status || "DRAFT",
  );
  const [cabangUuid, setCabangUuid] = useState<string | null>(
    event?.cabangUuid ?? null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.type,
      )
    ) {
      toast.error("Format berkas harus JPG, PNG, WebP, atau GIF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas maksimal 5 MB.");
      return;
    }

    setIsUploading(true);

    try {
      let uploadedUrl = "";
      if (onUploadPhoto) {
        uploadedUrl = await onUploadPhoto(file);
      } else if (process.env.NEXT_PUBLIC_API_URL) {
        const formData = new FormData();
        formData.append("file", file);
        try {
          const data = await apiFetch<{ url?: string; data?: { url?: string } }>(
            "/upload",
            {
              method: "POST",
              body: formData,
            },
          );
          if (data?.url) uploadedUrl = data.url;
          if (data?.data?.url) uploadedUrl = data.data.url;
        } catch {}
      }

      if (!uploadedUrl) {
        uploadedUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error("Gagal membaca berkas"));
          reader.readAsDataURL(file);
        });
      }

      setImage(uploadedUrl);
      toast.success("Foto dokumentasi berhasil dimuat.");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memproses berkas foto.",
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!year.trim()) {
      toast.error("Tahun tonggak sejarah wajib diisi.");
      return;
    }
    if (!title.trim()) {
      toast.error("Judul tonggak sejarah wajib diisi.");
      return;
    }
    if (!desc.trim()) {
      toast.error("Ringkasan peristiwa wajib diisi.");
      return;
    }

    const payload: HistoryEvent = {
      id: event?.id || `hist-${Date.now()}`,
      year: year.trim(),
      title: title.trim(),
      desc: desc.trim(),
      fullNarrative: fullNarrative.trim() || undefined,
      image: image.trim() || FOOTAGE_PRESETS[0].value,
      location: location.trim() || undefined,
      keyFigure: keyFigure.trim() || undefined,
      order: Number(order) || 1,
      status,
      ...(canSelectCabang ? { cabangUuid } : {}),
      createdAt: event?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setIsSubmitting(true);
    try {
      await onSave(payload);
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const footerActions = (
    <div className="flex items-center justify-end gap-2">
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
        form={HISTORY_FORM_ID}
        disabled={isSubmitting || isUploading}
        aria-busy={isSubmitting}
        className={drawerPrimaryButtonClass}
      >
        {isSubmitting && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        <span>
          {isSubmitting
            ? "Menyimpan..."
            : isEditing
              ? "Simpan Perubahan"
              : "Simpan Sejarah"}
        </span>
      </Button>
    </div>
  );

  return (
    <DashboardDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={isEditing ? "Edit Tonggak Sejarah" : "Tambah Sejarah Baru"}
      description="Peristiwa sejarah akan tampil pada linimasa interaktif beranda publik PIKI."
      footer={footerActions}
    >
      <form
        id={HISTORY_FORM_ID}
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        {/* 1. Informasi Utama */}
        <section className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Informasi Utama
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label
                htmlFor="hist-year"
                className="text-[13px] font-medium text-foreground"
              >
                Tahun <span className="text-destructive">*</span>
              </Label>
              <Input
                id="hist-year"
                placeholder="Contoh: 1963"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                maxLength={9}
                className={cn(dashboardInputClass, "font-mono tabular-nums")}
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="hist-order"
                className="text-[13px] font-medium text-foreground"
              >
                Urutan Tampil
              </Label>
              <Input
                id="hist-order"
                type="number"
                min={1}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className={cn(dashboardInputClass, "font-mono tabular-nums")}
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="hist-status"
                className="text-[13px] font-medium text-foreground"
              >
                Status Publikasi
              </Label>
              <Select
                value={status}
                onValueChange={(val) => {
                  if (val) setStatus(val as HistoryStatus);
                }}
              >
                <SelectTrigger
                  id="hist-status"
                  className={cn(dashboardSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="Pilih status" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem
                    value="DRAFT"
                    disabled={event?.status === "ARCHIVED"}
                  >
                    Draf
                  </SelectItem>
                  <SelectItem value="PUBLISHED">Tayang</SelectItem>
                  {isEditing && <SelectItem value="ARCHIVED">Arsip</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="hist-title"
              className="text-[13px] font-medium text-foreground"
            >
              Judul Peristiwa <span className="text-destructive">*</span>
            </Label>
            <Input
              id="hist-title"
              placeholder="Contoh: Lahirnya PIKI di Jakarta"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={dashboardInputClass}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="hist-desc"
                className="text-[13px] font-medium text-foreground"
              >
                Ringkasan Kartu Linimasa{" "}
                <span className="text-destructive">*</span>
              </Label>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {desc.length} karakter
              </span>
            </div>
            <Textarea
              id="hist-desc"
              rows={3}
              placeholder="Deskripsi singkat yang tampil langsung pada kartu linimasa..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
            />
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="hist-narrative"
              className="text-[13px] font-medium text-foreground"
            >
              Narasi Sejarah Mendalam (Opsional)
            </Label>
            <Textarea
              id="hist-narrative"
              rows={4}
              placeholder="Teks uraian detail peristiwa untuk arsip sejarah organisasi..."
              value={fullNarrative}
              onChange={(e) => setFullNarrative(e.target.value)}
              className="rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
            />
          </div>
        </section>

        {/* 2. Foto Dokumentasi */}
        <section className="space-y-3 border-t border-border/50 pt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Foto Dokumentasi
          </h3>

          <div className="space-y-3 rounded-2xl bg-dashboard-surface/75 p-4 dark:bg-muted/35">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted">
              {image ? (
                <Image
                  src={image}
                  alt="Pratinjau foto dokumentasi sejarah"
                  fill
                  sizes="640px"
                  unoptimized={
                    image.startsWith("data:") || image.startsWith("blob:")
                  }
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 text-muted-foreground/60">
                  <ImageIcon className="h-8 w-8 opacity-40" aria-hidden="true" />
                  <span className="text-xs">Belum ada foto</span>
                </div>
              )}

              {isUploading && (
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/75 text-xs font-medium text-foreground backdrop-blur-xs">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span>Memproses foto...</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {FOOTAGE_PRESETS.map((preset) => {
                  const isActive = image === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setImage(preset.value)}
                      className={cn(
                        "min-h-9 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-card text-foreground/70 hover:text-foreground",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-9 cursor-pointer gap-1.5 rounded-lg bg-card px-3 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unggah</span>
                </Button>

                {image && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isUploading}
                    onClick={() => setImage("")}
                    aria-label="Hapus gambar"
                    title="Hapus gambar"
                    className="min-h-9 min-w-9 cursor-pointer rounded-lg bg-card text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="footage-url"
                className="text-xs font-medium text-muted-foreground"
              >
                Tautan Gambar Eksternal (opsional)
              </Label>
              <Input
                id="footage-url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://... atau tempel URL gambar"
                disabled={isUploading}
                className="h-9 rounded-xl border-transparent bg-card px-3 text-xs focus-visible:border-primary/40 focus-visible:ring-0"
              />
            </div>
          </div>
        </section>

        {/* 3. Metadata & Wilayah */}
        <section className="space-y-4 border-t border-border/50 pt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Metadata &amp; Wilayah
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label
                htmlFor="hist-loc"
                className="text-[13px] font-medium text-foreground"
              >
                Lokasi Peristiwa
              </Label>
              <Input
                id="hist-loc"
                placeholder="Gedung Perintis Kemerdekaan, Jakarta"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={dashboardInputClass}
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="hist-fig"
                className="text-[13px] font-medium text-foreground"
              >
                Tokoh / Fungsionaris
              </Label>
              <Input
                id="hist-fig"
                placeholder="Presidium DPP PIKI 1963"
                value={keyFigure}
                onChange={(e) => setKeyFigure(e.target.value)}
                className={dashboardInputClass}
              />
            </div>
          </div>

          {canSelectCabang && (
            <div className="space-y-2">
              <Label
                htmlFor="hist-cabang"
                className="text-[13px] font-medium text-foreground"
              >
                Wilayah / Cabang Pemilik
              </Label>
              <SearchableSelect
                id="hist-cabang"
                value={cabangUuid ?? "__PUSAT__"}
                onValueChange={(val) =>
                  setCabangUuid(val === "__PUSAT__" ? null : val)
                }
                options={cabangSelectOptions}
                placeholder="Pilih wilayah pemilik..."
                searchPlaceholder="Cari wilayah / cabang..."
                emptyMessage="Wilayah tidak ditemukan."
                triggerClassName={dashboardSelectTriggerClass}
              />
            </div>
          )}
        </section>
      </form>
    </DashboardDetailSheet>
  );
}

export function HistoryEditorDialog(props: HistoryEditorDialogProps) {
  const session = useSheetSession(props.open);

  return (
    <HistoryEditorSheet
      key={`${session}-${props.event?.id || "new-event"}`}
      {...props}
    />
  );
}
