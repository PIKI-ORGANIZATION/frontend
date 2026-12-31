"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  FileUploadCard,
  type UploadedFile,
} from "@/components/ui/file-upload-card";
import { FormAlert } from "@/components/ui/form-alert";
import { cn } from "@/lib/utils";
import { useRegistrasiStore } from "@/store/useRegistrasiStore";

interface Props {
  onPrev: () => void;
  onSuccess: () => void;
}

const AGREEMENTS = [
  {
    key: "agreed1" as const,
    title: "Kebenaran Data",
    description:
      "Seluruh data yang saya isikan benar dan dapat dipertanggungjawabkan.",
  },
  {
    key: "agreed2" as const,
    title: "Pengelolaan Data (UU PDP)",
    description:
      "Saya menyetujui pengelolaan data pribadi oleh PIKI sesuai Undang-Undang Pelindungan Data Pribadi.",
  },
  {
    key: "agreed3" as const,
    title: "Kerahasiaan Data",
    description:
      "Saya menyetujui ketentuan kerahasiaan data yang berlaku di lingkungan organisasi.",
  },
];

function uploadFileWithProgress(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      let body: { url?: string; error?: string; message?: string } = {};
      try {
        body = JSON.parse(xhr.responseText || "{}");
      } catch {
        // biarkan fallback error default
      }

      if (xhr.status >= 200 && xhr.status < 300 && body.url) {
        onProgress(100);
        resolve({ url: body.url });
      } else {
        reject(
          new Error(
            body.error ||
              body.message ||
              "Gagal mengunggah dokumen KTP. Silakan coba lagi.",
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Koneksi terputus saat mengunggah dokumen KTP. Periksa jaringan Anda lalu coba kembali.",
        ),
      );
    };

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}

