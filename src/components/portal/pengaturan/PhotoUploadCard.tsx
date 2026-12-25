"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { dashboardPrimaryButtonClass } from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { useUpdateProfile } from "@/hooks/api/useProfile";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface PhotoUploadCardProps {
  currentImageUrl?: string | null;
  namaLengkap?: string;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_BYTES = 2 * 1024 * 1024;

function resolveProfileImageUrl(url: string): string {
  if (url.startsWith("http") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "";
  return `${baseUrl}${url}`;
}

export function PhotoUploadCard({
  currentImageUrl,
  namaLengkap,
}: PhotoUploadCardProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mutateAsync: updateProfile } = useUpdateProfile();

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
      const msg = "Format file belum didukung. Gunakan gambar JPG, PNG, atau WebP.";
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

      const data = await apiFetch<{ url?: string; error?: string; message?: string }>(
        "/upload",
        {
          method: "POST",
          body: formData,
        },
      );

      if (!data?.url) {
        throw new Error(data?.error || data?.message || "Gagal mengunggah foto.");
      }

      const fileUrl = data.url;
      await updateProfile({ profileImg: fileUrl });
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
      className="flex w-full flex-col items-center rounded-2xl border border-black/[0.04] bg-card p-6 text-center dark:border-transparent"
    >
      <div className="relative mb-5">
        <button
          type="button"
          onClick={handleOpenPicker}
          disabled={isUploading}
          aria-label="Ubah foto profil"
          className="group relative flex size-36 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-dashboard-surface outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait sm:size-40"
        >
          {currentImageUrl ? (
            <Image
              src={resolveProfileImageUrl(currentImageUrl)}
              alt={`Foto profil ${namaLengkap || "pengguna"}`}
              fill
              unoptimized
              className="object-cover"
              sizes="160px"
            />
          ) : (
            <span className="text-4xl font-semibold tracking-tight text-primary">
              {initials || "U"}
            </span>
          )}

          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/55 text-white transition-opacity duration-200",
              isUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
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
      </div>

      <h2 className="text-base font-semibold tracking-tight text-foreground">
        Foto Profil
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Gunakan foto formal rasio <span className="font-mono tabular-nums">1:1</span>.
        Format JPG, PNG, atau WebP (maks. <span className="font-mono tabular-nums">2 MB</span>).
      </p>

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

      <Button
        type="button"
        onClick={handleOpenPicker}
        disabled={isUploading}
        className={cn(dashboardPrimaryButtonClass, "mt-5 w-full justify-center")}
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
    </article>
  );
}
