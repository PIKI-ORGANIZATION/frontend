"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  Upload,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  FileText,
} from "lucide-react";
import { useRegistrasiStore } from "@/store/useRegistrasiStore";
import { toast } from "sonner";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface Props {
  onPrev: () => void;
  onSuccess: () => void;
}

const AGREEMENTS = [
  {
    key: "agreed1" as const,
    title: "Kebenaran Data",
    description:
      "Saya menyatakan bahwa seluruh data yang diberikan adalah benar dan dapat dipertanggungjawabkan.",
  },
  {
    key: "agreed2" as const,
    title: "Pengelolaan Data (UU PDP)",
    description:
      "Saya menyetujui data pribadi saya dikelola oleh organisasi sesuai dengan Undang-Undang Pelindungan Data Pribadi (UU PDP).",
  },
  {
    key: "agreed3" as const,
    title: "Kerahasiaan Data",
    description:
      "Saya menyetujui jaminan kerahasiaan data yang ditetapkan oleh organisasi.",
  },
];

export function Step4Pembayaran({ onPrev, onSuccess }: Props) {
  const { data, updateData } = useRegistrasiStore();
  const prefersReducedMotion = useReducedMotion();

  const [ktpFile, setKtpFile] = useState<File | null>(data.ktpFile || null);
  const [ktpPreview, setKtpPreview] = useState<string | null>(null);
  const [isKtpDragging, setIsKtpDragging] = useState(false);

  const [agreements, setAgreements] = useState({
    agreed1: Boolean(data.setujuKebenaranData),
    agreed2: Boolean(data.setujuPengelolaanData),
    agreed3: Boolean(data.setujuKerahasiaanData),
  });

  const [ktpError, setKtpError] = useState<string | null>(null);
  const [agreementError, setAgreementError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<string>("Mengirim...");

  const ktpFileInputRef = useRef<HTMLInputElement>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);
  const agreementRef = useRef<HTMLFieldSetElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);

  // Baca pratinjau gambar secara asinkron tanpa bocor ObjectURL
  useEffect(() => {
    if (!ktpFile || !ktpFile.type.startsWith("image/")) {
      return;
    }
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => {
      if (!cancelled && typeof reader.result === "string") {
        setKtpPreview(reader.result);
      }
    };
    reader.readAsDataURL(ktpFile);
    return () => {
      cancelled = true;
      reader.abort();
    };
  }, [ktpFile]);

  const activeKtpPreview =
    ktpFile && ktpFile.type.startsWith("image/") ? ktpPreview : null;

  const handleKtpFile = (selectedFile: File) => {
    setSubmitError(null);

    if (selectedFile.size > 5 * 1024 * 1024) {
      setKtpError("Ukuran file terlalu besar. Maksimal ukuran file adalah 5MB.");
      return;
    }

    if (
      !selectedFile.type.startsWith("image/") &&
      selectedFile.type !== "application/pdf"
    ) {
      setKtpError(
        "Format file tidak didukung. Gunakan foto JPG, PNG, WebP, atau PDF.",
      );
      return;
    }

    setKtpError(null);
    setKtpFile(selectedFile);
    updateData({ ktpFile: selectedFile });
  };

  const toggleAgreement = (key: "agreed1" | "agreed2" | "agreed3") => {
    setAgreements((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (next.agreed1 && next.agreed2 && next.agreed3) {
        setAgreementError(null);
      }
      updateData({
        setujuKebenaranData: next.agreed1,
        setujuPengelolaanData: next.agreed2,
        setujuKerahasiaanData: next.agreed3,
      });
      return next;
    });
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    let hasError = false;
    let focusTarget: HTMLElement | null = null;

    if (!ktpFile) {
      setKtpError("Dokumen KTP wajib diunggah sebelum mengirim pendaftaran.");
      hasError = true;
      focusTarget = dropzoneRef.current;
    } else {
      setKtpError(null);
    }

    const allAgreed =
      agreements.agreed1 && agreements.agreed2 && agreements.agreed3;
    if (!allAgreed) {
      setAgreementError(
        "Harap centang ketiga kotak persetujuan pendaftaran di atas untuk melanjutkan.",
      );
      hasError = true;
      if (!focusTarget) focusTarget = agreementRef.current;
    } else {
      setAgreementError(null);
    }

    if (hasError) {
      focusTarget?.focus();
      focusTarget?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setIsSubmitting(true);
    setSubmitStage("Mengunggah dokumen KTP...");

    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

      // 1. Upload KTP
      const ktpFormData = new FormData();
      ktpFormData.append("file", ktpFile as File);
      const ktpRes = await fetch(`${baseUrl}/upload/bukti-transfer`, {
        method: "POST",
        body: ktpFormData,
      });
      const ktpUploadData = await ktpRes.json();
      if (!ktpRes.ok) {
        throw new Error(
          ktpUploadData.error ||
            ktpUploadData.message ||
            "Gagal mengunggah dokumen KTP. Silakan coba lagi.",
        );
      }

      // 2. Submit Registrasi
      setSubmitStage("Menyimpan data pendaftaran...");
      const payload = {
        nik: data.nik,
        namaLengkap: data.namaLengkap,
        tanggalLahir: data.tanggalLahir || new Date().toISOString(),
        noWa: data.noWa,
        email: data.email,
        confirmEmail: data.confirmEmail || data.email,
        alamatKtp: data.alamatKtp || data.alamatDomisili,
        alamatDomisili: data.alamatDomisili,
        kotaDomisili: data.kotaDomisili || data.dpc,
        tingkatPendidikan: data.tingkatPendidikan,
        pekerjaan: data.pekerjaan,
        pekerjaanUuid: data.pekerjaanUuid,
        minatBidang: data.minatBidang,
        motivasiBergabung: data.motivasiBergabung,
        dpd: data.dpp,
        dpc: data.dpc,
        kode_provinsi: data.kode_provinsi,
        kode_kabupaten: data.kode_kabupaten,
        setujuKebenaranData: agreements.agreed1,
        setujuPengelolaanData: agreements.agreed2,
        setujuKerahasiaanData: agreements.agreed3,
        fileKtpUrl: ktpUploadData.url,
      };

      const submitRes = await fetch(`${baseUrl}/registrasi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const submitData = await submitRes.json();
      if (!submitRes.ok) {
        throw new Error(
          submitData.message ||
            submitData.error ||
            "Gagal mengirim data pendaftaran. Periksa kembali isian Anda.",
        );
      }

      toast.success("Pendaftaran berhasil dikirim!");
      onSuccess();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses pendaftaran. Silakan coba kembali.";
      setSubmitError(msg);
      requestAnimationFrame(() => {
        errorAlertRef.current?.focus();
        errorAlertRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.form
      noValidate
      onSubmit={handleSubmit}
      initial={prefersReducedMotion ? false : { opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, x: -12 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 sm:space-y-8"
    >
      {submitError && (
        <FormAlert
          ref={errorAlertRef}
          variant="error"
          title="Pendaftaran gagal dikirim"
          message={submitError}
          onDismiss={() => setSubmitError(null)}
        />
      )}

      {/* 1. Unggah KTP */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="register-ktp-input"
            className="text-sm font-medium text-foreground"
          >
            Unggah Dokumen KTP <span className="text-destructive">*</span>
          </label>
          <span className="text-xs text-muted-foreground">Maks. 5MB</span>
        </div>

        <div
          ref={dropzoneRef}
          role={!ktpFile ? "button" : undefined}
          tabIndex={!ktpFile ? 0 : -1}
          aria-label="Unggah foto atau PDF KTP"
          aria-invalid={Boolean(ktpError)}
          aria-describedby={ktpError ? "register-ktp-error" : undefined}
          className={cn(
            "relative border-2 border-dashed rounded-xl p-5 sm:p-8 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            isKtpDragging
              ? "border-primary bg-primary/5"
              : ktpError
                ? "border-destructive bg-destructive/[0.03]"
                : ktpFile
                  ? "border-emerald-500/50 bg-emerald-500/5"
                  : "border-muted-foreground/25 hover:border-primary/50 cursor-pointer",
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setIsKtpDragging(true);
          }}
          onDragLeave={() => setIsKtpDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsKtpDragging(false);
            if (e.dataTransfer.files?.[0]) {
              handleKtpFile(e.dataTransfer.files[0]);
            }
          }}
          onClick={() => !ktpFile && ktpFileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (!ktpFile && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              ktpFileInputRef.current?.click();
            }
          }}
        >
          <input
            id="register-ktp-input"
            type="file"
            ref={ktpFileInputRef}
            className="hidden"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleKtpFile(e.target.files[0]);
              }
            }}
          />

          {ktpFile ? (
            <div className="space-y-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-sm text-emerald-700 dark:text-emerald-400">
                  Dokumen KTP siap diunggah
                </p>
                <p
                  className="text-xs sm:text-sm text-muted-foreground max-w-[240px] mx-auto truncate"
                  title={ktpFile.name}
                >
                  {ktpFile.name} ({(ktpFile.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              </div>

              {activeKtpPreview ? (
                <div className="mt-3 flex justify-center">
                  <div className="relative w-36 h-48 sm:w-40 sm:h-52 rounded-xl overflow-hidden border bg-muted">
                    <Image
                      src={activeKtpPreview}
                      alt="Pratinjau KTP"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-xs text-muted-foreground">
                  <FileText className="size-4 text-primary" aria-hidden="true" />
                  <span>Dokumen PDF terlampir</span>
                </div>
              )}

              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setKtpFile(null);
                    setKtpPreview(null);
                    updateData({ ktpFile: null });
                    if (ktpFileInputRef.current)
                      ktpFileInputRef.current.value = "";
                  }}
                >
                  Ganti Dokumen
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 py-3 sm:py-5">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-muted rounded-full flex items-center justify-center mx-auto">
                <Upload className="w-6 h-6 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <p className="font-semibold text-sm text-foreground">
                  Klik atau tarik &amp; lepas foto KTP di sini
                </p>
                <p className="text-xs text-muted-foreground max-w-[260px] mx-auto leading-relaxed">
                  Format didukung: JPG, PNG, WebP, atau PDF. Pastikan NIK dan
                  nama terbaca jelas.
                </p>
              </div>
            </div>
          )}
        </div>

        {ktpError && (
          <p
            id="register-ktp-error"
            role="alert"
            className="flex items-start gap-1.5 text-xs sm:text-[13px] font-medium text-destructive leading-snug"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{ktpError}</span>
          </p>
        )}
      </div>

      {/* 2. Persetujuan Syarat & Ketentuan */}
      <fieldset
        ref={agreementRef}
        tabIndex={-1}
        className="space-y-3.5 pt-5 border-t border-border/60 outline-none"
      >
        <legend className="text-sm font-semibold text-foreground">
          Persetujuan Pendaftaran <span className="text-destructive">*</span>
        </legend>

        <div className="space-y-2.5">
          {AGREEMENTS.map((item) => {
            const checked = agreements[item.key];
            const isMissing = Boolean(agreementError) && !checked;
            return (
              <label
                key={item.key}
                className={cn(
                  "flex flex-row items-start gap-3 rounded-lg border p-3.5 sm:p-4 cursor-pointer transition-colors hover:bg-muted/30",
                  isMissing
                    ? "border-destructive/60 bg-destructive/[0.03]"
                    : checked
                      ? "border-primary/40 bg-primary/[0.03]"
                      : "border-border/80",
                )}
              >
                <input
                  type="checkbox"
                  disabled={isSubmitting}
                  className="mt-0.5 size-4 rounded border-input accent-primary cursor-pointer shrink-0"
                  checked={checked}
                  onChange={() => toggleAgreement(item.key)}
                />
                <div className="space-y-1 leading-snug min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {item.title}
                  </span>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        {agreementError && (
          <p
            role="alert"
            className="flex items-start gap-1.5 text-xs sm:text-[13px] font-medium text-destructive leading-snug"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{agreementError}</span>
          </p>
        )}
      </fieldset>

      {/* 3. Tombol Aksi */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-5 border-t border-border/60">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={onPrev}
          disabled={isSubmitting}
          className="w-full sm:w-auto gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Kembali
        </Button>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="w-full sm:w-auto gap-2 px-8 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{submitStage}</span>
            </>
          ) : (
            "Kirim Pendaftaran"
          )}
        </Button>
      </div>
    </motion.form>
  );
}
