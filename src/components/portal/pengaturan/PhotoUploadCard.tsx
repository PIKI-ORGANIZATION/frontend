"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { getProfileCompletionInfo } from "@/components/portal/profile-completion";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { ProfileResponse, useUpdateProfile } from "@/hooks/api/useProfile";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface PhotoUploadCardProps {
  profile: ProfileResponse;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_BYTES = 2 * 1024 * 1024;

function resolveProfileImageUrl(url: string): string {
  if (
    url.startsWith("http") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "";
  return `${baseUrl}${url}`;
}

export function PhotoUploadCard({ profile }: PhotoUploadCardProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mutateAsync: updateProfile } = useUpdateProfile();

  const namaLengkap = profile.namaLengkap || profile.username;
  const currentImageUrl = profile.profileImg;
  const isActive =
    profile.statusAkun === "ACTIVE" ||
    profile.statusAkun === "VERIFIED" ||
    Boolean(profile.noKta);
  const cabangLabel =
    profile.cabang?.namaCabang ||
    profile.dpc ||
    profile.dpd ||
    "Belum ditetapkan";
  const completion = getProfileCompletionInfo(profile);

  const handleOpenPicker = () => {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      const msg =
        "Format file belum didukung. Gunakan gambar JPG, PNG, atau WebP.";
      setUploadError(msg);
      toast.error(msg);
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      const msg = "Ukuran foto melebihi batas maksimal 2 MB.";
      setUploadError(msg);
      toast.error(msg);
      e.target.value = "";
      return;
    }

    try {
      setIsUploading(true);

      const formData = new FormData();
      formData.append("file", file);

      const data = await apiFetch<{
        url?: string;
        error?: string;
        message?: string;
      }>("/upload", {
        method: "POST",
        body: formData,
      });

      if (!data?.url) {
        throw new Error(
          data?.error || data?.message || "Gagal mengunggah foto.",
        );
      }

      await updateProfile({ profileImg: data.url });
      toast.success("Foto profil berhasil diperbarui.");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengunggah foto.";
      setUploadError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const initials = (namaLengkap || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <article
      aria-busy={isUploading}
      className="flex w-full flex-col rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:p-6"
    >
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left lg:flex-col lg:items-center lg:gap-4 lg:text-center">
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={handleOpenPicker}
            disabled={isUploading}
            aria-label="Ubah foto profil"
            className="group relative flex size-28 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-dashboard-surface outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait sm:size-32 lg:size-36"
          >
            {currentImageUrl ? (
              <Image
                src={resolveProfileImageUrl(currentImageUrl)}
                alt={`Foto profil ${namaLengkap}`}
                fill
                unoptimized
                className="object-cover"
                sizes="144px"
              />
            ) : (
              <span className="text-3xl font-semibold tracking-tight text-primary dark:text-blue-400">
                {initials || "U"}
              </span>
            )}

            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/55 text-white transition-opacity duration-200",
                isUploading
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              )}
            >
              {isUploading ? (
                <Loader2 className="size-6 animate-spin" />
              ) : (
                <>
                  <Camera className="size-5" />
                  <span className="text-xs font-medium">Ubah Foto</span>
                </>
              )}
            </span>
          </button>

          {/* Badge kamera permanen di touchscreen agar aksi tap langsung terlihat */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0.5 bottom-0.5 flex size-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-xs sm:hidden"
          >
            <Camera className="size-3.5" />
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1 sm:w-auto lg:w-full">
          <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
            {namaLengkap}
          </h2>
          <p className="truncate text-xs text-foreground/65">{profile.email}</p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 sm:justify-start lg:justify-center">
            <StatusDotPill
              label={isActive ? "Aktif" : "Menunggu"}
              tone={isActive ? "positive" : "warning"}
            />
            {profile.noKta ? (
              <span className="rounded-lg bg-dashboard-surface px-2.5 py-1 font-mono text-[11.5px] font-medium tabular-nums text-foreground/80">
                {profile.noKta}
              </span>
            ) : null}
          </div>

          <div className="pt-3">
            <Button
              type="button"
              onClick={handleOpenPicker}
              disabled={isUploading}
              className="min-h-11 sm:min-h-10 w-full cursor-pointer justify-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto lg:w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Mengunggah...</span>
                </>
              ) : (
                <>
                  <Upload className="size-4" aria-hidden="true" />
                  <span>Pilih Foto Baru</span>
                </>
              )}
            </Button>

            <p className="mt-2 text-[11.5px] leading-relaxed text-foreground/65">
              Foto formal rasio{" "}
              <span className="font-mono tabular-nums">1:1</span>, format
              JPG/PNG/WebP maks.{" "}
              <span className="font-mono tabular-nums">2 MB</span>.
            </p>
          </div>
        </div>
      </div>

      {uploadError ? (
        <FormAlert
          variant="error"
          message={uploadError}
          onDismiss={() => setUploadError(null)}
          className="mt-4 w-full text-left"
        />
      ) : null}

      <span role="status" aria-live="polite" className="sr-only">
        {isUploading ? "Sedang mengunggah foto profil..." : ""}
      </span>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Pilih berkas foto profil"
        className="sr-only"
        onChange={handleFileChange}
      />

      {/* Ringkasan Identitas & Kelengkapan Profil */}
      <dl className="mt-5 grid w-full grid-cols-1 gap-3 border-t border-border/45 pt-4 text-left text-xs sm:grid-cols-2 lg:grid-cols-1">
        <div className="flex items-center justify-between gap-3">
          <dt className="shrink-0 text-foreground/65">Wilayah / Cabang</dt>
          <dd className="min-w-0 flex-1 truncate text-right font-medium text-foreground">
            {cabangLabel}
          </dd>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-foreground/65">Kelengkapan Profil</dt>
            <dd className="shrink-0 font-mono font-semibold tabular-nums text-foreground">
              {completion.percent}%
            </dd>
          </div>
          <progress
            aria-label="Persentase kelengkapan profil"
            value={completion.percent}
            max={100}
            className="piki-progress block h-1.5 w-full"
          />
        </div>
      </dl>
    </article>
  );
}