export function Step4Pembayaran({ onPrev, onSuccess }: Props) {
  const { data, updateData } = useRegistrasiStore();
  const prefersReducedMotion = useReducedMotion();

  const [ktpFile, setKtpFile] = useState<File | null>(data.ktpFile || null);
  const [ktpPreview, setKtpPreview] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<UploadedFile["status"]>("ready");
  const [uploadProgress, setUploadProgress] = useState<number>(0);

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

  const uploadCardRef = useRef<HTMLDivElement>(null);
  const agreementRef = useRef<HTMLFieldSetElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);

  // Baca pratinjau gambar KTP secara asinkron tanpa bocor ObjectURL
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

  const uploadedFiles = useMemo<UploadedFile[]>(() => {
    if (!ktpFile) return [];
    return [
      {
        id: `${ktpFile.name}-${ktpFile.size}-${ktpFile.lastModified}`,
        file: ktpFile,
        progress: uploadProgress,
        status: uploadStatus,
        previewUrl: ktpFile.type.startsWith("image/") ? ktpPreview : null,
      },
    ];
  }, [ktpFile, ktpPreview, uploadProgress, uploadStatus]);

  const handleFilesChange = (incomingFiles: File[]) => {
    const selectedFile = incomingFiles[0];
    if (!selectedFile) return;

    setSubmitError(null);

    if (selectedFile.size > 5 * 1024 * 1024) {
      setKtpError("Ukuran berkas terlalu besar. Maksimal ukuran berkas adalah 5 MB.");
      return;
    }

    if (
      !selectedFile.type.startsWith("image/") &&
      selectedFile.type !== "application/pdf"
    ) {
      setKtpError(
        "Format berkas tidak didukung. Gunakan foto JPG, PNG, WebP, atau PDF.",
      );
      return;
    }

    setKtpError(null);
    if (!selectedFile.type.startsWith("image/")) {
      setKtpPreview(null);
    }
    setUploadStatus("ready");
    setUploadProgress(0);
    setKtpFile(selectedFile);
    updateData({ ktpFile: selectedFile });
  };

  const handleFileRemove = () => {
    setKtpFile(null);
    setKtpPreview(null);
    setUploadStatus("ready");
    setUploadProgress(0);
    updateData({ ktpFile: null });
  };

  const allAgreed =
    agreements.agreed1 && agreements.agreed2 && agreements.agreed3;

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

  const toggleAllAgreements = () => {
    const nextValue = !allAgreed;
    setAgreements({
      agreed1: nextValue,
      agreed2: nextValue,
      agreed3: nextValue,
    });
    if (nextValue) setAgreementError(null);
    updateData({
      setujuKebenaranData: nextValue,
      setujuPengelolaanData: nextValue,
      setujuKerahasiaanData: nextValue,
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
      focusTarget = uploadCardRef.current;
    } else {
      setKtpError(null);
    }

    if (!allAgreed) {
      setAgreementError(
        "Harap centang seluruh pernyataan persetujuan di atas untuk melanjutkan.",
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
    setUploadStatus("uploading");
    setUploadProgress(5);

    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

      // 1. Upload KTP dengan progress nyata
      const ktpUploadData = await uploadFileWithProgress(
        `${baseUrl}/upload/bukti-transfer`,
        ktpFile as File,
        (percent) => setUploadProgress(percent),
      );
      setUploadStatus("completed");

      // 2. Submit Registrasi
      setSubmitStage("Menyimpan data pendaftaran...");
      const effectiveTingkat = data.tingkatKeanggotaan || "DPC";
      const payload = {
        nik: data.nik,
        namaLengkap: data.namaLengkap,
        tanggalLahir: data.tanggalLahir || new Date().toISOString(),
        noWa: data.noWa,
        email: data.email,
        confirmEmail: data.confirmEmail || data.email,
        alamatKtp: data.alamatKtp || data.alamatDomisili,
        alamatDomisili: data.alamatDomisili,
        kotaDomisili:
          data.kotaDomisili ||
          data.kabupatenKotaKtp ||
          data.alamatKtpDetail?.namaKabupaten ||
          data.dpc,
        kodeProvinsiKtp:
          data.kodeProvinsiKtp || data.alamatKtpDetail?.kodeProvinsi || undefined,
        provinsiKtp:
          data.provinsiKtp || data.alamatKtpDetail?.namaProvinsi || undefined,
        kodeKabupatenKtp:
          data.kodeKabupatenKtp ||
          data.alamatKtpDetail?.kodeKabupaten ||
          undefined,
        kabupatenKotaKtp:
          data.kabupatenKotaKtp ||
          data.alamatKtpDetail?.namaKabupaten ||
          undefined,
        tingkatPendidikan: data.tingkatPendidikan,
        pekerjaan: data.pekerjaan,
        pekerjaanUuid: data.pekerjaanUuid,
        minatBidang: data.minatBidang,
        motivasiBergabung: data.motivasiBergabung,
        jenisPengajuan: data.jenisPengajuan || "ANGGOTA",
        tingkatKeanggotaan: effectiveTingkat,
        dpd: effectiveTingkat === "DPP" ? undefined : data.dpp,
        dpc: effectiveTingkat === "DPC" ? data.dpc : undefined,
        kode_provinsi:
          effectiveTingkat === "DPP" ? undefined : data.kode_provinsi,
        kode_kabupaten:
          effectiveTingkat === "DPC" ? data.kode_kabupaten : undefined,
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
      setUploadStatus("error");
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
      className="space-y-7"
    >
      {submitError ? (
        <FormAlert
          ref={errorAlertRef}
          variant="error"
          title="Pendaftaran gagal dikirim"
          message={submitError}
          onDismiss={() => setSubmitError(null)}
        />
      ) : null}

      {/* 1. Unggah Dokumen KTP (FileUploadCard) */}
      <div className="space-y-2">
        <FileUploadCard
          ref={uploadCardRef}
          inputId="register-ktp-input"
          files={uploadedFiles}
          onFilesChange={handleFilesChange}
          onFileRemove={handleFileRemove}
          title="Unggah Dokumen KTP *"
          subtitle="Pastikan foto atau hasil pindai KTP terbaca jelas."
          dropLabel="Pilih foto KTP atau tarik dan lepas di sini"
          hint="Format JPG, PNG, WebP, atau PDF, maksimal 5 MB."
          browseLabel={ktpFile ? "Ganti Berkas" : "Pilih Berkas"}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          multiple={false}
          disabled={isSubmitting}
          invalid={Boolean(ktpError)}
          describedBy={ktpError ? "register-ktp-error" : undefined}
        />

        {ktpError ? (
          <p
            id="register-ktp-error"
            role="alert"
            className="flex items-start gap-1.5 text-xs font-medium leading-snug text-destructive sm:text-[13px]"
          >
            <AlertCircle
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>{ktpError}</span>
          </p>
        ) : null}
      </div>

      {/* 2. Persetujuan Pendaftaran (Clean, tanpa nested boxes) */}
      <fieldset
        ref={agreementRef}
        tabIndex={-1}
        className="space-y-4 outline-none"
      >
        <div className="flex items-center justify-between gap-3">
          <legend className="text-sm font-medium text-foreground">
            Persetujuan Pendaftaran <span className="text-destructive">*</span>
          </legend>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={toggleAllAgreements}
            className="cursor-pointer rounded-md px-1.5 py-1 text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 dark:text-blue-400"
          >
            {allAgreed ? "Batal semua" : "Setujui semua"}
          </button>
        </div>

        <div className="divide-y divide-border/50 border-y border-border/50">
          {AGREEMENTS.map((item) => {
            const checked = agreements[item.key];
            const isMissing = Boolean(agreementError) && !checked;
            return (
              <label
                key={item.key}
                className={cn(
                  "flex min-h-12 cursor-pointer items-start gap-3.5 py-3.5 transition-colors select-none",
                  isSubmitting && "cursor-not-allowed opacity-60",
                )}
              >
                <span className="relative mt-0.5 inline-flex shrink-0 items-center justify-center">
                  <input
                    type="checkbox"
                    disabled={isSubmitting}
                    checked={checked}
                    onChange={() => toggleAgreement(item.key)}
                    className={cn(
                      "peer size-[18px] cursor-pointer appearance-none rounded-[5px] border bg-transparent transition-colors checked:border-primary checked:bg-primary hover:border-foreground/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:checked:border-blue-500 dark:checked:bg-blue-500",
                      isMissing
                        ? "border-destructive"
                        : "border-foreground/35",
                    )}
                  />
                  <svg
                    viewBox="0 0 14 14"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute size-3 scale-0 text-primary-foreground opacity-0 transition-[transform,opacity] duration-150 motion-reduce:transition-none peer-checked:scale-100 peer-checked:opacity-100 dark:text-white"
                  >
                    <path
                      d="M11.6666 3.5L5.24992 9.91667L2.33325 7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 space-y-0.5 leading-snug">
                  <span className="block text-sm font-medium text-foreground">
                    {item.title}
                  </span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {agreementError ? (
          <p
            role="alert"
            className="flex items-start gap-1.5 text-xs font-medium leading-snug text-destructive sm:text-[13px]"
          >
            <AlertCircle
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>{agreementError}</span>
          </p>
        ) : null}
      </fieldset>

      {/* 3. Tombol Aksi */}
      <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={onPrev}
          disabled={isSubmitting}
          className="min-h-11 w-full cursor-pointer gap-2 rounded-lg sm:w-auto"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Kembali
        </Button>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="min-h-11 w-full cursor-pointer gap-2 rounded-lg px-8 sm:w-auto"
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
