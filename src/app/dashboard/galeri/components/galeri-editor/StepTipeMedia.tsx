"use client";

import React, { useRef } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Camera,
  Check,
  Clock,
  FileVideo,
  Film,
  Link2,
  Loader2,
  Upload,
} from "lucide-react";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { CenteredLoadingOverlay } from "@/components/ui/centered-loading-overlay";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import {
  StatusDotPill,
  drawerGhostButtonClass,
} from "@/components/dashboard/ui/dashboard-sheet";
import {
  SingleMediaType,
  SumberVideo,
  getSafeImageSrc,
} from "@/features/galeri/types";
import { cn } from "@/lib/utils";
import type {
  GaleriFormErrors,
  GaleriFormState,
  UploadedVideoInfo,
} from "./types";

interface StepTipeMediaProps {
  state: GaleriFormState;
  errors: GaleriFormErrors;
  youtubeId: string | null;
  instagramInfo: {
    cleanUrl: string;
    postType: "p" | "reel";
    code: string;
    embedUrl: string;
  } | null;
  isUploading: boolean;
  uploadMessage: string | null;
  isPreviewing: boolean;
  uploadedVideoInfo: UploadedVideoInfo | null;
  onTypeChange: (type: SingleMediaType) => void;
  onSumberVideoChange: (source: SumberVideo) => void;
  onFieldChange: <K extends keyof GaleriFormState>(
    key: K,
    val: GaleriFormState[K],
  ) => void;
  onInstagramPaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
  onPhotoFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onVideoFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onThumbFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const MEDIA_TYPE_CARDS = [
  {
    value: "PHOTO" as const,
    label: "Foto",
    icon: Camera,
    color: "text-primary dark:text-blue-400",
  },
  {
    value: "VIDEO" as const,
    label: "Video",
    icon: Film,
    color: "text-rose-600 dark:text-rose-400",
  },
  {
    value: "INSTAGRAM" as const,
    label: "Instagram",
    icon: FaInstagram,
    color: "text-pink-600 dark:text-pink-400",
  },
];

/** Langkah 1: Pemilihan tipe media (Foto / Video / Instagram), upload/URL, & pratinjau. */
export function StepTipeMedia({
  state,
  errors,
  youtubeId,
  instagramInfo,
  isUploading,
  uploadMessage,
  isPreviewing,
  uploadedVideoInfo,
  onTypeChange,
  onSumberVideoChange,
  onFieldChange,
  onInstagramPaste,
  onPhotoFileChange,
  onVideoFileChange,
  onThumbFileChange,
}: StepTipeMediaProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2.5">
        <legend className="text-[13px] font-medium text-foreground">
          Format Media
        </legend>
        <div
          role="radiogroup"
          aria-label="Format Media Dokumentasi"
          className="grid grid-cols-3 gap-2.5"
        >
          {MEDIA_TYPE_CARDS.map((t) => {
            const isSelected = state.type === t.value;
            const Icon = t.icon;
            return (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onTypeChange(t.value)}
                className={cn(
                  "flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected
                    ? "border-primary/45 bg-primary/[0.08] text-foreground dark:border-blue-400/40 dark:bg-blue-500/15"
                    : "border-transparent bg-dashboard-surface text-foreground/70 hover:bg-muted hover:text-foreground dark:border-transparent dark:bg-dashboard-surface",
                )}
              >
                <Icon
                  className={cn("size-5", isSelected ? t.color : "")}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "text-[13px] font-medium",
                    isSelected && "font-semibold text-foreground",
                  )}
                >
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-4 rounded-2xl bg-dashboard-surface/65 p-4 dark:bg-muted/30 sm:p-5">
        {/* === A. FOTO === */}
        {state.type === "PHOTO" && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label
                htmlFor="galeri-media-url"
                className="text-[13px] font-medium"
              >
                URL Foto <span className="text-destructive">*</span>
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Input
                    id="galeri-media-url"
                    placeholder="https://... atau tempel URL foto"
                    value={state.url}
                    onChange={(e) => {
                      onFieldChange("url", e.target.value);
                      if (!state.thumbnailUrl) {
                        onFieldChange("thumbnailUrl", e.target.value);
                      }
                    }}
                    aria-invalid={Boolean(errors.url)}
                    className={cn(
                      dashboardInputClass,
                      "bg-card pr-9 dark:bg-card",
                    )}
                  />
                  <Camera
                    className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPhotoFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isUploading}
                  onClick={() => photoInputRef.current?.click()}
                  className={cn(
                    drawerGhostButtonClass,
                    "shrink-0 bg-card hover:bg-muted dark:bg-card dark:hover:bg-muted",
                  )}
                >
                  {isUploading ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload className="size-4" aria-hidden="true" />
                  )}
                  <span>Unggah Foto</span>
                </Button>
              </div>
              <p className="text-xs text-foreground/65">
                Format didukung: JPEG, PNG, WebP (maksimal 5 MB).
              </p>
              {errors.url && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.url}
                </p>
              )}
            </div>

            {(state.url.trim() || state.thumbnailUrl.trim()) && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Pratinjau Foto
                </p>
                <div className="relative aspect-16/9 max-h-52 w-full overflow-hidden rounded-xl bg-muted">
                  <Image
                    src={getSafeImageSrc(
                      state.thumbnailUrl.trim() || state.url.trim(),
                    )}
                    alt="Pratinjau Foto"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* === B. VIDEO === */}
        {state.type === "VIDEO" && (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1 rounded-xl bg-card p-1 dark:bg-card">
              <button
                type="button"
                onClick={() => onSumberVideoChange("YOUTUBE")}
                className={cn(
                  "flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  state.sumberVideo === "YOUTUBE"
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/70 hover:text-foreground",
                )}
              >
                <FaYoutube className="size-3.5" aria-hidden="true" />
                <span>Tautan YouTube</span>
              </button>
              <button
                type="button"
                onClick={() => onSumberVideoChange("UPLOAD")}
                className={cn(
                  "flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  state.sumberVideo === "UPLOAD"
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/70 hover:text-foreground",
                )}
              >
                <Upload className="size-3.5" aria-hidden="true" />
                <span>Unggah Video (Maks 50 MB)</span>
              </button>
            </div>

            {state.sumberVideo === "YOUTUBE" ? (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="galeri-media-url"
                      className="text-[13px] font-medium"
                    >
                      URL Video YouTube{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    {youtubeId && (
                      <span className="flex items-center gap-1 font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <Check className="size-3" aria-hidden="true" /> ID:{" "}
                        {youtubeId}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      id="galeri-media-url"
                      placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                      value={state.url}
                      onChange={(e) => onFieldChange("url", e.target.value)}
                      aria-invalid={Boolean(errors.url)}
                      className={cn(
                        dashboardInputClass,
                        "bg-card pr-9 dark:bg-card",
                      )}
                    />
                    <Link2
                      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  {errors.url && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.url}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="video-duration"
                      className="text-[13px] font-medium"
                    >
                      Durasi Video (Opsional)
                    </Label>
                    <div className="relative">
                      <Input
                        id="video-duration"
                        placeholder="Contoh: 14:32"
                        value={state.duration}
                        onChange={(e) =>
                          onFieldChange("duration", e.target.value)
                        }
                        className={cn(
                          dashboardInputClass,
                          "bg-card pr-9 dark:bg-card",
                        )}
                      />
                      <Clock
                        className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="galeri-media-thumb"
                      className="text-[13px] font-medium"
                    >
                      URL Sampul Kustom (Opsional)
                    </Label>
                    <Input
                      id="galeri-media-thumb"
                      placeholder="Kosongkan untuk sampul otomatis"
                      value={state.thumbnailUrl}
                      onChange={(e) =>
                        onFieldChange("thumbnailUrl", e.target.value)
                      }
                      className={cn(
                        dashboardInputClass,
                        "bg-card dark:bg-card",
                      )}
                    />
                  </div>
                </div>

                {youtubeId ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                    <CenteredLoadingOverlay
                      isLoading={isPreviewing}
                      message="Memverifikasi video YouTube..."
                    />
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
                      title="Pratinjau YouTube"
                      className="h-full w-full border-0"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  state.url.trim() && (
                    <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                      <AlertCircle className="size-3.5" aria-hidden="true" />{" "}
                      Tautan belum dikenali sebagai URL YouTube yang valid.
                    </p>
                  )
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={onVideoFileChange}
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl bg-card p-6 text-center dark:bg-card">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-blue-500/15 dark:text-blue-400">
                    <FileVideo className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[13.5px] font-semibold text-foreground">
                      Pilih Berkas Video (MP4, WebM, MOV)
                    </p>
                    <p className="mt-0.5 text-xs text-foreground/65">
                      Batas maksimal 50 MB. Disimpan di server internal PIKI.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isUploading}
                    onClick={() => videoInputRef.current?.click()}
                    className={cn(drawerGhostButtonClass, "mt-1")}
                  >
                    {isUploading ? (
                      <>
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>{uploadMessage || "Mengunggah..."}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="size-4" aria-hidden="true" />
                        <span>Pilih Berkas Video</span>
                      </>
                    )}
                  </Button>
                </div>

                {errors.url && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.url}
                  </p>
                )}

                {state.url && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-card p-3.5 text-xs dark:bg-card">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileVideo
                        className="size-4 shrink-0 text-primary dark:text-blue-400"
                        aria-hidden="true"
                      />
                      <div className="truncate">
                        <span className="block truncate font-medium text-foreground">
                          {uploadedVideoInfo?.originalName ||
                            state.url.split("/").pop()}
                        </span>
                        {uploadedVideoInfo?.size && (
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {(uploadedVideoInfo.size / (1024 * 1024)).toFixed(1)}{" "}
                            MB
                          </span>
                        )}
                      </div>
                    </div>
                    <StatusDotPill label="Tersimpan" tone="positive" />
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <Label
                    htmlFor="galeri-media-thumb"
                    className="text-[13px] font-medium"
                  >
                    Gambar Sampul Video{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="galeri-media-thumb"
                      placeholder="URL gambar sampul atau unggah file..."
                      value={state.thumbnailUrl}
                      onChange={(e) =>
                        onFieldChange("thumbnailUrl", e.target.value)
                      }
                      aria-invalid={Boolean(errors.thumbnailUrl)}
                      className={cn(
                        dashboardInputClass,
                        "bg-card dark:bg-card",
                      )}
                    />
                    <input
                      ref={thumbInputRef}
                      type="file"
                      accept="image/*"
                      onChange={onThumbFileChange}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={isUploading}
                      onClick={() => thumbInputRef.current?.click()}
                      className={cn(
                        drawerGhostButtonClass,
                        "shrink-0 bg-card hover:bg-muted dark:bg-card dark:hover:bg-muted",
                      )}
                    >
                      <Camera className="size-4" aria-hidden="true" />
                      <span>Unggah Sampul</span>
                    </Button>
                  </div>
                  {errors.thumbnailUrl && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.thumbnailUrl}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* === C. INSTAGRAM === */}
        {state.type === "INSTAGRAM" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="galeri-media-url"
                  className="text-[13px] font-medium"
                >
                  URL Postingan / Reel Instagram{" "}
                  <span className="text-destructive">*</span>
                </Label>
                {instagramInfo && (
                  <span className="flex items-center gap-1 font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <Check className="size-3" aria-hidden="true" />{" "}
                    {instagramInfo.postType === "reel" ? "Reels" : "Post"} (
                    {instagramInfo.code})
                  </span>
                )}
              </div>
              <div className="relative">
                <Input
                  id="galeri-media-url"
                  placeholder="https://www.instagram.com/p/... atau /reel/..."
                  value={state.url}
                  onChange={(e) => onFieldChange("url", e.target.value)}
                  onPaste={onInstagramPaste}
                  aria-invalid={Boolean(errors.url)}
                  className={cn(
                    dashboardInputClass,
                    "bg-card pr-9 dark:bg-card",
                  )}
                />
                <FaInstagram
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              {errors.url && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.url}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="galeri-media-thumb"
                className="text-[13px] font-medium"
              >
                Gambar Sampul / Thumbnail{" "}
                <span className="text-destructive">*</span>
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="galeri-media-thumb"
                  placeholder="URL sampul postingan Instagram..."
                  value={state.thumbnailUrl}
                  onChange={(e) =>
                    onFieldChange("thumbnailUrl", e.target.value)
                  }
                  aria-invalid={Boolean(errors.thumbnailUrl)}
                  className={cn(dashboardInputClass, "bg-card dark:bg-card")}
                />
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onThumbFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isUploading}
                  onClick={() => thumbInputRef.current?.click()}
                  className={cn(
                    drawerGhostButtonClass,
                    "shrink-0 bg-card hover:bg-muted dark:bg-card dark:hover:bg-muted",
                  )}
                >
                  {isUploading ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload className="size-4" aria-hidden="true" />
                  )}
                  <span>Unggah Sampul</span>
                </Button>
              </div>
              {errors.thumbnailUrl && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.thumbnailUrl}
                </p>
              )}
            </div>

            {instagramInfo && (
              <div className="relative mx-auto aspect-4/5 max-h-[340px] w-full max-w-xs overflow-hidden rounded-xl bg-card">
                <CenteredLoadingOverlay
                  isLoading={isPreviewing}
                  message="Memverifikasi tautan Instagram..."
                />
                <iframe
                  src={instagramInfo.embedUrl}
                  title="Pratinjau Instagram"
                  className="h-full w-full border-0"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
