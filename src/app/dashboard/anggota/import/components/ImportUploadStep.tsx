"use client";

import React, { useRef, useState } from "react";
import { toast } from "sonner";
import {
  FileSpreadsheet,
  FileText,
  Loader2,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  downloadImportTemplate,
  ImportPreviewData,
  useValidateImportFile,
} from "@/hooks/api/useMemberImport";
import { cn } from "@/lib/utils";

interface ImportUploadStepProps {
  onValidated: (preview: ImportPreviewData) => void;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

export function ImportUploadStep({ onValidated }: ImportUploadStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<
    "xlsx" | "csv" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const validateMutation = useValidateImportFile();

  const handleDownloadTemplate = async (format: "xlsx" | "csv") => {
    try {
      setDownloadingFormat(format);
      await downloadImportTemplate(format);
      toast.success(
        format === "xlsx"
          ? "Template Excel (.xlsx) berhasil diunduh."
          : "Template CSV (.csv) berhasil diunduh.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengunduh template.",
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  const processFile = async (file: File) => {
    setErrorMessage(null);
    const lowerName = file.name.toLowerCase();
    const isValidExt =
      lowerName.endsWith(".xlsx") ||
      lowerName.endsWith(".xls") ||
      lowerName.endsWith(".csv");

    if (!isValidExt) {
      setErrorMessage(
        "Format berkas tidak didukung. Unggah berkas Excel (.xlsx / .xls) atau CSV (.csv).",
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage("Ukuran berkas melebihi batas maksimal 10 MB.");
      return;
    }

    try {
      const preview = await validateMutation.mutateAsync(file);
      toast.success(
        `Validasi selesai: ${preview.summary.valid} valid, ${preview.summary.invalid} perlu perbaikan.`,
      );
      onValidated(preview);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gagal membaca dan memvalidasi berkas.",
      );
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Unduh Template Resmi */}
      <section className="rounded-2xl bg-card p-6 border border-black/[0.04] dark:border-transparent space-y-4">
        <div className="space-y-1">
          <h2 className="text-[15.5px] font-semibold text-foreground">
            1. Unduh Template Resmi
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Kolom template sudah disamakan dengan formulir registrasi anggota.
            Gunakan format Excel agar mendapatkan dropdown referensi Wilayah DPC,
            Pendidikan, Bidang Profesi, dan Pekerjaan secara otomatis.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* Excel Template Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl bg-dashboard-surface/80 p-5 dark:bg-muted/35">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
                    <FileSpreadsheet className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-foreground">
                      Template Excel (.xlsx)
                    </p>
                    <p className="text-xs text-primary font-medium">
                      Direkomendasikan
                    </p>
                  </div>
                </div>
              </div>
              <ul className="space-y-1 pt-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  Dilengkapi dropdown validasi DPC, Pendidikan & Profesi live
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  Memuat sheet Referensi Master & Petunjuk Pengisian
                </li>
              </ul>
            </div>

            <Button
              type="button"
              disabled={downloadingFormat !== null}
              onClick={() => handleDownloadTemplate("xlsx")}
              className="h-10 w-fit gap-2 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              {downloadingFormat === "xlsx" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Unduh Template Excel
            </Button>
          </div>

          {/* CSV Template Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl bg-dashboard-surface/80 p-5 dark:bg-muted/35">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground/[0.06] text-foreground/80 dark:bg-white/[0.08]">
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-foreground">
                    Template CSV (.csv)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Alternatif ringan & lintas sistem
                  </p>
                </div>
              </div>
              <ul className="space-y-1 pt-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
                  Format UTF-8 BOM, mendukung pemisah koma (,) dan titik koma (;)
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
                  Cocok untuk ekspor dari Google Sheets atau database lama
                </li>
              </ul>
            </div>

            <Button
              type="button"
              variant="ghost"
              disabled={downloadingFormat !== null}
              onClick={() => handleDownloadTemplate("csv")}
              className="h-10 w-fit gap-2 rounded-full bg-card px-4 text-[13px] font-medium text-foreground hover:bg-muted border border-black/[0.06] dark:border-white/[0.08] cursor-pointer"
            >
              {downloadingFormat === "csv" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Unduh Template CSV
            </Button>
          </div>
        </div>
      </section>

      {/* 2. Unggah Berkas untuk Validasi Dry-Run */}
      <section className="rounded-2xl bg-card p-6 border border-black/[0.04] dark:border-transparent space-y-4">
        <div className="space-y-1">
          <h2 className="text-[15.5px] font-semibold text-foreground">
            2. Unggah Berkas Data Anggota
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Sistem akan melakukan <strong>validasi pratinjau (dry-run)</strong>{" "}
            terlebih dahulu tanpa menyimpan ke database, sehingga Anda dapat
            memeriksa duplikasi email atau kesalahan wilayah sebelum eksekusi.
          </p>
        </div>

        {errorMessage && (
          <FormAlert
            variant="error"
            title="Berkas gagal diproses"
            message={errorMessage}
          />
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!validateMutation.isPending) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !validateMutation.isPending && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !validateMutation.isPending) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors cursor-pointer",
            isDragging
              ? "border-primary bg-primary/[0.05]"
              : "border-black/[0.1] bg-dashboard-surface/65 hover:bg-dashboard-surface dark:border-white/[0.12] dark:bg-muted/25 dark:hover:bg-muted/40",
            validateMutation.isPending && "pointer-events-none opacity-75",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
            }}
          />

          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-card text-primary shadow-xs dark:bg-muted">
            {validateMutation.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Upload className="h-5 w-5" />
            )}
          </div>

          {validateMutation.isPending ? (
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-foreground">
                Membaca dan memvalidasi berkas…
              </p>
              <p className="text-xs text-muted-foreground">
                Memeriksa format kolom, kecocokan Master Wilayah DPC, dan
                duplikasi email pada database.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-[14px] font-semibold text-foreground">
                Tarik dan lepaskan berkas di sini, atau klik untuk memilih
              </p>
              <p className="text-xs text-muted-foreground">
                Mendukung <span className="font-mono">.xlsx</span>,{" "}
                <span className="font-mono">.xls</span>, dan{" "}
                <span className="font-mono">.csv</span> · Maksimal 10 MB ·
                Hingga 2.000 baris per batch
              </p>
            </div>
          )}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-dashboard-surface/75 px-4 py-3 text-xs text-muted-foreground dark:bg-muted/30">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            Seluruh data yang diimpor dari halaman ini akan otomatis ditandai
            dengan sumber{" "}
            <span className="font-medium text-foreground">
              Import Massal CMS
            </span>{" "}
            dan tercatat dalam riwayat batch untuk memudahkan audit maupun
            filter di Daftar Anggota.
          </p>
        </div>
      </section>
    </div>
  );
}
