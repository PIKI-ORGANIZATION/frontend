"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImageIcon, ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  dashboardGhostButtonClass,
  dashboardInputClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { getSafeImageSrc } from "@/features/galeri/types";
import { extractCmsErrorMessage, uploadCmsMedia } from "@/lib/cms";
import { cn } from "@/lib/utils";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

interface CmsThumbnailFieldProps {
  value: string;
  onChange: (url: string) => void;
  labelAlt?: string;
  helperText?: string;
  disabled?: boolean;
}

/**
 * Komponen reusable unggah & URL sampul gambar CMS (`POST /upload`).
 * Dapat dipakai lintas modul (Program Kerja, Agenda, Bidang Profesi, dll.).
 */
export function CmsThumbnailField({
  value,
  onChange,
  labelAlt = "Pratinjau gambar sampul",
  helperText = "Disarankan rasio lanskap 16:10 atau 16:9 (JPEG, PNG, WebP), maksimal 5 MB.",
  disabled = false,
}: CmsThumbnailFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [prevValue, setPrevValue] = useState(value);
  const [draft, setDraft] = useState(value);
  const [uploading, setUploading] = useState(false);

  if (value !== prevValue) {
    setPrevValue(value);
    setDraft(value);
  }

  const isDisabled = disabled || uploading;
  const previewSrc = value ? getSafeImageSrc(value, "") : "";

  const commitDraftUrl = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      onChange("");
      return;
    }
    if (!/^(https?:\/\/|\/)/i.test(trimmed)) {
      toast.error("URL gambar harus diawali http://, https://, atau /");
      setDraft(value);
      return;
    }
    onChange(trimmed);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Format gambar harus JPEG, PNG, atau WebP.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Ukuran gambar maksimal 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const result = await uploadCmsMedia(file);
      onChange(result.url);
      setDraft(result.url);
      toast.success("Gambar sampul berhasil diunggah");
    } catch (error) {
      toast.error(extractCmsErrorMessage(error, "Gagal mengunggah gambar"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-black/[0.04] bg-dashboard-surface dark:border-border/60 dark:bg-muted/50">
        {previewSrc ? (
          <Image
            src={previewSrc}
            alt={labelAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 360px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground/60">
            <ImageIcon className="size-7" aria-hidden="true" />
            <span className="text-xs">Belum ada gambar sampul</span>
          </div>
        )}

        {uploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5">
        <Input
          value={draft}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (draft.trim() !== value) commitDraftUrl();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitDraftUrl();
            }
          }}
          placeholder="https://... atau unggah gambar"
          disabled={isDisabled}
          className={dashboardInputClass}
        />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isDisabled}
            onClick={() => fileInputRef.current?.click()}
            className={cn(dashboardGhostButtonClass, "h-9 px-3.5 text-[13px]")}
          >
            <ImagePlus className="mr-1.5 size-4" aria-hidden="true" />
            <span>Unggah Gambar</span>
          </Button>

          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDisabled}
              onClick={() => {
                onChange("");
                setDraft("");
              }}
              className="h-9 cursor-pointer rounded-full px-3.5 text-[13px] text-destructive hover:bg-destructive/10"
            >
              Hapus Sampul
            </Button>
          ) : null}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {helperText}
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => void handleFileChange(event.target.files?.[0])}
        />
      </div>
    </div>
  );
}
